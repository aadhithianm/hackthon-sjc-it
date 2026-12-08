import { requireSupabase, isSupabaseConfigured, supabase } from '../lib/supabase';

export const coordinatorService = {
  async getCoordinatorMetrics() {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_coordinator_metrics');
    if (error) throw error;
    return data;
  },

  async getAllRequests(filters = {}) {
    const client = requireSupabase();
    let query = client
      .from('blood_requests')
      .select(
        'id, requester_id, blood_group, units_needed, urgency, compatibility_mode, status, lat, lng, address, locality, hospital_name, search_radius_km, notes, accepted_donor_id, matched_at, fulfilled_at, expires_at, created_at'
      )
      .order('created_at', { ascending: false });

    if (filters.status) query = query.eq('status', filters.status);
    if (filters.urgency) query = query.eq('urgency', filters.urgency);
    if (filters.bloodGroup) query = query.eq('blood_group', filters.bloodGroup);

    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  },

  async expireStaleRequests() {
    const client = requireSupabase();
    const { data, error } = await client.rpc('expire_stale_requests');
    if (error) throw error;
    return data;
  },

  async assignDonor(requestId, donorId) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('coordinator_assign_donor', {
      p_request_id: requestId,
      p_donor_id: donorId,
    });
    if (error) throw error;
    return data;
  },

  subscribeToAllRequests(onChange) {
    if (!isSupabaseConfigured || !supabase) return () => {};
    const channel = supabase
      .channel('coordinator_blood_requests')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'blood_requests',
        },
        () => onChange()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
