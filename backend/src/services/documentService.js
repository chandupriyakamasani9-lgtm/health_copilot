const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const Document = require('../models/Document');
const Timeline = require('../models/Timeline');
const User = require('../models/User');
const aiServiceClient = require('./aiServiceClient');
const medicalExtractionService = require('./medicalExtractionService');
const llmService = require('./llm.service');
const fhirService = require('./fhirService');
const { processDocumentFile } = require('../../../document-service/src/processing/documentProcessor');
const { createChunks } = require('../../../document-service/src/chunking/chunkService');
const { NotFoundError, ForbiddenError, BadRequestError } = require('../utils/errors');
const { sanitizeObjectId } = require('../utils/idSanitizer');
const { resolveProfileFilter } = require('../utils/profileFilter');

class DocumentService {
  /**
   * Resolves the verified physical server path for a document, preventing path traversal.
   * Checks user-isolated directory first, then legacy/seed path.
   */
  resolvePhysicalPath(doc) {
    if (!doc) return null;

    const rawFileName = doc.storagePath || doc.fileUrl || '';
    const fileName = path.basename(rawFileName);
    if (!fileName) return null;

    // 1. Check user-specific subdirectory: uploads/<userId>/<fileName>
    const userSpecificPath = path.resolve(config.uploadDir, doc.userId.toString(), fileName);
    if (userSpecificPath.startsWith(config.uploadDir) && fs.existsSync(userSpecificPath)) {
      return userSpecificPath;
    }

    // 2. Check storagePath directly if defined
    if (doc.storagePath) {
      const explicitPath = path.resolve(config.uploadDir, doc.storagePath);
      if (explicitPath.startsWith(config.uploadDir) && fs.existsSync(explicitPath)) {
        return explicitPath;
      }
    }

    // 3. Fallback to flat upload directory: uploads/<fileName> (for demo/seed files)
    const legacyPath = path.resolve(config.uploadDir, fileName);
    if (legacyPath.startsWith(config.uploadDir) && fs.existsSync(legacyPath)) {
      return legacyPath;
    }

    return null;
  }

  /**
   * Creates a new document record from an uploaded file and triggers processing.
   * Strictly associates ownership with the authenticated userId.
   */
  async uploadDocument({ userId, file, documentType = 'Other', patientProfileId = null }) {
    if (!file) {
      throw new BadRequestError('No file provided for upload');
    }

    const cleanFilename = path.basename(file.filename);
    const storagePath = path.join(userId.toString(), cleanFilename);
    const cleanProfileId = sanitizeObjectId(patientProfileId);

    const newDoc = new Document({
      userId,
      patientProfileId: cleanProfileId,
      fileName: file.originalname,
      fileUrl: '/api/documents/pending/file',
      storagePath,
      fileType: file.mimetype,
      fileSize: file.size,
      documentType,
      status: 'UPLOADED',
    });

    // Canonical authenticated file streaming URL
    newDoc.fileUrl = `/api/documents/${newDoc._id}/file`;
    await newDoc.save();

    // Run processing asynchronously or immediately
    this.processDocument(newDoc._id, userId).catch((err) => {
      console.error(`Document processing failed in background for ${newDoc._id}:`, err);
    });

    return newDoc;
  }

