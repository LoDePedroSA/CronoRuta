/* ============================================================
   CONFIGURACIÓN FIREBASE
============================================================ */
const firebaseConfig = {
  apiKey: "AIzaSyC0Jimi-JuSIF6R18xEB26gHmK2QhIHCKk",
  authDomain: "armadosstudios.firebaseapp.com",
  projectId: "armadosstudios",
  storageBucket: "armadosstudios.firebasestorage.app",
  messagingSenderId: "750018454804",
  appId: "1:750018454804:web:3cdb44ea4d63cfca050e01"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

/* ============================================================
   TOASTS
============================================================ */
function showToast(message, type = "info", duration = 5000) {
  const container = document.getElementById("toast-container");
  if (!container) { console.log("[Toast]", type, message); return; }

  const icons = { success: "✅", error: "❌", info: "ℹ️", warning: "⚠️" };
  const toast = document.createElement("div");
  toast.className = "toast " + type;

  const iconEl = document.createElement("span");
  iconEl.className = "toast-icon";
  iconEl.textContent = icons[type] || icons.info;

  const textEl = document.createElement("span");
  textEl.className = "toast-text";
  textEl.textContent = message;

  toast.appendChild(iconEl);
  toast.appendChild(textEl);
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("removing");
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

/* ============================================================
   SISTEMA DE ROLES
============================================================ */
function isAdmin() { return localStorage.getItem("admin") === "true"; }

function updateUIBasedOnRole() {
  const admin = isAdmin();

  document.querySelectorAll(".admin-only").forEach(el => {
    el.style.display = admin ? "" : "none";
  });

  document.getElementById("floating-btn").textContent = admin ? "🔓" : "🔐";
  document.getElementById("login-menu").classList.remove("open");
  document.getElementById("logout-menu").classList.remove("open");

  const active = document.querySelector(".tab-section.active");
  if (!admin && active && active.classList.contains("admin-only")) {
    switchTab("inicio");
  }
}

/* ============================================================
   NAVEGACIÓN CON PILA + MEMORIA DE SCROLL + ÚLTIMA PESTAÑA
============================================================ */
const navStack = [];
let currentTab = null;
let isNavigating = false;
const scrollMemory = {};

function switchTab(tabId, options = {}) {
  if (isNavigating) return;
  if (tabId === currentTab && !options.force) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  isNavigating = true;

  if (currentTab) scrollMemory[currentTab] = window.scrollY;

  if (options.push !== false && currentTab && currentTab !== tabId) {
    navStack.push({ tab: currentTab, scrollY: scrollMemory[currentTab] || 0 });
  }

  document.querySelectorAll(".tab-section").forEach(s => s.classList.remove("active"));
  const sec = document.getElementById(tabId);
  if (sec) sec.classList.add("active");

  currentTab = tabId;

  // Guardar última pestaña (solo si es una pestaña válida)
  if (tabId && tabId !== "pedido" && tabId !== "estadisticas") {
    localStorage.setItem("last_tab", tabId);
  }

  const targetY = (options.restoreScroll !== false && scrollMemory[tabId] != null)
    ? scrollMemory[tabId] : 0;

  setTimeout(() => {
    window.scrollTo({ top: targetY, behavior: options.smoothScroll ? "smooth" : "auto" });
    isNavigating = false;
  }, 30);

  if (tabId === "nuevo-pedido-pag") prepararNuevoPedido();
}

function goBack() {
  if (navStack.length === 0) return false;
  const prev = navStack.pop();
  switchTab(prev.tab, { push: false, restoreScroll: true, force: true });
  setTimeout(() => {
    window.scrollTo({ top: prev.scrollY, behavior: "auto" });
  }, 40);
  return true;
}

document.addEventListener("keydown", (e) => {
  // F9: abrir/cerrar menú de comandos (solo admin)
  if (e.key === "F9") {
    e.preventDefault();
    if (isAdmin() || window.__commandMenuForceOpen) {
      toggleCommandMenu();
    }
    return;
  }

  if (e.key === "Escape") {
    const cmdOverlay = document.getElementById("command-overlay");
    if (cmdOverlay && cmdOverlay.classList.contains("open")) {
      closeCommandMenu();
      return;
    }

    const loginMenu = document.getElementById("login-menu");
    const logoutMenu = document.getElementById("logout-menu");
    const modalCliente = document.getElementById("modal-cliente");

    if (modalCliente && modalCliente.style.display === "block") { cerrarModalCliente(); return; }
    if (loginMenu.classList.contains("open")) { loginMenu.classList.remove("open"); return; }
    if (logoutMenu.classList.contains("open")) { logoutMenu.classList.remove("open"); return; }

    goBack();
  }
});

/* ============================================================
   BOTÓN Y MENÚS FLOTANTES
============================================================ */
function toggleFloatingMenu() {
  const admin = isAdmin();
  const menuId = admin ? "logout-menu" : "login-menu";
  const otherId = admin ? "login-menu" : "logout-menu";

  document.getElementById(otherId).classList.remove("open");
  document.getElementById(menuId).classList.toggle("open");
}

/* ============================================================
   LOGIN
============================================================ */
document.getElementById("login-input").addEventListener("input", function () {
  let v = this.value.replace(/\D/g, "").slice(0, 6);
  this.value = v;
  document.getElementById("login-error").textContent = "";
  if (v.length === 6) verifyLogin(v);
});

async function verifyLogin(clave) {
  try {
    const doc = await db.collection("admin").doc("clave").get();
    const stored = doc.exists ? doc.data().clave : null;

    if (stored !== null && String(stored) === clave) {
      localStorage.setItem("admin", "true");
      document.getElementById("login-input").value = "";
      updateUIBasedOnRole();
      showToast("Sesión iniciada como administrador.", "success");
    } else {
      document.getElementById("login-error").textContent = "Clave incorrecta";
      document.getElementById("login-input").value = "";
    }
  } catch (e) {
    console.error(e);
    document.getElementById("login-error").textContent = "Error de conexión con la base de datos";
    document.getElementById("login-input").value = "";
  }
}

function logout() {
  localStorage.removeItem("admin");
  updateUIBasedOnRole();
  document.getElementById("logout-menu").classList.remove("open");
  showToast("Sesión cerrada.", "info");
}

/* ============================================================
   INPUTS DE NUT
============================================================ */
["nut-mod", "nut-eliminar", "nut-estado"].forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener("input", function () {
    this.value = this.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  });
});

/* ============================================================
   VERIFICAR NUT
============================================================ */
async function verificarNUT(origen) {
  let inputId;
  if (origen === "mod") inputId = "nut-mod";
  else if (origen === "eliminar") inputId = "nut-eliminar";
  else if (origen === "estado") inputId = "nut-estado";
  else return;

  const nut = document.getElementById(inputId).value.trim();
  if (!nut) { showToast("Por favor, introducí un NUT.", "warning"); return; }

  try {
    const doc = await db.collection("ticket").doc(nut).get();
    if (!doc.exists) { showToast("NUT no encontrado.", "error"); return; }

    if (origen === "estado") {
      window.location.href =
        "https://lodepedrosa.github.io/CronoRuta/Taller_de_Pedritoo/index.html?=" + encodeURIComponent(nut);
    } else if (origen === "mod") {
      await loadModPedido(nut, doc.data());
      switchTab("mod-pedido-pag");
      document.getElementById("nut-mod").value = "";
    } else if (origen === "eliminar") {
      if (confirm("¿Seguro que querés eliminar el pedido " + nut + "?")) {
        await db.collection("ticket").doc(nut).delete();
        showToast("Pedido " + nut + " eliminado correctamente.", "success");
        document.getElementById("nut-eliminar").value = "";
      }
    }
  } catch (e) {
    console.error(e);
    showToast("Error al verificar el NUT.", "error");
  }
}

/* ============================================================
   MODIFICACIONES (catálogo desde Firestore)
============================================================ */
let cachedModificaciones = null;
let ultimoErrorModificaciones = null;

async function cargarModificaciones(force = false) {
  if (cachedModificaciones && !force) return cachedModificaciones;

  ultimoErrorModificaciones = null;

  try {
    const snap = await db.collection("modificaciones").get();

    const lista = [];
    snap.forEach(doc => {
      const d = doc.data() || {};

      let nombre =
        d.nombre ?? d.Nombre ?? d.name ?? d.Name ??
        d.titulo ?? d.Titulo ?? d.title ?? d.Title ??
        d.descripcion ?? d.Descripcion ?? d.description ??
        doc.id;

      let precioRaw =
        d.precio ?? d.Precio ?? d.price ?? d.Price ??
        d.valor ?? d.Valor ?? d.costo ?? d.Costo ??
        0;

      let precio = 0;
      if (typeof precioRaw === "number") {
        precio = precioRaw;
      } else if (typeof precioRaw === "string") {
        const limpio = precioRaw.replace(/[^\d.,-]/g, "").replace(/\./g, "").replace(",", ".");
        const n = parseFloat(limpio);
        if (!isNaN(n)) precio = n;
      }
      if (isNaN(precio)) precio = 0;

      lista.push({
        id: doc.id,
        nombre: String(nombre || doc.id).trim(),
        precio: precio
      });
    });

    lista.sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }));

    cachedModificaciones = lista;

    console.log("✅ Modificaciones cargadas (" + lista.length + "):");
    lista.forEach(m => console.log("   - " + m.id + ": \"" + m.nombre + "\" → $" + m.precio));
  } catch (e) {
    ultimoErrorModificaciones = e;
    console.error("❌ Error cargando modificaciones:", e);
    cachedModificaciones = [];
    showToast(
      "No se pudieron cargar las modificaciones: " + (e.message || e.code || "error desconocido"),
      "error",
      8000
    );
  }
  return cachedModificaciones;
}

