/*
 * CIELO DE AURORA (WebGL) — ARCHIVO GENERADO, NO SE EDITA A MANO.
 *
 * Sale del aplicativo VENDINGCOM (repositorio vendingcom-app, commit 14d936fb): es el mismo
 * motor que pinta el cielo del login real (src/app/features/auth/pages/login/login-sky.ts, con
 * sky-astro.ts, sky-intro.ts y sky-place.ts), empaquetado con esbuild. El código legible y sus
 * comentarios están allí; aquí va minificado, con los shaders sin comentarios y solo con lo que la
 * web importa (LoginSky y SKY_INTRO_MS). No arrastra Angular ni ninguna librería: solo WebGL 1
 * y matemática. Sin red, sin eval ni workers: cumple la CSP del sitio. Lo usan
 * assets/js/features/acceso.js (página Acceso) y assets/js/shared/site-sky.js (hero).
 *
 * Para regenerarlo, desde la carpeta de este sitio:
 *   node tools/generar-aurora-sky.mjs "<ruta de vendingcom-app>"
 * y se sube la marca de caché (?v=NN) en los import que lo cargan.
 */
var T=Math.PI/180,y=180/Math.PI,L=2451545,Ut=1495978707e-1,Gt=6378.14,f=e=>Math.sin(e*T),m=e=>Math.cos(e*T),S=e=>(e%360+360)%360,H=(e,t)=>e[0]*t[0]+e[1]*t[1]+e[2]*t[2],Wt=(e,t)=>[e[1]*t[2]-e[2]*t[1],e[2]*t[0]-e[0]*t[2],e[0]*t[1]-e[1]*t[0]],it=e=>{let t=Math.hypot(e[0],e[1],e[2])||1;return[e[0]/t,e[1]/t,e[2]/t]};function K(e){return e/864e5+24405875e-1}function $(e){let t=e-L,o=t/36525;return S(280.46061837+360.98564736629*t+387933e-9*o*o-o*o*o/3871e4)}function Vt(e){return 23.439-4e-7*(e-L)}function Bt(e){let t=e-L,o=280.46+.9856474*t,n=357.528+.9856003*t;return{lon:S(o+1.915*f(n)+.02*f(2*n)),lat:0,distAu:1.00014-.01671*m(n)-14e-5*m(2*n)}}function jt(e){let t=(e-L)/36525,o=218.32+481267.881*t+6.29*f(135+477198.87*t)-1.27*f(259.3-413335.36*t)+.66*f(235.7+890534.22*t)+.21*f(269.9+954397.74*t)-.19*f(357.5+35999.05*t)-.11*f(186.5+966404.03*t),n=5.13*f(93.3+483202.02*t)+.28*f(228.2+960400.89*t)-.28*f(318.3+6003.15*t)-.17*f(217.6-407332.21*t),s=.9508+.0518*m(135+477198.87*t)+.0095*m(259.3-413335.36*t)+.0078*m(235.7+890534.22*t)+.0028*m(269.9+954397.74*t);return{lon:S(o),lat:n,parallax:s}}function F(e,t){let o=Math.atan2(f(e.lon)*m(t)-Math.tan(e.lat*T)*f(t),m(e.lon))*y,n=Math.asin(f(e.lat)*m(t)+m(e.lat)*f(t)*f(e.lon))*y;return{ra:S(o),dec:n}}function lt(e,t){let o=(t-L)/365.25,n=.0128123,s=.0055675;return{ra:S(e.ra+(n+s*f(e.ra)*Math.tan(e.dec*T))*o),dec:e.dec+s*m(e.ra)*o}}function Xt(e){return[m(e.dec)*m(e.ra),m(e.dec)*f(e.ra),f(e.dec)]}function N(e,t,o){let n=t-e.ra,s=-m(e.dec)*f(n),a=m(o)*f(e.dec)-f(o)*m(e.dec)*m(n),r=f(o)*f(e.dec)+m(o)*m(e.dec)*m(n);return{alt:Math.asin(Math.max(-1,Math.min(1,r)))*y,az:S(Math.atan2(s,a)*y),v:[s,a,r]}}var ct=[0,0,1],Yt=[0,0,1];function Q(e,t,o,n=!0){let s=H(o,t),a=it([o[0]-s*t[0],o[1]-s*t[1],o[2]-s*t[2]]),r=Wt(t,a),i=n?H(e,t)*T:1;return[H(e,r)/i,H(e,a)/i]}var Kt=.46,$t=.92;function D(e,t){let o=m(e)*f(t);return{x:.5-Kt*o,y:Math.max(0,Math.min(90,e))/90*$t}}function Qt(e,t,o){let n=K(e.getTime()),s=Vt(n),a=Bt(n),r=jt(n),i=$(n)+o;return{jd:n,lst:i,sun:a,moon:r,sunH:N(F(a,s),i,t),moonEq:F(r,s),sunEq:F(a,s),moonH:N(F(r,s),i,t)}}function Jt(e,t=-12.046,o=-77.043){let{sun:n,moon:s,sunH:a,moonH:r}=Qt(e,t,o),i=Math.acos(m(s.lat)*m(s.lon-n.lon)),l=n.distAu*Ut,c=Gt/f(s.parallax),u=Math.atan2(l*Math.sin(i),c-l*Math.cos(i))*y,[p,d]=Q(a.v,r.v,ct,!1);return{phase:S(s.lon-n.lon)/360,illumination:(1+m(u))/2,phaseAngle:u,alt:r.alt-s.parallax*m(r.alt),az:r.az,visible:r.alt>.7275*s.parallax-.5667,limbAngle:Math.atan2(d,p)}}var at=[.74,.84,1],_=[{name:"Acrux",ra:186.6496,dec:-63.0991,mag:.76,rgb:at},{name:"Mimosa",ra:191.9304,dec:-59.6888,mag:1.25,rgb:at},{name:"Gacrux",ra:187.7915,dec:-57.1132,mag:1.64,rgb:[1,.66,.4]},{name:"Imai",ra:183.7863,dec:-58.7489,mag:2.79,rgb:[.78,.87,1]},{name:"Rigil Kentaurus",ra:219.9021,dec:-60.834,mag:-.27,rgb:[1,.94,.84]},{name:"Hadar",ra:210.9559,dec:-60.373,mag:.61,rgb:[.76,.85,1]}],g=4;function ut(e){let t=e.slice(0,g).reduce((o,n)=>[o[0]+n[0],o[1]+n[1],o[2]+n[2]],[0,0,0]);return it(t)}function q(){let e=_.map(Xt),t=ut(e);return e.map(o=>Q(o,t,Yt))}function Zt(e,t=-12.046,o=-77.043){let n=K(e.getTime()),s=$(n)+o,a=_.map(h=>N(lt(h,n),s,t)),r=ut(a.map(h=>h.v)),i=a.map(h=>Q(h.v,r,ct)),l=q(),[c,u]=[0,2],p=[i[u][0]-i[c][0],i[u][1]-i[c][1]],d=[l[u][0]-l[c][0],l[u][1]-l[c][1]],b=a.map(h=>h.alt);return{visible:b.slice(0,g).every(h=>h>0),pointersVisible:b.slice(g).every(h=>h>0),angleDeg:Math.atan2(p[0],p[1])*y,rotation:Math.atan2(p[1],p[0])-Math.atan2(d[1],d[0]),alt:Math.asin(r[2])*y,view:i,alts:b}}var te=[{id:"eta-aquariids",start:[4,19],peak:[5,6],end:[5,28],ra:338,dec:-1,peakRate:.8,decay:.06},{id:"delta-aquariids",start:[7,12],peak:[7,30],end:[8,23],ra:340,dec:-16,peakRate:.6,decay:.06},{id:"orionids",start:[10,2],peak:[10,21],end:[11,7],ra:95,dec:16,peakRate:.6,decay:.09},{id:"leonids",start:[11,6],peak:[11,17],end:[11,30],ra:152,dec:22,peakRate:.5,decay:.15},{id:"geminids",start:[12,4],peak:[12,14],end:[12,20],ra:112,dec:33,peakRate:.9,decay:.2}],rt=864e5;function ht(e){return new Date(e.getTime()+-5*36e5)}function ee(e,t=0,o=-12.046,n=-77.043){let s=ht(e),a=s.getUTCFullYear(),r=s.getTime(),i=null,l=0;for(let c of te){let u=Date.UTC(a,c.start[0]-1,c.start[1]),p=Date.UTC(a,c.end[0]-1,c.end[1])+rt;if(r<u||r>=p)continue;let d=Math.abs(r-Date.UTC(a,c.peak[0]-1,c.peak[1],12))/rt,b=Math.max(.15,Math.pow(10,-c.decay*d));if(c.peakRate*b<=l)continue;l=c.peakRate*b;let h=K(e.getTime()),x=N(lt(c,h),$(h)+n,o);i={id:c.id,activity:b,radiantAlt:x.alt,radiantAz:x.az,rate:c.peakRate*b*Math.max(0,f(x.alt))*(1-.5*Math.max(0,Math.min(1,t)))}}return i}function oe(e){let t=ht(e),o=t.getUTCFullYear(),n=t.getTime();return n>=Date.UTC(o,6,27,18)&&n<Date.UTC(o,6,30)}function J(e){let t=Jt(e),o=t.visible?t.illumination:0;return{moon:t,cross:Zt(e),shower:ee(e,o),fiestas:oe(e)}}function pt(e){let t=J(e);return{moonPhase:t.moon.phase,moonIllumination:t.moon.illumination,moonVisible:t.moon.visible,crossVisible:t.cross.visible,crossAngleDeg:t.cross.angleDeg,shower:t.shower?.id??null,fiestasPatrias:t.fiestas}}var mt=2200;var G=[1,1,1,1],dt=e=>Math.min(1,Math.max(0,e)),ft=e=>e*e*(3-2*e),U=(e,t,o)=>dt((e-t)/(o-t));function ne(e){return[U(e,.05,.85),ft(U(e,.25,1.25)),U(e,.45,1.75),ft(U(e,.55,2200/1e3))]}function bt(e,t,o){let[n,s,a,r]=ne(e+3*t),i=dt(o);return[Math.max(n,i),Math.max(s,i),Math.max(a,i),Math.max(r,i)]}function xt(e,t){return e+3*t>=1300/1e3}function W(e,t){return{x0:e.x0-t,y0:e.y0-t,x1:e.x1+t,y1:e.y1+t}}function vt(e,t,o){let{sky:n,avoid:s}=e;for(let a of e.points){let r=t+a.x,i=o+a.y;if(r-a.r<n.x0||r+a.r>n.x1||i-a.r<n.y0||i+a.r>n.y1)return!1;for(let l of s){let c=Math.max(l.x0-r,0,r-l.x1),u=Math.max(l.y0-i,0,i-l.y1);if(c*c+u*u<a.r*a.r)return!1}}return!0}function yt(e){let{want:t,sky:o}=e;if(vt(e,t.x,t.y))return{x:t.x,y:t.y};let n=Math.max(2,e.step??8),s=null,a=1/0,r=Math.floor((o.x0-t.x)/n),i=Math.ceil((o.x1-t.x)/n),l=Math.floor((o.y0-t.y)/n),c=Math.ceil((o.y1-t.y)/n);for(let u=l;u<=c;u++)for(let p=r;p<=i;p++){let d=p*p+u*u;if(d>=a)continue;let b=t.x+p*n,h=t.y+u*n;vt(e,b,h)&&(s={x:b,y:h},a=d)}return s}var O=14,se=6.5,ae=4.5,re=[1,.8,.65],ie=28,gt=22,le=30,ce=9;function St(e){let t=e.width,o=e.height,n=o*(1-e.horizon),s={x0:10,y0:10,x1:t-10,y1:n-Math.max(28,o*.06)},a=[];e.text&&a.push(W(e.text,ie)),e.card&&a.push(W(e.card,gt)),e.panel&&a.push(W(e.panel,gt));let r=null;if(e.moon){let i=D(e.moon.alt,e.moon.az),l={x:i.x*t,y:o*(1-(e.horizon+(1-e.horizon)*i.y))};r=yt({sky:s,avoid:a,points:[{x:0,y:0,r:O+10}],want:l})}return r&&a.push(W({x0:r.x,y0:r.y,x1:r.x,y1:r.y},O+le)),{moon:r,cross:ue(e,s,a)}}function ue(e,t,o){let{offsets:n,showCross:s,showPointers:a}=e.cross,r=s&&a?[[!0,!0],[!0,!1]]:[[s,a]],i=e.mobile?ae:se,{text:l,card:c}=e,p=!!l&&!!c&&c.x0>l.x1&&c?{x:(c.x0+e.width)/2,y:e.height*.1}:{x:e.width/2,y:e.height*.12};for(let[d,b]of r){if(!d&&!b)continue;let h=n.filter((x,k)=>k<g?d:b);for(let x of re){let k=i*x,R=h.map(([w,E])=>({x:w*k,y:-E*k,r:ce})),Dt=R.reduce((w,E)=>w+E.x,0)/R.length,qt=R.reduce((w,E)=>w+E.y,0)/R.length,Y=yt({sky:t,avoid:o,points:R,want:{x:p.x-Dt,y:p.y-qt}});if(Y)return{x:Y.x,y:Y.y,scale:k,cross:d,pointers:b}}}return null}var Mt=`
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`,C=8,V=2.6,A=3.2,pe=.7*Math.PI/180,Z=pe/A,v=e=>e.toFixed(5),At=2.6,Ot=8,z=30,fe=q().map(([e,t],o)=>{let n=_[o],s=.55+.45*Math.sqrt(Math.pow(10,-.4*(n.mag-1)));return`${o?"  else ":"  "}if (i == ${o}) { o = vec2(${v(e)}, ${v(t)}); rgb = vec3(${n.rgb.map(v).join(", ")}); k = ${v(s)}; }`}).join(`
`),It="#define uExpo      0.0",me="#define uExpo      1.0",Pt="#define BIRTH",de="// (ya nacido)",zt=`
precision highp float;
uniform vec4  uFrame;
uniform vec4  uClock;
uniform vec4  uArc;
uniform vec4  uShape;
uniform vec4  uText;
uniform vec4  uCard;
uniform vec4  uC0;
uniform vec4  uC1;
uniform vec4  uC2;
uniform vec4  uC3;
${Pt}
#ifdef BIRTH
uniform vec4  uIntro;
#else
#define uIntro vec4(1.0)
#endif
uniform vec4  uMoon;
uniform vec4  uCross;
uniform vec4  uGate;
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
${It}
const vec3 NAVY0 = vec3(0.012, 0.035, 0.078);
const vec3 NAVY1 = vec3(0.024, 0.086, 0.176);
const vec3 NAVY2 = vec3(0.031, 0.141, 0.290);
const vec3 FIESTA_RED = vec3(1.25, 0.11, 0.17);
const float FOC = 1.15;
const float Y0 = 0.10;
const float MOON_R = ${v(O)};
const float MOON_REACH = ${v(Ot)};
const float POLE_H = ${v(Math.abs(-12.046)/90*.92)};
const float STAR_REACH = ${v(z)};
const float EXPO_N = ${v(C)};
const float EXPO_OMEGA = ${v(Z)};
const float EXPO_STEP = ${v(Z*A/(C-1))};
const float EXPO_TMID = ${v(V+A/2)};
const float EXPO_SPAN = ${v(Z*A*C/(C-1))};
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
float rmask(vec2 fc, vec4 r, float fe) {
if (r.z <= r.x) return 0.0;
vec2 c = 0.5 * (r.xy + r.zw);
vec2 hs = 0.5 * (r.zw - r.xy);
vec2 q = abs(fc - c) - hs;
float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
return 1.0 - smoothstep(-fe * 0.35, fe, d);
}
vec2 skyPole(float asp) { return vec2(0.5 * asp, uHz + (1.0 - uHz) * POLE_H); }
vec2 turn(vec2 q, vec2 c, float a) {
float cs = cos(a), sn = sin(a);
vec2 d = q - c;
return c + vec2(cs * d.x - sn * d.y, sn * d.x + cs * d.y);
}
float trail(vec2 q, vec2 s, vec2 pole, float ang, out float len) {
vec2 seg = vec2(s.y - pole.y, pole.x - s.x) * ang;
len = length(seg);
vec2 a = q - s;
float h = clamp(dot(a, seg) / max(dot(seg, seg), 1e-9), 0.0, 1.0);
return length(a - seg * h);
}
vec3 streak(vec2 p, vec2 start, vec2 dir, float prog, float len, float px) {
vec2 head = start + dir * prog * len;
vec2 ap = p - head;
float along = dot(ap, -dir);
float perp = length(ap + dir * along);
float tail = max(0.6 * len * smoothstep(0.0, 0.35, prog), px);
float inTail = smoothstep(-px * 2.0, 0.0, along) * (1.0 - smoothstep(0.0, tail, along));
float w = exp(-perp * perp / (px * px * 1.6));
float fade = sin(prog * 3.14159);
float core = exp(-dot(ap, ap) / (px * px * 6.0));
return mix(vec3(0.9, 0.97, 1.0), C2, 0.25) * (w * inTail * (0.4 + 0.6 * exp(-max(along, 0.0) / tail * 2.0)) + core) * fade * 1.8;
}
`,Ht=`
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
float scud(vec2 p, float t, float asp) {
vec2 q = vec2(p.x - 0.5 * asp, p.y - uHz);
float y = max(q.y, 0.0);
float yy = y + Y0;
vec2 c = vec2(q.x, FOC) * 0.48 / yy + vec2(0.10, 0.42) * t + vec2(13.1, 7.7);
float fp = 0.48 * FOC / (yy * yy * uRes.y);
float m = fbmL(c, fp, 4.0);
return smoothstep(0.60, 0.76, m) * smoothstep(0.12, 0.32, y);
}
`,be=`
#define uMeteor uArc
vec3 moon(vec2 fc, out float mask, out vec3 halo) {
mask = 0.0;
halo = vec3(0.0);
float R = MOON_R * uScale;
vec2 d = fc - uMoon.xy;
float r = length(d);
vec3 res = vec3(0.0);
if (r < MOON_REACH * R) {
float gate = uGate.x * smoothstep(0.2, 0.8, uIntro.z);
float k = 0.5 + 0.5 * uMoon.z;
vec3 tint = vec3(1.0, 0.96, 0.88);
halo = tint * gate * k * (0.26 * exp(-max(r - R, 0.0) / (0.9 * R)) + 0.07 * k * exp(-r / (3.0 * R))) * (1.0 - smoothstep(0.7 * MOON_REACH * R, MOON_REACH * R, r));
if (r <= R + 2.0 * uScale) {
vec2 q = d / R;
vec2 L = vec2(cos(uMoon.w), sin(uMoon.w));
float e = 2.0 * uScale / R;
vec2 qn = q * min(1.0, (1.0 - 1.5 * e) / max(length(q), 1e-4));
float x = dot(qn, L);
float y = dot(qn, vec2(-L.y, L.x));
float lit = smoothstep(-e, e, x + uMoon.z * sqrt(max(1.0 - y * y, 0.0)));
float disk = 1.0 - smoothstep(R - 0.8 * uScale, R + 0.8 * uScale, r);
float limb = 0.78 + 0.22 * sqrt(max(1.0 - dot(q, q), 0.0));
float mare = 0.86 + 0.14 * smoothstep(0.3, 0.7, vnoise(q * 2.2 + 3.7));
vec3 earth = vec3(0.045, 0.06, 0.09) * (1.0 - k);
mask = disk * gate * mix(0.4, 1.0, lit);
res = (tint * 1.2 * limb * mare * lit + earth * (1.0 - lit)) * disk * gate;
halo *= 1.0 - disk;
}
}
return res;
}
vec3 xstar(vec2 fc, vec2 s, vec3 rgb, float k, vec2 pole) {
float rad = max((1.1 + 0.6 * k) * uScale, 1.3);
float gain = 1.0;
float d;
if (uExpo > 0.5) {
float len;
d = trail(fc, turn(s, pole, 0.5 * EXPO_SPAN), pole, EXPO_SPAN, len);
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
void crossStar(int i, out vec2 o, out vec3 rgb, out float k) {
o = vec2(0.0);
rgb = vec3(1.0);
k = 1.0;
${fe}
}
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
for (int i = 0; i < ${_.length}; i++) {
float gate = i < ${g} ? gc : gp;
vec2 o;
vec3 rgb;
float k;
crossStar(i, o, rgb, k);
vec2 s = uCross.xy + R * o * deg;
vec2 ds = fc - s;
if (gate > 0.0 && dot(ds, ds) < STAR_REACH * STAR_REACH * uScale * uScale) acc += xstar(fc, s, rgb, k, pole) * gate;
}
}
return acc;
}
`,tt=`${zt}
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
vec3 sheet(vec2 p, float X, float F, float b, float t, float hgt, float rayF, float seed, float hueUp, float lipK, float blur, float detail) {
float d = p.y - b;
float px = 1.0 / uRes.y;
float lipW = max(0.075 * hgt, 1.5 * px);
vec3 res = vec3(0.0);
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
float sX = 0.25 + mod(t * 0.36 + seed * 1.7, 6.2);
fade *= 1.0 + 0.9 * exp(-pow((X - sX) / (0.10 + 0.12 * sX), 2.0));
fade *= unroll;
float gy = p.y - b - 0.12 * H;
glow = mix(C1, C2, smoothstep(-0.1, 0.4, gy) * 0.8) * exp(-abs(gy) / (0.6 * H + 0.05)) * fade;
wide = mix(C1, C2, 0.5) * exp(-abs(gy) / (1.8 * H + 0.22)) * fade;
float dn = b - p.y;
vec3 under = mix(C0, C1, 0.55) * exp(-max(dn, 0.0) / (0.30 * H + 0.025)) * step(0.0, dn) * 0.16 * fade;
glow += under * 0.6;
float lipFar = mix(0.25, 1.0, smoothstep(0.04, 0.45, fr));
float F = u * asp * 2.2 + X * 0.5;
return sheet(p, X, F, b, t, H, rayF, seed, hueUp, lipK * lipFar * (1.0 + 0.8 * storm), blur, detail) * fade + under;
}
float unrollAt(vec2 p, float asp, float uTop) {
float fr = ribbonFrac(p.x / asp, uTop);
float U = uIntro.w * 1.75 - 0.03;
float fu = (fr - U) / 0.06;
return 1.0 - smoothstep(U - 0.12, U + 0.02, fr) + 0.9 * exp(-fu * fu) * smoothstep(0.0, 0.05, uIntro.w) * (1.0 - uIntro.w);
}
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
float vp = uArc.y * asp;
a += mix(C1, C0, 0.3) * 0.10 * exp(-length((p - vec2(vp, uHz)) * vec2(0.9, 5.0)) / 0.18) * uIntro.x * (1.0 + 2.5 * (1.0 - uIntro.w));
light = (g1 * 0.11 + g2 * 0.08 + w1 * 0.028 + w2 * 0.018) * gain;
return a * gain;
}
vec3 starCell(vec2 g, vec2 id, float fl, float sc, float px, float t, vec2 poleC, float moonLight) {
float pr = hash12(id + fl * 41.3);
vec3 res = vec3(0.0);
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
vec2 q = p;
if (uExpo > 0.5) q = turn(p, pole, EXPO_OMEGA * (t - EXPO_TMID));
for (int L = 0; L < 2; L++) {
float fl = float(L);
float sc = uRes.y / max(uScale, 0.3) / mix(14.0, 30.0, fl);
vec2 g = q * sc + fl * 13.7;
vec2 id = floor(g);
vec2 poleC = pole * sc + fl * 13.7;
acc += starCell(g, id, fl, sc, px, t, poleC, moonLight);
if (uExpo > 0.5) {
vec2 back = g + vec2(poleC.y - g.y, g.x - poleC.x) * EXPO_STEP;
vec2 id2 = floor(back);
if (id2 != id) acc += starCell(g, id2, fl, sc, px, t, poleC, moonLight);
}
}
return acc;
}
float starsBirth(vec2 p, float asp) {
vec2 vp = vec2(uArc.y * asp, uHz);
float dl = 0.5 * clamp(length(p - vp) / (0.85 * asp), 0.0, 1.0) + 0.42 * vnoise(p * uRes.y / max(uScale, 0.3) / 22.0);
float f = (uIntro.z - dl - 0.05) / 0.035;
return smoothstep(dl, dl + 0.06, uIntro.z) * (1.0 + 1.6 * exp(-f * f) * (1.0 - uIntro.z));
}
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
${Ht}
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
float ml = uGate.x * smoothstep(0.0, 0.9, uMoon.z);
if (ml > 0.0) {
float off = p.x + g.x * 2.2 - uMoon.x / uRes.y;
float wd = 0.010 + 0.09 * depth;
float path = exp(-off * off / (wd * wd));
float facet = smoothstep(0.004, 0.035, g.y + 0.012 * sin(w.x * 9.0 + w.y * 2.0 + t * 1.7));
col += vec3(1.0, 0.95, 0.86) * ml * path * (0.03 + 0.5 * facet) * smoothstep(0.0, 0.05, depth) * smoothstep(0.2, 0.8, uIntro.z);
}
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
float hl = abs(p.y - uHz);
vec3 neon = mix(C1, C2, 0.4);
vec3 line = neon * (0.20 * exp(-hl * 600.0) + 0.05 * exp(-hl * 90.0)) * (1.0 + uShape.y);
if (uIntro.x < 1.0) {
float vpx = uArc.y * asp;
float reach = max(vpx, asp - vpx) + 0.02;
float dn = abs(p.x - vpx) / reach;
float F = uIntro.x * 1.04;
line *= (1.0 - smoothstep(F - 0.05, F, dn)) * (1.0 + 3.0 * exp(-max(F - dn, 0.0) / 0.12) * (1.0 - uIntro.x));
float spk = smoothstep(0.0, 0.03, uIntro.x) * (1.0 - uIntro.x);
float la = length((p - vec2(vpx - F * reach, uHz)) * vec2(1.0, 2.2));
float lb = length((p - vec2(vpx + F * reach, uHz)) * vec2(1.0, 2.2));
col += mix(neon, vec3(1.0), 0.6) * spk * (0.9 * (exp(-la / 0.012) + exp(-lb / 0.012)) + 0.2 * (exp(-la / 0.05) + exp(-lb / 0.05)));
}
col += line;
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
float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
float k = 0.045;
float knee = lum > k ? k + (lum - k) / (1.0 + (lum - k) * 10.0) : lum;
col *= mix(1.0, knee / max(lum, 1e-4), quiet);
col = mix(col, col * 0.85, card * 0.3);
col += (hash12(frag + fract(uTime) * 91.7) - 0.5) / 255.0;
gl_FragColor = vec4(col, 1.0);
}
`,xe=`${zt}
${Ht}
${be}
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
if (uGate.w >= 0.0 && uExpo < 0.5) {
xs += streak(p, uMeteor.xy, vec2(cos(uMeteor.z), sin(uMeteor.z)), uGate.w, uMeteor.w, 1.0 / uRes.y) * 0.85 * (1.0 - rmask(frag, uText, 80.0 * uScale));
}
if (mmask + dot(halo + xs, vec3(1.0)) > 0.0) {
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
`,et={pacifico:["#8cc63f","#39d6cf","#2bb7ff","#1f86ff"],amazonia:["#bef264","#4ade80","#22c55e","#15803d"],chicha:["#f0abfc","#c084fc","#8b5cf6","#6d28d9"],paracas:["#fde047","#fb923c","#f97316","#c2410c"],titicaca:["#99f6e4","#22d3ee","#06b6d4","#0e7490"],buganvilla:["#fbcfe8","#f472b6","#ec4899","#be185d"]},ve=["#f1f5f9","#d9e1ea","#b9c5d3","#8796a8"],ge={maxDpr:1.5,maxPixels:32e5,mobileBreakpoint:768,mobileScale:.5,mobileFps:30,minQuality:.55,staticTime:5},ye=1.4,Se=2.2,Me=3.2,Ae=6,Ce=1.2,ke=.35,Re=.3,we=.33,Ee=1.4,Te=.15,I=1.2,B=.75,Le=2.4,_e=.35,Ct=.35,kt=.6,Oe=.08,P=1.2,Rt=1.6,Ie=.25,Pe=.45,ze=.8,He=.03,wt=2e4,Fe=2e3,Ne=300,De=2e3,Et=["pointerdown","keydown","click","wheel","touchstart","focusin"],j=e=>e*e*(3-2*e),X=e=>e*e*e-e*e*e*e/2;function Ft(e,t,o,n){if(e<=0)return{level:0,area:0};if(e<t){let a=e/t;return{level:j(a),area:t*X(a)}}if(e<t+o)return{level:1,area:t/2+(e-t)};let s=Math.exp(-(e-t-o)/n);return{level:s<.01?0:s,area:t/2+o+n*(e>t+o+6*n?1:1-s)}}function qe(e){let t=Math.sin(e*12.9898+4.1)*43758.5453;return 20+8*(t-Math.floor(t))}function Ue(e){let t=0,o=0,n=Ae;for(let s=0;n<=e;s++){let a=Ft(e-n,ye,Se,Me);t=Math.max(t,a.level),o+=a.area,n+=qe(s)}return{level:t,area:o}}function Ge(e,t){if(!t||e<=t.start)return{level:0,area:0,ramp:0};let o=Math.min(e,t.end??e)-t.start,n=Math.min(1,o/I),s=j(n),a=o<I?I*X(n):I/2+(o-I),r=1-_e*(.5+.5*Math.cos(2*Math.PI*o/Le)),i=B*s*r,l=kt*B*a,c=s;if(t.end!==null&&e>t.end){let u=Math.exp(-(e-t.end)/Ct);i=u<.01?0:i*u,c=u<.01?0:s*u,l+=kt*B*s*Ct*(1-u)}return{level:i,area:l,ramp:c}}function We(e,t){let o=0,n=0,s=0;for(let a of t){let r=Ge(e,a);o=Math.max(o,r.level),n+=r.area,s=Math.max(s,r.ramp)}return{level:o,area:n,ramp:s}}function Ve(e,t,o){let n=r=>{let i=Math.min(1,r/P),l=r<P?P*X(i):P/2+(r-P);return{level:o+(1-o)*j(i),area:o*r+(1-o)*l}};if(t===null||e<=t)return n(Math.max(0,e));let s=n(Math.max(0,t)),a=Math.min(1,(e-t)/Rt);return{level:s.level*(1-j(a)),area:s.area+s.level*Rt*(a-X(a))}}function Nt(e,t){let o=0,n=0;for(let s=0;s<t.length;s++){let a=t[s];if(e<=a.start)break;let r=Math.min(e,t[s+1]?.start??1/0),i=Ve(r-a.start,a.end===null?null:a.end-a.start,a.from);n+=i.area,o=i.level}return{level:o,area:n}}function ot(e,t,o=[],n=[]){let s=Nt(e,n),a=Ue(e-s.area),r=We(e,o),i=t===null?{level:0,area:0}:Ft(e-t,ke,Re,we);return{level:Math.max(a.level*(1-ze*s.level),Ee*i.level,r.level),area:a.area+i.area+r.area,boost:i.level,charge:r.ramp,chargeGlow:r.level/B,quiet:s.level,quietArea:s.area,advance:i.area+r.area}}function Be(e,t){return Math.abs(e-t)>He||e===0&&t!==0}var M=(e,t)=>{let o=Math.sin(e*12.9898+t*78.233)*43758.5453;return o-Math.floor(o)};function je(e,t,o,n,s){let a=Math.floor(e/At);if(t<=0||M(a,1)>=t)return null;let r=.5+.4*M(a,2),i=e-a*At-.3-1.2*M(a,3);if(i<0||i>r)return null;let l=(.12+.76*M(a,4))*n,c=s-.04+(.97-s+.04)*M(a,5),u=Math.hypot(l-o.x,c-o.y);return{prog:i/r,x:l,y:c,angle:Math.atan2(c-o.y,l-o.x)+(M(a,6)-.5)*.12,len:(.2+.1*M(a,7))*Math.min(1,Math.max(.3,u/.35))}}function Xe(e,t,o,n){let s=D(e,t);return{x:s.x*o,y:n+(1-n)*s.y}}function nt(e){let t=parseInt(e.slice(1),16);return[(t>>16&255)/255,(t>>8&255)/255,(t&255)/255]}var Tt=(e,t,o)=>Math.min(o,Math.max(t,e)),Ye=()=>{let e=typeof document>"u"?null:document.activeElement;return e instanceof HTMLInputElement||e instanceof HTMLTextAreaElement||e instanceof HTMLElement&&e.isContentEditable},Lt=q(),_t=["uFrame","uClock","uArc","uShape","uText","uCard","uC0","uC1","uC2","uC3","uIntro","uMoon","uCross","uGate"],st=class{constructor(t,o={}){this.canvas=t;this.gl=null;this.prog=null;this.buf=null;this.progs={birth:null,lean:null,astro:null};this.locs=new Map;this.parallel=null;this.linked=!1;this.pendingShaders=[];this.expo=!1;this.highp=!0;this.leanWait=null;this.leanTried=!1;this.lastInput=-1/0;this.raf=0;this.running=!1;this.still=!1;this.lost=!1;this.time=0;this.lastTs=0;this.lastDraw=0;this.quality=1;this.scale=1;this.frameTimes=[];this.isMobile=!1;this.wrap=3600;this.cssW=1;this.cssH=1;this.layout=null;this.zones={text:null,card:null,panel:null};this.palette=et.pacifico.map(nt);this.fiestaPalette=ve.map(nt);this.ro=null;this.motionQuery=null;this.boostStart=null;this.chargeSpans=[];this.quietSpans=[];this.stormNotified=0;this.introNotified=!1;this.astro=null;this.astroMs=0;this.objects={moon:null,cross:null};this.objectsKey="";this.onResize=()=>this.resize();this.onInput=()=>{this.lastInput=performance.now()};this.onVisibility=()=>{document.hidden?this.cancel():this.running&&(!this.still||!this.linked?this.schedule():this.onStillTick())};this.onStillTick=()=>{if(document.hidden||!this.still||!this.linked||!this.layout)return;let t=this.astro,o=this.refreshAstro();if(o===t)return;let n=this.objects;(this.refreshObjects(o,this.layout)!==n||o.fiestas!==t?.fiestas)&&this.draw()};this.onMotionChange=()=>{if(this.applyMotionPreference(),this.syncStillTimer(),this.prog&&this.expo!==this.still){if(this.dropProgram(),!this.setup()){this.opts.onActiveChange?.(!1);return}this.resize()}this.still?(this.cancel(),this.linked?this.draw():this.running&&!document.hidden&&this.schedule()):this.running&&!document.hidden&&this.schedule()};this.onLost=t=>{t.preventDefault(),this.lost=!0,this.cancel(),this.notifyStorm(0),this.opts.onActiveChange?.(!1)};this.onRestored=()=>{this.lost=!1,this.cancelLean(),this.leanTried=!1,this.prog=null,this.progs.birth=null,this.progs.lean=null,this.progs.astro=null,this.locs.clear(),this.buf=null,this.linked=!1,this.pendingShaders=[],this.setup()&&(this.opts.onActiveChange?.(!0),this.resize(),this.running&&(!this.still||!this.linked)&&!document.hidden&&this.schedule())};this.loop=t=>{if(this.raf=0,!this.running||document.hidden||this.lost)return;if(!this.linked){this.finishLink(!1)?(this.lastTs=0,this.lastDraw=0,this.draw(),this.still||this.schedule()):this.prog&&this.schedule();return}if(this.still)return;this.schedule();let o=this.isMobile?1e3/this.opts.mobileFps-2:0;if(this.lastDraw&&t-this.lastDraw<o)return;let n=this.lastTs?Math.min((t-this.lastTs)/1e3,.1):0;this.lastTs=t,this.lastDraw&&this.adapt(t-this.lastDraw),this.lastDraw=t,this.time+=n,this.draw()};this.opts={...ge,...o}}start(){if(!this.motionQuery&&typeof matchMedia=="function"&&(this.motionQuery=matchMedia("(prefers-reduced-motion: reduce)")),this.applyMotionPreference(),!this.ensure())return this.reachCard(),!1;if(this.running)return!0;this.running=!0,typeof ResizeObserver=="function"?(this.ro=new ResizeObserver(this.onResize),this.ro.observe(this.canvas)):window.addEventListener("resize",this.onResize,{passive:!0}),document.addEventListener("visibilitychange",this.onVisibility);for(let t of Et)document.addEventListener(t,this.onInput,{capture:!0,passive:!0});return this.motionQuery?.addEventListener("change",this.onMotionChange),this.resize(),!document.hidden&&(!this.still||!this.linked)&&this.schedule(),this.syncStillTimer(),!0}stop(){this.running=!1,this.cancel(),this.syncStillTimer(),this.cancelLean(),this.ro?.disconnect(),this.ro=null,window.removeEventListener("resize",this.onResize),document.removeEventListener("visibilitychange",this.onVisibility);for(let t of Et)document.removeEventListener(t,this.onInput,{capture:!0});this.motionQuery?.removeEventListener("change",this.onMotionChange),this.motionQuery=null}renderAt(t){return!this.ensure()||!this.finishLink(!0)?!1:(this.time=t,this.astro=null,this.resize(),!0)}resize(){if(!this.gl||!this.prog)return;let t=this.canvas;this.cssW=t.clientWidth||window.innerWidth,this.cssH=t.clientHeight||window.innerHeight,this.isMobile=this.cssW<this.opts.mobileBreakpoint;let n=Math.min(window.devicePixelRatio||1,this.opts.maxDpr)*(this.isMobile?this.opts.mobileScale:1)*this.quality,s=this.cssW*this.cssH*n*n;s>this.opts.maxPixels&&(n*=Math.sqrt(this.opts.maxPixels/s)),this.scale=n;let a=Math.max(1,Math.round(this.cssW*this.scale)),r=Math.max(1,Math.round(this.cssH*this.scale));(t.width!==a||t.height!==r)&&(t.width=a,t.height=r),this.gl.viewport(0,0,a,r),this.layout=this.computeLayout(),this.draw()}setZones(t,o,n=null){let s=this.canvas.getBoundingClientRect(),a=r=>r&&r.width>0&&r.height>0?{x0:r.left-s.left,y0:r.top-s.top,x1:r.right-s.left,y1:r.bottom-s.top}:null;this.zones={text:a(t),card:a(o),panel:a(n)},this.gl&&this.prog&&(this.layout=this.computeLayout(),this.raf||this.draw())}setAccent(t){this.palette=(et[t||"pacifico"]||et.pacifico).map(nt),this.gl&&this.prog&&!this.raf&&this.draw()}boost(){this.still||(this.boostStart=this.time)}charge(t){this.lastInput=performance.now();let o=this.chargeSpans.at(-1),n=o&&o.end===null?o:null;t?!this.still&&!n&&(this.chargeSpans=[...this.chargeSpans,{start:this.time,end:null}]):n&&(this.chargeSpans=[...this.chargeSpans.slice(0,-1),{start:n.start,end:Math.max(n.start,this.time)}])}get charging(){return this.chargeSpans.at(-1)?.end===null}quiet(t){let o=this.quietSpans.at(-1),n=o&&o.end===null?o:null;if(t){if(!this.still&&!n){let s=Nt(this.time,this.quietSpans).level;this.quietSpans=[...this.quietSpans,{start:this.time,end:null,from:s}]}}else n&&(this.quietSpans=[...this.quietSpans.slice(0,-1),{...n,end:Math.max(n.start,this.time)}])}get quieted(){return this.quietSpans.at(-1)?.end===null}getLimaSkyInfo(){return pt(this.now())}destroy(){this.stop();let t=this.gl;t&&(this.canvas.removeEventListener("webglcontextlost",this.onLost),this.canvas.removeEventListener("webglcontextrestored",this.onRestored),this.dropProgram(),t.isContextLost()||t.getExtension("WEBGL_lose_context")?.loseContext()),this.gl=null}syncStillTimer(){let t=this.running&&this.still;t&&this.stillTimer===void 0?this.stillTimer=window.setInterval(this.onStillTick,wt):!t&&this.stillTimer!==void 0&&(window.clearInterval(this.stillTimer),this.stillTimer=void 0)}now(){let t=this.opts.now?.()??new Date;return Number.isFinite(t.getTime())?t:new Date}reachCard(){this.introNotified||(this.introNotified=!0,this.opts.onIntroReachCard?.())}applyMotionPreference(){let t=!!this.motionQuery?.matches;t&&!this.still&&(this.time=this.opts.staticTime,this.chargeSpans=[],this.quietSpans=[]),this.still=t,t&&this.reachCard()}ensure(){if(this.gl&&this.prog&&this.expo===this.still)return!0;if(this.prog&&this.dropProgram(),!this.gl){let t=null;try{t=this.canvas.getContext("webgl",{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1,preserveDrawingBuffer:!1,powerPreference:"low-power"})}catch{t=null}if(!t)return!1;this.gl=t,this.canvas.addEventListener("webglcontextlost",this.onLost,!1),this.canvas.addEventListener("webglcontextrestored",this.onRestored,!1)}return this.setup()}setup(){let t=this.gl;if(!t||t.isContextLost())return!1;let o=t.getShaderPrecisionFormat(t.FRAGMENT_SHADER,t.HIGH_FLOAT);this.highp=!!o&&o.precision>0,this.wrap=this.highp?3600:240,this.expo=this.still,this.parallel=t.getExtension("KHR_parallel_shader_compile");let n=this.compile(t.VERTEX_SHADER,Mt);if(!n)return!1;let s=[n],a=r=>{let i=r===null?null:this.compile(t.FRAGMENT_SHADER,r),l=i?t.createProgram():null;return i&&l&&(s.push(i),t.attachShader(l,n),t.attachShader(l,i),t.bindAttribLocation(l,0,"aPos"),t.linkProgram(l)),l};return this.progs.birth=this.expo?null:a(this.variant(tt,!0)),this.progs.lean=this.expo||this.parallel?a(this.variant(tt,!1)):null,this.progs.astro=a(this.variant(xe,!0)),this.prog=this.progs.birth??this.progs.lean,this.pendingShaders=s,this.linked=!1,this.prog?(this.buf=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.buf),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),this.parallel?!0:this.finishLink(!0)):(this.dropProgram(),!1)}variant(t,o){let n=this.expo?t.replace(It,me):t;return n=o?n:n.replace(Pt,de),this.highp?n:n.replace("precision highp float;","precision mediump float;")}finishLink(t){let o=this.gl;if(this.linked)return!0;if(!o||!this.prog)return!1;let n=[this.progs.birth,this.progs.lean,this.progs.astro],s=r=>!r||!!o.getProgramParameter(r,this.parallel.COMPLETION_STATUS_KHR);if(!t&&this.parallel&&!n.every(s))return!1;let a=r=>r&&!o.getProgramParameter(r,o.LINK_STATUS)?(console.warn("[LoginSky] link:",o.getProgramInfoLog(r)),o.deleteProgram(r),null):r;if(this.progs.birth=a(this.progs.birth),this.progs.lean=a(this.progs.lean),this.progs.astro=a(this.progs.astro),this.prog=this.progs.birth??this.progs.lean,!this.prog){for(let r of this.pendingShaders){let i=o.getShaderInfoLog(r);i&&console.warn("[LoginSky] shader:",i)}return this.dropProgram(),this.parallel&&(this.cancel(),this.opts.onActiveChange?.(!1),this.reachCard()),!1}this.dropShaders(),this.locs.clear();for(let r of[this.progs.birth,this.progs.lean,this.progs.astro])if(r){let i={};for(let l of _t)i[l]=o.getUniformLocation(r,l);this.locs.set(r,i)}return this.linked=!0,!0}mainFor(t){let o=t.every(a=>a>=1),{birth:n,lean:s}=this.progs;return o&&!s&&!this.parallel&&this.queueLean(),this.prog=o?s??n:n??s,this.prog}queueLean(){if(this.leanWait||this.leanTried)return;let t=()=>{if(this.leanWait=null,!(performance.now()-this.lastInput>=De)||this.charging||this.quieted||Ye()){this.queueLean();return}this.buildLean()};if(typeof requestIdleCallback=="function"){let o=requestIdleCallback(t,{timeout:Fe});this.leanWait={cancel:()=>cancelIdleCallback(o)}}else{let o=window.setTimeout(t,Ne);this.leanWait={cancel:()=>window.clearTimeout(o)}}}cancelLean(){this.leanWait?.cancel(),this.leanWait=null}buildLean(){this.leanTried=!0;let t=this.gl;if(!t||t.isContextLost()||this.lost||!this.linked||this.progs.lean||!this.progs.birth)return;let o=this.compile(t.VERTEX_SHADER,Mt),n=o?this.compile(t.FRAGMENT_SHADER,this.variant(tt,!1)):null,s=o&&n?t.createProgram():null;o&&n&&s&&(t.attachShader(s,o),t.attachShader(s,n),t.bindAttribLocation(s,0,"aPos"),t.linkProgram(s));for(let r of[o,n])r&&t.deleteShader(r);if(!s||!t.getProgramParameter(s,t.LINK_STATUS)){s&&(console.warn("[LoginSky] link:",t.getProgramInfoLog(s)),t.deleteProgram(s));return}let a={};for(let r of _t)a[r]=t.getUniformLocation(s,r);this.locs.set(s,a),this.progs.lean=s}dropProgram(){let t=this.gl;if(this.cancelLean(),this.leanTried=!1,this.dropShaders(),t&&!t.isContextLost()){for(let o of[this.progs.birth,this.progs.lean,this.progs.astro])o&&t.deleteProgram(o);this.buf&&t.deleteBuffer(this.buf)}this.progs.birth=null,this.progs.lean=null,this.progs.astro=null,this.locs.clear(),this.prog=null,this.buf=null,this.linked=!1}dropShaders(){let t=this.gl;if(t)for(let o of this.pendingShaders)t.deleteShader(o);this.pendingShaders=[]}compile(t,o){let n=this.gl,s=n.createShader(t);return s?(n.shaderSource(s,o),n.compileShader(s),!this.parallel&&!n.getShaderParameter(s,n.COMPILE_STATUS)?(console.warn("[LoginSky] shader:",n.getShaderInfoLog(s)),n.deleteShader(s),null):s):null}computeLayout(){let t=this.cssW;if(t>=1024&&t/this.cssH>=1){let n={horizon:.34,reflection:2.2,ribbonEntry:.2,vanishing:1,curve:1.25,rayHeight:.42,gain:1,meteorMin:.84,clouds:0},{text:s,card:a}=this.zones;return s&&a&&(n.ribbonEntry=Tt((s.x0+.12*(a.x1-s.x0))/t,.05,.6),n.vanishing=Tt((a.x1+.5*(t-a.x1))/t,.8,1.1)),n}return{horizon:.3,reflection:2.4,ribbonEntry:.3,vanishing:1.08,curve:.85,rayHeight:.6,gain:1.3,meteorMin:.91,clouds:0}}toBuffer(t){if(!t)return[0,0,0,0];let o=this.canvas.width/this.cssW;return[t.x0*o,(this.cssH-t.y1)*o,t.x1*o,(this.cssH-t.y0)*o]}refreshAstro(){let t=this.now(),o=t.getTime();return(!this.astro||Math.abs(o-this.astroMs)>=wt)&&(this.astro=J(t),this.astroMs=o),this.astro}refreshObjects(t,o){let{moon:n,cross:s}=t,a=this.zones,r=[this.cssW,this.cssH,o.horizon,JSON.stringify(a),n.visible,n.alt.toFixed(1),n.az.toFixed(1),s.visible,s.pointersVisible,s.rotation.toFixed(3)].join("|");if(r===this.objectsKey)return this.objects;this.objectsKey=r;let i=Math.cos(s.rotation),l=Math.sin(s.rotation);return this.objects=St({width:this.cssW,height:this.cssH,horizon:o.horizon,text:a.text,card:a.card,panel:a.panel,moon:n.visible?{alt:n.alt,az:n.az}:null,cross:{offsets:Lt.map(([c,u])=>[c*i-u*l,c*l+u*i]),showCross:s.visible,showPointers:s.pointersVisible},mobile:this.isMobile}),this.objects}draw(){let t=this.gl,o=this.layout;if(!t||!this.prog||this.lost||!o)return;if(!this.linked&&!this.finishLink(!1)){t.clearColor(.012,.035,.078,1),t.clear(t.COLOR_BUFFER_BIT);return}let n=this.refreshAstro(),s=this.fixedUniforms(n,this.refreshObjects(n,o),o);if(this.still){let p=this.mainFor(G);t.useProgram(p);let d=this.locs.get(p)??{};this.upload(d,s),this.drawExposure(t,d,o,s),this.drawAstro(t,o,s,V+A/2,ot(V+A/2,null),G,null),this.notifyStorm(0);return}let a=ot(this.time,this.boostStart,this.chargeSpans,this.quietSpans),r=bt(this.time,a.advance,Math.max(a.charge,a.boost)),i=this.mainFor(r);t.useProgram(i);let l=this.locs.get(i)??{};this.upload(l,s),this.setFrame(l,o,this.time,a,r,s.gates,-1),t.drawArrays(t.TRIANGLES,0,3);let c=this.canvas.width/this.canvas.height,u=je(this.time,s.showerRate*(1-a.quiet),s.radiant,c,o.meteorMin);this.drawAstro(t,o,s,this.time,a,r,u),this.notifyStorm(Math.min(1,a.level)),xt(this.time,a.advance)&&this.reachCard()}fixedUniforms(t,o,n){let s=this.canvas.width/this.cssW,a=t.fiestas?this.fiestaPalette:this.palette,r=t.shower,i=o.moon,l=o.cross,c=-1e4;return{vec:{uFrame:[this.canvas.width,this.canvas.height,this.scale||1,n.horizon],uArc:[n.ribbonEntry,n.vanishing,n.curve,n.rayHeight],uText:this.toBuffer(this.zones.text),uCard:this.toBuffer(this.zones.card),uC0:[...a[0],n.reflection],uC1:[...a[1],t.fiestas?1:0],uC2:[...a[2],0],uC3:[...a[3],0],uMoon:[i?i.x*s:c,i?(this.cssH-i.y)*s:c,Math.cos(t.moon.phaseAngle*Math.PI/180),t.moon.limbAngle],uCross:[l?l.x*s:c,l?(this.cssH-l.y)*s:c,t.cross.rotation,l?l.scale:0]},gates:[i?1:0,l?.cross?1:0,l?.pointers?1:0],rects:this.astroRects(o,s),radiant:r?Xe(r.radiantAlt,r.radiantAz,this.canvas.width/this.canvas.height,n.horizon):{x:0,y:0},showerRate:r?.rate??0}}astroRects(t,o){let n=[],s=this.canvas.width,a=this.canvas.height,r=(l,c,u,p)=>{let d=Math.max(0,Math.floor(l*o)),b=Math.max(0,Math.floor((this.cssH-p)*o)),h=Math.min(s,Math.ceil(u*o)),x=Math.min(a,Math.ceil((this.cssH-c)*o));h>d&&x>b&&n.push([d,b,h-d,x-b])};if(t.moon){let l=O*Ot;r(t.moon.x-l,t.moon.y-l,t.moon.x+l,t.moon.y+l)}let i=t.cross;if(i&&this.astro){let{rotation:l}=this.astro.cross,c=Math.cos(l),u=Math.sin(l),p=Lt.filter((h,x)=>x<g?i.cross:i.pointers).map(([h,x])=>[i.x+(h*c-x*u)*i.scale,i.y-(h*u+x*c)*i.scale]),d=p.map(h=>h[0]),b=p.map(h=>h[1]);r(Math.min(...d)-z,Math.min(...b)-z,Math.max(...d)+z,Math.max(...b)+z)}return n}meteorRect(t){let o=this.canvas.height,n=t.x+Math.cos(t.angle)*t.len,s=t.y+Math.sin(t.angle)*t.len,a=8*(this.scale||1),r=Math.max(0,Math.floor(Math.min(t.x,n)*o-a)),i=Math.max(0,Math.floor(Math.min(t.y,s)*o-a)),l=Math.min(this.canvas.width,Math.ceil(Math.max(t.x,n)*o+a)),c=Math.min(o,Math.ceil(Math.max(t.y,s)*o+a));return l>r&&c>i?[[r,i,l-r,c-i]]:[]}upload(t,o){let n=this.gl;for(let[s,a]of Object.entries(o.vec))n.uniform4f(t[s]??null,...a)}setFrame(t,o,n,s,a,r,i){let l=this.gl,c=n+Ce*s.area-Pe*s.quietArea,u=1-Ie*s.quiet*(1-Math.max(s.charge,s.boost)),p=o.clouds-Te*s.boost-Oe*s.charge;l.uniform4f(t.uClock??null,n%this.wrap,c%this.wrap,s.boost,s.chargeGlow),l.uniform4f(t.uShape??null,o.gain*u,s.level,o.meteorMin,p),l.uniform4f(t.uIntro??null,...a),l.uniform4f(t.uGate??null,r[0],r[1],r[2],i)}drawAstro(t,o,n,s,a,r,i){let l=this.progs.astro,c=i?[...n.rects,...this.meteorRect(i)]:n.rects;if(!l||!c.length)return;let u=this.locs.get(l)??{};t.useProgram(l),this.upload(u,n),this.setFrame(u,o,s,a,r,n.gates,i?i.prog:-1),i&&t.uniform4f(u.uArc??null,i.x,i.y,i.angle,i.len),t.enable(t.SCISSOR_TEST),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA);for(let[p,d,b,h]of c)t.scissor(p,d,b,h),t.drawArrays(t.TRIANGLES,0,3);t.disable(t.BLEND),t.disable(t.SCISSOR_TEST)}drawExposure(t,o,n,s){t.enable(t.BLEND),t.blendFunc(t.CONSTANT_ALPHA,t.ONE_MINUS_CONSTANT_ALPHA);for(let a=0;a<C;a++){let r=V+a*A/(C-1);t.blendColor(0,0,0,1/(a+1)),this.setFrame(o,n,r,ot(r,null),G,s.gates,-1),t.drawArrays(t.TRIANGLES,0,3)}t.disable(t.BLEND)}notifyStorm(t){this.opts.onStorm&&Be(t,this.stormNotified)&&(this.stormNotified=t,this.opts.onStorm(t))}schedule(){this.raf||(this.raf=requestAnimationFrame(this.loop))}cancel(){this.raf&&cancelAnimationFrame(this.raf),this.raf=0,this.lastTs=0,this.lastDraw=0,this.frameTimes.length=0}adapt(t){if(this.frameTimes.push(t),this.frameTimes.length<45)return;let o=this.frameTimes.length,n=this.frameTimes.reduce((i,l)=>i+l,0)/o,s=Math.sqrt(this.frameTimes.reduce((i,l)=>i+(l-n)*(l-n),0)/o);this.frameTimes.length=0;let a=this.isMobile?1e3/this.opts.mobileFps:1e3/60,r=s<n*.08&&Math.abs(n-1e3/30)<2.5;n>a*1.35&&!r&&this.quality>this.opts.minQuality&&(this.quality=Math.max(this.opts.minQuality,this.quality*.85),this.resize())}};export{st as LoginSky,mt as SKY_INTRO_MS};
