import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { Droplets, ArrowRight, ShieldCheck, Clock, MapPin, Languages } from 'lucide-react';

const Landing = () => {
  const { lang, toggleLang, t } = useLanguage();

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 flex flex-col">
      <header className="border-b border-stone-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-red-700 flex items-center justify-center">
              <Droplets className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg text-stone-900 block leading-none">{t.brand}</span>
              <span className="text-[11px] text-stone-500">{t.cityTag}</span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-100"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>{t.languageLabel}</span>
            </button>
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-medium text-stone-700 hover:text-red-700"
            >
              {t.signIn}
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 bg-red-700 text-white text-sm font-semibold rounded-lg hover:bg-red-800"
            >
              {t.signUp}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 py-14 sm:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 px-3 py-1 rounded-md">
              <MapPin className="w-3.5 h-3.5" />
              {lang === 'ta' ? 'திருச்சிராப்பள்ளி அவசர இரத்த ஒருங்கிணைப்பு' : 'Tiruchirappalli Emergency Blood Dispatch'}
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-stone-900 leading-[1.1]">
              {lang === 'ta'
                ? 'தகவலை விட வேகமாக — நிமிடங்களில் பொருந்தும் இரத்த கொடையாளர்.'
                : 'Turn an urgent blood need into a verified match in minutes.'}
            </h1>
            <p className="text-base sm:text-lg text-stone-600 max-w-xl leading-relaxed">
              {t.tagline}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 bg-red-700 text-white rounded-lg font-semibold text-sm hover:bg-red-800"
              >
                {t.getStarted} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-stone-300 text-stone-800 rounded-lg font-semibold text-sm hover:bg-stone-100"
              >
                {t.joinAsDonor}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
            <h2 className="text-sm font-semibold text-stone-900">
              {lang === 'ta' ? 'செயல்முறை ஓட்டம்' : 'Beyond Information Workflow'}
            </h2>
            <div className="space-y-3 text-sm">
              <div className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 flex gap-3">
                <Clock className="w-5 h-5 text-red-700 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-stone-900">1. Ranked Matching</p>
                  <p className="text-stone-600 text-xs mt-0.5">
                    Matches ABO/Rh compatibility, Trichy distance, and 90-day recovery eligibility automatically.
                  </p>
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 flex gap-3">
                <Droplets className="w-5 h-5 text-red-700 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-stone-900">2. One-Tap Commitment</p>
                  <p className="text-stone-600 text-xs mt-0.5">
                    Atomic single-winner lock prevents double bookings and tracks Open → Matched → Fulfilled.
                  </p>
                </div>
              </div>
              <div className="p-3.5 rounded-lg bg-stone-50 border border-stone-200 flex gap-3">
                <ShieldCheck className="w-5 h-5 text-red-700 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-stone-900">3. Privacy-First Contact</p>
                  <p className="text-stone-600 text-xs mt-0.5">
                    Donor phone numbers remain hidden by RLS and unlock only for the matched pair.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white py-6 px-4 text-xs text-stone-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row justify-between gap-2">
          <span>BloodBridge — CODEVERSE &apos;26 (Tiruchirappalli)</span>
          <span>Requester · Donor · Coordinator</span>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