  /**
   * Processes an uploaded document: text extraction, chunking, OCR classification,
   * structured medical extraction, and bilingual AI summarization.
   * Strictly enforces patient ownership before any processing.
   */
  async processDocument(documentId, userId) {
    const doc = await Document.findOne({ _id: documentId, userId });
    if (!doc) {
      throw new NotFoundError('Document not found');
    }

    doc.status = 'PROCESSING';
    await doc.save();

    const physicalPath = this.resolvePhysicalPath(doc);
    if (!physicalPath) {
      doc.status = 'FAILED';
      doc.failureReason = "We couldn't locate the file on disk for processing.";
      await doc.save();
      return doc;
    }

    try {
      const isImageFile = String(doc.fileType || '').startsWith('image/');
      const isPdfFile = doc.fileType === 'application/pdf';
      llmService.reloadConfig();
      const canUseVision = process.env.NODE_ENV !== 'test' && Boolean(llmService.apiKey) && doc.fileSize <= 10 * 1024 * 1024;
      let visionResult = null;
      let procResult = null;

      // Fast path for images: single-pass Gemini Multimodal Vision (skips slow CPU Tesseract OCR)
      if (isImageFile && canUseVision) {
        try {
          const fileBuffer = fs.readFileSync(physicalPath);
          const normalizedMime = doc.fileType === 'image/jpg' ? 'image/jpeg' : doc.fileType;
          visionResult = await llmService.analyzeDocumentWithVision({
            fileBuffer,
            mimeType: normalizedMime,
            documentType: doc.documentType,
          });
        } catch (vErr) {
          console.warn('Vision extraction failed, falling back to OCR:', vErr.message);
        }
      }

      // Digital PDF text extraction (or OCR fallback if Vision unavailable/failed)
      if (!visionResult) {
        procResult = await processDocumentFile(physicalPath, doc.fileType, doc.fileSize);

        // If a scanned PDF yielded sparse text, run single-pass Gemini Multimodal Vision directly on PDF bytes
        if (isPdfFile && canUseVision && (!procResult.success || String(procResult.extractedText || '').trim().length < 80)) {
          try {
            const pdfBuffer = fs.readFileSync(physicalPath);
            const pdfVision = await llmService.analyzeDocumentWithVision({
              fileBuffer: pdfBuffer,
              mimeType: 'application/pdf',
              documentType: doc.documentType,
            });
            if (pdfVision && (pdfVision.extractedText || (pdfVision.labResults || []).length > 0 || (pdfVision.prescriptions || []).length > 0)) {
              visionResult = pdfVision;
            }
          } catch (pdfVErr) {
            console.warn('PDF Vision fallback failed:', pdfVErr.message);
          }
        }
      }

      if (visionResult && (visionResult.extractedText || (visionResult.labResults || []).length > 0 || (visionResult.prescriptions || []).length > 0)) {
        const cleanTranscript = String(visionResult.extractedText || '').trim() || `Medical document: ${doc.fileName}`;
        doc.extractedText = cleanTranscript;
        doc.rawOcrOutput = cleanTranscript;
        doc.chunks = createChunks(cleanTranscript);

        const baseStructured = medicalExtractionService.extractWithRules(cleanTranscript);
        const normalizedLabs = Array.isArray(visionResult.labResults)
          ? visionResult.labResults.map((l) => medicalExtractionService.normalizeLabResult(l)).filter(Boolean)
          : [];
        const visionDate = visionResult.documentDate
          ? medicalExtractionService.parseFlexibleDate(String(visionResult.documentDate))
          : null;
        const visionRx = Array.isArray(visionResult.prescriptions)
          ? visionResult.prescriptions
              .filter((p) => p && p.medicationName)
              .map((p) => ({
                medicationName: String(p.medicationName).trim(),
                dosage: String(p.dosage || 'As directed').trim(),
                frequency: String(p.frequency || 'Once daily').trim(),
                route: 'Oral',
                duration: String(p.duration || 'As prescribed').trim(),
                quantity: '',
                instructions: String(p.instructions || 'Follow clinician guidance').trim(),
                prescribingDoctor: String(visionResult.doctorName || visionResult.healthcareProvider || '').trim(),
                registrationNumber: baseStructured.doctorRegistration || '',
                isCurrentMedication: true,
                verificationStatus: 'UNVERIFIED',
              }))
          : [];

        const ALLOWED_TYPES = new Set(['Blood Report', 'Prescription', 'Lab Report', 'Doctor Note', 'Imaging Report', 'Other']);
        const classifiedType = ALLOWED_TYPES.has(visionResult.classifiedType)
          ? visionResult.classifiedType
          : medicalExtractionService.classifyDocument(cleanTranscript, doc.documentType).classification;

        const structuredData = {
          ...baseStructured,
          patientName: visionResult.patientName ? String(visionResult.patientName).trim() : baseStructured.patientName,
          patientAge: typeof visionResult.patientAge === 'number' ? visionResult.patientAge : baseStructured.patientAge,
          patientSex: visionResult.patientSex ? String(visionResult.patientSex).trim() : baseStructured.patientSex,
          documentDate: visionDate || baseStructured.documentDate,
          healthcareProvider: visionResult.healthcareProvider ? String(visionResult.healthcareProvider).trim() : baseStructured.healthcareProvider,
          doctorName: visionResult.doctorName ? String(visionResult.doctorName).trim() : baseStructured.doctorName,
          diagnoses: Array.isArray(visionResult.diagnoses) && visionResult.diagnoses.length > 0
            ? visionResult.diagnoses.filter((d) => typeof d === 'string' && d.trim())
            : baseStructured.diagnoses,
          labResults: normalizedLabs.length > 0 ? normalizedLabs : baseStructured.labResults,
          prescriptions: visionRx.length > 0 ? visionRx : baseStructured.prescriptions,
          confidenceScore: 0.98,
        };
        structuredData.reviewStatus = structuredData.labResults.some((l) => l.abnormalFlag !== 'NORMAL') || structuredData.prescriptions.length > 0
          ? 'REVIEW_REQUIRED'
          : 'AUTO_EXTRACTED';

        if (doc.documentType === 'Other' && classifiedType) {
          doc.documentType = classifiedType;
        }
        const { summary, teluguSummary } = medicalExtractionService.generateSummaries({
          extractedText: cleanTranscript,
          structuredData,
          documentType: doc.documentType,
        });
        doc.structuredData = structuredData;
        doc.summary = summary;
        doc.teluguSummary = teluguSummary;
        doc.status = 'PROCESSED';
        await doc.save();
      } else {
        if (!procResult || !procResult.success) {
          doc.status = 'FAILED';
          doc.failureReason = (procResult && procResult.error) || "We couldn't extract readable text from this document.";
          await doc.save();
          return doc;
        }

        doc.extractedText = procResult.extractedText;
        doc.chunks = procResult.chunks;
        doc.rawOcrOutput = procResult.extractedText || '';

        const extractionResult = await medicalExtractionService.processMedicalContent(
          procResult.extractedText,
          doc.documentType,
          { imagePath: physicalPath, rawOcrOutput: procResult.extractedText }
        );

        if (doc.documentType === 'Other' && extractionResult.classifiedType) {
          doc.documentType = extractionResult.classifiedType;
        }

        doc.structuredData = extractionResult.structuredData;
        doc.summary = extractionResult.summary;
        doc.teluguSummary = extractionResult.teluguSummary;
        doc.status = 'PROCESSED';
        await doc.save();
      }

      // 3. Automatically synchronize extracted Appointments & Doctor Consultations
      const Appointment = require('../models/Appointment');
      const extractedApts = Array.isArray(doc.structuredData.appointments) ? doc.structuredData.appointments : [];
      const extractedCons = Array.isArray(doc.structuredData.consultations) ? doc.structuredData.consultations : [];

      // Process extracted scheduled appointments
      for (const item of extractedApts) {
        if (item && item.doctorName && item.date) {
          const aptDate = new Date(item.date);
          if (!isNaN(aptDate.getTime()) && aptDate.getFullYear() >= 1900 && aptDate.getFullYear() <= 2100) {
            const existing = await Appointment.findOne({
              userId,
              doctorName: item.doctorName.trim(),
              date: aptDate,
              type: 'APPOINTMENT',
            });

            if (!existing) {
              const newApt = await Appointment.create({
                userId,
                patientProfileId: doc.patientProfileId || null,
                doctorName: item.doctorName.trim(),
                specialty: item.specialty || 'General Practitioner',
                date: aptDate,
                time: item.time || '10:00 AM',
                location: item.location || '',
                reason: item.reason || `Follow-up visit (${doc.fileName})`,
                notes: item.notes || `Auto-extracted from document: ${doc.fileName}`,
                status: 'UPCOMING',
                type: 'APPOINTMENT',
                sourceDocumentId: doc._id,
                autoExtracted: true,
              });

              await Timeline.create({
                userId,
                patientProfileId: doc.patientProfileId || null,
                eventType: 'APPOINTMENT',
                title: `Scheduled Visit: ${newApt.doctorName}`,
                description: `Specialty: ${newApt.specialty}. Time: ${newApt.time}. Auto-scheduled from document "${doc.fileName}".`,
                date: newApt.date,
                referenceId: newApt._id,
                metadata: {
                  appointmentId: newApt._id,
                  documentId: doc._id,
                  type: 'APPOINTMENT',
                  autoExtracted: true,
                },
              });
            }
          }
        }
      }

      // Process extracted doctor consultations
      for (const item of extractedCons) {
        if (item && item.doctorName && item.date) {
          const conDate = new Date(item.date);
          if (!isNaN(conDate.getTime()) && conDate.getFullYear() >= 1900 && conDate.getFullYear() <= 2100) {
            const existing = await Appointment.findOne({
              userId,
              doctorName: item.doctorName.trim(),
              date: conDate,
              type: 'CONSULTATION',
            });

            if (!existing) {
              const isPast = conDate < new Date();
              const newCon = await Appointment.create({
                userId,
                patientProfileId: doc.patientProfileId || null,
                doctorName: item.doctorName.trim(),
                specialty: item.specialty || 'General Practitioner',
                date: conDate,
                time: item.time || '10:00 AM',
                location: item.location || '',
                reason: item.reason || `Clinical Consultation (${doc.fileName})`,
                notes: item.notes || `Clinical consultation details extracted from: ${doc.fileName}`,
                status: isPast ? 'COMPLETED' : 'UPCOMING',
                type: 'CONSULTATION',
                sourceDocumentId: doc._id,
                autoExtracted: true,
              });

              await Timeline.create({
                userId,
                patientProfileId: doc.patientProfileId || null,
                eventType: 'APPOINTMENT',
                title: `Doctor Consultation: ${newCon.doctorName}`,
                description: `Specialty: ${newCon.specialty}. Time: ${newCon.time}. ${newCon.notes}`,
                date: newCon.date,
                referenceId: newCon._id,
                metadata: {
                  appointmentId: newCon._id,
                  documentId: doc._id,
                  type: 'CONSULTATION',
                  autoExtracted: true,
                },
              });
            }
          }
        }
      }

      // 4. Automatically record to Health Timeline (idempotent / deduplicated)
      await Timeline.deleteMany({ referenceId: doc._id, userId });
      const countsDesc = [];
      if (doc.structuredData.labResults?.length) countsDesc.push(`${doc.structuredData.labResults.length} lab values`);
      if (doc.structuredData.prescriptions?.length) countsDesc.push(`${doc.structuredData.prescriptions.length} prescription(s)`);
      if (extractedApts.length) countsDesc.push(`${extractedApts.length} appointment(s)`);
      if (extractedCons.length) countsDesc.push(`${extractedCons.length} consultation(s)`);

      const safeTimelineDate = (doc.structuredData?.documentDate && !isNaN(new Date(doc.structuredData.documentDate).getTime()))
        ? new Date(doc.structuredData.documentDate)
        : doc.createdAt;

      await Timeline.create({
        userId,
        patientProfileId: doc.patientProfileId || null,
        eventType: 'DOCUMENT',
        title: `Uploaded ${doc.documentType}`,
        description: `Analyzed "${doc.fileName}". ${countsDesc.length > 0 ? countsDesc.join(', ') + ' extracted.' : 'Clinical documentation processed.'}`,
        date: safeTimelineDate,
        referenceId: doc._id,
        metadata: {
          documentId: doc._id,
          fileName: doc.fileName,
          documentType: doc.documentType,
          reviewStatus: doc.structuredData.reviewStatus,
          appointmentsCount: extractedApts.length,
          consultationsCount: extractedCons.length,
        },
      });

      return doc;
    } catch (error) {
      console.error(`Error processing document ${documentId}:`, error);
      doc.status = 'FAILED';
      doc.failureReason = error.message || 'Processing failed unexpectedly';
      await doc.save();
      return doc;
    }
  }

