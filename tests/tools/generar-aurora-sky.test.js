/* Generador del cielo (tools/generar-aurora-sky.mjs): la limpieza de los shaders. Quita los
   comentarios y la sangría de las plantillas GLSL de login-sky.ts sin tocar el código, ni las
   interpolaciones ${...}, ni las líneas del preprocesador. Generar el bundle entero necesita
   vendingcom-app y su esbuild, así que eso no corre aquí. */
import { describe, expect, it } from 'vitest';
import { PLANTILLAS_GLSL, limpiarGlsl, limpiarShadersDe } from '../../tools/generar-aurora-sky.mjs';

describe('limpiarGlsl', () => {
  it('quita los comentarios de línea, la sangría y las líneas vacías', () => {
    const glsl = `
precision highp float;

// Comentario entero: se va.
uniform vec4  uFrame;   // al final de la línea: se va también
  float a = 1.0;
`;
    expect(limpiarGlsl(glsl)).toBe('\nprecision highp float;\nuniform vec4  uFrame;\nfloat a = 1.0;\n');
  });

  it('quita los comentarios de bloque, también los de varias líneas', () => {
    expect(limpiarGlsl('\nfloat a; /* uno */ float b;\n/* dos\n   líneas */\nfloat c;\n')).toBe('\nfloat a;  float b;\nfloat c;\n');
  });

  it('deja cada línea del preprocesador en la suya', () => {
    const glsl = `
\${BIRTH_ON}
#ifdef BIRTH
uniform vec4  uIntro;
#else
#define uIntro vec4(1.0)
#endif
  #define WAVE(dx, f) { hgt += f * dx; }   // una macro de una línea
`;
    expect(limpiarGlsl(glsl).split('\n')).toEqual([
      '',
      '${BIRTH_ON}',
      '#ifdef BIRTH',
      'uniform vec4  uIntro;',
      '#else',
      '#define uIntro vec4(1.0)',
      '#endif',
      '#define WAVE(dx, f) { hgt += f * dx; }',
      '',
    ]);
  });

  it('las interpolaciones del código se quedan tal cual; las de un comentario se van con él', () => {
    const glsl = `
// Polo sur celeste: \${Math.abs(LIMA_LAT).toFixed(1)}° sobre el horizonte.
const float MOON_R = \${glf(MOON_RADIUS_CSS)};       // px CSS
for (int i = 0; i < \${CROSS_STARS.length}; i++) {}
`;
    expect(limpiarGlsl(glsl)).toBe(
      '\nconst float MOON_R = ${glf(MOON_RADIUS_CSS)};\nfor (int i = 0; i < ${CROSS_STARS.length}; i++) {}\n',
    );
  });

  it('un «//» dentro de una interpolación no es un comentario de GLSL', () => {
    expect(limpiarGlsl('\nfloat x = ${f("a//b", { k: 1 })}; // fuera\n')).toBe('\nfloat x = ${f("a//b", { k: 1 })};\n');
  });

  it('respeta los escapes de la plantilla', () => {
    expect(limpiarGlsl('\nfloat a = 1.0; \\` no cierra\n')).toBe('\nfloat a = 1.0; \\` no cierra\n');
  });

  it('conserva el salto del principio y el del final solo si estaban', () => {
    expect(limpiarGlsl('${GLSL_COMMON}\n// x\nvoid main() {}\n')).toBe('${GLSL_COMMON}\nvoid main() {}\n');
    expect(limpiarGlsl('\nvoid main() {}')).toBe('\nvoid main() {}');
  });

  it('el resultado no trae caracteres fuera de ASCII si solo los tenían los comentarios', () => {
    const limpio = limpiarGlsl('\n// Más allá de MOON_REACH radios… «sin halo»\nfloat r = 1.0; // ¡ojo!\n');
    expect(limpio).toBe('\nfloat r = 1.0;\n');
    expect([...limpio].every((c) => c.charCodeAt(0) < 128)).toBe(true);
  });

  it('falla en vez de adivinar si una interpolación tiene un salto de línea o no se cierra', () => {
    expect(() => limpiarGlsl('\nfloat a = ${f(\n1)};\n')).toThrow(/salto de línea/);
    expect(() => limpiarGlsl('\nfloat a = ${f(1);\n')).toThrow();
    expect(() => limpiarGlsl('\n/* sin cerrar\n')).toThrow(/sin cerrar/);
  });
});

describe('limpiarShadersDe', () => {
  /** Un login-sky.ts mínimo con las seis plantillas GLSL y una que no lo es. */
  function fuente() {
    const glsl = PLANTILLAS_GLSL.map(
      (nombre, i) => `${nombre === 'FRAG' ? 'export ' : ''}const ${nombre} = \`
// comentario de ${nombre}
  float v${i} = 1.0; // y este
\`;`,
    ).join('\n');
    return `const glf = (x: number) => x.toFixed(5);
const CROSS_GLSL = [1].map((i) => \`  if (i == \${i}) { k = 1.0; } // no es una plantilla GLSL\`).join('\\n');
${glsl}
// Comentario de TypeScript: lo quita esbuild, no esta limpieza.
export function variante(src: string) { return src; }
`;
  }

  it('limpia las seis plantillas GLSL y nada más', () => {
    const limpio = limpiarShadersDe(fuente());
    PLANTILLAS_GLSL.forEach((nombre, i) => {
      expect(limpio).toContain(`const ${nombre} = \`\nfloat v${i} = 1.0;\n\`;`);
      expect(limpio).not.toContain(`// comentario de ${nombre}`);
    });
    expect(limpio).toContain('k = 1.0; } // no es una plantilla GLSL');
    expect(limpio).toContain('// Comentario de TypeScript');
  });

  it('falla si falta alguna plantilla o no se cierra', () => {
    expect(() => limpiarShadersDe(fuente().replace('const GLSL_CLOUDS = `', 'const NUBES = `'))).toThrow(/GLSL_CLOUDS/);
    const sinCerrar = fuente();
    const ultima = sinCerrar.lastIndexOf('\n`;');
    expect(() => limpiarShadersDe(sinCerrar.slice(0, ultima) + '\n;' + sinCerrar.slice(ultima + 3))).toThrow(/FRAG_ASTRO no se cierra/);
  });
});
