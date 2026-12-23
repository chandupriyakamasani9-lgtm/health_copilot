const PatientProfile = require('../models/PatientProfile');
const { sanitizeObjectId } = require('./idSanitizer');

/**
 * Resolves the active patient profile and returns a MongoDB filter that:
 * - For the primary profile, also includes legacy records where patientProfileId is null or missing.
 * - For secondary family profiles, strictly isolates records to that profileId only.
 */
async function resolveProfileFilter(userId, patientProfileId = null) {
  const cleanProfileId = sanitizeObjectId(patientProfileId);
  let profileDoc = null;

  if (cleanProfileId) {
    profileDoc = await PatientProfile.findOne({ _id: cleanProfileId, userId });
  }
  if (!profileDoc && userId) {
    profileDoc = await PatientProfile.findOne({ userId, isPrimary: true });
  }

  const profileFilter = profileDoc
    ? profileDoc.isPrimary
      ? {
          $or: [
            { patientProfileId: profileDoc._id },
            { patientProfileId: null },
            { patientProfileId: { $exists: false } },
          ],
        }
      : { patientProfileId: profileDoc._id }
    : {};

  return { profileDoc, profileFilter, cleanProfileId };
}

module.exports = { resolveProfileFilter };
