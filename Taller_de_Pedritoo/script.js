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
   MODAL DE AVISO CENTRAL
============================================================ */
function showAviso(opciones) {
  const overlay = document.getElementById("aviso-overlay");
  const iconEl = document.getElementById("aviso-icon");
  const textEl = document.getElementById("aviso-text");
  const actionsEl = document.getElementById("aviso-actions");
  if (!overlay) return;

  iconEl.textContent = opciones.icon || "ℹ️";
  textEl.innerHTML = opciones.html || escapeHtml(opciones.text || "");

  actionsEl.innerHTML = "";
  (opciones.actions || [{ label: "Entendido", class: "primary" }]).forEach(a => {
    const btn = document.createElement("button");
    btn.className = a.class || "primary";
    btn.textContent = a.label;
    btn.onclick = () => {
      if (a.onClick) {
        try { a.onClick(); } catch (e) { console.error(e); }
      }
      if (a.close !== false) hideAviso();
    };
    actionsEl.appendChild(btn);
  });

  overlay.classList.add("open");
}

function hideAviso() {
  const overlay = document.getElementById("aviso-overlay");
  if (overlay) overlay.classList.remove("open");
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

  const floatingBtn = document.getElementById("floating-btn");
  if (floatingBtn) floatingBtn.textContent = admin ? "🔓" : "🔐";

  const loginMenu = document.getElementById("login-menu");
  const logoutMenu = document.getElementById("logout-menu");
  if (loginMenu) loginMenu.classList.remove("open");
  if (logoutMenu) logoutMenu.classList.remove("open");

  const active = document.querySelector(".tab-section.active");
  if (!admin && active && active.classList.contains("admin-only")) {
    switchTab("inicio");
  }

  if (floatingBtn) {
    floatingBtn.style.display = admin ? "none" : "";
  }
}

let floatingHideTimer = null;

function resetFloatingHideTimer() {
  if (isAdmin()) return;
  const btn = document.getElementById("floating-btn");
  if (!btn) return;
  btn.style.display = "";
  if (floatingHideTimer) clearTimeout(floatingHideTimer);
  floatingHideTimer = setTimeout(() => {
    const loginMenu = document.getElementById("login-menu");
    if (loginMenu) loginMenu.classList.remove("open");
    btn.style.display = "none";
  }, 15000);
}

/* ============================================================
   NAVEGACIÓN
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
  if (tabId === "catalogo") cargarCatalogo();
  if (tabId === "preview-pedido") renderPreviewPedido();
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

/* ============================================================
   BOTÓN Y MENÚS FLOTANTES
============================================================ */
function toggleFloatingMenu() {
  const admin = isAdmin();
  const menuId = admin ? "logout-menu" : "login-menu";
  const otherId = admin ? "login-menu" : "logout-menu";

  const other = document.getElementById(otherId);
  const menu = document.getElementById(menuId);
  if (other) other.classList.remove("open");
  if (menu) menu.classList.toggle("open");

  resetFloatingHideTimer();
}

document.addEventListener("mousemove", () => {
  if (!isAdmin()) resetFloatingHideTimer();
});
document.addEventListener("touchstart", () => {
  if (!isAdmin()) resetFloatingHideTimer();
});
document.addEventListener("click", () => {
  if (!isAdmin()) resetFloatingHideTimer();
});

/* ============================================================
   LOGIN
============================================================ */
(function initLogin() {
  const input = document.getElementById("login-input");
  if (!input) return;
  input.addEventListener("input", function () {
    let v = this.value.replace(/\D/g, "").slice(0, 6);
    this.value = v;
    const err = document.getElementById("login-error");
    if (err) err.textContent = "";
    if (v.length === 6) verifyLogin(v);
  });
})();

async function verifyLogin(clave) {
  try {
    const doc = await db.collection("admin").doc("clave").get();
    const stored = doc.exists ? doc.data().clave : null;

    if (stored !== null && String(stored) === clave) {
      localStorage.setItem("admin", "true");
      const input = document.getElementById("login-input");
      if (input) input.value = "";
      updateUIBasedOnRole();
      if (floatingHideTimer) { clearTimeout(floatingHideTimer); floatingHideTimer = null; }
      showToast("Sesión iniciada como administrador.", "success");
    } else {
      const err = document.getElementById("login-error");
      if (err) err.textContent = "Clave incorrecta";
      const input = document.getElementById("login-input");
      if (input) input.value = "";
    }
  } catch (e) {
    console.error(e);
    const err = document.getElementById("login-error");
    if (err) err.textContent = "Error de conexión con la base de datos";
    const input = document.getElementById("login-input");
    if (input) input.value = "";
  }
}

function logout() {
  localStorage.removeItem("admin");
  updateUIBasedOnRole();
  const menu = document.getElementById("logout-menu");
  if (menu) menu.classList.remove("open");
  resetFloatingHideTimer();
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
        "https://lodepedrosa.github.io/Taller_de_Pedritoo/index.html?=" + encodeURIComponent(nut);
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
        descripcion: d.descripcion || "",
        precio: precio,
        tieneSelect: !!d.tieneSelect,
        opcionesSelect: Array.isArray(d.opcionesSelect) ? d.opcionesSelect : [],
        tieneInput: !!d.tieneInput,
        inputLabel: d.inputLabel || ""
      });
    });

    lista.sort((a, b) => a.nombre.localeCompare(b.nombre, "es", { sensitivity: "base" }));

    cachedModificaciones = lista;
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
   FILAS DE MODIFICACIONES
