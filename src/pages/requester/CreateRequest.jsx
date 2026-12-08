import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { requestService } from '../../services/requestService';
import { BLOOD_GROUP_OPTIONS, createRequestSchema } from '../../utils/validations';
import { TRICHY_LOCALITIES } from '../../utils/trichyLocations';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/common';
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
      toast.success(`Request created — ${res.matched_count} eligible donor(s) ranked & notified.`);
    } catch (err) {
      toast.error(err.message || 'Could not create request');
    } finally {
      setSubmitting(false);
    }
  };

  const homePath = user?.role === 'coordinator' ? '/coordinator' : '/requester';

  if (result) {
    return (
      <div className="max-w-2xl mx-auto bg-white rounded-xl border border-stone-200 p-6 space-y-5">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-7 h-7 text-emerald-700 flex-shrink-0" />
          <div>
            <h1 className="text-xl font-bold text-stone-900">
              Request Active · {result.matched_count} Donor(s) Notified
            </h1>
            <p className="text-sm text-stone-600 mt-1">
              {t.common.phoneLocked}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-stone-800">Ranked Eligible Donors</h2>
          {(result.matches || []).length === 0 ? (
            <p className="text-sm text-stone-500">
              No donors matched within the radius right now; the request remains open for incoming donors.
            </p>
          ) : (
            <div className="divide-y divide-stone-100 border border-stone-200 rounded-lg">
              {result.matches.map((m, idx) => (
                <div key={m.donor_id} className="p-3 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-stone-900">
                      #{idx + 1} {m.display_name} · <span className="text-red-700">{m.blood_group}</span>
                    </p>
                    <p className="text-xs text-stone-500">{m.locality} · {m.distance_km} km · {m.total_donations} donations</p>
                  </div>
                  <Badge variant={m.compatibility_rank === 1 ? 'normal' : 'default'}>
                    {m.compatibility_rank === 1 ? t.common.exactMatch : t.common.compatibleMatch}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <Link
            to={homePath}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-red-700 text-white rounded-lg text-sm font-semibold hover:bg-red-800"
          >
            Track Status <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => setResult(null)}
            className="px-4 py-2.5 border border-stone-300 rounded-lg text-sm font-semibold text-stone-700"
          >
            Raise Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-stone-900">{t.nav.createRequest}</h1>
        <p className="text-sm text-stone-500 mt-0.5">
          Ranks compatible Tiruchirappalli donors with a 90+ day donation gap.
        </p>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="bg-white rounded-xl border border-stone-200 p-6 space-y-5">
        <div>
          <span className="block text-sm font-medium text-stone-700 mb-2">Blood Group Required *</span>
          <div className="grid grid-cols-4 gap-2">
            {BLOOD_GROUP_OPTIONS.map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => form.setValue('bloodGroup', bg)}
                className={`py-2.5 rounded-lg border font-bold text-sm ${
                  selectedBloodGroup === bg
                    ? 'border-red-700 bg-red-50 text-red-800'
                    : 'border-stone-300 text-stone-700 hover:bg-stone-50'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="req-units" className="block text-sm font-medium text-stone-700 mb-1">Units</label>
            <select
              id="req-units"
              {...form.register('unitsNeeded', { valueAsNumber: true })}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>{n} unit{n > 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="req-urgency" className="block text-sm font-medium text-stone-700 mb-1">Urgency</label>
            <select
              id="req-urgency"
              {...form.register('urgency')}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
            >
              <option value="critical">{t.urgency.critical}</option>
              <option value="urgent">{t.urgency.urgent}</option>
              <option value="normal">{t.urgency.normal}</option>
            </select>
          </div>
          <div>
            <label htmlFor="req-radius" className="block text-sm font-medium text-stone-700 mb-1">Radius (km)</label>
            <select
              id="req-radius"
              {...form.register('searchRadiusKm', { valueAsNumber: true })}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
            >
              {[5, 10, 15, 25, 50].map((km) => (
                <option key={km} value={km}>{km} km</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="req-compat" className="block text-sm font-medium text-stone-700 mb-1">Compatibility Mode</label>
          <select
            id="req-compat"
            {...form.register('compatibilityMode')}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
          >
            <option value="priority">Priority (Exact blood group first, then compatible)</option>
            <option value="exact">Exact match only</option>
            <option value="compatible">Nearest compatible donor</option>
          </select>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="req-area" className="block text-sm font-medium text-stone-700 mb-1">Tiruchirappalli Area</label>
            <select
              id="req-area"
              value={selectedLocality}
              onChange={(e) => handleLocalityChange(e.target.value)}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm bg-white"
            >
              {TRICHY_LOCALITIES.map((loc) => (
                <option key={loc.id} value={loc.name}>
                  {lang === 'ta' ? loc.nameTa : loc.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="req-hospital" className="block text-sm font-medium text-stone-700 mb-1">Hospital / Landmark</label>
            <input
              id="req-hospital"
              {...form.register('hospitalName')}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm"
              placeholder="Kauvery Hospital Tennur"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={detectGps}
            disabled={gpsLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-stone-300 rounded-lg text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            {gpsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5 text-red-700" />}
            Use Live GPS (Optional)
          </button>
          {gpsCoords && (
            <span className="text-xs text-emerald-700 font-medium">
              GPS: {gpsCoords.lat.toFixed(4)}, {gpsCoords.lng.toFixed(4)}
            </span>
          )}
        </div>

        <div>
          <label htmlFor="req-notes" className="block text-sm font-medium text-stone-700 mb-1">Ward / Notes</label>
          <textarea
            id="req-notes"
            {...form.register('notes')}
            rows={2}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm resize-none"
            placeholder="ICU Ward / blood bank counter details"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 bg-red-700 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-red-800 disabled:opacity-50"
        >
          {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Droplets className="w-4 h-4" /> Dispatch Request &amp; Match Donors</>}
        </button>
      </form>
    </div>
  );
};

export default CreateRequest;
