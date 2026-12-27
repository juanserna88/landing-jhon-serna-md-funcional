/* Conexión con el servidor de pagos (Supabase + Mercado Pago).
   servidor vacío: la página sigue en modo de prueba y no cobra nada.
   Para cobrar: "https://REFERENCIA.supabase.co/functions/v1/pagos" */
const PAGOS = { servidor: "" };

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
function pagosMensaje(e) {
  return {
    datos_incompletos: "Revisa tus datos: falta algo o el correo no es válido.",
    no_disponible: "Este servicio o producto no está disponible para pago en línea en este momento.",
    trm_no_disponible: "No pudimos consultar la tasa de cambio de hoy. Inténtalo de nuevo en unos minutos.",
    demasiados_intentos: "Hiciste varios intentos seguidos. Espera un rato y vuelve a intentarlo."
  }[e && e.codigo] || "No pudimos abrir Mercado Pago. No se hizo ningún cobro; inténtalo de nuevo en un momento.";
}
const pesosCOP = (v) => "$" + new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(v) + " COP";