============================================================ */
async function addModificacionRow(containerId, value, precio, activa, descuento) {
  const container = document.getElementById(containerId);
  if (!container) return;

  const row = document.createElement("div");
  row.className = "mod-row";

  const check = document.createElement("input");
  check.type = "checkbox";
  check.className = "mod-check";
  check.title = "Marcar modificación como activa (para el estado)";
  check.checked = !!activa;
  check.addEventListener("change", () => recalcularTodo(containerId));

  const select = document.createElement("select");
  select.className = "mod-select";

  const precioOriginalInput = document.createElement("input");
  precioOriginalInput.type = "number";
  precioOriginalInput.className = "mod-precio-original";
  precioOriginalInput.readOnly = true;
  precioOriginalInput.style.display = "none";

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

  const precioFinalInput = document.createElement("input");
  precioFinalInput.type = "number";
  precioFinalInput.className = "mod-precio-final";
  precioFinalInput.readOnly = true;
  precioFinalInput.placeholder = "Precio final";
  precioFinalInput.title = "Precio original - descuento";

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

  await llenarSelectModificaciones(select, value, precio, precioOriginalInput);

  if (descuentoInput.value === "" || descuentoInput.value == null) {
    descuentoInput.value = 0;
  }

  recalcularTodo(containerId);
}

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
   RECALCULAR TODO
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
   HELPER: lectura retrocompatible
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

    const precio = mods.reduce((s, m) => s + m.precio, 0);
    const descuento = mods.reduce((s, m) => s + m.descuento, 0);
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
      "*Link:* https://lodepedrosa.github.io/Taller_de_Pedritoo/?=" + nut + "\n\n" +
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
   AUTO-REFRESH DEL PEDIDO ABIERTO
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
        if (m.opcion) extra += " · Opción: " + escapeHtml(m.opcion);
        if (m.input) {
          const lbl = (m.inputLabel || "").trim();
          extra += " · " + (lbl ? "<strong>" + escapeHtml(lbl) + ":</strong> " : "") + escapeHtml(m.input);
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
let estadisticasMesActual = null;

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

    const pedidosDelMes = tickets.filter(t => {
      if (!t.registro) return false;
      const d = new Date(t.registro);
      return d.getFullYear() === year && d.getMonth() === month;
    });

    const diasEnMes = new Date(year, month + 1, 0).getDate();
    const porDia = new Array(diasEnMes).fill(0);
    pedidosDelMes.forEach(t => {
      const d = new Date(t.registro);
      const dia = d.getDate();
      if (dia >= 1 && dia <= diasEnMes) porDia[dia - 1]++;
    });

    renderGraficoPedidosMes(porDia, diasEnMes, pedidosDelMes.length);

    let dineroMes = 0;
    pedidosDelMes.forEach(t => {
      dineroMes += Number(t["precio-total"]) || 0;
    });
    let totalGlobal = 0;
    tickets.forEach(t => { totalGlobal += Number(t["precio-total"]) || 0; });

    renderDineroEstadisticas(dineroMes, totalGlobal, pedidosDelMes.length);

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
  if (overlay.classList.contains("open")) closeCommandMenu();
  else openCommandMenu();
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
      '<div class="command-suggestion' + sel + '" data-index="' + i + '" ' +
        'onclick="selectCommandByIndex(' + i + ')">' +
        '<div class="command-name">' + escapeHtml(display) + '</div>' +
        '<div class="command-desc">' + escapeHtml(cmd.description) + '</div>' +
      '</div>';
  });
  container.innerHTML = html;
}

function selectCommandByIndex(i) {
  commandSelectedIndex = i;
  const container = document.getElementById("command-suggestions");
  if (!container) return;
  const items = container.querySelectorAll(".command-suggestion");
  items.forEach((it, idx) => it.classList.toggle("selected", idx === i));

  const cmd = commandFiltered[i];
  if (cmd && (!cmd.args || cmd.args.length === 0)) {
    closeCommandMenu();
    try { cmd.execute([]); } catch (e) { console.error(e); }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const input = document.getElementById("command-input");
  if (!input) return;

  input.addEventListener("input", () => {
    renderCommandSuggestions(input.value);
  });

  input.addEventListener("keydown", (e) => {
    const container = document.getElementById("command-suggestions");
    const items = container ? container.querySelectorAll(".command-suggestion") : [];

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (items.length === 0) return;
      commandSelectedIndex = (commandSelectedIndex + 1) % items.length;
      items.forEach((it, idx) => it.classList.toggle("selected", idx === commandSelectedIndex));
      items[commandSelectedIndex].scrollIntoView({ block: "nearest" });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (items.length === 0) return;
      commandSelectedIndex = (commandSelectedIndex - 1 + items.length) % items.length;
      items.forEach((it, idx) => it.classList.toggle("selected", idx === commandSelectedIndex));
      items[commandSelectedIndex].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      const raw = input.value.trim();
      if (!raw) {
        if (commandSelectedIndex >= 0 && commandFiltered[commandSelectedIndex]) {
          const cmd = commandFiltered[commandSelectedIndex];
          if (!cmd.args || cmd.args.length === 0) {
            closeCommandMenu();
            try { cmd.execute([]); } catch (err) { console.error(err); }
          } else {
            input.value = cmd.name + " ";
            renderCommandSuggestions(input.value);
          }
        }
        return;
      }

      const parts = raw.split(/\s+/);
      const cmdName = parts[0].toLowerCase();
      const cmd = COMMANDS.find(c => c.name.toLowerCase() === cmdName);
      if (!cmd) {
        showToast("Comando no encontrado: " + cmdName, "error");
        return;
      }

      const args = parts.slice(1);
      if (cmd.args && cmd.args.length > 0 && args.length === 0) {
        showToast("Faltan argumentos para " + cmd.name, "warning");
        input.value = cmd.name + " ";
        renderCommandSuggestions(input.value);
        return;
      }

      closeCommandMenu();
      try { cmd.execute(args); } catch (err) { console.error(err); }
    } else if (e.key === "Escape") {
      closeCommandMenu();
    }
  });
});

