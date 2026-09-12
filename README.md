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
- `assets/images/brand/` — identidad de marca; `assets/images/icons/` — iconografía reutilizable.
- `docs/ARQUITECTURA.md` — decisiones, mapa página ↔ feature real y reglas del proyecto.

## Flujo de ramas

`feature/<nombre>` → (PR) → `develop` → (PR) → `main`. Ningún cambio entra directo a `main`; el detalle y las reglas están en `docs/ARQUITECTURA.md`.

## Ejecución local

Abre `index.html` en el navegador o inicia un servidor estático en esta carpeta.

## Alcance

- El único JavaScript es el del formulario de la demostración y el del módulo de rutas; ambos viven en `assets/js/` y no cargan librerías externas.
- No almacena ni envía datos.
- No contiene credenciales ni claves de servicios.
- La demostración no se conecta con producción.
