/* Conexión con el servidor de pagos (Supabase + Mercado Pago).
   servidor vacío: la página sigue en modo de prueba y no cobra nada.
   Para cobrar: "https://REFERENCIA.supabase.co/functions/v1/pagos" */
const PAGOS = { servidor: "" };
/* Ensayo: abrir cualquier página con ?ensayo=1 conecta el servidor solo en esa
   pestaña, para hacer compras de prueba antes de abrir los pagos a todos. */
try {
  if (new URLSearchParams(location.search).get("ensayo") === "1") sessionStorage.setItem("jsf_ensayo", "1");
  if (sessionStorage.getItem("jsf_ensayo") === "1") PAGOS.servidor = "https://ixubupfghimixhtiftgd.supabase.co/functions/v1/pagos";
} catch (e) {}

async function pagosApi(ruta, datos) {
  const r = await fetch(PAGOS.servidor + "/" + ruta, datos
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) }
    : undefined);
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || "interno"); e.codigo = d.error || "interno"; e.datos = d; throw e; }
  return d;
}
/* Pregunta por el pedido. Si Mercado Pago ya dijo "aprobado" en la dirección,
   espera unos segundos a que el servidor también lo confirme. */
async function pagosEstado(pedido, esperar) {
  for (let i = 0; ; i++) {
    const d = await pagosApi("estado", { pedido: pedido });
    if (!esperar || i >= 5 || d.estado === "aprobado" || d.estado === "devuelto") return d;
    await new Promise((ok) => setTimeout(ok, 2500));
  }
}
/* Con el pago en proceso (PSE y Nequi tardan unos segundos), la página sigue
   preguntando sola y se actualiza apenas haya respuesta: cada 4 s los primeros
   2 minutos, luego cada 20 s hasta media hora, y al volver a la pestaña. */
function pagosVigilar(pedido) {
  const inicio = Date.now();
  let reloj = 0, ocupado = false, fin = false;
  const mirar = async () => {
    if (ocupado || fin) return;
    clearTimeout(reloj); ocupado = true;
    try {
      const d = await pagosApi("estado", { pedido: pedido });
      if (["aprobado", "rechazado", "devuelto"].includes(d.estado)) { fin = true; location.reload(); return; }
    } catch (e) {}
    ocupado = false;
    const t = Date.now() - inicio;
    if (t < 1800000) reloj = setTimeout(mirar, t < 120000 ? 4000 : 20000);
  };
  reloj = setTimeout(mirar, 3000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) mirar(); });
}
function pagosMensaje(e) {
  return {
    datos_incompletos: "Revisa tus datos: falta algo o el correo no es válido.",
    no_disponible: "Este servicio o producto no está disponible para pago en línea en este momento.",
    envio_por_confirmar: "Todavía no tenemos la tarifa de envío para una sola caja a tu departamento. Con 2 cajas o más el envío es gratis.",
    trm_no_disponible: "No pudimos consultar la tasa de cambio de hoy. Inténtalo de nuevo en unos minutos.",
    demasiados_intentos: "Hiciste varios intentos seguidos. Espera un rato y vuelve a intentarlo."
  }[e && e.codigo] || "No pudimos abrir Mercado Pago. No se hizo ningún cobro; inténtalo de nuevo en un momento.";
}
const pesosCOP = (v) => "$" + new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(v) + " COP";

/* ---------- Tienda: lo que comparten productos.html y las páginas de producto ---------- */
const DEPTOS = ['Amazonas','Antioquia','Arauca','Atlántico','Bogotá D.C.','Bolívar','Boyacá','Caldas','Caquetá','Casanare','Cauca','Cesar','Chocó','Córdoba','Cundinamarca','Guainía','Guaviare','Huila','La Guajira','Magdalena','Meta','Nariño','Norte de Santander','Putumayo','Quindío','Risaralda','San Andrés y Providencia','Santander','Sucre','Tolima','Valle del Cauca','Vaupés','Vichada'];
const pctPara = (n) => { const p = TIENDA.promos.filter((x) => n >= x.desde).sort((a, b) => b.pct - a.pct)[0]; return p ? p.pct : 0; };
function envioPara(n, depto) {
  if (n >= TIENDA.envio.gratisDesde) return 0;
  const t = TIENDA.envio.tarifas[depto];
  return t != null ? t : (depto ? TIENDA.envio.otros : null); // null = por confirmar
}
async function pagosTienda() { // trae precios, descuentos y envío vigentes
  const p = await pagosApi("precios");
  TIENDA.precios = {};
  Object.keys(p.items).forEach((id) => { if (p.items[id].tipo === "producto") TIENDA.precios[id] = p.items[id].cop; });
  TIENDA.promos = p.tienda.promos; TIENDA.envio = p.tienda.envio;
}