/* ============================================================
   CATÁLOGO DE MODIFICACIONES
   Las fotos ahora se buscan en:
   https://lodepedrosa.github.io/Taller_de_Pedritoo/Modificaciones/[ID]/
============================================================ */
const BASE_CATALOGO_URL = "https://lodepedrosa.github.io/Taller_de_Pedritoo/Modificaciones/";

function urlFotoCatalogo(id, numero) {
  return BASE_CATALOGO_URL + encodeURIComponent(id) + "/" + numero + ".png";
}

async function cargarCatalogo() {
  const cont = document.getElementById("catalogo-resultados");
  if (!cont) return;

  cont.innerHTML = '<div class="filtros-vacio"><span class="spinner"></span> Cargando catálogo...</div>';

  try {
    const mods = await cargarModificaciones(true);

    if (mods.length === 0) {
      cont.innerHTML = '<div class="filtros-vacio">No hay modificaciones cargadas todavía.</div>';
      return;
    }

    let html = '<div class="catalogo-grid">';
    mods.forEach(m => {
      const imgUrl = urlFotoCatalogo(m.id, 1);
      html +=
        '<div class="catalogo-card" onclick="abrirDetalleCatalogo(\'' + encodeURIComponent(m.id) + '\')">' +
          '<div class="catalogo-img-wrap">' +
            '<img src="' + imgUrl + '" alt="' + escapeHtml(m.nombre) + '" onerror="this.style.display=\'none\';this.parentElement.classList.add(\'sin-img\');">' +
          '</div>' +
          '<div class="catalogo-body">' +
            '<div class="catalogo-titulo">' + escapeHtml(m.nombre) + '</div>' +
            '<div class="catalogo-desc">' + escapeHtml(m.descripcion || "Sin descripción.") + '</div>' +
            '<div class="catalogo-precio-row">' +
              '<span class="catalogo-precio">$' + formatMoney(m.precio) + '</span>' +
              '<button class="catalogo-cart-btn" title="Agregar al carrito" onclick="event.stopPropagation(); agregarAlCarrito(\'' + encodeURIComponent(m.id) + '\')">🛒</button>' +
            '</div>' +
          '</div>' +
        '</div>';
    });
    html += '</div>';
    cont.innerHTML = html;
  } catch (e) {
    console.error(e);
    cont.innerHTML = '<div class="filtros-vacio">Error: ' + escapeHtml(e.message) + '</div>';
  }
}

/* ============================================================
   CARRITO
============================================================ */
let carrito = JSON.parse(localStorage.getItem("carrito_pedritoo") || "[]");

function guardarCarrito() {
  localStorage.setItem("carrito_pedritoo", JSON.stringify(carrito));
  renderCarritoBadge();
}

function renderCarritoBadge() {
  const badge = document.getElementById("carrito-badge");
  if (!badge) return;
  if (carrito.length > 0) {
    badge.style.display = "flex";
    badge.querySelector(".carrito-count").textContent = carrito.length;
  } else {
    badge.style.display = "none";
  }
}

function agregarAlCarrito(idEncoded) {
  const id = decodeURIComponent(idEncoded);
  const mod = modificacionesCache.find(m => m.id === id);
  if (!mod) return;

  if (mod.tieneInput) {
    showToast("'" + mod.nombre + "' necesita que completes un dato. Abrí el detalle para cargarlo.", "warning", 4500);
    abrirDetalleCatalogo(idEncoded);
    return;
  }

  const item = {
    id: mod.id,
    nombre: mod.nombre,
    precio: mod.precio
  };

  if (mod.tieneSelect && mod.opcionesSelect && mod.opcionesSelect.length > 0) {
    item.opcion = mod.opcionesSelect[0];
  }

  carrito.push(item);
  guardarCarrito();
  renderCarritoLista();
  showToast("'" + mod.nombre + "' agregado al carrito.", "success");
}

function toggleCarritoPanel() {
  const panel = document.getElementById("carrito-panel");
  if (!panel) return;
  panel.classList.toggle("open");
  if (panel.classList.contains("open")) renderCarritoLista();
}

function vaciarCarrito() {
  carrito = [];
  guardarCarrito();
  renderCarritoLista();
  showToast("Carrito vaciado.", "info");
}

