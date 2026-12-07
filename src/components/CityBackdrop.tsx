import { useId } from 'react';

const DISTRICTS = [
  { name: 'Indiranagar', x: 840, y: 175 },
  { name: 'Bandra', x: 1240, y: 145 },
  { name: 'Koramangala', x: 930, y: 420 },
  { name: 'Hitech City', x: 1260, y: 500 },
  { name: 'MG Road', x: 760, y: 635 },
  { name: 'Connaught Place', x: 1140, y: 690 },
];

const ROAD_LABELS = [
  { name: 'MG ROAD', x: -180, y: -115, vertical: true },
  { name: '100 FT RD', x: 0, y: 70, vertical: true },
  { name: 'OUTER RING RD', x: 180, y: -115, vertical: true },
  { name: 'LINK ROAD', x: -70, y: -180, vertical: false },
  { name: 'PARK ST', x: 115, y: 0, vertical: false },
  { name: 'AIRPORT RD', x: -70, y: 180, vertical: false },
];

const BLOCKS = Array.from({ length: 19 }, (_, row) => row - 9).flatMap((i) =>
  Array.from({ length: 15 }, (_, col) => col - 7).map((j) => {
    const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    const shade = n - Math.floor(n);
    return { i, j, shade };
  })
);

const PARKS = [
  { i: -2, j: -3 },
  { i: 4, j: 2 },
  { i: -5, j: 1 },
  { i: 2, j: -5 },
];

const GRID_LINES = Array.from({ length: 21 }, (_, k) => k - 10);

export function CityBackdrop() {
  const parkPatternId = useId();
  const spacing = 46;
  const gap = 4.2;

  return (
    <div
      aria-hidden="true"
      className="map-mask pointer-events-none absolute inset-0 overflow-hidden"
    >
      <svg
        viewBox="0 0 1440 780"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <pattern
            id={parkPatternId}
            width="7"
            height="7"
            patternUnits="userSpaceOnUse"
          >
            <circle
              cx="3.5"
              cy="3.5"
              r="0.9"
              fill="var(--text-primary)"
              fillOpacity="0.16"
            />
          </pattern>
        </defs>

        <g transform="translate(860 420) rotate(-12)">
          {BLOCKS.filter((b) => b.shade > 0.28).map((b) => (
            <rect
              key={`${b.i}:${b.j}`}
              x={b.i * spacing + gap}
              y={b.j * spacing + gap}
              width={spacing - gap * 2}
              height={spacing - gap * 2}
              rx="2"
              fill="var(--map-block)"
              fillOpacity={0.35 + b.shade * 0.65}
            />
          ))}

          {PARKS.map((park) => (
            <g key={`park-${park.i}:${park.j}`}>
              <rect
                x={park.i * spacing + gap}
                y={park.j * spacing + gap}
                width={spacing * 2 - gap * 2}
                height={spacing - gap * 2}
                rx="3"
                fill="var(--map-park)"
              />
              <rect
                x={park.i * spacing + gap}
                y={park.j * spacing + gap}
                width={spacing * 2 - gap * 2}
                height={spacing - gap * 2}
                rx="3"
                fill={`url(#${parkPatternId})`}
              />
            </g>
          ))}
        </g>

        <path
          d="M 520 820 C 720 580, 860 515, 1065 390 S 1340 95, 1500 15"
          stroke="var(--map-water)"
          strokeWidth={spacing * 0.8}
          strokeLinecap="round"
        />

        <g transform="translate(860 420) rotate(-12)">
          {GRID_LINES.map((k) => {
            const isAvenue = k % 4 === 0;
            return (
              <g key={k}>
                <line
                  x1={k * spacing}
                  x2={k * spacing}
                  y1={-600}
                  y2={600}
                  stroke={isAvenue ? 'var(--map-road)' : 'var(--text-primary)'}
                  strokeWidth={isAvenue ? spacing * 0.2 : 1}
                  strokeOpacity={isAvenue ? 1 : 0.07}
                />
                <line
                  x1={-800}
                  x2={800}
                  y1={k * spacing}
                  y2={k * spacing}
                  stroke={isAvenue ? 'var(--map-road)' : 'var(--text-primary)'}
                  strokeWidth={isAvenue ? spacing * 0.2 : 1}
                  strokeOpacity={isAvenue ? 1 : 0.07}
                />
              </g>
            );
          })}

          {ROAD_LABELS.map((road) => (
            <text
              key={road.name}
              x={road.x}
              y={road.y}
              transform={
                road.vertical ? `rotate(-90 ${road.x} ${road.y})` : undefined
              }
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="8"
              fontWeight="600"
              letterSpacing="0.18em"
              fill="var(--text-primary)"
              fillOpacity="0.28"
            >
              {road.name}
            </text>
          ))}
        </g>

        {/* Subtle district watermarks inside the masked SVG layer */}
        {DISTRICTS.map((district) => (
          <text
            key={district.name}
            x={district.x}
            y={district.y}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="Sora, system-ui, sans-serif"
            fontSize="38"
            fontWeight="600"
            letterSpacing="-0.04em"
            fill="var(--text-primary)"
            fillOpacity="0.07"
          >
            {district.name}
          </text>
        ))}
      </svg>
    </div>
  );
}
