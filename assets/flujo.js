/* =====================================================================
   FLUJO DESPUÉS DE ELEGIR SERVICIO
   Landing  ->  pago.html  ->  agenda.html (Calendly)  ->  bienvenida.html

   CONFIGURACIÓN: todo lo que se cambia está en este bloque.
   ===================================================================== */
const CONFIG = {
  // Sin servidor de pagos (assets/pagos.js) el botón simula un pago aprobado
  // para revisar el recorrido. Con servidor, esto no tiene efecto: la agenda
  // solo se abre cuando el servidor confirma el pago en Mercado Pago.
  modoPrueba: false,

  // Agendas de Calendly del Dr. Jhon Serna.
  // Pendiente: enlaces propios para la atención integral (consulta con la
  // médica nutrióloga) y para Digestión Vital de 3 meses.
  calendly: {
    consulta: "https://calendly.com/drjhonsernafuncional/consulta-de-1era-vez-1a1",
    integral: "https://calendly.com/drjhonsernafuncional/consulta-de-1era-vez-1a1",
    dv3:      "https://calendly.com/drjhonsernafuncional/primera-vez-programa",
    dv6:      "https://calendly.com/drjhonsernafuncional/primera-vez-programa",
    control:  "https://calendly.com/drjhonsernafuncional/consulta-control-programa",
    // Controles con cada profesional (enlaces pendientes, enero de 2027).
    // Se abren con agenda.html?plan=control&con=nutricion y &con=emocional.
    controlNutricion: "",
    controlEmocional: ""
  },

  // Video de bienvenida: enlace de YouTube, Vimeo o un archivo .mp4.
  // Si queda vacío se muestra el espacio reservado.
  videoBienvenida: {
    consulta: "",
    integral: "",
    dv3: "",
    dv6: ""
  },

  // WhatsApp de contacto para dudas, con indicativo y sin signos: "573001234567".
  // Vacío: no se muestra ningún enlace.
  whatsapp: "573018589066",

  terminos: "#",
  privacidad: "#"
};

/* ------------------------- Datos de cada servicio ------------------------- */
// pagoHabilitado solo cuenta en modo de prueba. Con el servidor de pagos
// conectado, manda la columna "activo" de la tabla catalogo en Supabase.
const PLANES = {
  consulta: {
    nombre: "Valoración personalizada 1:1",
    tipo: "Medicina funcional",
    precio: "USD 99",
    nota: "Pago único",
    incluye: [
      "1 consulta de medicina funcional con el Dr. Jhon Serna",
      "Valoración integral de historia clínica, síntomas y hábitos",
      "Estrategia terapéutica individualizada basada en evidencia",
      "Envío de guía de alimentación"
    ],
    agenda: "Elige el día y la hora de tu consulta",
    otro: "integral", otroTexto: "¿Prefieres sumar la consulta con la médica nutrióloga?",
    pagoHabilitado: true
  },
  integral: {
    nombre: "Atención integral",
    tipo: "Medicina + nutrición funcional",
    precio: "USD 199",
    nota: "Pago único",
    incluye: [
      "1 consulta de medicina funcional",
      "1 consulta con la médica nutrióloga",
      "Abordaje médico y nutricional coordinado",
      "Plan estructurado de alimentación por nuestra médica nutrióloga",
      "Estrategias de manejo y hábitos individualizadas"
    ],
    agenda: "Elige el día y la hora de tu consulta de medicina funcional",
    otro: "consulta", otroTexto: "¿Prefieres empezar con la valoración 1:1?",
    pagoHabilitado: true
  },
  dv3: {
    nombre: "Digestión Vital · 3 meses",
    tipo: "Acompañamiento multidisciplinario",
    precio: "USD 949",
    nota: "Valor total · 8 consultas individuales",
    incluye: [
      "3 consultas de medicina funcional (una al mes)",
      "3 consultas con la médica nutrióloga (una al mes)",
      "2 consultas de salud mental y emocional (una cada 45 días)",
      "Plan de alimentación estructurado por nuestra médica nutrióloga",
      "Comunidad privada en WhatsApp y Facebook",
      "Fisioterapia integrativa por Zoom cada 15 días (≈ 6)",
      "3 encuentros grupales por Zoom, uno cada mes"
    ],
    agenda: "Elige el día y la hora de tus citas",
    otro: "dv6", otroTexto: "¿Prefieres el programa de 6 meses?",
    meses: 3,
    pagoHabilitado: false
  },
  dv6: {
    nombre: "Digestión Vital · 6 meses",
    tipo: "Acompañamiento multidisciplinario",
    precio: "USD 1.999",
    nota: "Valor total · 13 consultas individuales",
    incluye: [
      "6 consultas de medicina funcional (una al mes)",
      "4 consultas con la médica nutrióloga",
      "3 consultas de salud mental y emocional",
      "Plan de alimentación estructurado por nuestra médica nutrióloga",
      "6 meses de comunidad privada en WhatsApp y Facebook",
      "Fisioterapia integrativa por Zoom cada 15 días (≈ 12)",
      "6 encuentros grupales por Zoom, uno cada mes"
    ],
    agenda: "Elige el día y la hora de tus citas",
    otro: "dv3", otroTexto: "¿Prefieres el programa de 3 meses?",
    meses: 6,
    pagoHabilitado: false
  },
  control: {
    nombre: "Control del programa",
    tipo: "Pacientes de Digestión Vital",
    agenda: "Elige el día y la hora de tu control"
  }
};
const PROGRAMAS = ["dv3", "dv6"];

