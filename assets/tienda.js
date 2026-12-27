/* =====================================================================
   TIENDA · portafolio de productos del Dr. Jhon Serna
   La usan productos.html y las páginas de cada producto
   (biometa.html, gulhel.html, essenza.html, star-protect.html, prodermio.html).
   Todo lo que se cambia está en el bloque TIENDA.
   ===================================================================== */
// ventas: false muestra solo el portafolio (sin precios, carrito ni pago).
// precios: pesos colombianos por caja.
// El servidor de pagos se conecta en assets/pagos.js. Mientras esté vacío, el botón simula un pago aprobado.
// Con servidor, precios, promos y envío salen de Supabase (tablas catalogo y tienda) y lo de aquí es solo respaldo.
// promos: descuento sobre el total según el número de cajas (vale la más alta que se cumpla).
// envio.gratisDesde: número de cajas desde el que el envío es gratis.
// envio.tarifas: valor en pesos por departamento, por ejemplo { "Caldas": 9000, "Bogotá D.C.": 14000 }.
// envio.otros: tarifa para los departamentos que no estén en la lista. null = "por confirmar".
// suscripcion: true habilita la compra mensual. Necesita el servidor y las Suscripciones de Mercado Pago.
// testimonios: opiniones reales de cada producto, con permiso: { biometa: [{ t: "...", n: "Nombre" }] }.
const TIENDA = {
  ventas: true,
  precios: { biometa: 264900, essenza: 264900, gulhel: 264900, "star-protect": 264900, prodermio: 264900 },
  modoPrueba: !PAGOS.servidor,
  promos: [{ desde: 3, pct: 20 }, { desde: 2, pct: 10 }],
  envio: { gratisDesde: 2, otros: 22000, tarifas: {
    'Caldas': 15000, 'Risaralda': 15000, 'Quindío': 15000,
    'Arauca': 32000, 'Caquetá': 32000, 'Chocó': 32000, 'Guaviare': 32000, 'La Guajira': 32000, 'Putumayo': 32000,
    'Amazonas': 45000, 'Guainía': 45000, 'San Andrés y Providencia': 45000, 'Vaupés': 45000, 'Vichada': 45000 } },
  suscripcion: false,
  testimonios: {}
};

const SIS = [
  { id: 'todos', n: 'Todos' },
  { id: 'metabolismo', n: 'Metabolismo' },
  { id: 'digestivo', n: 'Digestión' },
  { id: 'sueno', n: 'Sueño y estrés' },
  { id: 'inmune', n: 'Defensas' },
  { id: 'piel', n: 'Piel' }
];
const svg = (p, c, s) => '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 24 24" fill="none" stroke="' + (c || 'currentColor') + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';

