import React, { useEffect, useRef, useState } from "react";

import type { Orbit, Point } from "@/lib/orbits";

export interface View {
  rotation: number;
  elevation: number;
  zoom: number;
  focus?: Point;
}

interface Props {
  view: View;
  planets: Orbit[];
  asteroid: Orbit;
  children: React.ReactNode;
}

const BODIES: Record<string, [radius: number, color: string]> = {
  Mercury: [5, "#b9bbca"],
  Venus: [8, "#f5ba73"],
  Earth: [10, "#399bf5"],
  Mars: [7, "#ed754e"],
  Jupiter: [17, "#dea374"],
  Saturn: [14, "#ebce92"],
  Uranus: [11, "#79dbe4"],
  Neptune: [11, "#507cf5"],
  Pluto: [5, "#c7b4a6"],
};

// A stippled band suggests the main belt. No individual dot represents a
// tracked body. Keeping it in orbital coordinates lets it turn with the view.
function belt(seed: number, count: number): string {
  const random = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: count }, () => {
    const angle = random() * 2 * Math.PI;
    const radius = 2.05 + (random() + random() + random()) * 0.43;
    return `M${(radius * Math.cos(angle)).toFixed(3)} ${(radius * Math.sin(angle)).toFixed(3)}h0`;
  }).join("");
}

// Eight cubic Bézier arcs approximate a unit circle. Project their control
// points into screen pixels so large outer orbits stay cheap to paint.
const ARC = Math.PI / 4;
const HANDLE = (4 / 3) * Math.tan(ARC / 4);
const ORBIT_CURVE = Array.from({ length: 8 }, (_, index) => {
  const x = Math.cos(index * ARC);
  const y = Math.sin(index * ARC);
  const u = Math.cos((index + 1) * ARC);
  const v = Math.sin((index + 1) * ARC);
  return [
    [x - HANDLE * y, y + HANDLE * x],
    [u + HANDLE * v, v - HANDLE * u],
    [u, v],
  ];
}).flat();

const DUST = [belt(43, 1700), belt(17, 450), belt(23, 95)];

function Planet({
  name,
  radius,
}: {
  name: string;
  radius: number;
}): React.JSX.Element {
  return (
    <g transform={`scale(${radius / 10})`}>
      {name === "Saturn" && (
        <ellipse
          rx="18"
          ry="5"
          transform="rotate(-22)"
          fill="none"
          stroke="#d7bf97"
          strokeWidth="3"
        />
      )}
      <circle r="10" fill={BODIES[name][1]} />
      {name === "Earth" && (
        <path
          fill="#79d8ac"
          d="M-9-4Q-6-10 0-10L3-7-2-5-1-2-5 1-7-2ZM0 0L5 2 2 6 0 9-2 4-4 1ZM7-6Q11-2 9 4L6 1Z"
        />
      )}
      {name === "Jupiter" && (
        <path
          d="M-7-6Q0-3 8-5M-10-1Q0 2 10 0M-9 4Q0 7 8 5"
          stroke="#ffe5be"
          fill="none"
          strokeWidth="2.5"
        />
      )}
      <circle r="10" fill="url(#planet-shade)" />
      {name === "Saturn" && (
        <path
          transform="rotate(-22)"
          d="M-18 0a18 5 0 0 0 36 0"
          fill="none"
          stroke="#f8e1b5"
          strokeWidth="3"
        />
      )}
    </g>
  );
}

