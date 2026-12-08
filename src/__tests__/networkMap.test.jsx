import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { FALLBACK_LANDING_NODES } from '../lib/landingNodes';

const mockRender = vi.fn();
const mockDispose = vi.fn();
const mockForceContextLoss = vi.fn();
const mockSetSize = vi.fn();
const mockSetPixelRatio = vi.fn();
const mockSetClearColor = vi.fn();

vi.mock('three', () => {
  class WebGLRenderer {
    constructor() {
      this.domElement = document.createElement('canvas');
    }
    setClearColor(...args) {
      mockSetClearColor(...args);
    }
    setPixelRatio(...args) {
      mockSetPixelRatio(...args);
    }
    setSize(...args) {
      mockSetSize(...args);
    }
    render(...args) {
      mockRender(...args);
    }
    dispose() {
      mockDispose();
    }
    forceContextLoss() {
      mockForceContextLoss();
    }
  }
  class Scene {
    add() {}
  }
  class OrthographicCamera {
    constructor(l, r, t, b) {
      this.left = l;
      this.right = r;
      this.top = t;
      this.bottom = b;
      this.position = { set: vi.fn() };
    }
    updateProjectionMatrix() {}
  }
  class InstancedMesh {
    constructor(_geo, _mat, count) {
      this.count = count;
      this.instanceMatrix = {
        array: new Float32Array(count * 16),
        needsUpdate: false,
      };
    }
  }
  class PlaneGeometry {
    dispose() {}
  }
  class MeshBasicMaterial {
    constructor() {
      this.color = { set: vi.fn() };
      this.opacity = 1;
    }
    dispose() {}
  }
  class LineBasicMaterial {
    constructor() {
      this.color = { set: vi.fn() };
      this.opacity = 1;
    }
    dispose() {}
  }
  class BufferAttribute {
    constructor(array, itemSize) {
      this.array = array;
      this.itemSize = itemSize;
      this.needsUpdate = false;
    }
  }
  class BufferGeometry {
    setAttribute() {}
    setDrawRange() {}
    dispose() {}
  }
  class LineSegments {}
  class Color {
    constructor(val) {
      this.val = val;
    }
    set(val) {
      this.val = val;
    }
  }

  return {
    WebGLRenderer,
    Scene,
    OrthographicCamera,
    InstancedMesh,
    PlaneGeometry,
    MeshBasicMaterial,
    LineSegments,
    BufferGeometry,
    Color,
    BufferAttribute,
    LineBasicMaterial,
  };
});

import NetworkMap from '../components/NetworkMap';
import { shouldUseStaticNetworkMap } from '../lib/networkCapabilities';
import { createScene } from '../lib/networkScene';

describe('NetworkMap static fallback selection', () => {
  const originalMatchMedia = window.matchMedia;
  const originalWebGL = window.WebGLRenderingContext;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    window.WebGLRenderingContext = originalWebGL;
    window.history.replaceState({}, '', '/');
  });

  it('picks static SVG when prefers-reduced-motion: reduce is active', () => {
    window.WebGLRenderingContext = function MockWebGL() {};
    window.matchMedia = vi.fn((query) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    expect(shouldUseStaticNetworkMap()).toBe(true);

    const { container } = render(<NetworkMap nodes={FALLBACK_LANDING_NODES} />);
    expect(container.querySelector('canvas')).toBeNull();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('picks static SVG when WebGLRenderingContext is missing', () => {
    window.WebGLRenderingContext = undefined;
    window.matchMedia = vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    expect(shouldUseStaticNetworkMap()).toBe(true);

    const { container } = render(<NetworkMap nodes={FALLBACK_LANDING_NODES} />);
    expect(container.querySelector('canvas')).toBeNull();
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('picks static SVG when ?static=1 is present', () => {
    window.WebGLRenderingContext = function MockWebGL() {};
    window.matchMedia = vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    window.history.replaceState({}, '', '/?static=1');

    expect(shouldUseStaticNetworkMap()).toBe(true);
  });
});

describe('networkScene engine (mocked three)', () => {
  it('mounts, handles request animation + resize + dispose with forceContextLoss', () => {
    const canvas = document.createElement('canvas');
    Object.defineProperty(canvas, 'clientWidth', { value: 960 });
    Object.defineProperty(canvas, 'clientHeight', { value: 320 });

    const api = createScene(canvas, FALLBACK_LANDING_NODES, {
      ink: '#0E1210',
      signal: '#C62E14',
      rule: '#D5D8D2',
    });

    expect(mockSetSize).toHaveBeenCalledWith(960, 320, false);
    expect(mockRender).toHaveBeenCalledTimes(1);

    api.addRequest({ lat: 10.82, lng: 78.69, blood_group: 'O+' });
    api.resize(800, 280);
    expect(mockSetSize).toHaveBeenCalledWith(800, 280, false);

    api.dispose();
    expect(mockDispose).toHaveBeenCalledTimes(1);
    expect(mockForceContextLoss).toHaveBeenCalledTimes(1);
  });
});