const P = [
  { id: 'biometa', name: 'Biometa', sis: 'metabolismo', sisN: 'Metabolismo', c: '#4B3FA8', tint: '#EEEBFA', nuevo: false,
    strain: 'Posbiótico BPL1® HT (Bifidobacterium animalis subsp. lactis CECT 8145, inactivado por calor). Alimento funcional.',
    tag: 'Cuida tu metabolismo y tu composición corporal.',
    lead: 'Para el eje intestino–metabolismo.',
    desc: 'Fortalece la salud intestinal y ayuda a ordenar el metabolismo: apoya la reducción del perímetro de cintura y el equilibrio del azúcar y las grasas en la sangre.',
    bens: [['Favorece tu contorno corporal', 'es el posbiótico con un ensayo clínico publicado que mostró menos centímetros de cintura.'], ['Apoya el postoperatorio estético', 'ayuda a mantener a largo plazo los resultados de los procedimientos.'], ['Contribuye al equilibrio metabólico', 'modula los niveles de azúcar y de grasas en la sangre.']],
    facts: [['Cuándo', 'En ayunas'], ['Cómo se toma', 'Directo del sobre. No es necesario disolverlo'], ['Dosis', '1 sobre al día'], ['Duración', 'Mínimo 12 semanas'], ['Presentación', 'Caja x 30 sobres de 10 ml']],
    ev: [['Ensayo doble ciego de 12 semanas: 1,84 cm menos de cintura y mejoría de la resistencia a la insulina, el colesterol LDL y los triglicéridos.', 'Microbial Biotechnology, 2022'], ['Adultos con obesidad abdominal: menos marcadores de grasa corporal frente a placebo.', 'Pedret y cols., International Journal of Obesity, 2019'], ['Niños con obesidad: menor adiposidad con el suplemento.', 'Martorell y cols., Nutrients, 2021']],
    note: 'Estatus GRAS (FDA) y QPS (EFSA). BPL1® es una marca registrada de Biopolis S.L. Biometa no es un medicamento y no sustituye tratamientos médicos ni una alimentación equilibrada.',
    imgs: ['biometa-1', 'biometa-2'], q: 'peso cintura grasa abdominal azucar glucosa colesterol trigliceridos postoperatorio silueta' },
  { id: 'gulhel', name: 'Gulhel', sis: 'digestivo', sisN: 'Salud digestiva', c: '#7E8F12', tint: '#F1F5D8', nuevo: false,
    strain: 'Posbiótico ES1 HT (Bifidobacterium longum CECT 7347, inactivado por calor) con zinc bisglicinato. Alimento funcional.',
    tag: 'Cuida tu intestino y siente la diferencia en todo.',
    lead: 'Para la barrera intestinal y el tránsito.',
    desc: 'Ayuda a restaurar y fortalecer la barrera intestinal, a reducir la permeabilidad aumentada y a mejorar el tránsito. El zinc bisglicinato es una forma de zinc que el cuerpo aprovecha mejor y apoya la reparación del revestimiento intestinal.',
    bens: [['Alivia los síntomas digestivos', 'reduce la distensión y el dolor abdominal en el intestino irritable y otros trastornos funcionales.'], ['Te acompaña con antibióticos', 'cuida tu intestino durante y después del tratamiento, sin riesgo de interacciones.'], ['Estabiliza el intestino', 'aumenta las bacterias beneficiosas del colon y disminuye la reactividad a los alimentos.']],
    facts: [['Cuándo', 'En cualquier momento del día'], ['Cómo se toma', 'Disuelto en agua'], ['Dosis', '1 sobre al día'], ['Duración', 'Mínimo 12 semanas'], ['Presentación', 'Caja x 30 sobres · sabor lima-limón']],
    ev: [['200 adultos con intestino irritable con diarrea, 12 semanas: los síntomas bajaron cerca de tres veces más que con placebo, con mejoría del dolor, la calidad de vida y la ansiedad.', 'Ensayo aleatorizado doble ciego, Gut Microbes, 2024'], ['60 adultos con síntomas digestivos leves, 8 semanas: más bacterias productoras de butirato y menos colesterol, con muy buena tolerancia.', 'Ensayo piloto doble ciego, 2024']],
    note: 'Gulhel no es un medicamento y no sustituye tratamientos médicos ni una alimentación equilibrada.',
    imgs: ['gulhel-1', 'gulhel-2'], q: 'colon intestino irritable inflamacion distension gases dolor abdominal antibioticos estrenimiento diarrea permeabilidad' },
  { id: 'essenza', name: 'Essenza', sis: 'sueno', sisN: 'Sueño y bienestar emocional', c: '#B12569', tint: '#F9E6EF', nuevo: false,
    strain: 'Posbiótico CP2305 HT (Lactobacillus gasseri CP2305, inactivado por calor). Alimento funcional.',
    tag: 'Cuida tu tranquilidad y tu sueño reparador.',
    lead: 'Para el eje intestino–cerebro.',
    desc: 'Mejora la calidad del sueño y ayuda a bajar el estrés y la ansiedad al disminuir el cortisol, sin sedación, sin dependencia y sin efectos adversos.',
    bens: [['Sueño reparador', 'mejora la calidad del sueño desde las primeras semanas.'], ['Sin sedación ni dependencia', 'a diferencia de los hipnóticos, no genera tolerancia ni síndrome de abstinencia.'], ['Tranquilidad y bienestar', 'reduce el estrés y la ansiedad; útil en estrés crónico, menopausia, sobreentrenamiento y recuperación postoperatoria.']],
    facts: [['Cuándo', 'En cualquier momento del día'], ['Cómo se toma', 'Disuelto en agua'], ['Dosis', '1 sobre al día'], ['Duración', 'Mínimo 3 meses'], ['Presentación', 'Caja x 30 sobres · sabor arándano']],
    ev: [['60 estudiantes de medicina bajo estrés, 24 semanas: 22 % menos ansiedad, mejor calidad del sueño y más sueño profundo.', 'Ensayo aleatorizado doble ciego, Nutrients, 2019'], ['Adultos bajo estrés académico, 4 semanas: menos insomnio y menos cortisol en saliva.', 'Ensayo cruzado doble ciego, 2017'], ['Mujeres de 40 a 60 años con síntomas del climaterio, cerca de 6 meses: menos sofocos, ansiedad, insomnio y fatiga.', 'Ensayo aleatorizado doble ciego, Nutrients, 2022']],
    note: 'Essenza no es un medicamento y no sustituye tratamientos médicos ni una alimentación equilibrada.',
    imgs: ['essenza-1', 'essenza-2'], q: 'sueno dormir insomnio estres ansiedad cortisol menopausia climaterio animo' },
  { id: 'star-protect', name: 'Star Protect DK', sis: 'inmune', sisN: 'Sistema inmune', c: '#1F5D9E', tint: '#E4EEF8', nuevo: true,
    strain: 'Tres cepas: Lacticaseibacillus rhamnosus GG, Bifidobacterium lactis A026 y Bifidobacterium longum A730. Nutracéutico.',
    tag: 'Protección que nace desde tu interior.',
    lead: 'Para las defensas, en cada etapa de la vida.',
    desc: 'Fórmula posbiótica y probiótica que ayuda a regular el sistema inmune y a fortalecer la barrera intestinal, con atención especial a la infancia temprana y a la adultez mayor.',
    bens: [['Refuerza tus defensas', 'ayuda al cuerpo a responder mejor frente a resfriados, gripes y molestias digestivas.'], ['Cuida tu intestino', 'fortalece la pared intestinal y baja la inflamación de bajo grado.'], ['Te acompaña en cada etapa', 'apoyo extra en la infancia, cuando el sistema inmune se forma, y en la adultez mayor, cuando se debilita.']],
    facts: [['Cuándo', 'En cualquier momento del día'], ['Cómo se toma', 'Disuelto en 200 ml de agua'], ['Dosis', '1 sobre al día'], ['Presentación', 'Caja x 30 sobres de 3 g']],
    ev: [['L. rhamnosus GG es una de las cepas probióticas más estudiadas del mundo, con evidencia en la prevención de infecciones respiratorias y de la diarrea por antibióticos.', 'Revisión Cochrane, 2015; PNAS, 2009']],
    note: 'Cepas con estatus GRAS (FDA). Star Protect DK es un nutracéutico: no es un medicamento y no sustituye tratamientos médicos ni una alimentación equilibrada.',
    imgs: ['star-protect-1', 'star-protect-2'], q: 'defensas inmune gripa resfriado ninos adulto mayor infecciones' },
  { id: 'prodermio', name: 'Prodermio', sis: 'piel', sisN: 'Piel', c: '#D93A61', tint: '#FDE9EE', nuevo: true,
    strain: 'Cuatro cepas: Lacticaseibacillus rhamnosus GG, Lacticaseibacillus casei, Bifidobacterium lactis y Bifidobacterium longum. Nutracéutico.',
    tag: 'Tu piel, un reflejo de tu intestino.',
    lead: 'Para el eje intestino–piel.',
    desc: 'Trabaja desde el intestino para fortalecer la piel y frenar su envejecimiento prematuro.',
    bens: [['Hidrata tu piel desde adentro', 'fortalece la barrera cutánea y reduce la pérdida de agua; la piel queda más suave y flexible.'], ['Calma la piel sensible', 'aumenta la IL-10 y las células T reguladoras, y ayuda a reducir el enrojecimiento y la reactividad.'], ['Frena el envejecimiento prematuro', 'combate la inflamación silenciosa que degrada el colágeno con el tiempo.']],
    facts: [['Cuándo', 'En cualquier momento del día'], ['Cómo se toma', 'Disuelto en 200 ml de agua'], ['Dosis', '1 sobre al día'], ['Presentación', 'Caja x 30 sobres de 3 g']],
    ev: [['Bifidobacterium longum mejoró la tolerancia de la piel reactiva.', 'Experimental Dermatology, 2010']],
    note: 'Prodermio es un nutracéutico: no es un medicamento y no sustituye tratamientos médicos ni una alimentación equilibrada.',
    imgs: ['prodermio-1', 'prodermio-2'], q: 'piel acne rosacea hidratacion arrugas colageno envejecimiento sensible' }
];
const byId = Object.fromEntries(P.map((p) => [p.id, p]));
const img = (n) => 'img/productos/' + n + '.webp';
const fmt = (v) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(v).replace(/\s/g, '');
const priceOf = (id) => TIENDA.precios[id];
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const $ = (id) => document.getElementById(id);
const BAG = '<path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/>';
const CHECK = '<path d="M5 12l5 5 9-10"/>';
const FLECHA = '<path d="M5 12h14M13 6l6 6-6 6"/>';
const CAMION = '<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>';

