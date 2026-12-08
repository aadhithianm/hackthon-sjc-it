import { requireSupabase } from '../lib/supabase';

export const profileService = {
  async getMyProfile(userId) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('profiles')
      .select(
        'id, full_name, email, phone, role, blood_group, lat, lng, address, locality, is_available, last_donation_date, total_donations, organization_name, account_status, preferred_language, created_at'
      )
      .eq('id', userId)
      .single();

    if (error) throw error;
    return data;
  },

  async updateMyProfile(userId, updates) {
    const client = requireSupabase();
    const allowed = {};
    const fields = [
      'full_name',
      'phone',
      'blood_group',
      'lat',
      'lng',
      'address',
      'locality',
      'is_available',
      'organization_name',
      'preferred_language',
    ];
    for (const key of fields) {
      if (updates[key] !== undefined) {
        allowed[key] = updates[key];
      }
    }

    const { data, error } = await client
      .from('profiles')
      .update(allowed)
      .eq('id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  async toggleAvailability(userId, currentAvailability) {
    return this.updateMyProfile(userId, { is_available: !currentAvailability });
  },
};
