import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import {
  createEquirectangularProjector,
  findNearestEligibleDonors,
  resolveRequestOrigin,
} from '../lib/project';
import { FALLBACK_LANDING_NODES, TRICHY_CENTER } from '../lib/landingNodes';
import NetworkMapStatic from '../components/NetworkMapStatic';

describe('project.js equirectangular projection', () => {
  it('projects center and preserves relative East/North direction with 8% padding', () => {
    const sample = [
      { kind: 'hospital', lat: 10.75, lng: 78.66 },
      { kind: 'donor', lat: 10.83, lng: 78.74 },
      { kind: 'donor', lat: TRICHY_CENTER.lat, lng: TRICHY_CENTER.lng },
    ];
    const projector = createEquirectangularProjector(sample, 1000, 500, { padding: 0.08 });

    const sw = projector.project(10.75, 78.66, { flipY: true });
    const ne = projector.project(10.83, 78.74, { flipY: true });

    // East is +x, North is smaller y in SVG (flipY=true)
    expect(ne.x).toBeGreaterThan(sw.x);
    expect(ne.y).toBeLessThan(sw.y);

    // 8% padding kept on edges
    expect(sw.x).toBeGreaterThanOrEqual(1000 * 0.08 - 1);
    expect(ne.x).toBeLessThanOrEqual(1000 * 0.92 + 1);
    expect(ne.y).toBeGreaterThanOrEqual(500 * 0.08 - 1);
    expect(sw.y).toBeLessThanOrEqual(500 * 0.92 + 1);

    // Three.js world space (flipY=false): North is +y
    const swWorld = projector.project(10.75, 78.66, { flipY: false });
    const neWorld = projector.project(10.83, 78.74, { flipY: false });
    expect(neWorld.x).toBeGreaterThan(swWorld.x);
    expect(neWorld.y).toBeGreaterThan(swWorld.y);
  });

  it('resolves request origin from locality and finds nearest compatible donors', () => {
    const origin = resolveRequestOrigin(
      { locality: 'Tennur, Tiruchirappalli', blood_group: 'O+' },
      FALLBACK_LANDING_NODES
    );
    expect(origin).toEqual({ lat: 10.82, lng: 78.69 });

    const { matches } = findNearestEligibleDonors(
      { lat: 10.82, lng: 78.69, blood_group: 'O-' },
      FALLBACK_LANDING_NODES,
      { maxLinks: 3 }
    );
    // O- only compatible with O-
    expect(matches.length).toBeGreaterThan(0);
    for (const m of matches) {
      expect(m.node.blood_group).toBe('O-');
      expect(m.node.is_available).toBe(true);
    }
    // Sorted closest first
    for (let i = 1; i < matches.length; i += 1) {
      expect(matches[i].distanceKm).toBeGreaterThanOrEqual(matches[i - 1].distanceKm);
    }
  });
});

describe('NetworkMapStatic', () => {
  it('renders decorative SVG with hospital and donor squares and static links', () => {
    const { container } = render(
      <NetworkMapStatic
        nodes={FALLBACK_LANDING_NODES}
        activeRequest={{ lat: 10.82, lng: 78.69, blood_group: 'O+' }}
      />
    );
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    const rects = container.querySelectorAll('rect');
    expect(rects.length).toBe(FALLBACK_LANDING_NODES.length);
  });
});
