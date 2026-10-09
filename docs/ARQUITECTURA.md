# Arquitectura del proyecto

## Enfoque

El sitio utiliza una arquitectura estática por capas, proporcional al alcance del APF1, y **espeja la organización del aplicativo real VENDINGCOM** (Angular + Ionic), que estructura su código en `core/` (infraestructura transversal), `shared/` (componentes reutilizables) y `features/` (28 dominios verticales, uno por módulo). Este patrón *feature-first* (core–shared–features) es el más extendido en front-ends modernos: cada funcionalidad vive en su propia carpeta y lo transversal se concentra en un solo lugar.

## Estructura

```text
Web_-vendingcom/
├── index.html                    # Shell de entrada (espejo de home/ en la app)
├── pages/                        # Una carpeta por feature (espejo de features/<x>/pages/)
│   ├── soluciones/
│   │   └── index.html            # Catálogo de módulos y capacidades
│   ├── contacto/
│   │   └── index.html            # Formulario demostrativo con validación HTML
│   ├── acceso/
│   │   └── index.html            # Punto único de autorización e ingreso (espejo de features/auth)
│   ├── demo/                     # Feature de demostración
│       ├── index.html            # Panel general (espejo de features/dashboard)
│       ├── maquinas.html         # Estado de máquinas (espejo de features/machines · machines-list)
│       ├── nueva-maquina.html    # Registro demostrativo (espejo de machine-form-modal)
│       └── rutas.html            # Gestión de rutas (aporte del equipo; espejo de features/routes)
│   ├── clientes/                 # Feature Clientes (aporte del equipo), enlazada desde el panel de la demo
│   │   └── cliente.html          # Registro demostrativo de un cliente (espejo de customer-form-modal)
│   └── apartadoRoles/            # Feature Roles (aporte del equipo), enlazada desde el panel de la demo
│       └── roles.html            # Administración de roles y permisos (espejo de features/admin · roles)
├── assets/                       # Recursos presentacionales
│   ├── css/
│   │   ├── main.css              # Único punto de entrada: manifiesto de capas (espejo de app.routes.ts)
│   │   ├── core/                 # Capa transversal (espejo de core/ en la app)
│   │   │   ├── tokens.css        # Design system: colores y medidas de VENDINGCOM
│   │   │   ├── base.css          # Normalización, tipografía y controles base
│   │   │   └── responsive.css    # Adaptaciones de pantalla globales
│   │   ├── components/           # Reutilizables entre páginas (espejo de shared/ui)
│   │   │   ├── header.css
│   │   │   └── footer.css
│   │   └── pages/                # Una hoja por página/feature (espejo del .scss de cada feature)
│   │       ├── home.css
│   │       ├── solutions.css
│   │       ├── demo.css
│   │       ├── app-replica.css   # Réplica del módulo Máquinas (prefijo .vc-)
│       ├── app-dashboard.css # Réplica del Panel principal (prefijo .vd-)
│   │       ├── contact.css
│   │       ├── access.css
│   │       ├── cliente.css       # Réplica del formulario Nuevo cliente; todo dentro de .clientes-stage
│   │       ├── apartadoRoles.css # Réplica del módulo Roles; todo dentro de .roles-stage
│   │       └── rutas.css         # Réplica del módulo Rutas; todo dentro de .rutas-stage
│   ├── js/
│   │   ├── core/                 # Infraestructura transversal (= core/ de la app)
│   │   │   ├── lang-boot.js      # Arranque síncrono del idioma, en <head> antes de pintar
│   │   │   └── i18n.js           # Motor de idioma ES | EN (= core/i18n · Transloco)
│   │   ├── shared/               # Transversal (= shared/ de la app)
│   │   │   ├── access-request-form.js  # Envío del formulario de la demostración
│   │   │   └── animacion.js      # Reservado para el siguiente avance; vacío en APF1
│   │   └── features/             # Un archivo por feature que lo necesite
│   │       ├── acceso-boot.js    # Arranque síncrono de Acceso: marco abierto hasta que nace el cielo
│   │       ├── acceso.js         # Módulo: conecta el cielo con la página: zonas de calma, corchetes, celebración
│   │       ├── aurora-sky.js     # GENERADO con esbuild desde vendingcom-app login-sky.ts @9ca8d030; no se edita a mano
│   │       └── rutas.js          # Buscador, filtro y alta/edición/baja de rutas (sessionStorage)
│   ├── i18n/
│   │   └── en/                   # Diccionarios en inglés (el español es el propio HTML)
│   │       ├── common.js         # Cabecera, navegación, selector, pie y avisos de la demo
│   │       └── <pagina>.js       # Uno por página: index, soluciones, contacto, acceso, demo,
│   │                             #   maquinas, nueva-maquina, rutas, clientes, roles
│   └── images/
│       ├── brand/
│       │   └── vendingcom-logo.png   # Identidad de marca (header, footer y favicon)
│       └── icons/
│           ├── vending.svg           # Iconografía reutilizable de las feature-cards
│           ├── inventory.svg
│           └── activity.svg
└── docs/
    ├── ARQUITECTURA.md           # Decisiones y reglas del proyecto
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
| `assets/css/core/` | `core/` | Infraestructura transversal: tokens (design system), base y responsive. |
| `assets/css/components/` | `shared/ui` | Componentes visuales compartidos (header, footer). |
| `assets/css/pages/` | `.scss` de cada feature | Estilos aislados por página; ninguna hoja importa estilos de otra. |
| `assets/images/brand/` · `icons/` | branding vs iconos compartidos | Identidad de marca separada de la iconografía reutilizable. |
| `assets/js/core/` | `core/i18n` (Transloco) | Motor de idioma y su arranque, comunes a todas las páginas. |
| `assets/i18n/en/` | `i18n/en.json` de cada feature | Diccionarios en inglés: uno común y uno por página. |
| `assets/js/shared/` | `shared/directives/` | Comportamiento reutilizable (envío del formulario de solicitud). |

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
| *(roadmap)* `pages/demo/ops-center/` | `features/ops-center` | ADM · SUP |
| *(roadmap)* `pages/demo/crecimiento/` | `features/growth` | ADM |
| *(roadmap)* `pages/demo/rutas/` | `features/route-visits` | ADM · SUP · OPE |

## Identidad visual

Los colores provienen del aplicativo VENDINGCOM y viven únicamente en `assets/css/core/tokens.css`:

- Azul marino: `#06162D`
- Azul principal: `#126FFF`
- Azul brillante: `#1F86FF`
- Verde de marca: `#8CC63F`
- Fondo: `#F6F9FE`
- Texto: `#0B1736`

