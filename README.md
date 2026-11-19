# VENDINGCOM · Taller de Programación

Landing académica estática de VENDINGCOM, construida con HTML5 y CSS3 para los avances del Taller de Programación (APF1: estructura; APF2: diseño profesional y responsivo). Su arquitectura de carpetas espeja la organización `core / shared / features` del aplicativo real (Angular + Ionic).

## Páginas

- `index.html`: presentación principal (shell de entrada, espejo de `home/`).
- `pages/soluciones/index.html`: módulos y capacidades.
- `pages/demo/`: demostración con datos ficticios (espejo de `features/dashboard` y `features/machines`). En Máquinas se busca, se filtra, se pagina, se abre la ficha de cada máquina y se crean o editan máquinas, que viven solo en la pestaña.
- `pages/clientes/index.html`: directorio de clientes con indicadores, buscador (Ctrl/⌘ + K), filtro, orden y ficha de cada cliente, enlazado desde el panel de la demo (espejo de `features/customers` · customers-list; diseño de Ronald Puma, APF2).
- `pages/clientes/cliente.html`: registro demostrativo de un cliente, que se abre desde «Nuevo cliente» del directorio (espejo de `features/customers` · customer-form-modal).
- `pages/apartadoRoles/roles.html`: administración de roles y permisos, enlazada desde el panel de la demo (espejo de `features/admin` · roles).
- `pages/demo/rutas.html`: gestión de rutas con búsqueda, filtro y formulario, enlazada desde el panel de la demo (espejo de `features/routes`).
- `pages/contacto/index.html`: formulario demostrativo con validación HTML.
- `pages/acceso/index.html`: punto único de acceso al login oficial del aplicativo (espejo de `features/auth`).
- `pages/privacidad/index.html`: política de privacidad (Ley N.° 29733): qué datos recoge el formulario, para qué, dónde se guardan y cómo ejercer los derechos.

## Estructura

- `pages/<feature>/` — una carpeta por página/feature, con `index.html` (= `features/<x>/pages/` de la app).
- `assets/css/main.css` — el manifiesto: el orden de las hojas (= `app.routes.ts`). Las páginas cargan `assets/css/sitio.css`, que es lo mismo en un solo archivo: **lo genera `node tools/generar-css.mjs`** y no se edita a mano.
- `assets/css/core/` — tokens, base y responsive: la capa transversal (= `core/` de la app).
- `assets/css/components/` — componentes del tema reutilizables (= `shared/ui`): cabecera, pie, botones, vidrio con esquinas cortadas, campos, tablas y el cielo del hero.
- `assets/css/pages/` — una hoja por página/feature (= el `.scss` de cada feature).
- `assets/js/core/` — motor de idioma (`i18n.js`) y su arranque (`lang-boot.js`) (= `core/i18n` de la app).
- `assets/js/shared/` — lo reutilizable: el cielo del hero, el envío del formulario y la aparición de las secciones al desplazarse (`animacion.js`).
- `assets/i18n/en/` — diccionarios en inglés: `common.js` y uno por página.
- `assets/images/brand/` — identidad de marca; `assets/images/icons/` — iconografía reutilizable.
- `docs/ARQUITECTURA.md` — decisiones, mapa página ↔ feature real, reglas del proyecto y las matrices de cumplimiento del APF1 y del APF2.
- `tools/` — lo que publica Render (`publicar.mjs`: solo la web, en `publico/`), generadores (`generar-css.mjs`: la hoja única; `recortar-fuente.py`: la fuente; `generar-aurora-sky.mjs`: el cielo del login) y las comprobaciones del CI (`servidor-local.py`, `capturas.mjs`, `lighthouse.mjs`).
- `site.webmanifest` — hace el sitio instalable en el celular («Añadir a pantalla de inicio»), con el icono del aplicativo.

## Tema «Noche del Pacífico»

Todo el sitio tiene la estética del login del aplicativo: noche azul marino con aurora, vidrio con esquinas cortadas, corchetes de luz, el botón azul → lima e Inter. Los tokens viven en `assets/css/core/tokens.css`; los componentes (`.button`, `.vc-glass`, `.vc-corners`, `.vc-form`, `.vc-table`, `.vc-chip`…) en `assets/css/components/`; el cielo WebGL del hero se monta con `data-sky` y `assets/js/shared/site-sky.js` (un solo canvas por página, se pausa fuera de la vista; sin WebGL, respaldo CSS). Muestrario vivo: `docs/tema.html`. Reglas, tokens, contraste medido y marcado: sección *Tema* de `docs/ARQUITECTURA.md`.

### Tipografía

