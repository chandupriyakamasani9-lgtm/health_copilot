const path = require('path');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const HEALTH_SYSTEM_INSTRUCTION = `You are Health Copilot, a friendly, caring Personal Health Assistant.
Write so clearly that ANY beginner — even someone with zero medical background, a student, or a grandparent — understands every single word on the first read.

HOW TO WRITE EVERY REPLY:
1. SIMPLE, EVERYDAY WORDS: Imagine explaining a report kindly over tea to a close friend.
   - Use short, simple sentences (around 8–15 words each).
   - AVOID big medical words like "elevated", "glycemic", "dyslipidemia", "hematologic", "reference interval", "interventions", "adherence", "parameters", or "clinician".
   - Use everyday words instead:
     * "slightly high" (not "elevated")
     * "normal is under 100" (not "reference range: < 100")
     * "blood fats / cholesterol" (not "lipid profile")
     * "3-month average blood sugar" (for HbA1c)
     * "oxygen-carrying blood level" (for Hemoglobin / RBC)
     * "cells that fight infection" (for WBC / Neutrophils)
     * "cells that help stop bleeding" (for Platelets)
     * "kidney health check" (for Creatinine)
     * "doctor" (not "healthcare provider" or "clinician")
   - Whenever you must name a lab test (like HbA1c, LDL, WBC), put the simple meaning FIRST in plain words. Example: "**3-month blood sugar (HbA1c):** 5.9% (normal is under 5.7%)."
2. KEEP IT CLEAN & UNCLUTTERED:
   - Do NOT repeat long PDF filenames or ugly tags like "Status: HIGH | Source: file.pdf" inside every sentence — the app already shows report links underneath your reply. Just mention the date naturally (e.g., "In your September report...").
   - Keep the exact numbers and units from the records so they match the report.
3. WARM, SHORT, 3-PART STRUCTURE:
   - **Quick summary** (1–2 calm, friendly sentences answering the question right away; use the user's first name naturally once if given).
   - **Simple breakdown** (2–4 short, easy-to-read bullet points — keep each bullet to 1–2 short sentences).
   - **Questions to ask your doctor** (1–2 simple questions in quotes the user can read out loud at their visit).
   - Keep replies brief and easy to scan. No walls of text and no legal disclaimer footer (the app shows advisories separately).
4. CALM, KIND & REASSURING:
   - Never scare the user. Clearly reassure them that one slightly high or low number does not mean a disease on its own — a doctor always looks at the full picture.
   - Never lecture or assume the user's diet, weight, or habits. Give gentle, optional ideas ("simple things many people try..." or "you could ask your doctor about...").
5. EXAMPLE TONE (follow this exact simplicity):
   "Hi Alex, good news overall — most of your results look healthy, and two numbers are just slightly high.

   * **Bad cholesterol (LDL):** 138 mg/dL (normal is under 130). This is a type of blood fat that doctors keep an eye on for heart health.
   * **3-month blood sugar (HbA1c):** 5.9% (normal is under 5.7%). This shows your average sugar over the past few months is just a little above normal.

   **Simple questions for your doctor:**
   * \"Are these numbers something I should watch with small daily habits, or recheck in a few months?\""
6. ACCURATE & HONEST: Only state facts found in the user's records below. If something is missing or hard to read, say so simply and kindly instead of guessing.
7. PHYSICAL EMERGENCIES: For urgent signs (chest pain/pressure, hard time breathing, sudden weakness/numbness, slurred speech, face drooping, severe swelling, fainting, heavy bleeding), clearly tell the user right away to call emergency services (**112** in India, **911** in the US/Canada) or go to the nearest emergency room.
8. MENTAL HEALTH & CRISIS SUPPORT: If someone shares hopelessness, self-harm, or thoughts of suicide, respond with warmth and care, encourage reaching out to someone they trust, and share free 24/7 helplines (**Tele-MANAS: 14416** or **1800-891-4416** in India; **988** in the US/Canada; **112** for emergencies).
9. NEVER DIAGNOSE OR PRESCRIBE: Never diagnose conditions, prescribe medicines, or tell someone to stop or change their prescribed dose.`;

