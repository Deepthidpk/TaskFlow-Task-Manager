import api from './api';

export const taskService = {
  async getTasks(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/tasks/', { params: cleanParams });
    return data;
  },

  async getTask(id) {
    const { data } = await api.get(`/tasks/${id}/`);
    return data;
  },

  async createTask(payload) {
    const { data } = await api.post('/tasks/', payload);
    return data;
  },

  async updateTask(id, payload) {
    const { data } = await api.put(`/tasks/${id}/`, payload);
    return data;
  },

  async patchTask(id, payload) {
    const { data } = await api.patch(`/tasks/${id}/`, payload);
    return data;
  },

  async deleteTask(id) {
    await api.delete(`/tasks/${id}/`);
  },

  async getDashboardStats() {
    const { data } = await api.get('/dashboard/stats/');
    return data;
  },

  async getAnalytics(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/analytics/', { params: cleanParams });
    return data;
  },

  async getTaskActivity(taskId, params = {}) {
    const { data } = await api.get(`/tasks/${taskId}/activity/`, { params });
    return data;
  },

  async getAllActivity(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
    );
    const { data } = await api.get('/activity/', { params: cleanParams });
    return data;
  },

  async getCategories() {
    const { data } = await api.get('/categories/');
    return data;
  },

  async createCategory(payload) {
    const { data } = await api.post('/categories/', payload);
    return data;
  },

  async updateCategory(id, payload) {
    const { data } = await api.patch(`/categories/${id}/`, payload);
    return data;
  },

  async deleteCategory(id) {
    await api.delete(`/categories/${id}/`);
  },

  async getTags() {
    const { data } = await api.get('/tags/');
    return data;
  },

  async createTag(payload) {
    const { data } = await api.post('/tags/', payload);
    return data;
  },

  async updateTag(id, payload) {
    const { data } = await api.patch(`/tags/${id}/`, payload);
    return data;
  },

  async deleteTag(id) {
    await api.delete(`/tags/${id}/`);
  },
};