/* ------------------------------- Utilidades ------------------------------- */
const Q = new URLSearchParams(location.search);
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const ICONO_CHECK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 12 10 17 19 7"></polyline></svg>';

function planActual(permitidos) {
  let p = (Q.get("plan") || "").toLowerCase();
  if (p === "programa") p = "dv6"; // enlaces anteriores al portafolio de 4 servicios
  return permitidos.includes(p) ? p : permitidos[0];
}
function guardarPaciente(d) { try { sessionStorage.setItem("jsf_paciente", JSON.stringify(d)); } catch (e) {} }
function leerPaciente() { try { return JSON.parse(sessionStorage.getItem("jsf_paciente") || "null"); } catch (e) { return null; } }
function texto(sel, t) { $$(sel).forEach(el => { el.textContent = t; }); }
function pasos(n) {
  $$(".pasos li").forEach((li, i) => {
    li.classList.toggle("hecho", i < n - 1);
    li.classList.toggle("actual", i === n - 1);
    if (i < n - 1) li.querySelector(".n").innerHTML = ICONO_CHECK;
    if (i === n - 1) li.setAttribute("aria-current", "step");
  });
}
function enlacesPie() {
  const t = $("#lnkTerminos"), p = $("#lnkPrivacidad");
  if (t) t.href = CONFIG.terminos; if (p) p.href = CONFIG.privacidad;
  const w = $("#lnkWhatsapp");
  if (w && CONFIG.whatsapp) { w.href = "https://wa.me/" + CONFIG.whatsapp; w.hidden = false; }
}

