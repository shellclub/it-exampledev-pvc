import { defineStore } from 'pinia';
import { jwtDecode } from 'jwt-decode';
import api from '@/api';

const load = (k) => JSON.parse(localStorage.getItem(k) || 'null');

export const useAuth = defineStore('auth', {
  state: () => ({ token: load('token'), user: load('user') }),
  getters: {
    // token หมดอายุ = ถือว่ายังไม่ล็อกอิน
    loggedIn: (s) => Boolean(s.token) && jwtDecode(s.token).exp * 1000 > Date.now(),
  },
  actions: {
    save({ token, user }) {
      this.token = token;
      this.user = user;
      localStorage.setItem('token', JSON.stringify(token));
      localStorage.setItem('user', JSON.stringify(user));
    },
    async login(email, password) {
      this.save((await api.post('/auth/login', { email, password })).data);
    },
    async changePassword(currentPassword, newPassword) {
      this.save((await api.put('/auth/change-password', { currentPassword, newPassword })).data);
    },
    async refresh() {
      this.user = (await api.get('/auth/me')).data;
      localStorage.setItem('user', JSON.stringify(this.user));
    },
    logout() {
      this.token = null;
      this.user = null;
      localStorage.clear();
    },
  },
});
