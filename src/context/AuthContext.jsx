import { createContext, useContext, useMemo, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'mediassist_auth';
const PHOTOS_KEY = 'mediassist_profile_photos';

function loadPhotos() {
  try {
    return JSON.parse(localStorage.getItem(PHOTOS_KEY)) || {};
  } catch {
    return {};
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [profilePhotos, setProfilePhotos] = useState(loadPhotos);

  useEffect(() => {
    if (auth) localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
    else localStorage.removeItem(STORAGE_KEY);
  }, [auth]);

  useEffect(() => {
    localStorage.setItem(PHOTOS_KEY, JSON.stringify(profilePhotos));
  }, [profilePhotos]);

  const getProfilePhoto = useCallback(
    (entityId) => (entityId ? profilePhotos[entityId] : null),
    [profilePhotos],
  );

  const setPatientProfilePhoto = useCallback((patientId, dataUrl) => {
    setProfilePhotos((prev) => ({ ...prev, [patientId]: dataUrl }));
    setAuth((prev) =>
      prev?.user?.id === patientId
        ? { ...prev, user: { ...prev.user, profileImage: dataUrl } }
        : prev,
    );
  }, []);

  const setDoctorProfilePhotoAdmin = useCallback((doctorId, dataUrl) => {
    setProfilePhotos((prev) => ({ ...prev, [doctorId]: dataUrl }));
  }, []);

  const value = useMemo(
    () => ({
      auth,
      user: auth?.user ?? null,
      role: auth?.role ?? null,
      login: (session) => setAuth(session),
      logout: () => setAuth(null),
      isAuthenticated: Boolean(auth?.user),
      getProfilePhoto,
      setPatientProfilePhoto,
      setDoctorProfilePhotoAdmin,
      profilePhotos,
    }),
    [auth, profilePhotos, getProfilePhoto, setPatientProfilePhoto, setDoctorProfilePhotoAdmin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