function renderCarritoLista() {
  const lista = document.getElementById("carrito-lista");
  if (!lista) return;
  if (carrito.length === 0) {
    lista.innerHTML = '<div class="carrito-vacio">El carrito está vacío.</div>';
    return;
  }

  let html = "";
  carrito.forEach((item, i) => {
    const mod = modificacionesCache.find(m => m.id === item.id);
    const requiereInput = mod && mod.tieneInput;
    const labelTxt = (item.inputLabel || (mod && mod.inputLabel) || "").trim();

    html +=
      '<div class="carrito-item" data-carrito-index="' + i + '">' +
        '<div class="carrito-item-info">' +
          '<div class="carrito-item-nombre">' + escapeHtml(item.nombre) + '</div>' +
          (item.opcion ? '<div class="carrito-item-opcion">Opción: ' + escapeHtml(item.opcion) + '</div>' : '') +
          (requiereInput
            ? '<div class="carrito-item-input-wrap">' +
                (labelTxt
                  ? '<div class="carrito-item-input-label" style="font-size:12.5px;color:#445;font-weight:600;margin-bottom:4px;">' + escapeHtml(labelTxt) + '</div>'
                  : '') +
                '<input type="text" class="carrito-item-input" data-carrito-input="' + i + '" ' +
                  'placeholder="' + escapeHtml(labelTxt || "Escribí lo que deseás...") + '" maxlength="120" autocomplete="off" ' +
                  'value="' + escapeHtml(item.input || "") + '">' +
                '<div class="carrito-item-input-error" data-carrito-input-error="' + i + '" style="display:none;color:#dc3545;font-size:12px;margin-top:4px;font-weight:600;"></div>' +
              '</div>'
            : '') +
          '<div class="carrito-item-precio">$' + formatMoney(item.precio) + '</div>' +
        '</div>' +
        '<button class="carrito-item-del" onclick="eliminarDelCarrito(' + i + ')">✕</button>' +
      '</div>';
  });
  lista.innerHTML = html;

  lista.querySelectorAll(".carrito-item-input").forEach(inp => {
    const idx = Number(inp.getAttribute("data-carrito-input"));
    inp.addEventListener("input", () => {
      if (carrito[idx]) {
        carrito[idx].input = inp.value;
        guardarCarrito();
        const errEl = lista.querySelector('[data-carrito-input-error="' + idx + '"]');
        if (errEl) errEl.style.display = "none";
        inp.style.borderColor = "";
        inp.style.boxShadow = "";
      }
    });
  });
}

function eliminarDelCarrito(i) {
  carrito.splice(i, 1);
  guardarCarrito();
  renderCarritoLista();
}

/* ============================================================
   DETALLE DE TIPO DE MODIFICACIÓN
============================================================ */
let catalogoModActual = null;

async function abrirDetalleCatalogo(idEncoded) {
  const id = decodeURIComponent(idEncoded);
  const mod = modificacionesCache.find(m => m.id === id);
  if (!mod) { showToast("Modificación no encontrada.", "error"); return; }

  catalogoModActual = mod;

  const cont = document.getElementById("detalle-catalogo-content");
  if (!cont) return;

  // Armamos el grid de fotos. Si ninguna carga, se muestra un placeholder.
  let fotosHtml = '<div class="detalle-fotos-grid" id="detalle-fotos-grid">';
  const maxIntentos = 12;
  for (let i = 1; i <= maxIntentos; i++) {
    const url = urlFotoCatalogo(mod.id, i);
    fotosHtml +=
      '<img class="detalle-foto" src="' + url + '" alt="' + escapeHtml(mod.nombre) + ' foto ' + i + '" ' +
      'onerror="this.remove(); window.__detalleFotosCheck && window.__detalleFotosCheck();">';
  }
  fotosHtml += '</div>';
  fotosHtml += '<div class="detalle-fotos-vacio" id="detalle-fotos-vacio" style="display:none;">' +
    '<div class="detalle-fotos-vacio-icon">🖼️</div>' +
    '<div class="detalle-fotos-vacio-text">Sin fotos disponibles para esta modificación.</div>' +
    '</div>';

  let panelHtml = '';
  panelHtml += '<div class="detalle-panel-row"><span class="detalle-label">Precio</span><span class="detalle-precio">$' + formatMoney(mod.precio) + '</span></div>';

  if (mod.tieneSelect && mod.opcionesSelect && mod.opcionesSelect.length > 0) {
    panelHtml += '<div class="detalle-panel-block">' +
      '<label class="detalle-label" for="detalle-select-opcion">Elegí una opción</label>' +
      '<select id="detalle-select-opcion" class="detalle-select">';
    mod.opcionesSelect.forEach(o => {
      panelHtml += '<option value="' + escapeHtml(o) + '">' + escapeHtml(o) + '</option>';
    });
    panelHtml += '</select></div>';
  }

  if (mod.tieneInput) {
    const labelTxt = mod.inputLabel && mod.inputLabel.trim()
      ? mod.inputLabel.trim()
      : "Escribí lo que deseás";
    const placeholderTxt = mod.inputLabel && mod.inputLabel.trim()
      ? mod.inputLabel.trim()
      : "Escribí lo que deseás...";

    panelHtml +=
      '<div class="detalle-panel-block">' +
        '<label class="detalle-label" for="detalle-input-personalizado">' +
          escapeHtml(labelTxt) +
        '</label>' +
        '<input type="text" id="detalle-input-personalizado" class="detalle-input" ' +
          'placeholder="' + escapeHtml(placeholderTxt) + '" maxlength="120" autocomplete="off">' +
        '<div class="detalle-input-error" id="detalle-input-error" style="display:none;color:#dc3545;font-size:12.5px;margin-top:6px;font-weight:600;"></div>' +
      '</div>';
  }

  panelHtml += '<button class="primary detalle-btn-carrito" onclick="agregarDetalleAlCarrito()">🛒 Agregar al carrito</button>';

  cont.innerHTML =
    '<button class="detalle-volver" onclick="volverAlCatalogo()">← Volver al catálogo</button>' +
    '<h2 class="detalle-titulo">' + escapeHtml(mod.nombre) + '</h2>' +
    (mod.descripcion ? '<p class="detalle-descripcion">' + escapeHtml(mod.descripcion) + '</p>' : '') +
    '<div class="detalle-layout">' +
      '<div class="detalle-fotos">' + fotosHtml + '</div>' +
      '<div class="detalle-panel">' + panelHtml + '</div>' +
    '</div>';

  const chequeo = () => {
    const grid = document.getElementById("detalle-fotos-grid");
    const vacio = document.getElementById("detalle-fotos-vacio");
    if (!grid || !vacio) return;
    const imgs = grid.querySelectorAll("img");
    if (imgs.length === 0) {
      grid.style.display = "none";
      vacio.style.display = "block";
    }
  };
  window.__detalleFotosCheck = chequeo;
  setTimeout(chequeo, 2500);

  switchTab("formato-catalogo-tipo-de-modificacion");
}

