/*
 * CIELO DE AURORA (WebGL) — ARCHIVO GENERADO, NO SE EDITA A MANO.
 *
 * Sale del aplicativo VENDINGCOM (repositorio vendingcom-app, commit 9ca8d030): es el mismo
 * motor que pinta el cielo del login real, empaquetado tal cual con esbuild desde
 *   src/app/features/auth/pages/login/login-sky.ts
 * (que trae consigo sky-astro.ts, sky-intro.ts y sky-place.ts). No arrastra Angular ni ninguna
 * librería: solo WebGL 1 y matemática. Sin red, sin eval ni workers: cumple la CSP del sitio.
 * Lo usa assets/js/features/acceso.js (página Acceso).
 *
 * Para regenerarlo, desde la carpeta de vendingcom-app:
 *   node_modules/.bin/esbuild src/app/features/auth/pages/login/login-sky.ts \
 *     --bundle --format=esm --target=es2020 \
 *     --banner:js="<este mismo comentario>" \
 *     --outfile=<este sitio>/assets/js/features/aurora-sky.js
 * y se actualiza aquí arriba el commit de origen.
 */

// src/app/features/auth/pages/login/sky-astro.ts
var LIMA_LAT = -12.046;
var LIMA_LON = -77.043;
var LIMA_UTC_OFFSET_H = -5;
var D2R = Math.PI / 180;
var R2D = 180 / Math.PI;
var J2000 = 2451545;
var AU_KM = 1495978707e-1;
var EARTH_RADIUS_KM = 6378.14;
var sind = (d) => Math.sin(d * D2R);
var cosd = (d) => Math.cos(d * D2R);
var norm360 = (d) => (d % 360 + 360) % 360;
var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
var normalize = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
function julianDay(ms) {
  return ms / 864e5 + 24405875e-1;
}
function gmstDeg(jd) {
  const d = jd - J2000;
  const T = d / 36525;
  return norm360(280.46061837 + 360.98564736629 * d + 387933e-9 * T * T - T * T * T / 3871e4);
}
function obliquityDeg(jd) {
  return 23.439 - 4e-7 * (jd - J2000);
}
function sunEcliptic(jd) {
  const n = jd - J2000;
  const L = 280.46 + 0.9856474 * n;
  const g = 357.528 + 0.9856003 * n;
  return {
    lon: norm360(L + 1.915 * sind(g) + 0.02 * sind(2 * g)),
    lat: 0,
    distAu: 1.00014 - 0.01671 * cosd(g) - 14e-5 * cosd(2 * g)
  };
}
function moonEcliptic(jd) {
  const T = (jd - J2000) / 36525;
  const lon = 218.32 + 481267.881 * T + 6.29 * sind(135 + 477198.87 * T) - 1.27 * sind(259.3 - 413335.36 * T) + 0.66 * sind(235.7 + 890534.22 * T) + 0.21 * sind(269.9 + 954397.74 * T) - 0.19 * sind(357.5 + 35999.05 * T) - 0.11 * sind(186.5 + 966404.03 * T);
  const lat = 5.13 * sind(93.3 + 483202.02 * T) + 0.28 * sind(228.2 + 960400.89 * T) - 0.28 * sind(318.3 + 6003.15 * T) - 0.17 * sind(217.6 - 407332.21 * T);
  const parallax = 0.9508 + 0.0518 * cosd(135 + 477198.87 * T) + 95e-4 * cosd(259.3 - 413335.36 * T) + 78e-4 * cosd(235.7 + 890534.22 * T) + 28e-4 * cosd(269.9 + 954397.74 * T);
  return { lon: norm360(lon), lat, parallax };
}
function toEquatorial(e, eps) {
  const ra = Math.atan2(sind(e.lon) * cosd(eps) - Math.tan(e.lat * D2R) * sind(eps), cosd(e.lon)) * R2D;
  const dec = Math.asin(sind(e.lat) * cosd(eps) + cosd(e.lat) * sind(eps) * sind(e.lon)) * R2D;
  return { ra: norm360(ra), dec };
}
function precess(star, jd) {
  const years = (jd - J2000) / 365.25;
  const m = 0.0128123;
  const n = 55675e-7;
  return {
    ra: norm360(star.ra + (m + n * sind(star.ra) * Math.tan(star.dec * D2R)) * years),
    dec: star.dec + n * cosd(star.ra) * years
  };
}
function equatorialVector(eq) {
  return [cosd(eq.dec) * cosd(eq.ra), cosd(eq.dec) * sind(eq.ra), sind(eq.dec)];
}
function toHorizontal(eq, lst, lat) {
  const H = lst - eq.ra;
  const e = -cosd(eq.dec) * sind(H);
  const n = cosd(lat) * sind(eq.dec) - sind(lat) * cosd(eq.dec) * cosd(H);
  const u = sind(lat) * sind(eq.dec) + cosd(lat) * cosd(eq.dec) * cosd(H);
  return { alt: Math.asin(Math.max(-1, Math.min(1, u))) * R2D, az: norm360(Math.atan2(e, n) * R2D), v: [e, n, u] };
}
var ZENITH = [0, 0, 1];
var NORTH_POLE = [0, 0, 1];
function tangentView(v, c, upRef, gnomonic = true) {
  const k = dot(upRef, c);
  const up = normalize([upRef[0] - k * c[0], upRef[1] - k * c[1], upRef[2] - k * c[2]]);
  const right = cross(c, up);
  const w = gnomonic ? dot(v, c) * D2R : 1;
  return [dot(v, right) / w, dot(v, up) / w];
}
var COMPOSITION_SPAN_X = 0.46;
var COMPOSITION_TOP = 0.92;
function skyToComposition(alt, az) {
  const east = cosd(alt) * sind(az);
  return { x: 0.5 - COMPOSITION_SPAN_X * east, y: Math.max(0, Math.min(90, alt)) / 90 * COMPOSITION_TOP };
}
function sunAndMoon(date, lat, lon) {
  const jd = julianDay(date.getTime());
  const eps = obliquityDeg(jd);
  const sun = sunEcliptic(jd);
  const moon = moonEcliptic(jd);
  const lst = gmstDeg(jd) + lon;
  return {
    jd,
    lst,
    sun,
    moon,
    sunH: toHorizontal(toEquatorial(sun, eps), lst, lat),
    moonEq: toEquatorial(moon, eps),
    sunEq: toEquatorial(sun, eps),
    moonH: toHorizontal(toEquatorial(moon, eps), lst, lat)
  };
}
function moonState(date, lat = LIMA_LAT, lon = LIMA_LON) {
  const { sun, moon, sunH, moonH } = sunAndMoon(date, lat, lon);
  const psi = Math.acos(cosd(moon.lat) * cosd(moon.lon - sun.lon));
  const R = sun.distAu * AU_KM;
  const delta = EARTH_RADIUS_KM / sind(moon.parallax);
  const i = Math.atan2(R * Math.sin(psi), delta - R * Math.cos(psi)) * R2D;
  const [rx, ry] = tangentView(sunH.v, moonH.v, ZENITH, false);
  return {
    phase: norm360(moon.lon - sun.lon) / 360,
    illumination: (1 + cosd(i)) / 2,
    phaseAngle: i,
    alt: moonH.alt - moon.parallax * cosd(moonH.alt),
    az: moonH.az,
    visible: moonH.alt > 0.7275 * moon.parallax - 0.5667,
    limbAngle: Math.atan2(ry, rx)
  };
}
var BLUE_WHITE = [0.74, 0.84, 1];
var CROSS_STARS = [
  { name: "Acrux", ra: 186.6496, dec: -63.0991, mag: 0.76, rgb: BLUE_WHITE },
  { name: "Mimosa", ra: 191.9304, dec: -59.6888, mag: 1.25, rgb: BLUE_WHITE },
  { name: "Gacrux", ra: 187.7915, dec: -57.1132, mag: 1.64, rgb: [1, 0.66, 0.4] },
  { name: "Imai", ra: 183.7863, dec: -58.7489, mag: 2.79, rgb: [0.78, 0.87, 1] },
  { name: "Rigil Kentaurus", ra: 219.9021, dec: -60.834, mag: -0.27, rgb: [1, 0.94, 0.84] },
  { name: "Hadar", ra: 210.9559, dec: -60.373, mag: 0.61, rgb: [0.76, 0.85, 1] }
];
var CROSS_COUNT = 4;
function crossCenter(vectors) {
  const s = vectors.slice(0, CROSS_COUNT).reduce((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]);
  return normalize(s);
}
function crossOffsets() {
  const vs = CROSS_STARS.map(equatorialVector);
  const c = crossCenter(vs);
  return vs.map((v) => tangentView(v, c, NORTH_POLE));
}
function crossState(date, lat = LIMA_LAT, lon = LIMA_LON) {
  const jd = julianDay(date.getTime());
  const lst = gmstDeg(jd) + lon;
  const hs = CROSS_STARS.map((s) => toHorizontal(precess(s, jd), lst, lat));
  const c = crossCenter(hs.map((h) => h.v));
  const view = hs.map((h) => tangentView(h.v, c, ZENITH));
  const off = crossOffsets();
  const [foot, head] = [0, 2];
  const axis = [view[head][0] - view[foot][0], view[head][1] - view[foot][1]];
  const axis0 = [off[head][0] - off[foot][0], off[head][1] - off[foot][1]];
  const alts = hs.map((h) => h.alt);
  return {
    visible: alts.slice(0, CROSS_COUNT).every((a) => a > 0),
    pointersVisible: alts.slice(CROSS_COUNT).every((a) => a > 0),
    angleDeg: Math.atan2(axis[0], axis[1]) * R2D,
    rotation: Math.atan2(axis[1], axis[0]) - Math.atan2(axis0[1], axis0[0]),
    alt: Math.asin(c[2]) * R2D,
    view,
    alts
  };
}
var METEOR_SHOWERS = [
  { id: "eta-aquariids", start: [4, 19], peak: [5, 6], end: [5, 28], ra: 338, dec: -1, peakRate: 0.8, decay: 0.06 },
  { id: "delta-aquariids", start: [7, 12], peak: [7, 30], end: [8, 23], ra: 340, dec: -16, peakRate: 0.6, decay: 0.06 },
  { id: "orionids", start: [10, 2], peak: [10, 21], end: [11, 7], ra: 95, dec: 16, peakRate: 0.6, decay: 0.09 },
  { id: "leonids", start: [11, 6], peak: [11, 17], end: [11, 30], ra: 152, dec: 22, peakRate: 0.5, decay: 0.15 },
  { id: "geminids", start: [12, 4], peak: [12, 14], end: [12, 20], ra: 112, dec: 33, peakRate: 0.9, decay: 0.2 }
];
var DAY_MS = 864e5;
function limaClock(date) {
  return new Date(date.getTime() + LIMA_UTC_OFFSET_H * 36e5);
}
function showerAt(date, moonLight = 0, lat = LIMA_LAT, lon = LIMA_LON) {
  const local = limaClock(date);
  const y = local.getUTCFullYear();
  const t = local.getTime();
  let best = null;
  let bestScore = 0;
  for (const s of METEOR_SHOWERS) {
    const from = Date.UTC(y, s.start[0] - 1, s.start[1]);
    const to = Date.UTC(y, s.end[0] - 1, s.end[1]) + DAY_MS;
    if (t < from || t >= to) {
      continue;
    }
    const days = Math.abs(t - Date.UTC(y, s.peak[0] - 1, s.peak[1], 12)) / DAY_MS;
    const activity = Math.max(0.15, Math.pow(10, -s.decay * days));
    if (s.peakRate * activity <= bestScore) {
      continue;
    }
    bestScore = s.peakRate * activity;
    const jd = julianDay(date.getTime());
    const h = toHorizontal(precess(s, jd), gmstDeg(jd) + lon, lat);
    best = {
      id: s.id,
      activity,
      radiantAlt: h.alt,
      radiantAz: h.az,
      rate: s.peakRate * activity * Math.max(0, sind(h.alt)) * (1 - 0.5 * Math.max(0, Math.min(1, moonLight)))
    };
  }
  return best;
}
function fiestasPatrias(date) {
  const local = limaClock(date);
  const y = local.getUTCFullYear();
  const t = local.getTime();
  return t >= Date.UTC(y, 6, 27, 18) && t < Date.UTC(y, 6, 30);
}
function skyAstro(date) {
  const moon = moonState(date);
  const moonLight = moon.visible ? moon.illumination : 0;
  return { moon, cross: crossState(date), shower: showerAt(date, moonLight), fiestas: fiestasPatrias(date) };
}
function limaSkyInfo(date) {
  const a = skyAstro(date);
  return {
    moonPhase: a.moon.phase,
    moonIllumination: a.moon.illumination,
    moonVisible: a.moon.visible,
    crossVisible: a.cross.visible,
    crossAngleDeg: a.cross.angleDeg,
    shower: a.shower?.id ?? null,
    fiestasPatrias: a.fiestas
  };
}

// src/app/features/auth/pages/login/sky-intro.ts
var SKY_INTRO_MS = 2200;
var SKY_INTRO_REACH_MS = 1300;
var INTRO_CATCH_UP = 3;
var INTRO_DONE = [1, 1, 1, 1];
var clamp01 = (x) => Math.min(1, Math.max(0, x));
var smooth = (x) => x * x * (3 - 2 * x);
var span = (t, a, b) => clamp01((t - a) / (b - a));
function skyIntroAt(t) {
  return [
    // La mecha arde a ritmo constante.
    span(t, 0.05, 0.85),
    smooth(span(t, 0.25, 1.25)),
    span(t, 0.45, 1.75),
    smooth(span(t, 0.55, SKY_INTRO_MS / 1e3))
  ];
}
function skyIntroWith(t, advance, floor) {
  const [a, b, c, d] = skyIntroAt(t + INTRO_CATCH_UP * advance);
  const f = clamp01(floor);
  return [Math.max(a, f), Math.max(b, f), Math.max(c, f), Math.max(d, f)];
}
function introReachedCard(t, advance) {
  return t + INTRO_CATCH_UP * advance >= SKY_INTRO_REACH_MS / 1e3;
}