function invalidarCacheModificaciones() { cachedModificaciones = null; }

/* ============================================================
   FILAS DE MODIFICACIONES (NUEVA ESTRUCTURA)
   [checkbox] [select tipo] [descuento input] [precio final readonly] [×]
============================================================ */
async function addModificacionRow(containerId, value, precio, activa, descuento) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const row = document.createElement("div");
  row.className = "mod-row";

  // Checkbox
  const check = document.createElement("input");
  check.type = "checkbox";
  check.className = "mod-check";
  check.title = "Marcar modificación como activa (para el estado)";
  check.checked = !!activa;
  check.addEventListener("change", () => recalcularTodo(containerId));

  // Select tipo
  const select = document.createElement("select");
  select.className = "mod-select";

  // Precio original (oculto, guardado en data-attr)
  const precioOriginalInput = document.createElement("input");
  precioOriginalInput.type = "number";
  precioOriginalInput.className = "mod-precio-original";
  precioOriginalInput.readOnly = true;
  precioOriginalInput.style.display = "none";

  // Descuento input (editable)
  const descuentoInput = document.createElement("input");
  descuentoInput.type = "number";
  descuentoInput.className = "mod-descuento";
  descuentoInput.step = "0.01";
  descuentoInput.min = "0";
  descuentoInput.placeholder = "Descuento $0";
  descuentoInput.value = descuento != null ? descuento : 0;
  descuentoInput.title = "Descuento aplicado a esta modificación";
  descuentoInput.addEventListener("input", () => recalcularTodo(containerId));
  descuentoInput.addEventListener("change", () => {
    let v = Number(descuentoInput.value);
    if (isNaN(v) || v < 0) { descuentoInput.value = 0; }
    recalcularTodo(containerId);
  });

  // Precio final (readonly)
  const precioFinalInput = document.createElement("input");
  precioFinalInput.type = "number";
  precioFinalInput.className = "mod-precio-final";
  precioFinalInput.readOnly = true;
  precioFinalInput.placeholder = "Precio final";
  precioFinalInput.title = "Precio original - descuento";

  // Botón eliminar
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "×";
  btn.title = "Eliminar modificación";
  btn.onclick = () => { row.remove(); recalcularTodo(containerId); };

  select.addEventListener("change", () => {
    const opt = select.options[select.selectedIndex];
    const p = opt && opt.dataset.precio ? Number(opt.dataset.precio) : 0;
    precioOriginalInput.value = isNaN(p) ? "" : (opt && opt.value ? p : "");
    recalcularTodo(containerId);
  });

  row.appendChild(check);
  row.appendChild(select);
  row.appendChild(descuentoInput);
  row.appendChild(precioFinalInput);
  row.appendChild(precioOriginalInput);
  row.appendChild(btn);
  container.appendChild(row);

  // Llenar el select con el catálogo actual
  await llenarSelectModificaciones(select, value, precio, precioOriginalInput);

  // Sincronizar descuento inicial
  if (descuentoInput.value === "" || descuentoInput.value == null) {
    descuentoInput.value = 0;
  }

  recalcularTodo(containerId);
}

/* Llena un <select> de modificaciones con el catálogo actual y sincroniza el precio original. */
async function llenarSelectModificaciones(select, value, precio, precioOriginalInput) {
  const modificaciones = await cargarModificaciones();

  select.innerHTML = "";

  const emptyOpt = document.createElement("option");
  emptyOpt.value = "";
  emptyOpt.textContent = "-- Seleccionar modificación --";
  select.appendChild(emptyOpt);

  if (modificaciones.length === 0) {
    const optErr = document.createElement("option");
    optErr.value = "";
    optErr.textContent = "(No hay modificaciones en la base de datos)";
    optErr.disabled = true;
    select.appendChild(optErr);
  }

  modificaciones.forEach(m => {
    const opt = document.createElement("option");
    opt.value = m.nombre;
    opt.textContent = m.nombre + " ($" + m.precio + ")";
    opt.dataset.precio = m.precio;
    select.appendChild(opt);
  });

  if (value) {
    const exists = Array.from(select.options).some(o => o.value === value);
    if (!exists) {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = value + " (guardado)";
      opt.dataset.precio = precio || 0;
      select.appendChild(opt);
    }
    select.value = value;
  }

  // Sincronizar SIEMPRE el input de precio original con la opción seleccionada
  if (precioOriginalInput) {
    const optSel = select.options[select.selectedIndex];
    let p = 0;
    if (optSel && optSel.dataset.precio !== undefined && optSel.dataset.precio !== "") {
      p = Number(optSel.dataset.precio);
    } else if (precio != null && !isNaN(precio)) {
      p = Number(precio);
    }
    if (isNaN(p)) p = 0;
    precioOriginalInput.value = optSel && optSel.value ? p : "";
  }
}

/* Refresca los <option> y también el precio de cada fila ya renderizada. */
async function refrescarSelectsModificaciones() {
  const containers = ["np-modificaciones", "mp-modificaciones"];
  for (const cid of containers) {
    const container = document.getElementById(cid);
    if (!container) continue;
    const rows = container.querySelectorAll(".mod-row");
    for (const row of rows) {
      const select = row.querySelector(".mod-select");
      const precioOriginalInput = row.querySelector(".mod-precio-original");
      if (!select) continue;
      const valorActual = select.value;
      const precioActual = precioOriginalInput ? Number(precioOriginalInput.value) || 0 : 0;
      await llenarSelectModificaciones(select, valorActual, precioActual, precioOriginalInput);
    }
    recalcularTodo(cid);
  }
}

function recolectarModificaciones(containerId) {
  const rows = document.querySelectorAll("#" + containerId + " .mod-row");
  const mods = [];
  rows.forEach(row => {
    const check = row.querySelector(".mod-check");
    const select = row.querySelector(".mod-select");
    const precioOriginalInput = row.querySelector(".mod-precio-original");
    const descuentoInput = row.querySelector(".mod-descuento");
    if (!select) return;
    const nombre = select.value;
    if (!nombre) return;
    const precioOriginal = Number(precioOriginalInput?.value) || 0;
    const descuento = Number(descuentoInput?.value) || 0;
    const precioFinal = Math.max(0, precioOriginal - descuento);
    const activa = !!(check && check.checked);
    mods.push({
      nombre,
      precio: precioOriginal,
      descuento: descuento,
      precioFinal: precioFinal,
      activa
    });
  });
  return mods;
}

/* ============================================================
   FILAS DE NOTAS
============================================================ */
function addNotaRow(prefijo, value) {
  const container = document.getElementById(prefijo + "-notas-lista");
  if (!container) return;

  const row = document.createElement("div");
  row.className = "nota-row";

  const input = document.createElement("input");
  input.type = "text";
  input.className = "nota-input";
  input.placeholder = "Escribí una nota...";
  input.value = value || "";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "×";
  btn.title = "Eliminar nota";
  btn.onclick = () => row.remove();

  row.appendChild(input);
  row.appendChild(btn);
  container.appendChild(row);

  if (!value) setTimeout(() => input.focus(), 30);
}

function recolectarNotas(prefijo) {
  const rows = document.querySelectorAll("#" + prefijo + "-notas-lista .nota-row");
  const notas = [];
  rows.forEach(row => {
    const input = row.querySelector(".nota-input");
    if (input && input.value.trim()) notas.push(input.value.trim());
  });
  return notas;
}

function limpiarNotas(prefijo) {
  const container = document.getElementById(prefijo + "-notas-lista");
  if (container) container.innerHTML = "";
}

function cargarNotasEnLista(prefijo, notas) {
  limpiarNotas(prefijo);
  const arr = Array.isArray(notas) ? notas : [];
  if (arr.length === 0) {
    addNotaRow(prefijo);
  } else {
    arr.forEach(n => addNotaRow(prefijo, n));
  }
}