/* =============================== PAGO =============================== */
function iniciarPago() {
  const plan = planActual(["consulta", "integral", "dv3", "dv6"]);
  const d = PLANES[plan];
  document.title = "Pago · " + d.nombre + " · Dr. Jhon Serna";
  pasos(1);

  // Resumen
  const r = $("#resumen");
  r.classList.add(PROGRAMAS.includes(plan) ? "p" : "c");
  texto("[data-plan-nombre]", d.nombre);
  texto("[data-plan-tipo]", d.tipo);
  texto("[data-plan-precio]", d.precio);
  texto("[data-plan-nota]", d.nota);
  $("#incluye").innerHTML = d.incluye.map(t => "<li>" + ICONO_CHECK + "<span>" + t + "</span></li>").join("");
  const cambio = $("#cambiarPlan");
  cambio.href = "pago.html?plan=" + d.otro;
  $("#cambiarTexto").textContent = d.otroTexto;

  // Datos guardados si la persona vuelve
  const prev = leerPaciente();
  if (prev) { ["nombre", "correo", "whatsapp"].forEach(k => { if (prev[k] && $("#" + k)) $("#" + k).value = prev[k]; }); if (prev.indicativo) $("#indicativo").value = prev.indicativo; }

  // Pago no completado (Mercado Pago devuelve a esta página)
  const est = (Q.get("estado") || Q.get("status") || Q.get("collection_status") || "").toLowerCase();
  if (["rejected", "failure", "fallido", "cancelled", "null"].includes(est)) $("#avisoFallo").hidden = false;

  const conectado = !!PAGOS.servidor;
  let habilitado = conectado || d.pagoHabilitado !== false;
  let totalCop = null;
  const noDisponible = () => {
    habilitado = false;
    const btnNo = $("#btnPagar");
    btnNo.disabled = true;
    $("#btnPagarTxt").textContent = "Pago disponible próximamente";
    const av = $("#avisoPrueba");
    av.innerHTML = "<strong>Inscripciones en preparación.</strong> El pago en línea de este programa se habilitará muy pronto. Mientras tanto, puedes empezar con la valoración personalizada o la atención integral.";
    av.classList.add("on");
  };
  const mostrarCop = (cop, trm) => {
    totalCop = cop;
    texto("[data-plan-nota]", "Hoy: " + pesosCOP(cop) + (trm ? " · TRM $" + new Intl.NumberFormat("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(trm.valor) : ""));
    texto(".total strong", pesosCOP(cop));
    $("#btnPagarTxt").textContent = "Pagar " + pesosCOP(cop) + " con Mercado Pago";
  };
  const cargarPrecio = async () => {
    const btn = $("#btnPagar");
    btn.disabled = true;
    $("#btnPagarTxt").textContent = "Consultando el valor en pesos…";
    try {
      const p = await pagosApi("precios");
      if (!p.items[plan]) return noDisponible();
      if (p.items[plan].cop == null) { const e = new Error(); e.codigo = "trm_no_disponible"; throw e; }
      mostrarCop(p.items[plan].cop, p.trm);
    } catch (e) {
      $("#btnPagarTxt").textContent = "Reintentar";
      avisoPago("No pudimos preparar el pago", e.codigo ? pagosMensaje(e) : "Revisa tu conexión e inténtalo de nuevo.");
    }
    btn.disabled = false;
  };
  if (conectado) cargarPrecio();
  else if (!habilitado) noDisponible();
  else if (CONFIG.modoPrueba) $("#avisoPrueba").classList.add("on");

  const form = $("#formPago");
  const validar = (el) => {
    let ok = el.checkValidity();
    if (el.id === "whatsapp") ok = /^[0-9 ]{7,15}$/.test(el.value.trim());
    el.setAttribute("aria-invalid", ok ? "false" : "true");
    return ok;
  };
  $$("input[required]:not([type=checkbox])", form).forEach(el => el.addEventListener("blur", () => validar(el)));
  $$("input:not([type=checkbox])", form).forEach(el => el.addEventListener("input", () => { if (el.getAttribute("aria-invalid") === "true") validar(el); }));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!habilitado) return;
    if (conectado && totalCop == null) { $("#avisoFallo").hidden = true; return cargarPrecio(); }
    const campos = $$("input[required]:not([type=checkbox])", form);
    const malos = campos.filter(el => !validar(el));
    const acepto = $("#acepto");
    $(".acepto").classList.toggle("mal", !acepto.checked);
    if (malos.length) { malos[0].focus(); return; }
    if (!acepto.checked) { acepto.focus(); return; }

    guardarPaciente({
      plan,
      nombre: $("#nombre").value.trim(),
      correo: $("#correo").value.trim(),
      indicativo: $("#indicativo").value,
      whatsapp: $("#whatsapp").value.trim()
    });

    const btn = $("#btnPagar");
    btn.disabled = true; btn.classList.add("cargando");
    $("#btnPagarTxt").textContent = conectado ? "Abriendo Mercado Pago…" : "Procesando pago de prueba…";

    if (conectado) {
      try {
        const r = await pagosApi("crear", {
          plan, total_visto: totalCop,
          comprador: { nombre: $("#nombre").value, correo: $("#correo").value, telefono: $("#indicativo").value + " " + $("#whatsapp").value }
        });
        location.href = r.url;
      } catch (err) {
        btn.disabled = false; btn.classList.remove("cargando");
        if (err.codigo === "precio_cambio") {
          mostrarCop(err.datos.total);
          avisoPago("El valor en pesos cambió", "La tasa de cambio se actualizó. El nuevo total es " + pesosCOP(err.datos.total) + ". Si estás de acuerdo, continúa con el pago.");
        } else {
          $("#btnPagarTxt").textContent = "Pagar " + pesosCOP(totalCop) + " con Mercado Pago";
          avisoPago("No pudimos abrir el pago", pagosMensaje(err));
        }
      }
    } else if (CONFIG.modoPrueba) {
      setTimeout(() => { location.href = "agenda.html?plan=" + plan + "&status=approved&prueba=1"; }, 1400);
    } else {
      btn.disabled = false; btn.classList.remove("cargando");
      $("#btnPagarTxt").textContent = "Pagar con Mercado Pago";
      alertaPagoNoDisponible();
    }
  });
  enlacesPie();
}
function avisoPago(titulo, detalle) {
  const a = $("#avisoFallo");
  a.hidden = false;
  $(".e-t", a).textContent = titulo;
  $("#avisoFalloTxt").textContent = detalle;
  a.scrollIntoView({ block: "center" });
}
function alertaPagoNoDisponible() {
  const a = $("#avisoFallo");
  a.hidden = false;
  $("#avisoFalloTxt").textContent = "El pago en línea todavía no está disponible. Inténtalo de nuevo más tarde.";
}