El azul se utiliza para acciones principales. El verde se reserva para estados positivos y acentos pequeños. Los fondos son blancos o muy claros para evitar saturación visual.

## Reglas del APF1

- El HTML y el CSS sostienen todo el sitio por sí solos, en español. El JavaScript es **mejora progresiva**: el idioma (`assets/js/core/`), el envío de la solicitud de acceso (`assets/js/shared/access-request-form.js`), el módulo de rutas (`assets/js/features/rutas.js`) y el cielo de aurora de la página Acceso (`assets/js/features/acceso*.js` + `aurora-sky.js`, WebGL; sin él queda el fondo CSS). Sin JavaScript la página se ve completa en español y el selector de idioma no se muestra.
- El formulario conserva su validación nativa de HTML y sigue siendo válido sin JavaScript; el script solo intercepta el envío. Si el navegador no lo ejecuta, el formulario no queda roto.
- `assets/js/shared/animacion.js` se conserva vacío y no está enlazado en ninguna página.
- La navegación es mediante enlaces HTML relativos, siempre con `index.html` explícito (compatible con apertura directa vía `file://`).
- Todas las páginas enlazan la hoja de estilos como `main.css?v=14` (la misma versión en todas), y **cada `@import` dentro de `main.css` lleva su propio `?v=`**: la versión del `<link>` no invalida los archivos importados, así que sin esto un navegador con caché seguiría usando capas antiguas.
- El formulario usa validaciones nativas de HTML.
- Todas las páginas comparten header, navegación, identidad visual y footer.
- La estructura está preparada para incorporar JavaScript en un siguiente avance sin reorganizar el proyecto (`assets/js/shared/` espeja `shared/directives/` de la app).
- Los selectores `.faq-section`, `.preview-dashboard`, `.preview-machines` y `.preview-workflow` de `index.html` son anclas semánticas sin estilos propios (variantes previstas para un avance posterior).

## Idioma (ES | EN)

El sitio se lee en español o en inglés con el selector **ES | EN** de la cabecera, igual que el aplicativo (que usa Transloco). Es el mismo patrón visual de `app-language-switch` del login: una pastilla que se desliza a la opción elegida y un fundido suave entre idiomas.

### Cómo funciona

```text
<head>
  lang-boot.js   (síncrono)  lee 'vendingcom_landing_lang', pone <html lang> y, si es 'en',
                             oculta el contenido (html.i18n-pending) — tope de 700 ms
  main.css
  en/common.js   (defer) ┐
  en/<pagina>.js (defer) ├─ diccionarios: window.VC_I18N_EN
  core/i18n.js   (defer) ┘  motor: aplica el idioma, engancha el selector y muestra la página
```