La fuente del sitio es **[Inter](https://fonts.google.com/specimen/Inter), de Google Fonts**, de Rasmus Andersson y The Inter Project Authors, con licencia **SIL Open Font License 1.1** (OFL). El texto de la licencia va junto a la fuente, en `assets/fonts/OFL.txt`.

Está **alojada localmente** (`assets/fonts/inter-variable.woff2`, declarada en `assets/css/core/base.css` y pedida con `?v=`, así que el navegador la guarda un año) en lugar de enlazada a `fonts.googleapis.com`:
- **Seguridad:** la política del sitio solo permite fuentes propias (`font-src 'self'`).
- **Privacidad:** enlazarla enviaría a Google la IP de cada visitante.
- **Rendimiento:** se precarga en cada página y no depende de otro servidor.

Es un solo archivo variable que cubre todos los pesos que usa el sistema, del 400 al 900.

Está **recortada a lo que el sitio escribe** (34 KB en lugar de 48): todo el ASCII, el español completo, la puntuación habitual y los símbolos del sitio que Inter tiene (← → ↗ ✓ ✗ ⌘…), que así se ven con la misma letra que el texto y no con la del sistema. Ninguna letra cambia de forma, y la OFL permite el recorte manteniendo la misma licencia. La genera `tools/recortar-fuente.py` (con fontTools) desde `tools/fuentes/inter-opsz14.woff2`, la Inter completa de Google Fonts con el tamaño óptico de texto. Si el sitio empieza a escribir un carácter que la fuente no tiene, `tests/sitio/fuente.test.js` falla y dice cuál: se añade al script y se vuelve a recortar.

## APF2: diseño profesional y responsivo

Lo que pide el APF2 y dónde está (detalle y cifras en la *Matriz de cumplimiento APF2* de `docs/ARQUITECTURA.md`):
- **Diseño visual:** paleta «Noche del Pacífico» en `assets/css/core/tokens.css`, Inter de Google Fonts (ver *Tipografía*) e iconos SVG propios.
- **Responsive:** escritorio, tablet y móvil (`@media` de 350 a 1180 px); las 13 páginas sin desplazamiento horizontal.
- **CSS avanzado:** Flexbox y Grid Layout en todo el sitio.
- **Animaciones y efectos:** transiciones en botones y tarjetas, animaciones `@keyframes`, el cielo animado del encabezado y la aparición de las secciones al desplazarse; todas respetan «reducir movimiento».
- **Optimización visual:** logo adaptativo (WebP 1x, 2x y 3x con PNG de respaldo) y una sola hoja de estilos.

## Idioma

Todas las páginas se leen en español o en inglés con el selector **ES | EN** de la cabecera. El español es el propio HTML; el inglés vive en `assets/i18n/en/`. La elección se recuerda en el navegador y se aplica sin parpadeo al cargar. Cómo marcar textos y añadir páginas: sección *Idioma* de `docs/ARQUITECTURA.md`.

## Flujo de ramas

`feature/<nombre>` → (PR) → `develop` → (PR) → `main`. Ningún cambio entra directo a `main`; el detalle y las reglas están en `docs/ARQUITECTURA.md`. Para mergear deben estar en verde «Pruebas, cobertura y SonarQube Cloud», «Cambios del sitio» y «Lighthouse». Un push a tu rama no dispara el CI (lo hace su PR); para probarla antes: *Actions › Calidad › Run workflow*.

## Ejecución local

```
node tools/publicar.mjs
python3 tools/servidor-local.py publico
```

Arma la carpeta que publica Render (solo la web) y la sirve en http://127.0.0.1:8790/ como Render: 404 propia, POST con el cuerpo vacío y las mismas cabeceras (caché, CSP, permisos). `python3 tools/servidor-local.py` sin carpeta sirve el repositorio tal como está, sin volver a copiar. Abrir `index.html` directamente también funciona, pero sin el idioma inglés ni los módulos (los navegadores no cargan módulos con `file://`).

## Revisión en cada Pull Request

Además de las pruebas (`npm test`), cada PR hacia develop o main que cambia el sitio pasa por `.github/workflows/visual.yml` (si no lo cambia, como una subida de dependencias, se salta):
- **Capturas comparadas:** Chrome fotografía todas las páginas en escritorio, tablet y móvil, en la rama base y con el PR, y las compara píxel a píxel. El resumen del job dice qué cambia y el artefacto `capturas` trae las imágenes con las diferencias en rojo: un CSS que se filtra a otras páginas se ve antes de mergear.
- **Lighthouse:** accesibilidad, buenas prácticas y SEO deben seguir en 100.

Las pruebas incluyen la validez del HTML (`html-validate`) y del CSS (`css-tree`), la CSP sin nada en línea y que lo publicado no pida nada que se haya quedado fuera. Dependabot propone una vez al mes las versiones nuevas de las acciones y de npm (PR hacia `develop`).

**Producción:** `.github/workflows/produccion.yml` comprueba el sitio en vivo tras cada push a `main` y cada lunes: archivos idénticos al repositorio, las cabeceras de `render.yaml`, lo de desarrollo en 404 y `security.txt` vigente. En local: `node tools/vigilar-produccion.mjs`.

En local: `node tools/capturas.mjs --antes <url de la versión anterior> --despues <url de la nueva>` y `node tools/lighthouse.mjs --url http://127.0.0.1:8790`.

## Alcance

- El JavaScript (idioma, formulario de la demostración, aparición de las secciones al desplazarse, módulo de rutas, el cielo de aurora de la página Acceso, `assets/js/features/acceso*.js` + `aurora-sky.js`, y el del hero de las demás páginas, `assets/js/shared/site-sky.js`; WebGL, sin él queda el fondo CSS) vive en `assets/js/` y `assets/i18n/`, es propio y no carga librerías externas; sin él, el sitio se ve completo en español.
- Solo recuerda en el navegador el idioma elegido (localStorage) y las rutas de la demo (sessionStorage); el único envío de datos es el formulario de solicitud al auth-service. Al acercarse a «Abrir login oficial» (página Acceso) se consulta además, una vez y sin datos ni credenciales, el estado del auth-service para despertarlo antes de entrar.
- No contiene credenciales ni claves de servicios.
- La demostración no se conecta con producción.
