/* Servidor de pagos de los servicios (NO está instalado todavía).
   Funciona en cualquier servicio que reciba Request y devuelva Response (Vercel, Supabase, Cloudflare).
   Las claves van en las variables del servidor, nunca en este repositorio, que es público:
     MP_ACCESS_TOKEN    credencial de Mercado Pago del Dr. Jhon
     MP_WEBHOOK_SECRET  clave secreta de las notificaciones de Mercado Pago
     RESEND_API_KEY     servicio de correo
     CORREO_REMITENTE   por ejemplo: Dr. Jhon Serna <hola@drjhonsernafuncional.com>
     COP_POR_USD        pesos por dólar. Mercado Pago en Colombia cobra en pesos.
     URL_AVISOS         dirección pública de recibirAviso

   crearPago:    recibe {plan, nombre, correo} y devuelve {init_point}. El precio lo pone el servidor.
   recibirAviso: Mercado Pago avisa el pago, se confirma con ellos y solo si está aprobado sale el correo. */
import { correoBienvenida, SERVICIOS, DATOS } from "./correo-bienvenida.js";

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": DATOS.sitio, "Access-Control-Allow-Headers": "Content-Type" } });
const CORREO = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const valorCOP = (plan, env) => Math.round(SERVICIOS[plan].usd * Number(env.COP_POR_USD));

export async function crearPago(req, env, pedir = fetch) {
  if (req.method === "OPTIONS") return json({});
  const d = await req.json().catch(() => ({}));
  if (!Object.hasOwn(SERVICIOS, d.plan) || !CORREO.test(d.correo || "") || !(Number(env.COP_POR_USD) > 0)) return json({ error: "datos incompletos" }, 400);
  const s = SERVICIOS[d.plan], regreso = DATOS.sitio + "/agenda.html?plan=" + d.plan;
  const r = await pedir("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.MP_ACCESS_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify({
      items: [{ id: d.plan, title: s.nombre, quantity: 1, currency_id: "COP", unit_price: valorCOP(d.plan, env) }],
      payer: { email: d.correo },
      metadata: { plan: d.plan, nombre: String(d.nombre || "").slice(0, 80), correo: d.correo, valor: valorCOP(d.plan, env) },
      back_urls: { success: regreso, pending: regreso, failure: DATOS.sitio + "/pago.html?estado=fallido&plan=" + d.plan },
      auto_return: "approved",
      notification_url: env.URL_AVISOS
    })
  });
  const p = await r.json().catch(() => ({}));
  return r.ok && p.init_point ? json({ init_point: p.init_point }) : json({ error: "Mercado Pago no respondió" }, 502);
}

async function firmaValida(req, id, env) {
  const partes = Object.fromEntries((req.headers.get("x-signature") || "").split(",").map((x) => x.trim().split("=")));
  if (!partes.ts || !partes.v1 || !env.MP_WEBHOOK_SECRET) return false;
  const clave = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.MP_WEBHOOK_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const firma = Uint8Array.from((partes.v1.match(/[0-9a-f]{2}/gi) || []).map((h) => parseInt(h, 16)));
  return crypto.subtle.verify("HMAC", clave, firma, new TextEncoder().encode("id:" + id.toLowerCase() + ";request-id:" + (req.headers.get("x-request-id") || "") + ";ts:" + partes.ts + ";"));
}

export async function recibirAviso(req, env, pedir = fetch) {
  const id = new URL(req.url).searchParams.get("data.id") || "";
  if (!/^\w+$/.test(id) || !(await firmaValida(req, id, env))) return json({ error: "firma no válida" }, 401);
  const r = await pedir("https://api.mercadopago.com/v1/payments/" + id, { headers: { Authorization: "Bearer " + env.MP_ACCESS_TOKEN } });
  if (!r.ok) return json({ error: "no se pudo consultar el pago" }, 502);
  const p = await r.json(), m = p.metadata || {};
  // Solo pagos aprobados, en pesos y por el valor que puso crearPago
  if (p.status !== "approved" || !Object.hasOwn(SERVICIOS, m.plan) || !CORREO.test(m.correo || "") || p.currency_id !== "COP" || p.transaction_amount < m.valor) return json({ ok: true, correo: false });
  const c = correoBienvenida({ plan: m.plan, nombre: m.nombre, referencia: id });
  // Mercado Pago repite avisos: la llave evita que el paciente reciba el correo dos veces
  const e = await pedir("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json", "Idempotency-Key": "bienvenida-" + id },
    body: JSON.stringify({ from: env.CORREO_REMITENTE, to: [m.correo], subject: c.asunto, html: c.html, text: c.texto })
  });
  return e.ok ? json({ ok: true, correo: true }) : json({ error: "el correo no salió" }, 502);
}
