export const TRICHY_LOCALITIES = [
  {
    id: 'thillai_nagar',
    name: 'Thillai Nagar, Tiruchirappalli',
    nameTa: 'தில்லை நகர், திருச்சிராப்பள்ளி',
    hospital: 'Apollo Speciality Hospital',
    hospitalTa: 'அப்பல்லோ சிறப்பு மருத்துவமனை',
    lat: 10.8240,
    lng: 78.6869,
  },
  {
    id: 'tennur',
    name: 'Tennur, Tiruchirappalli',
    nameTa: 'தென்னூர், திருச்சிராப்பள்ளி',
    hospital: 'Kauvery Hospital Tennur',
    hospitalTa: 'காவேரி மருத்துவமனை தென்னூர்',
    lat: 10.8169,
    lng: 78.6889,
  },
  {
    id: 'puthur',
    name: 'Puthur, Tiruchirappalli',
    nameTa: 'புத்தூர், திருச்சிராப்பள்ளி',
    hospital: 'MGMGH Blood Bank (Govt Hospital)',
    hospitalTa: 'மகாத்மா காந்தி அரசு மருத்துவமனை இரத்த வங்கி',
    lat: 10.8155,
    lng: 78.6805,
  },
  {
    id: 'srirangam',
    name: 'Srirangam, Tiruchirappalli',
    nameTa: 'ஸ்ரீரங்கம், திருச்சிராப்பள்ளி',
    hospital: 'Srirangam Govt Hospital',
    hospitalTa: 'ஸ்ரீரங்கம் அரசு மருத்துவமனை',
    lat: 10.8625,
    lng: 78.6932,
  },
  {
    id: 'cantonment',
    name: 'Cantonment, Tiruchirappalli',
    nameTa: 'கண்டோன்மென்ட், திருச்சிராப்பள்ளி',
    hospital: 'Frontline Hospital',
    hospitalTa: 'ஃபிரன்ட்லைன் மருத்துவமனை',
    lat: 10.8020,
    lng: 78.6860,
  },
  {
    id: 'kk_nagar',
    name: 'KK Nagar, Tiruchirappalli',
    nameTa: 'கே.கே. நகர், திருச்சிராப்பள்ளி',
    hospital: 'CSI Mission General Hospital',
    hospitalTa: 'சி.எஸ்.ஐ மிஷன் பொது மருத்துவமனை',
    lat: 10.7852,
    lng: 78.6852,
  },
  {
    id: 'woraiyur',
    name: 'Woraiyur, Tiruchirappalli',
    nameTa: 'உறையூர், திருச்சிராப்பள்ளி',
    hospital: 'GVN Riverside Hospital',
    hospitalTa: 'ஜி.வி.என் ரிவர்சைடு மருத்துவமனை',
    lat: 10.8245,
    lng: 78.6745,
  },
  {
    id: 'golden_rock',
    name: 'Golden Rock (Ponmalai), Tiruchirappalli',
    nameTa: 'பொன்மலை, திருச்சிராப்பள்ளி',
    hospital: 'Southern Railway Divisional Hospital',
    hospitalTa: 'தெற்கு ரயில்வே மருத்துவமனை',
    lat: 10.7932,
    lng: 78.7072,
  },
  {
    id: 'thiruverumbur',
    name: 'BHEL Township, Thiruverumbur',
    nameTa: 'திருவெறும்பூர், திருச்சிராப்பள்ளி',
    hospital: 'BHEL Main Hospital',
    hospitalTa: 'பி.ஹெச்.இ.எல் மருத்துவமனை',
    lat: 10.7848,
    lng: 78.7785,
  },
];

export const COMPATIBILITY_MAP = {
  'O-': ['O-'],
  'O+': ['O+', 'O-'],
  'A-': ['A-', 'O-'],
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'],
};

export function getCompatibilityRank(donorGroup, recipientGroup, mode = 'priority') {
  if (!donorGroup || !recipientGroup) return 0;
  if (donorGroup === recipientGroup) return 1;
  if (mode === 'exact') return 0;
  const allowed = COMPATIBILITY_MAP[recipientGroup] || [];
  return allowed.includes(donorGroup) ? 2 : 0;
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const clamped = Math.min(1, Math.max(0, a));
  return 6371 * 2 * Math.asin(Math.sqrt(clamped));
}

export const COOLDOWN_DAYS = 90;

export function getDonationEligibility(lastDonationDate, now = new Date()) {
  if (!lastDonationDate) {
    return { eligible: true, daysRemaining: 0, nextEligibleDate: null };
  }
  const last = new Date(lastDonationDate);
  const nextEligibleDate = new Date(last.getTime() + COOLDOWN_DAYS * 24 * 60 * 60 * 1000);
  const diffMs = nextEligibleDate.getTime() - now.getTime();
  if (diffMs <= 0) {
    return { eligible: true, daysRemaining: 0, nextEligibleDate };
  }
  return {
    eligible: false,
    daysRemaining: Math.ceil(diffMs / (24 * 60 * 60 * 1000)),
    nextEligibleDate,
  };
}
