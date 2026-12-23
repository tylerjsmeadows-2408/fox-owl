// The solar system. Sizes and distances on screen are squeezed so everything can be seen at once;
// real figures are kept beside them. Orbits start from today's real positions.
import * as T from 'three';
const D = Math.PI / 180;
export const OBL = 23.4393 * D;
/** right ascension / declination (degrees) to scene axes: x to the spring point, y to ecliptic north */
export function fromRaDec(ra, dec, v = new T.Vector3()) {
  const a = ra * D, d = dec * D, x = Math.cos(d) * Math.cos(a), y = Math.cos(d) * Math.sin(a), z = Math.sin(d);
  const Y = y * Math.cos(OBL) + z * Math.sin(OBL), Z = -y * Math.sin(OBL) + z * Math.cos(OBL);
  return v.set(x, Z, -Y);
}
// km: real radius, r: radius on screen, a: orbit on screen, au: real distance, yr: real year, day: hours per turn (minus = backwards), g: gravity (Earth 1)
// el: eccentricity, inclination, node, perihelion, mean longitude at J2000, degrees per century
export const PLANETS = [
  { id: 'mercury', km: 2440, r: .55, a: 10, au: .387, yr: .241, day: 1407.6, g: .38, el: [.2056, 7.005, 48.33, 77.46, 252.25, 149472.67], pole: [281.01, 61.42], col: '#b9a48c', nmap: 'mercury_n', relief: 1.0, air: null, tap: 'meteor', rub: 'spin', gain: 1.3 },
  { id: 'venus', km: 6052, r: 1.0, a: 14, au: .723, yr: .615, day: -5832.5, g: .91, el: [.0068, 3.395, 76.68, 131.53, 181.98, 58517.82], pole: [272.76, 67.16], col: '#f0cf8e', air: [1.0, .82, .52, .9], tap: 'wipe', rub: 'wipe', surf: 'venus_s', gain: .9 },
  { id: 'earth', km: 6371, r: 1.05, a: 19.5, au: 1, yr: 1, day: 23.93, g: 1, el: [.0167, 0, 0, 102.94, 100.46, 35999.37], pole: [0, 90], col: '#5fa8ff', air: [.32, .58, 1.0, 1.15], tap: 'aurora', rub: 'stir' },
  { id: 'mars', km: 3390, r: .75, a: 25.5, au: 1.524, yr: 1.881, day: 24.62, g: .38, el: [.0934, 1.85, 49.56, 336.04, 355.45, 19140.3], pole: [317.68, 52.89], col: '#e0764a', nmap: 'mars_n', relief: 1.0, air: [.92, .62, .44, .5], tap: 'storm', rub: 'storm' },
  { id: 'jupiter', km: 69911, r: 3.6, a: 42, au: 5.203, yr: 11.86, day: 9.93, g: 2.53, el: [.0484, 1.305, 100.46, 14.75, 34.4, 3034.75], pole: [268.06, 64.5], col: '#e3b78b', flat: .935, air: [.95, .82, .68, .35], tap: 'bolt', rub: 'stir', gas: 1 },
  { id: 'saturn', km: 58232, r: 3.0, a: 57, au: 9.537, yr: 29.45, day: 10.66, g: 1.07, el: [.0542, 2.484, 113.72, 92.43, 49.94, 1222.49], pole: [40.59, 83.54], col: '#ecd6a0', flat: .902, air: [1.0, .88, .62, .35], tap: 'bolt', rub: 'stir', gas: 1, rings: [1.241, 2.274] },
  { id: 'uranus', km: 25362, r: 1.9, a: 70.5, au: 19.19, yr: 84.02, day: -17.24, g: .89, el: [.0472, .77, 74.23, 170.96, 313.23, 428.48], pole: [257.31, -15.18], col: '#a5e6ea', flat: .977, air: [.68, .95, 1.0, .55], tap: 'flop', rub: 'stir', gas: .5, thin: [[1.64, .004, .5], [1.75, .003, .35], [1.79, .003, .35], [1.87, .003, .3], [1.9, .003, .3], [2.0, .012, .9]] },
  { id: 'neptune', km: 24622, r: 1.85, a: 82, au: 30.07, yr: 164.8, day: 16.11, g: 1.14, el: [.0086, 1.769, 131.72, 44.97, 304.88, 218.46], pole: [299.36, 43.46], col: '#4f7dff', flat: .983, air: [.32, .52, 1.0, .7], tap: 'wind', rub: 'stir', gas: 1.6, thin: [[1.7, .02, .05], [2.15, .005, .12], [2.54, .006, .2]] },
  { id: 'pluto', km: 1188, r: .42, a: 94, au: 39.48, yr: 247.9, day: -153.3, g: .063, el: [.14, 17.14, 110.3, 224.07, 238.93, 145.18], pole: [132.99, -6.16], col: '#d9b79c', air: [.35, .5, .9, .25], tap: 'heart', rub: 'spin', small: 1 },
];
export const SUN = { id: 'sun', km: 695700, r: 6, col: '#ffcf6b', g: 28, tap: 'flare', rub: 'spin' };
export const CERES = { id: 'ceres', km: 470, r: .16, a: 32, au: 2.77, yr: 4.6, day: 9.07, g: .029, el: [.0758, 10.59, 80.33, 153.9, 95.99, 7820], pole: [291.42, 66.76], col: '#9a9a98', tap: 'meteor', rub: 'spin', small: 1, gain: 1.5 };
// moons: parent, real radius km, orbit order on screen (in planet radii), real days per lap (minus = backwards), tilt of orbit
const M = (id, of, km, at, days, inc, x = {}) => ({ id, of, km, at, days, inc, moon: 1, r: Math.max(.05, .285 * Math.pow(km / 1737, .62)), tap: 'meteor', rub: 'spin', ...x });
export const MOONS = [
  M('moon', 'earth', 1737, 2.75, 27.3, 5.1, { ecl: 1, nmap: 'moon_n', relief: 1.1, g: .166, col: '#cfcfcf' }),
  M('phobos', 'mars', 11, 1.75, .319, 1, { shape: 'phobos', r: .06, g: .0006 }), M('deimos', 'mars', 6, 2.5, 1.263, 1.8, { shape: 'deimos', r: .045, g: .0003 }),
  M('io', 'jupiter', 1822, 1.52, 1.77, .04, { tap: 'volcano', g: .183, gain: .88, col: '#e8d05a' }), M('europa', 'jupiter', 1561, 1.88, 3.55, .5, { tap: 'crack', g: .134, gain: .82 }), M('ganymede', 'jupiter', 2634, 2.35, 7.15, .2, { g: .146 }), M('callisto', 'jupiter', 2410, 2.95, 16.7, .2, { g: .126, gain: 1.9 }),
  M('mimas', 'saturn', 198, 2.5, .94, 1.6, { g: .0065 }), M('enceladus', 'saturn', 252, 2.75, 1.37, 0, { tap: 'geyser', g: .0113, gain: .70 }), M('tethys', 'saturn', 531, 3.05, 1.89, 1.1, { g: .0148 }), M('dione', 'saturn', 561, 3.4, 2.74, 0, { g: .0236 }), M('rhea', 'saturn', 764, 3.85, 4.52, .3, { g: .0269 }),
  M('titan', 'saturn', 2575, 4.6, 15.9, .3, { air: [.95, .62, .25, 1.1], tap: 'wipe', rub: 'wipe', haze: 1, limb: [.52, .50, 1.0, .75], gain: .8, g: .138, col: '#eaa84a' }), M('hyperion', 'saturn', 135, 5.2, 21.3, .6, { lump: .22, g: .002 }), M('iapetus', 'saturn', 735, 5.9, 79.3, 15.5, { g: .0227, gain: 1.7, turn: .5 }), M('phoebe', 'saturn', 107, 6.8, -545, 5, { lump: .08, g: .004, gain: 1.5 }),
  M('miranda', 'uranus', 236, 2.35, 1.41, 4.3, { g: .008 }), M('ariel', 'uranus', 579, 2.8, 2.52, 0, { g: .027 }), M('umbriel', 'uranus', 585, 3.3, 4.14, .1, { g: .023 }), M('titania', 'uranus', 788, 3.95, 8.71, .1, { g: .037 }), M('oberon', 'uranus', 761, 4.6, 13.5, .1, { g: .035 }),
  M('proteus', 'neptune', 210, 1.9, 1.12, .1, { lump: .1, g: .007 }), M('triton', 'neptune', 1353, 2.7, -5.88, 23, { tap: 'geyser', g: .079, turn: 1, gain: .85, air: [.5, .6, .9, .2] }), M('nereid', 'neptune', 170, 4.6, 360, 7, { ecc: .55, g: .007 }),
  M('charon', 'pluto', 606, 2.9, 6.39, 0, { g: .029, turn: 1 }),
];
export const ALL = [SUN, ...PLANETS, CERES, ...MOONS];
export const byId = Object.fromEntries(ALL.map(b => [b.id, b]));
export const moonsOf = id => MOONS.filter(m => m.of === id);
export const RIBBON = ['sun', ...PLANETS.map(p => p.id)];
// how many moons each world has (known at the end of 2026); the ones without a map of their own are drawn as specks
export const MOONCOUNT = { mercury: 0, venus: 0, earth: 1, mars: 2, jupiter: 115, saturn: 292, uranus: 29, neptune: 16, pluto: 5 };

/** heliocentric position; e: elements, a: size, t: centuries since 2000 plus extra turn */
export function kepler(p, M_, out) {
  const [e, inc, node, peri] = p.el, w = (peri - node) * D, i = inc * D, O = node * D;
  let E = M_; for (let k = 0; k < 6; k++) E -= (E - e * Math.sin(E) - M_) / (1 - e * Math.cos(E));
  const x = Math.cos(E) - e, y = Math.sqrt(1 - e * e) * Math.sin(E);
  const X = x * Math.cos(w) - y * Math.sin(w), Y = x * Math.sin(w) + y * Math.cos(w);
  const ex = X * Math.cos(O) - Y * Math.cos(i) * Math.sin(O), ey = X * Math.sin(O) + Y * Math.cos(i) * Math.cos(O), ez = Y * Math.sin(i);
  return out.set(ex, ez, -ey);
}
export const meanNow = p => { const c = (Date.now() / 86400000 + 2440587.5 - 2451545) / 36525; return ((p.el[4] - p.el[3] + p.el[5] * c) % 360) * D; };
