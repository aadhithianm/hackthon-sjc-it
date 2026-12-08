import { Link } from 'react-router-dom';
import { Droplets, Languages } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { Card } from '../ui/Card';
import { ThemeToggle } from '../ui/ThemeToggle';

export function AuthShell({ children, maxWidth = 'max-w-md' }) {
  const { toggleLang, t } = useLanguage();

  return (
    <div className="min-h-screen bg-[#F4F6F9] dark:bg-[#0C1016] text-[#111827] dark:text-[#F3F4F6] flex flex-col justify-center px-4 py-8">
      <Card
        className={`${maxWidth} w-full mx-auto p-6 sm:p-8 shadow-[0_12px_32px_rgba(17,24,39,0.06)] dark:shadow-none`}
      >
        <div className="flex items-center justify-between gap-2 mb-6">
          <Link to="/" className="inline-flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-[8px] bg-[#A3122D] dark:bg-[#BE123C] flex items-center justify-center flex-shrink-0">
              <Droplets className="w-4 h-4 text-white" strokeWidth={1.75} />
            </div>
            <span className="font-display font-semibold text-lg text-[#111827] dark:text-[#F3F4F6] truncate">
              {t.brand}
            </span>
          </Link>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <ThemeToggle compact />
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch language"
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-[8px] border border-[#C2CBD9] bg-white text-xs font-medium text-[#111827] hover:bg-[#EAEEF4] dark:border-[#364459] dark:bg-[#131922] dark:text-[#F3F4F6] dark:hover:bg-[#1A222E] transition-colors cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5 text-[#374151] dark:text-[#CBD5E1]" strokeWidth={1.75} />
              <span>{t.languageLabel}</span>
            </button>
          </div>
        </div>
        {children}
      </Card>
    </div>
  );
}
