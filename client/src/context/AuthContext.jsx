import { createContext, useContext, useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  registerPatient as registerRequest,
} from '../services/authService';
import { uploadProfilePhoto } from '../services/careService';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [profilePhotos, setProfilePhotos] = useState({});
  const authRequestVersion = useRef(0);

  useEffect(() => {
    let active = true;
    const requestVersion = ++authRequestVersion.current;
    // Drop legacy mock sessions that may contain fixture passwords.
    try {
      localStorage.removeItem('mediassist_auth');
    } catch {
      // Storage may be disabled; authentication still uses the httpOnly cookie.
    }

    getCurrentUser()
      .then(({ user }) => {
        if (active && authRequestVersion.current === requestVersion && user) {
          setAuth({ role: user.role, user });
        }
      })
      .catch(() => {
        if (active && authRequestVersion.current === requestVersion) setAuth(null);
      })
      .finally(() => {
        if (active && authRequestVersion.current === requestVersion) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const getProfilePhoto = useCallback(
    (entityId) => (entityId ? profilePhotos[entityId] || (auth?.user?.id === entityId ? auth.user.profilePhotoUrl : null) : null),
    [auth, profilePhotos],
  );

  const setPatientProfilePhoto = useCallback(async (patientId, file) => {
    const photoUrl = await uploadProfilePhoto(patientId, file);
    setProfilePhotos((prev) => ({ ...prev, [patientId]: photoUrl }));
    setAuth((prev) => prev?.user?.id === patientId
      ? { ...prev, user: { ...prev.user, profilePhotoUrl: photoUrl } }
      : prev);
  }, []);

  const setDoctorProfilePhotoAdmin = useCallback(async (doctorId, file) => {
    const photoUrl = await uploadProfilePhoto(doctorId, file);
    setProfilePhotos((prev) => ({ ...prev, [doctorId]: photoUrl }));
    return photoUrl;
  }, []);

  const login = useCallback(async (credentials) => {
    authRequestVersion.current += 1;
    try {
      const session = await loginRequest(credentials);
      setAuth(session);
      return session;
    } finally {
      setLoading(false);
    }
  }, []);

  const registerPatient = useCallback((form) => registerRequest(form), []);

  const clearSession = useCallback(() => {
    authRequestVersion.current += 1;
    setAuth(null);
  }, []);

  const logout = useCallback(async () => {
    authRequestVersion.current += 1;
    try {
      await logoutRequest();
    } catch {
      // Clear the local identity even if the API is temporarily unavailable.
    }
    setAuth(null);
  }, []);

  const value = useMemo(
    () => ({
      auth,
      user: auth?.user ?? null,
      role: auth?.role ?? null,
      loading,
      login,
      logout,
      clearSession,
      registerPatient,
      isAuthenticated: Boolean(auth?.user),
      getProfilePhoto,
      setPatientProfilePhoto,
      setDoctorProfilePhotoAdmin,
      profilePhotos,
    }),
    [auth, loading, login, logout, clearSession, registerPatient, profilePhotos, getProfilePhoto, setPatientProfilePhoto, setDoctorProfilePhotoAdmin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
