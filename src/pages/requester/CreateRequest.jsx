import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { requestService } from '../../services/requestService';
import { BLOOD_GROUP_OPTIONS, createRequestSchema } from '../../utils/validations';
import { COMPATIBILITY_MAP, TRICHY_LOCALITIES } from '../../utils/trichyLocations';
import { useLanguage } from '../../context/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { buttonVariants } from '../../lib/buttonStyles';
import { Field } from '../../components/ui/Field';
import { Row } from '../../components/ui/Row';
import { fieldControlClass, fieldTextareaClass } from '../../lib/fieldStyles';
import { toast } from 'sonner';

const URGENCY_OPTIONS = ['critical', 'urgent', 'normal'];
const RADIUS_OPTIONS = [5, 10, 15, 25];

const CreateRequest = () => {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [submitting, setSubmitting] = useState(false);
  const [gpsCoords, setGpsCoords] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [previewState, setPreviewState] = useState({ key: '', data: null });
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
  const selectedUrgency = useWatch({ control: form.control, name: 'urgency' });
  const selectedCompat = useWatch({ control: form.control, name: 'compatibilityMode' });
  const selectedLocality = useWatch({ control: form.control, name: 'locality' });
  const selectedRadius = useWatch({ control: form.control, name: 'searchRadiusKm' });

  const previewKey = `${selectedBloodGroup}|${selectedCompat}|${selectedLocality}|${gpsCoords?.lat ?? ''}|${gpsCoords?.lng ?? ''}`;
  const preview = previewState.key === previewKey ? previewState.data : null;
  const previewLoading = previewState.key !== previewKey;

  useEffect(() => {
    let active = true;
    const loc = TRICHY_LOCALITIES.find((l) => l.name === selectedLocality) || TRICHY_LOCALITIES[0];
    const lat = gpsCoords?.lat ?? loc.lat;
    const lng = gpsCoords?.lng ?? loc.lng;

    requestService
      .getEligibleDonorPreview({
        bloodGroup: selectedBloodGroup,
        compatibilityMode: selectedCompat,
        lat,
        lng,
      })
      .then((data) => {
        if (active) setPreviewState({ key: previewKey, data });
      })
      .catch(() => {
        if (active) setPreviewState({ key: previewKey, data: null });
      });

    return () => {
      active = false;
    };
  }, [previewKey, selectedBloodGroup, selectedCompat, selectedLocality, gpsCoords]);

  const handleLocalityChange = (name) => {
    form.setValue('locality', name, { shouldValidate: true });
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
        toast.success(t.requestPage.gpsCaptured);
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
      const selectedLoc =
        TRICHY_LOCALITIES.find((l) => l.name === data.locality) || TRICHY_LOCALITIES[0];
      const lat = gpsCoords?.lat ?? selectedLoc.lat;
      const lng = gpsCoords?.lng ?? selectedLoc.lng;

      const res = await requestService.createRequestAndMatch({
        ...data,
        lat,
        lng,
        address: data.hospitalName ? `${data.hospitalName}, ${data.locality}` : data.locality,
      });

      setResult(res);
      toast.success(`Request active · ${res.matched_count} donor(s) notified`);
    } catch (err) {
      toast.error(err.message || 'Could not create request');
    } finally {
      setSubmitting(false);
    }
  };

  const homePath = user?.role === 'coordinator' ? '/coordinator' : '/requester';
  const compatibleGroups =
    selectedCompat === 'exact'
      ? [selectedBloodGroup]
      : COMPATIBILITY_MAP[selectedBloodGroup] || [selectedBloodGroup];

  if (result) {
    return (
      <div className="max-w-3xl space-y-6">
        <div className="border-b-2 border-[var(--rule-structural)] pb-4 space-y-1">
          <h1 className="font-display font-bold text-[28px] sm:text-[36px] leading-tight text-[var(--ink)]">
            {lang === 'ta'
              ? `கோரிக்கை அனுப்பப்பட்டது · ${result.matched_count} கொடையாளர்கள்`
              : `Request dispatched · ${result.matched_count} donor(s) notified`}
          </h1>
          <p className="text-sm text-[var(--ink-2)]">{t.common.phoneLocked}</p>
        </div>

        {/* Status step strip */}
        <div
          aria-label="Request progress"
          className="grid grid-cols-3 border border-[var(--rule)] bg-[var(--surface)] divide-x divide-[var(--rule)]"
        >
          {['open', 'matched', 'fulfilled'].map((st, idx) => (
            <div
              key={st}
              className={`p-3 ${idx === 0 ? 'border-t-2 border-t-[var(--ok)]' : ''}`}
            >
              <span className="font-mono-tabular text-xs text-[var(--ink-3)]">0{idx + 1}</span>
              <p
                className={`text-sm font-semibold mt-0.5 ${
                  idx === 0 ? 'text-[var(--ink)]' : 'text-[var(--ink-3)]'
                }`}
              >
                {t.status[st]}
              </p>
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <h2 className="text-sm font-bold text-[var(--ink)]">{t.actions.rankedDonors}</h2>
          {(result.matches || []).length === 0 ? (
            <div className="border-t border-b border-[var(--rule)] bg-[var(--surface)] p-4 text-sm text-[var(--ink-2)]">
              No donors matched within the radius right now; the request remains open for incoming
              donors.
            </div>
          ) : (
            <div className="border-t-2 border-[var(--rule-structural)] bg-[var(--surface)]">
              {result.matches.map((m, idx) => (
                <Row
                  key={m.donor_id}
                  bloodGroup={m.blood_group}
                  title={`#${idx + 1} ${m.display_name}`}
                  subtitle={m.locality}
                  meta={`${m.distance_km} ${t.common.kmAway}`}
                  status={
                    <Badge variant={m.compatibility_rank === 1 ? 'critical' : 'default'}>
                      {m.compatibility_rank === 1 ? t.common.exactMatch : t.common.compatibleMatch}
                    </Badge>
                  }
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Link to={homePath} className={buttonVariants({ variant: 'primary' })}>
            {t.nav.dashboard}
          </Link>
          <Button variant="outline" onClick={() => setResult(null)}>
            {t.nav.createRequest}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="border-b-2 border-[var(--rule-structural)] pb-4">
        <h1 className="font-display font-bold text-[28px] sm:text-[36px] leading-tight tracking-[-0.02em] text-[var(--ink)]">
          {t.requestPage.title}
        </h1>
        <p className="text-sm text-[var(--ink-2)] mt-1">{t.requestPage.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 cols: Form */}
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="lg:col-span-7 bg-[var(--surface)] border border-[var(--rule)] p-4 sm:p-6 space-y-5"
        >
          <Field
            id="req-blood-group"
            label={t.requestPage.bloodGroup}
            required
            error={form.formState.errors.bloodGroup?.message}
          >
            <div
              id="req-blood-group"
              role="radiogroup"
              aria-label={t.requestPage.bloodGroup}
              className="grid grid-cols-4 border border-[var(--ink)] divide-x divide-y divide-[var(--rule)]"
            >
              {BLOOD_GROUP_OPTIONS.map((bg) => {
                const active = selectedBloodGroup === bg;
                return (
                  <button
                    key={bg}
                    type="button"
                    aria-pressed={active}
                    onClick={() => form.setValue('bloodGroup', bg, { shouldValidate: true })}
                    className={`h-11 font-mono-tabular text-base font-semibold transition-colors duration-150 cursor-pointer ${
                      active
                        ? 'bg-[var(--ink)] text-[var(--surface)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--bg)]'
                    }`}
                  >
                    {bg}
                  </button>
                );
              })}
            </div>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              id="req-units"
              label={t.requestPage.units}
              required
              error={form.formState.errors.unitsNeeded?.message}
            >
              <input
                id="req-units"
                type="number"
                min={1}
                max={10}
                {...form.register('unitsNeeded', { valueAsNumber: true })}
                className={`${fieldControlClass} font-mono-tabular`}
              />
            </Field>

            <Field
              id="req-urgency"
              label={t.requestPage.urgency}
              required
              error={form.formState.errors.urgency?.message}
            >
              <div
                id="req-urgency"
                className="grid grid-cols-3 border border-[var(--ink)] divide-x divide-[var(--ink)]"
              >
                {URGENCY_OPTIONS.map((u) => {
                  const active = selectedUrgency === u;
                  return (
                    <button
                      key={u}
                      type="button"
                      aria-pressed={active}
                      onClick={() => form.setValue('urgency', u, { shouldValidate: true })}
                      className={`h-10 text-xs sm:text-sm font-medium transition-colors duration-150 cursor-pointer ${
                        active
                          ? u === 'critical'
                            ? 'bg-[var(--signal)] text-[var(--signal-fg)]'
                            : 'bg-[var(--ink)] text-[var(--surface)]'
                          : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--bg)]'
                      }`}
                    >
                      {t.urgency[u]}
                    </button>
                  );
                })}
              </div>
            </Field>
          </div>

          <Field
            id="req-compat"
            label={t.requestPage.compatibility}
            error={form.formState.errors.compatibilityMode?.message}
          >
            <select
              id="req-compat"
              {...form.register('compatibilityMode')}
              className={fieldControlClass}
            >
              <option value="priority">{t.requestPage.compatPriority}</option>
              <option value="exact">{t.requestPage.compatExact}</option>
              <option value="compatible">{t.requestPage.compatAny}</option>
            </select>
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              id="req-locality"
              label={t.requestPage.locality}
              required
              error={form.formState.errors.locality?.message}
            >
              <select
                id="req-locality"
                value={selectedLocality}
                onChange={(e) => handleLocalityChange(e.target.value)}
                className={fieldControlClass}
              >
                {TRICHY_LOCALITIES.map((loc) => (
                  <option key={loc.id} value={loc.name}>
                    {lang === 'ta' ? loc.nameTa : loc.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              id="req-radius"
              label={t.requestPage.radius}
              error={form.formState.errors.searchRadiusKm?.message}
            >
              <div
                id="req-radius"
                className="grid grid-cols-4 border border-[var(--ink)] divide-x divide-[var(--ink)]"
              >
                {RADIUS_OPTIONS.map((km) => {
                  const active = Number(selectedRadius) === km;
                  return (
                    <button
                      key={km}
                      type="button"
                      aria-pressed={active}
                      onClick={() => form.setValue('searchRadiusKm', km, { shouldValidate: true })}
                      className={`h-10 font-mono-tabular text-xs font-medium transition-colors duration-150 cursor-pointer ${
                        active
                          ? 'bg-[var(--ink)] text-[var(--surface)]'
                          : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--bg)]'
                      }`}
                    >
                      {km} km
                    </button>
                  );
                })}
              </div>
            </Field>
          </div>

          <Field
            id="req-hospital"
            label={t.requestPage.hospital}
            error={form.formState.errors.hospitalName?.message}
          >
            <input
              id="req-hospital"
              {...form.register('hospitalName')}
              className={fieldControlClass}
              placeholder="Kauvery Hospital Tennur"
            />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--rule)]">
            <span className="text-xs font-mono-tabular text-[var(--ink-2)]">
              {gpsCoords
                ? `${gpsCoords.lat.toFixed(4)}, ${gpsCoords.lng.toFixed(4)}`
                : selectedLocality}
            </span>
            <Button variant="outline" size="sm" onClick={detectGps} disabled={gpsLoading}>
              {gpsLoading ? t.common.loading : t.requestPage.useGps}
            </Button>
          </div>

          <Field
            id="req-notes"
            label={t.requestPage.notes}
            error={form.formState.errors.notes?.message}
          >
            <textarea
              id="req-notes"
              rows={3}
              {...form.register('notes')}
              className={fieldTextareaClass}
              placeholder={
                lang === 'ta'
                  ? 'வார்டு எண் அல்லது மருத்துவ குறிப்புகள்'
                  : 'Ward number, blood bank counter, or clinical notes'
              }
            />
          </Field>

          {/* Desktop submit */}
          <div className="hidden md:flex items-center justify-between gap-4 pt-3 border-t border-[var(--rule)]">
            <span className="text-xs text-[var(--ink-3)]">{t.common.phoneLocked}</span>
            <Button type="submit" variant="signal" size="lg" disabled={submitting}>
              {submitting ? t.common.loading : t.actions.submitRequest}
            </Button>
          </div>

          {/* Mobile fixed submit bar above BottomNav */}
          <div className="md:hidden fixed bottom-12 left-0 right-0 z-30 bg-[var(--surface)] border-t-2 border-[var(--rule-structural)] px-4 py-2.5 flex items-center justify-between gap-3">
            <span className="font-mono-tabular text-sm font-semibold text-[var(--ink)]">
              {selectedBloodGroup} · {selectedRadius} km
            </span>
            <Button type="submit" variant="signal" size="md" disabled={submitting}>
              {submitting ? t.common.loading : t.actions.submitRequest}
            </Button>
          </div>
        </form>

        {/* Right 5 cols: Sticky live match preview */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 border-t-2 border-b-2 border-[var(--rule-structural)] bg-[var(--surface)]">
          <div className="px-4 py-3 border-b border-[var(--rule)] bg-[var(--bg)] flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[var(--ink)]">{t.requestPage.previewTitle}</h2>
              <p className="text-xs text-[var(--ink-3)]">{t.requestPage.previewSubtitle}</p>
            </div>
            <span className="font-mono-tabular text-2xl font-semibold text-[var(--ink)]">
              {selectedBloodGroup}
            </span>
          </div>

          <div className="divide-y divide-[var(--rule)]">
            <div className="px-4 py-3 flex items-center justify-between text-sm">
              <span className="text-[var(--ink-2)]">{t.requestPage.compatibleLabel}</span>
              <span className="font-mono-tabular font-semibold text-[var(--ink)]">
                {compatibleGroups.join(' · ')}
              </span>
            </div>

            {previewLoading ? (
              <div className="px-4 py-5 text-xs font-mono-tabular text-[var(--ink-3)]">
                {t.common.loading}...
              </div>
            ) : preview ? (
              <>
                <div className="px-4 py-3 flex items-center justify-between text-sm">
                  <span className="text-[var(--ink-2)]">{t.requestPage.band0to5}</span>
                  <span className="font-mono-tabular text-lg font-semibold text-[var(--ink)]">
                    {preview.within_5km ?? 0}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between text-sm">
                  <span className="text-[var(--ink-2)]">{t.requestPage.band5to10}</span>
                  <span className="font-mono-tabular text-lg font-semibold text-[var(--ink)]">
                    {preview.band_5_10km ?? 0}
                  </span>
                </div>
                <div className="px-4 py-3 flex items-center justify-between text-sm">
                  <span className="text-[var(--ink-2)]">{t.requestPage.band10to25}</span>
                  <span className="font-mono-tabular text-lg font-semibold text-[var(--ink)]">
                    {preview.band_10_25km ?? 0}
                  </span>
                </div>
              </>
            ) : (
              <div className="px-4 py-4 text-xs text-[var(--ink-3)]">
                {t.requestPage.previewUnavailable}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CreateRequest;