/* ============================== AGENDA ============================== */
function iniciarAgenda() {
  const plan = planActual(["consulta", "integral", "dv3", "dv6", "control"]);
  const d = PLANES[plan];
  document.title = "Agenda · " + d.nombre + " · Dr. Jhon Serna";
  texto("[data-plan-nombre]", d.nombre);
  texto("[data-agenda-titulo]", d.agenda);

  const est = (Q.get("collection_status") || Q.get("status") || "").toLowerCase();
  const pagoId = Q.get("payment_id") || Q.get("collection_id") || "";
  const esPrueba = Q.get("prueba") === "1";
  const caja = $("#estado");

  if (plan === "control") {
    // Control de pacientes del programa: el pago ya está incluido
    $(".pasos").hidden = true;
    $("#eyebrow").textContent = "Programa Digestión Vital";
    pintarEstado(caja, "ok", "Control incluido en tu programa", "Este control hace parte de tu programa Digestión Vital. No tienes que pagar de nuevo.");
    const con = { nutricion: ["controlNutricion", "nutrición funcional"], emocional: ["controlEmocional", "salud mental y emocional"] }[Q.get("con")];
    if (con) {
      texto("[data-agenda-titulo]", "Elige el día y la hora de tu control de " + con[1]);
      if (!CONFIG.calendly[con[0]]) {
        pintarEstado(caja, "pend", "Agenda en preparación", "La agenda de " + con[1] + " estará disponible muy pronto. Te enviaremos el enlace a tu correo.");
        $("#bloqueAgenda").hidden = true;
        return enlacesPie();
      }
    }
    abrirCalendly(con ? con[0] : plan, plan);
    return enlacesPie();
  }

  pasos(2);
  if (PAGOS.servidor) { enlacesPie(); return agendaVerificada(plan, d); }
  const aprobado = d.pagoHabilitado !== false && (est === "approved" || (CONFIG.modoPrueba && (esPrueba || !est)));
  if (aprobado) {
    pintarEstado(caja, "ok", "Pago confirmado",
      esPrueba ? "Pago de prueba aprobado. Cuando Mercado Pago esté conectado aquí verás la confirmación real." : "Recibimos tu pago de " + d.precio + " por " + d.nombre + ". Ahora elige tu cita.",
      pagoId ? "Referencia de pago: " + pagoId : "");
    abrirCalendly(plan);
  } else if (["pending", "in_process", "authorized"].includes(est)) {
    pintarEstado(caja, "pend", "Tu pago está en proceso",
      "Mercado Pago aún no confirma el pago. Cuando se apruebe podrás elegir tu cita; si pagaste en efectivo puede tardar unas horas.",
      pagoId ? "Referencia de pago: " + pagoId : "");
    $("#bloqueAgenda").hidden = true;
    $("#accionesEstado").hidden = false;
  } else {
    pintarEstado(caja, "mal", est ? "El pago no se completó" : "Primero confirma tu pago",
      est ? "Mercado Pago no aprobó el pago. Puedes intentarlo de nuevo con otro medio." : (d.pagoHabilitado === false ? "El pago en línea de " + d.nombre + " todavía no está disponible." : "Para elegir tu cita primero realiza el pago de " + d.nombre + "."));
    $("#bloqueAgenda").hidden = true;
    $("#accionesEstado").hidden = false;
    $("#btnReintentar").href = "pago.html?plan=" + plan;
  }
  enlacesPie();
}

