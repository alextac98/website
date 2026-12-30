// JPL's approximate planetary elements and rates per Julian century (Table 1).
// https://ssd.jpl.nasa.gov/planets/approx_pos.html
// Distances in AU, angles in degrees, time in days since J2000.
type Elements = [
  a: number,
  e: number,
  i: number,
  longitude: number,
  perihelion: number,
  node: number,
];
const PLANETS: Record<string, [Elements, Elements]> = {
  Mercury: [
    [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593],
    [
      0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689,
      -0.12534081,
    ],
  ],
  Venus: [
    [
      0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718,
      76.67984255,
    ],
    [
      0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329,
      -0.27769418,
    ],
  ],
  Earth: [
    [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
    [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
  ],
  Mars: [
    [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891],
    [
      0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088,
      -0.29257343,
    ],
  ],
  Jupiter: [
    [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909],
    [
      -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668,
      0.20469106,
    ],
  ],
  Saturn: [
    [
      9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831,
      113.66242448,
    ],
    [
      -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216,
      -0.28867794,
    ],
  ],
  Uranus: [
    [
      19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763,
      74.01692503,
    ],
    [
      -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281,
      0.04240589,
    ],
  ],
  Neptune: [
    [
      30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227,
      131.78422574,
    ],
    [
      0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464,
      -0.00508664,
    ],
  ],
};

export const DAY = 86_400_000;
const J2000 = Date.UTC(2000, 0, 1, 12);
const DEG = Math.PI / 180;

export interface Point {
  x: number;
  y: number;
  z: number;
}

export interface Orbit {
  name: string;
  major: Point;
  minor: Point;
  e: number;
  angle: number;
  position: Point;
}

// Two perpendicular vectors describe the orbital plane. The map projects
// these same vectors to draw the ellipse, keeping each marker on its path.
function orbit(
  name: string,
  a: number,
  e: number,
  inclination: number,
  node: number,
  argument: number,
  anomaly: number,
): Orbit {
  const axis = (length: number, degrees: number): Point => {
    const x = length * Math.cos(degrees * DEG);
    const y = length * Math.sin(degrees * DEG);
    const flat = y * Math.cos(inclination * DEG);
    return {
      x: x * Math.cos(node * DEG) - flat * Math.sin(node * DEG),
      y: x * Math.sin(node * DEG) + flat * Math.cos(node * DEG),
      z: y * Math.sin(inclination * DEG),
    };
  };
  const major = axis(a, argument);
  const minor = axis(a * Math.sqrt(1 - e * e), argument + 90);

  // Solve Kepler's equation for the eccentric anomaly.
  const mean = (anomaly % 360) * DEG;
  let angle = mean;
  for (let i = 0; i < 5; i++) {
    angle -= (angle - e * Math.sin(angle) - mean) / (1 - e * Math.cos(angle));
  }
  const coordinate = (key: keyof Point): number =>
    major[key] * (Math.cos(angle) - e) + minor[key] * Math.sin(angle);
  const position = {
    x: coordinate("x"),
    y: coordinate("y"),
    z: coordinate("z"),
  };
  return { name, major, minor, e, angle, position };
}

export function solarSystem(time: number): {
  planets: Orbit[];
  asteroid: Orbit;
  earthDistance: number;
  sunDistance: number;
} {
  const days = (time - J2000) / DAY;
  const planets = Object.entries(PLANETS).map(([name, [values, rates]]) => {
    const [a, e, i, longitude, perihelion, node] = values.map(
      (value, index) => value + (rates[index] * days) / 36525,
    );
    return orbit(
      name,
      a,
      e,
      i,
      node,
      perihelion - node,
      longitude - perihelion,
    );
  });
  // Pluto, JPL Horizons heliocentric elements at J2000.
  planets.push(
    orbit(
      "Pluto",
      39.571262,
      0.2494485,
      17.235653,
      110.03994,
      115.178666,
      14.143655 + 0.003959444 * days,
    ),
  );

  // JPL SBDB solution 60, epoch JD 2461200.5. Fixed two-body approximation.
  // https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=33662&full-prec=true
  const asteroid = orbit(
    "33662 Tacescu",
    2.45395052,
    0.10630819,
    7.046098,
    144.268516,
    145.249317,
    323.010891 + 0.256392532 * (days - (2461200.5 - 2451545)),
  );
  const { x, y, z } = asteroid.position;
  const earth = planets.find((planet) => planet.name === "Earth")!.position;
  return {
    planets,
    asteroid,
    earthDistance: Math.hypot(x - earth.x, y - earth.y, z - earth.z),
    sunDistance: Math.hypot(x, y, z),
  };
}
