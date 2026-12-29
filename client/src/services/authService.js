import api from './api';

function getErrorMessage(error, fallback) {
  return error.response?.data?.error?.message || error.message || fallback;
}

export async function login(credentials) {
  try {
    const { data } = await api.post('/auth/login', credentials);
    return { role: data.user.role, user: data.user };
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Login failed'));
  }
}

export async function registerPatient(form) {
  try {
    const { data } = await api.post('/auth/register', form);
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Registration failed'));
  }
}

export async function logout() {
  try {
    await api.post('/auth/logout');
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Logout failed'));
  }
}

export async function getCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function resetPassword({ email, password, confirmPassword }) {
  try {
    const { data } = await api.post('/auth/reset-password', { email, password, confirmPassword });
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Unable to reset password'));
  }
}

export async function generateRecoveryCode(currentPassword) {
  try {
    const { data } = await api.post('/auth/generate-recovery-code', { currentPassword });
    return data;
  } catch (error) {
    throw new Error(getErrorMessage(error, 'Unable to generate recovery code'));
  }
}