// Con servidor: la dirección de la página no prueba nada, decide el servidor.
async function agendaVerificada(plan, d) {
  const caja = $("#estado");
  const pedido = Q.get("pedido");
  const cerrar = (tipo, titulo, detalle) => {
    pintarEstado(caja, tipo, titulo, detalle);
    $("#accionesEstado").hidden = false;
    $("#btnReintentar").href = "pago.html?plan=" + plan;
  };
  $("#bloqueAgenda").hidden = true;
  if (!pedido) return cerrar("mal", "Primero confirma tu pago", "Para elegir tu cita primero realiza el pago de " + d.nombre + ". Si ya pagaste, abre el enlace del correo de confirmación.");
  pintarEstado(caja, "pend", "Confirmando tu pago", "Esto toma unos segundos.");
  let p;
  try { p = await pagosEstado(pedido, Q.get("collection_status") === "approved"); }
  catch (e) {
    cerrar("pend", "No pudimos consultar tu pago", "Si ya pagaste, no pagues de nuevo. Recarga esta página en un momento.");
    $("#btnReintentar").href = location.href; $("#btnReintentar").textContent = "Volver a consultar";
    return;
  }
  if (p.tipo !== "servicio") return cerrar("mal", "Este pedido no incluye una cita", "El pago corresponde a productos.");
  if (p.plan !== plan) { location.replace("agenda.html?plan=" + p.plan + "&pedido=" + encodeURIComponent(pedido)); return; }
  if (p.estado === "aprobado") {
    pintarEstado(caja, "ok", "Pago confirmado", "Recibimos tu pago de " + pesosCOP(p.total) + " por " + d.nombre + ". Ahora elige tu cita.", "Pedido " + p.numero + " · Referencia de pago: " + p.referencia);
    $("#bloqueAgenda").hidden = false;
    abrirCalendly(plan);
  } else if (p.estado === "en_proceso" || (p.estado === "pendiente" && ["approved", "pending", "in_process"].includes(Q.get("collection_status")))) {
    cerrar("pend", "Estamos confirmando tu pago", "No cierres esta página ni pagues de nuevo. Con PSE o Nequi suele tardar menos de un minuto y aquí se abrirá sola la agenda para elegir tu cita. Si pagaste en efectivo puede tardar unas horas: guarda esta página y vuelve a abrirla después.");
    $("#accionesEstado").hidden = true; caja.classList.add("espera"); caja.setAttribute("role", "status");
    pagosVigilar(pedido);
  } else if (p.estado === "devuelto") cerrar("mal", "Este pago fue devuelto", "Para agendar necesitas un nuevo pago.");
  else cerrar("mal", "El pago no se completó", "Mercado Pago no aprobó el pago. Puedes intentarlo de nuevo con otro medio.");
}

function pintarEstado(caja, tipo, titulo, detalle, ref) {
  const iconos = {
    ok: '<svg class="check-draw" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 12 10 17 19 7"></polyline></svg>',
    pend: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15.5 14"></polyline></svg>',
    mal: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><line x1="12" y1="7" x2="12" y2="13"></line><circle cx="12" cy="17" r="0.6" fill="currentColor"></circle></svg>'
  };
  caja.className = "estado in " + tipo;
  caja.innerHTML = '<span class="e-ic">' + iconos[tipo] + '</span><div><p class="e-t"></p><p class="e-d"></p>' + (ref ? '<span class="ref"></span>' : '') + '</div>';
  caja.querySelector(".e-t").textContent = titulo;
  caja.querySelector(".e-d").textContent = detalle;
  if (ref) caja.querySelector(".ref").textContent = ref;
  caja.hidden = false;
}

