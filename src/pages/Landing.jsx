import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { requestService } from '../services/requestService';
import { isSupabaseConfigured } from '../lib/supabase';
import { formatDistanceToNow } from '../utils/dateUtils';
import { ROLE_HOME } from '../utils/roleHome';
import Header from '../components/layout/Header';
import NetworkMap from '../components/NetworkMap';
import { Badge } from '../components/ui/Badge';
import { Segmented } from '../components/ui/Segmented';
import { SkeletonRows } from '../components/ui/Skeleton';
import { buttonVariants } from '../lib/buttonStyles';

const Landing = () => {
  const { user, isAuthenticated } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestEvent, setRequestEvent] = useState(null);
  const seenIdsRef = useRef(new Set());
  const eventSeqRef = useRef(0);

  const loadBoard = useCallback(async (triggerNew = false) => {
    try {
      const data = await requestService.getPublicWardBoard(6);
      setRows(data);
      if (triggerNew) {
        const unseen = data.find((r) => r?.id && !seenIdsRef.current.has(r.id));
        if (unseen) {
          eventSeqRef.current += 1;
          setRequestEvent({ seq: eventSeqRef.current, request: unseen });
        }
      }
      data.forEach((r) => {
        if (r?.id) seenIdsRef.current.add(r.id);
      });
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    requestService
      .getPublicWardBoard(6)
      .then((data) => {
        if (!active) return;
        setRows(data);
        data.forEach((r) => {
          if (r?.id) seenIdsRef.current.add(r.id);
        });
      })
      .catch(() => {
        if (active) setRows([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = requestService.subscribeToPublicWardBoard((payload) => {
      if (!active) return;
      if (payload?.eventType === 'INSERT' && payload?.new) {
        if (payload.new.id) seenIdsRef.current.add(payload.new.id);
        eventSeqRef.current += 1;
        setRequestEvent({ seq: eventSeqRef.current, request: payload.new });
        loadBoard(false);
      } else {
        loadBoard(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadBoard]);

  const requestTarget = isAuthenticated
    ? user?.role === 'coordinator'
      ? '/coordinator/create'
      : user?.role === 'requester'
        ? '/request'
        : '/donor/requests'
    : '/request';

  const donorTarget = isAuthenticated ? ROLE_HOME[user?.role] || '/donor' : '/login';

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <a href="#main-content" className="skip-link">
        {t.skipToMain}
      </a>
      <Header />

      <main id="main-content" className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Hero: 12-col Ward Board split */}
        <section className="py-10 sm:py-14 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* Left 7 cols */}
          <div className="lg:col-span-7 min-w-0 space-y-6">
            <h1 className="font-display font-bold text-[44px] sm:text-[56px] lg:text-[72px] leading-[1.05] tracking-[-0.02em] text-[var(--ink)] max-w-2xl">
              {t.landing.headline}
            </h1>
            <p className="text-base sm:text-xl text-[var(--ink-2)] max-w-xl leading-relaxed">
              {t.landing.subhead}
            </p>
            <div className="flex flex-wrap items-center gap-6 pt-1">
              <Link
                to={requestTarget}
                className={buttonVariants({ variant: 'signal', size: 'lg' })}
              >
                {t.landing.primaryCta}
              </Link>
              <Link
                to={donorTarget}
                className="text-base font-semibold text-[var(--ink)] underline underline-offset-4 decoration-[var(--ink)] hover:text-[var(--signal)] hover:decoration-[var(--signal)] transition-colors duration-150"
              >
                {t.landing.secondaryCta} →
              </Link>
            </div>
          </div>

          {/* Right 5 cols: Live Ward Board */}
          <div className="lg:col-span-5 min-w-0">
            <div className="border-t-2 border-b-2 border-[var(--rule-structural)] bg-[var(--surface)]">
              <div className="px-3.5 py-2.5 border-b border-[var(--rule)] bg-[var(--bg)] flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-bold text-[var(--ink)]">{t.landing.boardTitle}</h2>
                <span className="font-mono-tabular text-xs text-[var(--ink-3)]">
                  {rows.length}/6
                </span>
              </div>

              {loading ? (
                <SkeletonRows count={4} />
              ) : rows.length === 0 ? (
                <div className="px-4 py-8 text-sm text-[var(--ink-2)]">
                  {isSupabaseConfigured ? t.landing.boardEmpty : t.landing.boardOffline}
                </div>
              ) : (
                <div className="divide-y divide-[var(--rule)]">
                  {rows.map((row, idx) => (
                    <div
                      key={row.id}
                      style={{ animationDelay: `${idx * 30}ms` }}
                      className="wb-row-stagger grid grid-cols-[56px_minmax(0,1fr)_auto] items-center gap-3 px-3.5 py-3 hover:bg-[var(--bg)] transition-colors duration-150"
                    >
                      <span className="font-mono-tabular font-semibold text-[28px] leading-none text-[var(--ink)]">
                        {row.blood_group}
                      </span>

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--ink)] truncate">
                          {row.hospital_name || row.locality}
                        </p>
                        <p className="text-xs text-[var(--ink-2)] truncate">
                          {row.locality} ·{' '}
                          <span className="font-mono-tabular">
                            {row.units_needed}{' '}
                            {row.units_needed === 1 ? t.common.unitSingular : t.common.unitsLabel} ·{' '}
                            {formatDistanceToNow(row.created_at, lang)}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <Badge variant={row.status}>{t.status[row.status] || row.status}</Badge>
                        {row.urgency === 'critical' && (
                          <span className="font-mono-tabular text-[11px] font-semibold text-[var(--signal)]">
                            {t.urgency.critical}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="text-xs text-[var(--ink-3)] mt-2">{t.landing.boardSub}</p>
          </div>
        </section>

        {/* Network Map band */}
        <section aria-label="Tiruchirappalli donor network" className="mb-10">
          <NetworkMap latestRequest={rows[0] || null} requestEvent={requestEvent} />
          <p className="text-xs text-[var(--ink-3)] mt-2">{t.landing.mapCaption}</p>
        </section>

        {/* 3-step ruled horizontal strip */}
        <section
          aria-label="Dispatch workflow"
          className="border-t-2 border-b border-[var(--rule-structural)] bg-[var(--surface)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--rule)] mb-12"
        >
          {[
            { num: t.landing.step1Num, title: t.landing.step1Title, desc: t.landing.step1Desc },
            { num: t.landing.step2Num, title: t.landing.step2Title, desc: t.landing.step2Desc },
            { num: t.landing.step3Num, title: t.landing.step3Title, desc: t.landing.step3Desc },
          ].map((step) => (
            <div key={step.num} className="p-5 sm:p-6 space-y-2">
              <div className="flex items-baseline gap-3">
                <span className="font-mono-tabular text-sm font-semibold text-[var(--ink-3)]">
                  {step.num}
                </span>
                <h2 className="text-xl font-bold text-[var(--ink)]">{step.title}</h2>
              </div>
              <p className="text-sm text-[var(--ink-2)] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t-2 border-[var(--rule-structural)] bg-[var(--surface)] py-5 px-4 sm:px-6">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[var(--ink-2)]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-semibold text-[var(--ink)]">{t.brand}</span>
            <span>{t.cityTag}</span>
            <Link to="/login" className="underline underline-offset-4 hover:text-[var(--ink)]">
              {t.signIn}
            </Link>
            <Link to="/register" className="underline underline-offset-4 hover:text-[var(--ink)]">
              {t.signUp}
            </Link>
            <Link to="/request" className="underline underline-offset-4 hover:text-[var(--ink)]">
              {t.landing.primaryCta}
            </Link>
          </div>

          <Segmented
            ariaLabel="Language footer toggle"
            value={lang}
            onChange={setLang}
            options={[
              { value: 'en', label: 'EN' },
              { value: 'ta', label: 'தமிழ்' },
            ]}
          />
        </div>
      </footer>
    </div>
  );
};

export default Landing;
