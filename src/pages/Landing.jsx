import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { Droplets, ArrowRight, Languages, MapPin, ShieldCheck, Clock } from 'lucide-react';

const SAMPLE_DISPATCH = [
  {
    blood: 'O+',
    hospital: 'Kauvery Hospital Tennur',
    locality: 'Tennur',
    urgency: 'critical',
    status: 'open',
    meta: '2 units Â· 5.1 km',
  },
  {
    blood: 'A+',
    hospital: 'Apollo Speciality Hospital',
    locality: 'Thillai Nagar',
    urgency: 'urgent',
    status: 'open',
    meta: '1 unit Â· 2.4 km',
  },
  {
    blood: 'B+',
    hospital: 'MGMGH Blood Bank',
    locality: 'Puthur',
    urgency: 'urgent',
    status: 'matched',
    meta: '1 unit Â· 1.2 km',
  },
];

const Landing = () => {
  const { lang, toggleLang, t } = useLanguage();

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#111827] flex flex-col">
      <header className="border-b border-[#DDE3EC] bg-[#F4F6F9]/95 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-[8px] bg-[#A3122D] flex items-center justify-center flex-shrink-0">
              <Droplets className="w-4 h-4 text-white" strokeWidth={1.75} />
            </div>
            <span className="font-display font-semibold text-lg text-[#111827] truncate">
              {t.brand}
            </span>
          </Link>

          <nav aria-label="Header actions" className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch language"
              className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-[8px] border border-[#C2CBD9] bg-white text-xs font-medium text-[#111827] hover:bg-[#EAEEF4] cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-[#374151]" strokeWidth={1.75} />
              <span>{t.languageLabel}</span>
            </button>
            <Link
              to="/login"
              className="px-2.5 py-2 text-sm font-medium text-[#374151] hover:text-[#111827]"
            >
              {t.signIn}
            </Link>
            <Link to="/register">
              <Button size="sm" className="h-9 px-3.5">
                {t.signUp}
              </Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 min-w-0 space-y-6">
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.025em] text-[#111827] leading-[1.12]">
              {t.landing.headline}
            </h1>
            <p className="text-base sm:text-lg text-[#374151] max-w-xl leading-relaxed">
              {t.tagline}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link to="/login">
                <Button size="lg" className="gap-2">
                  {t.landing.primaryCta}
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="outline" size="lg">
                  {t.landing.secondaryCta}
                </Button>
              </Link>
            </div>
            <p className="text-xs text-[#4B5563] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#A3122D]" strokeWidth={1.75} />
              <span>{t.landing.boardSub}</span>
            </p>
          </div>

          <div className="lg:col-span-6 min-w-0">
            <Card className="overflow-hidden shadow-[0_12px_32px_rgba(24,20,18,0.06)]">
              <div className="px-5 py-4 border-b border-[#DDE3EC] bg-[#EAEEF4] flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#111827]">
                    {t.landing.boardTitle}
                  </h2>
                  <p className="text-xs text-[#374151]">{t.cityTag}</p>
                </div>
                <span className="font-mono-tabular text-xs text-[#860D23] bg-[#FDF2F4] border border-[#F2C0CA] px-2 py-0.5 rounded-[6px]">
                  90d gap check
                </span>
              </div>

              <div className="divide-y divide-[#DDE3EC]">
                {SAMPLE_DISPATCH.map((row) => (
                  <div
                    key={row.hospital}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-[8px] bg-[#FDF2F4] border border-[#F2C0CA] flex items-center justify-center font-mono-tabular text-sm font-semibold text-[#860D23] flex-shrink-0">
                        {row.blood}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#111827] truncate">
                          {row.hospital}
                        </p>
                        <p className="text-xs text-[#4B5563] font-mono-tabular truncate">
                          {row.locality} Â· {row.meta}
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

              <div className="px-5 py-4 bg-[#F4F6F9] border-t border-[#DDE3EC] grid sm:grid-cols-2 gap-3 text-xs text-[#374151]">
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-[#A3122D] flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                  <span>{t.landing.step2Desc}</span>
                </div>
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0F766E] flex-shrink-0 mt-0.5" strokeWidth={1.75} />
                  <span>{t.landing.step3Desc}</span>
                </div>
              </div>
            </Card>
          </div>
        </section>

        <section className="border-t border-[#DDE3EC] bg-white py-10 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-6 text-sm">
            <div>
              <h2 className="font-display font-semibold text-[#111827] mb-1">
                {t.landing.step1Title}
              </h2>
              <p className="text-[#374151] text-sm leading-relaxed">{t.landing.step1Desc}</p>
            </div>
            <div>
              <h2 className="font-display font-semibold text-[#111827] mb-1">
                {t.landing.step2Title}
              </h2>
              <p className="text-[#374151] text-sm leading-relaxed">{t.landing.step2Desc}</p>
            </div>
            <div>
              <h2 className="font-display font-semibold text-[#111827] mb-1">
                {t.landing.step3Title}
              </h2>
              <p className="text-[#374151] text-sm leading-relaxed">{t.landing.step3Desc}</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#DDE3EC] bg-[#F4F6F9] py-5 px-4 sm:px-6 text-xs text-[#4B5563]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between gap-2">
          <span>
            {t.brand} Â· {lang === 'ta' ? 'à®•à¯‹à®Ÿà¯à®µà¯†à®°à¯à®¸à¯ 26 â€” à®¤à®¿à®°à¯à®šà¯à®šà®¿à®°à®¾à®ªà¯à®ªà®³à¯à®³à®¿' : "CODEVERSE '26 â€” Tiruchirappalli"}
          </span>
          <span>
            {t.roles.requester} Â· {t.roles.donor} Â· {t.roles.coordinator}
          </span>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