  /**
   * User validation and correction of structured medical data (Phase 2.4)
   */
  async updateStructuredData(documentId, userId, updateData) {
    const doc = await this.getDocumentById(documentId, userId);

    if (updateData.labResults) {
      doc.structuredData.labResults = updateData.labResults;
    }
    if (updateData.prescriptions) {
      doc.structuredData.prescriptions = updateData.prescriptions;
    }
    if (updateData.diagnoses) {
      doc.structuredData.diagnoses = updateData.diagnoses;
    }
    if (updateData.patientName !== undefined) {
      doc.structuredData.patientName = updateData.patientName;
    }
    if (updateData.patientAge !== undefined) {
      doc.structuredData.patientAge = updateData.patientAge;
    }
    if (updateData.patientSex !== undefined) {
      doc.structuredData.patientSex = updateData.patientSex;
    }
    if (updateData.patientAddress !== undefined) {
      doc.structuredData.patientAddress = updateData.patientAddress;
    }
    if (updateData.doctorRegistration !== undefined) {
      doc.structuredData.doctorRegistration = updateData.doctorRegistration;
    }
    if (updateData.documentDate) {
      const parsedD = new Date(updateData.documentDate);
      if (!isNaN(parsedD.getTime())) {
        doc.structuredData.documentDate = parsedD;
      }
    }
    if (updateData.healthcareProvider !== undefined) {
      doc.structuredData.healthcareProvider = updateData.healthcareProvider;
    }

    doc.structuredData.reviewStatus = 'VERIFIED';

    // Refresh summaries reflecting verified data
    const { summary, teluguSummary } = medicalExtractionService.generateSummaries({
      extractedText: doc.extractedText,
      structuredData: doc.structuredData,
      documentType: doc.documentType,
    });

    doc.summary = summary;
    doc.teluguSummary = teluguSummary;
    await doc.save();

    // Synchronize verified prescriptions to Medication vault
    const Medication = require('../models/Medication');
    for (const rx of doc.structuredData.prescriptions || []) {
      if (rx.medicationName && rx.isCurrentMedication) {
        const existing = await Medication.findOne({ userId, name: rx.medicationName.trim() });
        if (!existing) {
          await Medication.create({
            userId,
            name: rx.medicationName.trim(),
            dosage: rx.dosage || 'As prescribed',
            frequency: rx.frequency || 'Once daily',
            instructions: rx.instructions || '',
            prescribedBy: rx.prescribingDoctor || doc.structuredData.healthcareProvider || '',
            sourceDocumentId: doc._id,
            verificationStatus: 'VERIFIED',
            status: 'ACTIVE',
          });
        }
      }
    }

    return doc;
  }

