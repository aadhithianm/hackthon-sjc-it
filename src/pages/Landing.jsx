import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { Droplets, ArrowRight, Languages, MapPin, ShieldCheck, Clock } from 'lucide-react';

const SAMPLE_DISPATCH = [
  {
    blood: 'O+',
    hospital: 'Kauvery Hospital Tennur',
    hospitalTa: 'காவேரி மருத்துவமனை தென்னூர்',
    locality: 'Tennur',
    localityTa: 'தென்னூர்',
    urgency: 'critical',
    status: 'open',
    units: 2,
    distanceKm: '5.1',
  },
  {
    blood: 'A+',
    hospital: 'Apollo Speciality Hospital',
    hospitalTa: 'அப்பல்லோ சிறப்பு மருத்துவமனை',
    locality: 'Thillai Nagar',
    localityTa: 'தில்லை நகர்',
    urgency: 'urgent',
    status: 'open',
    units: 1,
    distanceKm: '2.4',
  },
  {
    blood: 'B+',
    hospital: 'MGMGH Blood Bank',
    hospitalTa: 'மகாத்மா காந்தி அரசு மருத்துவமனை',
    locality: 'Puthur',
    localityTa: 'புத்தூர்',
    urgency: 'urgent',
    status: 'matched',
    units: 1,
    distanceKm: '1.2',
  },
];

