import { useMemo } from 'react';
import { createEquirectangularProjector, findNearestEligibleDonors } from '../lib/project';

const VIEWBOX_WIDTH = 960;
const VIEWBOX_HEIGHT = 320;
const GRID_STEP = 48;

const NetworkMapStatic = ({ nodes = [], activeRequest = null, className = '' }) => {
  const { points, links, nearestDonorIdx } = useMemo(() => {
    const projector = createEquirectangularProjector(nodes, VIEWBOX_WIDTH, VIEWBOX_HEIGHT, {
      padding: 0.08,
    });

    const mapped = nodes.map((node, index) => {
      const pos = projector.project(node.lat, node.lng, { flipY: true });
      return { ...node, index, x: pos.x, y: pos.y };
    });

    let computedLinks = [];
    let nearestIdx = -1;

    if (activeRequest && mapped.length > 0) {
      const { origin, matches } = findNearestEligibleDonors(activeRequest, nodes, { maxLinks: 4 });
      const originPos = projector.project(origin.lat, origin.lng, { flipY: true });
      computedLinks = matches.map((m, idx) => {
        const target = mapped[m.index];
        if (idx === 0) nearestIdx = m.index;
        return {
          x1: originPos.x,
          y1: originPos.y,
          x2: target.x,
          y2: target.y,
          isNearest: idx === 0,
        };
      });
    }

    return { points: mapped, links: computedLinks, nearestDonorIdx: nearestIdx };
  }, [nodes, activeRequest]);

  const verticalLines = useMemo(() => {
    const lines = [];
    for (let x = GRID_STEP; x < VIEWBOX_WIDTH; x += GRID_STEP) {
      lines.push(x);
    }
    return lines;
  }, []);

  const horizontalLines = useMemo(() => {
    const lines = [];
    for (let y = GRID_STEP; y < VIEWBOX_HEIGHT; y += GRID_STEP) {
      lines.push(y);
    }
    return lines;
  }, []);

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
      className={`w-full h-full block select-none ${className}`}
    >
      {/* Faint 1px ruled Ward Board grid */}
      <g stroke="var(--rule)" strokeWidth="1" opacity="0.85">
        {verticalLines.map((x) => (
          <line key={`v-${x}`} x1={x} y1={0} x2={x} y2={VIEWBOX_HEIGHT} />
        ))}
        {horizontalLines.map((y) => (
          <line key={`h-${y}`} x1={0} y1={y} x2={VIEWBOX_WIDTH} y2={y} />
        ))}
      </g>

      {/* Static request-to-donor links (nearest link in --signal, others in --ink) */}
      {links.length > 0 && (
        <g>
          {links.map((link, idx) => (
            <line
              key={`link-${idx}`}
              x1={link.x1}
              y1={link.y1}
              x2={link.x2}
              y2={link.y2}
              stroke={link.isNearest ? 'var(--signal)' : 'var(--ink)'}
              strokeWidth="1.5"
              strokeOpacity={link.isNearest ? 1 : 0.75}
            />
          ))}
        </g>
      )}

      {/* Donor nodes: 8px squares (#9AA19C, 100% available / 40% paused, nearest matched in --signal) */}
      <g>
        {points
          .filter((p) => p.kind === 'donor')
          .map((p) => {
            const isNearest = p.index === nearestDonorIdx;
            return (
              <rect
                key={`donor-${p.index}`}
                x={p.x - 4}
                y={p.y - 4}
                width="8"
                height="8"
                fill={isNearest ? 'var(--signal)' : '#9AA19C'}
                fillOpacity={isNearest ? 1 : p.is_available === false ? 0.4 : 1}
              />
            );
          })}
      </g>

      {/* Hospital nodes: 14px squares (--ink) */}
      <g>
        {points
          .filter((p) => p.kind === 'hospital')
          .map((p) => (
            <rect
              key={`hospital-${p.index}`}
              x={p.x - 7}
              y={p.y - 7}
              width="14"
              height="14"
              fill="var(--ink)"
            />
          ))}
      </g>
    </svg>
  );
};

export default NetworkMapStatic;
