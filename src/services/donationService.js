import { requireSupabase } from '../lib/supabase';

export const donationService = {
  async getDonationHistory(userId, role) {
    const client = requireSupabase();
    let query = client
      .from('donations')
      .select('id, request_id, donor_id, requester_id, blood_group, status, completed_at, created_at')
      .order('created_at', { ascending: false });

    if (role === 'donor') {
      query = query.eq('donor_id', userId);
    } else if (role === 'requester') {
      query = query.eq('requester_id', userId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },
};