// src/app/features/auth/pages/login/sky-place.ts
function inflate(r, m) {
  return { x0: r.x0 - m, y0: r.y0 - m, x1: r.x1 + m, y1: r.y1 + m };
}
function fits(req, cx, cy) {
  const { sky, avoid } = req;
  for (const p of req.points) {
    const x = cx + p.x;
    const y = cy + p.y;
    if (x - p.r < sky.x0 || x + p.r > sky.x1 || y - p.r < sky.y0 || y + p.r > sky.y1) {
      return false;
    }
    for (const a of avoid) {
      const dx = Math.max(a.x0 - x, 0, x - a.x1);
      const dy = Math.max(a.y0 - y, 0, y - a.y1);
      if (dx * dx + dy * dy < p.r * p.r) {
        return false;
      }
    }
  }
  return true;
}
function placeInSky(req) {
  const { want, sky } = req;
  if (fits(req, want.x, want.y)) {
    return { x: want.x, y: want.y };
  }
  const step = Math.max(2, req.step ?? 8);
  let best = null;
  let bestD = Infinity;
  const i0 = Math.floor((sky.x0 - want.x) / step);
  const i1 = Math.ceil((sky.x1 - want.x) / step);
  const j0 = Math.floor((sky.y0 - want.y) / step);
  const j1 = Math.ceil((sky.y1 - want.y) / step);
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const d = i * i + j * j;
      if (d >= bestD) {
        continue;
      }
      const x = want.x + i * step;
      const y = want.y + j * step;
      if (fits(req, x, y)) {
        best = { x, y };
        bestD = d;
      }
    }
  }
  return best;
}
var MOON_RADIUS_CSS = 14;
var CROSS_SCALE_DESKTOP = 6.5;
var CROSS_SCALE_MOBILE = 4.5;
var CROSS_SHRINK = [1, 0.8, 0.65];
var TEXT_MARGIN = 28;
var CARD_MARGIN = 22;
var MOON_MARGIN = 30;
var STAR_CLEARANCE = 9;
function placeSkyObjects(input) {
  const W = input.width;
  const H = input.height;
  const horizonY = H * (1 - input.horizon);
  const sky = { x0: 10, y0: 10, x1: W - 10, y1: horizonY - Math.max(28, H * 0.06) };
  const avoid = [];
  if (input.text) {
    avoid.push(inflate(input.text, TEXT_MARGIN));
  }
  if (input.card) {
    avoid.push(inflate(input.card, CARD_MARGIN));
  }
  if (input.panel) {
    avoid.push(inflate(input.panel, CARD_MARGIN));
  }
  let moon = null;
  if (input.moon) {
    const c = skyToComposition(input.moon.alt, input.moon.az);
    const want = { x: c.x * W, y: H * (1 - (input.horizon + (1 - input.horizon) * c.y)) };
    moon = placeInSky({ sky, avoid, points: [{ x: 0, y: 0, r: MOON_RADIUS_CSS + 10 }], want });
  }
  if (moon) {
    avoid.push(inflate({ x0: moon.x, y0: moon.y, x1: moon.x, y1: moon.y }, MOON_RADIUS_CSS + MOON_MARGIN));
  }
  return { moon, cross: placeCross(input, sky, avoid) };
}
function placeCross(input, sky, avoid) {
  const { offsets, showCross, showPointers } = input.cross;
  const tries = showCross && showPointers ? [[true, true], [true, false]] : [[showCross, showPointers]];
  const base = input.mobile ? CROSS_SCALE_MOBILE : CROSS_SCALE_DESKTOP;
  const { text, card } = input;
  const split = !!text && !!card && card.x0 > text.x1;
  const want = split && card ? { x: (card.x0 + input.width) / 2, y: input.height * 0.1 } : { x: input.width / 2, y: input.height * 0.12 };
  for (const [withCross, withPointers] of tries) {
    if (!withCross && !withPointers) {
      continue;
    }
    const used = offsets.filter((_, i) => i < CROSS_COUNT ? withCross : withPointers);
    for (const k of CROSS_SHRINK) {
      const scale = base * k;
      const points = used.map(([x, y]) => ({ x: x * scale, y: -y * scale, r: STAR_CLEARANCE }));
      const mx = points.reduce((s, p) => s + p.x, 0) / points.length;
      const my = points.reduce((s, p) => s + p.y, 0) / points.length;
      const at = placeInSky({ sky, avoid, points, want: { x: want.x - mx, y: want.y - my } });
      if (at) {
        return { x: at.x, y: at.y, scale, cross: withCross, pointers: withPointers };
      }
    }
  }
  return null;
}