/* ---------- Cuentas: descuento por cantidad y envío ---------- */
function cuentas(items, depto) { // items: { id: cajas }
  const ids = Object.keys(items).filter((k) => byId[k] && items[k] > 0 && priceOf(k) != null);
  const n = ids.reduce((a, k) => a + items[k], 0);
  const subtotal = ids.reduce((a, k) => a + priceOf(k) * items[k], 0);
  const pct = pctPara(n), descuento = Math.round(subtotal * pct / 100);
  const envio = n ? envioPara(n, depto) : 0;
  return { ids, n, subtotal, pct, descuento, envio, total: subtotal - descuento + (envio || 0) };
}

/* ---------- Carrito (guardado en el navegador) ---------- */
let cart = {};
try { cart = JSON.parse(localStorage.getItem('carritoJS') || '{}') || {}; } catch (e) { cart = {}; }
const save = () => { try { localStorage.setItem('carritoJS', JSON.stringify(cart)); } catch (e) {} };
let tt, lastFocus = null;
function toast(t) { $('toastT').textContent = t; $('toast').classList.add('show'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('show'), 2200); }
function lock(on) { document.documentElement.classList.toggle('noscroll', on); document.body.classList.toggle('noscroll', on); }
function add(id, n) {
  cart[id] = Math.min(24, (cart[id] || 0) + n); save(); renderCart();
  const c = $('cartN'); c.classList.add('bump'); setTimeout(() => c.classList.remove('bump'), 350);
  toast(byId[id].name + (n > 1 ? ' x' + n : '') + ' en tu carrito');
}
function msg(t) { $('cMsg').textContent = t; $('cMsg').classList.add('show'); }