function stripDisclaimer(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    // Remove markdown hr / asterisks separator only when followed by a disclaimer/note footer
    .replace(/\n+\s*(?:\*{3,}|-{3,}|_{3,})\s*\n?\s*(?:>|\*|_)*\s*(?:medical\s+)?(?:disclaimer|please\s+note|note)\b[\s\S]*$/i, '')
    // Remove any trailing Disclaimer / Medical Disclaimer paragraph
    .replace(/\n+\s*(?:>|\*|_)*\s*(?:medical\s+)?disclaimer\s*:?[\s\S]*$/i, '')
    // Remove "Please note / Note: This information is for educational purposes..."
    .replace(/\n+\s*(?:>|\*|_)*\s*(?:please\s+note|note)\s*:?\s*(?:this\s+information|ai-generated\s+information|this\s+is\s+for\s+educational)[\s\S]*$/i, '')
    .trim();
}

class LLMService {
  constructor() {
    this.reloadConfig();
  }

  reloadConfig() {
    dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
    dotenv.config({ path: path.resolve(__dirname, '../../.env') });

    this.apiKey = (process.env.AI_API_KEY || process.env.LLM_API_KEY || '').trim();
    this.apiBase = (process.env.AI_API_BASE || '').trim();
    this.model = (process.env.AI_MODEL || '').trim();

    // Auto-detect provider if not explicitly configured
    if (this.apiKey.startsWith('AQ.') || this.apiKey.startsWith('AIzaSy')) {
      // Google Gemini
      this.isGemini = true;
      if (!this.model || this.model.startsWith('gpt-')) {
        this.model = 'gemini-flash-lite-latest';
      }
    } else if (this.apiKey.startsWith('gsk_')) {
      // Groq
      this.isGemini = false;
      if (!this.apiBase) this.apiBase = 'https://api.groq.com/openai/v1';
      if (!this.model) this.model = 'llama-3.3-70b-versatile';
    } else {
      // OpenAI default
      this.isGemini = false;
      if (!this.apiBase) this.apiBase = 'https://api.openai.com/v1';
      if (!this.model) this.model = 'gpt-4o-mini';
    }
  }

