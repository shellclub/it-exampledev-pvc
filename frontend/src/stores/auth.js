import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { jwtDecode } from 'jwt-decode';
import api from '@/services/api';
import { storage } from '@/utils/storage';

export const useAuthStore = defineStore('auth', () => {
  const token = ref(storage.get('token'));
  const user = ref(storage.get('user'));

  /** อ่าน payload ของ JWT (ไม่ได้ตรวจลายเซ็น — backend เป็นผู้ตรวจ) */
  const payload = computed(() => {
    if (!token.value) return null;
    try {
      return jwtDecode(token.value);
    } catch {
      return null;
    }
  });

  const isLoggedIn = computed(() =>
    Boolean(payload.value && payload.value.exp * 1000 > Date.now())
  );
  const role = computed(() => user.value?.role || payload.value?.role || null);
  const mustChangePassword = computed(() =>
    Boolean(user.value?.mustChangePassword)
  );

  function setSession(data) {
    token.value = data.token;
    user.value = data.user;
    storage.set('token', data.token);
    storage.set('user', data.user);
  }

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    setSession(data.data);
    return data.data.user;
  }

  async function fetchMe() {
    const { data } = await api.get('/auth/me');
    user.value = data.data;
    storage.set('user', data.data);
    return data.data;
  }

  async function changePassword(currentPassword, newPassword) {
    const { data } = await api.put('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    setSession(data.data);
  }

  async function updateProfile(profile) {
    const { data } = await api.put(`/users/${user.value.id}`, profile);
    user.value = data.data;
    storage.set('user', data.data);
    return data.data;
  }

  function logout() {
    token.value = null;
    user.value = null;
    storage.remove('token');
    storage.remove('user');
  }

  return {
    token,
    user,
    isLoggedIn,
    role,
    mustChangePassword,
    login,
    fetchMe,
    changePassword,
    updateProfile,
    logout,
  };
});
