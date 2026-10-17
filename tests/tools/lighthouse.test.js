/* Lighthouse del CI (tools/lighthouse.mjs): qué exige (100 en accesibilidad, buenas prácticas y
   SEO), qué solo informa (rendimiento) y cómo lo cuenta. Correr Lighthouse se comprueba en el CI. */
import { describe, expect, it } from 'vitest';
import { EXIGIDAS, PAGINAS, argumentos, fallos, puntuaciones, resumen } from '../../tools/lighthouse.mjs';

const informe = (notas) => ({ categories: Object.fromEntries(Object.entries(notas).map(([c, n]) => [c, { score: n / 100 }])) });
const perfectas = { performance: 91, accessibility: 100, 'best-practices': 100, seo: 100 };

describe('lighthouse del CI', () => {
  it('mide las páginas principales y exige 100 en accesibilidad, buenas prácticas y SEO', () => {
    expect(PAGINAS).toContain('/');
    expect(EXIGIDAS).toEqual(['accessibility', 'best-practices', 'seo']);
  });

  it('lee las puntuaciones de un informe, de 0 a 100', () => {
    expect(puntuaciones(informe(perfectas))).toEqual(perfectas);
  });

  it('el rendimiento bajo no falla; una categoría exigida por debajo de 100, sí', () => {
    expect(fallos([{ pagina: '/', notas: { ...perfectas, performance: 40 } }])).toEqual([]);
    expect(fallos([{ pagina: '/', notas: { ...perfectas, accessibility: 96 } }])).toEqual(['/: Accesibilidad 96']);
    expect(fallos([{ pagina: '/x', error: 'Lighthouse no corrió' }])).toEqual(['/x: Lighthouse no corrió']);
  });

  it('el resumen marca lo que falla y dice cuando todo está bien', () => {
    expect(resumen([{ pagina: '/', notas: perfectas }])).toContain('✅ Accesibilidad, buenas prácticas y SEO en 100');
    const malo = resumen([{ pagina: '/', notas: { ...perfectas, seo: 92 } }, { pagina: '/y', error: 'x' }]);
    expect(malo).toContain('❌ Bajó de 100: /: SEO 92 · /y: x');
    expect(malo).toContain('| `/` | 91 | 100 | 100 | **92** ❌ |');
    expect(malo).toContain('| `/y` | ⚠️ | ⚠️ | ⚠️ | ⚠️ |');
  });

  it('lee --url y --salida', () => {
    expect(argumentos(['--url', 'http://127.0.0.1:8790/'])).toEqual({ url: 'http://127.0.0.1:8790', salida: 'lighthouse' });
    expect(argumentos(['--url', 'u', '--salida', 's'])).toEqual({ url: 'u', salida: 's' });
    expect(() => argumentos([])).toThrow('Uso:');
  });
});