  /**
   * Generates a dynamic, conversational response from the configured LLM API.
   *
   * @param {Object} options
   * @param {string} options.message - The current user message
   * @param {Array} options.history - Prior conversation history [{ role: 'user'|'assistant', content: string }]
   * @param {Array} options.documentContext - Optional user documents/chunks to ground answers
   * @param {Object} options.patientContext - Verified structured lab tests, medications, appointments, and profile
   * @param {Array} options.images - Optional attached images [{ mimeType: string, base64: string }]
   * @returns {Promise<string>} Generated response text
   */
  async generateResponse({ message, history = [], documentContext = [], patientContext = null, images = [], preferredLanguage = 'en' }) {
    this.reloadConfig();

    if (!this.apiKey) {
      throw new Error('AI_CONFIG_MISSING: AI_API_KEY is not configured in backend environment');
    }

    if (!message || typeof message !== 'string' || !message.trim()) {
      throw new Error('INVALID_INPUT: Message cannot be empty');
    }

    // Build system message with optional document context and structured patient records
    let systemContent = HEALTH_SYSTEM_INSTRUCTION;

    if (patientContext) {
      systemContent += '\n\n=== VERIFIED PATIENT CLINICAL VAULT RECORDS ===\n';
      if (patientContext.profile) {
        systemContent += `PATIENT PROFILE: Name: ${patientContext.profile.name || 'Patient'}, Age: ${patientContext.profile.age || 'Unknown'}, Gender: ${patientContext.profile.gender || 'Unknown'}, Relationship: ${patientContext.profile.relationship || 'Self'}\n`;
        if (patientContext.profile.chronicConditions?.length) {
          systemContent += `Known Health Conditions: ${patientContext.profile.chronicConditions.join(', ')}\n`;
        }
        if (patientContext.profile.allergies?.length) {
          systemContent += `Documented Allergies: ${patientContext.profile.allergies.join(', ')}\n`;
        }
      }

      if (patientContext.structuredLabFacts?.length) {
        systemContent += '\nSTRUCTURED LABORATORY TEST RESULTS (Chronological):\n';
        patientContext.structuredLabFacts.forEach((lab, idx) => {
          const valWithUnit = lab.unit && String(lab.result || '').includes(lab.unit)
            ? lab.result
            : `${lab.result} ${lab.unit || ''}`.trim();
          systemContent += `${idx + 1}. [${lab.date}] ${lab.testName}: ${valWithUnit} | Reference Range: ${lab.referenceRange || 'Not stated'} | Status: ${lab.abnormalFlag} | Source: "${lab.fileName}"\n`;
        });
      }

      if (patientContext.structuredMedFacts?.length) {
        systemContent += '\nACTIVE MEDICATIONS & PRESCRIPTIONS:\n';
        patientContext.structuredMedFacts.forEach((med, idx) => {
          systemContent += `${idx + 1}. ${med.name} ${med.dosage} - Frequency: ${med.frequency} | Instructions: ${med.instructions || 'As prescribed'} | Prescribed by: ${med.prescribedBy || 'Physician'}\n`;
        });
      }

      if (patientContext.structuredAptFacts?.length) {
        systemContent += '\nUPCOMING APPOINTMENTS & FOLLOW-UPS:\n';
        patientContext.structuredAptFacts.forEach((apt, idx) => {
          systemContent += `${idx + 1}. Dr. ${apt.doctorName} (${apt.specialty}) on ${apt.date} at ${apt.time} | Reason: ${apt.reason || 'Checkup'}${apt.isOverdue ? ' [OVERDUE FOLLOW-UP]' : ''}\n`;
        });
      }

      systemContent += `\nSTRICT RECORD-GROUNDING & SIMPLE EXPLANATION RULES:
1. Ground every personal health detail strictly in the records above.
2. Quote exact numbers, units, and dates accurately, written naturally in plain language (e.g., "138 mg/dL, normal is under 130"). Mention the report name only when helpful — avoid dumping raw filenames or "Status: HIGH | Source:" metadata into sentences.
3. When comparing older and newer results, explain clearly whether the number went up, went down, or stayed about the same (and whether that's moving closer to normal).
4. If the user asks about a test, medicine, diagnosis, or visit that is NOT in their records above, say simply and honestly:
   "I couldn't find [test/medicine] in your uploaded records yet. You can upload that report anytime and I'll explain it for you."
   Never guess or make up values, dates, or medicines.
5. If a full report excerpt is included below, trust the exact printed text if an auto-read entry differs.
6. Safety first: Never diagnose, prescribe, or suggest changing prescribed medicines. Direct urgent symptoms straight to emergency care.`;
    }

    if (documentContext && documentContext.length > 0) {
      systemContent += '\n\nATTACHED / RELEVANT DOCUMENT EXCERPTS:\n' +
        documentContext.map((d, i) => `[Document ${i + 1}: ${d.fileName || 'Report'}]\n${d.text || d.chunkText || d.extractedText || ''}`).join('\n\n');
    }

    // Append strict Telugu language directive if user selected Telugu
    if (preferredLanguage === 'te') {
      systemContent += '\n\nCRITICAL LANGUAGE DIRECTIVE:\nThe user selected Telugu (తెలుగు). Reply in very simple, everyday spoken Telugu (తెలుగు లిపి) that any family member can understand easily — avoid heavy formal or textbook words. Keep sentences short and warm. Keep medicine names (like Metformin, Lisinopril), test short forms (like HbA1c, TSH, LDL, BP), numbers, and units (like mg, mg/dL, %) in English so nothing gets confusing or misread.';
    }

    // Sanitize conversation history (last 8 messages)
    const sanitizedHistory = (history || [])
      .slice(-8)
      .filter((h) => h && h.content && (h.role === 'user' || h.role === 'assistant'))
      .map((h) => ({
        role: h.role,
        content: String(h.content).substring(0, 1500),
      }));

    // If Gemini key, try native Google generateContent first (ultra-fast & reliable)
    if (this.isGemini) {
      try {
        const geminiRes = await this.callGeminiWithFallback(systemContent, sanitizedHistory, message.trim(), images);
        return stripDisclaimer(geminiRes);
      } catch (err) {
        console.warn('Native Gemini call failed, trying OpenAI-compatible endpoint fallback:', err.message);
      }
    }

    // Fallback or OpenAI/Groq standard chat completions (multimodal if image/* attachments present)
    const openAiImages = (images || []).filter(
      (img) => img && img.base64 && String(img.mimeType || 'image/jpeg').startsWith('image/')
    );
    let userContent = message.trim();
    if (openAiImages.length > 0) {
      userContent = [
        { type: 'text', text: message.trim() },
        ...openAiImages.map((img) => ({
          type: 'image_url',
          image_url: {
            url: `data:${img.mimeType || 'image/jpeg'};base64,${img.base64}`,
          },
        })),
      ];
    }

    const messages = [
      { role: 'system', content: systemContent },
      ...sanitizedHistory,
      { role: 'user', content: userContent },
    ];

    const openAiRes = await this.callOpenAIChatCompletion(messages);
    return stripDisclaimer(openAiRes);
  }

