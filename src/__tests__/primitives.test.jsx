import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Row } from '../components/ui/Row';
import { Field } from '../components/ui/Field';
import { fieldControlClass } from '../lib/fieldStyles';
import { Segmented } from '../components/ui/Segmented';
import { Banner } from '../components/ui/Banner';
import { Stat } from '../components/ui/Stat';
import { Empty } from '../components/ui/Empty';
import { SkeletonRows } from '../components/ui/Skeleton';

function srgbChannel(c) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * srgbChannel(r) + 0.7152 * srgbChannel(g) + 0.0722 * srgbChannel(b);
}

function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Ward Board design token contrast (WCAG AA >= 4.5:1)', () => {
  const tokens = {
    bg: '#F1F2EE',
    surface: '#FFFFFF',
    ink: '#0E1210',
    ink2: '#3B423E',
    ink3: '#555D58',
    signal: '#C62E14',
    ok: '#1C6B45',
    wait: '#8A5A00',
    info: '#1F4E9C',
  };

  it('meets AA >= 4.5:1 for all text and status pairs on bg and surface', () => {
    expect(contrastRatio(tokens.ink, tokens.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.ink2, tokens.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.ink3, tokens.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.ink, tokens.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.ink2, tokens.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.ink3, tokens.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.signal, tokens.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio('#FFFFFF', tokens.signal)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.ok, tokens.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.wait, tokens.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(tokens.info, tokens.surface)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Ward Board UI primitives', () => {
  it('renders Button variants and handles click', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { container } = render(
      <div className="flex gap-2">
        <Button variant="primary" onClick={onClick}>
          Primary
        </Button>
        <Button variant="signal">Request blood</Button>
        <Button variant="link">Donor link</Button>
      </div>
    );
    await user.click(screen.getByRole('button', { name: 'Primary' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(container.firstChild).toMatchSnapshot();
  });

  it('renders Badge with square marker and accessible label', () => {
    const { container } = render(
      <div className="flex gap-2">
        <Badge variant="critical">Critical</Badge>
        <Badge variant="fulfilled">Fulfilled</Badge>
      </div>
    );
    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(container.firstChild).toMatchSnapshot();
  });

  it('renders Row with blood group monogram, meta, status, and actions', () => {
    const { container } = render(
      <Row
        bloodGroup="O+"
        title="Kauvery Hospital Tennur"
        subtitle="Tennur, Tiruchirappalli"
        meta="2 units · 4m ago"
        status={<Badge variant="open">Open</Badge>}
        actions={<Button size="sm">Accept</Button>}
      />
    );
    expect(screen.getByText('O+')).toBeInTheDocument();
    expect(screen.getByText('Kauvery Hospital Tennur')).toBeInTheDocument();
    expect(container.firstChild).toMatchSnapshot();
  });

  it('renders Field with label binding and role="alert" error', () => {
    render(
      <Field id="blood-units" label="Units needed" error="Enter 1 to 10 units">
        <input id="blood-units" className={fieldControlClass} />
      </Field>
    );
    expect(screen.getByLabelText('Units needed')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Enter 1 to 10 units');
  });

  it('renders Segmented tabs and switches selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Segmented
        ariaLabel="Language"
        value="en"
        onChange={onChange}
        options={[
          { value: 'en', label: 'EN' },
          { value: 'ta', label: 'தமிழ்' },
        ]}
      />
    );
    const taTab = screen.getByRole('tab', { name: 'தமிழ்' });
    expect(taTab).toHaveAttribute('aria-selected', 'false');
    await user.click(taTab);
    expect(onChange).toHaveBeenCalledWith('ta');
  });

  it('renders Banner with role="alert", Stat, Empty, and flat SkeletonRows', () => {
    const { container } = render(
      <div>
        <Banner
          variant="signal"
          title="Critical O- request"
          message="Kauvery Hospital Tennur · 2 units"
          onDismiss={() => {}}
        />
        <Stat label="Open" value={4} />
        <Empty title="No open requests" description="Check back shortly." />
        <SkeletonRows count={2} />
      </div>
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Critical O- request');
    expect(container.firstChild).toMatchSnapshot();
  });
});