function volverAlCatalogo() {
  window.__detalleFotosCheck = null;
  switchTab("catalogo");
}

function agregarDetalleAlCarrito() {
  const mod = catalogoModActual;
  if (!mod) return;

  const item = {
    id: mod.id,
    nombre: mod.nombre,
    precio: mod.precio
  };

  const sel = document.getElementById("detalle-select-opcion");
  if (sel) item.opcion = sel.value;

  if (mod.tieneInput) {
    const inp = document.getElementById("detalle-input-personalizado");
    const errEl = document.getElementById("detalle-input-error");
    const val = (inp ? inp.value : "").trim();
    const labelTxt = (mod.inputLabel || "").trim() || "Escribí lo que deseás";
    if (!val) {
      if (errEl) { errEl.textContent = "Por favor, completá este campo antes de agregar al carrito."; errEl.style.display = "block"; }
      if (inp) { inp.style.borderColor = "#dc3545"; inp.style.boxShadow = "0 0 0 2px rgba(220,53,69,0.15)"; inp.focus(); }
      return;
    }
    item.input = val;
    item.inputLabel = labelTxt;
  }

  carrito.push(item);
  guardarCarrito();
  renderCarritoLista();
  showToast("'" + mod.nombre + "' agregado al carrito.", "success");
  volverAlCatalogo();
}

/* ============================================================
   FINALIZAR PEDIDO DESDE CARRITO  -> PREVIEW
============================================================ */
let modificacionesCache = [];

function finalizarPedidoDesdeCarrito() {
  if (carrito.length === 0) {
    showToast("El carrito está vacío.", "warning");
    return;
  }

  // Validar inputs requeridos
  for (let i = 0; i < carrito.length; i++) {
    const item = carrito[i];
    const mod = modificacionesCache.find(m => m.id === item.id);
    if (mod && mod.tieneInput && !(item.input || "").trim()) {
      showToast("Completá el dato de '" + item.nombre + "' antes de continuar.", "warning", 5000);
      toggleCarritoPanel();
      return;
    }
  }

  const panel = document.getElementById("carrito-panel");
  if (panel) panel.classList.remove("open");

  resetPreviewEstado();
  switchTab("preview-pedido");
  renderPreviewPedido();
}

function resetPreviewEstado() {
  previewEstado = {
    clienteId: null,
    clienteNombre: null,
    clienteTelefono: null,
    confirmado: false
  };
  const nombreInput = document.getElementById("preview-nombre");
  const telInput = document.getElementById("preview-telefono");
  if (nombreInput) nombreInput.value = "";
  if (telInput) telInput.value = "";
  const errN = document.getElementById("preview-nombre-error");
  const okN = document.getElementById("preview-nombre-ok");
  const errT = document.getElementById("preview-telefono-error");
  if (errN) errN.textContent = "";
  if (okN) okN.textContent = "";
  if (errT) errT.textContent = "";
  const telBloque = document.getElementById("preview-telefono-bloque");
  if (telBloque) telBloque.style.display = "none";
  const acc = document.getElementById("preview-acciones-finales");
  if (acc) acc.style.display = "none";
}

let previewEstado = {
  clienteId: null,
  clienteNombre: null,
  clienteTelefono: null,
  confirmado: false
};

function renderPreviewPedido() {
  const listaEl = document.getElementById("preview-lista");
  const totalEl = document.getElementById("preview-total");
  if (!listaEl || !totalEl) return;

  if (carrito.length === 0) {
    listaEl.innerHTML = '<div class="filtros-vacio">No hay modificaciones en el carrito.</div>';
    totalEl.textContent = "$0";
    return;
  }

  let total = 0;
  let html = '<ul class="preview-lista-ul">';
  carrito.forEach(item => {
    total += Number(item.precio) || 0;
    const labelTxt = (item.inputLabel || "").trim();
    html += '<li class="preview-item">' +
      '<div class="preview-item-nombre">' + escapeHtml(item.nombre) + '</div>' +
      (item.opcion ? '<div class="preview-item-extra">Opción: ' + escapeHtml(item.opcion) + '</div>' : '') +
      (item.input
        ? '<div class="preview-item-extra">' +
            (labelTxt ? '<strong>' + escapeHtml(labelTxt) + ':</strong> ' : '') +
            escapeHtml(item.input) +
          '</div>'
        : '') +
      '<div class="preview-item-precio">$' + formatMoney(item.precio) + '</div>' +
    '</li>';
  });
  html += '</ul>';
  listaEl.innerHTML = html;
  totalEl.textContent = "$" + formatMoney(total);
}

async function copiarNumeroDueno() {
  const ok = await copyToClipboard("+54 221 598-9210");
  if (ok) showToast("Número copiado al portapapeles: +54 221 598-9210", "success");
  else showToast("No se pudo copiar el número.", "warning");
}

