import {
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
} from 'three';
import { createEquirectangularProjector, findNearestEligibleDonors } from './project';

const HOSPITAL_SIZE = 14;
const DONOR_SIZE = 8;
const GRID_STEP = 48;
const GROW_MS = 600;
const HOLD_MS = 4000;
const FADE_MS = 400;
const TOTAL_ANIM_MS = GROW_MS + HOLD_MS + FADE_MS;
const MAX_CONCURRENT_REQUESTS = 6;
const MAX_LINKS_PER_REQUEST = 4;
const HOVER_RADIUS_PX = 42;
const HOVER_NUDGE_PX = 3;
const FRAME_INTERVAL_MS = 1000 / 30;

function easeOutCubic(t) {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

function setInstanceTranslation(mesh, index, x, y, z = 0) {
  const arr = mesh.instanceMatrix.array;
  const o = index * 16;
  arr[o] = 1;
  arr[o + 1] = 0;
  arr[o + 2] = 0;
  arr[o + 3] = 0;
  arr[o + 4] = 0;
  arr[o + 5] = 1;
  arr[o + 6] = 0;
  arr[o + 7] = 0;
  arr[o + 8] = 0;
  arr[o + 9] = 0;
  arr[o + 10] = 1;
  arr[o + 11] = 0;
  arr[o + 12] = x;
  arr[o + 13] = y;
  arr[o + 14] = z;
  arr[o + 15] = 1;
}

function buildGridPositions(width, height) {
  const halfW = width / 2;
  const halfH = height / 2;
  const coords = [];

  for (let x = -Math.floor(halfW / GRID_STEP) * GRID_STEP; x <= halfW; x += GRID_STEP) {
    coords.push(x, -halfH, 0, x, halfH, 0);
  }
  for (let y = -Math.floor(halfH / GRID_STEP) * GRID_STEP; y <= halfH; y += GRID_STEP) {
    coords.push(-halfW, y, 0, halfW, y, 0);
  }
  return new Float32Array(coords);
}

/**
 * Pure Three.js scene engine for the BloodBridge Tiruchirappalli Network Map.
 * No React dependencies; renders on demand at <= 30 fps and idles at 0 fps.
 */
export function createScene(canvas, nodes = [], tokens = {}, options = {}) {
  if (!canvas) {
    throw new Error('Canvas element is required');
  }

  const safeNodes = Array.isArray(nodes) ? nodes : [];
  const reducedMotion = Boolean(options.reducedMotion);
  const onContextLost = typeof options.onContextLost === 'function' ? options.onContextLost : null;

  const renderer = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  });
  renderer.setClearColor(0x000000, 0);

  let width = Math.max(1, canvas.clientWidth || canvas.width || 960);
  let height = Math.max(1, canvas.clientHeight || canvas.height || 320);

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height, false);

  const scene = new Scene();
  const camera = new OrthographicCamera(-width / 2, width / 2, height / 2, -height / 2, -10, 10);
  camera.position.set(0, 0, 5);

  const inkColor = new Color(tokens.ink || '#0E1210');
  const signalColor = new Color(tokens.signal || '#C62E14');
  const ruleColor = new Color(tokens.rule || '#D5D8D2');
  const donorColor = new Color(tokens.donor || '#9AA19C');

  // 1. Faint 1px ruled grid plane
  const gridGeo = new BufferGeometry();
  gridGeo.setAttribute('position', new BufferAttribute(buildGridPositions(width, height), 3));
  const gridMat = new LineBasicMaterial({
    color: ruleColor,
    transparent: true,
    opacity: 0.85,
  });
  const gridLines = new LineSegments(gridGeo, gridMat);
  scene.add(gridLines);

  // 2. Partition nodes into instanced meshes
  const hospitalIndices = [];
  const availDonorIndices = [];
  const pausedDonorIndices = [];
  const nodeMeta = safeNodes.map((node, index) => {
    let group = 'avail';
    let groupIdx = 0;
    if (node.kind === 'hospital') {
      group = 'hospital';
      groupIdx = hospitalIndices.length;
      hospitalIndices.push(index);
    } else if (node.is_available === false) {
      group = 'paused';
      groupIdx = pausedDonorIndices.length;
      pausedDonorIndices.push(index);
    } else {
      group = 'avail';
      groupIdx = availDonorIndices.length;
      availDonorIndices.push(index);
    }
    return {
      ...node,
      index,
      group,
      groupIdx,
      baseX: 0,
      baseY: 0,
      curX: 0,
      curY: 0,
    };
  });

  const hospitalGeo = new PlaneGeometry(HOSPITAL_SIZE, HOSPITAL_SIZE);
  const donorGeo = new PlaneGeometry(DONOR_SIZE, DONOR_SIZE);

  const hospitalMat = new MeshBasicMaterial({ color: inkColor });
  const availDonorMat = new MeshBasicMaterial({ color: donorColor });
  const pausedDonorMat = new MeshBasicMaterial({
    color: donorColor,
    transparent: true,
    opacity: 0.4,
  });
  const signalDonorMat = new MeshBasicMaterial({
    color: signalColor,
    transparent: true,
    opacity: 1,
  });

  const hospitalMesh =
    hospitalIndices.length > 0
      ? new InstancedMesh(hospitalGeo, hospitalMat, hospitalIndices.length)
      : null;
  const availDonorMesh =
    availDonorIndices.length > 0
      ? new InstancedMesh(donorGeo, availDonorMat, availDonorIndices.length)
      : null;
  const pausedDonorMesh =
    pausedDonorIndices.length > 0
      ? new InstancedMesh(donorGeo, pausedDonorMat, pausedDonorIndices.length)
      : null;
  const signalDonorMesh = new InstancedMesh(donorGeo, signalDonorMat, MAX_CONCURRENT_REQUESTS);
  signalDonorMesh.count = 0;

  if (hospitalMesh) scene.add(hospitalMesh);
  if (availDonorMesh) scene.add(availDonorMesh);
  if (pausedDonorMesh) scene.add(pausedDonorMesh);
  scene.add(signalDonorMesh);

  // 3. Link LineSegments buffers (ink for secondary eligible donors, signal for nearest)
  const inkLineCapacity = MAX_CONCURRENT_REQUESTS * MAX_LINKS_PER_REQUEST;
  const inkLinePositions = new Float32Array(inkLineCapacity * 6);
  const inkLineGeo = new BufferGeometry();
  const inkPosAttr = new BufferAttribute(inkLinePositions, 3);
  inkLineGeo.setAttribute('position', inkPosAttr);
  inkLineGeo.setDrawRange(0, 0);
  const inkLineMat = new LineBasicMaterial({
    color: inkColor,
    linewidth: 1.5,
    transparent: true,
    opacity: 0.8,
  });
  const inkLines = new LineSegments(inkLineGeo, inkLineMat);
  scene.add(inkLines);

  const signalLineCapacity = MAX_CONCURRENT_REQUESTS;
  const signalLinePositions = new Float32Array(signalLineCapacity * 6);
  const signalLineGeo = new BufferGeometry();
  const signalPosAttr = new BufferAttribute(signalLinePositions, 3);
  signalLineGeo.setAttribute('position', signalPosAttr);
  signalLineGeo.setDrawRange(0, 0);
  const signalLineMat = new LineBasicMaterial({
    color: signalColor,
    linewidth: 1.5,
    transparent: true,
    opacity: 1,
  });
  const signalLines = new LineSegments(signalLineGeo, signalLineMat);
  scene.add(signalLines);

  let projector = createEquirectangularProjector(safeNodes, width, height, { padding: 0.08 });
  let pointerWorld = null;
  let hoveredNodeIdx = -1;
  let paused = false;
  let disposed = false;
  let rafId = 0;
  let lastRenderTime = 0;
  let dirty = true;
  const activeAnimations = [];

  function applyNodePositions() {
    let nextHoveredIdx = -1;
    let bestDistSq = HOVER_RADIUS_PX * HOVER_RADIUS_PX;

    if (pointerWorld) {
      for (let i = 0; i < nodeMeta.length; i += 1) {
        const dx = nodeMeta[i].baseX - pointerWorld.x;
        const dy = nodeMeta[i].baseY - pointerWorld.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          nextHoveredIdx = i;
        }
      }
    }

    hoveredNodeIdx = nextHoveredIdx;

    for (let i = 0; i < nodeMeta.length; i += 1) {
      const m = nodeMeta[i];
      let x = m.baseX;
      let y = m.baseY;

      if (i === hoveredNodeIdx && pointerWorld) {
        const dx = m.baseX - pointerWorld.x;
        const dy = m.baseY - pointerWorld.y;
        const dist = Math.hypot(dx, dy) || 1;
        const factor = HOVER_NUDGE_PX * (1 - dist / HOVER_RADIUS_PX);
        x += (dx / dist) * factor;
        y += (dy / dist) * factor;
      }

      m.curX = x;
      m.curY = y;

      if (m.group === 'hospital' && hospitalMesh) {
        setInstanceTranslation(hospitalMesh, m.groupIdx, x, y, 0.3);
      } else if (m.group === 'paused' && pausedDonorMesh) {
        setInstanceTranslation(pausedDonorMesh, m.groupIdx, x, y, 0.1);
      } else if (availDonorMesh) {
        setInstanceTranslation(availDonorMesh, m.groupIdx, x, y, 0.1);
      }
    }

    if (hospitalMesh) hospitalMesh.instanceMatrix.needsUpdate = true;
    if (availDonorMesh) availDonorMesh.instanceMatrix.needsUpdate = true;
    if (pausedDonorMesh) pausedDonorMesh.instanceMatrix.needsUpdate = true;
  }

  function recomputeBasePositions() {
    projector = createEquirectangularProjector(safeNodes, width, height, { padding: 0.08 });
    for (let i = 0; i < nodeMeta.length; i += 1) {
      const pos = projector.project(nodeMeta[i].lat, nodeMeta[i].lng, { flipY: false });
      nodeMeta[i].baseX = pos.x;
      nodeMeta[i].baseY = pos.y;
    }
    applyNodePositions();
  }

  function updateLinksAndHighlights(now) {
    let inkSegCount = 0;
    let signalSegCount = 0;
    let signalDonorCount = 0;
    let maxLinkOpacity = 0;

    for (let i = activeAnimations.length - 1; i >= 0; i -= 1) {
      const anim = activeAnimations[i];
      const elapsed = now - anim.startTime;
      if (elapsed >= TOTAL_ANIM_MS) {
        activeAnimations.splice(i, 1);
        continue;
      }

      const growT = elapsed < GROW_MS ? easeOutCubic(elapsed / GROW_MS) : 1;
      const alpha =
        elapsed <= GROW_MS + HOLD_MS
          ? 1
          : Math.max(0, 1 - (elapsed - GROW_MS - HOLD_MS) / FADE_MS);

      if (alpha > maxLinkOpacity) maxLinkOpacity = alpha;

      const originPos = projector.project(anim.originLat, anim.originLng, { flipY: false });

      anim.targetIndices.forEach((nodeIdx, matchRank) => {
        const target = nodeMeta[nodeIdx];
        if (!target) return;

        const endX = originPos.x + (target.curX - originPos.x) * growT;
        const endY = originPos.y + (target.curY - originPos.y) * growT;

        if (matchRank === 0) {
          if (signalSegCount < signalLineCapacity) {
            const p = signalSegCount * 6;
            signalLinePositions[p] = originPos.x;
            signalLinePositions[p + 1] = originPos.y;
            signalLinePositions[p + 2] = 0.06;
            signalLinePositions[p + 3] = endX;
            signalLinePositions[p + 4] = endY;
            signalLinePositions[p + 5] = 0.06;
            signalSegCount += 1;
          }
          if (growT >= 0.9 && signalDonorCount < MAX_CONCURRENT_REQUESTS) {
            setInstanceTranslation(signalDonorMesh, signalDonorCount, target.curX, target.curY, 0.2);
            signalDonorCount += 1;
          }
        } else if (inkSegCount < inkLineCapacity) {
          const p = inkSegCount * 6;
          inkLinePositions[p] = originPos.x;
          inkLinePositions[p + 1] = originPos.y;
          inkLinePositions[p + 2] = 0.05;
          inkLinePositions[p + 3] = endX;
          inkLinePositions[p + 4] = endY;
          inkLinePositions[p + 5] = 0.05;
          inkSegCount += 1;
        }
      });
    }

    inkPosAttr.needsUpdate = true;
    inkLineGeo.setDrawRange(0, inkSegCount * 2);
    inkLineMat.opacity = 0.8 * maxLinkOpacity;

    signalPosAttr.needsUpdate = true;
    signalLineGeo.setDrawRange(0, signalSegCount * 2);
    signalLineMat.opacity = maxLinkOpacity;

    signalDonorMesh.count = signalDonorCount;
    if (signalDonorCount > 0) {
      signalDonorMesh.instanceMatrix.needsUpdate = true;
    }
    signalDonorMat.opacity = maxLinkOpacity;
  }

  function renderFrame(now) {
    updateLinksAndHighlights(now);
    renderer.render(scene, camera);
    lastRenderTime = now;
    dirty = false;
  }

  function tick(now) {
    rafId = 0;
    if (disposed || paused) return;

    const hasActiveAnim = activeAnimations.length > 0;
    if (!hasActiveAnim && !dirty) return;

    if (now - lastRenderTime >= FRAME_INTERVAL_MS || dirty) {
      renderFrame(now);
    }

    if (activeAnimations.length > 0 || dirty) {
      rafId = window.requestAnimationFrame(tick);
    }
  }

  function scheduleRender() {
    dirty = true;
    if (disposed || paused || rafId) return;
    rafId = window.requestAnimationFrame(tick);
  }

  function handlePointerMove(event) {
    if (disposed || paused) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerWorld = {
      x: event.clientX - rect.left - width / 2,
      y: height / 2 - (event.clientY - rect.top),
    };
    applyNodePositions();
    scheduleRender();
  }

  function handlePointerLeave() {
    if (!pointerWorld) return;
    pointerWorld = null;
    applyNodePositions();
    scheduleRender();
  }

  function handleContextLost(event) {
    event.preventDefault();
    paused = true;
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (onContextLost) onContextLost();
  }

  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerleave', handlePointerLeave);
  canvas.addEventListener('webglcontextlost', handleContextLost, false);

  recomputeBasePositions();
  renderFrame(performance.now());

  return {
    addRequest(req) {
      if (disposed || reducedMotion || !req) return;
      const { origin, matches } = findNearestEligibleDonors(req, safeNodes, {
        maxLinks: MAX_LINKS_PER_REQUEST,
      });
      if (matches.length === 0) return;

      if (activeAnimations.length >= MAX_CONCURRENT_REQUESTS) {
        activeAnimations.shift();
      }
      activeAnimations.push({
        originLat: origin.lat,
        originLng: origin.lng,
        targetIndices: matches.map((m) => m.index),
        startTime: performance.now(),
      });
      scheduleRender();
    },

    resize(nextW, nextH) {
      if (disposed) return;
      const w = Math.max(1, Math.round(nextW));
      const h = Math.max(1, Math.round(nextH));
      if (w === width && h === height) return;

      width = w;
      height = h;
      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.updateProjectionMatrix();

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);

      gridGeo.setAttribute('position', new BufferAttribute(buildGridPositions(width, height), 3));
      recomputeBasePositions();
      scheduleRender();
    },

    updateTokens(nextTokens = {}) {
      if (disposed) return;
      if (nextTokens.ink) {
        hospitalMat.color.set(nextTokens.ink);
        inkLineMat.color.set(nextTokens.ink);
      }
      if (nextTokens.signal) {
        signalLineMat.color.set(nextTokens.signal);
        signalDonorMat.color.set(nextTokens.signal);
      }
      if (nextTokens.rule) {
        gridMat.color.set(nextTokens.rule);
      }
      if (nextTokens.donor) {
        availDonorMat.color.set(nextTokens.donor);
        pausedDonorMat.color.set(nextTokens.donor);
      }
      scheduleRender();
    },

    pause() {
      paused = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    },

    resume() {
      if (disposed) return;
      paused = false;
      scheduleRender();
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      paused = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('webglcontextlost', handleContextLost, false);

      gridGeo.dispose();
      gridMat.dispose();
      hospitalGeo.dispose();
      donorGeo.dispose();
      hospitalMat.dispose();
      availDonorMat.dispose();
      pausedDonorMat.dispose();
      signalDonorMat.dispose();
      inkLineGeo.dispose();
      inkLineMat.dispose();
      signalLineGeo.dispose();
      signalLineMat.dispose();

      renderer.dispose();
      if (typeof renderer.forceContextLoss === 'function') {
        try {
          renderer.forceContextLoss();
        } catch {
          // Ignore if context is already lost
        }
      }
    },
  };
}
