import { requireSupabase, isSupabaseConfigured, supabase } from '../lib/supabase';

export const authService = {
  isConfigured() {
    return isSupabaseConfigured;
  },

  async getSession() {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },

  onAuthStateChange(callback) {
    if (!isSupabaseConfigured || !supabase) {
      return { data: { subscription: { unsubscribe: () => {} } } };
    }
    return supabase.auth.onAuthStateChange((event, session) => {
      callback(event, session);
    });
  },

  async signIn({ email, password }) {
    const client = requireSupabase();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  },

  async signUp({ email, password, fullName, phone, role, bloodGroup, locality, lat, lng, preferredLanguage = 'en' }) {
    const client = requireSupabase();
    const safeRole = role === 'donor' ? 'donor' : 'requester';
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
          role: safeRole,
          blood_group: safeRole === 'donor' ? bloodGroup : null,
          locality,
          lat,
          lng,
          preferred_language: preferredLanguage,
        },
      },
    });
    if (error) throw error;
    return data;
  },

  async signOut() {
    if (!isSupabaseConfigured || !supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async resetPassword(email) {
    const client = requireSupabase();
    const redirectTo = `${window.location.origin}${import.meta.env.BASE_URL}#/forgot-password`;
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
  },

  async updatePassword(newPassword) {
    const client = requireSupabase();
    const { data, error } = await client.auth.updateUser({ password: newPassword });
    if (error) throw error;
    return data;
  },
};