/* ============================================================
   RECALCULAR TODO (con nueva lógica de descuentos por mod)
============================================================ */
function recalcularTodo(containerId) {
  let prefijo = null;
  if (containerId === "np-modificaciones") prefijo = "np";
  else if (containerId === "mp-modificaciones") prefijo = "mp";
  if (!prefijo) return;

  const rows = document.querySelectorAll("#" + containerId + " .mod-row");
  let totalValidas = 0;
  let activas = 0;
  let sumaPrecioOriginal = 0;
  let sumaDescuentos = 0;
  let sumaPrecioFinal = 0;

  rows.forEach(row => {
    const select = row.querySelector(".mod-select");
    const check = row.querySelector(".mod-check");
    const precioOriginalInput = row.querySelector(".mod-precio-original");
    const descuentoInput = row.querySelector(".mod-descuento");
    const precioFinalInput = row.querySelector(".mod-precio-final");
    if (!select || !select.value) {
      if (precioFinalInput) precioFinalInput.value = "";
      return;
    }
    totalValidas++;
    const precioOriginal = Number(precioOriginalInput?.value) || 0;
    let descuento = Number(descuentoInput?.value) || 0;
    if (descuento < 0) descuento = 0;
    if (descuento > precioOriginal) descuento = precioOriginal;
    const precioFinal = Math.max(0, precioOriginal - descuento);

    if (precioFinalInput) precioFinalInput.value = precioFinal.toFixed(2);

    sumaPrecioOriginal += precioOriginal;
    sumaDescuentos += descuento;
    sumaPrecioFinal += precioFinal;

    if (check && check.checked) activas++;
  });

  let estado = "Solamente tomado";
  if (totalValidas > 0 && activas === totalValidas) estado = "Terminado";
  else if (activas > 0) estado = "En proceso";

  const estadoEl = document.getElementById(prefijo + "-estado");
  if (estadoEl) estadoEl.value = estado;

  const precioEl = document.getElementById(prefijo + "-precio");
  if (precioEl) precioEl.value = sumaPrecioOriginal.toFixed(2);

  // Descuento total = suma de descuentos de cada modificación (bloqueado)
  const descEl = document.getElementById(prefijo + "-descuento");
  if (descEl) descEl.value = sumaDescuentos.toFixed(2);

  const totalEl = document.getElementById(prefijo + "-precio-total");
  if (totalEl) totalEl.value = sumaPrecioFinal.toFixed(2);
}

/* ============================================================
   HELPER: SELECT
============================================================ */
function setSelectValue(selectId, value) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const val = value || "";
  const exists = Array.from(sel.options).some(o => o.value === val);
  if (!exists && val) {
    const opt = document.createElement("option");
    opt.value = val;
    opt.textContent = val;
    sel.appendChild(opt);
  }
  sel.value = val;
}

/* ============================================================
   HELPER: lectura retrocompatible cliente/teléfono o titular
============================================================ */
function getCliente(data) {
  if (data.cliente) return data.cliente;
  if (data.titular) {
    const t = String(data.titular).trim();
    if (/^[+\d\s\-()]+$/.test(t)) return "";
    return t;
  }
  return "";
}

function getTelefono(data) {
  if (data.telefono) return data.telefono;
  if (data.titular) {
    const t = String(data.titular).trim();
    if (/^[+\d\s\-()]+$/.test(t)) return t;
  }
  return "";
}

/* ============================================================
   COPIAR AL PORTAPAPELES
============================================================ */
async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { console.warn("Clipboard API falló, usando fallback:", e); }

  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-9999px";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch (e) {
    console.error("No se pudo copiar al portapapeles:", e);
    return false;
  }
}

/* ============================================================
   SISTEMA DE CLIENTES
============================================================ */
let cachedClientes = null;

async function cargarClientes(force = false) {
  if (cachedClientes && !force) return cachedClientes;
  const snap = await db.collection("clientes").orderBy("nombre").get();
  cachedClientes = [];
  snap.forEach(doc => cachedClientes.push({ id: doc.id, ...doc.data() }));
  return cachedClientes;
}

function invalidarCacheClientes() { cachedClientes = null; }

async function llenarSelectClientes(selectId, clienteIdSeleccionado) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  try {
    const clientes = await cargarClientes();
    sel.innerHTML = '<option value="">-- Seleccionar cliente --</option>';
    clientes.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.nombre + (c.telefono ? " — " + c.telefono : "");
      sel.appendChild(opt);
    });
    if (clienteIdSeleccionado) sel.value = clienteIdSeleccionado;
  } catch (e) {
    console.error("Error cargando clientes:", e);
    showToast("No se pudieron cargar los clientes: " + e.message, "error");
  }
}

/* --- Modal de crear cliente --- */
let contextoModalCliente = null;

function abrirModalCliente(contexto) {
  contextoModalCliente = contexto;
  document.getElementById("nc-nombre").value = "";
  document.getElementById("nc-telefono").value = "";
  document.getElementById("nc-error").textContent = "";
  document.getElementById("modal-cliente").style.display = "block";
  setTimeout(() => document.getElementById("nc-nombre").focus(), 50);
}

function cerrarModalCliente() {
  document.getElementById("modal-cliente").style.display = "none";
  contextoModalCliente = null;
}

async function guardarNuevoCliente() {
  const nombre = document.getElementById("nc-nombre").value.trim();
  const telefono = document.getElementById("nc-telefono").value.trim();
  const errEl = document.getElementById("nc-error");

  if (!nombre) { errEl.textContent = "El nombre es obligatorio."; return; }

  try {
    const ref = await db.collection("clientes").add({
      nombre, telefono, creadoEn: new Date().toISOString()
    });
    invalidarCacheClientes();

    const selectId = contextoModalCliente === "nuevo" ? "np-cliente-select" : "mp-cliente-select";
    await llenarSelectClientes(selectId, ref.id);

    showToast("Cliente '" + nombre + "' creado.", "success");
    cerrarModalCliente();
  } catch (e) {
    console.error(e);
    errEl.textContent = "Error al guardar el cliente: " + e.message;
  }
}

/* ============================================================
   NUEVO PEDIDO
============================================================ */
let reservedNUT = null;

async function generateUniqueNUT() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  for (let attempt = 0; attempt < 8; attempt++) {
    let nut = "";
    for (let i = 0; i < 6; i++) nut += chars[Math.floor(Math.random() * chars.length)];
    const doc = await db.collection("ticket").doc(nut).get();
    if (!doc.exists) return nut;
  }
  throw new Error("No se pudo generar un NUT único.");
}

async function prepararNuevoPedido() {
  const previewEl = document.getElementById("np-nut-preview");
  if (!previewEl) return;

  llenarSelectClientes("np-cliente-select");
  await cargarModificaciones();

  if (reservedNUT) { previewEl.textContent = reservedNUT; return; }

  previewEl.textContent = "Generando...";
  try {
    const nut = await generateUniqueNUT();
    await db.collection("ticket").doc(nut).set({
      NUT: nut, reservado: true, reservadoEn: new Date().toISOString()
    });
    reservedNUT = nut;
    previewEl.textContent = nut;
  } catch (e) {
    console.error(e);
    previewEl.textContent = "ERROR";
    showToast("No se pudo reservar un NUT: " + e.message, "error");
  }
}

async function saveNuevoPedido() {
  try {
    const clienteId = document.getElementById("np-cliente-select").value;
    if (!clienteId) { showToast("Seleccioná un cliente antes de guardar.", "warning"); return; }

    const clientes = await cargarClientes();
    const clienteObj = clientes.find(c => c.id === clienteId);
    if (!clienteObj) { showToast("El cliente seleccionado no existe.", "error"); return; }

    const nut = reservedNUT || await generateUniqueNUT();
    const mods = recolectarModificaciones("np-modificaciones");
    const notas = recolectarNotas("np");

    // Precio = suma de precios originales de todas las mods
    const precio = mods.reduce((s, m) => s + m.precio, 0);
    // Descuento total = suma de descuentos de todas las mods
    const descuento = mods.reduce((s, m) => s + m.descuento, 0);
    // Total = suma de precios finales
    const precioTotal = mods.reduce((s, m) => s + m.precioFinal, 0);

    const estado = document.getElementById("np-estado").value || "Solamente tomado";

    const data = {
      NUT: nut,
      clienteId,
      cliente: clienteObj.nombre,
      telefono: clienteObj.telefono || "",
      personal: "Pedritoo",
      modificaciones: mods,
      estado,
      precio,
      "descuento-total": descuento,
      "precio-total": precioTotal,
      "estado-pago": document.getElementById("np-estado-pago").value,
      mod: document.getElementById("np-mod").value,
      notas: notas,
      registro: new Date().toISOString(),
      imagenes: "",
      "imagenes-referencia": document.getElementById("np-imagenes-referencia").value,
      "imagenes-terminado": document.getElementById("np-imagenes-terminado").value
    };

    await db.collection("ticket").doc(nut).set(data);

    const mensaje =
      "Hola " + (clienteObj.nombre || "[cliente]") + ", tu pedido ha sido *cargado* en la *web de nuestro taller*, " +
      "si quieres *acceder* a ella para ver el *estado de tu pedido*, haz click en el siguiente *link*, " +
      "*_muchas gracias_*.\n\n" +
      "*Link:* https://lodepedrosa.github.io/CronoRuta/Taller_de_Pedritoo/?=" + nut + "\n\n" +
      "*_Atte. Pedritoo_*";

    const copiado = await copyToClipboard(mensaje);
    if (copiado) {
      showToast("Pedido creado correctamente.\nNUT: " + nut + "\n\n✅ Mensaje copiado al portapapeles.", "success");
    } else {
      console.log("=== MENSAJE PARA EL CLIENTE ===");
      console.log(mensaje);
      showToast("Pedido creado.\nNUT: " + nut + "\n\n⚠️ No se pudo copiar. Mensaje en consola (F12).", "warning");
    }

    reservedNUT = null;
    document.getElementById("np-modificaciones").innerHTML = "";
    limpiarNotas("np");
    addNotaRow("np");
    document.getElementById("np-mod").value = "";
    document.getElementById("np-estado-pago").value = "No pagado";
    document.getElementById("np-descuento").value = "";
    document.getElementById("np-precio").value = "";
    document.getElementById("np-precio-total").value = "";
    document.getElementById("np-imagenes-referencia").value = "";
    document.getElementById("np-imagenes-terminado").value = "";
    document.getElementById("np-cliente-select").value = "";
    document.getElementById("np-estado").value = "Solamente tomado";

    invalidarCacheClientes();
    prepararNuevoPedido();

  } catch (e) {
    console.error(e);
    showToast("Error al guardar el pedido: " + e.message, "error");
  }
}

