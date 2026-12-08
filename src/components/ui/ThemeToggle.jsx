import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useLanguage } from '../../context/LanguageContext';

export function ThemeToggle({ compact = false }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? t.theme.switchToLight : t.theme.switchToDark}
      title={isDark ? t.theme.switchToLight : t.theme.switchToDark}
      className={`inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[#C2CBD9] bg-white text-[#111827] hover:bg-[#EAEEF4] dark:border-[#364459] dark:bg-[#131922] dark:text-[#F3F4F6] dark:hover:bg-[#1A222E] transition-colors cursor-pointer ${
        compact ? 'h-8 w-8' : 'h-9 w-9 sm:w-auto sm:px-2.5'
      }`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[#FCD34D]" strokeWidth={1.75} />
      ) : (
        <Moon className="w-4 h-4 text-[#374151]" strokeWidth={1.75} />
      )}
      {!compact && (
        <span className="hidden sm:inline text-xs font-medium">
          {isDark ? t.theme.light : t.theme.dark}
        </span>
      )}
    </button>
  );
}
