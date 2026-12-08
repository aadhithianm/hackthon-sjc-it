export const formatDistanceToNow = (date, lang = 'en') => {
  if (!date) return '';
  const now = new Date();
  const past = new Date(date);
  const diffMs = now - past;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (lang === 'ta') {
    if (diffSecs < 60) return 'இப்போது';
    if (diffMins < 60) return `${diffMins} நிமிடம் முன்`;
    if (diffHours < 24) return `${diffHours} மணி முன்`;
    if (diffDays < 7) return `${diffDays} நாள் முன்`;
    return past.toLocaleDateString('ta-IN');
  }

  if (diffSecs < 60) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return past.toLocaleDateString('en-IN');
};

export const formatDate = (date, lang = 'en') => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (date, lang = 'en') => {
  if (!date) return '—';
  return new Date(date).toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getTimeRemaining = (expiresAt, lang = 'en') => {
  if (!expiresAt) return { expired: true, text: lang === 'ta' ? 'காலாவதி' : 'Expired' };
  const now = new Date();
  const expiry = new Date(expiresAt);
  const diff = expiry - now;

  if (diff <= 0) return { expired: true, text: lang === 'ta' ? 'காலாவதியானது' : 'Expired' };

  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);

  return {
    expired: false,
    hours,
    minutes,
    seconds,
    text:
      hours > 0
        ? `${hours}h ${minutes}m`
        : `${minutes}:${seconds.toString().padStart(2, '0')}`,
  };
};