- **El español es el HTML.** No existe un diccionario español: el motor guarda el texto original de cada nodo y atributo la primera vez y lo restaura al volver a ES, sin recargar. Así la versión en español es exactamente la de siempre (comprobado píxel a píxel).
- **El inglés vive en `assets/i18n/en/`**: un archivo común (`common.js`: cabecera, navegación, selector, pie y avisos compartidos de la demo) y uno por página. Cada archivo hace `window.VC_I18N_EN = Object.assign(window.VC_I18N_EN || {}, { 'clave': 'texto' })`.
- **Sin parpadeo:** al cargar en inglés el contenido espera oculto (`html.i18n-pending body { visibility: hidden }`, en `core/base.css`) hasta que el motor aplica la traducción; se muestra cuando ya corrieron los scripts de página con `defer`. Si algo falla, a los 700 ms se muestra igual (en español, con `<html lang="es">` para que el lector de pantalla no lo lea con voz inglesa): nunca queda en blanco. Si `i18n.js` no llega a correr (no cargó o lo bloquearon), al terminar la carga la página se muestra ya en español y el selector se oculta (no haría nada); el selector sí ocupa su sitio desde la primera pintura, para que la navegación no salte cuando el motor llega tarde.
- **Persistencia:** la elección se guarda en `localStorage` (`vendingcom_landing_lang`) y vale para todas las páginas, al recargar y en las demás pestañas abiertas.
- **Fundido:** el cambio usa `document.startViewTransition` si el navegador lo tiene; si no, o si la persona pide menos movimiento (`prefers-reduced-motion`), el cambio es directo y la pastilla no se desliza.
- **CSP:** todo son scripts propios (`script-src 'self'`), sin código en línea ni `onclick`: el motor engancha los clics.

### Cómo se marca un texto

| Marcado | Qué traduce |
| --- | --- |
| `data-i18n="clave"` | El texto del elemento. Si el elemento tiene hijos (un icono, una flecha `<span>→</span>`, un `<strong>`), solo cambia **sus propios nodos de texto** y los hijos quedan intactos; con varios nodos de texto la traducción es una lista, uno por nodo y en orden (p. ej. `['Fewer isolated tasks.', 'More connected decisions.']` para un `<h2>` con `<br>`). Nunca se usa `innerHTML`. |
| `data-i18n-attr="placeholder:clave; aria-label:clave2"` | Atributos (`placeholder`, `aria-label`, `title`, `alt`, `value`, `content`…), varios separados por `;`. |
| `<title data-i18n="…">` y `<meta name="description" data-i18n-attr="content:…">` | Título y descripción de la página. |

- **Claves:** `<pagina>.<seccion>.<clave>` (p. ej. `index.hero.title`); las comunes, `common.*`. Si falta una clave, se queda el español.
- **Textos que genera JavaScript** (avisos del formulario, filas y ventana de rutas): `window.vcT('clave', 'Texto en español con {dato}', { dato: valor })` devuelve el texto en el idioma activo. El script escucha `document.addEventListener('vc:langchange', …)` (detalle `{ lang }`) para repintar lo que ya mostró.
- **API global:** `vcLang()` → `'es' | 'en'`; `vcT(clave, textoEs, params)`; `vcSetLang(lang)`; `vcApplyI18n(raiz)` vuelve a aplicar el idioma a un trozo de página.
- **Avisos de validación de los formularios:** el navegador escribe los suyos («Completa este campo») en el idioma del navegador, no en el de la página. Con la página en inglés, el motor les cambia el texto por los de `common.validation.*` (`setCustomValidity` al fallar el campo; mientras se escribe se rehace en inglés y se quita cuando el campo ya es válido, al volver a enviar y al cambiar de idioma). En español no se toca nada: quedan los del navegador. La validación sigue siendo la nativa de HTML, en todos los formularios y sin código por página.
- **Los datos no se traducen**, igual que en el aplicativo: nombres de clientes, ubicaciones, rutas, almacenes y personas de la demostración se quedan como están; se traduce la interfaz (etiquetas, estados de catálogo, fechas, avisos). En rutas el estado se guarda en español (`Activo`) y solo se traduce la etiqueta que se ve.
- **Terminología:** la misma del aplicativo en inglés (Dashboard, Customers, Collections, Operations, Sign in…).

### El selector

Va dentro de `.nav-shell`, justo antes del botón de la cabecera, con este marcado en **todas** las páginas:

```html
<div class="lang-switch" role="group" aria-label="Idioma" data-i18n-attr="aria-label:common.lang.aria"><button type="button" class="lang-option" data-lang="es" aria-pressed="true">ES</button><button type="button" class="lang-option" data-lang="en" aria-pressed="false">EN</button><span class="lang-thumb" aria-hidden="true"></span></div>
```