// src/app/features/auth/pages/login/login-sky.ts
var VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;
var EXPO_FRAMES = 8;
var EXPO_T0 = 2.6;
var EXPO_WINDOW = 3.2;
var EXPO_TURN = 0.7 * Math.PI / 180;
var EXPO_OMEGA = EXPO_TURN / EXPO_WINDOW;
var glf = (x) => x.toFixed(5);
var SHOWER_SLOT = 2.6;
var MOON_REACH = 8;
var STAR_REACH_CSS = 30;
var CROSS_GLSL = crossOffsets().map(([x, y], i) => {
  const s = CROSS_STARS[i];
  const k = 0.55 + 0.45 * Math.sqrt(Math.pow(10, -0.4 * (s.mag - 1)));
  return `${i ? "  else " : "  "}if (i == ${i}) { o = vec2(${glf(x)}, ${glf(y)}); rgb = vec3(${s.rgb.map(glf).join(", ")}); k = ${glf(k)}; }`;
}).join("\n");
var EXPO_OFF = "#define uExpo      0.0";
var EXPO_ON = "#define uExpo      1.0";
var BIRTH_ON = "#define BIRTH";
var BIRTH_OFF = "// (ya nacido)";
var GLSL_COMMON = `
precision highp float;

// 14 uniforms como mucho, todos vec4: caben en los 16 vectores que WebGL 1 garantiza en m\xF3viles
// viejos.
uniform vec4  uFrame;   // tama\xF1o del b\xFAfer en px (xy), px del b\xFAfer por px CSS (z), altura del horizonte (w, 0 abajo \u2026 1 arriba)
uniform vec4  uClock;   // reloj general (x, s), reloj de la aurora (y), celebraci\xF3n (z) y carga (w)
uniform vec4  uArc;     // cintas: entrada por arriba (0..1 del ancho), punto de fuga, curvatura, altura de rayos
uniform vec4  uShape;   // intensidad de la aurora, subtormenta (0..1; la celebraci\xF3n, hasta 1.4), altura m\xEDnima del meteoro, nubes (+/-)
uniform vec4  uText;    // logo y t\xEDtulo en px del b\xFAfer (x0, y0, x1, y1; origen abajo a la izquierda)
uniform vec4  uCard;    // tarjeta, igual
uniform vec4  uC0;      // paleta de la aurora (rgb): borde inferior\u2026 \xB7 w: cu\xE1nto cielo cabe en el reflejo del mar
uniform vec4  uC1;      //   \xB7 w: Fiestas Patrias (cortina blanca y cortina roja)
uniform vec4  uC2;      //   \xB7 w: libre
uniform vec4  uC3;      // \u2026y lo m\xE1s alto \xB7 w: libre
// Nacimiento (0..1): mecha del horizonte, luz del mar, estrellas, aurora. Solo existe en la
// variante que nace; en la de siempre es la constante 1 y todo su c\xF3digo desaparece al compilar.
${BIRTH_ON}
#ifdef BIRTH
uniform vec4  uIntro;
#else
#define uIntro vec4(1.0)
#endif
uniform vec4  uMoon;    // luna: centro en px del b\xFAfer (xy), coseno del \xE1ngulo de fase (z: 1 llena, \u22121 nueva), limbo iluminado (w, rad)
uniform vec4  uCross;   // Cruz del Sur: centro en px del b\xFAfer (xy), giro real (z, rad), px CSS por grado (w)
uniform vec4  uGate;    // sobre el horizonte (0..1): luna, cruz, \u03B1 y \u03B2 Centauri \xB7 w: avance de la fugaz de la lluvia (\u22121: ninguna; solo en el segundo paso)

#define uRes       uFrame.xy
#define uScale     uFrame.z
#define uHz        uFrame.w
#define uTime      uClock.x
#define uTimeA     uClock.y
#define uBoost     uClock.z
#define uCharge    uClock.w
#define C0         uC0.rgb
#define C1         uC1.rgb
#define C2         uC2.rgb
#define C3         uC3.rgb
#define uReflK     uC0.w
#define uFiesta    uC1.w
${EXPO_OFF}

const vec3 NAVY0 = vec3(0.012, 0.035, 0.078);  // #030914
const vec3 NAVY1 = vec3(0.024, 0.086, 0.176);  // #06162d
const vec3 NAVY2 = vec3(0.031, 0.141, 0.290);  // #08244a
const vec3 FIESTA_RED = vec3(1.25, 0.11, 0.17); // el rojo de la bandera, algo m\xE1s vivo para que luzca
const float FOC = 1.15;
const float Y0 = 0.10;
const float MOON_R = ${glf(MOON_RADIUS_CSS)};       // px CSS
const float MOON_REACH = ${glf(MOON_REACH)};    // hasta d\xF3nde llega su halo (radios)
const float POLE_H = ${glf(Math.abs(LIMA_LAT) / 90 * 0.92)};   // altura del polo sur celeste en la composici\xF3n
const float STAR_REACH = ${glf(STAR_REACH_CSS)};   // hasta d\xF3nde se dibuja cada estrella de la cruz (px CSS)
const float EXPO_N = ${glf(EXPO_FRAMES)};
const float EXPO_OMEGA = ${glf(EXPO_OMEGA)};    // giro del cielo en la exposici\xF3n (rad/s)
const float EXPO_STEP = ${glf(EXPO_OMEGA * EXPO_WINDOW / (EXPO_FRAMES - 1))};  // lo que gira entre dos fotos (rad)
const float EXPO_TMID = ${glf(EXPO_T0 + EXPO_WINDOW / 2)};
const float EXPO_SPAN = ${glf(EXPO_OMEGA * EXPO_WINDOW * EXPO_FRAMES / (EXPO_FRAMES - 1))};  // todo lo que gira en la foto (rad)

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }

float vnoise1(float x) {
  float i = floor(x); float f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(hash11(i), hash11(i + 1.0), f);
}

float vnoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i), b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0)), d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

const mat2 ROT2 = mat2(0.80, -0.60, 0.60, 0.80);

// fbm con nivel de detalle: fp = tama\xF1o del p\xEDxel en unidades de ruido. Las octavas que ya no
// caben en un p\xEDxel se cambian por su media: sin parpadeo ni "hervor" cerca del horizonte.
float fbmL(vec2 p, float fp, float oct) {
  float s = 0.0, a = 0.5, f = 1.0, n = 0.0;
  for (int i = 0; i < 5; i++) {
    if (float(i) >= oct) break;
    float w = clamp(1.6 - fp * f * 2.2, 0.0, 1.0);
    s += a * mix(0.5, vnoise(p), w);
    n += a;
    p = ROT2 * p * 2.03 + vec2(1.7, 9.2); f *= 2.03; a *= 0.52;
  }
  return s / n;
}

// 1 dentro del rect\xE1ngulo (bordes suaves de fe px), 0 fuera; 0 si no hay rect\xE1ngulo.
float rmask(vec2 fc, vec4 r, float fe) {
  if (r.z <= r.x) return 0.0;
  vec2 c = 0.5 * (r.xy + r.zw);
  vec2 hs = 0.5 * (r.zw - r.xy);
  vec2 q = abs(fc - c) - hs;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  return 1.0 - smoothstep(-fe * 0.35, fe, d);
}

// Polo sur celeste en la composici\xF3n: justo al sur, ${Math.abs(LIMA_LAT).toFixed(1)}\xB0 sobre el horizonte de Lima.
vec2 skyPole(float asp) { return vec2(0.5 * asp, uHz + (1.0 - uHz) * POLE_H); }

// Gira q alrededor de c un \xE1ngulo a (antihorario).
vec2 turn(vec2 q, vec2 c, float a) {
  float cs = cos(a), sn = sin(a);
  vec2 d = q - c;
  return c + vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y);
}

// Larga exposici\xF3n: distancia de q al trazo que deja la estrella s mientras el cielo gira un
// \xE1ngulo ang en sentido horario alrededor del polo (un arco tan corto que es casi recto).
// len devuelve el largo del trazo, en las mismas unidades.
float trail(vec2 q, vec2 s, vec2 pole, float ang, out float len) {
  vec2 seg = vec2(s.y - pole.y, pole.x - s.x) * ang;
  len = length(seg);
  vec2 a = q - s;
  float h = clamp(dot(a, seg) / max(dot(seg, seg), 1e-9), 0.0, 1.0);
  return length(a - seg * h);
}

// Un trazo de estrella fugaz: nace en start, vuela hacia dir y recorre len; prog va de 0 a 1.
vec3 streak(vec2 p, vec2 start, vec2 dir, float prog, float len, float px) {
  vec2 head = start + dir * prog * len;
  vec2 ap = p - head;
  float along = dot(ap, -dir);
  float perp = length(ap + dir * along);
  // La cola nunca mide 0 (al nacer, along / 0 daba inf y luego NaN: un punto negro) y el
  // smoothstep va con los bordes en orden (al rev\xE9s, GLSL no define el resultado).
  float tail = max(0.6 * len * smoothstep(0.0, 0.35, prog), px);
  float inTail = smoothstep(-px * 2.0, 0.0, along) * (1.0 - smoothstep(0.0, tail, along));
  float w = exp(-perp * perp / (px * px * 1.6));
  float fade = sin(prog * 3.14159);
  float core = exp(-dot(ap, ap) / (px * px * 6.0));
  return mix(vec3(0.9, 0.97, 1.0), C2, 0.25) * (w * inTail * (0.4 + 0.6 * exp(-max(along, 0.0) / tail * 2.0)) + core) * fade * 1.8;
}

`;
var GLSL_CLOUDS = `
// Techo de nubes en perspectiva (cielo curvo): bancos grandes con claros que salen del
// horizonte y se vienen encima despacio. Devuelve la cobertura; thin son los bordes finos
// (dejan pasar la luz) y lit cu\xE1nto mira cada parte hacia la luz.
float cloudDeck(vec2 p, float t, float asp, float lod, out float thin, out float lit) {
  vec2 q = vec2(p.x - 0.5 * asp, p.y - uHz);
  float y = max(q.y, 0.0);
  float yy = y + Y0;
  vec2 c0 = vec2(q.x, FOC) / yy;
  float fp = 1.3 * FOC / (yy * yy * uRes.y);
  vec2 wind = vec2(0.05, 0.17) * t;
  vec2 w1 = vec2(vnoise(c0 * 0.30 + vec2(0.0, t * 0.03)), vnoise(c0 * 0.30 + vec2(4.3, -t * 0.025))) - 0.5;
  vec2 c = c0 * 1.3 + w1 * 1.4 + wind;
  float mass = vnoise(c0 * 0.21 + w1 * 0.6 + wind * 0.12 + vec2(2.7, 5.1)) - 0.5;
  float base = smoothstep(0.015, 0.14, y);
  float d = fbmL(c, fp, lod > 0.5 ? 3.0 : 5.0) + mass * 0.55 + uShape.w - (1.0 - base) * 0.30;
  float cover = smoothstep(0.47, 0.60, d) * smoothstep(0.0, 0.015, y);
  thin = smoothstep(0.38, 0.50, d) * (1.0 - smoothstep(0.50, 0.64, d));
  float thick = smoothstep(0.52, 0.92, d);
  float occ = d;
  if (lod < 0.5) occ = fbmL(c + vec2(0.05, 0.30), fp * 1.5, 3.0) + mass * 0.55 + uShape.w - (1.0 - base) * 0.30;
  lit = (1.0 - smoothstep(0.40, 0.85, occ) * 0.85) * (1.0 - 0.55 * thick);
  return cover;
}

// Jirones bajos: m\xE1s cerca y m\xE1s r\xE1pidos que el techo (paralaje).
float scud(vec2 p, float t, float asp) {
  vec2 q = vec2(p.x - 0.5 * asp, p.y - uHz);
  float y = max(q.y, 0.0);
  float yy = y + Y0;
  vec2 c = vec2(q.x, FOC) * 0.48 / yy + vec2(0.10, 0.42) * t + vec2(13.1, 7.7);
  float fp = 0.48 * FOC / (yy * yy * uRes.y);
  float m = fbmL(c, fp, 4.0);
  return smoothstep(0.60, 0.76, m) * smoothstep(0.12, 0.32, y);
}

`;
var GLSL_ASTRO = `
// En este paso uArc no hace falta: lleva la fugaz de la lluvia que vuela ahora (la calcula TS,
// showerMeteorAt): inicio (xy, en alturas de pantalla), direcci\xF3n (z, rad) y largo (w). Su
// avance va en uGate.w (\u22121: ninguna).
#define uMeteor uArc

// La luna con su fase real, como se ve mir\xE1ndola con el cenit arriba: cerca del ecuador la
// creciente y la menguante quedan \xABen barquito\xBB. mask es lo que tapa del cielo de detr\xE1s y halo
// su resplandor alrededor.
vec3 moon(vec2 fc, out float mask, out vec3 halo) {
  mask = 0.0;
  halo = vec3(0.0);
  float R = MOON_R * uScale;
  vec2 d = fc - uMoon.xy;
  float r = length(d);
  vec3 res = vec3(0.0);
  // M\xE1s all\xE1 de MOON_REACH radios el halo ya no se ve (y el scissor no llega).
  if (r < MOON_REACH * R) {
  float gate = uGate.x * smoothstep(0.2, 0.8, uIntro.z);
  float k = 0.5 + 0.5 * uMoon.z;
  vec3 tint = vec3(1.0, 0.96, 0.88);
  halo = tint * gate * k * (0.26 * exp(-max(r - R, 0.0) / (0.9 * R)) + 0.07 * k * exp(-r / (3.0 * R))) * (1.0 - smoothstep(0.7 * MOON_REACH * R, MOON_REACH * R, r));
  if (r <= R + 2.0 * uScale) {
  vec2 q = d / R;
  vec2 L = vec2(cos(uMoon.w), sin(uMoon.w));
  // Terminador: elipse de semieje cos(i); se ilumina lo que queda del lado del Sol. Se mide
  // dentro del disco: en el borde suavizado no aparece una sombra falsa.
  float e = 2.0 * uScale / R;
  vec2 qn = q * min(1.0, (1.0 - 1.5 * e) / max(length(q), 1e-4));
  float x = dot(qn, L);
  float y = dot(qn, vec2(-L.y, L.x));
  float lit = smoothstep(-e, e, x + uMoon.z * sqrt(max(1.0 - y * y, 0.0)));
  float disk = 1.0 - smoothstep(R - 0.8 * uScale, R + 0.8 * uScale, r);
  float limb = 0.78 + 0.22 * sqrt(max(1.0 - dot(q, q), 0.0));
  // Textura suave para que no sea un disco plano (no es un mapa de los mares).
  float mare = 0.86 + 0.14 * smoothstep(0.3, 0.7, vnoise(q * 2.2 + 3.7));
  vec3 earth = vec3(0.045, 0.06, 0.09) * (1.0 - k);
  // La parte a oscuras tapa las estrellas pero no la aurora, que est\xE1 delante (a 100 km).
  mask = disk * gate * mix(0.4, 1.0, lit);
  res = (tint * 1.2 * limb * mare * lit + earth * (1.0 - lit)) * disk * gate;
  halo *= 1.0 - disk;
  }
  }
  return res;
}

// Una estrella de la Cruz del Sur o de los Punteros en s (px del b\xFAfer), con su color y brillo
// k; las m\xE1s brillantes con sus puntas. En la larga exposici\xF3n, toda su estela alrededor del
// polo de una vez (este paso se dibuja una sola vez sobre la foto ya promediada).
vec3 xstar(vec2 fc, vec2 s, vec3 rgb, float k, vec2 pole) {
  float rad = max((1.1 + 0.6 * k) * uScale, 1.3);
  float gain = 1.0;
  float d;
  if (uExpo > 0.5) {
    float len;
    d = trail(fc, turn(s, pole, 0.5 * EXPO_SPAN), pole, EXPO_SPAN, len);
    // La luz se reparte por la estela: m\xE1s larga, m\xE1s tenue.
    gain = 1.6 / (1.0 + len / (1.8 * rad));
  } else {
    d = length(fc - s);
  }
  float core = exp(-d * d / (rad * rad));
  float glow = 0.22 * k * exp(-d / (3.0 * rad));
  float spike = 0.0;
  if (k > 0.95 && uExpo < 0.5) {
    vec2 a = abs(fc - s) / max(uScale, 0.5);
    spike = (exp(-a.y * 0.8 - a.x * 0.16) + exp(-a.x * 0.8 - a.y * 0.16)) * 0.22 * (k - 0.85);
  }
  return rgb * ((core * (1.0 + 0.5 * k) + glow) * gain + spike);
}

// Posici\xF3n (grados), color y brillo de la estrella i de la cruz (0..3) o de los Punteros (4, 5).
void crossStar(int i, out vec2 o, out vec3 rgb, out float k) {
  o = vec2(0.0);
  rgb = vec3(1.0);
  k = 1.0;
${CROSS_GLSL}
}

// La Cruz del Sur (Acrux, Mimosa, Gacrux, Imai) y los Punteros, \u03B1 y \u03B2 Centauri: los \xABojos de la
// Llama\xBB de la astronom\xEDa andina. uCross.z las gira hasta como se ven ahora desde Lima. Se
// apagan durante cada subtormenta y vuelven al calmarse.
vec3 southernCross(vec2 fc, float asp) {
  float on = smoothstep(0.35, 0.9, uIntro.z) * (1.0 - smoothstep(0.05, 0.45, uShape.y));
  float gc = uGate.y * on;
  float gp = uGate.z * on;
  float deg = uCross.w * uScale;
  vec2 d0 = fc - uCross.xy;
  vec3 acc = vec3(0.0);
  if (dot(d0, d0) <= 484.0 * deg * deg) {
    float cs = cos(uCross.z), sn = sin(uCross.z);
    mat2 R = mat2(cs, sn, -sn, cs);
    vec2 pole = skyPole(asp) * uRes.y;
    for (int i = 0; i < ${CROSS_STARS.length}; i++) {
      float gate = i < ${CROSS_COUNT} ? gc : gp;
      vec2 o;
      vec3 rgb;
      float k;
      crossStar(i, o, rgb, k);
      vec2 s = uCross.xy + R * o * deg;
      // Cada estrella solo cerca de ella (y de su estela en la larga exposici\xF3n).
      vec2 ds = fc - s;
      if (gate > 0.0 && dot(ds, ds) < STAR_REACH * STAR_REACH * uScale * uScale) acc += xstar(fc, s, rgb, k, pole) * gate;
    }
  }
  return acc;
}

`;
var FRAG = `${GLSL_COMMON}
// Color de la aurora seg\xFAn la altura sobre su borde inferior.
vec3 ramp(float h) {
  vec3 c = mix(mix(C0, vec3(1.0), 0.2), C0, smoothstep(0.0, 0.05, h));
  c = mix(c, C1, smoothstep(0.08, 0.40, h));
  c = mix(c, C2, smoothstep(0.38, 0.85, h));
  c = mix(c, C3, smoothstep(0.80, 1.50, h));
  return c;
}

float ribbonFrac(float u, float uTop) {
  return clamp((uArc.y - u) / (uArc.y - uTop), 0.0, 1.6);
}

// Una l\xE1mina de aurora: borde inferior luminoso, pliegues que se desplazan y rayos verticales
// de altura desigual. X es la distancia a lo largo de la l\xE1mina, b la altura de su borde en
// esta columna y blur cu\xE1nto se funden los rayos cuando la perspectiva los api\xF1a.
vec3 sheet(vec2 p, float X, float F, float b, float t, float hgt, float rayF, float seed, float hueUp, float lipK, float blur, float detail) {
  float d = p.y - b;
  float px = 1.0 / uRes.y;
  float lipW = max(0.075 * hgt, 1.5 * px);
  vec3 res = vec3(0.0);
  // Bloques en vez de \xABreturn\xBB temprano: un bloque que ning\xFAn p\xEDxel vecino necesita se salta
  // entero; tras un return el resto de la funci\xF3n se sigue ejecutando, solo enmascarado.
  if (d >= -lipW) {
  float k = 2.3, ph = seed * 3.0 + t * 0.065, fa = 0.75;
  float fx = X + 0.05 * sin(k * F + ph) + 0.05 * vnoise1(X * 5.0 - t * 0.2 + seed);
  float fold = min(1.0 / (1.0 + fa * cos(k * F + ph)), 3.0);
  float patchy = 0.12 + 0.88 * smoothstep(0.22, 0.78, vnoise1(F * 0.8 + seed * 5.0 + t * 0.035));
  float rx = fx * rayF;
  float n1 = vnoise(vec2(rx + t * 0.10, d / hgt * 0.35 - t * 0.22 + seed));
  float n2 = detail > 0.5 ? vnoise(vec2(rx * 2.4 - t * 0.17 + seed * 2.0, d / hgt * 0.3 - t * 0.30)) : 0.5;
  float soft = smoothstep(0.2, 0.9, n1);
  float thin = detail > 0.5 ? pow(1.0 - abs(2.0 * n2 - 1.0), 4.0) : 0.25;
  float rays = soft * 0.8 + thin * 0.45 * (0.3 + soft) * (1.0 - smoothstep(0.2, 0.6, blur));
  rays = mix(rays, 0.62, smoothstep(0.4, 1.0, blur));
  float hloc = hgt * (0.55 + 0.9 * mix(vnoise1(rx * 0.45 + seed * 9.0), 0.5, blur));
  float hn = max(d, 0.0) / hloc;
  float edge = smoothstep(-0.5 * lipW, 0.35 * lipW, d);
  float body = exp(-hn) * (0.2 + 0.8 * rays);
  float lip = exp(-max(d, 0.0) / lipW) * (0.35 + 0.65 * rays);
  float I = edge * (body + lipK * lip) * patchy * mix(1.0, fold, 0.6);
  res = ramp(max(d, 0.0) / hgt * hueUp) * I;
  }
  return res;
}

// Una cinta en perspectiva: entra por arriba en uTop y se pierde en el punto de fuga.
// glow es su resplandor cercano y wide la luz amplia que derrama sobre las nubes.
vec3 ribbon(vec2 p, float t, float asp, float uTop, float H0, float rayF, float seed,
            float hueUp, float lipK, float detail, float unroll, out vec3 glow, out vec3 wide) {
  float storm = uShape.y;
  float u = p.x / asp;
  float fr = ribbonFrac(u, uTop);
  float pf = pow(max(fr, 1e-3), uArc.z);
  float D = 1.0 / max(pf, 0.015);
  float X = D * 0.35;
  float dX = 0.35 * uArc.z * pow(max(fr, 1e-3), -uArc.z - 1.0) / ((uArc.y - uTop) * asp);
  float perPx = dX / uRes.y * 6.2832;
  float blur = smoothstep(0.25, 1.2, rayF * perPx);
  float fine = 1.0 - smoothstep(0.15, 0.6, 4.3 * perPx);
  float wig = (0.070 * sin(u * 7.5 + t * 0.10 + seed) + 0.110 * (vnoise1(u * 4.0 + t * 0.06 + seed) - 0.5)
             + 0.045 * sin(X * 1.1 + t * 0.12 + seed * 2.0)
             + fine * (0.030 * sin(X * 2.6 - t * 0.17) + 0.012 * sin(u * 31.0 + t * 0.3))) * pf;
  float b = uHz + (1.15 - uHz) * pf + wig;
  float H = H0 * pf * (1.0 + 0.35 * storm);
  float fade = smoothstep(0.0, 0.05, fr) * mix(0.32, 1.0, smoothstep(0.0, 0.40, fr));
  // Pulso de luz que corre por la cinta hacia el horizonte.
  float sX = 0.25 + mod(t * 0.36 + seed * 1.7, 6.2);
  fade *= 1.0 + 0.9 * exp(-pow((X - sX) / (0.10 + 0.12 * sX), 2.0));
    fade *= unroll;
  float gy = p.y - b - 0.12 * H;
  glow = mix(C1, C2, smoothstep(-0.1, 0.4, gy) * 0.8) * exp(-abs(gy) / (0.6 * H + 0.05)) * fade;
  wide = mix(C1, C2, 0.5) * exp(-abs(gy) / (1.8 * H + 0.22)) * fade;
  // Halo suave bajo el borde: la cinta flota en el cielo y no parece una ladera.
  float dn = b - p.y;
  vec3 under = mix(C0, C1, 0.55) * exp(-max(dn, 0.0) / (0.30 * H + 0.025)) * step(0.0, dn) * 0.16 * fade;
  glow += under * 0.6;
  // A lo lejos el borde se api\xF1a en una l\xEDnea: se aten\xFAa para que no parezca un l\xE1ser.
  float lipFar = mix(0.25, 1.0, smoothstep(0.04, 0.45, fr));
  float F = u * asp * 2.2 + X * 0.5;
  return sheet(p, X, F, b, t, H, rayF, seed, hueUp, lipK * lipFar * (1.0 + 0.8 * storm), blur, detail) * fade + under;
}

// Nacimiento: la cinta que entra por uTop se desenrolla desde el horizonte hacia quien mira, con
// la punta encendida.
float unrollAt(vec2 p, float asp, float uTop) {
  float fr = ribbonFrac(p.x / asp, uTop);
  float U = uIntro.w * 1.75 - 0.03;
  float fu = (fr - U) / 0.06;
  return 1.0 - smoothstep(U - 0.12, U + 0.02, fr) + 0.9 * exp(-fu * fu) * smoothstep(0.0, 0.05, uIntro.w) * (1.0 - uIntro.w);
}

// La aurora completa: dos cintas que se alejan juntas hacia el mismo punto del horizonte.
// light es la luz que derrama alrededor (la usan las nubes). En Fiestas Patrias la primera es
// blanca (la paleta) y la segunda roja.
vec3 aurora(vec2 p, float t, float asp, float detail, out vec3 light) {
  float storm = uShape.y;
  float gain = uShape.x * (0.88 + 0.12 * sin(t * 0.37)) * (1.0 + 0.7 * storm) * (0.55 + 0.45 * uIntro.w);
  vec3 g1, g2, w1, w2;
  float un1 = 1.0;
  float un2 = 1.0;
  if (uIntro.w < 1.0) {
    un1 = unrollAt(p, asp, uArc.x);
    un2 = unrollAt(p, asp, uArc.x + 0.20);
  }
  vec3 a = ribbon(p, t, asp, uArc.x, uArc.w, 30.0, 1.3, 1.0, 1.15, detail, un1, g1, w1) * 0.90;
  vec3 a2 = ribbon(p, t, asp, uArc.x + 0.20, uArc.w * 0.85, 26.0, 6.1, 1.5, 0.8, detail, un2, g2, w2) * 0.55;
  if (uFiesta > 0.0) {
    vec3 tint = mix(vec3(1.0), FIESTA_RED, uFiesta);
    a2 *= tint;
    g2 *= tint;
    w2 *= tint;
  }
  a += a2 + g1 * 0.07 + g2 * 0.05;
  // El horizonte se ilumina donde se pierden las cintas (ah\xED prende la mecha al nacer).
  float vp = uArc.y * asp;
  // Al nacer es el primer resplandor, y se templa mientras se desenrolla la aurora.
  a += mix(C1, C0, 0.3) * 0.10 * exp(-length((p - vec2(vp, uHz)) * vec2(0.9, 5.0)) / 0.18) * uIntro.x * (1.0 + 2.5 * (1.0 - uIntro.w));
  light = (g1 * 0.11 + g2 * 0.08 + w1 * 0.028 + w2 * 0.018) * gain;
  return a * gain;
}

// Una celda del campo de estrellas (capa fl) vista desde g (coordenadas de celda). poleC es el
// polo en las mismas coordenadas (solo para la larga exposici\xF3n).
vec3 starCell(vec2 g, vec2 id, float fl, float sc, float px, float t, vec2 poleC, float moonLight) {
  float pr = hash12(id + fl * 41.3);
  vec3 res = vec3(0.0);
  // Con luna llena arriba se ven menos estrellas (y m\xE1s tenues); sin luna, todas.
  if (pr >= mix(0.70, 0.86, fl) + 0.06 * moonLight) {
  vec2 h = hash22(id * 1.37 + fl * 7.1);
  vec2 pos = id + 0.12 + 0.76 * h;
  float rad = max(mix(0.75, 1.25, fl) * (0.6 + 0.6 * h.x) * uScale, 0.55);
  float tw = 0.6 + 0.4 * sin(t * (0.8 + 2.6 * h.y) + h.x * 50.0);
  float gain = 1.0;
  float dp;
  if (uExpo > 0.5) {
    float len;
    dp = trail(g, pos, poleC, EXPO_STEP, len) / (sc * px);
    // Lo largo del trazo reparte la luz: una estrella cerca del polo queda en punto.
    gain = min(EXPO_N, 1.0 + len / (sc * px) / (1.5 * rad)) * 0.75;
    tw = 0.8;
  } else {
    dp = length(g - pos) / (sc * px);
  }
  float b = exp(-dp * dp / (rad * rad)) * tw * (0.35 + 0.65 * fract(pr * 13.1));
  b *= mix(1.0, 0.45 + 0.55 * fract(pr * 13.1), 0.6 * moonLight);
  if (fl > 0.5 && fract(pr * 7.31) > 0.82 && uExpo < 0.5) {
    vec2 q = abs(g - pos) / (sc * px) / max(uScale, 0.5);
    b += (exp(-q.y * 0.45 - q.x * 2.2) + exp(-q.x * 0.45 - q.y * 2.2)) * 0.30 * tw;
  }
  float keep = mix(smoothstep(0.45, 1.0, uScale), 1.0, fl);
  res = mix(vec3(0.75, 0.85, 1.0), vec3(0.75, 1.0, 0.95), h.y) * b * mix(0.8, 1.2, fl) * keep * gain;
  }
  return res;
}

vec3 stars(vec2 p, float t, float px, float asp, float moonLight) {
  vec3 acc = vec3(0.0);
  vec2 pole = skyPole(asp);
  // En la foto quieta el cielo gira alrededor del polo: se busca cada estrella donde estaba.
  vec2 q = p;
  if (uExpo > 0.5) q = turn(p, pole, EXPO_OMEGA * (t - EXPO_TMID));
  for (int L = 0; L < 2; L++) {
    float fl = float(L);
    // Celdas de tama\xF1o fijo en p\xEDxeles CSS (14 y 30 px): la densidad no cambia con la pantalla.
    float sc = uRes.y / max(uScale, 0.3) / mix(14.0, 30.0, fl);
    vec2 g = q * sc + fl * 13.7;
    vec2 id = floor(g);
    vec2 poleC = pole * sc + fl * 13.7;
    acc += starCell(g, id, fl, sc, px, t, poleC, moonLight);
    if (uExpo > 0.5) {
      // El trazo puede venir de la celda vecina (la que queda \xABantes\xBB en el giro).
      vec2 back = g + vec2(poleC.y - g.y, g.x - poleC.x) * EXPO_STEP;
      vec2 id2 = floor(back);
      if (id2 != id) acc += starCell(g, id2, fl, sc, px, t, poleC, moonLight);
    }
  }
  return acc;
}

// Nacimiento: las estrellas se encienden en cascada desde el punto de fuga, con un destello. El
// ruido es m\xE1s ancho que una estrella: cada una se enciende entera, y vecinas a destiempo.
float starsBirth(vec2 p, float asp) {
  vec2 vp = vec2(uArc.y * asp, uHz);
  float dl = 0.5 * clamp(length(p - vp) / (0.85 * asp), 0.0, 1.0) + 0.42 * vnoise(p * uRes.y / max(uScale, 0.3) / 22.0);
  float f = (uIntro.z - dl - 0.05) / 0.035;
  return smoothstep(dl, dl + 0.06, uIntro.z) * (1.0 + 1.6 * exp(-f * f) * (1.0 - uIntro.z));
}


// Estrella fugaz ocasional, s\xF3lo en la franja alta.
vec3 meteor(vec2 p, float t, float asp, float px) {
  vec3 res = vec3(0.0);
  float P = 9.0;
  float k = floor(t / P);
  float lt = t - k * P - 1.5;
  float dur = 1.1;
  if (uExpo < 0.5 && lt >= 0.0 && lt <= dur && hash11(k * 3.7 + 1.0) >= 0.3) {
    vec2 h = hash22(vec2(k, 7.3));
    vec2 start = vec2((0.25 + 0.7 * h.x) * asp, uShape.z + (1.0 - uShape.z) * (0.55 + 0.35 * h.y));
    vec2 dir = normalize(vec2(-1.0, -0.30 - 0.2 * h.y));
    res = streak(p, start, dir, lt / dur, 0.30, px);
  }
  return res;
}


${GLSL_CLOUDS}
// Cielo completo. lod = 1 \u2192 versi\xF3n barata para el reflejo; quiet apaga los brillos (texto).
// cover devuelve cu\xE1nto tapan las nubes (la luna y la cruz quedan detr\xE1s).
vec3 sky(vec2 p, float t, float tA, float asp, float px, float lod, float quiet, out float cover) {
  float hy = clamp((p.y - uHz) / (1.0 - uHz), 0.0, 1.0);
  vec3 base = mix(NAVY2 * 0.72, NAVY1, smoothstep(0.0, 0.30, hy));
  base = mix(base, mix(NAVY0, NAVY1, 0.45), smoothstep(0.30, 1.0, hy));
  vec3 c = base + vec3(0.008, 0.035, 0.065) * exp(-max(p.y - uHz, 0.0) / 0.018) * (0.35 + 0.65 * uIntro.x);

  vec3 light;
  vec3 au = aurora(p, tA, asp, 1.0 - lod, light);
  au *= 1.0 - 0.8 * quiet;
  light *= 1.0 - 0.7 * quiet;
  if (lod < 0.5) {
    float moonLight = uGate.x * (0.5 + 0.5 * uMoon.z);
    vec3 st = stars(p, t, px, asp, moonLight) * smoothstep(uHz + 0.02, uHz + 0.25, p.y);
    if (uIntro.z < 1.0) st *= starsBirth(p, asp);
    c += st;
    c += meteor(p, t, asp, px) * (1.0 - quiet);
  }
  c += au;

  // Nubes: cuerpo oscuro que la aurora enciende por donde la mira, y bordes finos a contraluz
  // que dejan pasar el color que tienen detr\xE1s (el forro de plata, aqu\xED de ne\xF3n).
  float thin, lit;
  float cov = cloudDeck(p, t, asp, lod, thin, lit);
  vec3 body = vec3(0.007, 0.018, 0.044) + vec3(0.012, 0.030, 0.070) * lit + light * lit * lit * 2.8
            + mix(C3, C2, 0.5) * 0.022 * lit * lit;
  vec3 col = mix(c, body, cov * 0.92);
  col += (c * 0.35 + light * 4.5) * thin * (0.30 + 0.70 * lit) * 0.6 * (1.0 - 0.6 * quiet);
  cover = cov * 0.92;
  if (lod < 0.5) {
    float s = scud(p, t, asp);
    col = mix(col, vec3(0.004, 0.012, 0.030) + light * 0.6, s * 0.85);
    col += light * 4.0 * s * (1.0 - s) * (1.0 - quiet);
    cover = max(cover, s * 0.85);
  }
  return col;
}

// Mar en perspectiva: oleaje que avanza hacia quien mira, series de olas grandes que llegan
// cada ~14 s (la marea), el reflejo del cielo roto en franjas y chispas de luz en el agua.
vec3 sea(vec2 p, float t, float tA, float asp, float px) {
  float storm = uShape.y;
  float dy = uHz - p.y;
  float z = 1.0 / (dy + 0.0015);
  vec2 w = vec2((p.x - 0.5 * asp) * z, z);
  float fpp = max(z / (dy + 0.0015), z) * px;
  vec2 g = vec2(0.0);
  float hgt = 0.0;
  float heave = (0.80 + 0.20 * sin(t * 0.4)) * (0.70 + 0.30 * sin(z * 0.25 + t * 0.7));
  #define WAVE(dx, dz, f, a, s) { vec2 D = normalize(vec2(dx, dz)); float ph = dot(D, w) * f + t * s; float l = smoothstep(1.3, 0.3, f * fpp) * a * heave; hgt += l * sin(ph); g += l * f * D * cos(ph); }
  WAVE( 0.10, 1.0,  1.2, 0.030,  0.9)
  WAVE(-0.30, 1.0,  2.3, 0.016,  1.3)
  WAVE( 0.22, 1.0,  4.4, 0.0090, 1.8)
  WAVE(-0.15, 1.0,  8.0, 0.0050, 2.4)
  WAVE( 0.12, 1.0, 14.0, 0.0030, 3.1)
  WAVE(-0.20, 1.0, 25.0, 0.0017, 4.0)
  WAVE( 0.30, 1.0, 43.0, 0.0010, 5.1)
  WAVE(-0.08, 1.0, 75.0, 0.0006, 6.3)
  // Mar de fondo con crestas marcadas que llega por series.
  {
    float grp = 0.5 + 0.5 * sin(z * 0.09 + t * 0.45);
    grp = grp * grp * grp;
    vec2 D = normalize(vec2(0.05, 1.0));
    float ph = dot(D, w) * 0.75 + t * 0.85;
    float e = exp((sin(ph) - 1.0) * 1.6);
    float l = smoothstep(1.3, 0.3, 0.75 * fpp) * 0.05 * (0.30 + 0.70 * grp);
    hgt += l * (e - 0.45);
    g += l * e * 1.6 * cos(ph) * 0.75 * D;
  }

  float rx = p.x + g.x * 0.55;
  float ry = uHz + dy * uReflK + g.y * 1.0;
  float cv;
  vec3 r = sky(vec2(rx, ry), t, tA, asp, px, 1.0, 0.0, cv);
  float depth = clamp(dy / uHz, 0.0, 1.0);
  float F = mix(0.45, 0.92, pow(1.0 - depth, 2.0));
  vec3 water = mix(NAVY1 * 0.7, NAVY0 * 0.8, smoothstep(0.0, 0.8, depth));
  float glint = smoothstep(0.015, 0.08, g.y) * (1.0 - depth * 0.5);
  float lum = dot(r, vec3(0.3, 0.5, 0.2));
  vec3 col = mix(water, r, F) + mix(C1, C3, 0.4) * (0.02 * max(hgt, 0.0) / 0.03 + 0.09 * glint);

  // Chispas de luz que viven en el agua (no en la pantalla): se mueven con el mar y se
  // achican a lo lejos. M\xE1s donde cae el reflejo de la aurora y durante la subtormenta.
  vec2 sc = w * vec2(1.2, 0.9) + vec2(0.0, t * 0.35);
  vec2 id = floor(sc);
  float hs = hash12(id);
  if (hs > 0.80) {
    vec2 o = vec2(hash12(id + 3.1), hash12(id + 7.7)) * 0.6 + 0.2;
    float tw = pow(0.5 + 0.5 * sin(t * (1.1 + hs * 3.5) + hs * 60.0), 4.0);
    vec2 dd = (fract(sc) - o) * vec2(1.0, 1.5);
    float rr = max(0.035, fpp * 0.9 * 1.8);
    float gg = exp(-dot(dd, dd) / (rr * rr)) * (0.035 * 0.035) / (rr * rr);
    vec3 spc = mix(C0, C1, step(0.62, hash12(id + 11.3)));
    col += spc * (gg * 1.1 + gg * gg * 0.8) * tw * smoothstep(0.08, 0.30, depth)
         * (0.35 + 1.2 * storm + 2.5 * smoothstep(0.05, 0.30, lum));
  }

  // Camino de luz de la luna llena o gibosa, roto por las olas: m\xE1s ancho cerca de quien mira y
  // encendido solo en las caras de las olas que miran hacia ella.
  float ml = uGate.x * smoothstep(0.0, 0.9, uMoon.z);
  if (ml > 0.0) {
    float off = p.x + g.x * 2.2 - uMoon.x / uRes.y;
    float wd = 0.010 + 0.09 * depth;
    float path = exp(-off * off / (wd * wd));
    float facet = smoothstep(0.004, 0.035, g.y + 0.012 * sin(w.x * 9.0 + w.y * 2.0 + t * 1.7));
    col += vec3(1.0, 0.95, 0.86) * ml * path * (0.03 + 0.5 * facet) * smoothstep(0.0, 0.05, depth) * smoothstep(0.2, 0.8, uIntro.z);
  }

  // Nacimiento: el mar recibe la luz desde el horizonte hacia quien mira, como una ola clara que
  // se enciende en las crestas.
  if (uIntro.y < 1.0) {
    float f = uIntro.y * 1.3 - depth;
    float fw = (f - 0.06) / 0.06;
    col = mix(water * 0.55, col, smoothstep(0.0, 0.3, f));
    col += mix(C1, C2, 0.5) * 0.12 * exp(-fw * fw) * (1.0 - uIntro.y) * (0.35 + 0.65 * glint);
  }
  return col;
}

vec3 tonemap(vec3 c) {
  vec3 k = 0.62 + 0.38 * (1.0 - exp(-(c - 0.62) / 0.38));
  return mix(c, k, step(0.62, c));
}

// La misma curva aplicada al canal m\xE1s alto y escalando los tres: el pico conserva su color.
// En la celebraci\xF3n la aurora se despeja y se dispara; as\xED brilla lima y turquesa en vez de
// quemarse a blanco.
vec3 tonemapHue(vec3 c) {
  float m = max(c.r, max(c.g, c.b));
  if (m <= 0.62) return c;
  return c * ((0.62 + 0.38 * (1.0 - exp(-(m - 0.62) / 0.38))) / m);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float asp = uRes.x / uRes.y;
  vec2 p = frag / uRes.y;
  float px = 1.0 / uRes.y;

  float quiet = rmask(frag, uText, 80.0 * uScale);
  float card = rmask(frag, uCard, 40.0 * uScale);

  float cover;
  vec3 col = p.y >= uHz ? sky(p, uTime, uTimeA, asp, px, 0.0, quiet, cover) : sea(p, uTime, uTimeA, asp, px);

  // L\xEDnea de ne\xF3n del horizonte. Al nacer el cielo prende en el punto de fuga y arde hacia los
  // lados como una mecha, con una chispa en cada frente.
  float hl = abs(p.y - uHz);
  vec3 neon = mix(C1, C2, 0.4);
  vec3 line = neon * (0.20 * exp(-hl * 600.0) + 0.05 * exp(-hl * 90.0)) * (1.0 + uShape.y);
  if (uIntro.x < 1.0) {
    float vpx = uArc.y * asp;
    float reach = max(vpx, asp - vpx) + 0.02;
    float dn = abs(p.x - vpx) / reach;
    float F = uIntro.x * 1.04;
    // Lo reci\xE9n prendido arde m\xE1s fuerte y se templa detr\xE1s del frente.
    line *= (1.0 - smoothstep(F - 0.05, F, dn)) * (1.0 + 3.0 * exp(-max(F - dn, 0.0) / 0.12) * (1.0 - uIntro.x));
    float spk = smoothstep(0.0, 0.03, uIntro.x) * (1.0 - uIntro.x);
    float la = length((p - vec2(vpx - F * reach, uHz)) * vec2(1.0, 2.2));
    float lb = length((p - vec2(vpx + F * reach, uHz)) * vec2(1.0, 2.2));
    col += mix(neon, vec3(1.0), 0.6) * spk * (0.9 * (exp(-la / 0.012) + exp(-lb / 0.012)) + 0.2 * (exp(-la / 0.05) + exp(-lb / 0.05)));
  }
  col += line;

  // Carga: la tarjeta irradia aurora. Un aura pegada a su borde (y otra amplia) que respira
  // con el halo; detr\xE1s del vidrio solo se intuye.
  if (uCharge > 0.0 && uCard.z > uCard.x) {
    vec2 cc = 0.5 * (uCard.xy + uCard.zw);
    vec2 cq = abs(frag - cc) - 0.5 * (uCard.zw - uCard.xy);
    float cd = abs(length(max(cq, 0.0)) + min(max(cq.x, cq.y), 0.0));
    float aura = 0.55 * exp(-cd / (60.0 * uScale)) + 0.45 * exp(-cd / (200.0 * uScale));
    col += mix(C1, C2, 0.45) * aura * uCharge * 0.21;
  }

  col = max(col, 0.0);
  vec3 mapped = tonemap(col);
  if (uBoost > 0.0) mapped = mix(mapped, tonemapHue(col), uBoost);
  col = mapped;

  // Red de seguridad para leer: detr\xE1s del logo y el t\xEDtulo se comprimen los brillos que
  // queden; detr\xE1s de la tarjeta, un poco.
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float k = 0.045;
  float knee = lum > k ? k + (lum - k) / (1.0 + (lum - k) * 10.0) : lum;
  col *= mix(1.0, knee / max(lum, 1e-4), quiet);

  col = mix(col, col * 0.85, card * 0.3);

  col += (hash12(frag + fract(uTime) * 91.7) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}
`;
var FRAG_ASTRO = `${GLSL_COMMON}
${GLSL_CLOUDS}
${GLSL_ASTRO}
// Segundo paso: la luna y la Cruz del Sur, solo dentro de sus rect\xE1ngulos (scissor), sobre el
// cielo ya dibujado (premultiplicado: rgb se suma y alpha tapa lo de detr\xE1s). Su sitio ya est\xE1
// lejos del texto (sky-place.ts) y el halo se apaga donde empieza la calma.
void main() {
  vec2 frag = gl_FragCoord.xy;
  float asp = uRes.x / uRes.y;
  vec2 p = frag / uRes.y;
  vec3 rgb = vec3(0.0);
  float alpha = 0.0;
  if (p.y >= uHz) {
    float mmask = 0.0;
    vec3 halo = vec3(0.0);
    vec3 mcol = vec3(0.0);
    vec3 xs = vec3(0.0);
    if (uGate.x > 0.0) mcol = moon(frag, mmask, halo);
    if (uGate.y + uGate.z > 0.0) xs = southernCross(frag, asp);
    // La fugaz de la lluvia: sale del radiante (TS ya eligi\xF3 su direcci\xF3n) y se apaga en la calma.
    if (uGate.w >= 0.0 && uExpo < 0.5) {
      xs += streak(p, uMeteor.xy, vec2(cos(uMeteor.z), sin(uMeteor.z)), uGate.w, uMeteor.w, 1.0 / uRes.y) * 0.85 * (1.0 - rmask(frag, uText, 80.0 * uScale));
    }
    if (mmask + dot(halo + xs, vec3(1.0)) > 0.0) {
      // Las nubes que pasan por delante (la versi\xF3n barata, la del reflejo): una nube apaga el
      // disco, pero la luz de la luna la enciende alrededor.
      float thin, lit;
      float cover = max(cloudDeck(p, uTime, asp, 1.0, thin, lit) * 0.92, scud(p, uTime, asp) * 0.85);
      float see = 1.0 - 0.5 * cover;
      rgb = halo * (1.0 + 0.6 * cover) * (1.0 - rmask(frag, uText, 80.0 * uScale)) + mcol * see + xs * (1.0 - 0.6 * cover);
      rgb *= 1.0 - 0.045 * rmask(frag, uCard, 40.0 * uScale);
      alpha = 0.92 * mmask * see;
    }
  }
  gl_FragColor = vec4(rgb, alpha);
}
`;
var PALETTES = {
  pacifico: ["#8cc63f", "#39d6cf", "#2bb7ff", "#1f86ff"],
  amazonia: ["#bef264", "#4ade80", "#22c55e", "#15803d"],
  chicha: ["#f0abfc", "#c084fc", "#8b5cf6", "#6d28d9"],
  paracas: ["#fde047", "#fb923c", "#f97316", "#c2410c"],
  titicaca: ["#99f6e4", "#22d3ee", "#06b6d4", "#0e7490"],
  buganvilla: ["#fbcfe8", "#f472b6", "#ec4899", "#be185d"]
};
var FIESTA_PALETTE = ["#f1f5f9", "#d9e1ea", "#b9c5d3", "#8796a8"];
var DEFAULTS = {
  maxDpr: 1.5,
  maxPixels: 32e5,
  mobileBreakpoint: 768,
  mobileScale: 0.5,
  mobileFps: 30,
  minQuality: 0.55,
  staticTime: 5
};
var STORM_RISE = 1.4;
var STORM_HOLD = 2.2;
var STORM_DECAY = 3.2;
var STORM_FIRST = 6;
var STORM_SPEEDUP = 1.2;
var BOOST_RISE = 0.35;
var BOOST_HOLD = 0.3;
var BOOST_DECAY = 0.33;
var BOOST_PEAK = 1.4;
var BOOST_CLEAR = 0.15;
var CHARGE_RISE = 1.2;
var CHARGE_PEAK = 0.75;
var CHARGE_BREATH = 2.4;
var CHARGE_DEPTH = 0.35;
var CHARGE_DECAY = 0.35;
var CHARGE_SPEEDUP = 0.6;
var CHARGE_CLEAR = 0.08;
var QUIET_RISE = 1.2;
var QUIET_FALL = 1.6;
var QUIET_DIM = 0.25;
var QUIET_SLOW = 0.45;
var QUIET_STORM = 0.8;
var STORM_NOTIFY_STEP = 0.03;
var ASTRO_REFRESH_MS = 2e4;
var LEAN_IDLE_MS = 2e3;
var LEAN_DELAY_MS = 300;
var LEAN_SETTLE_MS = 2e3;
var INPUT_EVENTS = ["pointerdown", "keydown", "click", "wheel", "touchstart", "focusin"];
var smoothPoly = (x) => x * x * (3 - 2 * x);
var smoothArea = (x) => x * x * x - x * x * x * x / 2;
function pulseAt(tau, rise, hold, decay) {
  if (tau <= 0) {
    return { level: 0, area: 0 };
  }
  if (tau < rise) {
    const x = tau / rise;
    return { level: smoothPoly(x), area: rise * smoothArea(x) };
  }
  if (tau < rise + hold) {
    return { level: 1, area: rise / 2 + (tau - rise) };
  }
  const e = Math.exp(-(tau - rise - hold) / decay);
  return {
    level: e < 0.01 ? 0 : e,
    area: rise / 2 + hold + decay * (tau > rise + hold + 6 * decay ? 1 : 1 - e)
  };
}
function stormGap(k) {
  const s = Math.sin(k * 12.9898 + 4.1) * 43758.5453;
  return 20 + 8 * (s - Math.floor(s));
}
function stormAt(t) {
  let level = 0;
  let area = 0;
  let start = STORM_FIRST;
  for (let k = 0; start <= t; k++) {
    const p = pulseAt(t - start, STORM_RISE, STORM_HOLD, STORM_DECAY);
    level = Math.max(level, p.level);
    area += p.area;
    start += stormGap(k);
  }
  return { level, area };
}
function chargeAt(t, span2) {
  if (!span2 || t <= span2.start) {
    return { level: 0, area: 0, ramp: 0 };
  }
  const on = Math.min(t, span2.end ?? t) - span2.start;
  const x = Math.min(1, on / CHARGE_RISE);
  const ramp = smoothPoly(x);
  const rampArea = on < CHARGE_RISE ? CHARGE_RISE * smoothArea(x) : CHARGE_RISE / 2 + (on - CHARGE_RISE);
  const breath = 1 - CHARGE_DEPTH * (0.5 + 0.5 * Math.cos(2 * Math.PI * on / CHARGE_BREATH));
  let level = CHARGE_PEAK * ramp * breath;
  let area = CHARGE_SPEEDUP * CHARGE_PEAK * rampArea;
  let k = ramp;
  if (span2.end !== null && t > span2.end) {
    const e = Math.exp(-(t - span2.end) / CHARGE_DECAY);
    level = e < 0.01 ? 0 : level * e;
    k = e < 0.01 ? 0 : ramp * e;
    area += CHARGE_SPEEDUP * CHARGE_PEAK * ramp * CHARGE_DECAY * (1 - e);
  }
  return { level, area, ramp: k };
}
function chargesAt(t, spans) {
  let level = 0;
  let area = 0;
  let ramp = 0;
  for (const span2 of spans) {
    const c = chargeAt(t, span2);
    level = Math.max(level, c.level);
    area += c.area;
    ramp = Math.max(ramp, c.ramp);
  }
  return { level, area, ramp };
}
function quietPiece(tau, endTau, from) {
  const rise = (s) => {
    const x = Math.min(1, s / QUIET_RISE);
    const a = s < QUIET_RISE ? QUIET_RISE * smoothArea(x) : QUIET_RISE / 2 + (s - QUIET_RISE);
    return { level: from + (1 - from) * smoothPoly(x), area: from * s + (1 - from) * a };
  };
  if (endTau === null || tau <= endTau) {
    return rise(Math.max(0, tau));
  }
  const top = rise(Math.max(0, endTau));
  const y = Math.min(1, (tau - endTau) / QUIET_FALL);
  return {
    level: top.level * (1 - smoothPoly(y)),
    area: top.area + top.level * QUIET_FALL * (y - smoothArea(y))
  };
}
function quietAt(t, spans) {
  let level = 0;
  let area = 0;
  for (let i = 0; i < spans.length; i++) {
    const s = spans[i];
    if (t <= s.start) {
      break;
    }
    const until = Math.min(t, spans[i + 1]?.start ?? Infinity);
    const piece = quietPiece(until - s.start, s.end === null ? null : s.end - s.start, s.from);
    area += piece.area;
    level = piece.level;
  }
  return { level, area };
}
function skyEnergyAt(t, boostStart, charges = [], quiets = []) {
  const q = quietAt(t, quiets);
  const storm = stormAt(t - q.area);
  const c = chargesAt(t, charges);
  const boost = boostStart === null ? { level: 0, area: 0 } : pulseAt(t - boostStart, BOOST_RISE, BOOST_HOLD, BOOST_DECAY);
  return {
    level: Math.max(storm.level * (1 - QUIET_STORM * q.level), BOOST_PEAK * boost.level, c.level),
    area: storm.area + boost.area + c.area,
    boost: boost.level,
    charge: c.ramp,
    chargeGlow: c.level / CHARGE_PEAK,
    quiet: q.level,
    quietArea: q.area,
    advance: boost.area + c.area
  };
}
function stormNoticeDue(level, lastNotified) {
  return Math.abs(level - lastNotified) > STORM_NOTIFY_STEP || level === 0 && lastNotified !== 0;
}
var slotHash = (k, n) => {
  const x = Math.sin(k * 12.9898 + n * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
function showerMeteorAt(t, rate, radiant, asp, meteorMin) {
  const k = Math.floor(t / SHOWER_SLOT);
  if (rate <= 0 || slotHash(k, 1) >= rate) {
    return null;
  }
  const dur = 0.5 + 0.4 * slotHash(k, 2);
  const lt = t - k * SHOWER_SLOT - 0.3 - 1.2 * slotHash(k, 3);
  if (lt < 0 || lt > dur) {
    return null;
  }
  const x = (0.12 + 0.76 * slotHash(k, 4)) * asp;
  const y = meteorMin - 0.04 + (0.97 - meteorMin + 0.04) * slotHash(k, 5);
  const away = Math.hypot(x - radiant.x, y - radiant.y);
  return {
    prog: lt / dur,
    x,
    y,
    angle: Math.atan2(y - radiant.y, x - radiant.x) + (slotHash(k, 6) - 0.5) * 0.12,
    len: (0.2 + 0.1 * slotHash(k, 7)) * Math.min(1, Math.max(0.3, away / 0.35))
  };
}
function radiantOnScreen(radiantAlt, radiantAz, asp, horizon) {
  const r = skyToComposition(radiantAlt, radiantAz);
  return { x: r.x * asp, y: horizon + (1 - horizon) * r.y };
}
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
}
var clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
var typing = () => {
  const el = typeof document === "undefined" ? null : document.activeElement;
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLElement && el.isContentEditable;
};
var CROSS_OFFSETS = crossOffsets();
var UNIFORMS = ["uFrame", "uClock", "uArc", "uShape", "uText", "uCard", "uC0", "uC1", "uC2", "uC3", "uIntro", "uMoon", "uCross", "uGate"];
var LoginSky = class {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.gl = null;
    this.prog = null;
    this.buf = null;
    // Los programas: el cielo que nace (birth: solo los primeros SKY_INTRO_MS), el de siempre
    // (lean: sin el código del nacimiento) y el segundo paso (astro: luna, cruz y la lluvia; sin él
    // el cielo sigue, sin astros). prog es el del cielo que se está usando.
    this.progs = {
      birth: null,
      lean: null,
      astro: null
    };
    this.locs = /* @__PURE__ */ new Map();
    // Compilación en paralelo (KHR_parallel_shader_compile): el programa existe pero el equipo
    // aún lo está enlazando; mientras, el canvas queda en navy y el reloj del cielo no corre.
    this.parallel = null;
    this.linked = false;
    this.pendingShaders = [];
    // Si el programa compilado es la variante de larga exposición, y si el equipo tiene highp.
    this.expo = false;
    this.highp = true;
    // Sin compilación en paralelo: la espera del momento libre para compilar la variante de siempre
    // (ver queueLean) y si ya se intentó.
    this.leanWait = null;
    this.leanTried = false;
    // Cuándo se tocó la página por última vez (performance.now; nunca, al empezar): compilar espera
    // a que se calme.
    this.lastInput = -Infinity;
    this.raf = 0;
    this.running = false;
    this.still = false;
    this.lost = false;
    this.time = 0;
    this.lastTs = 0;
    this.lastDraw = 0;
    this.quality = 1;
    this.scale = 1;
    this.frameTimes = [];
    this.isMobile = false;
    this.wrap = 3600;
    this.cssW = 1;
    this.cssH = 1;
    this.layout = null;
    this.zones = { text: null, card: null, panel: null };
    this.palette = PALETTES["pacifico"].map(hexToRgb);
    this.fiestaPalette = FIESTA_PALETTE.map(hexToRgb);
    this.ro = null;
    this.motionQuery = null;
    // Segundo del cielo en que empezó la celebración (boost); null si no la hubo.
    this.boostStart = null;
    // Tramos de carga (esperando al servidor), uno por intento; el último puede seguir abierto.
    this.chargeSpans = [];
    // Tramos de calma (foco en la contraseña); el último puede seguir abierto.
    this.quietSpans = [];
    // Último nivel de subtormenta avisado por onStorm.
    this.stormNotified = 0;
    this.introNotified = false;
    // El cielo de Lima de la fecha (se recalcula cada ASTRO_REFRESH_MS) y dónde va cada astro.
    this.astro = null;
    this.astroMs = 0;
    this.objects = { moon: null, cross: null };
    this.objectsKey = "";
    // ---------------------------------------------------------------- interno
    this.onResize = () => this.resize();
    this.onInput = () => {
      this.lastInput = performance.now();
    };
    this.onVisibility = () => {
      if (document.hidden) {
        this.cancel();
      } else if (this.running) {
        if (!this.still || !this.linked) {
          this.schedule();
        } else {
          this.onStillTick();
        }
      }
    };
    /**
     * Cielo quieto: cada ASTRO_REFRESH_MS y al volver a la página se recalcula el cielo de Lima de
     * la fecha. La foto se rehace solo si cambió algo de lo que sale en ella: la luna y la cruz
     * (si están sobre el horizonte y dónde) o Fiestas Patrias. La lluvia no sale en la foto quieta.
     */
    this.onStillTick = () => {
      if (document.hidden || !this.still || !this.linked || !this.layout) {
        return;
      }
      const before = this.astro;
      const a = this.refreshAstro();
      if (a === before) {
        return;
      }
      const objects = this.objects;
      if (this.refreshObjects(a, this.layout) !== objects || a.fiestas !== before?.fiestas) {
        this.draw();
      }
    };
    this.onMotionChange = () => {
      this.applyMotionPreference();
      this.syncStillTimer();
      if (this.prog && this.expo !== this.still) {
        this.dropProgram();
        if (!this.setup()) {
          this.opts.onActiveChange?.(false);
          return;
        }
        this.resize();
      }
      if (this.still) {
        this.cancel();
        if (this.linked) {
          this.draw();
        } else if (this.running && !document.hidden) {
          this.schedule();
        }
      } else if (this.running && !document.hidden) {
        this.schedule();
      }
    };
    this.onLost = (event) => {
      event.preventDefault();
      this.lost = true;
      this.cancel();
      this.notifyStorm(0);
      this.opts.onActiveChange?.(false);
    };
    this.onRestored = () => {
      this.lost = false;
      this.cancelLean();
      this.leanTried = false;
      this.prog = null;
      this.progs.birth = null;
      this.progs.lean = null;
      this.progs.astro = null;
      this.locs.clear();
      this.buf = null;
      this.linked = false;
      this.pendingShaders = [];
      if (!this.setup()) {
        return;
      }
      this.opts.onActiveChange?.(true);
      this.resize();
      if (this.running && (!this.still || !this.linked) && !document.hidden) {
        this.schedule();
      }
    };
    this.loop = (ts) => {
      this.raf = 0;
      if (!this.running || document.hidden || this.lost) {
        return;
      }
      if (!this.linked) {
        if (this.finishLink(false)) {
          this.lastTs = 0;
          this.lastDraw = 0;
          this.draw();
          if (!this.still) {
            this.schedule();
          }
        } else if (this.prog) {
          this.schedule();
        }
        return;
      }
      if (this.still) {
        return;
      }
      this.schedule();
      const minGap = this.isMobile ? 1e3 / this.opts.mobileFps - 2 : 0;
      if (this.lastDraw && ts - this.lastDraw < minGap) {
        return;
      }
      const dt = this.lastTs ? Math.min((ts - this.lastTs) / 1e3, 0.1) : 0;
      this.lastTs = ts;
      if (this.lastDraw) {
        this.adapt(ts - this.lastDraw);
      }
      this.lastDraw = ts;
      this.time += dt;
      this.draw();
    };
    this.opts = { ...DEFAULTS, ...options };
  }
  /** Arranca la animación. Devuelve false si no hay WebGL (se queda el fondo CSS). */
  start() {
    if (!this.motionQuery && typeof matchMedia === "function") {
      this.motionQuery = matchMedia("(prefers-reduced-motion: reduce)");
    }
    this.applyMotionPreference();
    if (!this.ensure()) {
      this.reachCard();
      return false;
    }
    if (this.running) {
      return true;
    }
    this.running = true;
    if (typeof ResizeObserver === "function") {
      this.ro = new ResizeObserver(this.onResize);
      this.ro.observe(this.canvas);
    } else {
      window.addEventListener("resize", this.onResize, { passive: true });
    }
    document.addEventListener("visibilitychange", this.onVisibility);
    for (const type of INPUT_EVENTS) {
      document.addEventListener(type, this.onInput, { capture: true, passive: true });
    }
    this.motionQuery?.addEventListener("change", this.onMotionChange);
    this.resize();
    if (!document.hidden && (!this.still || !this.linked)) {
      this.schedule();
    }
    this.syncStillTimer();
    return true;
  }
  /** Detiene la animación; el último fotograma queda en pantalla. */
  stop() {
    this.running = false;
    this.cancel();
    this.syncStillTimer();
    this.cancelLean();
    this.ro?.disconnect();
    this.ro = null;
    window.removeEventListener("resize", this.onResize);
    document.removeEventListener("visibilitychange", this.onVisibility);
    for (const type of INPUT_EVENTS) {
      document.removeEventListener(type, this.onInput, { capture: true });
    }
    this.motionQuery?.removeEventListener("change", this.onMotionChange);
    this.motionQuery = null;
  }
  /** Dibuja un único fotograma en el segundo t (capturas y pruebas). Espera a que compile. */
  renderAt(t) {
    if (!this.ensure() || !this.finishLink(true)) {
      return false;
    }
    this.time = t;
    this.astro = null;
    this.resize();
    return true;
  }
  /** Ajusta el búfer al tamaño del canvas y redibuja. */
  resize() {
    if (!this.gl || !this.prog) {
      return;
    }
    const c = this.canvas;
    this.cssW = c.clientWidth || window.innerWidth;
    this.cssH = c.clientHeight || window.innerHeight;
    this.isMobile = this.cssW < this.opts.mobileBreakpoint;
    const dpr = Math.min(window.devicePixelRatio || 1, this.opts.maxDpr);
    let scale = dpr * (this.isMobile ? this.opts.mobileScale : 1) * this.quality;
    const pixels = this.cssW * this.cssH * scale * scale;
    if (pixels > this.opts.maxPixels) {
      scale *= Math.sqrt(this.opts.maxPixels / pixels);
    }
    this.scale = scale;
    const w = Math.max(1, Math.round(this.cssW * this.scale));
    const h = Math.max(1, Math.round(this.cssH * this.scale));
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    this.gl.viewport(0, 0, w, h);
    this.layout = this.computeLayout();
    this.draw();
  }
  /**
   * Rectángulos reales (getBoundingClientRect) del logo + título y de la tarjeta. El cielo se
   * calma detrás del texto y la aurora se acomoda al hueco entre ambos. panel es todo el panel de
   * marca (con sus tarjetas y el pie): ahí no se calma nada, pero la luna y la cruz no se esconden
   * detrás.
   */
  setZones(text, card, panel = null) {
    const base = this.canvas.getBoundingClientRect();
    const box = (r) => r && r.width > 0 && r.height > 0 ? { x0: r.left - base.left, y0: r.top - base.top, x1: r.right - base.left, y1: r.bottom - base.top } : null;
    this.zones = { text: box(text), card: box(card), panel: box(panel) };
    if (this.gl && this.prog) {
      this.layout = this.computeLayout();
      if (!this.raf) {
        this.draw();
      }
    }
  }
  /** Colores de la aurora según el acento elegido en el equipo (sin acento = Pacífico). */
  setAccent(accent) {
    this.palette = (PALETTES[accent || "pacifico"] || PALETTES["pacifico"]).map(hexToRgb);
    if (this.gl && this.prog && !this.raf) {
      this.draw();
    }
  }
  /**
   * Celebración al iniciar sesión: una subtormenta corta que empieza en el segundo actual del
   * cielo y se suma a la del calendario. Va en el reloj del cielo, no en el del sistema:
   * renderAt(t) la dibuja igual cada vez. Quien pide menos movimiento no la ve.
   */
  boost() {
    if (this.still) {
      return;
    }
    this.boostStart = this.time;
  }
  /**
   * Carga: mientras se espera al servidor la aurora se aviva y respira al ritmo del halo de la
   * tarjeta. charge(true) al enviar, charge(false) al llegar la respuesta (se apaga suave; si
   * entró, boost() justo después). Va en el reloj del cielo, como boost(). Quien pide menos
   * movimiento no la ve.
   */
  charge(on) {
    this.lastInput = performance.now();
    const last = this.chargeSpans.at(-1);
    const open = last && last.end === null ? last : null;
    if (on) {
      if (!this.still && !open) {
        this.chargeSpans = [...this.chargeSpans, { start: this.time, end: null }];
      }
    } else if (open) {
      this.chargeSpans = [...this.chargeSpans.slice(0, -1), { start: open.start, end: Math.max(open.start, this.time) }];
    }
  }
  /** Si hay una carga en curso (para pruebas y para no abrir dos a la vez). */
  get charging() {
    return this.chargeSpans.at(-1)?.end === null;
  }
  /**
   * Calma mientras el foco está en la contraseña: la aurora se serena y baja algo de brillo, y
   * la siguiente subtormenta se aplaza hasta que se suelte. Entra y sale suave; nunca reacciona
   * a las teclas. Va en el reloj del cielo, como charge(). Quien pide menos movimiento ya tiene
   * un cielo quieto.
   */
  quiet(on) {
    const last = this.quietSpans.at(-1);
    const open = last && last.end === null ? last : null;
    if (on) {
      if (!this.still && !open) {
        const from = quietAt(this.time, this.quietSpans).level;
        this.quietSpans = [...this.quietSpans, { start: this.time, end: null, from }];
      }
    } else if (open) {
      this.quietSpans = [...this.quietSpans.slice(0, -1), { ...open, end: Math.max(open.start, this.time) }];
    }
  }
  /** Si el cielo está en calma (para pruebas). */
  get quieted() {
    return this.quietSpans.at(-1)?.end === null;
  }
  /** Lo que hay ahora en el cielo de Lima (con la fecha de options.now). */
  getLimaSkyInfo() {
    return limaSkyInfo(this.now());
  }
  /** Libera el contexto WebGL (al destruir el componente). */
  destroy() {
    this.stop();
    const gl = this.gl;
    if (gl) {
      this.canvas.removeEventListener("webglcontextlost", this.onLost);
      this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
      this.dropProgram();
      if (!gl.isContextLost()) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      }
    }
    this.gl = null;
  }
  /** El repaso del cielo quieto existe solo mientras el cielo corre y está quieto. */
  syncStillTimer() {
    const want = this.running && this.still;
    if (want && this.stillTimer === void 0) {
      this.stillTimer = window.setInterval(this.onStillTick, ASTRO_REFRESH_MS);
    } else if (!want && this.stillTimer !== void 0) {
      window.clearInterval(this.stillTimer);
      this.stillTimer = void 0;
    }
  }
  now() {
    const d = this.opts.now?.() ?? /* @__PURE__ */ new Date();
    return Number.isFinite(d.getTime()) ? d : /* @__PURE__ */ new Date();
  }
  reachCard() {
    if (!this.introNotified) {
      this.introNotified = true;
      this.opts.onIntroReachCard?.();
    }
  }
  applyMotionPreference() {
    const reduce = !!this.motionQuery?.matches;
    if (reduce && !this.still) {
      this.time = this.opts.staticTime;
      this.chargeSpans = [];
      this.quietSpans = [];
    }
    this.still = reduce;
    if (reduce) {
      this.reachCard();
    }
  }
  ensure() {
    if (this.gl && this.prog && this.expo === this.still) {
      return true;
    }
    if (this.prog) {
      this.dropProgram();
    }
    if (!this.gl) {
      let gl = null;
      try {
        gl = this.canvas.getContext("webgl", {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          premultipliedAlpha: false,
          preserveDrawingBuffer: false,
          powerPreference: "low-power"
        });
      } catch {
        gl = null;
      }
      if (!gl) {
        return false;
      }
      this.gl = gl;
      this.canvas.addEventListener("webglcontextlost", this.onLost, false);
      this.canvas.addEventListener("webglcontextrestored", this.onRestored, false);
    }
    return this.setup();
  }
  setup() {
    const gl = this.gl;
    if (!gl || gl.isContextLost()) {
      return false;
    }
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    this.highp = !!hp && hp.precision > 0;
    this.wrap = this.highp ? 3600 : 240;
    this.expo = this.still;
    this.parallel = gl.getExtension("KHR_parallel_shader_compile");
    const vs = this.compile(gl.VERTEX_SHADER, VERT);
    if (!vs) {
      return false;
    }
    const shaders = [vs];
    const build = (src) => {
      const f = src === null ? null : this.compile(gl.FRAGMENT_SHADER, src);
      const p = f ? gl.createProgram() : null;
      if (f && p) {
        shaders.push(f);
        gl.attachShader(p, vs);
        gl.attachShader(p, f);
        gl.bindAttribLocation(p, 0, "aPos");
        gl.linkProgram(p);
      }
      return p;
    };
    this.progs.birth = this.expo ? null : build(this.variant(FRAG, true));
    this.progs.lean = this.expo || this.parallel ? build(this.variant(FRAG, false)) : null;
    this.progs.astro = build(this.variant(FRAG_ASTRO, true));
    this.prog = this.progs.birth ?? this.progs.lean;
    this.pendingShaders = shaders;
    this.linked = false;
    if (!this.prog) {
      this.dropProgram();
      return false;
    }
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    return this.parallel ? true : this.finishLink(true);
  }
  /** El código de una variante: larga exposición o animada, con o sin el nacimiento, y su precisión. */
  variant(src, birth) {
    let v = this.expo ? src.replace(EXPO_OFF, EXPO_ON) : src;
    v = birth ? v : v.replace(BIRTH_ON, BIRTH_OFF);
    return this.highp ? v : v.replace("precision highp float;", "precision mediump float;");
  }
  /**
   * Termina de enlazar los programas. Sin force no espera: devuelve false mientras el equipo
   * compila en paralelo. Si el cielo no enlaza, se apaga y queda el fondo CSS; si solo falla
   * una variante o el segundo paso, se sigue sin ella.
   */
  finishLink(force) {
    const gl = this.gl;
    if (this.linked) {
      return true;
    }
    if (!gl || !this.prog) {
      return false;
    }
    const all = [this.progs.birth, this.progs.lean, this.progs.astro];
    const done = (p) => !p || !!gl.getProgramParameter(p, this.parallel.COMPLETION_STATUS_KHR);
    if (!force && this.parallel && !all.every(done)) {
      return false;
    }
    const ok = (p) => {
      if (p && !gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.warn("[LoginSky] link:", gl.getProgramInfoLog(p));
        gl.deleteProgram(p);
        return null;
      }
      return p;
    };
    this.progs.birth = ok(this.progs.birth);
    this.progs.lean = ok(this.progs.lean);
    this.progs.astro = ok(this.progs.astro);
    this.prog = this.progs.birth ?? this.progs.lean;
    if (!this.prog) {
      for (const sh of this.pendingShaders) {
        const log = gl.getShaderInfoLog(sh);
        if (log) {
          console.warn("[LoginSky] shader:", log);
        }
      }
      this.dropProgram();
      if (this.parallel) {
        this.cancel();
        this.opts.onActiveChange?.(false);
        this.reachCard();
      }
      return false;
    }
    this.dropShaders();
    this.locs.clear();
    for (const p of [this.progs.birth, this.progs.lean, this.progs.astro]) {
      if (p) {
        const loc = {};
        for (const name of UNIFORMS) {
          loc[name] = gl.getUniformLocation(p, name);
        }
        this.locs.set(p, loc);
      }
    }
    this.linked = true;
    return true;
  }
  /** El programa del cielo para este fotograma: el que nace mientras nace; luego, el de siempre. */
  mainFor(intro) {
    const born = intro.every((v) => v >= 1);
    const { birth, lean } = this.progs;
    if (born && !lean && !this.parallel) {
      this.queueLean();
    }
    this.prog = born ? lean ?? birth : birth ?? lean;
    return this.prog;
  }
  /**
   * Sin compilación en paralelo el cielo nace con la variante que lleva el código del nacimiento y,
   * ya nacido, la de siempre se compila en un momento libre de la página (una sola vez): desde ahí
   * cada fotograma cuesta lo mismo que en un equipo que compila en paralelo. Compilar bloquea la
   * página un momento (medio segundo en un equipo sin GPU): nunca mientras se escribe en un campo,
   * mientras se espera al servidor ni justo después de tocar la página (un clic que navega, por
   * ejemplo); entonces se vuelve a esperar otro momento libre.
   */
  queueLean() {
    if (this.leanWait || this.leanTried) {
      return;
    }
    const run = () => {
      this.leanWait = null;
      const settled = performance.now() - this.lastInput >= LEAN_SETTLE_MS;
      if (!settled || this.charging || this.quieted || typing()) {
        this.queueLean();
        return;
      }
      this.buildLean();
    };
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(run, { timeout: LEAN_IDLE_MS });
      this.leanWait = { cancel: () => cancelIdleCallback(id) };
    } else {
      const id = window.setTimeout(run, LEAN_DELAY_MS);
      this.leanWait = { cancel: () => window.clearTimeout(id) };
    }
  }
  cancelLean() {
    this.leanWait?.cancel();
    this.leanWait = null;
  }
  /** Compila y enlaza la variante de siempre (sin el nacimiento). Si falla, se sigue con la otra. */
  buildLean() {
    this.leanTried = true;
    const gl = this.gl;
    if (!gl || gl.isContextLost() || this.lost || !this.linked || this.progs.lean || !this.progs.birth) {
      return;
    }
    const vs = this.compile(gl.VERTEX_SHADER, VERT);
    const fs = vs ? this.compile(gl.FRAGMENT_SHADER, this.variant(FRAG, false)) : null;
    const p = vs && fs ? gl.createProgram() : null;
    if (vs && fs && p) {
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.bindAttribLocation(p, 0, "aPos");
      gl.linkProgram(p);
    }
    for (const sh of [vs, fs]) {
      if (sh) {
        gl.deleteShader(sh);
      }
    }
    if (!p || !gl.getProgramParameter(p, gl.LINK_STATUS)) {
      if (p) {
        console.warn("[LoginSky] link:", gl.getProgramInfoLog(p));
        gl.deleteProgram(p);
      }
      return;
    }
    const loc = {};
    for (const name of UNIFORMS) {
      loc[name] = gl.getUniformLocation(p, name);
    }
    this.locs.set(p, loc);
    this.progs.lean = p;
  }
  dropProgram() {
    const gl = this.gl;
    this.cancelLean();
    this.leanTried = false;
    this.dropShaders();
    if (gl && !gl.isContextLost()) {
      for (const p of [this.progs.birth, this.progs.lean, this.progs.astro]) {
        if (p) {
          gl.deleteProgram(p);
        }
      }
      if (this.buf) {
        gl.deleteBuffer(this.buf);
      }
    }
    this.progs.birth = null;
    this.progs.lean = null;
    this.progs.astro = null;
    this.locs.clear();
    this.prog = null;
    this.buf = null;
    this.linked = false;
  }
  dropShaders() {
    const gl = this.gl;
    if (gl) {
      for (const s of this.pendingShaders) {
        gl.deleteShader(s);
      }
    }
    this.pendingShaders = [];
  }
  compile(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    if (!s) {
      return null;
    }
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!this.parallel && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn("[LoginSky] shader:", gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }
  // Escritorio: el logo y el título quedan sobre cielo tranquilo; la aurora entra por arriba,
  // cruza el hueco entre el título y la tarjeta y se aleja hacia el horizonte por la derecha.
  // Con los rectángulos reales (setZones) se acomoda a cualquier ancho y a cualquier idioma.
  computeLayout() {
    const w = this.cssW;
    const split = w >= 1024 && w / this.cssH >= 1;
    if (split) {
      const layout = {
        horizon: 0.34,
        reflection: 2.2,
        ribbonEntry: 0.2,
        vanishing: 1,
        curve: 1.25,
        rayHeight: 0.42,
        gain: 1,
        meteorMin: 0.84,
        clouds: 0
      };
      const { text, card } = this.zones;
      if (text && card) {
        layout.ribbonEntry = clamp((text.x0 + 0.12 * (card.x1 - text.x0)) / w, 0.05, 0.6);
        layout.vanishing = clamp((card.x1 + 0.5 * (w - card.x1)) / w, 0.8, 1.1);
      }
      return layout;
    }
    return {
      horizon: 0.3,
      reflection: 2.4,
      ribbonEntry: 0.3,
      vanishing: 1.08,
      curve: 0.85,
      rayHeight: 0.6,
      gain: 1.3,
      meteorMin: 0.91,
      clouds: 0
    };
  }
  toBuffer(b) {
    if (!b) {
      return [0, 0, 0, 0];
    }
    const s = this.canvas.width / this.cssW;
    return [b.x0 * s, (this.cssH - b.y1) * s, b.x1 * s, (this.cssH - b.y0) * s];
  }
  /** La astronomía de la fecha: cada ASTRO_REFRESH_MS o al pedir un fotograma concreto. */
  refreshAstro() {
    const now = this.now();
    const ms = now.getTime();
    if (!this.astro || Math.abs(ms - this.astroMs) >= ASTRO_REFRESH_MS) {
      this.astro = skyAstro(now);
      this.astroMs = ms;
    }
    return this.astro;
  }
  /** Dónde van la luna y la cruz: solo se recalcula si cambia algo (tamaño, zonas o el cielo). */
  refreshObjects(a, L) {
    const { moon, cross: cross2 } = a;
    const z = this.zones;
    const key = [
      this.cssW,
      this.cssH,
      L.horizon,
      JSON.stringify(z),
      moon.visible,
      moon.alt.toFixed(1),
      moon.az.toFixed(1),
      cross2.visible,
      cross2.pointersVisible,
      cross2.rotation.toFixed(3)
    ].join("|");
    if (key === this.objectsKey) {
      return this.objects;
    }
    this.objectsKey = key;
    const cs = Math.cos(cross2.rotation);
    const sn = Math.sin(cross2.rotation);
    this.objects = placeSkyObjects({
      width: this.cssW,
      height: this.cssH,
      horizon: L.horizon,
      text: z.text,
      card: z.card,
      panel: z.panel,
      moon: moon.visible ? { alt: moon.alt, az: moon.az } : null,
      cross: {
        offsets: CROSS_OFFSETS.map(([x, y]) => [x * cs - y * sn, x * sn + y * cs]),
        showCross: cross2.visible,
        showPointers: cross2.pointersVisible
      },
      mobile: this.isMobile
    });
    return this.objects;
  }
  draw() {
    const gl = this.gl;
    const L = this.layout;
    if (!gl || !this.prog || this.lost || !L) {
      return;
    }
    if (!this.linked && !this.finishLink(false)) {
      gl.clearColor(0.012, 0.035, 0.078, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return;
    }
    const a = this.refreshAstro();
    const fixed = this.fixedUniforms(a, this.refreshObjects(a, L), L);
    if (this.still) {
      const prog2 = this.mainFor(INTRO_DONE);
      gl.useProgram(prog2);
      const main2 = this.locs.get(prog2) ?? {};
      this.upload(main2, fixed);
      this.drawExposure(gl, main2, L, fixed);
      this.drawAstro(gl, L, fixed, EXPO_T0 + EXPO_WINDOW / 2, skyEnergyAt(EXPO_T0 + EXPO_WINDOW / 2, null), INTRO_DONE, null);
      this.notifyStorm(0);
      return;
    }
    const e = skyEnergyAt(this.time, this.boostStart, this.chargeSpans, this.quietSpans);
    const intro = skyIntroWith(this.time, e.advance, Math.max(e.charge, e.boost));
    const prog = this.mainFor(intro);
    gl.useProgram(prog);
    const main = this.locs.get(prog) ?? {};
    this.upload(main, fixed);
    this.setFrame(main, L, this.time, e, intro, fixed.gates, -1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const asp = this.canvas.width / this.canvas.height;
    const meteor = showerMeteorAt(this.time, fixed.showerRate * (1 - e.quiet), fixed.radiant, asp, L.meteorMin);
    this.drawAstro(gl, L, fixed, this.time, e, intro, meteor);
    this.notifyStorm(Math.min(1, e.level));
    if (introReachedCard(this.time, e.advance)) {
      this.reachCard();
    }
  }
  /** Los uniforms que no dependen del segundo: composición, zonas, paleta, luna y cruz. */
  fixedUniforms(a, o, L) {
    const s = this.canvas.width / this.cssW;
    const pal = a.fiestas ? this.fiestaPalette : this.palette;
    const sh = a.shower;
    const m = o.moon;
    const c = o.cross;
    const off = -1e4;
    return {
      vec: {
        uFrame: [this.canvas.width, this.canvas.height, this.scale || 1, L.horizon],
        uArc: [L.ribbonEntry, L.vanishing, L.curve, L.rayHeight],
        uText: this.toBuffer(this.zones.text),
        uCard: this.toBuffer(this.zones.card),
        uC0: [...pal[0], L.reflection],
        uC1: [...pal[1], a.fiestas ? 1 : 0],
        uC2: [...pal[2], 0],
        uC3: [...pal[3], 0],
        uMoon: [m ? m.x * s : off, m ? (this.cssH - m.y) * s : off, Math.cos(a.moon.phaseAngle * Math.PI / 180), a.moon.limbAngle],
        uCross: [c ? c.x * s : off, c ? (this.cssH - c.y) * s : off, a.cross.rotation, c ? c.scale : 0]
      },
      gates: [m ? 1 : 0, c?.cross ? 1 : 0, c?.pointers ? 1 : 0],
      rects: this.astroRects(o, s),
      radiant: sh ? radiantOnScreen(sh.radiantAlt, sh.radiantAz, this.canvas.width / this.canvas.height, L.horizon) : { x: 0, y: 0 },
      showerRate: sh?.rate ?? 0
    };
  }
  /**
   * Rectángulos del segundo paso (px del búfer, origen abajo a la izquierda): el de la luna con
   * su halo y el de la cruz con sus estrellas visibles. Fuera de ellos no se pinta nada.
   */
  astroRects(o, s) {
    const rects = [];
    const W = this.canvas.width;
    const H = this.canvas.height;
    const add = (x0, y0, x1, y1) => {
      const a = Math.max(0, Math.floor(x0 * s));
      const b = Math.max(0, Math.floor((this.cssH - y1) * s));
      const c2 = Math.min(W, Math.ceil(x1 * s));
      const d = Math.min(H, Math.ceil((this.cssH - y0) * s));
      if (c2 > a && d > b) {
        rects.push([a, b, c2 - a, d - b]);
      }
    };
    if (o.moon) {
      const r = MOON_RADIUS_CSS * MOON_REACH;
      add(o.moon.x - r, o.moon.y - r, o.moon.x + r, o.moon.y + r);
    }
    const c = o.cross;
    if (c && this.astro) {
      const { rotation } = this.astro.cross;
      const cs = Math.cos(rotation);
      const sn = Math.sin(rotation);
      const pts = CROSS_OFFSETS.filter((_, i) => i < CROSS_COUNT ? c.cross : c.pointers).map(([x, y]) => [
        c.x + (x * cs - y * sn) * c.scale,
        c.y - (x * sn + y * cs) * c.scale
      ]);
      const xs = pts.map((q) => q[0]);
      const ys = pts.map((q) => q[1]);
      add(Math.min(...xs) - STAR_REACH_CSS, Math.min(...ys) - STAR_REACH_CSS, Math.max(...xs) + STAR_REACH_CSS, Math.max(...ys) + STAR_REACH_CSS);
    }
    return rects;
  }
  /** El rectángulo (px del búfer) que recorre la fugaz de la lluvia, con su resplandor. */
  meteorRect(m) {
    const H = this.canvas.height;
    const x1 = m.x + Math.cos(m.angle) * m.len;
    const y1 = m.y + Math.sin(m.angle) * m.len;
    const pad = 8 * (this.scale || 1);
    const a = Math.max(0, Math.floor(Math.min(m.x, x1) * H - pad));
    const b = Math.max(0, Math.floor(Math.min(m.y, y1) * H - pad));
    const c = Math.min(this.canvas.width, Math.ceil(Math.max(m.x, x1) * H + pad));
    const d = Math.min(H, Math.ceil(Math.max(m.y, y1) * H + pad));
    return c > a && d > b ? [[a, b, c - a, d - b]] : [];
  }
  upload(loc, f) {
    const gl = this.gl;
    for (const [name, v] of Object.entries(f.vec)) {
      gl.uniform4f(loc[name] ?? null, ...v);
    }
  }
  /** Lo que cambia con el segundo del cielo: relojes, subtormenta, nacimiento y la lluvia. */
  setFrame(loc, L, t, e, intro, gates, shower) {
    const gl = this.gl;
    const timeA = t + STORM_SPEEDUP * e.area - QUIET_SLOW * e.quietArea;
    const calm = 1 - QUIET_DIM * e.quiet * (1 - Math.max(e.charge, e.boost));
    const clouds = L.clouds - BOOST_CLEAR * e.boost - CHARGE_CLEAR * e.charge;
    gl.uniform4f(loc.uClock ?? null, t % this.wrap, timeA % this.wrap, e.boost, e.chargeGlow);
    gl.uniform4f(loc.uShape ?? null, L.gain * calm, e.level, L.meteorMin, clouds);
    gl.uniform4f(loc.uIntro ?? null, ...intro);
    gl.uniform4f(loc.uGate ?? null, gates[0], gates[1], gates[2], shower);
  }
  /**
   * Segundo paso: la luna y la Cruz del Sur, con su propio programa y solo dentro de sus
   * rectángulos (scissor), mezclados sobre el cielo. Así el shader grande no carga con ellos.
   */
  drawAstro(gl, L, f, t, e, intro, meteor) {
    const astro = this.progs.astro;
    const rects = meteor ? [...f.rects, ...this.meteorRect(meteor)] : f.rects;
    if (!astro || !rects.length) {
      return;
    }
    const loc = this.locs.get(astro) ?? {};
    gl.useProgram(astro);
    this.upload(loc, f);
    this.setFrame(loc, L, t, e, intro, f.gates, meteor ? meteor.prog : -1);
    if (meteor) {
      gl.uniform4f(loc.uArc ?? null, meteor.x, meteor.y, meteor.angle, meteor.len);
    }
    gl.enable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const [x, y, w, h] of rects) {
      gl.scissor(x, y, w, h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
  }
  /**
   * Larga exposición para quien pide menos movimiento: EXPO_FRAMES fotos del cielo ya nacido
   * promediadas en el mismo búfer (media acumulada con mezcla). La aurora sale más suave, el mar
   * sedoso y las estrellas con estelas cortas. Se hace una vez: después no cuesta nada.
   */
  drawExposure(gl, loc, L, f) {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA);
    for (let i = 0; i < EXPO_FRAMES; i++) {
      const t = EXPO_T0 + i * EXPO_WINDOW / (EXPO_FRAMES - 1);
      gl.blendColor(0, 0, 0, 1 / (i + 1));
      this.setFrame(loc, L, t, skyEnergyAt(t, null), INTRO_DONE, f.gates, -1);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND);
  }
  notifyStorm(level) {
    if (this.opts.onStorm && stormNoticeDue(level, this.stormNotified)) {
      this.stormNotified = level;
      this.opts.onStorm(level);
    }
  }
  schedule() {
    if (!this.raf) {
      this.raf = requestAnimationFrame(this.loop);
    }
  }
  cancel() {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
    }
    this.raf = 0;
    this.lastTs = 0;
    this.lastDraw = 0;
    this.frameTimes.length = 0;
  }
  // Si el equipo no sostiene el ritmo durante ~45 fotogramas, baja la resolución un 15 %
  // (nunca la vuelve a subir: sin vaivenes). Una pantalla que va a 30 Hz fijos (modo ahorro)
  // da fotogramas lentos pero muy regulares: eso no es falta de potencia y no se toca.
  adapt(ms) {
    this.frameTimes.push(ms);
    if (this.frameTimes.length < 45) {
      return;
    }
    const n = this.frameTimes.length;
    const avg = this.frameTimes.reduce((a, b) => a + b, 0) / n;
    const sd = Math.sqrt(this.frameTimes.reduce((a, b) => a + (b - avg) * (b - avg), 0) / n);
    this.frameTimes.length = 0;
    const target = this.isMobile ? 1e3 / this.opts.mobileFps : 1e3 / 60;
    const steadyCap = sd < avg * 0.08 && Math.abs(avg - 1e3 / 30) < 2.5;
    if (avg > target * 1.35 && !steadyCap && this.quality > this.opts.minQuality) {
      this.quality = Math.max(this.opts.minQuality, this.quality * 0.85);
      this.resize();
    }
  }
};
export {
  ASTRO_REFRESH_MS,
  BOOST_CLEAR,
  BOOST_DECAY,
  BOOST_HOLD,
  BOOST_PEAK,
  BOOST_RISE,
  CHARGE_BREATH,
  CHARGE_CLEAR,
  CHARGE_DECAY,
  CHARGE_DEPTH,
  CHARGE_PEAK,
  CHARGE_RISE,
  CHARGE_SPEEDUP,
  EXPO_FRAMES,
  EXPO_T0,
  EXPO_WINDOW,
  FRAG,
  FRAG_ASTRO,
  LoginSky,
  QUIET_DIM,
  QUIET_FALL,
  QUIET_RISE,
  QUIET_SLOW,
  QUIET_STORM,
  SHOWER_SLOT,
  SKY_INTRO_MS,
  STORM_NOTIFY_STEP,
  chargeAt,
  chargesAt,
  pulseAt,
  quietAt,
  radiantOnScreen,
  showerMeteorAt,
  skyEnergyAt,
  stormAt,
  stormNoticeDue
};
