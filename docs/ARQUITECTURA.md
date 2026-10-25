# Arquitectura del proyecto

## Enfoque

El sitio utiliza una arquitectura estática por capas, proporcional al alcance de los avances del Taller (APF1 y APF2), y **espeja la organización del aplicativo real VENDINGCOM** (Angular + Ionic), que estructura su código en `core/` (infraestructura transversal), `shared/` (componentes reutilizables) y `features/` (28 dominios verticales, uno por módulo). Este patrón *feature-first* (core–shared–features) es el más extendido en front-ends modernos: cada funcionalidad vive en su propia carpeta y lo transversal se concentra en un solo lugar.

## Estructura

```text
Web_-vendingcom/
├── index.html                    # Shell de entrada (espejo de home/ en la app)
├── 404.html                      # Página de error: Render la sirve en cualquier ruta que no exista (rutas absolutas, noindex)
├── favicon.ico                   # Icono de la raíz (16, 32 y 48 px) para quien lo pide sin mirar el <link rel="icon">
├── site.webmanifest              # Instalable en el celular: nombre, colores e iconos (lo enlazan todas las páginas)
├── .node-version                 # La versión de Node (24) que usan el CI y Render al publicar
├── robots.txt · sitemap.xml      # SEO: qué se indexa y las 12 URL canónicas, cada una con su <lastmod>
├── .well-known/security.txt      # A quién avisar de un fallo de seguridad (RFC 9116); vence cada año
├── pages/                        # Una carpeta por feature (espejo de features/<x>/pages/)
│   ├── soluciones/
│   │   └── index.html            # Catálogo de módulos y capacidades
│   ├── contacto/
│   │   └── index.html            # Formulario demostrativo con validación HTML
│   ├── acceso/
│   │   └── index.html            # Punto único de autorización e ingreso (espejo de features/auth)
│   ├── privacidad/
│   │   └── index.html            # Política de privacidad (Ley N.° 29733), enlazada desde el pie y el formulario
│   ├── demo/                     # Feature de demostración
│   │   ├── index.html            # Panel general (espejo de features/dashboard)
│   │   ├── maquinas.html         # Estado de máquinas: buscador, filtro, paginación y ficha (espejo de features/machines · machines-list)
│   │   ├── nueva-maquina.html    # Crear o editar una máquina (?editar=VEND-…), que vuelve al listado (espejo de machine-form-modal)
│   │   └── rutas.html            # Gestión de rutas (aporte del equipo; espejo de features/route-visits)
│   ├── clientes/                 # Feature Clientes (aporte del equipo), enlazada desde el panel de la demo
│   │   ├── index.html            # Directorio de clientes: indicadores, buscador, filtro, orden y ficha (espejo de customers-list)
│   │   └── cliente.html          # Registro demostrativo de un cliente (espejo de customer-form-modal)
│   └── apartadoRoles/            # Feature Roles (aporte del equipo), enlazada desde el panel de la demo
│       └── roles.html            # Administración de roles y permisos (espejo de features/roles)
├── assets/                       # Recursos presentacionales
│   ├── css/
│   │   ├── main.css              # Manifiesto de capas (espejo de app.routes.ts): el orden de las hojas; fuente de sitio.css
│   │   ├── sitio.css             # GENERADO por tools/generar-css.mjs: main.css y sus hojas en un solo archivo; es lo que cargan las páginas
│   │   ├── core/                 # Capa transversal (espejo de core/ en la app)
│   │   │   ├── tokens.css        # Design system: colores y medidas de VENDINGCOM
│   │   │   ├── base.css          # Normalización, tipografía y controles base
│   │   │   └── responsive.css    # Adaptaciones de pantalla globales
│   │   ├── components/           # Reutilizables entre páginas (espejo de shared/ui) — tema «Noche del Pacífico»
│   │   │   ├── header.css        # Cabecera oscura de vidrio (todas las páginas) + selector ES | EN
│   │   │   ├── footer.css        # Pie de noche con el horizonte de neón
│   │   │   ├── buttons.css       # .button (degradado del login), -secondary, -light, -small, .text-link
│   │   │   ├── content.css       # .eyebrow, .section-title, .vc-accent, .vc-chip, .vc-checks, .vc-table… + .hero-grid y .button-row (maquetación compartida)
│   │   │   ├── glass.css         # .vc-glass (vidrio con esquinas cortadas) + .vc-corners (corchetes de luz)
│   │   │   ├── forms.css         # .vc-form / .vc-input: campos oscuros con filo de aurora
│   │   │   └── sky.css           # [data-sky]: contenedor del cielo del hero + respaldo CSS
│   │   └── pages/                # Una hoja por página/feature (espejo del .scss de cada feature)
│   │       ├── home.css          # Inicio; todo bajo body.home-page
│   │       ├── solutions.css     # Soluciones; todo bajo body.solutions-page
│   │       ├── demo.css          # Lo común de las páginas de la demo: hero (.demo-hero), escenario (.demo-stage/.demo-frame), aviso, franja final (.access-gate)
│   │       ├── app-replica.css   # Réplica del módulo Máquinas («Noche limeña»; prefijo .vc-, raíces .vc-app-replica/.vc-modal-stage)
│   │       ├── app-dashboard.css # Réplica del Panel principal («Noche limeña»; prefijo .vd-)
│   │       ├── contact.css       # Contacto; hero .contact-section (las .form-* son solo de esta página)
│   │       ├── access.css        # Acceso: el cielo detrás de la primera pantalla + marco de luz de sus tarjetas + pantalla de carga del login (.acc-launch); todo bajo body.access-shell
│   │       ├── cliente.css       # Réplica del formulario Nuevo cliente («Noche limeña»); todo dentro de .clientes-stage
│   │       ├── clientes-listado.css # Réplica del directorio de clientes («Noche limeña»); todo dentro de .clientes-listado-stage
│   │       ├── apartadoRoles.css # Réplica del módulo Roles («Noche limeña»); todo dentro de .roles-stage
│   │       ├── rutas.css         # Réplica del módulo Rutas («Noche limeña»); todo dentro de .rutas-stage
│   │       ├── error404.css      # Página 404; todo bajo body.error-page
│   │       └── privacidad.css    # Política de privacidad; todo bajo body.privacy-page
│   ├── js/
│   │   ├── core/                 # Infraestructura transversal (= core/ de la app)
│   │   │   ├── lang-boot.js      # Arranque síncrono del idioma, en <head> antes de pintar
│   │   │   └── i18n.js           # Motor de idioma ES | EN (= core/i18n · Transloco)
│   │   ├── shared/               # Transversal (= shared/ de la app)
│   │   │   ├── site-sky.js       # Módulo: el cielo del login en el hero de cualquier página ([data-sky]) + observeVisible
│   │   │   ├── access-request-form.js  # Reglas del auth-service (V1–V3) y envío del formulario de la demostración
│   │   │   └── animacion.js      # Módulo (APF2): los bloques de cada sección entran con un fundido al desplazarse
│   │   └── features/             # Un archivo por feature que lo necesite
│   │       ├── acceso-boot.js    # Arranque síncrono de Acceso: marco abierto hasta que nace el cielo
│   │       ├── acceso.js         # Módulo: conecta el cielo con la página: zonas de calma, corchetes, celebración (pausa con observeVisible de site-sky.js) y «Abrir login oficial»: pantalla de carga en la misma pestaña + despertar del auth-service
│   │       ├── aurora-sky.js     # GENERADO por tools/generar-aurora-sky.mjs desde vendingcom-app (login-sky.ts): minificado, shaders sin comentarios y solo LoginSky + SKY_INTRO_MS; no se edita a mano
│   │       ├── maquinas-datos.js # Datos de la demo de Máquinas (ejemplo + sessionStorage, próximo mantenimiento); window.vcMaquinasDemo
│   │       ├── panel.js          # Indicadores del panel de la demo: cuentan las máquinas y rutas de la demo (como el aplicativo)
│   │       ├── maquinas.js       # Listado de máquinas: buscador, filtro por estado, paginación de 10, ficha y aviso al volver del formulario
│   │       ├── nueva-maquina.js  # Crear y editar máquinas en la pestaña; vuelve al listado con ?creada= / ?editada=
│   │       ├── clientes-listado.js # Directorio de clientes: indicadores, buscador (Ctrl/⌘ + K), filtro, orden, ficha y aviso (solo lectura, en memoria)
│   │       └── rutas.js          # Buscador, filtro y alta/edición/baja de rutas (sessionStorage)
│   ├── fonts/
│   │   ├── inter-variable.woff2  # Inter, de Google Fonts, alojada en el sitio y recortada a lo que escribe (34 KB; se pide con ?v=)
│   │   └── OFL.txt               # Su licencia (SIL Open Font License 1.1)
│   ├── i18n/
│   │   └── en/                   # Diccionarios en inglés (el español es el propio HTML)
│   │       ├── common.js         # Cabecera, navegación, selector, pie y avisos de la demo
│   │       └── <pagina>.js       # Uno por página: index, soluciones, contacto, acceso, demo,
│   │                             #   maquinas, nueva-maquina, rutas, clientes, roles, error404, privacidad
│   └── images/
│       ├── brand/
│       │   ├── vendingcom-logo-180.webp # Logo para pantallas 1x (6 KB)
│       │   ├── vendingcom-logo-360.webp # Logo para pantallas 2x (16 KB)
│       │   ├── vendingcom-logo.webp  # Logo para pantallas 3x (24 KB); los tres en el srcset de un <picture> con el PNG de respaldo
│       │   ├── vendingcom-logo.png   # Respaldo del logo (128 KB)
│       │   ├── favicon-32.png        # Favicon: el círculo del logo a 32 px
│       │   ├── apple-touch-icon.png  # Icono de iPhone: el mismo círculo a 180 px
│       │   └── icono-192.png · icono-512.png # Iconos del manifiesto: el del aplicativo (el de 512 también «maskable»)
│       ├── og/
│       │   └── vendingcom-og.jpg     # Imagen al compartir (1200 × 630): la portada con su cielo
│       └── icons/
│           ├── vending.svg           # Iconografía reutilizable de las feature-cards
│           ├── inventory.svg
│           └── activity.svg
├── tools/
│   ├── publicar.mjs              # Arma publico/, lo ÚNICO que publica Render: la web, sin el resto del repositorio
│   ├── generar-aurora-sky.mjs    # Regenera assets/js/features/aurora-sky.js desde vendingcom-app (con su esbuild; la web no tiene build)
│   ├── generar-css.mjs           # Regenera assets/css/sitio.css desde main.css y sus hojas (node tools/generar-css.mjs)
│   ├── recortar-fuente.py        # Recorta la fuente a los caracteres del sitio (python3, con fontTools)
│   ├── fuentes/
│   │   └── inter-opsz14.woff2    # Origen del recorte: la Inter completa de Google Fonts (4.001) con opsz 14
│   ├── servidor-local.py         # Sirve el sitio como Render (404, POST vacío y todas las cabeceras de render.yaml); lo usan el CI y quien lo prueba en local
│   ├── capturas.mjs              # CI: fotografía todas las páginas en 3 anchos y las compara con la rama base
│   ├── lighthouse.mjs            # CI: exige 100 en accesibilidad, buenas prácticas y SEO
│   ├── cambios-del-sitio.mjs     # CI: ¿el PR cambia lo que se publica? Si no, capturas y Lighthouse se saltan
│   └── vigilar-produccion.mjs    # CI: el sitio en vivo es igual al repositorio (archivos, cabeceras, 404, security.txt)
├── .github/
│   ├── dependabot.yml            # Versiones nuevas de las acciones y de npm: un PR al mes hacia develop
│   └── workflows/                # Acciones fijadas por commit (GitHub lo exige), con tiempo máximo por job
│       ├── calidad.yml           # Flujo de ramas, pruebas, cobertura mínima y SonarQube Cloud: en los PR, en main y a mano
│       ├── visual.yml            # Capturas comparadas y Lighthouse en cada PR que cambia el sitio
│       └── produccion.yml        # Vigilancia de producción: tras cada push a main y cada lunes
└── docs/
    ├── ARQUITECTURA.md           # Decisiones y reglas del proyecto
    ├── tema.html · tema.js       # Muestrario del tema (fuera de la navegación y no se publica): tokens y componentes
    └── legacy/                   # Archivo inicial conservado por trazabilidad
```