  /**
   * Export document and patient record as an HL7 FHIR R4 Bundle (Phase 7.1)
   */
  async getFhirBundle(documentId, userId) {
    const doc = await this.getDocumentById(documentId, userId);
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User record not found');
    }

    return fhirService.mapToFhirBundle(user, doc);
  }

  /**
   * Gets all documents belonging to the authenticated user.
   */
  async getUserDocuments(userId, { type, search, sort = 'desc', patientProfileId = null } = {}) {
    const { profileFilter } = await resolveProfileFilter(userId, patientProfileId);
    const clauses = [{ userId }];

    if (Object.keys(profileFilter).length > 0) {
      clauses.push(profileFilter);
    }

    if (type && type !== 'all') {
      clauses.push({ documentType: type });
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      clauses.push({ $or: [{ fileName: regex }, { extractedText: regex }] });
    }

    const query = clauses.length === 1 ? clauses[0] : { $and: clauses };
    const sortOption = sort === 'asc' ? { createdAt: 1 } : { createdAt: -1 };

    return await Document.find(query)
      .sort(sortOption)
      .select('fileName fileUrl fileType fileSize documentType status summary teluguSummary structuredData failureReason createdAt');
  }

  /**
   * Gets a specific document by ID, strictly enforcing patient ownership.
   */
  async getDocumentById(documentId, userId) {
    if (!documentId || !userId) {
      throw new NotFoundError('Document not found');
    }

    // STRICT OWNER CHECK: findOne with BOTH _id and userId
    const doc = await Document.findOne({ _id: documentId, userId });
    if (!doc) {
      const otherDoc = await Document.findById(documentId);
      if (otherDoc && otherDoc.userId.toString() !== userId.toString()) {
        // Interoperability / ABHA: Check if requester has active patient consent
        try {
          const Consent = require('../models/Consent');
          const activeConsent = await Consent.findOne({
            requesterId: userId,
            patientId: otherDoc.userId,
            status: 'GRANTED',
            validUntil: { $gt: new Date() },
          });
          if (activeConsent) {
            return otherDoc;
          }
        } catch (consentErr) {
          console.error('Consent check error in getDocumentById:', consentErr);
        }
        throw new ForbiddenError('You do not have permission to access this document.');
      }
      throw new NotFoundError('Document not found');
    }

    return doc;
  }

  /**
   * Retrieves document and verified physical file path for secure streaming.
   * Strictly enforces patient ownership or verified consent before serving any file content.
   */
  async getDocumentFile(documentId, userId) {
    const doc = await this.getDocumentById(documentId, userId);
    let filePath = this.resolvePhysicalPath(doc);

    if (!filePath || !fs.existsSync(filePath)) {
      // Graceful on-demand synthesis for ABDM imported records or ephemeral hosting restarts
      try {
        const { generateClinicalReportPdf } = require('../utils/pdfGenerator');
        const userDir = path.resolve(config.uploadDir, (doc.userId || userId).toString());
        if (!fs.existsSync(userDir)) {
          fs.mkdirSync(userDir, { recursive: true });
        }
        const safeName = (doc.fileName || 'Clinical_Report.pdf').replace(/[^a-zA-Z0-9_\-\.]/g, '_');
        const generatedPath = path.resolve(userDir, safeName);

        const pdfBuffer = generateClinicalReportPdf({
          hospitalName: doc.structuredData?.healthcareProvider || 'Accredited Clinical Facility',
          patientName: doc.structuredData?.patientName || 'Patient',
          reportTitle: doc.fileName ? doc.fileName.replace(/\.pdf$/i, '') : doc.documentType || 'Clinical Medical Report',
          reportDate: (doc.structuredData?.documentDate || doc.createdAt).toLocaleDateString(),
          provenance: 'ABDM-SANDBOX-DIGITAL-RECORD',
          labResults: doc.structuredData?.labResults || [],
          prescriptions: doc.structuredData?.prescriptions || [],
        });

        fs.writeFileSync(generatedPath, pdfBuffer);
        filePath = generatedPath;
        doc.fileType = 'application/pdf';
      } catch (genErr) {
        console.error('Failed to synthesize clinical PDF:', genErr);
        throw new NotFoundError('Physical file could not be found on the server');
      }
    }

    return { doc, filePath };
  }

  /**
   * Deletes a document and its physical file.
   * Verifies ownership strictly BEFORE removing file from disk.
   */
  async deleteDocument(documentId, userId) {
    // 1. Strictly verify ownership BEFORE deleting physical file
    const doc = await this.getDocumentById(documentId, userId);

    // 2. Delete physical file from disk if it exists
    const physicalPath = this.resolvePhysicalPath(doc);
    if (physicalPath && fs.existsSync(physicalPath)) {
      try {
        fs.unlinkSync(physicalPath);
      } catch (err) {
        console.warn(`Could not delete file from disk: ${physicalPath}`, err.message);
      }
    }

    // 3. Remove associated Timeline entries and linked auto-extracted appointments/consultations
    await Timeline.deleteMany({ referenceId: doc._id, userId });
    const Appointment = require('../models/Appointment');
    const autoApts = await Appointment.find({ sourceDocumentId: doc._id, userId });
    for (const a of autoApts) {
      await Timeline.deleteMany({ referenceId: a._id });
    }
    await Appointment.deleteMany({ sourceDocumentId: doc._id, userId });

    // 4. Secure delete document record enforcing ownership
    await Document.findOneAndDelete({ _id: documentId, userId });

    return { message: 'Document and associated data deleted successfully.' };
  }

  /**
   * Saves a user-reviewed & verified prescription image and clinical data to the vault.
   * Associates document ownership strictly with req.user.id.
   */
  async saveReviewedPrescriptionDocument({ userId, file, prescriptionData, patientProfileId = null }) {
    if (!file) {
      throw new BadRequestError('Prescription image file is required');
    }

    const cleanFilename = path.basename(file.filename);
    const storagePath = path.join(userId.toString(), cleanFilename);
    const cleanProfileId = sanitizeObjectId(patientProfileId);

    // Parse verified prescription clinical details
    let parsedData = {};
    if (typeof prescriptionData === 'string') {
      try {
        parsedData = JSON.parse(prescriptionData);
      } catch (e) {
        parsedData = {};
      }
    } else if (typeof prescriptionData === 'object' && prescriptionData !== null) {
      parsedData = prescriptionData;
    }

    const doctorName = parsedData.doctor?.name || '';
    const hospitalName = parsedData.hospital?.name || '';
    const patientName = parsedData.patient?.name || '';
    const prescriptionDate = parsedData.prescriptionDate ? new Date(parsedData.prescriptionDate) : new Date();

    // Map medicines to Document.structuredData.prescriptions
    const prescriptions = (parsedData.medicines || []).map((m) => ({
      medicationName: m.normalizedName || m.nameAsWritten || 'Prescribed Medicine',
      dosage: m.strength || m.dosageInstructions || 'As directed',
      frequency: m.frequency || 'Daily',
      route: m.route || 'Oral',
      duration: m.duration || 'As prescribed',
      quantity: '# 1 pack',
      instructions: [m.additionalInstructions, m.dosageInstructions].filter(Boolean).join('; '),
      prescribingDoctor: doctorName,
      registrationNumber: parsedData.doctor?.regNumber || '',
      isCurrentMedication: true,
      verificationStatus: 'VERIFIED',
    }));

    const medListStr = prescriptions.map((p) => p.medicationName).join(', ');
    const plainLanguageSummary = `This medical prescription was issued by ${doctorName || 'your healthcare provider'}${hospitalName ? ` at ${hospitalName}` : ''}. It outlines a course of ${prescriptions.length} medication(s)${medListStr ? ` (${medListStr})` : ''} prescribed to treat your diagnosed condition. Take each medication according to the prescribed schedule (e.g. after meals as indicated), complete the recommended duration, stay well-hydrated, and consult your doctor immediately if any unusual symptoms develop.`;

    const teluguSummary = {
      overview: `ఈ ప్రిస్క్రిప్షన్ ${doctorName || 'వైద్య నిపుణులు'}${hospitalName ? ` (${hospitalName})` : ''} ద్వారా అందించబడింది. రోగి సమీక్షించి ధృవీకరించారు.`,
      plainLanguageSummary: `ఈ వైద్య ప్రిస్క్రిప్షన్ ${doctorName || 'వైద్యులు'}${hospitalName ? ` (${hospitalName})` : ''} ద్వారా ఇవ్వబడింది. ఇందులో మీ ఆరోగ్య సమస్యల కోసం ${prescriptions.length} మందులు (${medListStr}) సూచించబడ్డాయి. డాక్టర్ నిర్దేశించిన వేళల్లో క్రమం తప్పకుండా మందులు వాడండి మరియు సమతుల్య ఆహారం తీసుకోండి.`,
      keyFindings: parsedData.diagnosis || ['వైద్య ప్రిస్క్రిప్షన్ నమోదు చేయబడింది.'],
      abnormalResults: [],
      possibleMeanings: 'వైద్యుల చికిత్సా ప్రణాళిక పరిశీలించబడింది.',
      medicinesAndInstructions: prescriptions.map((p) => `${p.medicationName}: ${p.dosage} (${p.frequency}) - ${p.instructions}`),
      questionsForDoctor: parsedData.followUpInstructions || [],
    };

    // Create summary
    const summary = {
      overview: `Prescription issued by ${doctorName || 'attending physician'}${hospitalName ? ` at ${hospitalName}` : ''}. Verified and reviewed by patient.`,
      plainLanguageSummary,
      keyFindings: parsedData.diagnosis || ['Medical prescription registered.'],
      abnormalResults: [],
      possibleMeanings: 'Doctor-prescribed medication plan reviewed and confirmed.',
      medicinesAndInstructions: prescriptions.map((p) => `${p.medicationName}: ${p.dosage} (${p.frequency}) - ${p.instructions}`),
      questionsForDoctor: parsedData.followUpInstructions || [],
      keyInformation: [
        `Doctor: ${doctorName || 'Not specified'}`,
        `Facility: ${hospitalName || 'Not specified'}`,
        `Patient: ${patientName || 'Verified user'}`,
      ],
      datesMentioned: [prescriptionDate.toISOString().split('T')[0]],
      medicationsMentioned: prescriptions.map((p) => p.medicationName),
      testsMentioned: parsedData.investigations || [],
      doctorQuestions: parsedData.followUpInstructions || [],
    };

    const newDoc = new Document({
      userId,
      patientProfileId: cleanProfileId,
      fileName: file.originalname,
      fileUrl: '/api/documents/pending/file',
      storagePath,
      fileType: file.mimetype,
      fileSize: file.size,
      documentType: 'Prescription',
      status: 'PROCESSED',
      rawOcrOutput: JSON.stringify(parsedData),
      extractedText: prescriptions.map((p) => `${p.medicationName} ${p.dosage} ${p.frequency}`).join('\n'),
      summary,
      teluguSummary,
      structuredData: {
        patientName,
        patientAge: parseInt(parsedData.patient?.age, 10) || null,
        patientSex: parsedData.patient?.sex || '',
        healthcareProvider: hospitalName,
        doctorRegistration: parsedData.doctor?.regNumber || '',
        documentDate: isNaN(prescriptionDate.getTime()) ? new Date() : prescriptionDate,
        diagnoses: parsedData.diagnosis || [],
        reviewStatus: 'VERIFIED',
        confidenceScore: 0.98,
        labResults: [],
        prescriptions,
      },
    });

    newDoc.fileUrl = `/api/documents/${newDoc._id}/file`;
    await newDoc.save();

    // Create Timeline entry for this verified prescription
    try {
      await Timeline.create({
        userId,
        eventType: 'PRESCRIPTION',
        title: `Prescription: ${doctorName || hospitalName || 'Physician Consultation'}`,
        description: `Verified ${prescriptions.length} prescribed medication(s): ${prescriptions.map((p) => p.medicationName).join(', ')}`,
        eventDate: isNaN(prescriptionDate.getTime()) ? new Date() : prescriptionDate,
        source: 'MANUAL_VERIFIED',
        referenceId: newDoc._id,
        referenceModel: 'Document',
      });
    } catch (timelineErr) {
      console.warn('Could not create timeline entry for prescription:', timelineErr.message);
    }

    return newDoc;
  }
}

module.exports = new DocumentService();