Los estilos están en `components/header.css` (variante para cabecera oscura: `.site-header--dark`). La posición de la pastilla sale de `<html lang>`, que fija `lang-boot.js` antes de pintar, así que al cargar en inglés ya aparece en EN sin deslizarse. En móvil se ancla arriba a la derecha, a la altura de la marca, sin añadir alto a la cabecera. El motor pone `lang` y `title` (Español / English) en cada botón y mantiene `aria-pressed`.

### Añadir una página o un texto

1. En el `<head>`: `lang-boot.js` (síncrono, antes del `<link>` de estilos) y, después, `en/common.js`, `en/<pagina>.js` e `i18n.js`, los tres con `defer` y en ese orden. Los scripts propios de la página, también con `defer` y después de estos.
2. Marca cada texto visible, título, descripción, `alt`, `aria-label`, `placeholder` y `value` de botones con `data-i18n` / `data-i18n-attr`.
3. Escribe el inglés en `assets/i18n/en/<pagina>.js` (natural, no literal; reutiliza los términos del aplicativo).
4. Si un `<option>` sin `value` se traduce, añádele `value` con el texto español para que lo enviado no cambie.

## Matriz de cumplimiento APF1

| Requisito del entregable | Implementación en el proyecto |
| --- | --- |
| Página principal | `index.html` |
| Mínimo 3 páginas internas | Se incluyen 6: soluciones, contacto, acceso, panel demo, máquinas y nueva máquina. |
| Header con logo y navegación | Presente en las 7 páginas HTML mediante la clase `site-header`. |
| Body estructurado | Uso de `main`, `section`, `article`, `aside`, `nav`, encabezados y contenido semántico. |
| Footer | Presente en las 7 páginas HTML mediante la clase `site-footer`. |
| Textos, listas y enlaces | Distribuidos en inicio, soluciones, demostración, contacto y acceso. |
| Tabla de datos | Tabla de estado operativo en `pages/demo/index.html`. |
| Imágenes o multimedia | Logo oficial VENDINGCOM en header y footer, con texto alternativo. |
| Formulario sin JavaScript | `pages/contacto/index.html`, con nombre, correo, mensaje y validación nativa HTML. El envío al aplicativo se añadió después como mejora progresiva, sin quitar esa validación. |
| CSS básico | Colores en `core/tokens.css`, tipografía y controles en `core/base.css`, espaciado y adaptación en las capas de página y `core/responsive.css`. |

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
| Menú lateral | 248 px, secciones Operacion y Administracion, activo `#eaf3ff` / `#0b6fff` |
| Indicadores | los 4 `cardDefs` reales con sus tonos: verde, azul, morado, naranja |
| Tonos | `#13b65a`/`#e8faef`, `#1674ff`/`#e8f2ff`, `#7c4dff`/`#f0eaff`, `#ff8a00`/`#fff4df` |
| Rendimiento del mes | las 4 tarjetas de `dashboard-rankings` con sus textos vacíos reales |
| Cortes responsive | 1180 px (el menú pasa a hamburguesa) y 720 px, como `dashboard.page.scss` |

Los iconos e ilustración provienen del propio aplicativo (`assets/dashboard/`), copiados a `assets/images/app-icons/` e `illustrations/`, para que la iconografía sea la misma y no una imitación.

## Solicitud de acceso

El formulario de `pages/contacto/index.html` envía la solicitud al aplicativo:

```text
formulario  ──POST──▶  /api/v1/auth/access-requests  (auth-service, Cloud Run)
                              │
                              ├──▶ correo al solicitante: "en revisión"
                              └──▶ bandeja del administrador en el aplicativo
                                        │
                                        └──▶ aprobar → crear usuario → correo con
                                             el código para definir su contraseña
```

Los campos se traducen al contrato del servicio: `nombre` → `fullName`, `correo` → `email`, y el motivo junto al mensaje forman `reason`.

**Requisito de despliegue:** el origen donde se publique este sitio debe estar en la variable `CORS_ALLOWED_ORIGINS` del auth-service. Sin eso el navegador bloquea el envío, aunque el formulario esté bien.

## Flujo de acceso

- **Vista previa del sistema:** recorre la simulación pública incluida en este proyecto.
- **Solicitar acceso:** dirige al formulario para pedir autorización y credenciales.
- **Ya tengo acceso:** lleva directamente al bloque para usuarios que ya recibieron credenciales.
- **Acceso al sistema:** explica los dos pasos y contiene el único enlace externo al aplicativo público. El login real valida si las credenciales son correctas.

La URL `https://vendingcom-app.onrender.com/` aparece una sola vez en los HTML, dentro de `pages/acceso/index.html`. Así se evita que una persona intente entrar sin comprender que primero necesita autorización.
