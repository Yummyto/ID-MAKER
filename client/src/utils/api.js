import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Student endpoints
export const getStudents = () => api.get('/students');
export const getStudent = (id) => api.get(`/students/${id}`);
export const createStudent = (data) => api.post('/students', data);
export const updateStudent = (id, data) => api.put(`/students/${id}`, data);
export const deleteStudent = (id) => api.delete(`/students/${id}`);
export const saveStudentPhoto = (studentId, imageData) =>
  api.post(`/students/${studentId}/photo-base64`, { image: imageData });

// Export endpoint — returns blob
export const exportStudentsXlsx = () =>
  api.get('/students/export/xlsx', { responseType: 'blob' });

export default api;
