import api from './api';

export const adminService = {
  async getDashboard() {
    const { data } = await api.get('/admin/dashboard/');
    return data;
  },

  async getUsers(params = {}) {
    const { data } = await api.get('/admin/users/', { params });
    return data;
  },

  async getUser(id) {
    const { data } = await api.get(`/admin/users/${id}/`);
    return data;
  },

  async activateUser(id) {
    const { data } = await api.patch(`/admin/users/${id}/activate/`);
    return data;
  },

  async deactivateUser(id) {
    const { data } = await api.patch(`/admin/users/${id}/deactivate/`);
    return data;
  },
};
