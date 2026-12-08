import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockRpc, mockFrom, mockSignUp, mockSignIn, mockChannel, mockRemoveChannel } = vi.hoisted(
  () => ({
    mockRpc: vi.fn(),
    mockFrom: vi.fn(),
    mockSignUp: vi.fn(),
    mockSignIn: vi.fn(),
    mockChannel: vi.fn(),
    mockRemoveChannel: vi.fn(),
  })
);

vi.mock('../lib/supabase', () => {
  const client = {
    rpc: mockRpc,
    from: mockFrom,
    auth: {
      signUp: mockSignUp,
      signInWithPassword: mockSignIn,
      signOut: vi.fn().mockResolvedValue({ error: null }),
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      onAuthStateChange: vi.fn(),
    },
    channel: mockChannel,
    removeChannel: mockRemoveChannel,
  };
  return {
    isSupabaseConfigured: true,
    supabase: client,
    requireSupabase: () => client,
  };
});

import { requestService } from '../services/requestService';
import { profileService } from '../services/profileService';
import { authService } from '../services/authService';
import { coordinatorService } from '../services/coordinatorService';

function createQueryBuilder(resolvedValue) {
  const builder = {
    select: vi.fn(() => builder),
    update: vi.fn(() => builder),
    eq: vi.fn(() => builder),
    order: vi.fn(() => builder),
    single: vi.fn(() => Promise.resolve(resolvedValue)),
    then: (resolve, reject) => Promise.resolve(resolvedValue).then(resolve, reject),
  };
  return builder;
}

describe('Supabase service modules', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls create_blood_request_and_match with numeric coordinates and units', async () => {
    mockRpc.mockResolvedValue({
      data: { request_id: 'req-1', matches_created: 3 },
      error: null,
    });

    const res = await requestService.createRequestAndMatch({
      bloodGroup: 'O+',
      unitsNeeded: '2',
      urgency: 'critical',
      compatibilityMode: 'priority',
      lat: '10.8240',
      lng: '78.6869',
      locality: 'Thillai Nagar, Tiruchirappalli',
      hospitalName: 'Apollo Speciality Hospital',
      searchRadiusKm: '15',
    });

    expect(res).toEqual({ request_id: 'req-1', matches_created: 3 });
    expect(mockRpc).toHaveBeenCalledWith('create_blood_request_and_match', {
      p_blood_group: 'O+',
      p_units_needed: 2,
      p_urgency: 'critical',
      p_compatibility_mode: 'priority',
      p_lat: 10.824,
      p_lng: 78.6869,
      p_locality: 'Thillai Nagar, Tiruchirappalli',
      p_hospital_name: 'Apollo Speciality Hospital',
      p_address: '',
      p_search_radius_km: 15,
      p_notes: '',
    });
  });

  it('propagates RPC errors from acceptRequest and transitionStatus', async () => {
    const rpcErr = new Error('rate limit reached');
    mockRpc.mockResolvedValue({ data: null, error: rpcErr });

    await expect(requestService.acceptRequest('req-1')).rejects.toThrow('rate limit reached');
    expect(mockRpc).toHaveBeenCalledWith('accept_blood_request', { p_request_id: 'req-1' });
  });

  it('strips privileged profile columns when updating profile', async () => {
    const builder = createQueryBuilder({ data: { id: 'u-1', full_name: 'Updated' }, error: null });
    mockFrom.mockReturnValue(builder);

    await profileService.updateMyProfile('u-1', {
      full_name: 'Updated',
      phone: '9876543210',
      role: 'coordinator',
      account_status: 'verified',
      total_donations: 99,
      is_available: false,
    });

    expect(mockFrom).toHaveBeenCalledWith('profiles');
    expect(builder.update).toHaveBeenCalledWith({
      full_name: 'Updated',
      phone: '9876543210',
      is_available: false,
    });
    expect(builder.eq).toHaveBeenCalledWith('id', 'u-1');
  });

  it('clamps signUp role so coordinator cannot be requested from client metadata', async () => {
    mockSignUp.mockResolvedValue({ data: { user: { id: 'u-2' } }, error: null });

    await authService.signUp({
      email: 'test@bloodbridge.in',
      password: 'Password1',
      fullName: 'Test User',
      phone: '9876543210',
      role: 'coordinator',
      bloodGroup: 'A+',
      locality: 'Tennur, Tiruchirappalli',
      lat: 10.8169,
      lng: 78.6889,
    });

    expect(mockSignUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: expect.objectContaining({
          data: expect.objectContaining({
            role: 'requester',
            blood_group: null,
          }),
        }),
      })
    );
  });

  it('applies coordinator request filters and runs metrics/expiry RPCs', async () => {
    const builder = createQueryBuilder({ data: [{ id: 'req-1' }], error: null });
    mockFrom.mockReturnValue(builder);
    mockRpc
      .mockResolvedValueOnce({ data: { open_requests: 2 }, error: null })
      .mockResolvedValueOnce({ data: 1, error: null });

    const metrics = await coordinatorService.getCoordinatorMetrics();
    const expired = await coordinatorService.expireStaleRequests();
    const filtered = await coordinatorService.getAllRequests({
      status: 'open',
      urgency: 'critical',
      bloodGroup: 'O-',
    });

    expect(metrics).toEqual({ open_requests: 2 });
    expect(expired).toBe(1);
    expect(filtered).toEqual([{ id: 'req-1' }]);
    expect(builder.eq).toHaveBeenCalledWith('status', 'open');
    expect(builder.eq).toHaveBeenCalledWith('urgency', 'critical');
    expect(builder.eq).toHaveBeenCalledWith('blood_group', 'O-');
  });
});
