import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';
import { profileService } from '../services/profileService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (activeSession) => {
    if (!activeSession?.user?.id) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const profile = await profileService.getMyProfile(activeSession.user.id);
      if (profile.account_status !== 'active') {
        await authService.signOut();
        setSession(null);
        setUser(null);
      } else {
        setUser(profile);
      }
    } catch (error) {
      console.error('Failed to load user profile:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const init = async () => {
      if (!authService.isConfigured()) {
        if (mounted) setLoading(false);
        return;
      }
      try {
        const currentSession = await authService.getSession();
        if (!mounted) return;
        setSession(currentSession);
        await loadProfile(currentSession);
      } catch (err) {
        console.error('Session restore failed:', err);
        if (mounted) setLoading(false);
      }
    };

    init();

    const { data } = authService.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      loadProfile(nextSession);
    });

    return () => {
      mounted = false;
      data?.subscription?.unsubscribe?.();
    };
  }, [loadProfile]);

  const refreshProfile = useCallback(async () => {
    if (!session?.user?.id) return null;
    const profile = await profileService.getMyProfile(session.user.id);
    setUser(profile);
    return profile;
  }, [session]);

  const signOut = useCallback(async () => {
    await authService.signOut();
    setSession(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((updates) => {
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        loading,
        signOut,
        refreshProfile,
        updateUser,
        isAuthenticated: Boolean(session && user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthContext;