export default function AsteroidMap({
  view,
  planets,
  asteroid,
  children,
}: Props): React.JSX.Element {
  const frame = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<DOMRectReadOnly>();
  const { width, height } = size ?? { width: 960, height: 460 };
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) setSize(entry.contentRect);
    });
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);

  const compact = width < 600;
  const { rotation } = view;
  // Give narrow screens a steeper view while keeping the horizon and both poles.
  const elevation = compact
    ? Math.atan2(1.58 * Math.sin(view.elevation), Math.cos(view.elevation))
    : view.elevation;
  const cos = Math.cos(rotation);
  const sin = Math.sin(rotation);
  // Keep the ecliptic level as the camera rotates above and below it.
  function project({ x, y, z }: Point, scale = 1): [number, number] {
    const across = x * cos - y * sin;
    const up =
      (x * sin + y * cos) * Math.sin(elevation) + z * Math.cos(elevation);
    return [scale * across, -scale * up];
  }
  // Frame the whole projected ellipse once per camera angle. Its vertical
  // extent is the amplitude of majorY * cos(E) + minorY * sin(E).
  const [, majorY] = project(asteroid.major);
  const [, minorY] = project(asteroid.minor);
  const halfHeight = Math.hypot(majorY, minorY);
  const top = compact ? 76 : 94;
  const bottom = height - (compact ? 56 : 64);
  const fit = Math.min(
    width * 0.159,
    height * 0.293,
    (bottom - top) / (2 * halfHeight),
  );
  const scale = fit * view.zoom;
  const focusY = majorY * asteroid.e;
  const originY = Math.max(
    top + fit * (halfHeight + focusY),
    Math.min(height / 2 + 10, bottom - fit * (halfHeight - focusY)),
  );

  const matrix = (major: Point, minor: Point, e: number): string => {
    const [a, b] = project(major, scale);
    const [c, d] = project(minor, scale);
    return `matrix(${a} ${b} ${c} ${d} ${-a * e} ${-b * e})`;
  };

  function orbitPath({ major, minor, e }: Orbit): string {
    const [a, b] = project(major, scale);
    const [c, d] = project(minor, scale);
    const point = (x: number, y: number): string =>
      `${(a * (x - e) + c * y).toFixed(2)} ${(b * (x - e) + d * y).toFixed(2)}`;
    const curve = ORBIT_CURVE.map(([x, y]) => point(x, y)).join(" ");
    return `M${point(1, 0)}C${curve}Z`;
  }

  // Paint the highlight directly on the orbit, just behind the asteroid.
  const highlightAngle = asteroid.angle - 0.25;
  const [ax, ay] = project(asteroid.position, scale);
  const [offsetX, offsetY] = view.focus
    ? project(view.focus, scale - fit)
    : [0, 0];
  const center = [width / 2 - offsetX, originY - offsetY];
  const markerX = center[0] + ax;
  const markerY = center[1] + ay;
  const small = scale < 38;
  const labelBelow = compact && view.zoom < 0.16;
  const labelWidth = compact ? 144 : 174;
  const labelLeft = markerX > width - labelWidth;
  const sunRadius = Math.min(compact ? 15 : 23, Math.max(4, scale * 0.21));
  const visible = planets.filter(({ major, minor, e }) => {
    if (Math.hypot(major.x, major.y, major.z) * scale <= 10) return false;

    // If all four corners lie inside a projected orbit, its entire stroke
    // is offscreen. Test in the unit circle's coordinates before drawing.
    const [a, b] = project(major, scale);
    const [c, d] = project(minor, scale);
    const det = a * d - b * c;
    const padding = 32;
    return [-padding, width + padding].some((left) =>
      [-padding, height + padding].some((top) => {
        const x = left - center[0];
        const y = top - center[1];
        return (
          Math.hypot(d * x - c * y + e * det, a * y - b * x) >= Math.abs(det)
        );
      }),
    );
  });
  const bodies = visible.map(({ name, position }) => {
    const [x, y] = project(position, scale);
    const radius =
      BODIES[name][0] *
      Math.min(
        1,
        Math.max(compact ? 0.32 : 0.57, scale / 77),
        compact ? 0.78 : 1,
      );
    return { name, x, y, radius };
  });

  // Anchor each label on a consistent side. Put Earth above
  // its marker to leave room for Venus. Fade labels when they overlap.
  const labelX = labelBelow
    ? ax
    : ax + (labelLeft ? -1 : 1) * (labelWidth / 2 + 14);
  const labelY = ay + (labelBelow ? 68 : -26);
  const markers: {
    name: string;
    x: number;
    y: number;
    radius: number;
    labelOffset: number;
    crowded: boolean;
  }[] = [];
  for (const { name, x, y, radius } of bodies) {
    const labelOffset = (name === "Earth" ? -1 : 1) * (radius + 13);
    const baseline = y + labelOffset;
    const half = name.length * 3.6;
    const crowded =
      x + center[0] < half + 4 ||
      x + center[0] > width - half - 4 ||
      baseline + center[1] < 72 ||
      baseline + center[1] > height - 55 ||
      Math.hypot(Math.max(0, Math.abs(x) - half), baseline) < sunRadius + 8 ||
      (Math.abs(x - labelX) < half + labelWidth / 2 &&
        Math.abs(baseline - labelY) < 20) ||
      (Math.abs(x - ax) < half + (small ? 6 : 22) &&
        Math.abs(baseline - ay) < (small ? 14 : 50)) ||
      bodies.some(
        (b) =>
          Math.abs(b.x - x) < half + b.radius &&
          Math.abs(b.y - baseline) < b.radius + 9,
      ) ||
      markers.some(
        (other) =>
          !other.crowded &&
          Math.abs(other.x - x) < half + other.name.length * 3.6 + 4 &&
          Math.abs(other.y + other.labelOffset - baseline) < 17,
      );
    markers.push({ name, x, y, radius, labelOffset, crowded });
  }

  return (
    <>
      <svg
        className="orbit-chart absolute inset-0 size-full"
        viewBox={`0 0 ${width} ${height}`}
        ref={frame}
        aria-hidden="true"
      >
        <defs>
          <radialGradient
            id="tacescu-orbit"
            gradientUnits="userSpaceOnUse"
            cx={Math.cos(highlightAngle)}
            cy={Math.sin(highlightAngle)}
            r="0.72"
          >
            <stop stopColor="#ffda91" />
            <stop offset="1" stopColor="#ffa858" stopOpacity=".8" />
          </radialGradient>
          <radialGradient id="sun-core" cx=".36" cy=".31" r=".7">
            <stop stopColor="#fffad2" />
            <stop offset=".58" stopColor="#ffcf64" />
            <stop offset="1" stopColor="#ff872e" />
          </radialGradient>
          <radialGradient id="sun-glow">
            <stop stopColor="#ffbc49" stopOpacity=".82" />
            <stop offset=".32" stopColor="#ff9634" stopOpacity=".23" />
            <stop offset="1" stopColor="#ff8429" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="planet-shade" cx=".31" cy=".26" r=".77">
            <stop stopColor="#fff" stopOpacity=".65" />
            <stop offset=".42" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#030f30" stopOpacity=".62" />
          </radialGradient>
        </defs>
        <g transform={`translate(${center})`}>
          {size && !small && (
            <g
              transform={matrix({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, 0)}
              strokeLinecap="round"
              stroke="#bdd8ff"
            >
              {DUST.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  strokeWidth={1 + i * 0.6}
                  opacity={(compact ? 0.15 : 0.26) + i * 0.09}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </g>
          )}
          <g fill="none" stroke="#94c9ff" strokeOpacity=".52">
            {visible.map((orbit) => (
              <path key={orbit.name} d={orbitPath(orbit)} />
            ))}
          </g>
          <circle
            transform={matrix(asteroid.major, asteroid.minor, asteroid.e)}
            r="1"
            fill="none"
            stroke="url(#tacescu-orbit)"
            strokeWidth="1.8"
            vectorEffect="non-scaling-stroke"
          />
          <circle r={sunRadius * 4.8} fill="url(#sun-glow)" />
          <circle r={sunRadius} fill="url(#sun-core)" />
          {/* Until measured, use the same SVG coordinates for every body. */}
          {!size && (
            <>
              {bodies.map(({ name, x, y, radius }) => (
                <g key={name} transform={`translate(${x} ${y})`}>
                  <Planet name={name} radius={radius} />
                </g>
              ))}
              <circle
                cx={ax}
                cy={ay}
                r="8"
                fill="#ffab50"
                stroke="#ffe9c7"
                strokeWidth="2"
              />
            </>
          )}
        </g>
      </svg>
      {/* Rasterize each planet and its text together, then translate the whole
          layer by fractional pixels. Repainting moving SVG text snaps it to rows. */}
      {size &&
        markers.map(({ name, x, y, radius, labelOffset, crowded }) => (
          <div
            key={name}
            className="orbit-planet"
            style={{
              transform: `translate3d(${x + center[0]}px, ${y + center[1]}px, 0)`,
            }}
            aria-hidden="true"
          >
            <svg viewBox="-48 -48 96 96">
              <Planet name={name} radius={radius} />
              <text
                textAnchor="middle"
                dominantBaseline="central"
                y={labelOffset}
                opacity={crowded ? 0 : 1}
              >
                {name}
              </text>
            </svg>
          </div>
        ))}
      <div
        className="tacescu-marker"
        hidden={!size}
        data-small={small}
        data-left={labelLeft && !labelBelow}
        data-below={labelBelow}
        style={{
          transform: `translate3d(${markerX}px, ${markerY}px, 0)`,
        }}
      >
        <div className="rider">{children}</div>
        <svg className="rock" viewBox="0 0 44 30" aria-hidden="true">
          <path
            d="M2 14 9 5 24 2 36 6 42 17 35 26 17 28 6 23Z"
            fill="#aa8069"
            stroke="#ffb667"
            strokeWidth="2"
          />
          <path
            d="M4 15 16 20 28 17 35 8 41 17 34 25 17 27 7 22Z"
            fill="#715667"
          />
          <path d="M5 13 10 6 24 3 33 6 18 7Z" fill="#ffdaa0" />
          <ellipse cx="14" cy="13" rx="4" ry="3" fill="#745665" />
          <circle cx="30" cy="20" r="3" fill="#4a3b51" />
          <circle cx="23" cy="10" r="1.6" fill="#745665" />
        </svg>
        <span>{asteroid.name}</span>
      </div>
    </>
  );
}
