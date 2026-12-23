import api from './api';

const extractId = (param) => {
  if (!param) return null;
  const id = typeof param === 'object' ? (param.patientProfileId || param._id || param.id) : param;
  if (!id || id === 'undefined' || id === 'null' || id === '[object Object]') return null;
  return id;
};

export const timelineService = {
  async getTimeline(patientProfileId = null) {
    const params = {};
    const cleanId = extractId(patientProfileId);
    if (cleanId) params.patientProfileId = cleanId;
    return await api.get('/timeline', { params });
  },
};

export default timelineService;