function montarCarrito() {
  document.body.insertAdjacentHTML('beforeend', '<div class="drawer" id="drawer" aria-hidden="true"><div class="scrim" data-cclose></div>' +
    '<aside class="panel" role="dialog" aria-modal="true" aria-labelledby="cTitle">' +
    '<div class="p-head"><h2 id="cTitle">Tu carrito</h2><button type="button" class="x" style="position:static" data-cclose aria-label="Cerrar carrito">' + svg('<path d="M6 6l12 12M18 6L6 18"/>', null, 18) + '</button></div>' +
    '<div class="p-body"><div class="p-list" id="cList"></div><form class="p-foot" id="cFoot" novalidate>' +
    '<p class="p-promo" id="cPromo"></p><dl class="sumas" id="cSumas"></dl>' +
    '<p class="p-sub">Datos para el envío, solo en Colombia</p>' +
    '<div class="row2"><input id="cName" placeholder="Nombre completo" aria-label="Nombre completo" autocomplete="name"><input id="cTel" type="tel" inputmode="numeric" placeholder="WhatsApp" aria-label="WhatsApp" autocomplete="tel-national"></div>' +
    '<input id="cMail" type="email" placeholder="Correo electrónico" aria-label="Correo electrónico" autocomplete="email">' +
    '<div class="row2"><select id="cDepto" aria-label="Departamento"><option value="">Departamento</option>' + DEPTOS.map((d) => '<option>' + d + '</option>').join('') + '</select><input id="cCity" placeholder="Ciudad o municipio" aria-label="Ciudad o municipio" autocomplete="address-level2"></div>' +
    '<input id="cAddr" placeholder="Dirección de entrega" aria-label="Dirección de entrega" autocomplete="street-address">' +
    '<button type="submit" class="btn btn-dark" id="cSend"></button><p class="p-msg" id="cMsg" role="status"></p>' +
    '<p class="seg">Pago procesado por Mercado Pago. Este sitio no guarda los datos de tu tarjeta.</p>' +
    '<p class="prueba" id="cPrueba"><strong>Modo de prueba.</strong> Mercado Pago aún no está conectado: el botón simula un pago aprobado. No se cobra nada ni se despacha.</p>' +
    '</form></div></aside></div>' +
    '<div class="toast" id="toast" role="status" aria-live="polite"><span id="toastT"></span></div>');
  // Recuerda a dónde se envía: en la próxima visita el envío aparece ya calculado
  try { const l = JSON.parse(localStorage.getItem('envioJS') || '{}'); if (DEPTOS.includes(l.depto)) $('cDepto').value = l.depto; $('cCity').value = l.ciudad || ''; } catch (e) {}
  const recordar = () => { try { localStorage.setItem('envioJS', JSON.stringify({ depto: $('cDepto').value, ciudad: $('cCity').value.trim() })); } catch (e) {} };
  $('cDepto').addEventListener('change', () => { recordar(); renderCart(); });
  $('cCity').addEventListener('change', recordar);
  $('cList').addEventListener('click', (e) => {
    const q = e.target.closest('[data-q]'), r = e.target.closest('[data-rm]');
    if (q) { const id = q.dataset.id; cart[id] = Math.max(0, Math.min(24, cart[id] + Number(q.dataset.q))); if (!cart[id]) delete cart[id]; }
    else if (r) delete cart[r.dataset.rm]; else return;
    save(); renderCart();
  });
  $('openCart').onclick = openCart;
  $('drawer').addEventListener('click', (e) => { if (e.target.closest('[data-cclose]')) closeCart(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('drawer').classList.contains('open')) closeCart(); });
  $('cFoot').addEventListener('submit', pagar);
}
function openCart() { lastFocus = document.activeElement; $('cMsg').classList.remove('show'); $('drawer').classList.add('open'); $('drawer').setAttribute('aria-hidden', 'false'); lock(true); setTimeout(() => $('drawer').querySelector('.x').focus(), 60); }
function closeCart() { $('drawer').classList.remove('open'); $('drawer').setAttribute('aria-hidden', 'true'); lock(false); if (lastFocus) lastFocus.focus(); }

