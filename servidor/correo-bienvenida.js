/* Correo que recibe el paciente cuando Mercado Pago aprueba su pago.
   No envía nada por sí solo: arma el asunto y el contenido. Lo usa servidor/pago.js.
   Los enlaces vacíos no se muestran; en su lugar el correo dice que llegarán después. */
export const DATOS = {
  sitio: "https://drjhonsernafuncional.com",
  formulario: "https://forms.zohopublic.com/jhonsernaz97gm1/form/FORMULARIOPRECONSULTAMDICAMEDICINAFUNCIONAL/formperma/es61s1BADMqTINOsIBkth-hytldPqTcw3qJxr7-61VI",
  whatsapp: "", // pendiente: número de contacto con indicativo, "573001234567"
  controles: {
    // Enlaces de Calendly para los controles de los programas. Pendientes: enero de 2027.
    "Medicina funcional": "",
    "Nutrición funcional": "",
    "Salud mental y emocional": ""
  }
};

export const SERVICIOS = {
  consulta: { nombre: "Consulta 1:1 de medicina funcional", usd: 99, programa: false },
  integral: { nombre: "Consulta 1:1 de medicina + nutricional", usd: 199, programa: false },
  dv3: { nombre: "Programa Digestión Vital de 3 meses", usd: 949, programa: true },
  dv6: { nombre: "Programa Digestión Vital de 6 meses", usd: 1999, programa: true }
};

const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function correoBienvenida({ plan, nombre, referencia }, datos = DATOS) {
  const s = SERVICIOS[plan];
  if (!s) throw new Error("Servicio desconocido: " + plan);
  const n = String(nombre || "").trim().split(/\s+/)[0];
  const saludo = n ? "Hola, " + n : "Hola";
  const agenda = datos.sitio + "/agenda.html?plan=" + plan + "&status=approved" + (referencia ? "&payment_id=" + encodeURIComponent(referencia) : "");
  const listos = Object.entries(datos.controles).filter(([, u]) => u);
  const bloques = [
    { t: "Agenda tu cita", p: "Si todavía no elegiste el día y la hora, hazlo aquí. Si ya la agendaste, no tienes que repetirlo.", a: [["Elegir día y hora", agenda]] },
    { t: "Llena tu formulario de preconsulta", p: "Tus respuestas nos ayudan a preparar la consulta. Si ya lo llenaste, omite este paso.", a: [["Llenar el formulario", datos.formulario]] }
  ];
  if (s.programa) bloques.push({
    t: "Agenda tus consultas de control",
    p: listos.length ? "Tu programa incluye controles con cada profesional. Agenda cada uno en su enlace." : "Tu programa incluye controles de medicina funcional, nutrición funcional y salud mental y emocional. Te enviaremos los enlaces para agendarlos a este mismo correo.",
    a: listos
  });
  if (datos.whatsapp) bloques.push({ t: "¿Tienes dudas?", p: "Escríbenos por WhatsApp y te orientamos.", a: [["Escribir por WhatsApp", "https://wa.me/" + datos.whatsapp]] });

  const f = "font-family:Arial,Helvetica,sans-serif;color:#22244E;";
  const filas = bloques.map((b) => '<tr><td style="padding:22px 0;border-top:1px solid #DDD6C8;' + f + '"><p style="margin:0;font-size:18px;font-weight:bold">' + b.t + '</p><p style="margin:6px 0 0;font-size:16px;line-height:1.55;color:#4A4C70">' + b.p + "</p>" +
    b.a.map(([x, u]) => '<p style="margin:14px 0 0;font-size:16px"><a href="' + esc(u) + '" style="color:#3E5BAE;font-weight:bold">' + esc(x) + "</a></p>").join("") + "</td></tr>").join("");
  const html = '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Tu pago fue exitoso</title></head><body style="margin:0;background:#F4F0E8"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 14px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:14px"><tr><td style="padding:34px 30px">' +
    '<p style="margin:0;font-size:15px;font-weight:bold;' + f + '">Dr. Jhon Serna · Medicina Funcional</p>' +
    '<h1 style="margin:22px 0 0;font-size:27px;line-height:1.25;' + f + '">' + esc(saludo) + ". Tu pago fue exitoso</h1>" +
    '<p style="margin:14px 0 24px;font-size:16px;line-height:1.6;' + f + '">Te damos la bienvenida. Recibimos tu pago de <b>USD ' + s.usd.toLocaleString("es-CO") + "</b> por <b>" + s.nombre + "</b>." + (referencia ? " Referencia de pago: " + esc(referencia) + "." : "") + " Estos son los pasos que siguen.</p>" +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + filas + "</table>" +
    '<p style="margin:8px 0 0;padding-top:20px;border-top:1px solid #DDD6C8;font-size:16px;line-height:1.6;' + f + '">Gracias por confiar en nosotros.<br>Dr. Jhon Serna y equipo</p>' +
    '<p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:#4A4C70;font-family:Arial,Helvetica,sans-serif">Este correo no es un canal de urgencias. Si tienes síntomas graves, acude a un servicio de urgencias.</p>' +
    "</td></tr></table></td></tr></table></body></html>";
  const texto = [saludo + ". Tu pago fue exitoso.", "Recibimos tu pago de USD " + s.usd.toLocaleString("es-CO") + " por " + s.nombre + "." + (referencia ? " Referencia: " + referencia + "." : ""),
    ...bloques.map((b) => b.t + "\n" + b.p + b.a.map(([x, u]) => "\n" + x + ": " + u).join("")), "Gracias por confiar en nosotros.\nDr. Jhon Serna y equipo"].join("\n\n");
  return { asunto: "Tu pago fue exitoso: estos son tus próximos pasos", html, texto };
}
