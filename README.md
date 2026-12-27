# Landing page · Dr. Jhon Serna · Medicina Funcional

Página de venta de los cuatro servicios del portafolio Digestión Vital: valoración personalizada 1:1 (USD 99), atención integral con nutrición (USD 199) y programas Digestión Vital de 3 meses (USD 949) y 6 meses (USD 1.999).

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
- `videoBienvenida`: enlace de YouTube, Vimeo o archivo `.mp4` para cada servicio.
- `pagoHabilitado` (en `PLANES`) y `modoPrueba`: solo cuentan mientras no haya servidor de pagos. El enlace anterior `plan=programa` abre `dv6`.
- `whatsapp`: número de contacto con indicativo; vacío no muestra enlace.
- `calendly.controlNutricion` y `calendly.controlEmocional`: agendas de control pendientes. Se abren con `agenda.html?plan=control&con=nutricion` y `&con=emocional`.
- Los programas `dv3` y `dv6` están en `pagoHabilitado: false` solo para el modo de prueba. Al conectar el servidor quedan a la venta; para impedirlo, poner `activo` en `false` en su fila de `catalogo`.

### Servidor de pagos

Usa Supabase y Mercado Pago Checkout Pro (API de Orders). Todo está en `supabase/`:

- `migrations/`: tablas `catalogo` (precios), `tienda` (descuentos y envío), `pedidos`, `pagos` y `trm`. Ninguna se puede leer desde la página.
- `functions/pagos/`: en Supabase queda instalado un archivo corto que importa `index.ts` de una versión fija de este repositorio (la del commit que aparece en su dirección). Para actualizar el servidor se sube el cambio y se vuelve a instalar con el commit nuevo. da los precios en pesos, crea el pago, recibe los avisos de Mercado Pago y confirma cada pedido. `correo-bienvenida.js` arma el correo que recibe el paciente; ahí se completan el WhatsApp y los enlaces de controles.

Los servicios están en USD y se cobran en pesos con la TRM oficial del día (datos.gov.co). El paciente ve el valor en pesos antes de pagar y el enlace vence en 24 horas. La agenda solo se abre si el servidor confirma el pago en Mercado Pago.

Para conectarlo, en la cuenta de Supabase del Dr. Jhon:

1. Crear el proyecto, aplicar la migración y desplegar la función `pagos` con `verify_jwt` desactivado (ver `supabase/config.toml`).
2. Guardar los secretos en Supabase, nunca en este repositorio, que es público:
   - `MP_ACCESS_TOKEN`: credencial de la cuenta de Mercado Pago del Dr. Jhon.
   - `RESEND_API_KEY`, `CORREO_REMITENTE` y `CORREO_AVISOS`: correos de confirmación al paciente y al Dr. Jhon. Sin ellos se cobra igual, pero no salen correos.
3. En la aplicación de Mercado Pago, **Configuración de webhooks**: poner la dirección de la función terminada en `/aviso` y marcar el evento **Order (Mercado Pago)**. Se hace una vez en Prueba y otra en Producción.
4. Hacer una compra de prueba con credenciales y comprador de prueba de Mercado Pago.
5. Pegar la dirección de la función en `servidor`, en `assets/pagos.js`. Desde ese momento la página cobra de verdad.

Envío de una sola caja, desde Manizales: $15.000 al Eje Cafetero, $22.000 a la mayoría del país, $32.000 y $45.000 a zonas de difícil acceso. Se cambia en `tienda.envio` (`tarifas` por departamento, `otros` para el resto) y en el respaldo de `assets/tienda.js`. Desde 2 cajas es gratis.

`terminos.html` y `privacidad.html` son borradores sin enlazar. Tras revisarlos, se quita el `noindex`, se completan los datos marcados como pendientes y se ponen en `terminos` y `privacidad` de `assets/flujo.js` y de `ENLACES` en `index.html`.

Para cambiar un precio o suspender un servicio se edita su fila en `catalogo` (`usd`, `cop`, `activo`). Los precios en USD escritos en la landing y en `assets/flujo.js` se cambian aparte.

El plan gratuito de Supabase pausa los proyectos con poca actividad durante 7 días; con el proyecto en pausa no se puede cobrar.

### Al agendar en Calendly

La agenda está insertada en la página y, cuando el paciente termina de agendar, Calendly avisa y la página pasa sola al video de bienvenida. Como respaldo hay un botón "Ya agendé mi cita". También se puede configurar en cada evento de Calendly la redirección a `bienvenida.html?plan=...`.

## Enlaces de la landing

Al final de `index.html` está el bloque `ENLACES`: cada botón de compra de la sección de servicios lleva a `pago.html` con su plan. Ahí también van Términos y Privacidad.

## Portafolio de productos

- `productos.html`: catálogo con filtros y buscador.
- `biometa.html`, `gulhel.html`, `essenza.html`, `star-protect.html`, `prodermio.html`: una página por producto, para la publicidad.
- `assets/tienda.js` y `assets/tienda.css`: datos de los productos, precios, promociones, carrito y estilos. Todas las páginas de la tienda los comparten.

El carrito usa el mismo servidor de pagos. Con el servidor conectado, los precios salen de `catalogo`; mientras tanto funciona en modo de prueba. `ventas: false` en `TIENDA` deja la página solo como portafolio.

En el bloque `TIENDA` de `assets/tienda.js` se cambian los precios de respaldo, las promociones (2 cajas 10 %, 3 o más 20 %), el envío (gratis desde 2 cajas), la suscripción mensual (`suscripcion: false`) y los testimonios de cada producto.

## Publicación

Al cambiar un archivo de `assets/`, sube también el número `?v=` con el que lo llaman las páginas, para que los navegadores no usen la copia guardada.

Sitio estático, sin compilación, publicado con GitHub Pages en el dominio del archivo `CNAME`.