function textoPromo(n) {
  const sig = TIENDA.promos.filter((p) => p.desde > n).sort((a, b) => a.desde - b.desde)[0];
  if (!sig) return 'Tienes el mayor descuento y envío gratis.';
  const f = sig.desde - n, gratis = n < TIENDA.envio.gratisDesde && sig.desde >= TIENDA.envio.gratisDesde;
  return 'Agrega ' + f + (f === 1 ? ' caja' : ' cajas') + ' más y recibe ' + sig.pct + ' % de descuento' + (gratis ? ' y envío gratis.' : '.');
}
function renderCart() {
  const c = cuentas(cart, $('cDepto').value);
  $('cartN').textContent = c.n;
  $('cFoot').hidden = !c.n;
  if (!c.n) { $('cList').innerHTML = '<div class="p-empty"><p>Tu carrito está vacío.</p><p><a href="productos.html">Ver los productos</a></p></div>'; return; }
  $('cList').innerHTML = c.ids.map((id) => { const p = byId[id]; return '<div class="line" style="--tint:' + p.tint + '"><div class="th"><img src="' + img(p.imgs[1]) + '" alt=""></div><div><h3>' + p.name + '</h3><small>' + fmt(priceOf(id)) + ' por caja</small><div class="qty"><button type="button" data-q="-1" data-id="' + id + '" aria-label="Quitar una caja de ' + p.name + '">' + svg('<path d="M5 12h14"/>', null, 14) + '</button><output>' + cart[id] + '</output><button type="button" data-q="1" data-id="' + id + '" aria-label="Agregar una caja de ' + p.name + '">' + svg('<path d="M12 5v14M5 12h14"/>', null, 14) + '</button></div></div><button type="button" class="rm" data-rm="' + id + '" aria-label="Quitar ' + p.name + ' del carrito">' + svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', null, 18) + '</button></div>'; }).join('');
  $('cPromo').textContent = textoPromo(c.n);
  const depto = $('cDepto').value;
  const env = c.envio === 0 ? 'Gratis' : c.envio != null ? fmt(c.envio) : depto ? 'Por confirmar' : 'Elige tu departamento';
  $('cSumas').innerHTML = '<div><dt>' + c.n + (c.n === 1 ? ' caja' : ' cajas') + '</dt><dd>' + fmt(c.subtotal) + '</dd></div>' +
    (c.pct ? '<div><dt>Descuento del ' + c.pct + ' %</dt><dd>-' + fmt(c.descuento) + '</dd></div>' : '') +
    '<div><dt>Envío' + (depto ? ' a ' + depto : '') + '</dt><dd>' + env + '</dd></div><div class="t"><dt>Total' + (c.envio == null ? ' sin envío' : '') + '</dt><dd>' + fmt(c.total) + '</dd></div>' +
    (c.envio == null ? '<p>' + (depto ? 'Todavía no tenemos la tarifa para tu departamento.' : 'Elige tu departamento y el envío se suma automáticamente.') + '</p>' : '');
  $('cSend').textContent = 'Pagar ' + fmt(c.total) + ' con Mercado Pago';
  $('cPrueba').hidden = !TIENDA.modoPrueba;
}
async function pagar(e) {
  e.preventDefault();
  const f = { nombre: $('cName'), tel: $('cTel'), correo: $('cMail'), departamento: $('cDepto'), ciudad: $('cCity'), direccion: $('cAddr') };
  const c = cuentas(cart, f.departamento.value);
  if (!c.n) return;
  const mal = [];
  if (f.nombre.value.trim().length < 3) mal.push(f.nombre);
  if (f.tel.value.replace(/\D/g, '').length < 7) mal.push(f.tel);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.value.trim())) mal.push(f.correo);
  if (!f.departamento.value) mal.push(f.departamento);
  if (!f.ciudad.value.trim()) mal.push(f.ciudad);
  if (f.direccion.value.trim().length < 5) mal.push(f.direccion);
  Object.values(f).forEach((el) => el.classList.toggle('bad', mal.includes(el)));
  if (mal.length) { mal[0].focus(); msg('Completa los datos marcados para el envío.'); return; }
  $('cMsg').classList.remove('show');
  const comprador = {}; Object.keys(f).forEach((k) => comprador[k] = f[k].value.trim());
  const items = c.ids.map((id) => ({ id: id, title: byId[id].name, quantity: cart[id], unit_price: priceOf(id), currency_id: 'COP' }));
  const numero = 'JS-' + Date.now().toString(36).toUpperCase().slice(-6);
  try { sessionStorage.setItem('pedidoJS', JSON.stringify({ numero: numero, items: items, pct: c.pct, descuento: c.descuento, envio: c.envio, total: c.total, comprador: comprador, fecha: new Date().toISOString() })); } catch (err) {}
  $('cSend').disabled = true;
  if (TIENDA.modoPrueba) { msg('Procesando pago de prueba...'); setTimeout(() => { location.href = 'gracias.html?prueba=1&collection_status=approved'; }, 900); return; }
  try {
    if (c.envio == null) { const x = new Error(); x.codigo = 'envio_por_confirmar'; throw x; }
    msg('Abriendo Mercado Pago...');
    const r = await pagosApi('crear', { items: c.ids.map((id) => ({ id: id, cantidad: cart[id] })), total_visto: c.total, comprador: Object.assign({ telefono: comprador.tel }, comprador) });
    location.href = r.url;
  } catch (err) {
    $('cSend').disabled = false;
    if (err.codigo === 'precio_cambio') { await cargarTienda(); msg('El valor se actualizó. Revisa el nuevo total antes de pagar.'); } else msg(pagosMensaje(err));
  }
}
async function cargarTienda() {
  try { await pagosTienda(); renderCart(); } catch (e) {}
}

