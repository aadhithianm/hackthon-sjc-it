import { useEffect, useRef, useState } from 'react';
import { FALLBACK_LANDING_NODES, fetchLandingNodes } from '../lib/landingNodes';
import NetworkMapStatic from './NetworkMapStatic';

function hasStaticQueryParam() {
  if (typeof window === 'undefined') return false;
  const search = window.location.search || '';
  const hashQueryIdx = (window.location.hash || '').indexOf('?');
  const hashSearch = hashQueryIdx >= 0 ? window.location.hash.slice(hashQueryIdx) : '';
  return (
    new URLSearchParams(search).get('static') === '1' ||
    new URLSearchParams(hashSearch).get('static') === '1'
  );
}

export function shouldUseStaticNetworkMap() {
  if (typeof window === 'undefined') return true;
  if (hasStaticQueryParam()) return true;

  const isMobile =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 768px)').matches
      : window.innerWidth <= 768;
  if (isMobile) return true;

  const reducedMotion =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;
  if (reducedMotion) return true;

  if (typeof window.WebGLRenderingContext === 'undefined') return true;

  try {
    const probe = document.createElement('canvas');
    const ctx = probe.getContext('webgl2') || probe.getContext('webgl');
    return !ctx;
  } catch {
    return true;
  }
}

function readSceneTokens(el) {
  if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') {
    return { ink: '#0E1210', signal: '#C62E14', rule: '#D5D8D2', donor: '#9AA19C' };
  }
  const styles = window.getComputedStyle(el || document.documentElement);
  return {
    ink: styles.getPropertyValue('--ink').trim() || '#0E1210',
    signal: styles.getPropertyValue('--signal').trim() || '#C62E14',
    rule: styles.getPropertyValue('--rule').trim() || '#D5D8D2',
    donor: '#9AA19C',
  };
}

const NetworkMap = ({ nodes: nodesProp = null, latestRequest = null, requestEvent = null }) => {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneRef = useRef(null);
  const latestRequestRef = useRef(latestRequest);
  latestRequestRef.current = latestRequest;

  const [fetchedNodes, setFetchedNodes] = useState(null);
  const nodes = Array.isArray(nodesProp) && nodesProp.length > 0
    ? nodesProp
    : fetchedNodes || FALLBACK_LANDING_NODES;
  const [forceStatic, setForceStatic] = useState(() => shouldUseStaticNetworkMap());
  const [webglReady, setWebglReady] = useState(false);

  // Fetch public_landing_nodes when nodesProp is not supplied
  useEffect(() => {
    if (Array.isArray(nodesProp) && nodesProp.length > 0) return undefined;
    let active = true;
    fetchLandingNodes().then((fetched) => {
      if (active && Array.isArray(fetched) && fetched.length > 0) {
        setFetchedNodes(fetched);
      }
    });
    return () => {
      active = false;
    };
  }, [nodesProp]);

  // Re-evaluate static fallback when viewport width or reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;

    const mobileMq = window.matchMedia('(max-width: 768px)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onPolicyChange = () => {
      setForceStatic(shouldUseStaticNetworkMap());
    };

    mobileMq.addEventListener?.('change', onPolicyChange);
    motionMq.addEventListener?.('change', onPolicyChange);
    return () => {
      mobileMq.removeEventListener?.('change', onPolicyChange);
      motionMq.removeEventListener?.('change', onPolicyChange);
    };
  }, []);

  // Lazy-load Three.js scene engine after first paint
  useEffect(() => {
    if (forceStatic) return undefined;

    let cancelled = false;
    let idleHandle = null;
    let usedIdleCallback = false;
    let resizeObserver = null;
    let intersectionObserver = null;
    let themeObserver = null;
    let isIntersecting = true;

    const handleVisibilityChange = () => {
      if (!sceneRef.current) return;
      if (document.hidden || !isIntersecting) {
        sceneRef.current.pause();
      } else {
        sceneRef.current.resume();
      }
    };

    const mountScene = async () => {
      if (cancelled || !canvasRef.current || !containerRef.current) return;
      try {
        const { createScene } = await import('../lib/networkScene');
        if (cancelled || !canvasRef.current || !containerRef.current) return;

        const tokens = readSceneTokens(containerRef.current);
        const sceneApi = createScene(canvasRef.current, nodes, tokens, {
          onContextLost: () => {
            if (!cancelled) {
              setWebglReady(false);
              setForceStatic(true);
            }
          },
        });

        sceneRef.current = sceneApi;
        setWebglReady(true);

        if (latestRequestRef.current) {
          sceneApi.addRequest(latestRequestRef.current);
        }

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver((entries) => {
            for (const entry of entries) {
              const { width, height } = entry.contentRect;
              if (width > 0 && height > 0) {
                sceneApi.resize(width, height);
              }
            }
          });
          resizeObserver.observe(containerRef.current);
        }

        if (typeof IntersectionObserver !== 'undefined') {
          intersectionObserver = new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              if (!entry) return;
              isIntersecting = entry.isIntersecting;
              if (!isIntersecting || document.hidden) {
                sceneApi.pause();
              } else {
                sceneApi.resume();
              }
            },
            { threshold: 0.05 }
          );
          intersectionObserver.observe(containerRef.current);
        }

        document.addEventListener('visibilitychange', handleVisibilityChange);

        if (typeof MutationObserver !== 'undefined') {
          themeObserver = new MutationObserver(() => {
            sceneApi.updateTokens(readSceneTokens(containerRef.current));
          });
          themeObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
          });
        }
      } catch {
        if (!cancelled) {
          setWebglReady(false);
          setForceStatic(true);
        }
      }
    };

    if (typeof window.requestIdleCallback === 'function') {
      usedIdleCallback = true;
      idleHandle = window.requestIdleCallback(mountScene, { timeout: 600 });
    } else {
      idleHandle = window.setTimeout(mountScene, 300);
    }

    return () => {
      cancelled = true;
      if (idleHandle !== null) {
        if (usedIdleCallback && typeof window.cancelIdleCallback === 'function') {
          window.cancelIdleCallback(idleHandle);
        } else {
          window.clearTimeout(idleHandle);
        }
      }
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      themeObserver?.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (sceneRef.current) {
        sceneRef.current.dispose();
        sceneRef.current = null;
      }
      setWebglReady(false);
    };
  }, [forceStatic, nodes]);

  // Trigger link animation when a Realtime request event arrives
  useEffect(() => {
    if (!requestEvent?.request || !sceneRef.current) return;
    sceneRef.current.addRequest(requestEvent.request);
  }, [requestEvent]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="relative w-full aspect-[3/1] min-h-[180px] max-h-[340px] bg-[var(--bg)] border-t-2 border-b border-[var(--rule-structural)] overflow-hidden"
    >
      {!forceStatic && (
        <canvas
          ref={canvasRef}
          tabIndex={-1}
          aria-hidden="true"
          className={`w-full h-full block transition-opacity duration-200 ${
            webglReady ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      )}
      {(!webglReady || forceStatic) && (
        <div className="absolute inset-0">
          <NetworkMapStatic nodes={nodes} activeRequest={latestRequest} />
        </div>
      )}
    </div>
  );
};

export default NetworkMap;