## Flujo de ramas

El repositorio usa tres niveles. **Ningún cambio entra directo a `main`.**

```text
feature/<nombre>  ──PR 1──▶  develop  ──PR 2──▶  main
   (trabajo)                (integración)      (estable)
```

| Rama | Para qué sirve | Quién escribe en ella |
| --- | --- | --- |
| `feature/<nombre>` | Una rama por cambio. Aquí se trabaja y se commitea. | Push directo del autor del cambio. |
| `develop` | Integración: aquí se acumulan y se prueban las features juntas. | **Solo por Pull Request** desde una rama `feature/*`. |
| `main` | Versión estable, la que se publica. | **Solo por Pull Request** desde `develop`. |

### Reglas

1. Toda rama de trabajo nace de `develop` y se llama `feature/<algo-descriptivo>`.
2. **PR 1** — `feature/<nombre>` → `develop`. Se revisa el cambio en sí.
3. **PR 2** — `develop` → `main`. Se publica lo ya integrado y probado.
4. Nunca se hace `push` directo a `develop` ni a `main`.
5. Cada integrante trabaja en su propia rama `feature/*` para no pisarse: las ramas se integran en `develop`, no entre ellas.
6. Para mergear, `develop` y `main` exigen en verde **«Pruebas, cobertura y SonarQube Cloud»** (que también comprueba este flujo), **«Cambios del sitio»** y **«Lighthouse»**. Un push a una rama `feature/*` no dispara el CI (lo prueba su PR); para probarla antes: *Actions › Calidad › Run workflow* y elegir la rama.

### Comandos habituales

```bash
# empezar una rama nueva a partir de develop
git checkout develop && git pull
git checkout -b feature/mi-cambio

# subir el trabajo
git push -u origin feature/mi-cambio

# abrir el PR hacia develop (nunca hacia main)
gh pr create --base develop --head feature/mi-cambio
```

## Patrón aplicado

Se usa el patrón **core–shared–features** (separación de responsabilidades feature-first), el mismo del aplicativo real:

| Capa del sitio | Equivalente en la app real | Rol |
| --- | --- | --- |
| `index.html` | `home/` | Shell de entrada y presentación. |
| `pages/<feature>/index.html` | `features/<x>/pages/` | Cada página es un dominio vertical con carpeta propia. |
| `assets/css/main.css` | `app.routes.ts` | Manifiesto único: declara las capas y su orden de carga. |
| `assets/css/sitio.css` | el `styles.css` que genera `ng build` | Las hojas de `main.css` en un solo archivo (`tools/generar-css.mjs`): lo que cargan las páginas. |
| `assets/css/core/` | `core/` | Infraestructura transversal: tokens (design system), base y responsive. |
| `assets/css/components/` | `shared/ui` | Componentes visuales compartidos: cabecera, pie, botones, vidrio, campos, tablas, cielo. |
| `assets/css/pages/` | `.scss` de cada feature | Estilos aislados por página; ninguna hoja importa estilos de otra. |
| `assets/images/brand/` · `icons/` | branding vs iconos compartidos | Identidad de marca separada de la iconografía reutilizable. |
| `assets/js/core/` | `core/i18n` (Transloco) | Motor de idioma y su arranque, comunes a todas las páginas. |
| `assets/i18n/en/` | `i18n/en.json` de cada feature | Diccionarios en inglés: uno común y uno por página. |
| `assets/js/shared/` | `shared/directives/` | Comportamiento reutilizable: envío del formulario de solicitud, cielo del hero y aparición al desplazarse. |

**Regla del espejo:** toda página nueva del sitio declara primero en la tabla de abajo a qué feature real corresponde, y trae su propia hoja en `assets/css/pages/` sin mezclar estilos de otra página — igual que un feature de la app no importa componentes de otro feature.

## Mapa página web ↔ feature del aplicativo

| Página del sitio | Feature real (src/app) | Quién la ve en el aplicativo |
| --- | --- | --- |
| `index.html` | `home/` (shell) | Público (marketing) |
| `pages/soluciones/` | catálogo de los 28 features | Público |
| `pages/acceso/` | `features/auth` + `features/password` (guestGuard) | Público → login |
| `pages/contacto/` | flujo de solicitud de acceso | Público |
| `pages/demo/` | `features/dashboard` | ADM · SUP |
| `pages/demo/maquinas.html` | `features/machines` (machines-list) | ADM · SUP |
| `pages/demo/nueva-maquina.html` | `features/machines` (machine-form-modal) | ADM |
| `pages/demo/rutas.html` (equipo) | `features/route-visits` | ADM · SUP · OPE |
| `pages/clientes/index.html` (equipo) | `features/customers` (customers-list) | ADM · SUP |
| `pages/clientes/cliente.html` (equipo) | `features/customers` (customer-form-modal) | ADM |
| `pages/apartadoRoles/roles.html` (equipo) | `features/roles` | ADM |
| *(roadmap)* `pages/demo/ops-center/` | `features/ops-center` | ADM · SUP |
| *(roadmap)* `pages/demo/crecimiento/` | `features/growth` | ADM |

## Tema «Noche del Pacífico»

Todo el sitio usa la noche del **login del aplicativo** (`vendingcom-app · features/auth/pages/login`): fondo azul marino, aurora, vidrio con dos esquinas cortadas, corchetes de luz, el botón azul → lima e Inter. El muestrario vivo está en **`docs/tema.html`** (fuera de la navegación): ábrelo con un servidor local para ver cada pieza y copiar su marcado.

### Capas

| Archivo | Qué pone |
| --- | --- |
| `core/tokens.css` | Los tokens (abajo). También guarda la paleta **clara** del aplicativo, solo para las réplicas. |
| `core/base.css` | `html`/`body` de noche (`color-scheme: dark`), aurora y estrellas **fijas en CSS** (dos capas `position: fixed`, sin animación; el `body` va **transparente** porque la noche la pinta `html` y un `body` opaco las tapaba; las estrellas tienen un tope de opacidad de 0.32 medido para que ningún texto baje de 4.5:1 encima de ellas), tipografía con la escala del login, selección azul, foco visible lima, barras de desplazamiento, `.section-muted` como banda de noche, `.sr-only` y la **isla clara** `.vc-light`. |
| `components/header.css` | La cabecera es **siempre** la oscura de vidrio (desenfoque solo en escritorio; en móvil, opaca y sin desenfoque). `.site-header--dark` queda como sinónimo. En móvil la navegación no pasa del ancho de la fila: si no cabe (320 px en español) se desliza dentro de su lista. |
| `components/footer.css` | Pie de noche con la línea de neón del horizonte. En tableta (761–980 px) las tres columnas se estrechan para que ningún enlace se parta en dos líneas. |
| `components/buttons.css` | Botones y enlaces de texto. |
| `components/content.css` | Antetítulos, títulos de sección, acento, número de paso, chips, lista con check, separador «o», tablas y la maquetación compartida (`.hero-grid`, `.button-row`). |
| `components/glass.css` | Vidrio y corchetes. Por debajo de 1024 px el vidrio baja a 12 px de desenfoque, salvo `--flat`, que sigue sin desenfoque. |
| `components/forms.css` | Campos. |
| `components/sky.css` | El hero con cielo y su respaldo CSS. |

Las hojas de página se cargan **después** de los componentes: una página afina un componente con su clase raíz (`.mi-pagina .vc-glass { … }`) sin pelear especificidad.

**Raíces de página** (todo lo de una hoja de página va bajo la suya; `sitio.css` lleva todas las hojas a todas las páginas, así que una regla suelta se filtraría a las demás):

| Hoja | Raíz | Notas |
| --- | --- | --- |
| `home.css` | `body.home-page` | Sin excepciones: `.hero-grid` y `.button-row` pasaron a `components/content.css`. |
| `solutions.css` | `body.solutions-page` | |
| `contact.css` | `.contact-section` / `.contact-*` | Las `.form-*` (tarjeta, estado del envío, confirmación sin JavaScript) solo existen en Contacto. |
| `access.css` | `body.access-shell` | |
| `demo.css` | `.demo-*` (`.demo-hero`, `.demo-stage`, `.demo-frame`, `main.demo-app-page`), `.access-gate`, `.module-*`, `.back-link`, `.machine-detail-note` | Lo común de las páginas de la demo (también Clientes, Roles y Rutas). Sin reglas de elemento sueltas (`table`, `th`…). |
| `app-replica.css` · `app-dashboard.css` | `.vc-app-replica` / `.vc-modal-stage` · `.vd-replica` | Réplicas en «Noche limeña». |
| `cliente.css` · `clientes-listado.css` · `apartadoRoles.css` · `rutas.css` | `.clientes-stage` · `.clientes-listado-stage` · `.roles-stage` · `.rutas-stage` | Réplicas del equipo en «Noche limeña». |

