# Landing page · Dr. Jhon Serna · Medicina Funcional

Página de venta de los cuatro servicios del portafolio Digestión Vital: valoración personalizada 1:1 (USD 95), atención integral con nutrición (USD 145) y programas Digestión Vital de 3 meses (USD 850) y 6 meses (USD 1.450).

## Estructura

- `index.html`: la landing completa (estilos y scripts incluidos).
- Los logos y las fotos principales van incluidos dentro de `index.html`. Las fotos de "Mi proceso" (`img/proceso-*.jpg`), del equipo (`img/equipo-*.jpg`) y de la galería profesional están en la carpeta `img/`.

## Recorrido después de elegir servicio

| Paso | Página | Qué hace |
|---|---|---|
| 1 | `pago.html?plan=consulta` · `integral` · `dv3` · `dv6` | Resumen del servicio, datos del paciente (nombre, correo, WhatsApp) y botón de pago con Mercado Pago |
| 2 | `agenda.html?plan=...` (mismos planes) | Confirma el pago y muestra la agenda de Calendly del servicio |
| 3 | `bienvenida.html?plan=...` (mismos planes) | Video de bienvenida y lo que sigue |
| Controles | `agenda.html?plan=control` | Agenda de controles para pacientes del programa (sin pago) |

Las páginas comparten `assets/flujo.css` y `assets/flujo.js`. Todo lo que se cambia está en el bloque `CONFIG` al inicio de `assets/flujo.js`:

- `calendly`: enlaces de Calendly de la consulta 1:1, la primera vez del programa y los controles.
- `mercadoPago`: enlace de pago de cada servicio (vacío mientras no esté conectado).
- `videoBienvenida`: enlace de YouTube, Vimeo o archivo `.mp4` para cada servicio.
- `pagoHabilitado` (en `PLANES`): los programas `dv3` y `dv6` están en `false` hasta confirmar la profesional de psicología y coaching; la página de pago muestra el resumen sin dejar pagar. El enlace anterior `plan=programa` abre `dv6`.
- `modoPrueba`: `true` mientras Mercado Pago no esté conectado; el botón simula un pago aprobado.

### Al conectar Mercado Pago

1. En cada preferencia o link de pago, configurar las URL de regreso:
   - Aprobado: `https://drjhonsernafuncional.com/agenda.html?plan=consulta` (o `plan=programa`)
   - Pendiente: la misma URL de la agenda (la página muestra "pago en proceso")
   - Rechazado: `https://drjhonsernafuncional.com/pago.html?plan=consulta&estado=fallido`
   - Activar el regreso automático (`auto_return: approved`).
2. Pegar el enlace de pago en `CONFIG.mercadoPago` y cambiar `modoPrueba` a `false`.
3. La agenda lee el estado que Mercado Pago agrega a la URL (`collection_status`, `payment_id`). Para confirmar cada pago de forma segura hace falta además un servidor que reciba las notificaciones (webhook) de Mercado Pago.

### Al agendar en Calendly

La agenda está insertada en la página y, cuando el paciente termina de agendar, Calendly avisa y la página pasa sola al video de bienvenida. Como respaldo hay un botón "Ya agendé mi cita". También se puede configurar en cada evento de Calendly la redirección a `bienvenida.html?plan=...`.

## Enlaces de la landing

Al final de `index.html` está el bloque `ENLACES`: cada botón de compra de la sección de servicios lleva a `pago.html` con su plan. Ahí también van Términos y Privacidad.

## Portafolio de productos

`productos.html` muestra los 5 productos de la línea Teambiotics con filtros, buscador y una ficha por producto. Las fotos están en `img/productos/`. La sección "Portafolio" de `index.html` lleva a esta página.

Por ahora es solo portafolio: sin precios, carrito ni pago (`ventas: false` en el bloque `TIENDA` de `productos.html`). La página ya tiene listos el carrito y el pago con Mercado Pago (modo de prueba, precio de prueba de 100.000 por caja). Para activarlos: `ventas: true` y conectar el servidor de pago con la cuenta de Mercado Pago del Dr. Jhon.

## Publicación

Sitio estático, sin compilación, publicado con GitHub Pages en el dominio del archivo `CNAME`.
