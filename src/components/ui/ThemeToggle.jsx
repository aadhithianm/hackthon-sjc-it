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
      className={`inline-flex items-center justify-center gap-1.5 rounded-[2px] border border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--bg)] transition-colors duration-150 cursor-pointer ${
        compact ? 'h-8 w-8' : 'h-8 px-2.5'
      }`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-[var(--ink)]" strokeWidth={1.75} />
      ) : (
        <Moon className="w-4 h-4 text-[var(--ink)]" strokeWidth={1.75} />
      )}
      {!compact && (
        <span className="hidden sm:inline text-xs font-medium">
          {isDark ? t.theme.light : t.theme.dark}
        </span>
      )}
    </button>
  );
}