const Landing = () => {
  const { lang, toggleLang, t } = useLanguage();

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#0C1016] text-[#111827] dark:text-[#F3F4F6] flex flex-col">
      <header className="border-b border-[#DDE3EC] dark:border-[#252F3F] bg-[#F4F6F9]/95 dark:bg-[#0C1016]/95 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-[8px] bg-[#A3122D] dark:bg-[#BE123C] flex items-center justify-center flex-shrink-0">
              <Droplets className="w-4 h-4 text-white" strokeWidth={1.75} />
            </div>
            <span className="font-display font-semibold text-lg text-[#111827] dark:text-[#F3F4F6] truncate">
              {t.brand}
            </span>
          </Link>

          <nav aria-label="Header actions" className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch language"
              className="inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-[8px] border border-[#C2CBD9] bg-white text-xs font-medium text-[#111827] hover:bg-[#EAEEF4] dark:border-[#364459] dark:bg-[#131922] dark:text-[#F3F4F6] dark:hover:bg-[#1A222E] transition-colors cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-[#374151] dark:text-[#CBD5E1]" strokeWidth={1.75} />
              <span>{t.languageLabel}</span>
            </button>
            <Link
              to="/login"
              className="px-2.5 py-2 text-xs sm:text-sm font-medium text-[#374151] hover:text-[#111827] dark:text-[#CBD5E1] dark:hover:text-[#F3F4F6] whitespace-nowrap"
            >
              {t.signIn}
            </Link>
            <Link to="/register" className="hidden sm:inline-flex">
              <Button size="sm" className="h-9 px-3.5">
                {t.signUp}
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 min-w-0 space-y-5 sm:space-y-6">
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.025em] text-[#111827] dark:text-[#F3F4F6] leading-[1.12]">
              {t.landing.headline}
            </h1>
            <p className="text-base sm:text-lg text-[#374151] dark:text-[#CBD5E1] max-w-xl leading-relaxed">
              {t.tagline}
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <Link to="/login" className="w-full sm:w-auto">
                <Button size="lg" className="gap-2 w-full sm:w-auto">
                  {t.landing.primaryCta}
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Button>
              </Link>
              <Link to="/register" className="w-full sm:w-auto">
                <Button variant="outline" size="lg" className="w-full sm:w-auto">
                  {t.landing.secondaryCta}
                </Button>
              </Link>
            </div>
            <p className="text-xs text-[#4B5563] dark:text-[#94A3B8] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#A3122D] dark:text-[#FB7185] flex-shrink-0" strokeWidth={1.75} />
              <span>{t.landing.boardSub}</span>
            </p>
          </div>

          <div className="lg:col-span-6 min-w-0">
            <Card className="overflow-hidden shadow-[0_12px_32px_rgba(17,24,39,0.06)] dark:shadow-none">
              <div className="px-4 sm:px-5 py-4 border-b border-[#DDE3EC] dark:border-[#252F3F] bg-[#EAEEF4] dark:bg-[#1A222E] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-[#F3F4F6] truncate">
                    {t.landing.boardTitle}
                  </h2>
                  <p className="text-xs text-[#374151] dark:text-[#CBD5E1] truncate">{t.cityTag}</p>
                </div>
                <span className="font-mono-tabular text-xs text-[#860D23] dark:text-[#FDA4AF] bg-[#FDF2F4] dark:bg-[#2B121B] border border-[#F2C0CA] dark:border-[#6E1D34] px-2 py-0.5 rounded-[6px] flex-shrink-0">
                  {lang === 'ta' ? '90 நாள் சோதனை' : '90d gap check'}
                </span>
              </div>

              <div className="divide-y divide-[#DDE3EC] dark:divide-[#252F3F]">
                {SAMPLE_DISPATCH.map((row) => (
                  <div
                    key={row.hospital}
                    className="px-4 sm:px-5 py-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="w-10 h-10 rounded-[8px] bg-[#FDF2F4] dark:bg-[#2B121B] border border-[#F2C0CA] dark:border-[#6E1D34] flex items-center justify-center font-mono-tabular text-sm font-semibold text-[#860D23] dark:text-[#FDA4AF] flex-shrink-0">
                        {row.blood}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#111827] dark:text-[#F3F4F6] truncate">
                          {lang === 'ta' ? row.hospitalTa : row.hospital}
                        </p>
                        <p className="text-xs text-[#4B5563] dark:text-[#94A3B8] font-mono-tabular truncate">
                          {lang === 'ta' ? row.localityTa : row.locality} · {row.units} {t.common.unitsLabel} · {row.distanceKm} km
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <Badge variant={row.urgency}>{t.urgency[row.urgency]}</Badge>
                      <Badge variant={row.status}>{t.status[row.status]}</Badge>
                    </div>
                  </div>
                ))}
              </div>

              <div className="px-4 sm:px-5 py-4 bg-[#F4F6F9] dark:bg-[#0F141C] border-t border-[#DDE3EC] dark:border-[#252F3F] grid sm:grid-cols-2 gap-3 text-xs text-[#374151] dark:text-[#CBD5E1]">
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#A3122D] dark:text-[#FB7185] flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                  <span>{t.landing.step2Desc}</span>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0F766E] dark:text-[#5EEAD4] flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                  <span>{t.landing.step3Desc}</span>
                </div>
              </div>
            </Card>
          </div>
        </section>

        <section className="border-t border-[#DDE3EC] dark:border-[#252F3F] bg-white dark:bg-[#131922] py-10 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-6 text-sm">
            <div>
              <h2 className="font-display font-semibold text-[#111827] dark:text-[#F3F4F6] mb-1">
                {t.landing.step1Title}
              </h2>
              <p className="text-[#374151] dark:text-[#CBD5E1] text-sm leading-relaxed">
                {t.landing.step1Desc}
              </p>
            </div>
            <div>
              <h2 className="font-display font-semibold text-[#111827] dark:text-[#F3F4F6] mb-1">
                {t.landing.step2Title}
              </h2>
              <p className="text-[#374151] dark:text-[#CBD5E1] text-sm leading-relaxed">
                {t.landing.step2Desc}
              </p>
            </div>
            <div>
              <h2 className="font-display font-semibold text-[#111827] dark:text-[#F3F4F6] mb-1">
                {t.landing.step3Title}
              </h2>
              <p className="text-[#374151] dark:text-[#CBD5E1] text-sm leading-relaxed">
                {t.landing.step3Desc}
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DDE3EC] dark:border-[#252F3F] bg-[#F4F6F9] dark:bg-[#0C1016] py-5 px-4 sm:px-6 text-xs text-[#4B5563] dark:text-[#94A3B8]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between gap-2">
          <span>
            {t.brand} · {lang === 'ta' ? 'கோட்வெர்ஸ் 26 — திருச்சிராப்பள்ளி' : "CODEVERSE '26 — Tiruchirappalli"}
          </span>
          <span>
            {t.roles.requester} · {t.roles.donor} · {t.roles.coordinator}
          </span>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