/* ============================================================
   MODIFICAR PEDIDO
============================================================ */
async function loadModPedido(nut, data) {
  detenerAutoRefresh();

  document.getElementById("mp-nut").value = nut;
  document.getElementById("mp-personal").value = "Pedritoo";
  document.getElementById("mp-mod").value = data.mod || "";
  document.getElementById("mp-imagenes-referencia").value = data["imagenes-referencia"] || "";
  document.getElementById("mp-imagenes-terminado").value = data["imagenes-terminado"] || "";
  document.getElementById("mp-estado-pago").value = data["estado-pago"] || "";

  // Notas: array nuevo o string viejo
  let notasArr = [];
  if (Array.isArray(data.notas)) {
    notasArr = data.notas;
  } else if (typeof data.notas === "string" && data.notas.trim()) {
    notasArr = [data.notas.trim()];
  }
  cargarNotasEnLista("mp", notasArr);

  await llenarSelectClientes("mp-cliente-select", data.clienteId || "");
  await cargarModificaciones();

  const modContainer = document.getElementById("mp-modificaciones");
  modContainer.innerHTML = "";

  let modsGuardadas = Array.isArray(data.modificaciones) ? data.modificaciones : [];

  if (modsGuardadas.length === 0 && data["cosas-pedido"]) {
    const cosas = String(data["cosas-pedido"]).split("</>").map(s => s.trim()).filter(s => s);
    const completadas = Array.isArray(data["cosas-completadas"]) ? data["cosas-completadas"] : [];
    modsGuardadas = cosas.map((c, i) => ({
      nombre: c, precio: 0, activa: !!completadas[i]
    }));
  }

  if (modsGuardadas.length === 0) {
    modsGuardadas = [{ nombre: "", precio: 0, activa: false, descuento: 0 }];
  }

  for (const m of modsGuardadas) {
    await addModificacionRow(
      "mp-modificaciones",
      m.nombre || "",
      m.precio || 0,
      !!m.activa,
      m.descuento != null ? m.descuento : 0
    );
  }

  recalcularTodo("mp-modificaciones");
  iniciarAutoRefresh(nut);
}

async function updatePedido() {
  try {
    const nut = document.getElementById("mp-nut").value;
    if (!nut) { showToast("No hay ningún pedido cargado.", "warning"); return; }

    const clienteId = document.getElementById("mp-cliente-select").value;
    if (!clienteId) { showToast("Seleccioná un cliente.", "warning"); return; }

    const clientes = await cargarClientes();
    const clienteObj = clientes.find(c => c.id === clienteId);
    if (!clienteObj) { showToast("El cliente seleccionado no existe.", "error"); return; }

    const mods = recolectarModificaciones("mp-modificaciones");
    const notas = recolectarNotas("mp");

    const precio = mods.reduce((s, m) => s + m.precio, 0);
    const descuento = mods.reduce((s, m) => s + m.descuento, 0);
    const precioTotal = mods.reduce((s, m) => s + m.precioFinal, 0);

    const estado = document.getElementById("mp-estado").value || "Solamente tomado";

    await db.collection("ticket").doc(nut).update({
      clienteId,
      cliente: clienteObj.nombre,
      telefono: clienteObj.telefono || "",
      personal: "Pedritoo",
      modificaciones: mods,
      "cosas-pedido": firebase.firestore.FieldValue.delete(),
      "cosas-completadas": firebase.firestore.FieldValue.delete(),
      estado,
      precio,
      "descuento-total": descuento,
      "precio-total": precioTotal,
      "estado-pago": document.getElementById("mp-estado-pago").value,
      mod: document.getElementById("mp-mod").value,
      notas: notas,
      "imagenes-referencia": document.getElementById("mp-imagenes-referencia").value,
      "imagenes-terminado": document.getElementById("mp-imagenes-terminado").value
    });

    showToast("Pedido " + nut + " actualizado correctamente.", "success");

    detenerAutoRefresh();
    cachedTickets = null;

    navStack.length = 0;
    switchTab("inicio", { push: false, restoreScroll: false, force: true });
    window.scrollTo({ top: 0, behavior: "smooth" });

  } catch (e) {
    console.error(e);
    showToast("Error al actualizar el pedido: " + e.message, "error");
  }
}

/* ============================================================
   AUTO-REFRESH DEL PEDIDO ABIERTO (cada 15s)
============================================================ */
let autoRefreshInterval = null;
let autoRefreshNUT = null;

function iniciarAutoRefresh(nut) {
  detenerAutoRefresh();
  autoRefreshNUT = nut;
  autoRefreshInterval = setInterval(async () => {
    if (currentTab !== "mod-pedido-pag") return;
    const nutActual = document.getElementById("mp-nut").value;
    if (!nutActual || nutActual !== autoRefreshNUT) return;

    try {
      const doc = await db.collection("ticket").doc(nutActual).get();
      if (!doc.exists) return;
      const data = doc.data();

      const activeEl = document.activeElement;

      const notasRows = document.querySelectorAll("#mp-notas-lista .nota-row");
      let editingNota = false;
      notasRows.forEach(r => {
        const inp = r.querySelector(".nota-input");
        if (inp && inp === activeEl) editingNota = true;
      });
      if (!editingNota) {
        let notasArr = [];
        if (Array.isArray(data.notas)) notasArr = data.notas;
        else if (typeof data.notas === "string" && data.notas.trim()) notasArr = [data.notas.trim()];
        cargarNotasEnLista("mp", notasArr);
      }

      const modEl = document.getElementById("mp-mod");
      if (activeEl !== modEl) modEl.value = data.mod || "";
      document.getElementById("mp-imagenes-referencia").value = data["imagenes-referencia"] || "";
      document.getElementById("mp-imagenes-terminado").value = data["imagenes-terminado"] || "";
      document.getElementById("mp-estado-pago").value = data["estado-pago"] || "";
    } catch (e) {
      // silencioso
    }
  }, 15000);
}

function detenerAutoRefresh() {
  if (autoRefreshInterval) {
    clearInterval(autoRefreshInterval);
    autoRefreshInterval = null;
  }
  autoRefreshNUT = null;
}

/* ============================================================
   HELPERS DE FORMATO
============================================================ */
function formatMoney(val) {
  if (val === null || val === undefined || val === "") return "-";
  const n = parseFloat(val);
  if (isNaN(n)) return String(val);
  return n.toLocaleString("es-AR");
}

function formatDate(val) {
  if (!val) return "-";
  let d;
  try {
    if (typeof val === "object" && typeof val.toDate === "function") d = val.toDate();
    else d = new Date(val);
    if (isNaN(d.getTime())) return String(val);
  } catch (e) { return String(val); }
  const pad = n => String(n).padStart(2, "0");
  return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear()
    + " - " + pad(d.getHours()) + ":" + pad(d.getMinutes());
}