function normalizarNombre(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizarTelefono(s) {
  return String(s || "").replace(/[^\d]/g, "");
}

async function verificarNombreCliente() {
  const nombreInput = document.getElementById("preview-nombre");
  const errEl = document.getElementById("preview-nombre-error");
  const okEl = document.getElementById("preview-nombre-ok");
  const telBloque = document.getElementById("preview-telefono-bloque");

  errEl.textContent = "";
  okEl.textContent = "";

  const nombre = (nombreInput ? nombreInput.value : "").trim();
  if (!nombre) {
    errEl.textContent = "Escribí tu nombre para continuar.";
    return;
  }

  okEl.textContent = "Buscando en el sistema...";

  try {
    const clientes = await cargarClientes(true);
    const norm = normalizarNombre(nombre);

    let exacto = clientes.find(c => normalizarNombre(c.nombre) === norm);
    if (exacto) {
      previewEstado.clienteId = exacto.id;
      previewEstado.clienteNombre = exacto.nombre;
      previewEstado.clienteTelefono = exacto.telefono || "";
      okEl.textContent = "✅ Encontramos tu perfil: " + exacto.nombre;
      errEl.textContent = "";
      telBloque.style.display = "block";
      const telInput = document.getElementById("preview-telefono");
      if (telInput) telInput.value = exacto.telefono || "";
      return;
    }

    const parciales = clientes.filter(c => {
      const nc = normalizarNombre(c.nombre);
      return nc && (nc.includes(norm) || norm.includes(nc));
    });

    if (parciales.length > 0) {
      okEl.textContent = "";
      errEl.textContent = "Encontramos nombres parecidos en el sistema (" +
        parciales.slice(0, 3).map(c => c.nombre).join(", ") +
        "). Para confirmar que sos vos, introducí tu número de teléfono abajo.";
      telBloque.style.display = "block";
      return;
    }

    okEl.textContent = "";
    errEl.textContent = "No encontramos un cliente con ese nombre. Introducí tu número de teléfono para agregarte al sistema.";
    telBloque.style.display = "block";
  } catch (e) {
    console.error(e);
    errEl.textContent = "Error al buscar clientes: " + e.message;
  }
}

async function confirmarUsuarioPreview() {
  const telInput = document.getElementById("preview-telefono");
  const errEl = document.getElementById("preview-telefono-error");
  const okEl = document.getElementById("preview-nombre-ok");

  errEl.textContent = "";
  const tel = (telInput ? telInput.value : "").trim();
  if (!tel) {
    errEl.textContent = "Escribí tu número de teléfono.";
    return;
  }

  const telNorm = normalizarTelefono(tel);
  if (telNorm.length < 6) {
    errEl.textContent = "El número de teléfono parece inválido.";
    return;
  }

  try {
    const clientes = await cargarClientes(true);

    if (previewEstado.clienteId) {
      const c = clientes.find(x => x.id === previewEstado.clienteId);
      if (c) {
        if (!c.telefono) {
          await db.collection("clientes").doc(c.id).update({ telefono: tel });
          invalidarCacheClientes();
        }
        previewEstado.clienteNombre = c.nombre;
        previewEstado.clienteTelefono = c.telefono || tel;
        previewEstado.confirmado = true;
        okEl.textContent = "✅ Usuario confirmado: " + c.nombre;
        document.getElementById("preview-acciones-finales").style.display = "block";
        return;
      }
    }

    const porTel = clientes.find(c => normalizarTelefono(c.telefono) === telNorm);
    if (porTel) {
      previewEstado.clienteId = porTel.id;
      previewEstado.clienteNombre = porTel.nombre;
      previewEstado.clienteTelefono = porTel.telefono || tel;
      previewEstado.confirmado = true;
      okEl.textContent = "✅ Usuario confirmado por teléfono: " + porTel.nombre;
      document.getElementById("preview-acciones-finales").style.display = "block";
      return;
    }

    const nombreInput = document.getElementById("preview-nombre");
    const nombre = (nombreInput ? nombreInput.value : "").trim() || "Cliente sin nombre";

    const ref = await db.collection("clientes").add({
      nombre,
      telefono: tel,
      creadoEn: new Date().toISOString()
    });
    invalidarCacheClientes();

    previewEstado.clienteId = ref.id;
    previewEstado.clienteNombre = nombre;
    previewEstado.clienteTelefono = tel;
    previewEstado.confirmado = true;

    okEl.textContent = "✅ Usuario creado y confirmado: " + nombre;
    document.getElementById("preview-acciones-finales").style.display = "block";
  } catch (e) {
    console.error(e);
    errEl.textContent = "Error al confirmar el usuario: " + e.message;
  }
}

function irAPagar() {
  if (!previewEstado.confirmado || !previewEstado.clienteId) {
    showToast("Primero confirmá tu usuario.", "warning");
    return;
  }
  if (carrito.length === 0) {
    showToast("El carrito está vacío.", "warning");
    return;
  }

  prepararPagarTab();
  switchTab("pagar");
}

/* ============================================================
   PESTAÑA PAGAR
============================================================ */
let pagarComprobanteDataUrl = null;

function totalCarrito() {
  return carrito.reduce((s, item) => s + (Number(item.precio) || 0), 0);
}

function prepararPagarTab() {
  const total = totalCarrito();
  const pct75 = total * 0.75;
  const usuario = previewEstado.clienteNombre || "cliente";

  const msgEl = document.getElementById("pagar-mensaje");
  if (msgEl) {
    msgEl.textContent =
      "Muy bien " + usuario + ", ahora tendrás que abonar al menos el 75% del pedido para poder confirmarlo, " +
      "es decir, el 75% del pedido es: $" + formatMoney(pct75) + ". " +
      "En caso de no poder abonar ahora, se te tomará una comisión extra por usuario dudoso y tu pedido podrá tardar más en hacerse.";
  }

  pagarComprobanteDataUrl = null;
  const previewWrap = document.getElementById("pagar-preview-wrap");
  const previewImg = document.getElementById("pagar-preview-img");
  const estadoEl = document.getElementById("pagar-analisis-estado");
  const btnAnalizar = document.getElementById("pagar-analizar-btn");
  const fileInput = document.getElementById("pagar-comprobante");

  if (previewWrap) previewWrap.style.display = "none";
  if (previewImg) previewImg.src = "";
  if (estadoEl) { estadoEl.textContent = ""; estadoEl.className = "pagar-analisis-estado"; }
  if (btnAnalizar) btnAnalizar.style.display = "none";
  if (fileInput) fileInput.value = "";
}

async function copiarDatoPago(dato) {
  const ok = await copyToClipboard(dato);
  if (ok) showToast("Copiado: " + dato, "success");
  else showToast("No se pudo copiar.", "warning");
}

function onComprobanteSeleccionado(ev) {
  const file = ev.target.files && ev.target.files[0];
  if (!file) return;

  const previewWrap = document.getElementById("pagar-preview-wrap");
  const previewImg = document.getElementById("pagar-preview-img");
  const estadoEl = document.getElementById("pagar-analisis-estado");
  const btnAnalizar = document.getElementById("pagar-analizar-btn");

  const reader = new FileReader();
  reader.onload = () => {
    pagarComprobanteDataUrl = reader.result;
    if (previewImg) previewImg.src = pagarComprobanteDataUrl;
    if (previewWrap) previewWrap.style.display = "block";
    if (estadoEl) { estadoEl.textContent = "Archivo cargado. Presioná 'Analizar comprobante'."; estadoEl.className = "pagar-analisis-estado info"; }
    if (btnAnalizar) btnAnalizar.style.display = "block";
  };
  reader.readAsDataURL(file);
}

async function analizarComprobante() {
  if (!pagarComprobanteDataUrl) {
    showToast("Primero cargá una captura del comprobante.", "warning");
    return;
  }

  const estadoEl = document.getElementById("pagar-analisis-estado");
  const btnAnalizar = document.getElementById("pagar-analizar-btn");

  if (typeof Tesseract === "undefined") {
    if (estadoEl) {
      estadoEl.textContent = "El analizador no está disponible (Tesseract no cargó). Revisá tu conexión.";
      estadoEl.className = "pagar-analisis-estado error";
    }
    return;
  }

  if (btnAnalizar) btnAnalizar.disabled = true;
  if (estadoEl) {
    estadoEl.textContent = "🔍 Analizando comprobante... (puede tardar unos segundos la primera vez)";
    estadoEl.className = "pagar-analisis-estado info";
  }

  try {
    const result = await Tesseract.recognize(
      pagarComprobanteDataUrl,
      "spa",
      {
        logger: m => {
          if (m.status === "recognizing text" && estadoEl) {
            const pct = Math.round((m.progress || 0) * 100);
            estadoEl.textContent = "🔍 Analizando comprobante... " + pct + "%";
            estadoEl.className = "pagar-analisis-estado info";
          }
        }
      }
    );

    const texto = (result && result.data && result.data.text) || "";
    procesarTextoComprobante(texto);

  } catch (e) {
    console.error("Error OCR:", e);
    if (estadoEl) {
      estadoEl.textContent = "No se pudo analizar la imagen automáticamente.";
      estadoEl.className = "pagar-analisis-estado error";
    }
    mostrarAvisoEnviarComprobante();
  } finally {
    if (btnAnalizar) btnAnalizar.disabled = false;
  }
}

function procesarTextoComprobante(textoRaw) {
  const texto = String(textoRaw || "");
  const textoUpper = texto.toUpperCase();
  const textoCompacto = textoUpper.replace(/\s+/g, "");

  const cbuEsperado = "4530000800015886630852";
  const cbuDetectado = textoCompacto.includes(cbuEsperado) ||
    textoCompacto.replace(/[^0-9]/g, "").includes(cbuEsperado);

  const cuitEsperadoNorm = "20526756259";
  const cuitDetectado = textoCompacto.replace(/[^0-9]/g, "").includes(cuitEsperadoNorm) ||
    /20[\s\-.]*52675625[\s\-.]*9/.test(textoUpper);

  const nombreDetectado =
    /PEDRO\s+GABRIEL[\s,]*OJEDA/.test(textoUpper) ||
    /PEDRO\s+GABRIEL/.test(textoUpper);

  const monto = extraerMonto(texto);

  if (!cbuDetectado || !cuitDetectado) {
    mostrarAvisoEnviarComprobante();
    return;
  }

  if (monto == null) {
    mostrarAvisoEnviarComprobante();
    return;
  }

  const total = totalCarrito();
  const porcentaje = total > 0 ? (monto / total) * 100 : 0;

  if (porcentaje <= 74.0) {
    showAviso({
      icon: "⚠️",
      text: "Transferiste menos del 75% del pedido, por lo cual se anotará tu deuda y tendrás que aceptar las consecuencias (un pedido más tardado, una comisión extra y etc.). Gracias por confiar en nosotros.",
      actions: [{
        label: "Entendido",
        class: "primary",
        onClick: () => {
          setTimeout(() => mostrarAvisoEnviarMod(), 250);
        }
      }]
    });
  } else if (porcentaje < 100.0) {
    showAviso({
      icon: "✅",
      text: "Transferiste más del 75% del pedido, por lo cual se anotará tu pedido y se tratará de hacer lo más pronto posible. Gracias por confiar en nosotros...",
      actions: [{
        label: "Entendido",
        class: "success",
        onClick: () => {
          setTimeout(() => mostrarAvisoEnviarMod(), 250);
        }
      }]
    });
  } else if (porcentaje === 100.0 || Math.abs(porcentaje - 100.0) < 0.01) {
    showAviso({
      icon: "🎉",
      text: "Transferiste el monto total del pedido, por lo cual se anotará tu pedido y se tratará de hacer lo más pronto posible. Gracias por confiar en nosotros...",
      actions: [{
        label: "Entendido",
        class: "success",
        onClick: () => {
          setTimeout(() => mostrarAvisoEnviarMod(), 250);
        }
      }]
    });
  } else {
    showAviso({
      icon: "🌟",
      text: "Transferiste más del monto total del pedido, por lo cual se te agradece mucho ya que nos ayudas a tener los precios que tenemos, además se tratará de hacer lo más pronto posible. Gracias por confiar en nosotros...",
      actions: [{
        label: "Entendido",
        class: "success",
        onClick: () => {
          setTimeout(() => mostrarAvisoEnviarMod(), 250);
        }
      }]
    });
  }

  guardarAnalisisPedido({
    monto,
    porcentaje,
    cbuDetectado,
    cuitDetectado,
    nombreDetectado
  });
}

function extraerMonto(texto) {
  const candidatos = [];

  const regexPesos = /\$\s*([\d.,]+)/g;
  let m;
  while ((m = regexPesos.exec(texto)) !== null) {
    const n = parsearNumeroArg(m[1]);
    if (n != null && n > 0) candidatos.push(n);
  }

  if (candidatos.length === 0) {
    const regexNum = /\b(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+,\d{1,2}|\d{3,})\b/g;
    while ((m = regexNum.exec(texto)) !== null) {
      const n = parsearNumeroArg(m[1]);
      if (n != null && n >= 100) candidatos.push(n);
    }
  }

  if (candidatos.length === 0) return null;
  return Math.max(...candidatos);
}

function parsearNumeroArg(s) {
  if (!s) return null;
  let str = String(s).trim().replace(/\s/g, "");
  if (str.includes(".") && str.includes(",")) {
    str = str.replace(/\./g, "").replace(",", ".");
  } else if (str.includes(",")) {
    str = str.replace(",", ".");
  } else if (str.includes(".")) {
    const partes = str.split(".");
    if (partes[partes.length - 1].length === 3 && partes[0].length <= 3) {
      str = partes.join("");
    }
  }
  const n = parseFloat(str);
  return isNaN(n) ? null : n;
}

function mostrarAvisoEnviarComprobante() {
  const tel = "+542215989210";
  const waLink = "https://wa.me/" + tel + "?text=" + encodeURIComponent("Hola Pedro, te envío el comprobante de mi pedido.");
  showAviso({
    icon: "📲",
    html: "Por favor ahora enviá el comprobante al siguiente número (haciendo click, te va a llevar automáticamente a nuestro chat).<br><br>" +
      '<a href="' + waLink + '" target="_blank" rel="noopener" class="aviso-link">📱 +54 221 598-9210 - Pedro Ojeda</a>',
    actions: [{ label: "Entendido", class: "primary" }]
  });
}

function mostrarAvisoEnviarMod() {
  const tel = "+542215989210";
  const waLink = "https://wa.me/" + tel + "?text=" + encodeURIComponent("Hola Pedro, te envío el archivo de mi mod.");
  showAviso({
    icon: "📲",
    html: "Por favor ahora enviá el archivo de tu mod al siguiente número (haciendo click, te va a llevar automáticamente a nuestro chat).<br><br>" +
      '<a href="' + waLink + '" target="_blank" rel="noopener" class="aviso-link">📱 +54 221 598-9210 - Pedro Ojeda</a>',
    actions: [{
      label: "Entendido",
      class: "success",
      onClick: () => {
        setTimeout(() => {
          switchTab("inicio");
        }, 200);
      }
    }]
  });
}

async function guardarAnalisisPedido(info) {
  try {
    const nut = await generateUniqueNUT();
    const mods = carrito.map(item => ({
      nombre: item.nombre,
      precio: Number(item.precio) || 0,
      descuento: 0,
      precioFinal: Number(item.precio) || 0,
      activa: false,
      opcion: item.opcion || "",
      input: item.input || "",
      inputLabel: item.inputLabel || ""
    }));

    const precio = totalCarrito();
    const data = {
      NUT: nut,
      clienteId: previewEstado.clienteId || "",
      cliente: previewEstado.clienteNombre || "",
      telefono: previewEstado.clienteTelefono || "",
      personal: "Pedritoo",
      modificaciones: mods,
      estado: "Solamente tomado",
      precio,
      "descuento-total": 0,
      "precio-total": precio,
      "estado-pago": (info && info.porcentaje >= 75) ? "Pagado" : "No pagado",
      mod: "",
      notas: ["Pago informado por el cliente vía web. Monto detectado: $" + formatMoney(info ? info.monto : 0) +
        " (" + Math.round((info ? info.porcentaje : 0)) + "% del total)."],
      registro: new Date().toISOString(),
      imagenes: "",
      "imagenes-referencia": "",
      "imagenes-terminado": ""
    };

    await db.collection("ticket").doc(nut).set(data);
    cachedTickets = null;
    showToast("Pedido registrado con NUT " + nut + ".", "success");
  } catch (e) {
    console.error("No se pudo guardar el análisis del pedido:", e);
  }
}