/* ---------- Opiniones reales sobre la consulta (perfil de Doctoralia) ---------- */
const OPINIONES = [
  ['Es un excelente profesional, la consulta es muy completa y la información es clara. Muy recomendado.', 'Laura', 'Mayo de 2026'],
  ['El Dr. Serna se toma el tiempo de escuchar muy atentamente a sus pacientes.', 'N. St.', 'Diciembre de 2025'],
  ['Despejó todas mis dudas y me dio un tratamiento que me hace sentir muy cómodo.', 'M. D.', 'Marzo de 2026']
];
function opiniones(caja, id) {
  const propias = id && TIENDA.testimonios[id] || [];
  caja.innerHTML = (propias.length ? '<h2>Lo que dicen de ' + byId[id].name + '</h2><div class="ops">' + propias.map((o) => '<figure><blockquote>“' + o.t + '”</blockquote><figcaption>' + o.n + '</figcaption></figure>').join('') + '</div>' : '') +
    '<h2>Lo que dicen los pacientes del Dr. Jhon</h2><p class="ops-n">Opiniones sobre su consulta médica, publicadas en Doctoralia: 5 de 5 en 38 opiniones. No se refieren a los productos.</p><div class="ops">' +
    OPINIONES.map((o) => '<figure><blockquote>“' + o[0] + '”</blockquote><figcaption>' + o[1] + '<span>' + o[2] + '</span></figcaption></figure>').join('') +
    '</div><p class="ops-l"><a href="https://www.doctoralia.co/jhon-alexander-serna-zuluaga-2" target="_blank" rel="noopener">Ver todas las opiniones en Doctoralia</a></p>';
}