function abrirCalendly(plan, regreso) {
  const pac = leerPaciente() || {};
  const url = new URL(CONFIG.calendly[plan]);
  url.searchParams.set("hide_gdpr_banner", "1");
  url.searchParams.set("primary_color", "3e5bae");
  url.searchParams.set("text_color", "22244e");
  if (pac.nombre) url.searchParams.set("name", pac.nombre);
  if (pac.correo) url.searchParams.set("email", pac.correo);

  const destino = "bienvenida.html?plan=" + (regreso || plan);
  $("#linkYaAgende").href = destino;
  $("#linkCalendlyDirecto").href = url.toString();

  const cont = $("#calendly");
  cont.setAttribute("data-url", url.toString());
  const s = document.createElement("script");
  s.src = "https://assets.calendly.com/assets/external/widget.js";
  s.async = true;
  s.onerror = () => { $("#cargandoCal").innerHTML = '<p>No pudimos cargar la agenda aquí.</p><a class="b-navy btn" href="' + url.toString() + '" target="_blank" rel="noopener">Abrir la agenda</a>'; $("#cargandoCal").style.pointerEvents = "auto"; };
  document.body.appendChild(s);

  // Calendly avisa a la página cuando la persona termina de agendar
  window.addEventListener("message", (e) => {
    if (e.origin !== "https://calendly.com" || !e.data || typeof e.data.event !== "string") return;
    if (e.data.event === "calendly.event_type_viewed") $("#cargandoCal").classList.add("fuera");
    if (e.data.event === "calendly.event_scheduled") {
      try { sessionStorage.setItem("jsf_agendado", regreso || plan); } catch (err) {}
      $("#listo").classList.add("on");
      setTimeout(() => { location.href = destino; }, 2200);
    }
  });
  setTimeout(() => $("#cargandoCal").classList.add("fuera"), 6000);
}

/* ============================ BIENVENIDA ============================ */
function iniciarBienvenida() {
  const plan = planActual(["consulta", "integral", "dv3", "dv6", "control"]);
  const pac = leerPaciente() || {};
  const nombre = (pac.nombre || "").split(" ")[0];
  if (nombre) $("#saludoTxt").textContent = "Hola, " + nombre + ". Tu cita quedó agendada";

  if (plan === "control") {
    $(".pasos").hidden = true;
    $("#tituloB").textContent = "Tu control quedó agendado.";
    $("#subB").textContent = "Gracias por seguir avanzando en tu proceso. Te llegará la confirmación con el día y la hora a tu correo.";
    $("#bloqueVideo").hidden = true;
  } else {
    pasos(3);
    montarVideo(CONFIG.videoBienvenida[plan]);
  }
  if (PROGRAMAS.includes(plan) || plan === "control") {
    $("#bloqueControl").hidden = false;
    const nMeses = (PLANES[plan] && PLANES[plan].meses) || 6;
    $$(".meses span").forEach((m, k) => { m.hidden = k >= nMeses; });
    const enlace = new URL("agenda.html?plan=control", location.href).toString();
    $("#enlaceControl").textContent = enlace;
    $("#btnControl").href = "agenda.html?plan=control";
    $("#btnCopiar").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(enlace); $("#btnCopiarTxt").textContent = "Copiado"; }
      catch (e) { $("#btnCopiarTxt").textContent = "Copia el enlace"; }
      setTimeout(() => { $("#btnCopiarTxt").textContent = "Copiar"; }, 2500);
    });
  }
  enlacesPie();
}

function montarVideo(src) {
  const v = $("#video");
  const play = $("#play");
  if (!src) {
    play.addEventListener("click", () => { $("#playLabel").textContent = "Muy pronto: el video de bienvenida"; });
    return;
  }
  $("#notaVideo").hidden = true;
  play.addEventListener("click", () => {
    let html;
    const yt = src.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/);
    const vm = src.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (yt) html = '<iframe src="https://www.youtube-nocookie.com/embed/' + yt[1] + '?autoplay=1&rel=0" title="Video de bienvenida" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    else if (vm) html = '<iframe src="https://player.vimeo.com/video/' + vm[1] + '?autoplay=1" title="Video de bienvenida" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
    else html = '<video src="' + src.replace(/"/g, "") + '" controls autoplay playsinline></video>';
    v.insertAdjacentHTML("beforeend", html);
    $(".capa", v).remove();
  }, { once: true });
}

/* ------------------------------ Arranque ------------------------------ */
document.addEventListener("DOMContentLoaded", () => {
  const p = document.body.dataset.pagina;
  if (p === "pago") iniciarPago();
  if (p === "agenda") iniciarAgenda();
  if (p === "bienvenida") iniciarBienvenida();
});
