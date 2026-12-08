import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { requestService } from '../../services/requestService';
import { BLOOD_GROUP_OPTIONS, createRequestSchema } from '../../utils/validations';
import { TRICHY_LOCALITIES } from '../../utils/trichyLocations';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Badge, Card } from '../../components/common';
import { Button } from '../../components/ui/Button';
import { toast } from 'sonner';
import { Droplets, MapPin, Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';

const CreateRequest = () => {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [submitting, setSubmitting] = useState(false);
  const [gpsCoords, setGpsCoords] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [result, setResult] = useState(null);

  const form = useForm({
    resolver: zodResolver(createRequestSchema),
    defaultValues: {
      bloodGroup: 'O+',
      unitsNeeded: 1,
      urgency: 'critical',
      compatibilityMode: 'priority',
      locality: TRICHY_LOCALITIES[1].name,
      hospitalName: TRICHY_LOCALITIES[1].hospital,
      searchRadiusKm: 15,
      notes: '',
    },
  });

  const selectedBloodGroup = useWatch({ control: form.control, name: 'bloodGroup' });
  const selectedLocality = useWatch({ control: form.control, name: 'locality' });

  const handleLocalityChange = (name) => {
    form.setValue('locality', name);
    const match = TRICHY_LOCALITIES.find((l) => l.name === name);
    if (match) {
      form.setValue('hospitalName', lang === 'ta' ? match.hospitalTa : match.hospital);
      setGpsCoords(null);
    }
  };

  const detectGps = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in this browser');
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsLoading(false);
        toast.success('GPS coordinates captured');
      },
      () => {
        setGpsLoading(false);
        toast.error('Unable to read GPS; using selected Tiruchirappalli area');
      }
    );
  };

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const selectedLoc = TRICHY_LOCALITIES.find((l) => l.name === data.locality) || TRICHY_LOCALITIES[0];
      const lat = gpsCoords?.lat ?? selectedLoc.lat;
      const lng = gpsCoords?.lng ?? selectedLoc.lng;

      const res = await requestService.createRequestAndMatch({
        ...data,
        lat,
        lng,
        address: data.hospitalName ? `${data.hospitalName}, ${data.locality}` : data.locality,
      });

      setResult(res);
      toast.success(`Request active — ${res.matched_count} donor(s) ranked & notified`);
    } catch (err) {
      toast.error(err.message || 'Could not create request');
    } finally {
      setSubmitting(false);
    }
  };

  const homePath = user?.role === 'coordinator' ? '/coordinator' : '/requester';

  if (result) {
    return (
      <Card className="max-w-2xl mx-auto p-6 space-y-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-6 h-6 text-[#0F766E] flex-shrink-0 mt-0.5" strokeWidth={1.75} />
          <div>
            <h1 className="font-display text-xl font-semibold text-[#111827]">
              {lang === 'ta'
                ? `கோரிக்கை அனுப்பப்பட்டது · ${result.matched_count} கொடையாளர்கள்`
                : `Request active · ${result.matched_count} donor(s) notified`}
            </h1>
            <p className="text-sm text-[#374151] mt-1">{t.common.phoneLocked}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2" aria-label="Request progress">
          {['open', 'matched', 'fulfilled'].map((st, idx) => (
            <div key={st} className="space-y-1">
              <div className={`h-1.5 rounded-full ${idx === 0 ? 'bg-[#0F766E]' : 'bg-[#DFE5EE]'}`} />
              <p className={`text-[11px] font-medium ${idx === 0 ? 'text-[#111827]' : 'text-[#4B5563]'}`}>
                {t.status[st]}
              </p>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-medium text-[#111827]">{t.actions.rankedDonors}</h2>
          {(result.matches || []).length === 0 ? (
            <p className="text-sm text-[#374151]">
              No donors matched within the radius right now; the request remains open for incoming donors.
            </p>
          ) : (
            <div className="divide-y divide-[#DDE3EC] border border-[#DDE3EC] rounded-[10px]">
              {result.matches.map((m, idx) => (
                <div key={m.donor_id} className="p-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium text-[#111827]">
                      #{idx + 1} {m.display_name} ·{' '}
                      <span className="font-mono-tabular text-[#A3122D]">{m.blood_group}</span>
                    </p>
                    <p className="text-xs text-[#374151]">
                      {m.locality} · <span className="font-mono-tabular">{m.distance_km} km</span> ·{' '}
                      {m.total_donations} {t.common.donationsCount}
                    </p>
                  </div>
                  <Badge variant={m.compatibility_rank === 1 ? 'normal' : 'default'}>
                    {m.compatibility_rank === 1 ? t.common.exactMatch : t.common.compatibleMatch}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link to={homePath}>
            <Button>
              {lang === 'ta' ? 'நிலையை கண்காணிக்க' : 'Track status'}{' '}
              <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
            </Button>
          </Link>
          <Button variant="outline" onClick={() => setResult(null)}>
            {lang === 'ta' ? 'மற்றொரு கோரிக்கை' : 'Raise another'}
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="font-display text-2xl font-semibold text-[#111827]">{t.nav.createRequest}</h1>
        <p className="text-sm text-[#374151] mt-0.5">
          {lang === 'ta'
            ? '90+ நாட்கள் இடைவெளியுடன் தகுதியான திருச்சி கொடையாளர்களை வரிசைப்படுத்தும்'
            : 'Ranks compatible Tiruchirappalli donors with a 90+ day donation gap'}
        </p>
      </div>

      <Card className="p-5 sm:p-6">
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <span className="block text-sm font-medium text-[#111827] mb-2">
              {lang === 'ta' ? 'தேவையான இரத்த வகை' : 'Blood group required'}
            </span>
            <div className="grid grid-cols-4 gap-2">
              {BLOOD_GROUP_OPTIONS.map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => form.setValue('bloodGroup', bg)}
                  className={`h-10 rounded-[8px] border font-mono-tabular font-semibold text-sm cursor-pointer ${
                    selectedBloodGroup === bg
                      ? 'border-[#A3122D] bg-[#FDF2F4] text-[#860D23]'
                      : 'border-[#C2CBD9] bg-white text-[#374151] hover:bg-[#F4F6F9]'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="req-units" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'அலகுகள்' : 'Units'}
              </label>
              <select
                id="req-units"
                {...form.register('unitsNeeded', { valueAsNumber: true })}
                className="w-full h-10 px-3 border border-[#C2CBD9] rounded-[8px] text-sm bg-white"
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>{n} {t.common.unitsLabel}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="req-urgency" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'அவசர நிலை' : 'Urgency'}
              </label>
              <select
                id="req-urgency"
                {...form.register('urgency')}
                className="w-full h-10 px-3 border border-[#C2CBD9] rounded-[8px] text-sm bg-white"
              >
                <option value="critical">{t.urgency.critical}</option>
                <option value="urgent">{t.urgency.urgent}</option>
                <option value="normal">{t.urgency.normal}</option>
              </select>
            </div>
            <div>
              <label htmlFor="req-radius" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'தூர வரம்பு (கி.மீ)' : 'Radius (km)'}
              </label>
              <select
                id="req-radius"
                {...form.register('searchRadiusKm', { valueAsNumber: true })}
                className="w-full h-10 px-3 border border-[#C2CBD9] rounded-[8px] text-sm bg-white"
              >
                {[5, 10, 15, 25, 50].map((km) => (
                  <option key={km} value={km}>{km} km</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="req-compat" className="block text-sm font-medium text-[#111827] mb-1.5">
              {lang === 'ta' ? 'பொருத்த முறை' : 'Compatibility mode'}
            </label>
            <select
              id="req-compat"
              {...form.register('compatibilityMode')}
              className="w-full h-10 px-3 border border-[#C2CBD9] rounded-[8px] text-sm bg-white"
            >
              <option value="priority">Priority (Exact blood group first, then compatible)</option>
              <option value="exact">Exact match only</option>
              <option value="compatible">Nearest compatible donor</option>
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="req-area" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'திருச்சி பகுதி' : 'Tiruchirappalli area'}
              </label>
              <select
                id="req-area"
                value={selectedLocality}
                onChange={(e) => handleLocalityChange(e.target.value)}
                className="w-full h-10 px-3 border border-[#C2CBD9] rounded-[8px] text-sm bg-white"
              >
                {TRICHY_LOCALITIES.map((loc) => (
                  <option key={loc.id} value={loc.name}>
                    {lang === 'ta' ? loc.nameTa : loc.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="req-hospital" className="block text-sm font-medium text-[#111827] mb-1.5">
                {lang === 'ta' ? 'மருத்துவமனை / அடையாளம்' : 'Hospital or landmark'}
              </label>
              <input
                id="req-hospital"
                {...form.register('hospitalName')}
                className="w-full h-10 px-3 border border-[#C2CBD9] rounded-[8px] text-sm bg-white"
                placeholder="Kauvery Hospital Tennur"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm" onClick={detectGps} disabled={gpsLoading}>
              {gpsLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <MapPin className="w-3.5 h-3.5 text-[#A3122D]" strokeWidth={1.75} />
              )}
              {lang === 'ta' ? 'நேரடி GPS (விருப்பம்)' : 'Use live GPS (optional)'}
            </Button>
            {gpsCoords && (
              <span className="text-xs font-mono-tabular text-[#0F766E] font-medium">
                {gpsCoords.lat.toFixed(4)}, {gpsCoords.lng.toFixed(4)}
              </span>
            )}
          </div>

          <div>
            <label htmlFor="req-notes" className="block text-sm font-medium text-[#111827] mb-1.5">
              {lang === 'ta' ? 'குறிப்புகள் / வார்டு' : 'Ward or notes'}
            </label>
            <textarea
              id="req-notes"
              {...form.register('notes')}
              rows={2}
              className="w-full p-3 border border-[#C2CBD9] rounded-[8px] text-sm resize-none bg-white"
              placeholder="ICU Ward / blood bank counter details"
            />
          </div>

          <Button type="submit" disabled={submitting} size="lg" className="w-full">
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Droplets className="w-4 h-4" strokeWidth={1.75} />
                {lang === 'ta' ? 'கோரிக்கையை அனுப்பி கொடையாளர்களை தேடு' : 'Dispatch request & match donors'}
              </>
            )}
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default CreateRequest;