function escapeHtml(s) {
  if (s === null || s === undefined) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseImageUrls(raw, emptyHtml) {
  const urls = (raw || "").split(",").map(s => s.trim()).filter(s => s);
  const valid = urls.filter(u => /^https?:\/\//i.test(u));
  return valid.length
    ? valid.map(src => '<img class="imagen-pedido" src="' + escapeHtml(src) + '" alt="Imagen del pedido">').join("")
    : emptyHtml;
}

/* ============================================================
   FILTROS Y BUSCADOR
============================================================ */
let filtroActivo = null;
let cachedTickets = null;

async function cargarTickets(force = false) {
  if (cachedTickets && !force) return cachedTickets;
  const snapshot = await db.collection("ticket").get();
  const tickets = [];
  snapshot.forEach(doc => {
    const d = doc.data();
    d.__id = doc.id;
    if (d.reservado && !d.registro) return;
    tickets.push(d);
  });
  cachedTickets = tickets;
  return tickets;
}

async function aplicarFiltro(tipo) {
  filtroActivo = tipo;

  ["todos", "terminados", "sin-pagar", "sin-terminar"].forEach(t => {
    const b = document.getElementById("filtro-" + t);
    if (b) b.classList.toggle("activo", t === tipo);
  });

  const errorEl = document.getElementById("filtros-error");
  const resultadosEl = document.getElementById("filtros-resultados");
  errorEl.textContent = "";
  resultadosEl.innerHTML = '<div class="filtros-vacio">Cargando pedidos...</div>';

  try {
    const tickets = await cargarTickets();
    let filtrados = [], titulo = "";

    if (tipo === "todos") { titulo = "Todos los pedidos"; filtrados = tickets.slice(); }
    else if (tipo === "terminados") { titulo = "Pedidos Terminados"; filtrados = tickets.filter(t => t.estado === "Terminado"); }
    else if (tipo === "sin-pagar") { titulo = "Pedidos sin pagar"; filtrados = tickets.filter(t => t["estado-pago"] === "No pagado"); }
    else if (tipo === "sin-terminar") { titulo = "Pedidos sin terminar"; filtrados = tickets.filter(t => t.estado && t.estado !== "Terminado"); }

    filtrados.sort((a, b) => {
      const da = a.registro ? new Date(a.registro).getTime() : 0;
      const db_ = b.registro ? new Date(b.registro).getTime() : 0;
      return db_ - da;
    });

    renderListadoTickets(filtrados, titulo);
  } catch (e) {
    console.error(e);
    errorEl.textContent = "Error al cargar los pedidos: " + e.message;
    resultadosEl.innerHTML = "";
  }
}

function renderListadoTickets(filtrados, titulo) {
  const resultadosEl = document.getElementById("filtros-resultados");
  if (filtrados.length === 0) {
    resultadosEl.innerHTML = '<div class="filtros-vacio">No se encontraron ' + escapeHtml(titulo.toLowerCase()) + '.</div>';
    return;
  }
  let html = '<p class="filtros-count">' + escapeHtml(titulo) + ' (' + filtrados.length + ')</p>';

  filtrados.forEach(t => {
    const estado = t.estado || "-";
    const estadoPago = t["estado-pago"] || "-";
    let estadoBadgeClass = "sin-terminar";
    if (estado === "Terminado") estadoBadgeClass = "terminado";
    else if (estado === "En proceso") estadoBadgeClass = "en-proceso";
    let pagoBadgeClass = estadoPago === "Pagado" ? "pagado" : "no-pagado";
    const cliente = getCliente(t) || "-";
    const telefono = getTelefono(t) || "-";

    html +=
      '<div class="ticket-card" onclick="abrirTicketDesdeFiltro(\'' + encodeURIComponent(t.__id) + '\')">' +
        '<h4>' +
          '<span class="nut">' + escapeHtml(t.NUT || t.__id) + '</span>' +
          '<span class="estado-badge ' + estadoBadgeClass + '">' + escapeHtml(estado) + '</span>' +
        '</h4>' +
        '<p><strong>Cliente:</strong> ' + escapeHtml(cliente) + '</p>' +
        '<p><strong>Teléfono:</strong> ' + escapeHtml(telefono) + '</p>' +
        '<p><strong>Modelo:</strong> ' + escapeHtml(t.mod || "-") + '</p>' +
        '<p><strong>Personal:</strong> ' + escapeHtml(t.personal || "-") + '</p>' +
        '<p><strong>Registro:</strong> ' + formatDate(t.registro) + '</p>' +
        '<p><strong>Total:</strong> $' + formatMoney(t["precio-total"]) +
          ' &nbsp;·&nbsp; <strong>Pago:</strong> ' +
          '<span class="estado-badge ' + pagoBadgeClass + '">' + escapeHtml(estadoPago) + '</span>' +
        '</p>' +
      '</div>';
  });
  resultadosEl.innerHTML = html;
}

async function ejecutarBusqueda() {
  const errorEl = document.getElementById("filtros-error");
  const resultadosEl = document.getElementById("filtros-resultados");
  errorEl.textContent = "";

  const termino = document.getElementById("buscador-input").value.trim().toLowerCase();
  const tipo = document.getElementById("buscador-tipo").value;
  if (!termino) { errorEl.textContent = "Escribí algo para buscar."; return; }

  ["todos", "terminados", "sin-pagar", "sin-terminar"].forEach(t => {
    const b = document.getElementById("filtro-" + t);
    if (b) b.classList.remove("activo");
  });
  filtroActivo = "busqueda";
  resultadosEl.innerHTML = '<div class="filtros-vacio">Buscando...</div>';

  try {
    const tickets = await cargarTickets();
    const filtrados = tickets.filter(t => {
      let campo = "";
      if (tipo === "telefono") campo = getTelefono(t);
      else if (tipo === "cliente") campo = getCliente(t);
      else if (tipo === "mod") campo = t.mod || "";
      return String(campo).toLowerCase().includes(termino);
    });
    filtrados.sort((a, b) => {
      const da = a.registro ? new Date(a.registro).getTime() : 0;
      const db_ = b.registro ? new Date(b.registro).getTime() : 0;
      return db_ - da;
    });
    const tipoLabel = tipo === "telefono" ? "Número de Teléfono"
      : tipo === "cliente" ? "Nombre de la persona" : "Modelo";
    renderListadoTickets(filtrados, 'Resultados para "' + termino + '" en ' + tipoLabel);
  } catch (e) {
    console.error(e);
    errorEl.textContent = "Error al buscar: " + e.message;
    resultadosEl.innerHTML = "";
  }
}

function limpiarBusqueda() {
  document.getElementById("buscador-input").value = "";
  document.getElementById("buscador-tipo").value = "telefono";
  document.getElementById("filtros-error").textContent = "";
  document.getElementById("filtros-resultados").innerHTML = "";
  filtroActivo = null;
  ["todos", "terminados", "sin-pagar", "sin-terminar"].forEach(t => {
    const b = document.getElementById("filtro-" + t);
    if (b) b.classList.remove("activo");
  });
}

async function abrirTicketDesdeFiltro(nutEncoded) {
  const nut = decodeURIComponent(nutEncoded);
  if (isAdmin()) {
    try {
      const doc = await db.collection("ticket").doc(nut).get();
      if (!doc.exists) { showToast("NUT no encontrado.", "error"); return; }
      await loadModPedido(nut, doc.data());
      switchTab("mod-pedido-pag");
      showToast("Pedido " + nut + " cargado para editar.", "info");
    } catch (e) {
      console.error(e);
      showToast("Error al abrir el pedido: " + e.message, "error");
    }
  } else {
    await loadPedidoTab(nut);
  }
}

/* ============================================================
   LISTADO / PERFIL DE CLIENTES
============================================================ */
async function listarTodosClientes() {
  document.getElementById("clientes-error").textContent = "";
  document.getElementById("clientes-resultados").innerHTML = '<div class="filtros-vacio">Cargando...</div>';
  try {
    const clientes = await cargarClientes(true);
    renderListadoClientes(clientes, "Todos los clientes");
  } catch (e) {
    console.error(e);
    document.getElementById("clientes-error").textContent = "Error: " + e.message;
    document.getElementById("clientes-resultados").innerHTML = "";
  }
}

async function buscarClientes() {
  const term = document.getElementById("buscador-cliente-input").value.trim().toLowerCase();
  document.getElementById("clientes-error").textContent = "";
  if (!term) { document.getElementById("clientes-error").textContent = "Escribí un nombre para buscar."; return; }
  document.getElementById("clientes-resultados").innerHTML = '<div class="filtros-vacio">Buscando...</div>';
  try {
    const clientes = await cargarClientes(true);
    const filtrados = clientes.filter(c => (c.nombre || "").toLowerCase().includes(term));
    renderListadoClientes(filtrados, 'Resultados para "' + term + '"');
  } catch (e) {
    console.error(e);
    document.getElementById("clientes-error").textContent = "Error: " + e.message;
    document.getElementById("clientes-resultados").innerHTML = "";
  }
}

function renderListadoClientes(clientes, titulo) {
  const el = document.getElementById("clientes-resultados");
  if (clientes.length === 0) {
    el.innerHTML = '<div class="filtros-vacio">No se encontraron clientes.</div>';
    return;
  }
  let html = '<p class="filtros-count">' + escapeHtml(titulo) + ' (' + clientes.length + ')</p>';
  clientes.forEach(c => {
    html +=
      '<div class="ticket-card" onclick="abrirPerfilCliente(\'' + encodeURIComponent(c.id) + '\')">' +
        '<h4><span>' + escapeHtml(c.nombre || "-") + '</span></h4>' +
        '<p><strong>Teléfono:</strong> ' + escapeHtml(c.telefono || "-") + '</p>' +
        '<p><strong>Cliente desde:</strong> ' + formatDate(c.creadoEn) + '</p>' +
      '</div>';
  });
  el.innerHTML = html;
}

async function abrirPerfilCliente(idEncoded) {
  const id = decodeURIComponent(idEncoded);
  try {
    const doc = await db.collection("clientes").doc(id).get();
    if (!doc.exists) { showToast("Cliente no encontrado.", "error"); return; }
    const cliente = { id: doc.id, ...doc.data() };

    const snap = await db.collection("ticket").where("clienteId", "==", id).get();
    const tickets = [];
    snap.forEach(t => {
      const d = t.data();
      d.__id = t.id;
      if (d.reservado && !d.registro) return;
      tickets.push(d);
    });
    tickets.sort((a, b) => new Date(b.registro || 0) - new Date(a.registro || 0));

    let pedidosHtml = "";
    if (tickets.length === 0) {
      pedidosHtml = '<div class="filtros-vacio">Este cliente todavía no tiene pedidos.</div>';
    } else {
      tickets.forEach(t => {
        const estado = t.estado || "-";
        let badgeClass = "sin-terminar";
        if (estado === "Terminado") badgeClass = "terminado";
        else if (estado === "En proceso") badgeClass = "en-proceso";

        pedidosHtml +=
          '<div class="ticket-card" onclick="abrirTicketDesdeFiltro(\'' + encodeURIComponent(t.__id) + '\')">' +
            '<h4>' +
              '<span class="nut">' + escapeHtml(t.NUT || t.__id) + '</span>' +
              '<span class="estado-badge ' + badgeClass + '">' + escapeHtml(estado) + '</span>' +
            '</h4>' +
            '<p><strong>Modelo:</strong> ' + escapeHtml(t.mod || "-") + '</p>' +
            '<p><strong>Registro:</strong> ' + formatDate(t.registro) + '</p>' +
            '<p><strong>Total:</strong> $' + formatMoney(t["precio-total"]) + '</p>' +
          '</div>';
      });
    }

    document.getElementById("cliente-content").innerHTML =
      '<h2>Perfil de ' + escapeHtml(cliente.nombre || "-") + '</h2>' +
      '<div class="recuadro">' +
        '<strong>Nombre:</strong>' +
        '<div class="readonly-field">' + escapeHtml(cliente.nombre || "-") + '</div>' +
        '<hr class="mini">' +
        '<strong>Teléfono:</strong>' +
        '<div class="readonly-field">' + escapeHtml(cliente.telefono || "-") + '</div>' +
        '<hr class="mini">' +
        '<strong>Cliente desde:</strong>' +
        '<div class="readonly-field">' + formatDate(cliente.creadoEn) + '</div>' +
      '</div>' +
      '<h2>Pedidos realizados (' + tickets.length + ')</h2>' +
      '<div>' + pedidosHtml + '</div>';

    switchTab("cliente-pag");
  } catch (e) {
    console.error(e);
    showToast("Error al cargar el perfil: " + e.message, "error");
  }
}

/* ============================================================
   VISTA PÚBLICA DEL PEDIDO
============================================================ */
async function loadPedidoTab(nut) {
  try {
    const doc = await db.collection("ticket").doc(nut).get();
    if (!doc.exists) {
      document.getElementById("pedido-content").innerHTML =
        '<h2>Tu Pedido</h2>' +
        '<div class="recuadro"><h3>Ticket no encontrado</h3>' +
        '<p>El NUT <strong>' + escapeHtml(nut) + '</strong> no existe en nuestra base de datos.</p></div>';
    } else {
      renderPedido(doc.data());
    }
    switchTab("pedido");
  } catch (e) {
    console.error(e);
    document.getElementById("pedido-content").innerHTML =
      '<h2>Tu Pedido</h2><div class="recuadro"><p>Error al cargar el ticket.</p></div>';
  }
}

function renderPedido(data) {
  const estado = data.estado || "";
  let estadoColor = "inherit";
  if (estado === "Terminado") estadoColor = "green";
  else if (estado === "En proceso") estadoColor = "orange";
  else if (estado === "Solamente tomado") estadoColor = "red";

  const estadoPago = data["estado-pago"] || "";
  let estadoPagoColor = "inherit";
  if (estadoPago === "Pagado") estadoPagoColor = "green";
  else if (estadoPago === "No pagado") estadoPagoColor = "red";

  let mods = Array.isArray(data.modificaciones) ? data.modificaciones : [];

  if (mods.length === 0 && data["cosas-pedido"]) {
    const cosas = String(data["cosas-pedido"]).split("</>").map(s => s.trim()).filter(s => s);
    const completadas = Array.isArray(data["cosas-completadas"]) ? data["cosas-completadas"] : [];
    mods = cosas.map((c, i) => ({ nombre: c, precio: 0, activa: !!completadas[i] }));
  }

  const modsHtml = mods.length
    ? mods.map(m => {
        const marca = m.activa ? "✅ " : "☐ ";
        let extra = "";
        if (m.precio) extra += " — $" + formatMoney(m.precio);
        if (m.descuento) extra += " (desc. $" + formatMoney(m.descuento) + ")";
        if (m.precioFinal != null && m.precioFinal !== m.precio) {
          extra += " → $" + formatMoney(m.precioFinal);
        }
        return "<li>" + marca + escapeHtml(m.nombre) + extra + "</li>";
      }).join("")
    : "<li>-</li>";

  let notasArr = [];
  if (Array.isArray(data.notas)) notasArr = data.notas;
  else if (typeof data.notas === "string" && data.notas.trim()) notasArr = [data.notas.trim()];
  const notasHtml = notasArr.length
    ? notasArr.map(n => "<li>" + escapeHtml(n) + "</li>").join("")
    : "<li>-</li>";

  const imagenesHtml = parseImageUrls(data.imagenes, '<strong style="color: red;">No se han adjuntado imágenes...</strong>');
  const imagenesRefHtml = parseImageUrls(data["imagenes-referencia"], '<strong style="color: red;">No se han adjuntado imágenes de referencia...</strong>');
  const imagenesTermHtml = parseImageUrls(data["imagenes-terminado"], '<em style="color: #888;">Aún no se han adjuntado fotos del pedido terminado.</em>');

  const cliente = getCliente(data);
  const telefono = getTelefono(data);

  document.getElementById("pedido-content").innerHTML =
    '<h2>Tu Pedido</h2>' +
    '<div class="recuadro">' +
      '<strong>Cliente:</strong><div class="readonly-field">' + escapeHtml(cliente || "-") + '</div><hr class="mini">' +
      '<strong>Número de Teléfono:</strong><div class="readonly-field">' + escapeHtml(telefono || "-") + '</div><hr class="mini">' +
      '<strong>Personal que está atendiendo tu pedido:</strong><div class="readonly-field">' + escapeHtml(data.personal || "-") + '</div><hr class="mini">' +
      '<strong>Modificaciones del pedido:</strong><div class="readonly-field readonly-field-block"><ul class="lista-detalles">' + modsHtml + '</ul></div><hr class="mini">' +
      '<strong>Estado del pedido:</strong><div class="readonly-field" style="color:' + estadoColor + ';font-weight:700;">' + escapeHtml(estado || "-") + '</div><hr class="mini">' +
      '<strong>Fecha y Hora cuando se registró el pedido:</strong><div class="readonly-field">' + formatDate(data.registro) + '</div><hr class="mini">' +
      '<strong>Precio del Pedido:</strong><div class="readonly-field">$' + formatMoney(data.precio) + '</div><hr class="mini">' +
      '<strong>Descuentos aplicados en total:</strong><div class="readonly-field">' + escapeHtml(String(data["descuento-total"] != null ? data["descuento-total"] : "-")) + '</div><hr class="mini">' +
      '<strong>Total a pagar:</strong><div class="readonly-field">$' + formatMoney(data["precio-total"]) + '</div><hr class="mini">' +
      '<strong>Estado del pago:</strong><div class="readonly-field" style="color:' + estadoPagoColor + ';font-weight:700;">' + escapeHtml(estadoPago || "-") + '</div><hr class="mini">' +
      '<strong>NUT del Pedido:</strong><div class="readonly-field">' + escapeHtml(data.NUT || "-") + '</div><hr class="mini">' +
      '<strong>Modelo del Pedido:</strong><div class="readonly-field">' + escapeHtml(data.mod || "-") + '</div><hr class="mini">' +
      '<strong>Notas extras:</strong><div class="readonly-field readonly-field-block"><ul class="lista-detalles">' + notasHtml + '</ul></div><hr class="mini">' +
      '<strong>Imágenes de cómo quedó el pedido:</strong><div class="readonly-field readonly-field-block">' + imagenesHtml + '</div><hr class="mini">' +
      '<strong>Fotos de referencia:</strong><div class="readonly-field readonly-field-block">' + imagenesRefHtml + '</div><hr class="mini">' +
      '<strong>Fotos del pedido terminado:</strong><div class="readonly-field readonly-field-block">' + imagenesTermHtml + '</div>' +
    '</div>';
}

/* ============================================================
   ESTADÍSTICAS
============================================================ */
let estadisticasMesActual = null; // { year, month }

function abrirEstadisticas() {
  const now = new Date();
  estadisticasMesActual = { year: now.getFullYear(), month: now.getMonth() };
  switchTab("estadisticas");
  cargarEstadisticas();
}

function mesAnterior() {
  if (!estadisticasMesActual) return;
  let { year, month } = estadisticasMesActual;
  month--;
  if (month < 0) { month = 11; year--; }
  estadisticasMesActual = { year, month };
  cargarEstadisticas();
}

function mesSiguiente() {
  if (!estadisticasMesActual) return;
  let { year, month } = estadisticasMesActual;
  month++;
  if (month > 11) { month = 0; year++; }
  estadisticasMesActual = { year, month };
  cargarEstadisticas();
}

const MESES_NOMBRES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

async function cargarEstadisticas() {
  const labelEl = document.getElementById("estadisticas-mes-label");
  const pedidosMesEl = document.getElementById("estadisticas-pedidos-mes");
  const dineroEl = document.getElementById("estadisticas-dinero");
  const modsEl = document.getElementById("estadisticas-modificaciones");

  if (!estadisticasMesActual) {
    const now = new Date();
    estadisticasMesActual = { year: now.getFullYear(), month: now.getMonth() };
  }

  const { year, month } = estadisticasMesActual;
  if (labelEl) labelEl.textContent = MESES_NOMBRES[month] + " " + year;

  pedidosMesEl.innerHTML = '<div class="filtros-vacio">Cargando...</div>';
  dineroEl.innerHTML = '<div class="filtros-vacio">Cargando...</div>';
  modsEl.innerHTML = '<div class="filtros-vacio">Cargando...</div>';

  try {
    const tickets = await cargarTickets(true);

    /* ---------- 1. Pedidos por mes (del mes seleccionado) ---------- */
    const pedidosDelMes = tickets.filter(t => {
      if (!t.registro) return false;
      const d = new Date(t.registro);
      return d.getFullYear() === year && d.getMonth() === month;
    });

    // Agrupar por día del mes
    const diasEnMes = new Date(year, month + 1, 0).getDate();
    const porDia = new Array(diasEnMes).fill(0);
    pedidosDelMes.forEach(t => {
      const d = new Date(t.registro);
      const dia = d.getDate();
      if (dia >= 1 && dia <= diasEnMes) porDia[dia - 1]++;
    });

    renderGraficoPedidosMes(porDia, diasEnMes, pedidosDelMes.length);

    /* ---------- 2. Dinero ganado (total y por mes) ---------- */
    let totalDinero = 0;
    let dineroMes = 0;
    pedidosDelMes.forEach(t => {
      const v = Number(t["precio-total"]) || 0;
      totalDinero += v;
      dineroMes += v;
    });
    // totalDinero de todos los pedidos
    let totalGlobal = 0;
    tickets.forEach(t => { totalGlobal += Number(t["precio-total"]) || 0; });

    renderDineroEstadisticas(dineroMes, totalGlobal, pedidosDelMes.length);

    /* ---------- 3. Modificaciones más realizadas ---------- */
    const conteoMods = {};
    tickets.forEach(t => {
      const mods = Array.isArray(t.modificaciones) ? t.modificaciones : [];
      mods.forEach(m => {
        if (!m.nombre) return;
        conteoMods[m.nombre] = (conteoMods[m.nombre] || 0) + 1;
      });
    });
    const modsOrdenadas = Object.entries(conteoMods)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15);

    renderModificacionesEstadisticas(modsOrdenadas);

  } catch (e) {
    console.error(e);
    pedidosMesEl.innerHTML = '<div class="filtros-vacio">Error: ' + escapeHtml(e.message) + '</div>';
    dineroEl.innerHTML = '<div class="filtros-vacio">Error: ' + escapeHtml(e.message) + '</div>';
    modsEl.innerHTML = '<div class="filtros-vacio">Error: ' + escapeHtml(e.message) + '</div>';
  }
}

function renderGraficoPedidosMes(porDia, diasEnMes, totalMes) {
  const el = document.getElementById("estadisticas-pedidos-mes");
  const max = Math.max(1, ...porDia);

  let html = '<div class="stat-resumen">Total de pedidos en el mes: <strong>' + totalMes + '</strong></div>';
  html += '<div class="grafico-barras">';
  for (let i = 0; i < diasEnMes; i++) {
    const valor = porDia[i];
    const altura = Math.round((valor / max) * 140);
    html +=
      '<div class="grafico-barra-col" title="Día ' + (i + 1) + ': ' + valor + ' pedidos">' +
        '<div class="grafico-barra-valor">' + (valor > 0 ? valor : "") + '</div>' +
        '<div class="grafico-barra" style="height:' + altura + 'px;"></div>' +
        '<div class="grafico-barra-dia">' + (i + 1) + '</div>' +
      '</div>';
  }
  html += '</div>';
  el.innerHTML = html;
}

function renderDineroEstadisticas(dineroMes, totalGlobal, pedidosMes) {
  const el = document.getElementById("estadisticas-dinero");
  let html = '<div class="stat-resumen">';
  html += '<p><strong>Ganancia del mes seleccionado:</strong> $' + formatMoney(dineroMes) + '</p>';
  html += '<p><strong>Pedidos en el mes:</strong> ' + pedidosMes + '</p>';
  html += '<p><strong>Ganancia total histórica:</strong> $' + formatMoney(totalGlobal) + '</p>';
  html += '</div>';
  el.innerHTML = html;
}

function renderModificacionesEstadisticas(modsOrdenadas) {
  const el = document.getElementById("estadisticas-modificaciones");
  if (modsOrdenadas.length === 0) {
    el.innerHTML = '<div class="filtros-vacio">Todavía no hay modificaciones registradas.</div>';
    return;
  }
  const max = modsOrdenadas[0][1];
  let html = '<div class="grafico-barras-horiz">';
  modsOrdenadas.forEach(([nombre, count]) => {
    const porcentaje = Math.round((count / max) * 100);
    html +=
      '<div class="grafico-barra-horiz-row">' +
        '<div class="grafico-barra-horiz-label">' + escapeHtml(nombre) + '</div>' +
        '<div class="grafico-barra-horiz-track">' +
          '<div class="grafico-barra-horiz-fill" style="width:' + porcentaje + '%"></div>' +
        '</div>' +
        '<div class="grafico-barra-horiz-value">' + count + '</div>' +
      '</div>';
  });
  html += '</div>';
  el.innerHTML = html;
}

/* ============================================================
   BIENVENIDA ANIMADA
============================================================ */
function showWelcome() {
  const overlay = document.getElementById("welcome-overlay");
  const textEl = document.getElementById("welcome-text");
  const text = "Bienvenido a la web del Taller de Pedritoo";

  textEl.innerHTML = "";
  let charIndex = 0;

  text.split(" ").forEach((word, wordIdx, arr) => {
    const wordSpan = document.createElement("span");
    wordSpan.className = "welcome-word";
    word.split("").forEach(ch => {
      const chSpan = document.createElement("span");
      chSpan.className = "welcome-char";
      chSpan.textContent = ch;
      chSpan.style.animationDelay = (charIndex * 0.03) + "s";
      charIndex++;
      wordSpan.appendChild(chSpan);
    });
    textEl.appendChild(wordSpan);
    if (wordIdx < arr.length - 1) {
      textEl.appendChild(document.createTextNode(" "));
      charIndex++;
    }
  });

  const totalDelay = (charIndex * 30) + 550 + 1800;
  setTimeout(() => dismissWelcome(), totalDelay);
}

function dismissWelcome() {
  const overlay = document.getElementById("welcome-overlay");
  if (!overlay || overlay.classList.contains("fade-out")) return;
  overlay.classList.add("fade-out");
  setTimeout(() => { overlay.style.display = "none"; }, 900);
}

/* ============================================================
   SISTEMA DE COMANDOS (F9)
============================================================ */
const COMMANDS = [
  {
    name: "/refreshDataBase",
    description: "Vuelve a solicitar los datos de la base de datos para tener la última versión de todo.",
    args: [],
    execute: async () => {
      invalidarCacheClientes();
      invalidarCacheModificaciones();
      cachedTickets = null;
      await cargarModificaciones(true);
      await cargarClientes(true);
      await cargarTickets(true);
      await refrescarSelectsModificaciones();
      showToast("Base de datos actualizada desde Firestore.", "success");
    }
  },
  {
    name: "/delate",
    description: "Elimina el pedido con el NUT introducido.",
    args: [{ name: "NUT", placeholder: "Ej: ABC123" }],
    execute: async (args) => {
      const nut = (args[0] || "").trim().toUpperCase();
      if (!nut) { showToast("Falta el NUT.", "warning"); return; }
      const doc = await db.collection("ticket").doc(nut).get();
      if (!doc.exists) { showToast("NUT " + nut + " no encontrado.", "error"); return; }
      if (!confirm("¿Eliminar el pedido " + nut + "?")) return;
      await db.collection("ticket").doc(nut).delete();
      cachedTickets = null;
      showToast("Pedido " + nut + " eliminado.", "success");
    }
  },
  {
    name: "/goto",
    description: "Lleva al usuario a la pestaña indicada.",
    args: [{ name: "pestaña", placeholder: "inicio, filtros-pag, clientes-pag, nuevo-pedido-pag..." }],
    execute: async (args) => {
      const tab = (args[0] || "").trim();
      if (!tab) { showToast("Falta el nombre de la pestaña.", "warning"); return; }
      const el = document.getElementById(tab);
      if (!el || !el.classList.contains("tab-section")) {
        showToast("Pestaña '" + tab + "' no encontrada.", "error");
        return;
      }
      switchTab(tab);
      showToast("Navegando a " + tab, "info");
    }
  },
  {
    name: "/admin",
    description: "Activa o desactiva el modo admin (on/off).",
    args: [{ name: "on/off", placeholder: "on u off" }],
    execute: async (args) => {
      const v = (args[0] || "").trim().toLowerCase();
      if (v === "on") {
        localStorage.setItem("admin", "true");
        updateUIBasedOnRole();
        showToast("Modo admin activado.", "success");
      } else if (v === "off") {
        localStorage.removeItem("admin");
        updateUIBasedOnRole();
        window.__commandMenuForceOpen = true;
        showToast("Modo admin desactivado. El menú de comandos sigue disponible hasta recargar.", "info");
      } else {
        showToast("Usá /admin on o /admin off.", "warning");
      }
    }
  },
  {
    name: "/pedido",
    description: "Lleva al usuario a la pestaña del pedido con el NUT introducido.",
    args: [{ name: "NUT", placeholder: "Ej: ABC123" }],
    execute: async (args) => {
      const nut = (args[0] || "").trim().toUpperCase();
      if (!nut) { showToast("Falta el NUT.", "warning"); return; }
      await loadPedidoTab(nut);
    }
  },
  {
    name: "/uploadDataBase",
    description: "Actualiza todos los datos nuevos a la Base de Datos.",
    args: [],
    execute: async () => {
      invalidarCacheClientes();
      invalidarCacheModificaciones();
      cachedTickets = null;
      await refrescarSelectsModificaciones();
      showToast("Caché limpiado. Los próximos accesos leerán datos frescos de Firestore.", "success");
    }
  }
];

let commandSelectedIndex = -1;
let commandFiltered = [];

function toggleCommandMenu() {
  const overlay = document.getElementById("command-overlay");
  if (!overlay) return;
  if (overlay.classList.contains("open")) {
    closeCommandMenu();
  } else {
    openCommandMenu();
  }
}

function openCommandMenu() {
  const overlay = document.getElementById("command-overlay");
  const input = document.getElementById("command-input");
  if (!overlay || !input) return;

  overlay.classList.add("open");
  input.value = "";
  commandSelectedIndex = -1;
  renderCommandSuggestions("");
  setTimeout(() => input.focus(), 60);
}

function closeCommandMenu() {
  const overlay = document.getElementById("command-overlay");
  if (!overlay) return;
  overlay.classList.remove("open");
}

function renderCommandSuggestions(query) {
  const container = document.getElementById("command-suggestions");
  if (!container) return;

  const q = (query || "").trim().toLowerCase();

  commandFiltered = COMMANDS.filter(cmd => {
    if (!q) return true;
    if (cmd.name.toLowerCase().startsWith(q)) return true;
    if (cmd.name.toLowerCase() + " " === q || (cmd.name.toLowerCase() + " ").startsWith(q)) return true;
    return false;
  });

  if (q.includes(" ")) {
    const firstWord = q.split(/\s+/)[0];
    commandFiltered = COMMANDS.filter(cmd => cmd.name.toLowerCase() === firstWord);
  }

  if (commandFiltered.length === 0) {
    container.innerHTML = '<div class="command-empty">No hay comandos que coincidan.</div>';
    commandSelectedIndex = -1;
    return;
  }

  if (commandSelectedIndex >= commandFiltered.length) commandSelectedIndex = -1;

  let html = "";
  commandFiltered.forEach((cmd, i) => {
    const argsStr = cmd.args.map(a => "[" + a.name + "]").join(" ");
    const display = cmd.name + (argsStr ? " " + argsStr : "");
    const sel = i === commandSelectedIndex ? " selected" : "";
    html +=
      '<div class="command-suggestion' + sel + '" data-index="' + i + '" onclick="selectCommandByIndex(' + i + ')">' +
        '<div class="cmd-name">' + escapeHtml(display) + '</div>' +
        '<div class="cmd-desc">' + escapeHtml(cmd.description) + '</div>' +
        (cmd.args.length
          ? '<div class="cmd-params">Sujetos requeridos: ' + cmd.args.map(a => "[" + a.name + "]").join(" ") + '</div>'
          : '') +
      '</div>';
  });
  container.innerHTML = html;

  const selEl = container.querySelector(".command-suggestion.selected");
  if (selEl) selEl.scrollIntoView({ block: "nearest" });
}

function selectCommandByIndex(i) {
  const cmd = commandFiltered[i];
  if (!cmd) return;
  const input = document.getElementById("command-input");
  if (!input) return;

  if (cmd.args.length > 0) {
    input.value = cmd.name + " ";
  } else {
    input.value = cmd.name;
  }
  commandSelectedIndex = i;
  renderCommandSuggestions(input.value);
  input.focus();
  const v = input.value;
  input.setSelectionRange(v.length, v.length);
}

function updateCommandSelection(dir) {
  if (commandFiltered.length === 0) return;
  if (commandSelectedIndex === -1) {
    commandSelectedIndex = dir > 0 ? 0 : commandFiltered.length - 1;
  } else {
    commandSelectedIndex = (commandSelectedIndex + dir + commandFiltered.length) % commandFiltered.length;
  }
  renderCommandSuggestions(document.getElementById("command-input").value);
}

/* Animación de carga al ejecutar un comando */
function mostrarCargaComando(texto) {
  const el = document.getElementById("command-loading");
  const txt = document.getElementById("command-loading-text");
  if (txt) txt.textContent = texto || "Ejecutando comando...";
  if (el) el.classList.add("open");
}

function ocultarCargaComando() {
  const el = document.getElementById("command-loading");
  if (el) el.classList.remove("open");
}

async function executeCommand(raw) {
  const input = (raw || "").trim();
  if (!input) return;

  const parts = input.split(/\s+/);
  const cmdName = parts[0].toLowerCase();
  const args = parts.slice(1);

  const cmd = COMMANDS.find(c => c.name.toLowerCase() === cmdName);
  if (!cmd) {
    showToast("Comando no reconocido: " + parts[0], "error");
    return;
  }

  if (args.length < cmd.args.length) {
    const faltan = cmd.args.slice(args.length).map(a => "[" + a.name + "]").join(" ");
    showToast("Faltan sujetos: " + faltan, "warning");
    return;
  }

  // Animación de carga
  closeCommandMenu();
  mostrarCargaComando("Ejecutando " + cmd.name + "...");

  try {
    await cmd.execute(args);
  } catch (e) {
    console.error(e);
    showToast("Error ejecutando comando: " + (e.message || e), "error");
  } finally {
    ocultarCargaComando();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("command-input");
  if (input) {
    input.addEventListener("input", function () {
      commandSelectedIndex = -1;
      renderCommandSuggestions(this.value);
    });

    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        updateCommandSelection(1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        updateCommandSelection(-1);
      } else if (e.key === "Tab") {
        e.preventDefault();
        if (commandSelectedIndex >= 0 && commandFiltered[commandSelectedIndex]) {
          selectCommandByIndex(commandSelectedIndex);
        } else if (commandFiltered.length === 1) {
          selectCommandByIndex(0);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        executeCommand(this.value);
      }
    });
  }

  const overlay = document.getElementById("command-overlay");
  if (overlay) {
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) closeCommandMenu();
    });
  }
});

