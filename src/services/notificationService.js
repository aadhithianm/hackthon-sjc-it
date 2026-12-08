import { requireSupabase, isSupabaseConfigured, supabase } from '../lib/supabase';

export const notificationService = {
  async getNotifications(userId, limit = 25) {
    const client = requireSupabase();
    const { data, error } = await client
      .from('notifications')
      .select('id, recipient_id, type, title, message, payload, is_read, is_urgent, read_at, created_at')
      .eq('recipient_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  },

  async markAsRead(notificationId) {
    const client = requireSupabase();
    const { error } = await client
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('id', notificationId);

    if (error) throw error;
  },

  async markAllAsRead(userId) {
    const client = requireSupabase();
    const { error } = await client
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('recipient_id', userId)
      .eq('is_read', false);

    if (error) throw error;
  },

  subscribeToUserNotifications(userId, onInsert) {
    if (!isSupabaseConfigured || !supabase || !userId) {
      return () => {};
    }

    const channel = supabase
      .channel(`notifications_${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => {
          if (payload?.new) onInsert(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};
