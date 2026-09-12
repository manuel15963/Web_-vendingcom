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
│   │   ├── shared/               # Transversal (= shared/ de la app)
│   │   │   ├── access-request-form.js  # Envío del formulario de la demostración
│   │   │   └── animacion.js      # Reservado para el siguiente avance; vacío en APF1
│   │   └── features/             # Un archivo por feature que lo necesite
│   │       └── rutas.js          # Buscador, filtro y alta/edición/baja de rutas (sessionStorage)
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
| `assets/js/shared/` | `shared/directives/` | Reservado para comportamiento reutilizable del siguiente avance. |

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

- El HTML y el CSS sostienen todo el sitio por sí solos. El único JavaScript es `assets/js/shared/access-request-form.js`, que envía la solicitud de acceso al aplicativo.
- Ese script es una **mejora progresiva**: el formulario conserva su validación nativa de HTML y sigue siendo válido sin JavaScript; el script solo intercepta el envío. Si el navegador no lo ejecuta, el formulario no queda roto.
- `assets/js/shared/animacion.js` se conserva vacío y no está enlazado en ninguna página.
- La navegación es mediante enlaces HTML relativos, siempre con `index.html` explícito (compatible con apertura directa vía `file://`).
- Todas las páginas enlazan la hoja de estilos como `main.css?v=4`, y **cada `@import` dentro de `main.css` lleva su propio `?v=`**: la versión del `<link>` no invalida los archivos importados, así que sin esto un navegador con caché seguiría usando capas antiguas.
- El formulario usa validaciones nativas de HTML.
- Todas las páginas comparten header, navegación, identidad visual y footer.
- La estructura está preparada para incorporar JavaScript en un siguiente avance sin reorganizar el proyecto (`assets/js/shared/` espeja `shared/directives/` de la app).
- Los selectores `.faq-section`, `.preview-dashboard`, `.preview-machines` y `.preview-workflow` de `index.html` son anclas semánticas sin estilos propios (variantes previstas para un avance posterior).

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
