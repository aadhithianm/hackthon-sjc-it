import { requireSupabase, isSupabaseConfigured, supabase } from '../lib/supabase';

export const requestService = {
  async createRequestAndMatch({
    bloodGroup,
    unitsNeeded,
    urgency,
    compatibilityMode,
    lat,
    lng,
    locality,
    hospitalName = '',
    address = '',
    searchRadiusKm = 15,
    notes = '',
  }) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('create_blood_request_and_match', {
      p_blood_group: bloodGroup,
      p_units_needed: Number(unitsNeeded),
      p_urgency: urgency,
      p_compatibility_mode: compatibilityMode,
      p_lat: Number(lat),
      p_lng: Number(lng),
      p_locality: locality,
      p_hospital_name: hospitalName,
      p_address: address,
      p_search_radius_km: Number(searchRadiusKm),
      p_notes: notes,
    });

    if (error) throw error;
    return data;
  },

  async acceptRequest(requestId) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('accept_blood_request', {
      p_request_id: requestId,
    });

    if (error) throw error;
    return data;
  },

  async transitionStatus(requestId, newStatus) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('transition_request_status', {
      p_request_id: requestId,
      p_new_status: newStatus,
    });

    if (error) throw error;
    return data;
  },

  async getMyRequests(userId) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('blood_requests')
      .select(
        'id, requester_id, blood_group, units_needed, urgency, compatibility_mode, status, lat, lng, address, locality, hospital_name, search_radius_km, notes, accepted_donor_id, matched_at, fulfilled_at, expires_at, created_at'
      )
      .eq('requester_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  },

  async getDonorFeed() {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_donor_feed');
    if (error) throw error;
    return data || [];
  },

  async getRequestMatches(requestId) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_request_matches', {
      p_request_id: requestId,
    });
    if (error) throw error;
    return data || [];
  },

  async getMatchedContact(requestId) {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_matched_contact', {
      p_request_id: requestId,
    });
    if (error) throw error;
    return data;
  },

  async getPublicWardBoard(limit = 6) {
    if (!isSupabaseConfigured || !supabase) return [];
    const { data, error } = await supabase.rpc('get_public_ward_board', {
      p_limit: limit,
    });
    if (!error && Array.isArray(data)) return data;

    // Fallback for authenticated sessions if public RPC is not deployed yet
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData?.session) {
      const { data: rows, error: qErr } = await supabase
        .from('blood_requests')
        .select('id, blood_group, units_needed, urgency, status, locality, hospital_name, created_at')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (!qErr && Array.isArray(rows)) return rows;
    }
    return [];
  },

  subscribeToPublicWardBoard(onChange) {
    if (!isSupabaseConfigured || !supabase) return () => {};
    const channel = supabase
      .channel('public_ward_board')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'blood_requests',
        },
        (payload) => onChange(payload)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },

  async getEligibleDonorPreview({ bloodGroup, compatibilityMode = 'priority', lat, lng }) {
    if (!isSupabaseConfigured || !supabase) return null;
    const { data, error } = await supabase.rpc('get_eligible_donor_preview', {
      p_blood_group: bloodGroup,
      p_compatibility_mode: compatibilityMode,
      p_lat: Number(lat),
      p_lng: Number(lng),
    });
    if (error) return null;
    return data;
  },

  subscribeToRequesterUpdates(userId, onChange) {
    if (!isSupabaseConfigured || !supabase || !userId) return () => {};
    const channel = supabase
      .channel(`requester_requests_${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'blood_requests',
          filter: `requester_id=eq.${userId}`,
        },
        (payload) => onChange(payload)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
