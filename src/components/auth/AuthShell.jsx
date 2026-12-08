import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Segmented } from '../ui/Segmented';

export function AuthShell({ children, maxWidth = 'max-w-md' }) {
  const { lang, setLang, t } = useLanguage();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      <a href="#main-content" className="skip-link">
        {t.skipToMain}
      </a>

      <header className="border-b-2 border-[var(--rule-structural)] bg-[var(--surface)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-display font-bold text-lg tracking-[-0.02em] text-[var(--ink)]"
          >
            <span
              aria-hidden="true"
              className="inline-block w-2.5 h-2.5 bg-[var(--signal)] rounded-[1px]"
            />
            <span>{t.brand}</span>
          </Link>

          <div className="flex items-center gap-2">
            <Segmented
              ariaLabel="Language"
              value={lang}
              onChange={setLang}
              options={[
                { value: 'en', label: 'EN' },
                { value: 'ta', label: 'தமிழ்' },
              ]}
            />
            <ThemeToggle compact />
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 flex flex-col justify-center px-4 py-8">
        <div
          className={`${maxWidth} w-full mx-auto bg-[var(--surface)] border-2 border-[var(--rule-structural)] rounded-[2px] p-6 sm:p-8`}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