/* ---------- Catálogo (productos.html) ---------- */
function iniciarCatalogo() {
  const h = location.hash.slice(1); if (byId[h]) { location.replace(h + '.html'); return; } // enlaces viejos: productos.html#essenza
  let sel = 'todos', sortBy = 'dest';
  $('chips').innerHTML = SIS.map((s) => '<button type="button" class="chipf" data-s="' + s.id + '" aria-pressed="' + (s.id === 'todos') + '">' + s.n + '</button>').join('');
  $('grid').innerHTML = P.map((p, i) => '<article class="card" data-id="' + p.id + '" data-i="' + i + '" style="--c:' + p.c + ';--tint:' + p.tint + '">' +
    '<a class="card-art" href="' + p.id + '.html" tabindex="-1" aria-hidden="true"><img src="' + img(p.imgs[0]) + '" alt="" loading="lazy"></a>' +
    '<div class="card-body"><p class="sys">' + p.sisN + (p.nuevo ? ' · Nuevo' : '') + '</p><h3><a href="' + p.id + '.html">' + p.name + '</a></h3><p class="tag">' + p.tag + '</p>' +
    '<div class="card-foot">' + (TIENDA.ventas ? '<span class="price">' + fmt(priceOf(p.id)) + '</span>' : '') + '<a class="ver" href="' + p.id + '.html">Ver producto</a></div>' +
    (TIENDA.ventas ? '<button type="button" class="add" data-add="' + p.id + '">Agregar al carrito</button>' : '') + '</div></article>').join('');
  function aplicar() {
    const q = norm($('q').value.trim()), cards = [...document.querySelectorAll('.card')]; let n = 0;
    cards.forEach((el) => { const p = byId[el.dataset.id]; const ok = (sel === 'todos' || p.sis === sel) && (!q || norm(p.name + ' ' + p.sisN + ' ' + p.tag + ' ' + p.desc + ' ' + p.q).includes(q)); el.classList.toggle('hide', !ok); if (ok) n++; });
    cards.sort((a, b) => sortBy === 'az' ? byId[a.dataset.id].name.localeCompare(byId[b.dataset.id].name, 'es') : sortBy === 'new' ? (byId[b.dataset.id].nuevo - byId[a.dataset.id].nuevo) || (a.dataset.i - b.dataset.i) : a.dataset.i - b.dataset.i).forEach((el) => $('grid').appendChild(el));
    $('count').textContent = n === 1 ? '1 producto' : n + ' productos';
    $('shopTitle').textContent = sel === 'todos' ? 'Todos los productos' : 'Para cuidar: ' + SIS.find((s) => s.id === sel).n.toLowerCase();
    $('empty').classList.toggle('show', n === 0);
  }
  $('chips').addEventListener('click', (e) => { const b = e.target.closest('.chipf'); if (!b) return; sel = b.dataset.s; document.querySelectorAll('.chipf').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); aplicar(); });
  $('q').addEventListener('input', aplicar);
  $('sort').addEventListener('change', (e) => { sortBy = e.target.value; aplicar(); });
  $('grid').addEventListener('click', (e) => { const a = e.target.closest('[data-add]'); if (a) add(a.dataset.add, 1); });
  aplicar(); opiniones($('opiniones'));
}

