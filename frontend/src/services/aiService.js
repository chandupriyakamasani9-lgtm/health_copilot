import api from './api';

export const aiService = {
  /**
   * Upload an attachment file for chat
   */
  async uploadAttachment(file, onUploadProgress = null, patientProfileId = null) {
    const formData = new FormData();
    formData.append('file', file);
    if (patientProfileId && patientProfileId !== 'undefined' && patientProfileId !== 'null') {
      formData.append('patientProfileId', patientProfileId);
    }
    return await api.post('/ai/upload-attachment', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    });
  },

  /**
   * Sends user message, attachments, and prior conversation history to POST /api/chat.
   */
  async sendChat(message, conversationId = null, history = [], signal = null, attachments = [], preferredLanguage = null, patientProfileId = null) {
    const cleanId = typeof patientProfileId === 'object' && patientProfileId !== null
      ? (patientProfileId.patientProfileId || patientProfileId._id || patientProfileId.id)
      : patientProfileId;
    const finalProfileId = (cleanId && cleanId !== 'undefined' && cleanId !== 'null' && cleanId !== '[object Object]') ? cleanId : null;

    return await api.post(
      '/chat',
      {
        message,
        question: message,
        conversationId,
        history,
        attachments,
        preferredLanguage,
        patientProfileId: finalProfileId,
      },
      signal ? { signal } : undefined
    );
  },

  async getConversations(signal = null, patientProfileId = null) {
    const params = {};
    if (patientProfileId && patientProfileId !== 'undefined' && patientProfileId !== 'null') {
      params.patientProfileId = patientProfileId;
    }
    const config = {};
    if (signal) config.signal = signal;
    if (Object.keys(params).length > 0) config.params = params;
    return await api.get('/ai/conversations', Object.keys(config).length > 0 ? config : undefined);
  },

  async getMessages(conversationId, signal = null) {
    return await api.get(`/ai/conversations/${conversationId}/messages`, signal ? { signal } : undefined);
  },

  async deleteConversation(conversationId) {
    return await api.delete(`/ai/conversations/${conversationId}`);
  },

  async renameConversation(conversationId, title) {
    return await api.put(`/ai/conversations/${conversationId}`, { title });
  },

  async summarizeDocument(documentId) {
    return await api.post(`/ai/summarize/${documentId}`);
  },
};

export default aiService;
