# VENDINGCOM · Taller de Programación

Landing académica estática de VENDINGCOM, construida con HTML5 y CSS3 para el APF1. Su arquitectura de carpetas espeja la organización `core / shared / features` del aplicativo real (Angular + Ionic).

## Páginas

- `index.html`: presentación principal (shell de entrada, espejo de `home/`).
- `pages/soluciones/index.html`: módulos y capacidades.
- `pages/demo/`: demostración con datos ficticios (espejo de `features/dashboard` y `features/machines`).
- `pages/clientes/cliente.html`: registro demostrativo de un cliente, enlazado desde el panel de la demo (espejo de `features/customers` · customer-form-modal).
- `pages/apartadoRoles/roles.html`: administración de roles y permisos, enlazada desde el panel de la demo (espejo de `features/admin` · roles).
- `pages/demo/rutas.html`: gestión de rutas con búsqueda, filtro y formulario, enlazada desde el panel de la demo (espejo de `features/routes`).
- `pages/contacto/index.html`: formulario demostrativo con validación HTML.
- `pages/acceso/index.html`: punto único de acceso al login oficial del aplicativo (espejo de `features/auth`).

## Estructura

- `pages/<feature>/` — una carpeta por página/feature, con `index.html` (= `features/<x>/pages/` de la app).
- `assets/css/core/` — tokens, base y responsive: la capa transversal (= `core/` de la app).
- `assets/css/components/` — header y footer reutilizables (= `shared/ui`).
- `assets/css/pages/` — una hoja por página/feature (= el `.scss` de cada feature).
- `assets/js/core/` — motor de idioma (`i18n.js`) y su arranque (`lang-boot.js`) (= `core/i18n` de la app).
- `assets/i18n/en/` — diccionarios en inglés: `common.js` y uno por página.
- `assets/images/brand/` — identidad de marca; `assets/images/icons/` — iconografía reutilizable.
- `docs/ARQUITECTURA.md` — decisiones, mapa página ↔ feature real y reglas del proyecto.

## Idioma

Todas las páginas se leen en español o en inglés con el selector **ES | EN** de la cabecera. El español es el propio HTML; el inglés vive en `assets/i18n/en/`. La elección se recuerda en el navegador y se aplica sin parpadeo al cargar. Cómo marcar textos y añadir páginas: sección *Idioma* de `docs/ARQUITECTURA.md`.

## Flujo de ramas

`feature/<nombre>` → (PR) → `develop` → (PR) → `main`. Ningún cambio entra directo a `main`; el detalle y las reglas están en `docs/ARQUITECTURA.md`.

## Ejecución local

Abre `index.html` en el navegador o inicia un servidor estático en esta carpeta.

## Alcance

- El JavaScript (idioma, formulario de la demostración, módulo de rutas y el cielo de aurora de la página Acceso: `assets/js/features/acceso*.js` + `aurora-sky.js`, WebGL; sin él queda el fondo CSS) vive en `assets/js/` y `assets/i18n/`, es propio y no carga librerías externas; sin él, el sitio se ve completo en español.
- Solo recuerda en el navegador el idioma elegido (localStorage) y las rutas de la demo (sessionStorage); el único envío es el formulario de solicitud al auth-service.
- No contiene credenciales ni claves de servicios.
- La demostración no se conecta con producción.
