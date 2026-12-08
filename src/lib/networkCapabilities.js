export function hasStaticQueryParam() {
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
