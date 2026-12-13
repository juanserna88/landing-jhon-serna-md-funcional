/* =====================================================================
   FLUJO DESPUÉS DE ELEGIR SERVICIO
   Landing  ->  pago.html  ->  agenda.html (Calendly)  ->  bienvenida.html

   CONFIGURACIÓN: todo lo que se cambia está en este bloque.
   ===================================================================== */
const CONFIG = {
  // Mientras Mercado Pago no esté conectado, el botón de pago simula un pago
  // aprobado para poder revisar el flujo completo. Cuando se conecte
  // Mercado Pago, cambiar a false: la agenda solo se abrirá si Mercado Pago
  // devuelve el pago como aprobado.
  modoPrueba: true,

  // Enlaces de pago de Mercado Pago (link de pago o init_point de Checkout Pro).
  // Si quedan vacíos se usa el modo de prueba.
  mercadoPago: {
    consulta: "",
    programa: ""
  },

  // Agendas de Calendly del Dr. Jhon Serna
  calendly: {
    consulta: "https://calendly.com/drjhonsernafuncional/consulta-de-1era-vez-1a1",
    programa: "https://calendly.com/drjhonsernafuncional/primera-vez-programa",
    control:  "https://calendly.com/drjhonsernafuncional/consulta-control-programa"
  },

  // Video de bienvenida: enlace de YouTube, Vimeo o un archivo .mp4.
  // Si queda vacío se muestra el espacio reservado.
  videoBienvenida: {
    consulta: "",
    programa: ""
  },

  terminos: "#",
  privacidad: "#"
};

/* ------------------------- Datos de cada servicio ------------------------- */
const PLANES = {
  consulta: {
    nombre: "Consulta médica 1:1",
    tipo: "Sesión individual",
    precio: "$49,9",
    nota: "Pago único · sesión individual conmigo",
    incluye: [
      "Valoración integral de tu historia y tus síntomas",
      "Estudio de los factores que contribuyen a tu enfermedad",
      "Estrategia terapéutica individualizada",
      "Presencial o virtual"
    ],
    agenda: "Elige el día y la hora de tu consulta",
    otro: "programa", otroTexto: "¿Prefieres el acompañamiento de 6 meses?"
  },
  programa: {
    nombre: "Programa de 6 meses",
    tipo: "Acompañamiento completo",
    precio: "$199,9",
    nota: "6 meses de seguimiento · equivale a $33,3 por mes",
    incluye: [
      "Valoración integral de tu historia y tus síntomas",
      "Estrategia terapéutica individualizada",
      "Seis meses de seguimiento médico personalizado",
      "Evaluación de tu evolución mes a mes",
      "Ajuste de estrategias, paso a paso hacia tus objetivos"
    ],
    agenda: "Elige el día y la hora de tu primera consulta del programa",
    otro: "consulta", otroTexto: "¿Prefieres empezar con una consulta 1:1?"
  },
  control: {
    nombre: "Control del programa",
    tipo: "Pacientes del programa de 6 meses",
    agenda: "Elige el día y la hora de tu control"
  }
};

/* ------------------------------- Utilidades ------------------------------- */
const Q = new URLSearchParams(location.search);
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const ICONO_CHECK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="5 12 10 17 19 7"></polyline></svg>';

function planActual(permitidos) {
  const p = (Q.get("plan") || "").toLowerCase();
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
}

/* =============================== PAGO =============================== */
function iniciarPago() {
  const plan = planActual(["consulta", "programa"]);
  const d = PLANES[plan];
  document.title = "Pago · " + d.nombre + " · Dr. Jhon Serna";
  pasos(1);

  // Resumen
  const r = $("#resumen");
  r.classList.add(plan === "programa" ? "p" : "c");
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

  const conectado = !!CONFIG.mercadoPago[plan];
  if (!conectado && CONFIG.modoPrueba) $("#avisoPrueba").classList.add("on");

  const form = $("#formPago");
  const validar = (el) => {
    let ok = el.checkValidity();
    if (el.id === "whatsapp") ok = /^[0-9 ]{7,15}$/.test(el.value.trim());
    el.setAttribute("aria-invalid", ok ? "false" : "true");
    return ok;
  };
  $$("input[required]:not([type=checkbox])", form).forEach(el => el.addEventListener("blur", () => validar(el)));
  $$("input:not([type=checkbox])", form).forEach(el => el.addEventListener("input", () => { if (el.getAttribute("aria-invalid") === "true") validar(el); }));

  form.addEventListener("submit", (e) => {
    e.preventDefault();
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
      // Integración real: Mercado Pago devuelve a agenda.html con el estado del pago
      location.href = CONFIG.mercadoPago[plan];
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
function alertaPagoNoDisponible() {
  const a = $("#avisoFallo");
  a.hidden = false;
  $("#avisoFalloTxt").textContent = "El pago en línea todavía no está disponible. Inténtalo de nuevo más tarde.";
}

/* ============================== AGENDA ============================== */
function iniciarAgenda() {
  const plan = planActual(["consulta", "programa", "control"]);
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
    $("#eyebrow").textContent = "Programa de 6 meses";
    pintarEstado(caja, "ok", "Control incluido en tu programa", "Este control hace parte de tu programa de 6 meses. No tienes que pagar de nuevo.");
    abrirCalendly(plan);
    return enlacesPie();
  }

  pasos(2);
  const aprobado = est === "approved" || (CONFIG.modoPrueba && (esPrueba || !est));
  if (aprobado) {
    pintarEstado(caja, "ok", "Pago confirmado",
      esPrueba ? "Pago de prueba aprobado. Cuando Mercado Pago esté conectado aquí verás la confirmación real." : "Recibimos tu pago de " + d.precio + " por la " + d.nombre.toLowerCase() + ". Ahora elige tu cita.",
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
      est ? "Mercado Pago no aprobó el pago. Puedes intentarlo de nuevo con otro medio." : "Para elegir tu cita primero realiza el pago de tu " + d.nombre.toLowerCase() + ".");
    $("#bloqueAgenda").hidden = true;
    $("#accionesEstado").hidden = false;
    $("#btnReintentar").href = "pago.html?plan=" + plan;
  }
  enlacesPie();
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

function abrirCalendly(plan) {
  const pac = leerPaciente() || {};
  const url = new URL(CONFIG.calendly[plan]);
  url.searchParams.set("hide_gdpr_banner", "1");
  url.searchParams.set("primary_color", "3e5bae");
  url.searchParams.set("text_color", "22244e");
  if (pac.nombre) url.searchParams.set("name", pac.nombre);
  if (pac.correo) url.searchParams.set("email", pac.correo);

  const destino = "bienvenida.html?plan=" + plan;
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
      try { sessionStorage.setItem("jsf_agendado", plan); } catch (err) {}
      $("#listo").classList.add("on");
      setTimeout(() => { location.href = destino; }, 2200);
    }
  });
  setTimeout(() => $("#cargandoCal").classList.add("fuera"), 6000);
}

/* ============================ BIENVENIDA ============================ */
function iniciarBienvenida() {
  const plan = planActual(["consulta", "programa", "control"]);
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
  if (plan !== "consulta") {
    $("#bloqueControl").hidden = false;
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
