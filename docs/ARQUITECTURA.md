# Arquitectura del proyecto

## Enfoque

El sitio utiliza una arquitectura estática por capas, proporcional al alcance del APF1. Se separan las páginas, los recursos visuales, el sistema de estilos y la documentación para evitar archivos mezclados en la raíz.

## Estructura

```text
taller de programacion/
├── index.html                  # Punto de entrada público
├── pages/                      # Vistas internas
│   ├── soluciones.html
│   ├── contacto.html
│   ├── acceso.html             # Punto único de autorización e ingreso
│   └── demo/                   # Feature de demostración
│       ├── index.html          # Panel general
│       ├── maquinas.html       # Estado de máquinas
│       └── nueva-maquina.html  # Registro demostrativo
├── assets/                     # Recursos presentacionales
│   ├── css/
│   │   ├── main.css            # Único punto de entrada de estilos
│   │   ├── tokens.css          # Colores y medidas del design system
│   │   ├── base.css            # Normalización, tipografía y controles base
│   │   ├── components/         # Header y footer reutilizables
│   │   ├── pages/              # Estilos separados por página/feature
│   │   │   └── app-replica.css # Réplica aislada de las pantallas reales
│   │   └── responsive.css      # Adaptaciones de pantalla
│   ├── js/
│   │   └── animacion.js        # Reservado para el siguiente avance; vacío en APF1
│   └── images/
│       └── vendingcom-logo.png
└── docs/
    ├── ARQUITECTURA.md         # Decisiones y reglas del proyecto
    └── legacy/                 # Archivo inicial conservado por trazabilidad
```

## Patrón aplicado

Se usa el patrón **separación de responsabilidades**:

- `index.html` y `pages/` contienen estructura y contenido semántico.
- `assets/css/main.css` carga las capas visuales en un orden controlado.
- `assets/css/tokens.css` actúa como design system y concentra la identidad de VENDINGCOM.
- `assets/css/components/` contiene elementos compartidos como header y footer.
- `assets/css/pages/` evita mezclar las reglas de inicio, soluciones, demo y contacto.
- `assets/images/` contiene solamente recursos gráficos.
- `docs/` registra las decisiones técnicas para facilitar mantenimiento y exposición.

## Identidad visual

Los colores provienen del aplicativo VENDINGCOM:

- Azul marino: `#06162D`
- Azul principal: `#126FFF`
- Azul brillante: `#1F86FF`
- Verde de marca: `#8CC63F`
- Fondo: `#F6F9FE`
- Texto: `#0B1736`

El azul se utiliza para acciones principales. El verde se reserva para estados positivos y acentos pequeños. Los fondos son blancos o muy claros para evitar saturación visual.

## Reglas del APF1

- No se utiliza JavaScript.
- `assets/js/animacion.js` se conserva vacío y no está enlazado en ninguna página.
- La navegación es mediante enlaces HTML relativos.
- El formulario usa validaciones nativas de HTML.
- Todas las páginas comparten header, navegación, identidad visual y footer.
- La estructura está preparada para incorporar JavaScript en un siguiente avance sin reorganizar el proyecto.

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
| Formulario sin JavaScript | `pages/contacto.html`, con nombre, correo, mensaje y validación nativa HTML. |
| CSS básico | Colores en `tokens.css`, tipografía y controles en `base.css`, espaciado y adaptación en las capas de página y `responsive.css`. |

## Demostración del aplicativo

La demostración sigue una organización por funcionalidad (`pages/demo/`). El panel enlaza con una réplica estática del módulo de máquinas construida directamente a partir de la estructura y los estilos del proyecto original. Incluye:

- Barra superior degradada, buscador, filtros, tarjetas y paginación con el mismo patrón visual del aplicativo.
- Estado y nivel de llenado dentro de cada tarjeta de máquina.
- Estados reales: Activa, Inactiva, Mantenimiento y Fuera de servicio.
- Búsqueda y filtros seleccionables con controles HTML.
- Ficha resumida de una máquina.
- Formulario de registro presentado como ventana modal, con los campos y la jerarquía del aplicativo original.

La réplica está aislada en `assets/css/pages/app-replica.css` para no mezclar los estilos del aplicativo con los de la landing. Su referencia técnica corresponde a los componentes originales `machines-list` y `machine-form-modal` del proyecto VENDINGCOM.

Los datos son ficticios y la página lo informa de manera visible. Ningún formulario modifica el sistema original.

## Flujo de acceso

- **Vista previa del sistema:** recorre la simulación pública incluida en este proyecto.
- **Solicitar acceso:** dirige al formulario para pedir autorización y credenciales.
- **Ya tengo acceso:** lleva directamente al bloque para usuarios que ya recibieron credenciales.
- **Acceso al sistema:** explica los dos pasos y contiene el único enlace externo al aplicativo público. El login real valida si las credenciales son correctas.

La URL `https://vendingcom-app.onrender.com/` aparece una sola vez en los HTML, dentro de `pages/acceso.html`. Así se evita que una persona intente entrar sin comprender que primero necesita autorización.
