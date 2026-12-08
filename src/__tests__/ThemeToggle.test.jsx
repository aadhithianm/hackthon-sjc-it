import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../context/ThemeContext';
import { LanguageProvider } from '../context/LanguageContext';
import { ThemeToggle } from '../components/ui/ThemeToggle';

describe('ThemeProvider & ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
  });

  it('toggles between light and dark classes on documentElement and persists preference', async () => {
    const user = userEvent.setup();
    localStorage.setItem('bloodbridge_theme', 'light');

    render(
      <ThemeProvider>
        <LanguageProvider>
          <ThemeToggle />
        </LanguageProvider>
      </ThemeProvider>
    );

    expect(document.documentElement.classList.contains('dark')).toBe(false);

    const btn = screen.getByRole('button', { name: /switch to dark mode/i });
    await user.click(btn);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('bloodbridge_theme')).toBe('dark');

    const backBtn = screen.getByRole('button', { name: /switch to light mode/i });
    await user.click(backBtn);

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('bloodbridge_theme')).toBe('light');
  });
});