### Tokens

| Grupo | Tokens |
| --- | --- |
| Fondos | `--night-950` #030914 (página) · `--night-900` #071021 (bandas) · `--night-850` #0b1424 (elevado) · `--night-800` #111d33 |
| Vidrio | `--glass-fill` rgba(7,16,33,.62) · `--glass-fill-strong` .8 · `--glass-sheen` · `--glass-border` / `-strong` · `--glass-blur` 22px · `--glass-inset` |
| Texto | `--text-strong` #f8fafc · `--text` #e2e8f0 · `--text-soft` #c3cfdc · `--text-muted` #94a3b8 · `--link` #8fc4ff · `--night-line` / `-strong` |
| Marca | `--blue` #1f86ff · `--blue-deep` #0a55c9 · `--lime` #8cc63f · `--lime-soft` #b9dc89 · `--teal` #39d6cf |
| Degradados | `--btn-gradient` (el de «Iniciar sesión») · `--btn-gradient-tight` (el mismo con el verde solo en los 20 px del relleno derecho: botones sin flecha) · `--accent-text` (#5aa9ff → #a9d56d) · `--edge-gradient` |
| Estados | `--ok` · `--warn` · `--danger` · `--info` y sus `-bg` |
| Foco | `--focus-ring` #a9d56d · `--focus-ring-blue` #8fc4ff |
| Sombras | `--shadow-glass` · `--shadow-btn` · `--shadow-btn-hover` |
| Formas | `--cut` 30px · `--cut-sm` 22px · `--radius-control` 12px · `--radius-sm/md/lg` · `--container` 1180px |
| Movimiento | `--ease-out` · `--ease-draw` |
| Tipografía | `--font-sans` · `--fs-display` clamp(40 → 66 px) · `--fs-h2` · `--fs-h3` · `--fs-lead` · `--fs-small` 14px · `--fs-label` 13px · `--fs-eyebrow` 12px |

`--navy-*`, `--ink`, `--muted`, `--line`, `--surface*`, `--brand-gradient*`… son la paleta **clara del aplicativo**: solo dentro de una isla clara (`.vc-light`). No se usan en la noche. Hoy ninguna página la usa: las seis réplicas van en el modo oscuro «Noche limeña» del aplicativo con sus propias variables en su hoja (`--nl-*` en Panel y Máquinas, `--cl-*` en Clientes, `--rl-*`/`--rt-*` en Roles y Rutas).

**Contraste medido** (WCAG 2.x). Sobre `--night-950`: `--text-strong` 19.1:1, `--text` 16.2:1, `--text-soft` 12.6:1, `--text-muted` 7.8:1, `--link` 10.9:1, `--lime-soft` 13.0:1; el blanco del botón, 6.65:1 sobre el azul y 4.66:1 donde entra el verde. Medido además en pantalla sobre `docs/tema.html` (texto oculto, píxel más claro detrás de cada línea, 10 fotogramas del cielo WebGL y el respaldo CSS, ES y EN, 1366 × 900 y 390 × 844): **0 fallos**, texto normal ≥ 4.73:1, títulos blancos del hero ≥ 14:1 y el acento ≥ 6:1. Sobre el cielo vivo el vidrio del hero es algo más opaco (.7) para que el texto tenue siga ≥ 4.5:1. Con el sitio entero integrado se midió igual en las **10 páginas** (93 casos: ES y EN, 1366 y 390 px, varios fotogramas del cielo y la página completa por tramos, sin WebGL, menos movimiento y los estados del formulario de Contacto y las confirmaciones; 7108 líneas): **0 fallos**, texto normal ≥ 4.53:1 y texto grande ≥ 5.36:1. Si se cambia un color o el vidrio, hay que volver a medir.

### Clases

| Clase | Uso |
| --- | --- |
| `.button` | Primario: degradado del login, filo de luz de 1 px que se aviva con `--storm`, destello al pasar; la flecha final (`<span aria-hidden="true">→</span>`) se desplaza y el verde del degradado entra bajo ella. **Sin flecha** el botón toma solo `--btn-gradient-tight` (`:has()`): el texto llega hasta el relleno derecho y el blanco sigue ≥ 4.66:1 en cualquier ancho. Una etiqueta muy larga con flecha (el envío de Contacto) afina el degradado en su página. |
| `.button-secondary` · `.button-light` · `.button-small` · `.button-full` | Vidrio con filo (flecha lima) · blanco con tinta navy · compacto · ancho completo. |
| `.text-link` | Enlace de texto blanco → lima con flecha. Los enlaces sin clase dentro de un párrafo de `main` van en `--link`, subrayados. |
| `.eyebrow` | Antetítulo lima: `<p class="eyebrow"><span aria-hidden="true"></span> Texto</p>` (el `<span>` vacío es la raya azul → lima). |
| `.mini-label` · `.section-head` (`.is-center`) · `.section-title` · `.section-lead` | Etiqueta pequeña · cabecera de sección · título h2 · entradilla. |
| `.vc-accent` | Parte del título con el degradado del logo. |
| `.vc-num` (`--lime`) | Número de paso (01, 02…). |
| `.vc-glass` | Vidrio con esquinas cortadas; variantes `--accent` (velo lima, la principal), `--sm` (corte 22 px), `--flat` (sin desenfoque, para listas largas). |
| `.vc-corners` | `<span class="vc-corners" aria-hidden="true"></span>` como **primer hijo** de un `.vc-glass`: corchetes de luz en las dos esquinas cortadas. Reaccionan a `--storm`. En un hero con cielo empiezan abiertos y `site-sky.js` los cierra (`.is-closed`) cuando llega la luz, mientras la luz recorre el borde (`.is-closing` en el vidrio). Sin JavaScript se cierran solos a los 3.2 s; con menos movimiento, cerrados desde el inicio. |
| `.vc-form` · `.vc-input` | Campos oscuros: en un contenedor (`<form class="vc-form">`, todos sus controles de texto, `select` y `textarea`) o por control. Filo de aurora al enfocar (una vez), anillo azul, rojo tras tocar un campo inválido (`:user-invalid`), autocompletado oscuro. |
| `.vc-group` · `.vc-label` · `.vc-hint` · `.vc-check` | Etiqueta + control + ayuda · etiqueta · ayuda · casilla lima. |
| `.vc-chips` · `.vc-chip` (`--blue`, `--lime`, `--warn`, `--danger`) | Chips; `<i aria-hidden="true"></i>` dentro es el punto de color. |
| `.vc-checks` (`--plain`) | Lista con check lima (decorativo, no lo lee el lector de pantalla). |
| `.vc-divider` | Separador «o» del login. |
| `.vc-table-wrap` + `.vc-table` | Tabla oscura con desplazamiento horizontal; `.is-num` alinea cifras. |
| `.vc-light` | Isla clara para mostrar un trozo del aplicativo en su modo claro: paleta, títulos, párrafos y controles nativos en claro. Hoy no la usa ninguna página (las réplicas van en «Noche limeña» y fijan sus colores en su hoja). |

**Nombres reservados:** el prefijo `.vc-` también lo usa la réplica de Máquinas (`app-replica.css`: `.vc-field`, `.vc-control`, `.vc-status`…). Los componentes del tema no usan esos nombres; una página nueva no debe crear clases `.vc-*` propias.

### Cabecera y pie

El marcado de la cabecera y del pie **no cambia** (el de siempre, con el selector ES | EN; ver *Idioma*): el tema es solo CSS. Ya no hace falta `site-header--dark`. Los `<link>` de las páginas piden todos la misma versión de `main.css` (hoy `?v=18`), y se sube cuando cambia algún `@import`.

### El cielo del hero (`assets/js/shared/site-sky.js`)

Monta el motor del login (`features/aurora-sky.js`, `LoginSky`) en el hero de cualquier página:

```html
<head>
  …
  <script type="module" src="../../assets/js/shared/site-sky.js?v=15"></script>
</head>
…
<section class="hero" data-sky>
  <div class="container hero-grid">
    <div data-sky-text>            <!-- zona de calma: el cielo se serena detrás de estas letras -->
      <p class="eyebrow"><span aria-hidden="true"></span> …</p>
      <h1>… <span class="vc-accent">…</span></h1>
      <p class="section-lead">…</p>
    </div>
    <article class="vc-glass vc-glass--accent" data-sky-card>   <!-- la luna y la cruz no se esconden detrás -->
      <span class="vc-corners" aria-hidden="true"></span>
      …
    </article>
  </div>
</section>
```

- **Auto-inicio** sobre el primer `[data-sky]` (salvo `data-sky="manual"`). Crea `<div class="site-sky" aria-hidden="true"><canvas></canvas></div>` como primer hijo (o usa el que ya traiga el HTML).
- **API:** `initSiteSky(contenedor, { canvas, text, card, panel, accent, corners, onReachCard, onStorm, onActiveChange })` → `{ sky, active, refreshZones(), destroy() }`; `getSiteSky(contenedor)`. `data-sky-accent="amazonia"` cambia la paleta (pacifico, amazonia, chicha, paracas, titicaca, buganvilla).
- **Clases que pone en el hero:** `.sky-on` (WebGL pintando), `.sky-fallback` (sin WebGL), `.sky-done` (nacimiento terminado) y la variable `--storm` (0..1).
- **Zonas:** `setZones` con la caja real de las letras de `[data-sky-text]` (o, si no hay, el bloque del `h1`), `[data-sky-card]` y `[data-sky-panel]`; se recalculan al cambiar de tamaño, de idioma (`vc:langchange`) y al cargar la fuente.
- **Corchetes:** `onIntroReachCard` → `.is-closed` en los `.vc-corners` del hero (+ `.is-closing` en su `.vc-glass` 1.3 s y, dentro de los corchetes, un `.vc-frame` temporal con `aria-hidden`: el borde que aparece bajo la estela y los cuatro cometas, animados solo con `transform`/`opacity`). Si el cielo no avisa, a los `SKY_INTRO_MS + 300` ms igual.
- **Idioma:** espera a que el motor de idioma muestre la página (`html.i18n-pending`, máx. 800 ms) para no nacer a oscuras.

**Reglas de rendimiento**

1. Como máximo **un** canvas WebGL por página, y solo en el hero. Un segundo `[data-sky]` queda con el respaldo CSS (aviso en consola).
2. El cielo se **detiene** (`stop()`) cuando el hero sale de la vista y con la pestaña oculta; al volver sigue donde estaba. Detenido, `--storm` vuelve a 0. «A la vista» lo decide `observeVisible` (exportado por `site-sky.js`, también lo usa Acceso): IntersectionObserver que descuenta la cabecera pegada de arriba (en escritorio tapa lo que pasa por debajo) y pide al menos 120 px del hero a la vista. Así, al bajar del todo en una página corta (Contacto), el borde del hero que asoma bajo la cabecera, casi tapado por el fundido a la noche, ya no lo mantiene animando: se queda quieto su último fotograma.
3. El resto de fondos son CSS **estáticos**: la aurora y las estrellas del `body` son capas fijas compuestas una vez; el respaldo del hero no tiene animaciones.
4. Nada de `backdrop-filter` grande sobre el cielo vivo en móvil: por debajo de 1024 px el vidrio baja a 12 px de desenfoque y, sobre el cielo vivo, se quita (y sube la opacidad a `--glass-fill-strong`); las tarjetas de Acceso igual. La cabecera en móvil va sin desenfoque. `.vc-glass--flat` para listas largas.
5. Las animaciones del tema son de un solo uso y van en el compositor (`transform`, `opacity`). Única excepción: el filo de los campos al enfocar (`vc-field-edge`, `background-position` de un solo campo durante 850 ms; un `<input>` no admite pseudoelementos).
6. **Nada que dependa de `--storm` lleva `transition`.** El cielo ya cambia `--storm` poco a poco (pasos de 0.03); una transición se relanzaba en cada paso y dejaba una animación del hilo principal repintando la página toda la subtormenta.

**Rendimiento de animaciones (medido, octubre 2026).** Chrome con la GPU real del Mac (Apple M5, ANGLE Metal), escritorio 1366 × 900 @2x con CPU ×1 y teléfono 390 × 844 @2x con CPU ×4, en las 10 páginas: carga, hover/foco, ES → EN, scroll de arriba abajo y vuelta, y en Acceso la pantalla de carga del login; fotogramas por `requestAnimationFrame`, tareas largas y `page.tracing` (estilo, layout y pintado por fotograma, fotogramas del compositor). Lo que se corrigió:

| Causa | Antes → después |
| --- | --- |
| Transiciones atadas a `--storm` (borde de `.vc-glass` y de `.acc-surface`, filo de `.button`) | 14 s en reposo: repintados de la página en Inicio 423 → 57, Acceso 379 → 56, Contacto 419 → 57 |
| Cometas del cierre del marco con `background-position` + `border-color` | repintados durante el viaje: 68 → 2 (ahora `.vc-frame`, mismo recorrido y curva) |
| Inter llegaba después del primer layout (segundo layout completo) | `<link rel="preload" as="font" crossorigin>` en todas las páginas: en Máquinas (teléfono ×4) 139 + 125 ms de layout → uno de ~180 ms |
| Desenfoque de las tarjetas de Acceso sobre el cielo vivo en móvil | quitado (más opacas); contraste repetido sin fallos |

Medido y aceptado: el primer layout de la carga en teléfono ×4 (100–180 ms, antes de las animaciones; en las réplicas lo domina la réplica), un fotograma de 33–50 ms al empezar la transición de vista de ES → EN, y una tarea de ~40 ms una sola vez cuando el motor del cielo cambia de programa (`aurora-sky.js` es generado: se cambia en el aplicativo). El cielo cuesta en GPU ~7.7 ms por dibujo en escritorio @2x y 0.5–1.7 ms en teléfono (30 fps, mitad de resolución), sin fotogramas perdidos; si un equipo no sostiene el ritmo, el motor baja solo la resolución. Las capas fijas de aurora y estrellas no se repintan al hacer scroll.

**Accesibilidad:** canvas y decoraciones con `aria-hidden="true"`; foco visible en todo (lima; azul en campos; blanco en el botón primario); `prefers-reduced-motion` (el motor pinta una foto de larga exposición, sin entradas ni viajes de luz), `prefers-reduced-transparency` (vidrio y cabecera opacos, sin velos) y `forced-colors` (bordes del sistema, sin decoración).

**Sin WebGL, sin JavaScript o con `file://`** (los módulos no cargan desde archivo): el propio `[data-sky]` lleva la noche en CSS (estrellas, cortina de aurora con los colores del logo, línea de neón del horizonte y el mar) y un velo de calma detrás de `[data-sky-text]`.

**Página Acceso:** usa la cabecera, el pie, los botones (`.button` en «Abrir login oficial», `.button-secondary` en los demás), `.eyebrow`, `.vc-accent`, `.vc-num` y `.vc-checks` del sistema, y sus colores salen de los tokens. Lo propio es el escenario: sigue con su módulo (`features/acceso.js`) y no usa `data-sky`, así que no se pisan. Se evaluó pasarla a `initSiteSky` y **no encaja** sin perder nada: (1) aquí el cielo cubre solo la primera pantalla de un escenario mucho más alto, y `site-sky.js` pausa cuando sale de la vista el contenedor entero (Acceso pausa cuando sale el canvas: ahorra mientras se lee la franja de la demostración y el pie); (2) sin WebGL `site-sky.js` pone `.sky-fallback` en el contenedor y `components/sky.css` le pintaría su horizonte de neón al 72 % del escenario entero, en medio de las tarjetas (Acceso tiene su respaldo propio, `.acc-sea`, del alto de la primera pantalla); (3) su respaldo de cierre del marco (cuando el cielo no avisa o no hay WebGL) no llama a `onReachCard`, que es lo que dispara el marco completo de Acceso (corchetes que recorren el borde, chispas) y la celebración del login necesita saber si el cielo está a la vista. El motor es el mismo (`aurora-sky.js`, una sola descarga) y el arranque de los dos módulos es equivalente (espera al idioma, zonas con las cajas reales de las letras, `--storm`, pausa fuera de la vista con el mismo `observeVisible` de `site-sky.js`, que `acceso.js` importa: en Acceso no hay `[data-sky]`, así que importarlo no monta ningún cielo; la pestaña oculta la pausa el propio motor).

### Páginas del equipo: Clientes, Roles y Rutas

Las réplicas de los compañeros (`cliente.css`, `clientes-listado.css`, `apartadoRoles.css`, `rutas.css`) van en el **modo oscuro «Noche limeña» del aplicativo** (`src/theme/variables.scss` · `html.ion-palette-dark`): página `#0a1628`, barra `#0d1b30`, tarjetas `#111f36`, texto `#e2e8f0`, secundario `#cbd5e1`, apoyo `#94a3b8`, acento `#60a5fa` y los estados claros (`#4ade80`, `#fbbf24`, `#f87171`). Estructura y lógica intactas (el mismo HTML de la réplica y `rutas.js` sin cambios); todo sigue bajo su clase raíz. El directorio de clientes (APF2 de Ronald Puma) conserva su diseño y sus funciones, pero se reescribió al sistema del sitio: el escenario de la demo, JavaScript sin `innerHTML` y traducido, y sus pruebas (`tests/features/clientes-listado.test.js`).

- **Marcado común con la demo** (el de `pages/demo/maquinas.html`): hero `<section class="demo-hero demo-hero--compact" data-sky>` con `[data-sky-text]` y el aviso como `[data-sky-card]`; la réplica es `.demo-stage` (flota sobre el mar del hero) y además `.vc-glass .vc-glass--flat` con `<span class="vc-corners">` como primer hijo; la franja final es `.access-gate.vc-glass.vc-glass--accent` con su botón `.button` (sin flecha, como en el original: toma `--btn-gradient-tight` del sistema).
- **Marco opaco:** la superficie de la tarjeta (el `::after` de `.vc-glass`) es la noche del aplicativo y va **sin** `backdrop-filter`. Lo que toca los bordes se recorta con la misma esquina: la barra de Roles y los círculos de Clientes (`clip-path` con `var(--cut)`).
- **Elementos fijos dentro de la réplica** (la ventana de Rutas y la notificación de Clientes, `position: fixed`): `.vc-glass` aísla su apilamiento, así que el escenario lleva `z-index: 1` (la notificación queda encima del pie) y Rutas sube a `z-index: 30` mientras su ventana está abierta (`:has(.modal.abierto)`), para que el velo tape también la cabecera fija. Nada de `transform`, `filter` ni `clip-path` en el propio escenario: crearían un bloque contenedor o recortarían la ventana.
- **Botón primario de las réplicas:** el degradado de «Iniciar sesión» con el verde dentro del relleno de la derecha (`#0f6ef0` hasta 14 px del borde). En un botón estrecho el texto pasa del 80 % del ancho, donde `--btn-gradient` ya entra en el turquesa (medido: blanco 3.96:1 en «+ Añadir ruta»); así queda ≥ 4.66:1 bajo todo el texto.
- **Campos:** los del login (noche hundida, borde fino, filo de aurora `vc-field-edge` una vez al enfocar, contorno azul 2 px con teclado, rojo con `:user-invalid`, autocompletado oscuro), aplicados con las clases de cada réplica (en Clientes, sobre su `.input-box`).

## Caché, página 404, vista previa al compartir y logo

- **Caché del navegador** (`render.yaml`): los JS, CSS, diccionarios y fuentes se guardan un año (`immutable`); las imágenes, 1 día; las páginas HTML se revalidan siempre (cada despliegue se ve al instante). Es seguro porque **todo JS, CSS, diccionario y fuente se pide con `?v=NN` y con la misma versión en todo el sitio**: al cambiar un archivo se sube su `?v=` en todas sus referencias (HTML, `@import` de `main.css`, `url()` del CSS e `import` de los módulos). Lo comprueba `tests/sitio/cache.test.js`, que además compara con `main`: **si un archivo cambió y se sigue pidiendo con la misma versión, el CI falla** (sin esa subida, quien ya lo tenía seguiría con el viejo hasta un año). El sitio en Render se creó desde el panel, así que estas cabeceras, como las de seguridad, se copian en *Render › (el sitio) › Settings › Headers*.
- **Una sola hoja de estilos** (`sitio.css`): `main.css` sigue siendo el manifiesto y cada hoja se escribe en su archivo, pero las páginas cargan `sitio.css`, que es lo mismo en una sola petición. Con `main.css` el navegador pedía primero `main.css` y, al leerlo, sus 23 `@import`, todo antes de poder pintar. `tools/generar-css.mjs` pega las hojas en el orden de `main.css`, corrige sus `url()` y quita comentarios y sangría (sin reordenar ni reescribir reglas). **Al cambiar una hoja:** se sube su `?v=` en `main.css`, se ejecuta `node tools/generar-css.mjs` y se sube `sitio.css?v=` en las páginas. `tests/tools/generar-css.test.js` falla si `sitio.css` no está al día; comparado píxel a píxel, las 14 páginas se ven exactamente igual que con `main.css`.
- **Fuente recortada** (`tools/recortar-fuente.py`): Inter trae solo el ASCII, el español completo, la puntuación habitual y los símbolos del sitio que Inter tiene (151 caracteres; la Inter completa de Google Fonts tiene 2.849), sin cambiar la forma de ninguna letra: con el tamaño óptico de texto (opsz 14) la Inter completa es idéntica, letra por letra y en todos los pesos, a la que se servía. Conserva el eje de peso, las features que aplica el navegador y `tnum` (la única que pide el CSS). **Si el sitio escribe un carácter nuevo** que la fuente no tiene, `tests/sitio/fuente.test.js` falla y dice cuál: se añade a `CARACTERES` en el script, se vuelve a recortar y se sube el `?v=` de la fuente (en `base.css` y en el `preload` de las páginas). Las flechas, ✓ ✗ y ⌘ ya son de Inter (antes, de la fuente del sistema, con otro grosor). Los que Inter no tiene (☎ ✉ ✨ 👍…) se dibujan con una fuente del sistema; la prueba los lista en `SIN_GLIFO`.
- **Transición entre páginas** (`@view-transition` en `core/base.css`): al pasar de una página del sitio a otra, el navegador funde la vieja con la nueva (Chrome y Edge 126+, Safari 18.2+; los demás navegan como siempre) y la cabecera se queda quieta (`view-transition-name: cabecera`). Sin fundido con «reducir movimiento». Si una página en inglés se mostrara antes de su traducción, `lang-boot.js` se salta el fundido.
- **Instalable** (`site.webmanifest`): Chrome y Android instalan el sitio con su nombre, el color de la noche y el icono del aplicativo (192 y 512 px). Lo comprueba `tests/sitio/manifest.test.js`.
- **Revisión visual en cada PR** (`.github/workflows/visual.yml`): `tools/capturas.mjs` fotografía todas las páginas que se publican (sin `docs/`) en 3 anchos con la rama base y con el PR, servidas como en Render, y las compara (sin animaciones ni WebGL; el suavizado de bordes no cuenta). Las diferencias solo se informan: el resumen del job dice qué cambia y el artefacto trae las diferencias en rojo. Si la herramienta no puede fotografiar o comparar una página, el job sí falla.
- **CI que no derrocha minutos** (el repositorio es privado: cada job se cobra del cupo mensual, redondeado al minuto): cada job tiene `timeout-minutes` (sin él, uno colgado gastaría hasta 6 horas); Calidad corre en los PR, en `main` y a mano, no en cada push a una rama (al homologar las ramas se repetiría 6 veces el mismo commit); el flujo de ramas es un paso de Calidad y no un job aparte; y la revisión visual se salta cuando el PR no cambia el sitio (`tools/cambios-del-sitio.mjs`; un job saltado cuenta como aprobado). Node sale de `.node-version` en los workflows y en Render. Lo comprueba `tests/sitio/workflows.test.js`.
- **Workflows sin inyección de scripts** (`tests/sitio/workflows.test.js`): ningún `${{ … }}` va pegado dentro de un `run:`. Los valores que elige quien abre el PR (como el nombre de su rama) llegan por `env:` y el script los lee como `"$VARIABLE"`; pegados, unas comillas o un `;` en el nombre se ejecutarían como comandos (la prueba corre el script del flujo de ramas con nombres así). Cada acción se fija por **commit**, con su versión en un comentario (`actions/checkout@3d3c42e… # v7.0.1`): una etiqueta como `v7` puede moverse a otro código, un commit no. Además, el repositorio lo exige (*Settings › Actions › Require actions to be pinned to a full-length commit SHA*): un workflow con una acción sin fijar no arranca. Las versiones nuevas las propone **Dependabot** (`.github/dependabot.yml`): un PR al mes hacia `develop` para las acciones y otro para npm, solo con versiones de al menos 14 días. `tools/lighthouse.mjs` sí falla si accesibilidad, buenas prácticas o SEO bajan de 100.
- **Página 404** (`404.html`): Render la sirve sola, con estado 404, en cualquier ruta que no exista y a cualquier profundidad. Por eso todas sus rutas son **absolutas** (`/assets/…`, `/pages/…`), lleva `noindex` y no va al sitemap. Usa el cielo del hero, los atajos en una tarjeta de vidrio y su diccionario `en/error404.js`. Lo comprueba `tests/sitio/error404.test.js`.
- **Vista previa al compartir y SEO**: cada página lleva `link rel="canonical"`, Open Graph (`og:title`, `og:description`, `og:url`, `og:image` de 1200 × 630…) y `twitter:card` grande; `sitemap.xml` lista las mismas URL y `robots.txt` apunta a él. La descripción de cada página (la que Google muestra bajo el título) mide **110–160 caracteres**, en español y en inglés: más corta, Google la rellena con trozos de la página; más larga, la corta. Cada URL del sitemap lleva su `<lastmod>`: **al cambiar una página se pone la fecha de ese día**; la prueba la compara con el último commit que tocó el archivo. **Una página nueva** copia ese bloque de otra, cambia su URL y entra en el sitemap; lo comprueba `tests/sitio/seo.test.js`. La dirección pública es `https://web-vendingcom.onrender.com`: si cambia, cambia en esas etiquetas, en el sitemap, en `robots.txt` y en `tests/sitio/apoyo-sitio.js`.
- **Logo**: siempre `<picture>` con el WebP en tres densidades (`srcset` con `vendingcom-logo-180.webp 1x`, `-360.webp 2x` y `vendingcom-logo.webp 3x`: cada pantalla baja el que necesita) y el PNG de respaldo, y `width="577" height="162"` (la página no salta al cargarlo). El favicon es `favicon-32.png`, el icono de iPhone, `apple-touch-icon.png`, y `/favicon.ico` responde en la raíz. Lo comprueba `tests/sitio/logo.test.js`.

## Qué se publica y con qué cabeceras

- **Solo la web** (`tools/publicar.mjs`): Render ejecuta `node tools/publicar.mjs` (Build Command) y publica la carpeta `publico/` (Publish Directory), que lleva las páginas, `assets/`, y lo que piden el navegador y los buscadores en la raíz (404, favicon, robots, sitemap, manifiesto y `.well-known/`). Antes publicaba el repositorio entero: cualquiera podía abrir `/package.json`, `/tests/…`, `/tools/…`, `/.github/…` o `/node_modules/…`. **Si una página nueva necesita un archivo de otra carpeta**, se añade a `PUBLICADOS`: `tests/tools/publicar.test.js` arma la carpeta y comprueba que ninguna página, hoja, módulo, icono del manifiesto ni URL del sitemap pide algo que se haya quedado fuera.
- **Cabeceras** (`render.yaml`, copiadas en el panel de Render): además de la caché, la CSP sin nada en línea, `X-Frame-Options`, `nosniff` y `Referrer-Policy`, **`Permissions-Policy`** apaga cámara, micrófono, ubicación, pagos y USB (el sitio no los usa: tampoco un script que se colara), **`Cross-Origin-Opener-Policy: same-origin`** aísla la ventana, y el manifiesto sale como `application/manifest+json`. `tools/servidor-local.py` sirve el sitio con **todas** esas cabeceras, así que en el CI Chrome aplica la misma CSP que en producción: si bloqueara algo, lo diría en la consola y Lighthouse fallaría. Lo comprueban `tests/sitio/seguridad.test.js` y `tests/tools/servidor-local.test.js`.
- **security.txt** (`.well-known/security.txt`, RFC 9116): a quién avisar de un fallo de seguridad. Vence a los 12 meses: **cuando la prueba avise, se renueva `Expires`**.
- **Vigilancia de producción** (`.github/workflows/produccion.yml` con `tools/vigilar-produccion.mjs`): tras cada push a `main` (esperando hasta 10 min a que Render despliegue), cada lunes a las 8:00 y a mano, comprueba en vivo que cada archivo publicado es idéntico al del repositorio, que las cabeceras son las de `render.yaml` (el panel puede quedar distinto: se copian a mano), que lo de desarrollo da 404 (Render sigue sirviendo archivos de despliegues anteriores: se limpian con *Manual Deploy › Clear build cache & deploy*) y que a `security.txt` le quedan 30 días o más. Si algo falla, GitHub avisa por correo.
- **HTML y CSS válidos** (`tests/sitio/validez.test.js`, en `npm test`): `html-validate` revisa cada página con las reglas del estándar y las de accesibilidad, y `css-tree` compara cada declaración de cada hoja con la gramática de su propiedad (una propiedad mal escrita o un valor que no le corresponde, que el navegador ignoraría en silencio). Vale también para los módulos de los compañeros.

## Privacidad y datos estructurados

- **Política de privacidad** (`pages/privacidad/`): la exige la Ley N.° 29733 porque el formulario de Contacto recoge datos personales. Se enlaza desde el pie de todas las páginas (`common.footer.privacy`) y desde la casilla de consentimiento (se abre en otra pestaña para no perder lo escrito). Nombra cada dato que envía el formulario, los proveedores y dónde están (Google Cloud `us-west1`, Supabase en AWS `us-west-2`, Gmail y Render), el correo para ejercer los derechos y que no hay cookies. **Si el formulario pide un dato nuevo, o cambia un proveedor, primero se actualiza la política** (y su fecha): lo comprueba `tests/sitio/privacidad.test.js`.
- **Datos estructurados** (JSON-LD de schema.org, en el `<head>`): la portada describe la organización, el sitio y sus preguntas frecuentes (las mismas, letra por letra, que se ven); cada página interior, su ruta de navegación (`BreadcrumbList`), con las mismas URL que su canonical y el sitemap. No son JavaScript: la CSP no los bloquea. Lo comprueba `tests/sitio/datos-estructurados.test.js`. Una página nueva añade su bloque de migas.

## Reglas del sitio (desde el APF1)

- El HTML y el CSS sostienen todo el sitio por sí solos, en español. El JavaScript es **mejora progresiva**: el idioma (`assets/js/core/`), la aparición de las secciones al desplazarse (`assets/js/shared/animacion.js`: sin él, o con «reducir movimiento», todo se ve desde el principio), el envío de la solicitud de acceso (`assets/js/shared/access-request-form.js`), el módulo de rutas (`assets/js/features/rutas.js`), el directorio de clientes (`assets/js/features/clientes-listado.js`), el listado y el formulario de Máquinas (`assets/js/features/maquinas*.js` y `nueva-maquina.js`), el cielo de aurora de la página Acceso y su pantalla de carga al abrir el login (`assets/js/features/acceso*.js` + `aurora-sky.js`, WebGL; sin él queda el fondo CSS y el enlace del login navega solo) y el cielo del hero de las demás páginas (`assets/js/shared/site-sky.js`, mismo motor). Sin JavaScript la página se ve completa en español y el selector de idioma no se muestra.
- El formulario conserva su validación nativa de HTML y sigue siendo válido sin JavaScript; el script añade las reglas del auth-service (ver *Solicitud de acceso*) e intercepta el envío. Si el navegador no lo ejecuta, el formulario no queda roto.
- La navegación es mediante enlaces HTML relativos, siempre con `index.html` explícito (compatible con apertura directa vía `file://`).
- Todas las páginas enlazan la misma hoja, `sitio.css?v=NN` (generada desde `main.css`; ver *Una sola hoja de estilos*). **Cada `@import` dentro de `main.css` sigue llevando su propio `?v=`**, para que `main.css` también funcione suelto con la caché al día.
- El formulario usa validaciones nativas de HTML.
- Todas las páginas comparten header, navegación, identidad visual y footer.
- Los selectores `.faq-section`, `.preview-dashboard`, `.preview-machines` y `.preview-workflow` de `index.html` son anclas semánticas sin estilos propios (variantes previstas para un avance posterior).

## Idioma (ES | EN)

El sitio se lee en español o en inglés con el selector **ES | EN** de la cabecera, igual que el aplicativo (que usa Transloco). Es el mismo patrón visual de `app-language-switch` del login: una pastilla que se desliza a la opción elegida y un fundido suave entre idiomas.

### Cómo funciona

```text
<head>
  lang-boot.js   (síncrono)  lee 'vendingcom_landing_lang', pone <html lang> y, si es 'en',
                             oculta el contenido (html.i18n-pending) — tope de 700 ms
  sitio.css
  en/common.js   (defer) ┐
  en/<pagina>.js (defer) ├─ diccionarios: window.VC_I18N_EN
  core/i18n.js   (defer) ┘  motor: aplica el idioma, engancha el selector y muestra la página
```

- **El español es el HTML.** No existe un diccionario español: el motor guarda el texto original de cada nodo y atributo la primera vez y lo restaura al volver a ES, sin recargar. Así la versión en español es exactamente la de siempre (comprobado píxel a píxel).
- **El inglés vive en `assets/i18n/en/`**: un archivo común (`common.js`: cabecera, navegación, selector, pie y avisos compartidos de la demo) y uno por página. Cada archivo hace `window.VC_I18N_EN = Object.assign(window.VC_I18N_EN || {}, { 'clave': 'texto' })`.
- **Sin parpadeo:** al cargar en inglés el contenido espera oculto (`html.i18n-pending body { visibility: hidden }`, en `core/base.css`) hasta que el motor aplica la traducción; se muestra cuando ya corrieron los scripts de página con `defer`. Si algo falla, a los 700 ms se muestra igual (en español, con `<html lang="es">` para que el lector de pantalla no lo lea con voz inglesa): nunca queda en blanco. Si `i18n.js` no llega a correr (no cargó o lo bloquearon), al terminar la carga la página se muestra ya en español y el selector se oculta (no haría nada); el selector sí ocupa su sitio desde la primera pintura, para que la navegación no salte cuando el motor llega tarde.
- **Persistencia:** la elección se guarda en `localStorage` (`vendingcom_landing_lang`) y vale para todas las páginas, al recargar y en las demás pestañas abiertas.
- **Fundido:** el cambio usa `document.startViewTransition` si el navegador lo tiene; si no, o si la persona pide menos movimiento (`prefers-reduced-motion`), el cambio es directo y la pastilla no se desliza.
- **CSP:** todo son scripts propios (`script-src 'self'`), sin código en línea ni `onclick`: el motor engancha los clics. Tampoco hay estilos en línea (`style-src 'self'`, sin `'unsafe-inline'`): ni `style="…"` en el HTML ni en el que arman los scripts, que cambian estilos con `element.style` (la CSP lo permite).

### Cómo se marca un texto

| Marcado | Qué traduce |
| --- | --- |
| `data-i18n="clave"` | El texto del elemento. Si el elemento tiene hijos (un icono, una flecha `<span>→</span>`, un `<strong>`), solo cambia **sus propios nodos de texto** y los hijos quedan intactos; con varios nodos de texto la traducción es una lista, uno por nodo y en orden (p. ej. `['Fewer isolated tasks.', 'More connected decisions.']` para un `<h2>` con `<br>`). Nunca se usa `innerHTML`. |
| `data-i18n-attr="placeholder:clave; aria-label:clave2"` | Atributos (`placeholder`, `aria-label`, `title`, `alt`, `value`, `content`…), varios separados por `;`. |
| `<title data-i18n="…">` y `<meta name="description" data-i18n-attr="content:…">` | Título y descripción de la página. |

- **Claves:** `<pagina>.<seccion>.<clave>` (p. ej. `index.hero.title`); las comunes, `common.*`. Si falta una clave, se queda el español.
- **Textos que genera JavaScript** (avisos del formulario, filas y ventana de rutas): `window.vcT('clave', 'Texto en español con {dato}', { dato: valor })` devuelve el texto en el idioma activo. El script escucha `document.addEventListener('vc:langchange', …)` (detalle `{ lang }`) para repintar lo que ya mostró.
- **API global:** `vcLang()` → `'es' | 'en'`; `vcT(clave, textoEs, params)`; `vcSetLang(lang)`; `vcApplyI18n(raiz)` vuelve a aplicar el idioma a un trozo de página.
- **Avisos de validación de los formularios:** el navegador escribe los suyos («Completa este campo») en el idioma del navegador, no en el de la página. Con la página en inglés, el motor les cambia el texto por los de `common.validation.*` (`setCustomValidity` al fallar el campo; mientras se escribe se rehace en inglés y se quita cuando el campo ya es válido, al volver a enviar y al cambiar de idioma). En español no se toca nada: quedan los del navegador. La validación sigue siendo la nativa de HTML, en todos los formularios y sin código por página, salvo Contacto: allí `access-request-form.js` pone sus propios avisos (las reglas del auth-service, en el idioma de la página) y el motor los respeta (solo cambia los que puso él).
- **Los datos no se traducen**, igual que en el aplicativo: nombres de clientes, ubicaciones, rutas, almacenes y personas de la demostración se quedan como están; se traduce la interfaz (etiquetas, estados de catálogo, fechas, avisos). En rutas el estado se guarda en español (`Activo`) y solo se traduce la etiqueta que se ve.
- **Terminología:** la misma del aplicativo en inglés (Dashboard, Customers, Collections, Operations, Sign in…).

### El selector

Va dentro de `.nav-shell`, justo antes del botón de la cabecera, con este marcado en **todas** las páginas:

```html
<div class="lang-switch" role="group" aria-label="Idioma" data-i18n-attr="aria-label:common.lang.aria"><button type="button" class="lang-option" data-lang="es" aria-pressed="true">ES</button><button type="button" class="lang-option" data-lang="en" aria-pressed="false">EN</button><span class="lang-thumb" aria-hidden="true"></span></div>
```

Los estilos están en `components/header.css` (la cabecera es siempre la oscura del tema). La posición de la pastilla sale de `<html lang>`, que fija `lang-boot.js` antes de pintar, así que al cargar en inglés ya aparece en EN sin deslizarse. En móvil se ancla arriba a la derecha, a la altura de la marca, sin añadir alto a la cabecera. El motor pone `lang` y `title` (Español / English) en cada botón y mantiene `aria-pressed`.

### Añadir una página o un texto

1. En el `<head>`: `lang-boot.js` (síncrono, antes del `<link>` de estilos) y, después, `en/common.js`, `en/<pagina>.js` e `i18n.js`, los tres con `defer` y en ese orden. Los scripts propios de la página, también con `defer` y después de estos.
2. Marca cada texto visible, título, descripción, `alt`, `aria-label`, `placeholder` y `value` de botones con `data-i18n` / `data-i18n-attr`.
3. Escribe el inglés en `assets/i18n/en/<pagina>.js` (natural, no literal; reutiliza los términos del aplicativo).
4. Si un `<option>` sin `value` se traduce, añádele `value` con el texto español para que lo enviado no cambie.

## Matriz de cumplimiento APF1

| Requisito del entregable | Implementación en el proyecto |
| --- | --- |
| Página principal | `index.html` |
| Mínimo 3 páginas internas | Se incluyen 9: soluciones, contacto, acceso, panel demo, máquinas, nueva máquina, rutas, clientes y roles. |
| Header con logo y navegación | Presente en las 10 páginas HTML mediante la clase `site-header`. |
| Body estructurado | Uso de `main`, `section`, `article`, `aside`, `nav`, encabezados y contenido semántico. |
| Footer | Presente en las 10 páginas HTML mediante la clase `site-footer`. |
| Textos, listas y enlaces | Distribuidos en inicio, soluciones, demostración, contacto y acceso. |
| Tabla de datos | Tabla de estado operativo en `pages/demo/index.html`. |
| Imágenes o multimedia | Logo oficial VENDINGCOM en header y footer, con texto alternativo. |
| Formulario sin JavaScript | `pages/contacto/index.html`, con nombre, correo, mensaje y validación nativa HTML. El envío al aplicativo se añadió después como mejora progresiva, sin quitar esa validación. |
| CSS básico | Colores en `core/tokens.css`, tipografía y controles en `core/base.css`, espaciado y adaptación en las capas de página y `core/responsive.css`. |

## Matriz de cumplimiento APF2

Enfoque del APF2: **diseño profesional + responsividad (CSS avanzado)**. Las cifras se cuentan en las hojas de `assets/css/` (sin `sitio.css`, que las repite).

| Requisito del entregable | Implementación en el proyecto |
| --- | --- |
| Paleta de colores profesional | Tema «Noche del Pacífico», la del login del aplicativo: 89 variables en `core/tokens.css` (noche `#030914`, azul `#1F86FF`, turquesa `#39D6CF`, lima `#8CC63F`), con contraste medido (ver *Tema*). Muestrario vivo: `docs/tema.html`. |
| Tipografías externas (Google Fonts) | **Inter, de Google Fonts** (licencia OFL, `assets/fonts/OFL.txt`), alojada en el sitio en lugar de enlazada a `fonts.googleapis.com`: la CSP solo admite fuentes propias, no se envía a Google la IP de cada visitante y se precarga. Un solo archivo variable con todos los pesos (400–900), recortado a los caracteres que escribe el sitio (34 KB en lugar de 48; lo vigila `tests/sitio/fuente.test.js`). |
| Iconos (Font Awesome o similar) | Iconos **SVG propios** (52 en las páginas, más `assets/images/icons/`), sin Font Awesome ni CDN: la CSP solo admite recursos del sitio. Las flechas, ✓ ✗ y ⌘ del texto, con la propia Inter. |
| Adaptación a desktop, tablet y móvil | 94 reglas `@media` con cortes de 350 a 1180 px. Las 13 páginas, comprobadas en Chrome a 1440, 820 y 390 px, sin desplazamiento horizontal. |
| Flexbox | `display: flex` en 110 reglas (cabecera, botones, tarjetas, filas de la demo). |
| Grid Layout | `display: grid` en 93 reglas, con 112 plantillas de filas y columnas (rejillas de tarjetas, héroes, réplicas). |
| Transiciones (hover, botones) | 89 transiciones y 101 estilos `:hover` (botones, tarjetas, enlaces, selector ES \| EN). |
| Animaciones básicas | 42 animaciones `@keyframes` (corchetes de luz, cielo, carga del login), el cielo animado del encabezado la **aparición de las secciones al desplazarse** (`assets/js/shared/animacion.js`) y el **fundido entre páginas** (`@view-transition`). Todas respetan «reducir movimiento». |
| Imágenes adaptativas | El logo en `<picture>` con WebP en tres densidades (1x, 2x y 3x) y PNG de respaldo, con `width`/`height`; medidas fluidas con `clamp()` en 71 reglas; `max-width: 100%` en las imágenes. |
| Distribución equilibrada | Contenedor con ancho máximo (`.container`), rejillas Grid y espaciado de los tokens en todas las páginas. |
| Rendimiento (además) | Una sola hoja de estilos (`sitio.css`) en lugar de 24 peticiones encadenadas. Lighthouse (móvil): accesibilidad, buenas prácticas y SEO 100 en todas las páginas medidas; en local, el rendimiento pasó de 77–80 a 89–92 y las peticiones por página de ~36 a ~14 con la hoja única. |

## Demostración del aplicativo

La demostración sigue una organización por funcionalidad (`pages/demo/`). El panel enlaza con una réplica estática del módulo de máquinas construida directamente a partir de la estructura y los estilos del proyecto original. Incluye:

- Barra superior degradada, buscador, filtros, tarjetas y paginación con el mismo patrón visual del aplicativo.
- Estado y nivel de llenado dentro de cada tarjeta de máquina.
- Estados reales: Activa, Inactiva, Mantenimiento y Fuera de servicio.
- Búsqueda y filtros seleccionables con controles HTML.
- Ficha resumida de una máquina.
- Formulario de registro presentado como ventana modal, con los campos y la jerarquía del aplicativo original.

La réplica está aislada en `assets/css/pages/app-replica.css` (todos sus selectores usan el prefijo `.vc-`) para no mezclar los estilos del aplicativo con los de la landing. Su referencia técnica corresponde a los componentes originales `machines-list` y `machine-form-modal` del proyecto VENDINGCOM.

Los datos son ficticios y la página lo informa de manera visible. Ningún formulario modifica el sistema original.

Con JavaScript la réplica funciona como el módulo real, igual que Rutas:
- el buscador filtra por código, serie o modelo (sin tildes);
- los filtros por estado y la paginación funcionan;
- el ojo rellena la «Vista de ficha» con esa máquina;
- «Nueva máquina» crea o edita (`?editar=VEND-…`) y vuelve al listado, con el aviso y la tarjeta resaltada.

Lo registrado vive en `sessionStorage` y se borra al cerrar la pestaña. Las fechas del ejemplo son relativas a hoy, para que siempre haya mantenimientos al día, próximos y vencidos. Sin JavaScript queda la maqueta estática.

## Fidelidad de la réplica

La réplica del módulo de Máquinas (`pages/demo/maquinas.html`) se contrastó contra `features/machines` del aplicativo y reproduce su comportamiento real:

| Elemento | Fuente en el aplicativo |
| --- | --- |
| Subtítulo `VEND-000001 · Snacks` | `subtitle()` = `code · machineTypeName`; código de 6 dígitos |
| Tipos de máquina | catálogo `MACHINE_TYPE`: Snacks, Bebidas frías, Café, Combinada |
| Umbrales de llenado | `.fill-badge`: `low` < 40 %, `mid` 40–69 %, `high` ≥ 70 % |
| Colores de llenado | `#eafaf0/#0f7a37`, `#fef6e0/#b45309`, `#fdeaea/#c0392b` |
| Aviso de mantenimiento | `.maint-dot`: `overdue` `#b42318/#fdecec`, `soon` `#9a6a00/#fff4d6` |
| Estados de mantenimiento | `none` (Sin programar) · `ok` · `soon` (≤ 7 días) · `overdue` |
| Paginación | `size = 10` por página |
| Estados de máquina | catálogo `MACHINE_STATUS`: Activa, Inactiva, En mantenimiento, Fuera de servicio |

Los datos son ficticios pero internamente coherentes: el mantenimiento de cada máquina en el panel corresponde al aviso que muestra su tarjeta en la lista, y las fechas producen el estado que se exhibe.

### Panel principal (`pages/demo/index.html`)

La réplica del panel se contrastó contra `features/dashboard` y reproduce su estructura y valores:

| Elemento | Fuente en el aplicativo |
| --- | --- |
| Barra superior | `--brand-grad-header`: `linear-gradient(105deg, #0d6fe4, #1a8cf0 46%, #63b62d 116%)` |
| Avatar | `--brand-grad-avatar`: `linear-gradient(140deg, #1f86ff, #7dc832)` |
| Menú lateral | 248 px, secciones Operación y Administración, activo `#eaf3ff` / `#0b6fff` |
| Indicadores | los 4 `cardDefs` reales con sus tonos: verde, azul, morado, naranja. Cuentan lo que hay en la demo (`assets/js/features/panel.js`), como `dashboardDe()` en `core/demo/demo-data.ts` |
| Tonos | `#13b65a`/`#e8faef`, `#1674ff`/`#e8f2ff`, `#7c4dff`/`#f0eaff`, `#ff8a00`/`#fff4df` |
| Rendimiento del mes | las 4 tarjetas de `dashboard-rankings` con sus textos vacíos reales |
| Cortes responsive | 1180 px (el menú pasa a hamburguesa) y 720 px, como `dashboard.page.scss` |

Dos diferencias deliberadas con el aplicativo:

- **Ortografía:** el `es.json` del panel del aplicativo escribe «Operacion», «Maquinas activas», «Contrasena cambiada»… sin tildes. La réplica las corrige y `tests/sitio/ortografia.test.js` vigila que no vuelvan.
- **Indicadores:** cuentan lo que hay en la demo, en lugar de cifras fijas:
  - máquinas activas: las de `maquinas-datos.js`, y suben al crear una;
  - rutas activas: las «Activo» de la demo de Rutas;
  - clientes activos: los 4 del directorio;
  - recaudación: S/ 0.00, coherente con «Sin ventas este mes».

  `tests/features/panel.test.js` compara cada número con su módulo. Los módulos que no están en la demo son marcadores sin enlace, con el aviso «Disponible en el aplicativo completo», en lugar de `#`.

Los iconos e ilustración provienen del propio aplicativo (`assets/dashboard/`), copiados a `assets/images/app-icons/` e `illustrations/`, para que la iconografía sea la misma y no una imitación.

## Solicitud de acceso

El formulario de `pages/contacto/index.html` pide **la demostración** (`requestType` 3) al aplicativo:

```text
formulario  ──POST (JSON)──▶  /api/v1/auth/access-requests  (auth-service, Cloud Run)
                                     │
                                     └──▶ correo al instante con el enlace a la demostración
                                               │
                                               └──▶ el aplicativo real con datos de prueba, sin cuenta
                                                         │
                                                         └──▶ «Contratar» desde dentro: elige un plan y
                                                              la solicitud llega a la bandeja del dueño
                                                              de la plataforma, que revisa y crea la cuenta
```

Los campos se traducen al contrato del servicio: `nombre` → `fullName`, `correo` → `email`, `telefono` → `phoneNumber` y el mensaje → `reason`. La web solo pide la demostración: contratar se decide dentro, con el producto visto (`assets/js/shared/access-request-form.js`). Contacto y la tarjeta «Solicita autorización» de Acceso cuentan este mismo flujo.

**Validación: las mismas reglas que el auth-service y el aplicativo.** El auth-service rechaza con un 400 lo que no las cumple, así que la web las comprueba antes de enviar, con los mismos literales: `access-request-form.js` lleva una copia literal de `access-request-rules.ts` del aplicativo (que repite las de `ReglasSolicitudAcceso` del backend) y las pruebas usan la misma tabla de casos que los otros dos (`tests/shared/access-request-form.test.js`).

| Campo (contrato) | Normalización | Regla | Sin JavaScript |
| --- | --- | --- | --- |
| Nombre (`fullName`) | Al salir del campo y al enviar: sin espacios en los extremos y cada racha interior → uno | 3 a 150 caracteres y al menos una letra; obligatorio | `minlength="3"`, `maxlength="150"`, `required` |
| Correo (`email`) | Al salir del campo y al enviar: sin espacios en los extremos y en minúsculas | `^[a-z0-9_%+-]+(?:\.[a-z0-9_%+-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$` y hasta 120; obligatorio | `type="email"`, `required` (sin `pattern`: con el flag `v` de los navegadores la clase `[a-z0-9_%+-]` es inválida y el atributo se ignoraría; además distingue mayúsculas; sin `maxlength`: ver abajo) |
| Celular (`phoneNumber`) | Al escribir o pegar: el campo solo admite dígitos y como mucho 9; pegar o teclear «+51 987 654 321», «0051…», «987-654-321» o «(987) 654.321» deja `987654321` | 9 dígitos que empiezan por 9; opcional | `pattern="9[0-9]{8}"`, `maxlength="20"`, `inputmode="numeric"` |
| Mensaje (`reason`) | Al enviar: sin espacios en los extremos | Hasta 500; opcional | — (sin `maxlength`: ver abajo) |

- Los espacios son una clase **explícita** (los ASCII más NBSP, espacio de cifra, NNBSP y BOM, que llegan al pegar), nunca `\s` ni `trim()`: no significan lo mismo en Java y en JavaScript. Las pruebas lo fijan con los casos del aplicativo (los invisibles en los extremos) y con U+3000, que `trim()` y `\s` sí tocan y Java no: un correo que empieza por U+3000 no vale y dos U+3000 entre «Ana» y «Torres» no se colapsan.
- **El correo y el mensaje no llevan `maxlength`:** el navegador recorta **en silencio** lo que se pega. Medido en Chrome: un correo de 123 caracteres «…@empresa.com.pe» quedaba en «…@empresa.com», **otro correo válido** al que se mandaría el acceso, y un mensaje de 614 perdía el final sin aviso. Sin el atributo, lo pegado se queda entero y la regla explica el máximo (120 y 500) con su aviso. Sin JavaScript el formulario no se envía (`<noscript>`), así que el atributo no protegía ningún envío. El celular sí lo lleva (20): lo que pasa de ahí queda bloqueado con su aviso, no se convierte en otro número válido.
- **`type="email"` añade las reglas del navegador** a la del servicio, y no coinciden del todo (se acepta así, a propósito): es **más estricto** con dominios que no existen en DNS (una etiqueta que empieza o acaba en guion, o de más de 63 caracteres, como `maria@-empresa.com`): el navegador lo marca con **su** aviso (en inglés, el de `common.validation.email`), no con el nuestro, y no se llega a enviar; y es **más permisivo** con los dominios con tildes o eñes: Chrome guarda `maria@ñandú.pe` como `maria@xn--and-6ma2c.pe` (punycode), que la regla y el servicio aceptan y que se puede entregar, aunque el aviso de «enviado» lo nombra así. Ninguno de los dos casos produce un 400.
- Cada campo fija su aviso con `setCustomValidity` (los textos del aplicativo, en español en el script y en inglés en `contacto.validation.*` de `assets/i18n/en/contacto.js`): el navegador enseña **ese** texto en su globo y marca el campo (`:user-invalid`). Como el evento `submit` solo llega con el formulario ya válido, la validez se fija antes: al escribir, al salir del campo y al pulsar el botón (también con Intro). Al cambiar de idioma se repintan.
- Se envía lo normalizado; el teléfono y el mensaje vacíos viajan como `""` (el servicio los guarda como no enviados).
- **400 con detalle por campo** (`VALIDATION_ERROR`, el auth-service nuevo): además de `message` («phoneNumber: El celular…»), trae `fieldErrors: [{ field, message }]`. Cada error de un campo de la página se pone en ese campo (su globo; el foco va al primero en el orden del formulario) y el aviso lo explica sin el nombre técnico. Con el mismo dato el envío se frena (fallaría igual); al cambiar el campo, se quita. En inglés el campo dice «Please check this field.» y el aviso es el propio (el servicio responde en español). Sin `fieldErrors` (el backend anterior, u otro código) se muestra `message` como siempre.
- **Privacidad:** la página nunca dice si un correo ya tiene usuario: el aviso de «enviado» es el mismo para cualquier correo y no se lee nada de la respuesta (el auth-service tampoco consulta los usuarios en este envío).
- **Solicitud repetida:** si el mismo correo vuelve a pedir el mismo tipo de solicitud dentro de la ventana del auth-service (`auth.access-request.request-cooldown-minutes`, 10 minutos por omisión), el servicio contesta el mismo 200 `ACCESS_REQUEST_RECEIVED`, pero no crea otra solicitud ni reenvía el correo. Como la página no puede distinguirla (ni debe: delataría que ese correo pidió acceso hace poco), el aviso de «enviado» no promete un correo nuevo: dice a todos que, si ya lo pidieron hace poco, no hace falta repetirlo y no les llegará otro (el mismo criterio que `/solicitar-acceso` del aplicativo). Lo fijan las pruebas «solicitud repetida» de `tests/shared/access-request-form.test.js`, en español y en inglés.
- **Orden de despliegue:** esta web (más estricta que el backend anterior y compatible con él) sale antes que el auth-service nuevo; al revés, la web en producción daría 400 a quien escriba un fijo o un correo que la regla nueva no admite.

**Formularios sin datos en la dirección** (`tests/sitio/formularios.test.js`): un formulario por GET pone lo escrito en la URL (historial y registros del servidor), y Render contesta a un POST con una página vacía. Por eso el de Contacto va por POST (sin JavaScript no puede enviarse, y un `<noscript>` lo dice); los de la demostración (Clientes, Roles, Nueva máquina, Rutas, muestrario) no llevan `name` en sus campos: el navegador valida igual y la confirmación se ve, pero lo escrito no sale de la página; y el buscador de Máquinas sí va por GET (`role="search"`), porque buscar un código no es un dato personal.

**Diálogos accesibles:** las ventanas que un script abre (Rutas, la ficha de Clientes, la carga del login en Acceso) llevan `aria-modal="true"` y, mientras están abiertas, dejan **inerte** el resto de la página (atributo `inert`): ni el Tab ni el lector de pantalla salen de ellas; al cerrarlas el foco vuelve a donde estaba. Las réplicas estáticas de un formulario modal (`clientes/cliente.html`, `demo/nueva-maquina.html`) son contenido normal: un `<section>` con su título (`aria-labelledby`), no diálogos.

**Trampa para robots** en Contacto: un campo (`.vc-trampa`) que una persona no ve, no alcanza con el teclado (`tabindex="-1"`) ni oye con un lector de pantalla (`aria-hidden`). Un robot que rellena todo lo rellena: entonces el formulario contesta «enviado» y no manda nada. No sustituye al límite del auth-service (por correo y por conexión), lo complementa, y no es un dato personal: nunca se envía.

**Requisito de despliegue:** el origen donde se publique este sitio debe estar en la variable `CORS_ALLOWED_ORIGINS` del auth-service. Sin eso el navegador bloquea el envío, aunque el formulario esté bien.

## Flujo de acceso

- **Vista previa del sistema:** recorre la simulación pública incluida en este proyecto.
- **Solicitar acceso:** dirige al formulario para pedir autorización y credenciales.
- **Ya tengo acceso:** lleva directamente al bloque para usuarios que ya recibieron credenciales.
- **Acceso al sistema:** explica los dos pasos y contiene el único enlace externo al aplicativo público. El login real valida si las credenciales son correctas.

La URL `https://vendingcom-app.onrender.com/` aparece una sola vez en los HTML, dentro de `pages/acceso/index.html`. Así se evita que una persona intente entrar sin comprender que primero necesita autorización.

### «Abrir login oficial»: misma pestaña y pantalla de carga

El enlace abre el login en **la misma pestaña** (sin `target="_blank"`; la flecha es `→`). Su `href` es el de siempre: sin JavaScript (o con `file://`) navega igual, solo que sin pantalla de carga. Con JavaScript (`features/acceso.js`, estilos `.acc-launch` en `pages/access.css`, marcado al final de `pages/acceso/index.html`, oculto con `hidden`):

1. **Al acercarse** al botón (puntero encima, foco o pulsación): una sola vez, `GET /actuator/health` del auth-service para **despertarlo** (Cloud Run escala a cero), con `mode: 'no-cors'`, `cache: 'no-store'`, `credentials: 'omit'`, sin referer y `keepalive` (sobrevive al cambio de página). No lleva datos y la respuesta no se lee; el origen ya estaba en `connect-src` (la CSP no cambia) y, al ser `no-cors`, no depende de `CORS_ALLOWED_ORIGINS`. Además la capa se **prepara**: se maqueta sin pintarse (`.is-primed`: `visibility: hidden`, sin puntero, fuera del árbol de accesibilidad), para que al pulsar el primer fotograma solo tenga que pintarla.
2. **Al pulsar** (clic normal; Ctrl/Cmd/Mayús + clic o el botón del medio siguen abriendo otra pestaña o ventana, cosa del navegador): `preventDefault`, el cielo celebra y queda cargado (`boost()` + `charge(true)`, si está a la vista), y sale la **pantalla de carga**: la noche por encima de toda la página (degradado quieto, **sin `backdrop-filter`**), la luz del botón vuela al **Pulso de aurora** del login (`login-pulse.scss`: la máquina expendedora del logo dentro de sus arcos azul y lima, que respira cada 2.4 s, con ondas, un producto que cae y corchetes que laten) y la tarjeta entra en 0.7 s. Al terminar esa entrada (`animationend` de `acc-launch-in`, con 150 ms de reserva) se navega con `location.assign(href)`. **Menos movimiento:** se navega en el acto y la capa queda quieta (los arcos en la pose del logo, con un parpadeo suave de opacidad).
3. **Si el servidor tarda**, la capa sigue animada (solo `transform`/`opacity`, en el compositor) y a los **4 s** añade «Conectando con el servidor…» y los segundos reales (`acceso.launch.*` en `assets/i18n/en/acceso.js`; la plantilla de los segundos va en `data-template`, traducida con `data-i18n-attr`).
4. **Accesible:** es un diálogo modal (`role="dialog"`, `aria-modal`, nombre = el título); el foco entra al abrirse (anillo turquesa alrededor del halo con teclado) y el resto de la página queda `inert`. El aviso de espera va en una región viva (`role="status"`) que existe desde que se abre; los segundos no se anuncian. **Esc** cierra la capa y detiene la navegación (`window.stop()`).
5. **Al volver con Atrás** (la página sale de la caché de ida y vuelta: `pagehide`/`pageshow` con `persisted`) la capa ya no está, nada queda inerte, el cielo deja de estar cargado y el foco vuelve al botón.

**Medido** (Chrome con la GPU del equipo y con la CPU ×4, escritorio 1366 × 900 y teléfono 390 × 844; el login y el auth-service, con un doble local en el mismo nombre de host: nada llega a producción): la capa se ve en el primer fotograma tras el clic (la luz del botón a los ~7 ms; la noche al 30 % a los ~90 ms) y se navega a los ~750 ms; **60 fps sin fotogramas perdidos** durante la entrada y la espera en los cuatro casos; contraste sobre el peor fotograma (texto oculto, píxel más claro detrás de cada línea, un ciclo entero del pulso): título ≥ 16.7:1, «Conectando con el servidor…» ≥ 10.5:1 y los segundos ≥ 12.8:1, en ES y EN, escritorio y móvil, sin WebGL y con menos movimiento. Para que las ondas del pulso no bajen el contraste del título (una onda turquesa lo dejaba en 5:1), el texto va sobre una placa de noche fundida por los bordes (`.acc-launch-copy::before`).