/* ============================================================
   INICIALIZACIÓN
============================================================ */
function init() {
  const overlay = document.getElementById("welcome-overlay");
  if (localStorage.getItem("welcome_shown") === "true") {
    overlay.style.display = "none";
  } else {
    localStorage.setItem("welcome_shown", "true");
    showWelcome();
  }

  updateUIBasedOnRole();

  cargarModificaciones().catch(e => console.warn("modificaciones:", e));

  if (!isAdmin()) window.__commandMenuForceOpen = false;

  const lastTab = localStorage.getItem("last_tab");
  let initialTab = "inicio";
  if (lastTab) {
    const el = document.getElementById(lastTab);
    if (el && el.classList.contains("tab-section")) {
      if (el.classList.contains("admin-only") && !isAdmin()) {
        initialTab = "inicio";
      } else {
        initialTab = lastTab;
      }
    }
  }

  currentTab = initialTab;
  document.querySelectorAll(".tab-section").forEach(s => s.classList.remove("active"));
  const initialSec = document.getElementById(initialTab);
  if (initialSec) initialSec.classList.add("active");

  if (!document.querySelector("#np-notas-lista .nota-row")) {
    addNotaRow("np");
  }

  // Estado de pago por defecto en nuevo pedido
  const npEstadoPago = document.getElementById("np-estado-pago");
  if (npEstadoPago && !npEstadoPago.value) npEstadoPago.value = "No pagado";

  const search = window.location.search;
  let nutParam = "";
  if (search.startsWith("?=")) {
    nutParam = decodeURIComponent(search.substring(2));
  } else {
    const params = new URLSearchParams(search);
    nutParam = params.get("") || "";
  }

  if (nutParam) {
    if (isAdmin()) {
      db.collection("ticket").doc(nutParam).get()
        .then(doc => {
          if (doc.exists) {
            return loadModPedido(nutParam, doc.data())
              .then(() => {
                switchTab("mod-pedido-pag");
                showToast("Modo editor activado para el NUT " + nutParam, "info");
              });
          } else {
            return loadPedidoTab(nutParam);
          }
        })
        .catch(e => {
          console.error(e);
          loadPedidoTab(nutParam);
        });
    } else {
      loadPedidoTab(nutParam);
    }
  }
}

init();