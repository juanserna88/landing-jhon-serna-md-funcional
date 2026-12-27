// Servidor de pagos de drjhonsernafuncional.com (Mercado Pago, Checkout Pro con la API de Orders).
//   GET  /pagos/precios   catálogo activo con el valor en pesos de hoy
//   POST /pagos/crear     crea el pedido y devuelve el enlace de Mercado Pago
//   POST /pagos/estado    dice si un pedido está pagado
//   POST /pagos/aviso     notificaciones de Mercado Pago
//
// Secretos: MP_ACCESS_TOKEN (obligatorio). RESEND_API_KEY, CORREO_REMITENTE y
// CORREO_AVISOS activan los correos de confirmación. SITIO cambia el dominio.
//
// Los avisos no se creen por su contenido: solo se toma el número de orden y se
// consulta en Mercado Pago con la credencial de la cuenta.

import { correoBienvenida } from './correo-bienvenida.js';

const env = (k: string) => Deno.env.get(k) ?? '';
const SUPABASE_URL = env('SUPABASE_URL');
const CLAVE = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}').default || env('SUPABASE_SERVICE_ROLE_KEY');
const SITIO = env('SITIO') || 'https://drjhonsernafuncional.com';
const MP_API = env('MP_API') || 'https://api.mercadopago.com';
const TRM_API = env('TRM_API') || 'https://www.datos.gov.co/resource/32sa-8pi3.json';
const RESEND_API = env('RESEND_API') || 'https://api.resend.com';
const ORIGENES = [SITIO, 'https://drjhonsernafuncional.com', 'https://www.drjhonsernafuncional.com'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Item = { id: string; tipo: string; nombre: string; usd: number | null; cop: number | null };
type Trm = { desde: string; hasta: string; valor: number };
// deno-lint-ignore no-explicit-any
type Obj = Record<string, any>;

class ErrorCliente extends Error {
  constructor(public codigo: string, public status = 400, public extra: Obj = {}) { super(codigo); }
}

async function rpc(fn: string, args: Obj = {}) {
  const headers: Record<string, string> = { apikey: CLAVE, 'Content-Type': 'application/json' };
  if (CLAVE.startsWith('ey')) headers.Authorization = `Bearer ${CLAVE}`;
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: JSON.stringify(args) });
  if (!r.ok) throw new Error(`base de datos ${fn}: ${r.status} ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

const mp = (ruta: string, init: RequestInit = {}) =>
  fetch(MP_API + ruta, {
    ...init,
    headers: { Authorization: `Bearer ${env('MP_ACCESS_TOKEN')}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
  });

/* ------------------------------ Precios ------------------------------ */
const hoyBogota = () => new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10);