/* ---------- Página de cada producto ---------- */
function iniciarProducto(id) {
  const p = byId[id]; document.documentElement.style.setProperty('--c', p.c); document.documentElement.style.setProperty('--tint', p.tint);
  $('pThumbs').innerHTML = p.imgs.map((n, i) => '<button type="button" aria-pressed="' + (i === 0) + '" data-src="' + img(n) + '" aria-label="Foto ' + (i + 1) + ' de ' + p.name + '"><img src="' + img(n) + '" alt=""></button>').join('');
  $('pThumbs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('#pThumbs button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); $('pImg').src = b.dataset.src; });
  $('pBens').innerHTML = p.bens.map((b) => '<li><b>' + b[0] + '</b><span>' + b[1].charAt(0).toUpperCase() + b[1].slice(1) + '</span></li>').join('');
  $('pFacts').innerHTML = p.facts.map((f) => '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>').join('');
  $('pEv').innerHTML = p.ev.map((v) => '<li>' + v[0] + '<small>' + v[1] + '</small></li>').join('');
  $('pNote').textContent = p.note;
  $('pOtros').innerHTML = P.filter((x) => x.id !== id).map((x) => '<a href="' + x.id + '.html" style="--tint:' + x.tint + '"><span class="o-im"><img src="' + img(x.imgs[0]) + '" alt="" loading="lazy"></span><b>' + x.name + '</b><span>' + x.sisN + '</span></a>').join('');
  opiniones($('opiniones'), id);
  if (!TIENDA.ventas) { $('pCompra').innerHTML = '<a class="btn btn-dark" href="index.html#servicios">Pregúntale al Dr. Jhon en tu consulta</a>'; return; }
  let n = 1;
  $('pPacks').innerHTML = [1, 2, 3].map((k) => { const c = cuentas({ [id]: k }, ''); return '<label class="pack"><input type="radio" name="pack" value="' + k + '"' + (k === 1 ? ' checked' : '') + '><span class="pk-t"><b>' + k + (k === 1 ? ' caja' : ' cajas') + '</b><small>' + (k === 1 ? 'Precio completo, más envío' : c.pct + ' % de descuento y envío gratis') + '</small></span><span class="pk-p">' + (c.pct ? '<s>' + fmt(c.subtotal) + '</s>' : '') + fmt(c.subtotal - c.descuento) + '</span></label>'; }).join('');
  $('pPacks').addEventListener('change', (e) => { n = Number(e.target.value); });
  $('pSus').innerHTML = '<label><input type="radio" name="modo" value="una" checked> Compra única</label><label' + (TIENDA.suscripcion ? '' : ' class="off"') + '><input type="radio" name="modo" value="mes"' + (TIENDA.suscripcion ? '' : ' disabled') + '> Suscripción: recíbelo cada mes' + (TIENDA.suscripcion ? '' : ' <small>Muy pronto</small>') + '</label>';
  $('pAdd').onclick = () => { add(id, n); openCart(); };
}

/* ---------- Arranque ---------- */
document.addEventListener('DOMContentLoaded', () => {
  if (!TIENDA.ventas) document.documentElement.classList.add('solo');
  const q = new URLSearchParams(location.search);
  if ((q.get('collection_status') || q.get('status')) && TIENDA.ventas) { location.replace('gracias.html' + location.search); return; }
  montarCarrito(); renderCart();
  if (PAGOS.servidor) cargarTienda();
  const prod = document.body.dataset.producto;
  if (prod) iniciarProducto(prod); else iniciarCatalogo();
});