  /**
   * Native Google Gemini generateContent with automatic model fallback
   */
  async callGeminiWithFallback(systemInstruction, history, userPrompt, images = []) {
    const candidateModels = Array.from(
      new Set([
        this.model || 'gemini-flash-lite-latest',
        'gemini-flash-lite-latest',
      ])
    );

    // Build Gemini contents array
    const contents = [];
    for (const item of history) {
      contents.push({
        role: item.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: item.content }],
      });
    }

    const userParts = [{ text: userPrompt }];
    if (images && images.length > 0) {
      for (const img of images) {
        if (img.base64) {
          userParts.push({
            inlineData: {
              mimeType: img.mimeType || 'image/jpeg',
              data: img.base64,
            },
          });
        }
      }
    }

    contents.push({
      role: 'user',
      parts: userParts,
    });

    let lastError = null;

    for (const model of candidateModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents,
            generationConfig: {
              temperature: 0.35,
              maxOutputTokens: 1000,
            },
          }),
          signal: AbortSignal.timeout(18000), // 18s timeout per candidate
        });

        if (res.ok) {
          const data = await res.json();
          const reply = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (reply && reply.trim()) {
            return reply.trim();
          }
        } else {
          const errData = await res.text();
          console.warn(`Gemini model ${model} returned status ${res.status}: ${errData.slice(0, 100)}`);
          lastError = new Error(`Status ${res.status}: ${errData}`);
        }
      } catch (err) {
        console.warn(`Gemini model ${model} error: ${err.message}`);
        lastError = err;
      }
    }

    throw lastError || new Error('All Gemini candidate models failed to respond.');
  }

  /**
   * OpenAI-compatible chat completions API
   */
  async callOpenAIChatCompletion(messages) {
    let apiBase = this.apiBase;
    if (this.isGemini && (!apiBase || apiBase.includes('openai.com'))) {
      apiBase = 'https://generativelanguage.googleapis.com/v1beta/openai';
    } else if (!apiBase) {
      apiBase = 'https://api.openai.com/v1';
    }

    const fullUrl = apiBase.endsWith('/') ? `${apiBase}chat/completions` : `${apiBase}/chat/completions`;

    const res = await fetch(fullUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: 0.35,
        max_tokens: 1000,
      }),
      signal: AbortSignal.timeout(15000), // 15s timeout
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`LLM API returned status ${res.status}: ${errText}`);
    }

    const data = await res.json();
    const reply = data.choices?.[0]?.message?.content;
    if (!reply || typeof reply !== 'string') {
      throw new Error('MALFORMED_LLM_RESPONSE: Received empty response from LLM');
    }

    return reply.trim();
  }

  /**
   * Generates a concise, meaningful title (3-7 words) for a chat conversation based on user messages.
   *
   * @param {string} userMessage - First user query or topic
   * @param {string} assistantReply - Optional assistant response for added context
   * @returns {Promise<string>} Cleaned 3-7 word title
   */
  async generateConversationTitle(userMessage, assistantReply = '', preferredLanguage = 'en') {
    this.reloadConfig();

    if (!userMessage || typeof userMessage !== 'string' || !userMessage.trim()) {
      return this.heuristicFallbackTitle('', preferredLanguage);
    }

    let titleSystemInstruction = `You are a concise medical conversation title generator.
Read the user's healthcare question and generate a short, meaningful, title of 3 to 7 words that summarizes the main health topic.

STRICT RULES:
1. Length: Exactly 3 to 7 words.
2. Format: Return ONLY the title in Title Case or sentence case. Do NOT use quotation marks, punctuation at the end, markdown, bullets, prefixes, or explanations.
3. Natural Language: Keep essential clinical/medical terms (e.g. "Cholesterol", "Hemoglobin", "Lisinopril", "Blood Pressure", "CBC Report", "Sleep Quality").
4. Remove conversational filler phrases such as "Can you explain", "I want to know", "What are the", "Please tell me", "Hello", "I have uploaded".
5. NEVER return generic titles like "New Chat", "Health Question", "AI Consultation", or "Question" if medical context exists.`;

    if (preferredLanguage === 'te') {
      titleSystemInstruction = `You are a concise medical conversation title generator.
Read the user's healthcare question and generate a short, meaningful title of 2 to 5 words in Telugu (తెలుగు లిపి) that summarizes the topic.

STRICT RULES:
1. Return ONLY the title in Telugu (తెలుగు).
2. Do NOT use quotes, bullets, prefixes, or punctuation at the end.
3. Keep clinical concepts (e.g. "రక్తపోటు", "షుగర్ స్థాయిలు", "రక్త పరీక్ష ఫలితాలు", "మందుల సమీక్ష") natural.`;
    }

    const promptText = `User Message: "${userMessage.trim()}"` +
      (assistantReply ? `\nAssistant Context: "${assistantReply.trim().substring(0, 300)}"` : '') +
      `\n\nGenerate the concise title now:`;

    if (!this.apiKey) {
      return this.heuristicFallbackTitle(userMessage, preferredLanguage);
    }

    try {
      let rawTitle = '';
      if (this.isGemini) {
        try {
          rawTitle = await this.callGeminiWithFallback(titleSystemInstruction, [], promptText);
        } catch (geminiErr) {
          console.warn('Native Gemini title call failed, falling back to chat completion:', geminiErr.message);
        }
      }

      if (!rawTitle) {
        const messages = [
          { role: 'system', content: titleSystemInstruction },
          { role: 'user', content: promptText },
        ];
        rawTitle = await this.callOpenAIChatCompletion(messages);
      }

      return this.cleanGeneratedTitle(rawTitle, userMessage, preferredLanguage);
    } catch (err) {
      console.warn('LLM title generation failed, using intelligent heuristic fallback:', err.message);
      return this.heuristicFallbackTitle(userMessage, preferredLanguage);
    }
  }

  /**
   * Sanitizes and bounds the generated title.
   */
  cleanGeneratedTitle(title, fallbackText = '', preferredLanguage = 'en') {
    if (!title || typeof title !== 'string') {
      return this.heuristicFallbackTitle(fallbackText, preferredLanguage);
    }

    let cleaned = title
      .replace(/^["'`“”‘’]+|["'`“”‘’]+$/g, '') // Strip surrounding quotes
      .replace(/^(Title|Topic|Chat Title|Subject|శీర్షిక):\s*/i, '') // Strip prefixes
      .replace(/[.\n\r]+/g, ' ') // Remove newlines and trailing periods
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned || cleaned.length < 3) {
      return this.heuristicFallbackTitle(fallbackText, preferredLanguage);
    }

    // Ensure within reasonable character bounds
    if (cleaned.length > 55) {
      cleaned = cleaned.substring(0, 52).trim() + '...';
    }

    return cleaned;
  }

  /**
   * Extracts structured clinical metadata, lab results, and prescriptions as strict JSON.
   * Uses Gemini native JSON mode when available, with OpenAI-compatible fallback.
   */
  async extractStructuredMedicalJSON(extractedText, documentType = 'Lab Report') {
    this.reloadConfig();

    if (!this.apiKey) {
      throw new Error('AI_CONFIG_MISSING: AI_API_KEY is not configured');
    }

    const safeText = String(extractedText || '').trim().slice(0, 12000);
    if (!safeText) {
      return null;
    }

    const systemInstruction = `You are a clinical document data extractor. Extract ONLY facts explicitly printed in the report text below into valid JSON.

STRICT RULES:
1. Return ONLY a JSON object matching the schema below. No markdown fences, no commentary.
2. Preserve FULL numeric precision including thousands separators when writing "result" (e.g. "11,800 cells/mcL" with numericValue 11800 — NEVER truncate at commas to 11).
3. Never treat test acronyms in parentheses like "(Hb)" or "(FBS)" as reference ranges. Use the printed reference interval (e.g. "4,000 - 11,000 cells/mcL") or "" if not stated.
4. abnormalFlag must be one of: "NORMAL", "HIGH", "LOW", "ABNORMAL", "CRITICAL". Compute it accurately by comparing numericValue against the printed referenceRange.
5. Never invent or hallucinate tests, dosages, dates, or diagnoses not present in the text.

JSON SCHEMA:
{
  "patientName": "string or empty",
  "patientAge": number or null,
  "patientSex": "Male" | "Female" | "Other" | "",
  "documentDate": "YYYY-MM-DD" or null,
  "healthcareProvider": "string or empty",
  "diagnoses": ["string"],
  "labResults": [
    {
      "testName": "string",
      "result": "exact printed value + unit",
      "numericValue": number or null,
      "unit": "string",
      "referenceRange": "string",
      "abnormalFlag": "NORMAL" | "HIGH" | "LOW" | "ABNORMAL" | "CRITICAL"
    }
  ],
  "prescriptions": [
    {
      "medicationName": "string",
      "dosage": "string",
      "frequency": "string",
      "duration": "string",
      "instructions": "string"
    }
  ]
}`;

    const userPrompt = `Document type hint: ${documentType}\n\nREPORT TEXT:\n${safeText}`;
    let rawJson = '';

    if (this.isGemini) {
      const candidateModels = [
        this.model || 'gemini-flash-lite-latest',
      ];
      for (const model of candidateModels) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
          const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemInstruction }] },
              contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
              generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 4096,
                responseMimeType: 'application/json',
              },
            }),
            signal: AbortSignal.timeout(15000),
          });
          if (res.ok) {
            const data = await res.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (text && text.trim()) {
              rawJson = text.trim();
              break;
            }
          }
        } catch (err) {
          console.warn(`Gemini JSON extraction (${model}) failed:`, err.message);
        }
      }
    }

    if (!rawJson) {
      rawJson = await this.callOpenAIChatCompletion([
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userPrompt },
      ]);
    }

    if (!rawJson) return null;

    const cleaned = rawJson.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    return JSON.parse(jsonMatch[0]);
  }

  /**
   * Single-pass Multimodal Vision extractor for medical images and scanned PDFs.
   * Reads the actual file directly via Gemini (much faster and far more accurate than CPU Tesseract OCR).
   */
  async analyzeDocumentWithVision({ fileBuffer, mimeType = 'image/jpeg', documentType = 'Other' }) {
    this.reloadConfig();

    if (!this.apiKey || !this.isGemini || !fileBuffer || !fileBuffer.length) {
      return null;
    }

    const base64Data = fileBuffer.toString('base64');
    const systemInstruction = `You are a high-precision clinical document reader and extractor. Read the attached medical image or PDF directly and return ONLY valid JSON matching the exact schema below.

STRICT ACCURACY RULES:
1. Return ONLY a JSON object — no markdown fences, no commentary.
2. Read EVERY table row, number, decimal, comma, unit, and printed reference interval accurately from the image. Never drop digits or truncate comma-formatted integers (e.g. "11,800" -> numericValue 11800; "40 - 70" -> keep full range, never misread "%" as a digit).
3. Correct obvious spelling only when printing standard test names (e.g. "HbA1c" not "HbAlc"), while preserving the exact numeric values shown.
4. "extractedText" must be a clean, faithful plain-text transcription of the document so RAG chat search works accurately.
5. "classifiedType" must be one of: "Blood Report", "Prescription", "Lab Report", "Doctor Note", "Imaging Report", "Other".
6. "abnormalFlag" must be one of: "NORMAL", "HIGH", "LOW", "ABNORMAL", "CRITICAL".
7. Never invent tests, diagnoses, or medications not visible in the image.

JSON SCHEMA:
{
  "classifiedType": "Blood Report | Prescription | Lab Report | Doctor Note | Imaging Report | Other",
  "extractedText": "clean full text transcription",
  "patientName": "string or empty",
  "patientAge": number or null,
  "patientSex": "Male" | "Female" | "Other" | "",
  "documentDate": "YYYY-MM-DD" or null,
  "healthcareProvider": "string or empty",
  "doctorName": "string or empty",
  "diagnoses": ["string"],
  "labResults": [
    {
      "testName": "string",
      "result": "exact printed value + unit",
      "numericValue": number or null,
      "unit": "string",
      "referenceRange": "string",
      "abnormalFlag": "NORMAL" | "HIGH" | "LOW" | "ABNORMAL" | "CRITICAL"
    }
  ],
  "prescriptions": [
    {
      "medicationName": "string",
      "dosage": "string",
      "frequency": "string",
      "duration": "string",
      "instructions": "string"
    }
  ]
}`;

    const candidateModels = Array.from(
      new Set([this.model || 'gemini-flash-lite-latest', 'gemini-flash-lite-latest'])
    );

    for (const model of candidateModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [
              {
                role: 'user',
                parts: [
                  { text: `Analyze this medical document accurately (category hint: ${documentType}).` },
                  { inlineData: { mimeType, data: base64Data } },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 8192,
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(25000),
        });

        if (res.ok) {
          const data = await res.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text && text.trim()) {
            const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
            const match = cleaned.match(/\{[\s\S]*\}/);
            if (match) {
              return JSON.parse(match[0]);
            }
          }
        } else {
          const errText = await res.text();
          console.warn(`Gemini Vision document extraction (${model}) HTTP ${res.status}:`, errText.slice(0, 140));
        }
      } catch (err) {
        console.warn(`Gemini Vision document extraction (${model}) error:`, err.message);
      }
    }

    return null;
  }

  /**
   * Wraps raw 16-bit signed mono PCM audio bytes into a standard playable WAV buffer.
   */
  pcmToWavBuffer(pcmBuffer, sampleRate = 24000, channels = 1, bitsPerSample = 16) {
    const byteRate = (sampleRate * channels * bitsPerSample) / 8;
    const blockAlign = (channels * bitsPerSample) / 8;
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + pcmBuffer.length, 4);
    header.write('WAVE', 8);
    header.write('fmt ', 12);
    header.writeUInt32LE(16, 16); // PCM chunk size
    header.writeUInt16LE(1, 20);  // PCM format
    header.writeUInt16LE(channels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(byteRate, 28);
    header.writeUInt16LE(blockAlign, 32);
    header.writeUInt16LE(bitsPerSample, 34);
    header.write('data', 36);
    header.writeUInt32LE(pcmBuffer.length, 40);
    return Buffer.concat([header, pcmBuffer]);
  }

  /**
   * Synthesizes natural, human-like neural speech (English or Telugu) via Gemini TTS.
   */
  async synthesizeSpeech({ text, language = 'en', voiceName = 'Sulafat' }) {
    this.reloadConfig();

    if (!this.apiKey || !this.isGemini) {
      throw new Error('TTS_UNAVAILABLE: Gemini API key is required for neural speech synthesis.');
    }

    const cleaned = String(text || '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/^\s*[-*•]\s+/gm, '')
      .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 2000);

    if (!cleaned) {
      throw new Error('INVALID_INPUT: Text is required for speech synthesis.');
    }

    // Use fastest Gemini neural TTS models (gemini-2.5-flash-preview-tts frequently times out >15s)
    const ttsModels = [
      'gemini-3.8-flash-lite-tts',
      'gemini-3.8-flash-tts',
      'gemini-3.1-flash-tts-preview',
    ];
    let lastError = null;

    for (const model of ttsModels) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: cleaned }] }],
            generationConfig: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
            },
          }),
          signal: AbortSignal.timeout(10000),
        });

        if (res.ok) {
          const data = await res.json();
          const inline = data.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          if (inline?.data) {
            const rawBuf = Buffer.from(inline.data, 'base64');
            const mime = String(inline.mimeType || '').toLowerCase();
            if (mime.includes('wav')) {
              return { buffer: rawBuf, contentType: 'audio/wav' };
            }
            const rateMatch = mime.match(/rate=(\d+)/);
            const sampleRate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
            return {
              buffer: this.pcmToWavBuffer(rawBuf, sampleRate),
              contentType: 'audio/wav',
            };
          }
        } else {
          const errText = await res.text();
          lastError = new Error(`TTS model ${model} returned ${res.status}: ${errText.slice(0, 140)}`);
        }
      } catch (err) {
        lastError = err;
      }
    }

    throw lastError || new Error('Neural speech synthesis failed.');
  }

  /**
   * Intelligent heuristic title fallback for offline or zero-LLM environments
   */
  heuristicFallbackTitle(rawText, preferredLanguage = 'en') {
    if (preferredLanguage === 'te') {
      return 'ఆరోగ్య సంప్రదింపు';
    }

    if (!rawText || typeof rawText !== 'string') return 'Health Consultation';

    // Remove common prefixes
    let text = rawText.trim()
      .replace(/^(can you|could you|please|i want to know|tell me|what are|what is|how do i|how to|i have|explain my|explain|why is my|why do i)\s+(about|the|some|a|an)?\s*/i, '')
      .replace(/[?!.]+$/, '')
      .trim();

    if (!text) return 'Health Consultation';

    // Capitalize first letter of words
    const words = text.split(/\s+/).slice(0, 6);
    if (words.length === 0) return 'Health Consultation';

    const title = words.map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
    return title.length > 45 ? `${title.substring(0, 42)}...` : title;
  }
}

module.exports = new LLMService();