async function trmDeHoy(): Promise<Trm> {
  const hoy = hoyBogota();
  const guardada: Trm | null = await rpc('jsf_trm', { p_dia: hoy });
  if (guardada && guardada.hasta >= hoy) return guardada;
  try {
    const q = new URLSearchParams({ $where: `vigenciadesde <= '${hoy}T00:00:00.000'`, $order: 'vigenciadesde DESC', $limit: '1' });
    const r = await fetch(`${TRM_API}?${q}`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw new Error(`estado ${r.status}`);
    const [f] = await r.json();
    const t: Trm = { desde: f.vigenciadesde.slice(0, 10), hasta: f.vigenciahasta.slice(0, 10), valor: Number(f.valor) };
    if (!(t.valor > 1000 && t.valor < 20000)) throw new Error(`valor extraño ${f.valor}`);
    await rpc('jsf_trm_guardar', { p_desde: t.desde, p_hasta: t.hasta, p_valor: t.valor });
    if (vigente(t, hoy)) return t;
  } catch (e) {
    console.error('TRM no disponible', e);
  }
  if (guardada && vigente(guardada, hoy)) return guardada;
  throw new ErrorCliente('trm_no_disponible', 503);
}
// Si la fuente oficial se atrasa, se acepta la última TRM hasta 4 días después de vencida.
const vigente = (t: Trm, hoy: string) => Date.parse(hoy) - Date.parse(t.hasta) <= 4 * 86400_000;
const enPesos = (usd: number, trm: number) => Math.round(usd * trm);

async function precios() {
  const { items: catalogo, tienda }: { items: Item[]; tienda: Obj } = await rpc('jsf_catalogo');
  let trm: Trm | null = null;
  try { trm = await trmDeHoy(); } catch (e) { if (!(e instanceof ErrorCliente)) throw e; }
  const items: Obj = {};
  for (const c of catalogo) {
    const cop = c.usd != null ? (trm ? enPesos(Number(c.usd), Number(trm.valor)) : null) : c.cop;
    items[c.id] = { tipo: c.tipo, nombre: c.nombre, usd: c.usd, cop };
  }
  return { trm, items, tienda };
}

/* ------------------------------- Pedido ------------------------------- */
const limpio = (v: unknown, max: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

async function crear(b: Obj) {
  const c = b.comprador ?? {};
  const comprador = {
    nombre: limpio(c.nombre, 120), correo: limpio(c.correo, 200).toLowerCase(), telefono: limpio(c.telefono, 30),
    departamento: limpio(c.departamento, 60), ciudad: limpio(c.ciudad, 120), direccion: limpio(c.direccion, 250),
  };
  if (comprador.nombre.length < 3 || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(comprador.correo) ||
    comprador.telefono.replace(/\D/g, '').length < 7) throw new ErrorCliente('datos_incompletos');

  const { trm, items: catalogo, tienda } = await precios();
  const esServicio = typeof b.plan === 'string';
  const pedidos: { id: string; cantidad: number }[] = esServicio
    ? [{ id: b.plan, cantidad: 1 }]
    : (Array.isArray(b.items) ? b.items : []).map((i: Obj) => ({ id: String(i?.id), cantidad: Number(i?.cantidad) }));
  if (!pedidos.length || new Set(pedidos.map((i) => i.id)).size !== pedidos.length) throw new ErrorCliente('carrito_invalido');
  if (!esServicio && (!comprador.departamento || !comprador.ciudad || comprador.direccion.length < 5)) throw new ErrorCliente('datos_incompletos');

  const items = pedidos.map(({ id, cantidad }) => {
    const p = Object.hasOwn(catalogo, id) ? catalogo[id] : null;
    if (!p || p.tipo !== (esServicio ? 'servicio' : 'producto')) throw new ErrorCliente('no_disponible');
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 24) throw new ErrorCliente('carrito_invalido');
    if (p.cop == null) throw new ErrorCliente('trm_no_disponible', 503);
    return { id, nombre: p.nombre, cantidad, precio_cop: p.cop };
  });
  const subtotal = items.reduce((a, i) => a + i.cantidad * i.precio_cop, 0);
  const cajas = items.reduce((a, i) => a + i.cantidad, 0);
  let descuento = 0, envio = 0;
  if (!esServicio) {
    const pct = Math.max(0, ...tienda.promos.filter((p: Obj) => cajas >= p.desde).map((p: Obj) => p.pct));
    descuento = Math.round(subtotal * pct / 100);
    if (cajas < tienda.envio.gratisDesde) {
      const tarifas = tienda.envio.tarifas;
      const t = Object.hasOwn(tarifas, comprador.departamento) ? tarifas[comprador.departamento] : tienda.envio.otros;
      if (t == null) throw new ErrorCliente('envio_por_confirmar');
      envio = t;
    }
  }
  const total = subtotal - descuento + envio;
  // La persona siempre paga el valor que vio: si cambió, se le muestra el nuevo.
  if (Number(b.total_visto) !== total) throw new ErrorCliente('precio_cambio', 409, { total });

  const pedido = await rpc('jsf_crear_pedido', {
    p: {
      ...comprador, departamento: comprador.departamento || null, ciudad: comprador.ciudad || null, direccion: comprador.direccion || null,
      tipo: esServicio ? 'servicio' : 'producto', plan: esServicio ? b.plan : null, items, descuento_cop: descuento, envio_cop: envio, total_cop: total,
      total_usd: esServicio ? catalogo[b.plan].usd : null, trm: esServicio ? trm!.valor : null,
    },
  });
  if (!pedido) throw new ErrorCliente('demasiados_intentos', 429);

  const regreso = esServicio ? `${SITIO}/agenda.html?plan=${b.plan}&pedido=${pedido.id}` : `${SITIO}/gracias.html?pedido=${pedido.id}`;
  const [nombre, ...apellidos] = comprador.nombre.split(' ');
  const monto = String(total); // en pesos colombianos Mercado Pago no acepta decimales
  const r = await mp('/v1/orders', {
    method: 'POST',
    headers: { 'X-Idempotency-Key': pedido.id },
    body: JSON.stringify({
      type: 'online',
      processing_mode: 'manual',
      total_amount: monto,
      external_reference: pedido.id,
      // El valor en pesos sale de la TRM de hoy, por eso el enlace vence en un día.
      expiration_time: 'P1D',
      payer: { email: comprador.correo, first_name: nombre, ...(apellidos.length ? { last_name: apellidos.join(' ') } : {}) },
      // Una sola línea con el total: así descuento y envío no dependen de redondeos por caja.
      items: [{
        title: `${items.map((i) => i.nombre + (esServicio ? '' : ` x${i.cantidad}`)).join(', ')} · Dr. Jhon Serna`.slice(0, 150),
        quantity: 1, unit_price: monto,
      }],
      config: {
        online: {
          success_url: regreso, pending_url: regreso,
          failure_url: esServicio ? `${SITIO}/pago.html?plan=${b.plan}&estado=fallido` : regreso,
          auto_return: 'approved',
        },
      },
    }),
  });
  if (!r.ok) throw new Error(`Mercado Pago no creó la orden: ${r.status} ${await r.text()}`);
  const d = await r.json();
  if (!d.id || !d.checkout_url) throw new Error('Mercado Pago no devolvió el enlace de pago');
  await rpc('jsf_guardar_orden', { p_id: pedido.id, p_orden: d.id });
  return { url: d.checkout_url, pedido: pedido.id, numero: pedido.numero, total };
}

/* -------------------------------- Pagos -------------------------------- */
// Estados de una orden traducidos a los que guarda la base de datos.
// "created" no está: la persona todavía no intentó pagar.
const ESTADOS: Record<string, string> = {
  processed: 'approved', processing: 'in_process', action_required: 'pending',
  failed: 'rejected', canceled: 'cancelled', expired: 'cancelled', refunded: 'refunded', charged_back: 'charged_back',
};

async function registrar(orden: Obj): Promise<Obj | null> {
  const ref = String(orden.external_reference ?? '');
  // "waiting_retry": la tarjeta fue rechazada y la persona puede intentar con otro medio.
  const st = orden.status_detail === 'waiting_retry' ? 'rejected' : ESTADOS[orden.status];
  if (!UUID.test(ref) || !st) return null; // cobro ajeno a esta página, u orden sin pago
  const pago = orden.transactions?.payments?.at(-1);
  const pedido = await rpc('jsf_registrar_pago', {
    p: {
      pedido_id: ref, mp_pago_id: String(orden.id), estado_mp: st, detalle: orden.status_detail ?? null,
      medio: pago?.payment_method?.id ?? null,
      // Solo cuenta como pagado lo que Mercado Pago dice que se pagó
      monto: st === 'approved' ? orden.total_paid_amount ?? 0 : orden.total_amount,
      moneda: orden.currency ?? orden.currency_id ?? 'desconocida',
    },
  });
  if (pedido?.estado === 'aprobado' && !pedido.correo_enviado_at) await correos(pedido);
  return pedido;
}

async function procesarOrden(id: string) {
  const r = await mp(`/v1/orders/${id}`);
  if (r.status === 404 || r.status === 400) { await r.body?.cancel(); return null; }
  if (!r.ok) throw new Error(`no se pudo consultar la orden ${id}: ${r.status}`);
  return await registrar(await r.json());
}

async function estado(b: Obj) {
  const id = String(b.pedido ?? '');
  if (!UUID.test(id)) throw new ErrorCliente('pedido_invalido');
  let pedido = await rpc('jsf_pedido', { p_id: id });
  if (!pedido) throw new ErrorCliente('pedido_no_existe', 404);
  if (pedido.mp_orden_id && ['pendiente', 'en_proceso', 'rechazado'].includes(pedido.estado)) {
    // Por si el aviso de Mercado Pago se demora o se pierde
    try { await procesarOrden(pedido.mp_orden_id); } catch (e) { console.error('conciliación', id, e); }
    pedido = await rpc('jsf_pedido', { p_id: id });
  } else if (pedido.estado === 'aprobado' && !pedido.correo_enviado_at) {
    // Si el correo falló al aprobarse el pago, se reintenta cuando la persona vuelve a su enlace
    await correos(pedido);
    pedido = await rpc('jsf_pedido', { p_id: id });
  }
  // Sin datos personales: quien tenga el enlace solo ve la compra.
  return {
    estado: pedido.estado, tipo: pedido.tipo, plan: pedido.plan, numero: pedido.numero, items: pedido.items,
    descuento: pedido.descuento_cop, envio: pedido.envio_cop, total: pedido.total_cop, referencia: pedido.mp_pago_id, fecha: pedido.creado_at, correo_enviado: !!pedido.correo_enviado_at,
  };
}

/* ------------------------------- Correos ------------------------------- */
const esc = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pesos = (n: number) => '$' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' COP';

async function correos(p: Obj) {
  const llave = env('RESEND_API_KEY'), de = env('CORREO_REMITENTE'), jhon = env('CORREO_AVISOS');
  if (!llave || !de || !jhon) { console.warn('correo sin configurar, pedido', p.numero); return; }
  if (!await rpc('jsf_correo_reservar', { p_id: p.id })) return;
  const lista = p.items.map((i: Obj) => `<li>${esc(i.nombre)}${p.tipo === 'producto' ? ` × ${i.cantidad}` : ''}: ${pesos(i.cantidad * i.precio_cop)}</li>`).join('');
  const marco = (h: string) => `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.6;color:#22244E;max-width:560px">${h}</div>`;
  const compra = `<p><b>Pedido ${esc(p.numero)}</b></p><ul>${lista}${p.descuento_cop ? `<li>Descuento: -${pesos(p.descuento_cop)}</li>` : ''}${p.envio_cop ? `<li>Envío: ${pesos(p.envio_cop)}</li>` : ''}</ul><p><b>Total: ${pesos(p.total_cop)}</b><br>Referencia de Mercado Pago: ${esc(p.mp_pago_id)}</p>`;
  const envio = p.tipo === 'producto' ? `<p>Envío a: ${esc(p.direccion)}, ${esc(p.ciudad)}, ${esc(p.departamento)}</p>` : '';
  const paciente = p.tipo === 'servicio'
    ? correoBienvenida({
      servicio: p.items[0].nombre, programa: ['dv3', 'dv6'].includes(p.plan), nombre: p.nombre, valor: pesos(p.total_cop),
      referencia: p.mp_pago_id, agenda: `${SITIO}/agenda.html?plan=${p.plan}&pedido=${p.id}`,
    })
    : {
      asunto: `Confirmamos tu pago, pedido ${p.numero}`,
      html: marco(`<p>Hola ${esc(p.nombre.split(' ')[0])},</p><p>Recibimos tu pago.</p>${compra}${envio}<p>Cuando la transportadora recoja tu pedido te escribimos por WhatsApp con el número de guía.</p><p>Dr. Jhon Serna<br>Medicina Funcional</p>`),
    };
  try {
    const r = await fetch(`${RESEND_API}/emails/batch`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${llave}`, 'Content-Type': 'application/json', 'Idempotency-Key': `pedido-${p.id}` },
      body: JSON.stringify([
        { from: de, to: [p.correo], reply_to: jhon, subject: paciente.asunto, html: paciente.html },
        { from: de, to: [jhon], reply_to: p.correo, subject: `Pago aprobado: ${p.numero} · ${pesos(p.total_cop)}`,
          html: marco(`<p>Nuevo pago aprobado.</p>${compra}<p>${esc(p.nombre)}<br>${esc(p.correo)}<br>${esc(p.telefono)}</p>${envio}`) },
      ]),
    });
    if (!r.ok) throw new Error(`Resend ${r.status} ${await r.text()}`);
  } catch (e) {
    await rpc('jsf_correo_liberar', { p_id: p.id });
    // El pago ya quedó guardado. Un correo fallido no debe impedir agendar.
    console.error('correo no enviado', p.numero, e);
  }
}

/* -------------------------------- Rutas -------------------------------- */
Deno.serve(async (req) => {
  const origen = req.headers.get('origin') ?? '';
  const cors = {
    'Access-Control-Allow-Origin': ORIGENES.includes(origen) ? origen : SITIO,
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Vary': 'Origin',
  };
  const json = (d: unknown, status = 200) =>
    new Response(JSON.stringify(d), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  const url = new URL(req.url);
  const ruta = `${req.method} ${url.pathname.split('/').pop()}`;
  try {
    if (ruta === 'GET precios') return json(await precios());
    const b: Obj = (await req.json().catch(() => null)) ?? {};
    if (ruta === 'POST crear') return json(await crear(b));
    if (ruta === 'POST estado') return json(await estado(b));
    if (ruta === 'POST aviso') {
      const tipo = url.searchParams.get('type') ?? url.searchParams.get('topic') ?? b.type;
      const id = String(url.searchParams.get('data.id') ?? url.searchParams.get('id') ?? b.data?.id ?? '');
      if (tipo === 'order' && /^[A-Z0-9]{5,60}$/i.test(id)) await procesarOrden(id.toUpperCase());
      return json({ ok: true });
    }
    return json({ error: 'no_existe' }, 404);
  } catch (e) {
    if (e instanceof ErrorCliente) return json({ error: e.codigo, ...e.extra }, e.status);
    console.error(ruta, e);
    return json({ error: 'interno' }, 500); // Mercado Pago reintenta el aviso
  }
});
