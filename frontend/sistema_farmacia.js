
// =============================================================================
// CONTROL DE MENÚS DESPLEGABLES AGRUPADOS (HOVER + CLICK)
// =============================================================================
function toggleSysDropdown(containerId) {
  const container = document.getElementById(containerId);
  if (!container) return;
  const wasOpen = container.classList.contains('open');
  closeAllSysDropdowns();
  if (!wasOpen) {
    container.classList.add('open');
  }
}

function closeAllSysDropdowns() {
  document.querySelectorAll('.sys-dropdown-container').forEach(el => el.classList.remove('open'));
}

document.addEventListener('click', (e) => {
  if (!e.target.closest('.sys-dropdown-container')) {
    closeAllSysDropdowns();
  }
});

window.toggleSysDropdown = toggleSysDropdown;
window.closeAllSysDropdowns = closeAllSysDropdowns;

function togglePosStatsCollapsible() {
  const body = document.getElementById('pos-stats-collapsible-body');
  const btnText = document.getElementById('btn-toggle-pos-stats-text');
  const arrow = document.getElementById('arrow-toggle-pos-stats');
  if (!body) return;
  const isHidden = body.classList.contains('hidden');
  if (isHidden) {
    body.classList.remove('hidden');
    if (btnText) btnText.textContent = 'Ocultar Métricas y Alertas';
    if (arrow) arrow.textContent = '▴';
  } else {
    body.classList.add('hidden');
    if (btnText) btnText.textContent = 'Mostrar Métricas y Alertas';
    if (arrow) arrow.textContent = '▾';
  }
}
window.togglePosStatsCollapsible = togglePosStatsCollapsible;

function togglePosKitsCollapsible() {
  const body = document.getElementById('pos-kits-collapsible-body');
  const txt = document.getElementById('btn-toggle-pos-kits-text');
  if (!body) return;
  const isHidden = body.classList.contains('hidden');
  if (isHidden) {
    body.classList.remove('hidden');
    if (txt) txt.textContent = 'Ocultar Kits';
    body.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } else {
    body.classList.add('hidden');
    if (txt) txt.textContent = 'Kits Médicos';
  }
}
window.togglePosKitsCollapsible = togglePosKitsCollapsible;

function togglePosRenovacionesCollapsible() {
  const body = document.getElementById('pos-renovaciones-collapsible-body');
  const txt = document.getElementById('btn-toggle-pos-renov-text');
  if (!body) return;
  const isHidden = body.classList.contains('hidden');
  if (isHidden) {
    body.classList.remove('hidden');
    if (txt) txt.textContent = 'Ocultar Renovaciones';
    if (typeof loadPosRenovacionesDelDia === 'function') {
      loadPosRenovacionesDelDia();
    }
    body.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } else {
    body.classList.add('hidden');
    if (txt) txt.textContent = 'Renovaciones';
  }
}
window.togglePosRenovacionesCollapsible = togglePosRenovacionesCollapsible;


function escapeQuote(str) { return (str || '').replace(/'/g, "\\'").replace(/"/g, '&quot;'); }

/* =========================================================================
   CONTROLADOR DE PANTALLA DE CARGA FARMASYS (SEGURO Y SIN BLOQUEOS)
   ========================================================================= */
let farmasysSlowTimer = null;
let farmasysSlowStageTimer = null;

function showFarmasysLoader(title = "Cargando FarmaSys...", sub = "Un momento por favor...") {
  const el = document.getElementById('farmasys-global-loader');
  if (el) {
    const tEl = document.getElementById('farmasys-loader-title');
    const sEl = document.getElementById('farmasys-loader-sub');
    const slowNotice = document.getElementById('farmasys-slow-notice');
    const slowMsg = document.getElementById('farmasys-slow-msg');

    if (tEl) tEl.textContent = title;
    if (sEl) sEl.textContent = sub;
    if (slowNotice) slowNotice.classList.add('hidden');
    el.classList.remove('farmasys-is-slow');

    el.style.display = 'flex';
    el.style.pointerEvents = 'auto';
    el.classList.remove('hidden', 'opacity-0', 'pointer-events-none');
    el.classList.add('opacity-100');

    clearTimeout(farmasysSlowTimer);
    clearTimeout(farmasysSlowStageTimer);
    farmasysSlowTimer = setTimeout(() => {
      if (el && !el.classList.contains('hidden') && !el.classList.contains('opacity-0')) {
        el.classList.add('farmasys-is-slow');
        if (slowNotice) slowNotice.classList.remove('hidden');
        if (slowMsg) slowMsg.textContent = "Sincronizando módulos e inventario seguro...";
        
        farmasysSlowStageTimer = setTimeout(() => {
          if (slowMsg && el && !el.classList.contains('hidden')) {
            slowMsg.textContent = "Optimizando respuestas y bases de datos...";
          }
        }, 3000);
      }
    }, 2500);
  }
}

function hideFarmasysLoader() {
  clearTimeout(farmasysSlowTimer);
  clearTimeout(farmasysSlowStageTimer);
  const el = document.getElementById('farmasys-global-loader');
  if (el) {
    el.style.pointerEvents = 'none';
    el.classList.add('opacity-0', 'pointer-events-none');
    el.classList.remove('opacity-100', 'farmasys-is-slow');
    const slowNotice = document.getElementById('farmasys-slow-notice');
    if (slowNotice) slowNotice.classList.add('hidden');
    setTimeout(() => {
      el.style.display = 'none';
      el.classList.add('hidden');
    }, 250);
  }
}

// Asegurar desbloqueo inmediato al arrancar
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', hideFarmasysLoader);
} else {
  hideFarmasysLoader();
}
window.addEventListener('load', hideFarmasysLoader);

window.addEventListener('load', () => {
  setTimeout(hideFarmasysLoader, 450);
});

/**
 * Sistema Privado de Venta y Gestión Multi-Farmacia — Farmacia Davalsi / FarmaSys (RD$)
 * Incluye todas las funciones solicitadas y las mostradas en las capturas:
 *  - Autenticación por Clave (Administrador o Vendedores registrados)
 *  - Creación y Eliminación permanente de farmacias (con UUID único)
 *  - Personal del sistema (Administrador + Registro de Vendedores con rol fijo Vendedor)
 *  - Identidad del negocio, Contacto, Switch de WhatsApp y Vista Previa en vivo de Factura
 *  - Control de Deudores (Cuentas por cobrar y abonos) y Seguro Médico (ARS)
 *  - Reportes de Ventas (Venta de Hoy, Venta del Mes, Total del Periodo, Ticket Promedio, Filtros Hoy/Este mes/Todo y Gráficos)
 */

const sysState = {
  promotionalKits: [],
  pharmacies: [],
  authenticatedPharmacy: null,
  sessionToken: null,
  activeTab: 'pos',
  products: [],
  posCart: [],
  transactions: [],
  prescriptions: [],
  staff: [],
  debtors: [],
  metrics: null,
  expiryFilter: 'TODOS',
  salesHistoryPeriod: 'HOY',
  appRequestsFilter: 'TODAS',
  prescriptionsFilter: 'TODAS',
  inventoryFilterPill: 'TODOS',
  inventorySearchQuery: '',
  debtorsFilter: 'TODOS',
  debtorsSearchQuery: '',
  selectedDebtorForPay: null,
  whatsappLogs: [],
  activeReviewOrderId: null,
  charts: {
    daily: null,
    monthly: null,
  },
};
window.sysState = sysState;
try {
  Object.defineProperty(window, 'posCart', {
    get() { return sysState.posCart; },
    set(v) { sysState.posCart = v; },
    configurable: true
  });
} catch(e) {}

/* =========================================================================
   ESTADO MULTI-VENTANA Y NAVEGACIÓN HISTORIAL DEL SISTEMA POS
   ========================================================================= */
// Helper global para adjuntar automáticamente el token JWT ROL_ADMIN_CAJA
const origFetchSystem = window.fetch;
window.fetch = function(input, init = {}) {
  const token = (window.sysState && window.sysState.sessionToken) 
    ? window.sysState.sessionToken 
    : (function() {
        try {
          const auth = JSON.parse(sessionStorage.getItem('davalsi_sys_auth') || '{}');
          return auth.token || '';
        } catch(e) { return ''; }
      })();

  if (token) {
    init.headers = init.headers || {};
    if (init.headers instanceof Headers) {
      if (!init.headers.has('Authorization')) init.headers.set('Authorization', 'Bearer ' + token);
    } else if (Array.isArray(init.headers)) {
      init.headers.push(['Authorization', 'Bearer ' + token]);
    } else {
      if (!init.headers['Authorization']) init.headers['Authorization'] = 'Bearer ' + token;
    }
  }
  const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
  const isLoginReq = urlStr.includes('/api/pharmacies/auth') || urlStr.includes('/api/pharmacies/login') || urlStr.includes('/api/auth/login');

  return origFetchSystem.apply(this, [input, init]).then((response) => {
    if (
      response &&
      response.status === 401 &&
      !isLoginReq &&
      window.sysState &&
      window.sysState.sessionToken &&
      window.sysState.authenticatedPharmacy &&
      !window._handlingSysSessionExpiry
    ) {
      window._handlingSysSessionExpiry = true;
      try {
        if (typeof logoutPharmacy === 'function') {
          logoutPharmacy();
        }
        const errBox = document.getElementById('login-error-msg');
        if (errBox) {
          errBox.textContent = '🔒 Sesión expirada, vuelve a ingresar.';
          errBox.classList.remove('hidden');
        }
        if (typeof showToast === 'function') {
          showToast('🔒 Sesión expirada, vuelve a ingresar.', 'error');
        }
      } finally {
        setTimeout(() => { window._handlingSysSessionExpiry = false; }, 2500);
      }
    }
    return response;
  });
};

// Modal / Notificación para funciones futuras o en desarrollo
window.showProximamenteModal = function(featureName = 'Esta función') {
  if (typeof showToast === 'function') {
    showToast(`ℹ️ ${featureName}: Próximamente disponible en la siguiente actualización.`, 'info');
  } else {
    alert(`${featureName}: Próximamente disponible.`);
  }
};

let sysNavHistory = ['pos'];
let sysNavSuppressPush = false;

const SYS_TAB_LABELS = {
  'pos': 'Mostrador de Ventas (POS)',
  'inventario': 'Inventario & Corrección de Errores',
  'vencimientos': 'Alertas de Vencimiento (≤ 7 Meses)',
  'deudores': 'Deudores & Recordatorios WhatsApp',
  'reportes': 'Reportes de Ventas (Diario y Mensual)',
  'whatsapp': 'Medicamentos WhatsApp & Notificaciones',
  'solicitudes': 'Pedidos Online (App Móvil)',
  'recetas': 'Recetas Médicas',
  'config': 'Configuración de la Farmacia'
};

const sysReportState = {
  activeSubTab: 'diario', // 'diario', 'mensual', 'graficos', 'comparativa'
  dailyDate: new Date().toISOString().slice(0, 10),
  monthlyMonth: new Date().toISOString().slice(0, 7),
  dailyMethodFilter: 'TODOS',
  dailyChannelFilter: 'TODOS',
  dailySearchQuery: '',
  monthlyViewMode: 'days', // 'days' o 'all'
  monthlySearchQuery: '',
  dailyTransactions: [],
  monthlyTransactions: [],
  comparativeStats: null,
  comparativeWeeklyChart: null,
};

function updatePosActiveCartPills() {
  const badge = document.getElementById('sys-active-cart-badge-text');
  const pillContainer = document.getElementById('sys-pos-cart-status-pill');
  if (!badge) return;
  const count = sysState.posCart ? sysState.posCart.length : 0;
  if (count === 0) {
    badge.textContent = 'Carrito POS: Vacío';
    if (pillContainer) {
      pillContainer.className = 'flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-500 text-xs font-semibold cursor-pointer transition shadow-2xs';
    }
  } else {
    let totalRD = 0;
    sysState.posCart.forEach((item) => {
      const p = sysState.products.find((pr) => pr.id === item.product.id) || item.product;
      const price = (p.precios_presentacion && p.precios_presentacion[item.presentacion]) || p.precio_base || 0;
      totalRD += price * item.cantidad;
    });
    badge.textContent = `🛒 Carrito en curso: ${count} ítem${count > 1 ? 's' : ''} (${formatRD(totalRD)})`;
    if (pillContainer) {
      pillContainer.className = 'flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer transition shadow-xs animate-pulse-subtle';
    }
  }
}



function formatMoneyRD(val) {
  const num = Number(val || 0);
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatRD(amount) {
  const num = Number(amount || 0);
  return `RD$ ${num.toLocaleString('es-DO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  const bg =
    type === 'error'
      ? 'bg-rose-600 text-white'
      : 'bg-slate-900 text-white border border-teal-500/40';
  el.className = `pointer-events-auto px-4 py-3 rounded-2xl shadow-xl text-xs font-bold flex items-center gap-2 transition ${bg}`;
  el.innerHTML = `<span>${type === 'error' ? '⚠️' : '✅'}</span><span>${message}</span>`;
  container.appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function calcMinUnits(product, presentacion, cantidad) {
  const qty = Math.max(1, parseInt(cantidad, 10) || 1);
  if (presentacion === 'CAJA') return qty * product.inventario.unidades_por_caja;
  if (presentacion === 'BLISTER') return qty * product.unidades_por_blister;
  return qty;
}

function showModal(id) {
  const el = typeof id === 'string' ? document.getElementById(id) : id;
  if (!el) return;
  el.classList.remove('hidden');
  el.classList.add('flex');
  el.style.display = 'flex';
}

function hideModal(id) {
  const el = typeof id === 'string' ? document.getElementById(id) : id;
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('flex');
  el.style.display = 'none';
}

/* =========================================================================
   AUTENTICACIÓN POR CLAVE Y GESTIÓN DE FARMACIAS
   ========================================================================= */

function handleHashNavigation() {
  const hash = (window.location.hash || '').replace('#', '').trim().toLowerCase();
  const validTabs = ['pos', 'solicitudes', 'recetas', 'inventario', 'vencimientos', 'deudores', 'reportes', 'config', 'whatsapp'];
  if (validTabs.includes(hash)) {
    switchSysTab(hash);
  }
}

async function initSistemaFarmacia() {
  await loadPharmaciesForLogin();

  // Si se solicita acceso directo como admin desde la app (ej. /pos?auto=admin o /pos?role=admin)
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('auto') === 'admin' || urlParams.get('role') === 'admin') {
    const fid = (sysState.pharmacies && sysState.pharmacies.length > 0) ? sysState.pharmacies[0].id : 1;
    await quickDirectLogin(fid, 'admin', '123456');
    handleHashNavigation();
    return;
  }

  const savedAuth = sessionStorage.getItem('davalsi_sys_auth');
  if (savedAuth) {
    try {
      const parsed = JSON.parse(savedAuth);
      if (parsed && parsed.pharmacy && parsed.token) {
        enterAuthenticatedWorkspace(parsed.pharmacy, parsed.token);
        handleHashNavigation();
        return;
      }
    } catch (e) {
      sessionStorage.removeItem('davalsi_sys_auth');
    }
  }

  // Mantener la pantalla de acceso por clave FarmaSys visible si no hay sesión activa
  const gate = document.getElementById('auth-gate-screen');
  if (gate) {
    gate.classList.remove('hidden');
    gate.style.display = 'flex';
  }
  // Formulario de login limpio (sin autocompletar contraseñas)
  if (sysState.pharmacies && sysState.pharmacies.length > 0) {
    const sel = document.getElementById('login-pharmacy-select');
    if (sel) sel.value = String(sysState.pharmacies[0].id);
  }
}

async function loadPharmaciesForLogin() {
  const res = await fetch('/api/pharmacies');
  const data = await res.json();
  if (!data.ok) return;
  sysState.pharmacies = data.pharmacies || [];
  hideFarmasysLoader();

  const sel = document.getElementById('login-pharmacy-select');

  const btnNewHdr = document.getElementById('sys-header-btn-new-pharmacy');
  if (btnNewHdr) {
    btnNewHdr.classList.remove('hidden');
  }

  if (sysState.pharmacies.length === 0) {
    if (sel) {
      sel.innerHTML = '<option value="">(Sin farmacias registradas - Registra la tuya)</option>';
    }
    const formEl = document.querySelector('#auth-gate-screen form');
    if (formEl && !document.getElementById('empty-sys-prompt')) {
      const banner = document.createElement('div');
      banner.id = 'empty-sys-prompt';
      banner.className = 'p-4 rounded-2xl bg-teal-50 border-2 border-teal-500/50 text-center space-y-2 mb-3';
      banner.innerHTML = `
        <div class="text-2xl">🏥</div>
        <p class="text-sm font-black text-teal-950">¡Bienvenido a FarmaSys!</p>
        <p class="text-xs text-slate-600">El sistema está limpio y listo para ti. Registra tu farmacia oficial o restaura un respaldo completo abajo.</p>
        <button type="button" onclick="openCreatePharmacyModal()" class="w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-black text-xs shadow transition cursor-pointer">
          ➕ Registrar Mi Farmacia
        </button>
      `;
      formEl.parentNode.insertBefore(banner, formEl);
    }
    return;
  }

  // Remove empty prompt if present
  const existingPrompt = document.getElementById('empty-sys-prompt');
  if (existingPrompt) existingPrompt.remove();

  if (sel) {
    sel.innerHTML = data.pharmacies
      .map(
        (f) => `<option value="${f.id}">${f.nombre} • ${f.ciudad_sector}</option>`
      )
      .join('');
  }
}

async function quickDirectLogin(farmaciaId, username, clave) {
  let fid = parseInt(farmaciaId, 10);
  if (!fid || isNaN(fid) || fid <= 0) {
    fid = (sysState.pharmacies && sysState.pharmacies.length > 0) ? sysState.pharmacies[0].id : 1;
  }
  let data;
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: fid, username: username || 'admin', clave_acceso: clave || '123456' }),
    });
    data = await res.json();
  } catch (err) {
    console.error('Error de red en quickDirectLogin:', err);
    showToast('Error de red al conectar con el servidor.', 'error');
    return;
  }

  if (data && data.ok) {
    try {
      enterAuthenticatedWorkspace(data.pharmacy, data.token);
      showToast(`Sesión iniciada en ${data.pharmacy.nombre || 'FarmaSys'}`);
    } catch (renderErr) {
      console.error('Error post-login:', renderErr);
      const gate = document.getElementById('auth-gate-screen');
      if (gate) { gate.classList.add('hidden'); gate.style.display = 'none'; }
    }
  } else {
    showToast(data?.error || 'Error al entrar. Clave o usuario no válido.', 'error');
  }
}

function fillDemoLogin(farmaciaId, username, clave) {
  const sel = document.getElementById('login-pharmacy-select');
  if (sel && farmaciaId) sel.value = String(farmaciaId);
  const u = document.getElementById('login-username-input');
  if (u && username) u.value = username;
  const errEl = document.getElementById('login-error-msg');
  if (errEl) errEl.classList.add('hidden');
}

async function handlePharmacyLogin(event) {
  if (event) event.preventDefault();
  const idInput = document.getElementById('login-pharmacy-identifier');
  const farmaciaIdent = (idInput ? idInput.value : '').trim();
  const uInput = document.getElementById('login-username-input');
  const pInput = document.getElementById('login-password-input');
  const username = (uInput ? uInput.value : '').trim();
  const clave = (pInput ? pInput.value : '').trim();
  const errEl = document.getElementById('login-error-msg');
  if (errEl) errEl.classList.add('hidden');

  if (!farmaciaIdent || !username || !clave) {
    if (errEl) {
      errEl.textContent = 'Ingresa el código o nombre de la farmacia, tu usuario y tu clave de acceso.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  let data;
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_identificador: farmaciaIdent, username, clave_acceso: clave }),
    });
    data = await res.json();
  } catch (netErr) {
    console.error('Error de red al conectar con el backend:', netErr);
    if (errEl) {
      errEl.textContent = 'Error de conexión: El backend en el puerto 8080 no responde o hubo un corte de red.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  if (!data || !data.ok) {
    if (errEl) {
      errEl.textContent = (data && data.error) ? data.error : 'Clave de acceso o usuario incorrecto.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  try {
    enterAuthenticatedWorkspace(data.pharmacy, data.token);
    showToast(`Sesión iniciada en ${data.pharmacy.nombre || 'FarmaSys'}`);
  } catch (renderErr) {
    console.error('Error inicializando el espacio de trabajo:', renderErr);
    const gate = document.getElementById('auth-gate-screen');
    if (gate) {
      gate.classList.add('hidden');
      gate.classList.remove('flex');
      gate.style.display = 'none';
    }
  }
}

function enterAuthenticatedWorkspace(pharmacy, token) {
  if (!pharmacy) pharmacy = { id: 1, nombre: 'Farmacia Davalsi', rol_actual: 'ADMINISTRADOR', usuario_actual: 'admin' };
  sysState.authenticatedPharmacy = pharmacy;
  sysState.sessionToken = token;
  sysState.posCart = [];
  const guestBtn = document.getElementById('sys-guest-login-btn');
  if (guestBtn) { guestBtn.classList.add('hidden'); guestBtn.classList.remove('inline-flex'); }
  try { clearSelectedPosPatient(); } catch (e) {}
  try { sessionStorage.setItem('davalsi_sys_auth', JSON.stringify({ pharmacy, token })); } catch (e) {}

  const gate = document.getElementById('auth-gate-screen');
  if (gate) {
    gate.classList.add('hidden');
    gate.classList.remove('flex');
    gate.style.display = 'none';
  }

  const phDisplayName = pharmacy.nombre || 'Farmacia';
  const phCodeTag = pharmacy.codigo ? ` (${pharmacy.codigo})` : '';
  document.title = `${phDisplayName} — FarmaSys POS`;

  const nameEl = document.getElementById('sys-header-pharmacy-name');
  if (nameEl) nameEl.textContent = `${phDisplayName}${phCodeTag}`;

  const r = (pharmacy.rol_actual || 'ADMINISTRADOR').toUpperCase();
  const roleIcon = (r === 'CAJERO' || r === 'VENDEDOR') ? '👤' : (r.includes('REGENTE') ? '🩺' : '🛡️');
  const badgeEl = document.getElementById('sys-header-user-badge');
  if (badgeEl) badgeEl.textContent = `${roleIcon} ${pharmacy.usuario_actual || pharmacy.usuario_admin || 'admin'} (${r})`;

  const subEl = document.getElementById('sys-header-pharmacy-sub');
  if (subEl) subEl.textContent = `🏥 Farmacia Activa • 📍 ${pharmacy.direccion || pharmacy.ciudad_sector || 'Sede Principal'} • Tel: ${pharmacy.telefono || pharmacy.telefono_whatsapp || ''}`;

  try { applyRolePermissions(r); } catch (e) { console.error('Error en applyRolePermissions:', e); }
  try { applyOperationalServiceFlags(pharmacy); } catch (e) { console.error('Error en applyOperationalServiceFlags:', e); }
  try { switchSysTab('pos'); } catch (e) { console.error('Error en switchSysTab:', e); }
  try { refreshPharmacyWorkspace(); } catch (e) { console.error('Error en refreshPharmacyWorkspace:', e); }
}

function applyRolePermissions(role) {
  const r = (role || 'ADMINISTRADOR').toUpperCase();
  const isVendedor = (r === 'CAJERO' || r === 'VENDEDOR');
  const isRegente = (r === 'REGENTE' || r === 'REGENTE_FARMACEUTICO');
  const isAdmin = (r === 'ADMINISTRADOR' || r === 'ROL_ADMIN_CAJA' || r === 'ADMIN' || r === 'PROPIETARIO' || r === 'GERENTE');

  // Actualizar etiqueta del botón selector rápido de roles
  const roleLabel = document.getElementById('sys-current-role-label');
  if (roleLabel) {
    if (isAdmin) roleLabel.textContent = '🛡️ Admin';
    else if (isRegente) roleLabel.textContent = '🩺 Regente';
    else roleLabel.textContent = '👤 Vendedor';
  }

  const setVis = (id, visible) => {
    const el = document.getElementById(id);
    if (el) el.style.display = visible ? '' : 'none';
  };

  // =========================================================================
  // PERMISOS POR ROL:
  // - ADMINISTRADOR: Acceso a TODO el sistema.
  // - VENDEDOR / CAJERO: SOLO puede:
  //     1) Vender medicamentos (Mostrador POS)
  //     2) Tirar el corte de venta (Cierre de Caja Cortes X / Z)
  //     3) Agregar medicamentos al sistema (Catálogo del Inventario)
  // =========================================================================

  // Acceso directo: Mostrador POS siempre visible; Pedidos WhatsApp/App oculto para vendedor
  setVis('mob-tab-pos', true);
  setVis('mob-tab-solicitudes', !isVendedor);

  // Venta y Caja: Cierre de Caja (Cortes X/Z) y Ticketera visibles para Vendedor y Admin; Deudores y Kits solo Admin/Regente
  setVis('sys-nav-caja-btn', true);
  setVis('pos-caja-btn', true);
  setVis('mob-nav-caja-btn', true);
  setVis('sys-nav-printer-btn', true);
  setVis('mob-nav-printer-btn', true);
  setVis('sys-tab-deudores', !isVendedor);
  setVis('mob-tab-deudores', !isVendedor);
  setVis('sys-tab-kits', isAdmin);

  // Inventario: Catálogo visible para agregar medicamentos; Auditoría y Pedidos a Droguería solo Admin/Regente
  setVis('sys-tab-inventario', true);
  setVis('mob-tab-inventario', true);
  setVis('sys-nav-audit-btn', !isVendedor);
  setVis('mob-nav-audit-btn', !isVendedor);
  setVis('sys-nav-restock-btn', !isVendedor);
  setVis('mob-nav-restock-btn', !isVendedor);

  // Recetas y Control: oculto para Vendedor
  setVis('sys-grp-container-clinico', !isVendedor);
  setVis('mob-grp-clinico', !isVendedor);
  setVis('sys-nav-psicotropicos-btn', isRegente || isAdmin);
  setVis('mob-nav-psicotropicos-btn', isRegente || isAdmin);

  // Clientes (Crónicos, Familia Davalsi, WhatsApp, Delivery, Quejas): oculto para Vendedor
  setVis('sys-grp-container-clientes', !isVendedor);
  setVis('mob-grp-clientes', !isVendedor);
  setVis('pn-wa-alert-btn', !isVendedor);
  setVis('sys-nav-quejas-btn', isAdmin);
  setVis('mob-nav-quejas-btn', isAdmin);

  // Reportes, Gestión, Personal y Configuración: exclusivos de Administrador
  setVis('sys-tab-reportes', isAdmin);
  setVis('mob-tab-reportes', isAdmin);
  setVis('mob-tab-reportes-direct', isAdmin);
  setVis('sys-tab-config', isAdmin);
  setVis('mob-tab-config', isAdmin);
  setVis('pn-owner-config-btn', isAdmin);
  setVis('sys-grp-container-gestion', isAdmin);
  setVis('mob-grp-gestion', isAdmin);
  setVis('sys-nav-staff-btn', isAdmin);
  setVis('mob-nav-staff-btn', isAdmin);
  setVis('sys-nav-services-btn', isAdmin);
  setVis('mob-nav-services-btn', isAdmin);
  setVis('sys-header-btn-new-pharmacy', isAdmin);

  // Configuración de Precios en el modal de edición de producto
  const priceInput = document.getElementById('edit-prod-price');
  const costInput = document.getElementById('edit-prod-real-cost');
  if (priceInput && costInput) {
    if (isAdmin) {
      priceInput.readOnly = false;
      priceInput.title = 'Modificación permitida para Administrador';
      priceInput.classList.remove('bg-slate-100', 'cursor-not-allowed');
      costInput.readOnly = false;
      costInput.title = 'Modificación permitida para Administrador';
      costInput.classList.remove('bg-slate-100', 'cursor-not-allowed');
    } else {
      priceInput.readOnly = true;
      priceInput.title = '🔒 Modificación de precio bloqueada. Exclusiva del Administrador.';
      priceInput.classList.add('bg-slate-100', 'cursor-not-allowed');
      costInput.readOnly = true;
      costInput.title = '🔒 Modificación de costo bloqueada. Exclusiva del Administrador.';
      costInput.classList.add('bg-slate-100', 'cursor-not-allowed');
    }
  }
}

function logoutPharmacy() {
  const drawer = document.getElementById('mobile-nav-drawer');
  if (drawer) {
    drawer.classList.add('hidden');
    drawer.classList.remove('flex');
  }
  sysState.authenticatedPharmacy = null;
  sysState.sessionToken = null;
  sysState.posCart = [];
    clearSelectedPosPatient();
  sessionStorage.removeItem('davalsi_sys_auth');
  document.getElementById('login-password-input').value = '';

  const gate = document.getElementById('auth-gate-screen');
  if (gate) {
    gate.classList.remove('hidden');
    gate.classList.add('flex');
    gate.style.display = 'flex';
  }

  loadPharmaciesForLogin();
}

function openCreatePharmacyModal() {
  showModal('create-pharmacy-modal');
}

function closeCreatePharmacyModal() {
  hideModal('create-pharmacy-modal');
}

async function submitCreatePharmacy(event) {
  event.preventDefault();
  const payload = {
    nombre: document.getElementById('nf-nombre').value.trim(),
    codigo: document.getElementById('nf-codigo').value.trim().toUpperCase(),
    eslogan: document.getElementById('nf-eslogan').value.trim(),
    rnc: document.getElementById('nf-rnc').value.trim(),
    ciudad_sector: document.getElementById('nf-sector').value.trim(),
    telefono_whatsapp: document.getElementById('nf-whatsapp').value.trim(),
    telefono: document.getElementById('nf-whatsapp').value.trim(),
    direccion: document.getElementById('nf-direccion').value.trim(),
    banco_cuenta: document.getElementById('nf-cuenta').value.trim(),
    usuario_admin: document.getElementById('nf-admin-user').value.trim(),
    clave_acceso: document.getElementById('nf-clave').value.trim(),
    clonar_catalogo_base: document.getElementById('nf-clonar').checked,
  };

  try {
    const res = await fetch('/api/pharmacies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'Error al registrar farmacia.', 'error');
      return;
    }

    hideModal('create-pharmacy-modal');
    await loadPharmaciesForLogin();
    enterAuthenticatedWorkspace(data.pharmacy, `DAV-NEW-${data.pharmacy.id}`);
    showToast(`Farmacia '${data.pharmacy.nombre}' creada con éxito.`);
  } catch (err) {
    showToast('Error de conexión al crear farmacia.', 'error');
  }
}

async function confirmDeleteCurrentPharmacy() {
  const f = sysState.authenticatedPharmacy;
  if (!f) return;
  if (f.rol_actual === 'VENDEDOR') {
    showToast('Solo el Administrador puede eliminar la farmacia.', 'error');
    return;
  }

  const confirmed = window.confirm(
    `⚠️ ¿Estás seguro de ELIMINAR PERMANENTEMENTE "${f.nombre}"?\n\nEsto borrará todos sus medicamentos, ventas, deudores, recetas, personal y configuración.`
  );
  if (!confirmed) return;

  const res = await fetch('/api/pharmacy/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ farmacia_id: f.id }),
  });
  const data = await res.json();
  if (!data.ok) {
    showToast(data.error || 'No se pudo eliminar la farmacia.', 'error');
    return;
  }

  showToast(`Farmacia '${data.deleted.nombre}' eliminada permanentemente.`);
  logoutPharmacy();
}

/* =========================================================================
   SUCURSALES VINCULADAS DEL MISMO DUEÑO (BASES DE DATOS INDEPENDIENTES)
   ========================================================================= */

let _branchStockTimer = null;

async function loadLinkedBranches(fid) {
  const f = sysState.authenticatedPharmacy;
  if (!f) return;
  const activeId = fid || f.id;
  try {
    const [resLinked, resAll] = await Promise.all([
      fetch(`/api/branches/linked?farmacia_id=${activeId}`),
      fetch('/api/pharmacies'),
    ]);
    const dataLinked = await resLinked.json();
    const dataAll = await resAll.json();
    const branches = (dataLinked && dataLinked.ok && Array.isArray(dataLinked.branches)) ? dataLinked.branches : [];
    const allPharmacies = (dataAll && dataAll.ok && Array.isArray(dataAll.pharmacies)) ? dataAll.pharmacies : [];
    sysState.linkedBranches = branches;
    sysState.pharmacies = allPharmacies;

    const role = String(f.rol_actual || 'ADMINISTRADOR').toUpperCase();
    const isAdmin = role !== 'VENDEDOR' && role !== 'CAJERO';

    // 1. Switcher rápido en el header (solo Admin y cuando hay >= 2 sucursales vinculadas)
    const switchWrap = document.getElementById('sys-linked-branch-switcher-wrap');
    const switchSel = document.getElementById('sys-linked-branch-select');
    if (switchWrap && switchSel) {
      if (isAdmin && branches.length > 1) {
        switchWrap.classList.remove('hidden');
        switchWrap.classList.add('flex');
        switchSel.innerHTML = '';
        branches.forEach((b) => {
          const opt = document.createElement('option');
          opt.value = String(b.id);
          opt.className = 'bg-slate-900 text-white';
          opt.textContent = b.ciudad_sector ? `${b.nombre} (${b.ciudad_sector})` : b.nombre;
          if (Number(b.id) === Number(activeId)) opt.selected = true;
          switchSel.appendChild(opt);
        });
      } else {
        switchWrap.classList.add('hidden');
        switchWrap.classList.remove('flex');
      }
    }

    // 2. Botón en POS para consultar stock en otras sucursales (Admin y Vendedor cuando hay >= 2 vinculadas)
    const stockBtn = document.getElementById('btn-pos-branch-stock');
    if (stockBtn) {
      if (branches.length > 1) {
        stockBtn.classList.remove('hidden');
        stockBtn.classList.add('inline-flex');
      } else {
        stockBtn.classList.add('hidden');
        stockBtn.classList.remove('inline-flex');
      }
    }

    // 3. Lista en Configuración -> Sucursales Vinculadas
    const listEl = document.getElementById('linked-branches-list');
    if (listEl) {
      if (branches.length <= 1) {
        listEl.innerHTML = '<p class="text-slate-500 text-xs bg-slate-50 border border-slate-200 rounded-xl p-3">Esta sucursal aún no tiene otras sucursales vinculadas. Crea una nueva sucursal o vincula una existente abajo.</p>';
      } else {
        listEl.innerHTML = '';
        branches.forEach((b) => {
          const row = document.createElement('div');
          row.className = b.is_current
            ? 'p-3 rounded-2xl bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-2'
            : 'p-3 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2';

          const info = document.createElement('div');
          info.className = 'min-w-0';
          const title = document.createElement('p');
          title.className = 'font-extrabold text-slate-900 text-xs';
          title.textContent = b.is_current ? `✅ ${b.nombre} (Sucursal actual)` : `🏢 ${b.nombre}`;
          const sub = document.createElement('p');
          sub.className = 'text-[11px] text-slate-500';
          sub.textContent = `📍 ${b.ciudad_sector || 'Sin sector'} • ${b.codigo || ''}`;
          info.appendChild(title);
          info.appendChild(sub);

          const actions = document.createElement('div');
          actions.className = 'flex items-center gap-1.5 shrink-0';
          if (!b.is_current && isAdmin) {
            const btnGo = document.createElement('button');
            btnGo.type = 'button';
            btnGo.className = 'px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-[11px] cursor-pointer';
            btnGo.textContent = '🔄 Cambiar aquí';
            btnGo.onclick = () => switchToLinkedBranch(b.id);

            const btnUnlink = document.createElement('button');
            btnUnlink.type = 'button';
            btnUnlink.className = 'px-2.5 py-1.5 rounded-xl bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-800 font-bold text-[11px] cursor-pointer';
            btnUnlink.textContent = 'Desvincular';
            btnUnlink.onclick = () => confirmUnlinkBranch(b.id, b.nombre);

            actions.appendChild(btnGo);
            actions.appendChild(btnUnlink);
          }

          row.appendChild(info);
          row.appendChild(actions);
          listEl.appendChild(row);
        });
      }
    }

    // 4. Poblar selector de "Vincular Otra Farmacia Mia Ya Creada"
    const linkSel = document.getElementById('lb-link-target-select');
    if (linkSel) {
      const linkedIds = new Set(branches.map((b) => Number(b.id)));
      const candidates = allPharmacies.filter((p) => !linkedIds.has(Number(p.id)));
      linkSel.innerHTML = '';
      if (!candidates.length) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = '(No hay otras farmacias sin vincular)';
        linkSel.appendChild(opt);
      } else {
        candidates.forEach((p) => {
          const opt = document.createElement('option');
          opt.value = String(p.id);
          opt.textContent = p.ciudad_sector ? `${p.nombre} • ${p.ciudad_sector}` : p.nombre;
          linkSel.appendChild(opt);
        });
      }
    }
  } catch (err) {
    console.warn('Error cargando sucursales vinculadas:', err);
  }
}

async function switchToLinkedBranch(targetVal) {
  const f = sysState.authenticatedPharmacy;
  const targetId = parseInt(targetVal, 10);
  if (!f || !targetId || Number(targetId) === Number(f.id)) return;
  try {
    const res = await fetch('/api/branches/switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: f.id, target_farmacia_id: targetId }),
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'No se pudo cambiar de sucursal.', 'error');
      await loadLinkedBranches(f.id);
      return;
    }
    enterAuthenticatedWorkspace(data.pharmacy, data.token);
    showToast(`🏢 Cambiaste a ${data.pharmacy.nombre} (${data.pharmacy.ciudad_sector || 'Sucursal'}) sin volver a iniciar sesión.`);
  } catch (err) {
    showToast('Error de conexión al cambiar de sucursal.', 'error');
  }
}

async function submitCreateLinkedBranch(event) {
  if (event) event.preventDefault();
  const f = sysState.authenticatedPharmacy;
  if (!f) return;

  const nombre = (document.getElementById('lb-new-name')?.value || '').trim();
  const sector = (document.getElementById('lb-new-sector')?.value || '').trim();
  const direccion = (document.getElementById('lb-new-address')?.value || '').trim() || sector;
  const telefono = (document.getElementById('lb-new-phone')?.value || '').trim();
  const username = (document.getElementById('lb-new-user')?.value || '').trim();
  const clave = (document.getElementById('lb-new-pass')?.value || '').trim();

  if (!nombre || !sector || !username || !clave) {
    showToast('Completa nombre, sector, usuario y clave de la nueva sucursal.', 'error');
    return;
  }

  try {
    const res = await fetch('/api/branches/create-linked', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: f.id,
        nombre: nombre,
        ciudad_sector: sector,
        direccion: direccion,
        telefono: telefono || '809-555-0000',
        telefono_whatsapp: (telefono || '18095550000').replace(/\D/g, ''),
        usuario_admin: username,
        clave_acceso: clave,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'No se pudo crear la sucursal vinculada.', 'error');
      return;
    }
    ['lb-new-name', 'lb-new-sector', 'lb-new-address', 'lb-new-phone', 'lb-new-user', 'lb-new-pass'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    const det = document.getElementById('details-create-linked-branch');
    if (det) det.open = false;
    showToast(`✅ Sucursal "${nombre}" creada con base de datos propia y vinculada a tu cuenta.`);
    await loadLinkedBranches(f.id);
  } catch (err) {
    showToast('Error de conexión al crear sucursal vinculada.', 'error');
  }
}

async function submitLinkExistingBranch(event) {
  if (event) event.preventDefault();
  const f = sysState.authenticatedPharmacy;
  if (!f) return;
  const targetId = parseInt(document.getElementById('lb-link-target-select')?.value || '0', 10);
  const targetUser = (document.getElementById('lb-link-user')?.value || '').trim();
  const targetPass = (document.getElementById('lb-link-pass')?.value || '').trim();

  if (!targetId || !targetUser || !targetPass) {
    showToast('Selecciona la otra sucursal e ingresa su usuario y clave de Administrador.', 'error');
    return;
  }

  try {
    const res = await fetch('/api/branches/link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: f.id,
        target_farmacia_id: targetId,
        target_username: targetUser,
        target_clave_acceso: targetPass,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'Credenciales incorrectas o no se pudo vincular.', 'error');
      return;
    }
    const uEl = document.getElementById('lb-link-user');
    const pEl = document.getElementById('lb-link-pass');
    if (uEl) uEl.value = '';
    if (pEl) pEl.value = '';
    const det = document.getElementById('details-link-existing-branch');
    if (det) det.open = false;
    showToast(`🔗 Sucursal "${data.linked_branch?.nombre || ''}" vinculada correctamente.`);
    await loadLinkedBranches(f.id);
  } catch (err) {
    showToast('Error de conexión al vincular sucursal.', 'error');
  }
}

async function confirmUnlinkBranch(targetId, targetName) {
  const f = sysState.authenticatedPharmacy;
  if (!f) return;
  if (!window.confirm(`¿Desvincular "${targetName}" de tu grupo de sucursales?\n\nNingún dato ni medicamento se borrará; simplemente volverá a requerir inicio de sesión independiente.`)) {
    return;
  }
  try {
    const res = await fetch('/api/branches/unlink', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: f.id, target_farmacia_id: Number(targetId) }),
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'No se pudo desvincular.', 'error');
      return;
    }
    showToast(`Sucursal "${targetName}" desvinculada.`);
    await loadLinkedBranches(f.id);
  } catch (err) {
    showToast('Error de conexión al desvincular sucursal.', 'error');
  }
}

function openBranchStockModal(initialQuery = '') {
  const inp = document.getElementById('branch-stock-query');
  if (inp) {
    const posSearch = document.getElementById('pos-barcode-input')?.value?.trim() || '';
    inp.value = initialQuery || posSearch || '';
  }
  showModal('branch-stock-modal');
  runBranchStockSearch();
  setTimeout(() => inp?.focus(), 80);
}

function closeBranchStockModal() {
  hideModal('branch-stock-modal');
}

function runBranchStockSearch() {
  clearTimeout(_branchStockTimer);
  _branchStockTimer = setTimeout(_executeBranchStockSearch, 150);
}

async function _executeBranchStockSearch() {
  const f = sysState.authenticatedPharmacy;
  const container = document.getElementById('branch-stock-results');
  if (!f || !container) return;
  const q = (document.getElementById('branch-stock-query')?.value || '').trim();

  container.innerHTML = '<p class="text-center text-slate-400 py-6">Consultando stock en tus otras sucursales...</p>';
  try {
    const res = await fetch(`/api/branches/stock-check?farmacia_id=${f.id}&q=${encodeURIComponent(q)}`);
    const data = await res.json();
    if (!data.ok) {
      container.innerHTML = `<p class="text-center text-rose-600 py-6 font-bold">${data.error || 'No se pudo consultar.'}</p>`;
      return;
    }
    const list = data.branches || [];
    if (!list.length) {
      container.innerHTML = '<p class="text-center text-slate-500 py-6">No tienes otras sucursales vinculadas. Vincula tus sucursales en <strong>Configuración → Sucursales Vinculadas</strong>.</p>';
      return;
    }

    container.innerHTML = '';
    list.forEach((b) => {
      const card = document.createElement('div');
      card.className = 'rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden';

      const hdr = document.createElement('div');
      hdr.className = 'px-4 py-2.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2';
      const titleDiv = document.createElement('div');
      const hTitle = document.createElement('p');
      hTitle.className = 'font-extrabold text-xs';
      hTitle.textContent = `🏢 ${b.nombre} • 📍 ${b.ciudad_sector || 'Sin sector'}`;
      const hSub = document.createElement('p');
      hSub.className = 'text-[10px] text-teal-300';
      hSub.textContent = b.telefono ? `📞 ${b.telefono}` : 'Base de datos independiente';
      titleDiv.appendChild(hTitle);
      titleDiv.appendChild(hSub);
      hdr.appendChild(titleDiv);

      const waDigits = String(b.telefono_whatsapp || b.telefono || '').replace(/\D/g, '');
      if (waDigits) {
        const waBtn = document.createElement('a');
        const msg = encodeURIComponent(`Hola ${b.nombre}, desde ${f.nombre} consultamos disponibilidad de: ${q || 'un medicamento'}. ¿Nos lo pueden reservar?`);
        waBtn.href = `https://wa.me/${waDigits}?text=${msg}`;
        waBtn.target = '_blank';
        waBtn.className = 'px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[10px]';
        waBtn.textContent = '💬 Pedir por WhatsApp';
        hdr.appendChild(waBtn);
      }
      card.appendChild(hdr);

      const body = document.createElement('div');
      body.className = 'p-3 space-y-2';
      if (!b.matches || !b.matches.length) {
        const empty = document.createElement('p');
        empty.className = 'text-slate-400 text-center py-2 text-[11px]';
        empty.textContent = q
          ? `Sin existencias disponibles para "${q}" en esta sucursal.`
          : 'Sin medicamentos con stock disponible en esta sucursal.';
        body.appendChild(empty);
      } else {
        b.matches.forEach((m) => {
          const item = document.createElement('div');
          item.className = 'p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2';
          const left = document.createElement('div');
          left.className = 'min-w-0';
          const mName = document.createElement('p');
          mName.className = 'font-extrabold text-slate-900 text-xs truncate';
          mName.textContent = `${m.nombre_comercial}${m.concentracion ? ' ' + m.concentracion : ''} (${m.unidad_minima_nombre})`;
          const mSub = document.createElement('p');
          mSub.className = 'text-[11px] text-slate-500 truncate';
          mSub.textContent = `${m.principio_activo || ''} • 📍 ${m.ubicacion_anaquel || 'Anaquel'}`;
          left.appendChild(mName);
          left.appendChild(mSub);

          const right = document.createElement('div');
          right.className = 'text-right shrink-0';
          const stkBadge = document.createElement('span');
          stkBadge.className = 'inline-block px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-black text-[11px]';
          stkBadge.textContent = `📦 ${m.stock_total_unidades} u.${m.cajas_disponibles > 0 ? ' (' + m.cajas_disponibles + ' cj)' : ''}`;
          const priceEl = document.createElement('p');
          priceEl.className = 'text-[11px] font-bold text-slate-700 mt-0.5';
          priceEl.textContent = formatRD(m.precio_base);
          right.appendChild(stkBadge);
          right.appendChild(priceEl);

          item.appendChild(left);
          item.appendChild(right);
          body.appendChild(item);
        });
      }
      card.appendChild(body);
      container.appendChild(card);
    });
  } catch (err) {
    container.innerHTML = '<p class="text-center text-rose-600 py-6 font-bold">Error de conexión al consultar otras sucursales.</p>';
  }
}

window.loadLinkedBranches = loadLinkedBranches;
window.switchToLinkedBranch = switchToLinkedBranch;
window.submitCreateLinkedBranch = submitCreateLinkedBranch;
window.submitLinkExistingBranch = submitLinkExistingBranch;
window.confirmUnlinkBranch = confirmUnlinkBranch;
window.openBranchStockModal = openBranchStockModal;
window.closeBranchStockModal = closeBranchStockModal;
window.runBranchStockSearch = runBranchStockSearch;

/* =========================================================================
   NAVEGACIÓN DE MÓDULOS Y CARGA DE DATOS DE LA FARMACIA AUTENTICADA
   ========================================================================= */

function updateSysWindowHeaders(tab) {
  const labelEl = document.getElementById('sys-window-current-label');
  if (labelEl) {
    labelEl.textContent = SYS_TAB_LABELS[tab] || tab.toUpperCase();
  }

  // Actualizar botón de Atrás
  const backBtn = document.getElementById('sys-nav-btn-back');
  if (backBtn) {
    if (sysNavHistory.length > 1) {
      const prevTab = sysNavHistory[sysNavHistory.length - 2];
      backBtn.title = `Regresar a ${SYS_TAB_LABELS[prevTab] || prevTab} (Alt + ←)`;
      backBtn.classList.remove('opacity-50');
    } else {
      backBtn.title = 'Regresar al Mostrador (POS)';
    }
  }

  // Ocultar botón 'Volver al Mostrador' si ya estamos en POS
  const toPosBtn = document.getElementById('sys-nav-btn-to-pos');
  if (toPosBtn) {
    if (tab === 'pos') {
      toPosBtn.classList.add('hidden');
    } else {
      toPosBtn.classList.remove('hidden');
    }
  }

  // Actualizar píldoras rápidas del toolbar
  const pills = ['pos', 'inventario', 'vencimientos', 'deudores', 'reportes', 'whatsapp'];
  pills.forEach((p) => {
    const pillBtn = document.getElementById(`sys-winpill-${p}`);
    if (pillBtn) {
      if (p === tab) {
        pillBtn.className = 'px-2.5 py-1 rounded-lg text-[11px] font-extrabold text-teal-950 bg-teal-100 shadow-2xs transition';
      } else {
        pillBtn.className = 'px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 hover:text-slate-900 transition';
      }
    }
  });

  updatePosActiveCartPills();
}

function switchSysTab(tab, pushToHistory = true) {
  const auth = sysState.authenticatedPharmacy || {};
  const role = (auth.rol_actual || auth.role || 'ADMINISTRADOR').toUpperCase();
  const isVendedor = (role === 'CAJERO' || role === 'VENDEDOR');
  const isAdmin = (role === 'ADMINISTRADOR' || role === 'ROL_ADMIN_CAJA' || role === 'ADMIN' || role === 'PROPIETARIO' || role === 'GERENTE');

  if (isVendedor && !['pos', 'inventario'].includes(tab)) {
    showToast('🔒 Acceso restringido: tu cuenta de Vendedor solo permite vender medicamentos, tirar corte de venta y agregar medicamentos.', 'error');
    tab = 'pos';
  } else if (!isAdmin && (tab === 'config' || tab === 'reportes')) {
    showToast('🔒 Acceso restringido: esta sección es exclusiva del Administrador.', 'error');
    tab = 'pos';
  }

  sysState.activeTab = tab;

  if (pushToHistory && !sysNavSuppressPush) {
    if (sysNavHistory[sysNavHistory.length - 1] !== tab) {
      sysNavHistory.push(tab);
      try {
        window.history.pushState({ tab: tab }, '', '#' + tab);
      } catch (e) {}
    }
  }

  updateSysWindowHeaders(tab);

  closeAllSysDropdowns();
  const allTabs = ['pos', 'solicitudes', 'recetas', 'inventario', 'vencimientos', 'deudores', 'reportes', 'config', 'whatsapp', 'cronicos', 'planes', 'kits'];
  allTabs.forEach((t) => {
    const view = document.getElementById(`view-${t}`);
    const btn = document.getElementById(`sys-tab-${t}`);
    const mobBtn = document.getElementById(`mob-tab-${t}`);
    if (view) {
      if (t === tab) {
        view.classList.remove('hidden');
        view.style.display = 'block';
      } else {
        view.classList.add('hidden');
        view.style.display = 'none';
      }
    }
    if (btn) {
      if (t === tab) {
        btn.classList.add('bg-teal-600/30', 'text-teal-300');
        btn.classList.remove('text-slate-200');
      } else {
        btn.classList.remove('bg-teal-600/30', 'text-teal-300');
        btn.classList.add('text-slate-200');
      }
    }
    if (mobBtn) {
      if (t === tab) {
        mobBtn.classList.add('bg-teal-600/30', 'text-teal-300');
        mobBtn.classList.remove('text-slate-200');
      } else {
        mobBtn.classList.remove('bg-teal-600/30', 'text-teal-300');
        mobBtn.classList.add('text-slate-200');
      }
    }
  });

  // Resaltado visual en la barra de navegación superior (Listo para Venta y WhatsApp en Primera Instancia)
  const posBtn = document.getElementById('sys-nav-pos-btn');
  const pedidosBtn = document.getElementById('sys-nav-pedidos-btn');
  const masterGrpBtn = document.getElementById('sys-grp-btn-master');

  if (posBtn) {
    if (tab === 'pos') {
      posBtn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 bg-teal-600 text-white shadow-md shadow-teal-700/30 cursor-pointer';
    } else {
      posBtn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 text-slate-300 hover:text-white hover:bg-slate-700/60 cursor-pointer';
    }
  }

  if (pedidosBtn) {
    if (tab === 'solicitudes') {
      pedidosBtn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 bg-teal-600 text-white shadow-md shadow-teal-700/30 cursor-pointer';
    } else {
      pedidosBtn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-2 text-slate-300 hover:text-white hover:bg-slate-700/60 cursor-pointer';
    }
  }

  if (masterGrpBtn) {
    const isMasterTab = !['pos', 'solicitudes'].includes(tab);
    if (isMasterTab) {
      masterGrpBtn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 bg-teal-600 text-white shadow-md shadow-teal-700/30 cursor-pointer border border-teal-500';
    } else {
      masterGrpBtn.className = 'px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 text-slate-300 hover:text-white hover:bg-slate-700/60 cursor-pointer border border-slate-600/60';
    }
  }

  // Resaltar el grupo desplegable que contiene la vista activa
  const TAB_TO_GROUP = {
    deudores: 'ventas', kits: 'ventas',
    inventario: 'inventario', vencimientos: 'inventario',
    recetas: 'clinico',
    cronicos: 'clientes', planes: 'clientes', whatsapp: 'clientes',
    reportes: 'gestion', config: 'gestion',
  };
  const activeGroup = TAB_TO_GROUP[tab] || null;
  ['ventas', 'inventario', 'clinico', 'clientes', 'gestion'].forEach((g) => {
    const gb = document.getElementById(`sys-grp-btn-${g}`);
    if (!gb) return;
    gb.className = (g === activeGroup)
      ? 'px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 bg-teal-600 text-white shadow-md shadow-teal-700/30 cursor-pointer border border-teal-500'
      : 'px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 text-slate-300 hover:text-white hover:bg-slate-700/60 cursor-pointer border border-slate-600/60';
  });

  if (tab === 'cronicos') {
    loadChronicPatients();
  } else if (tab === 'planes') {
    loadFrequentPlans();
  } else if (tab === 'reportes') {
    initSalesReportsView();
    loadProfitabilityReport();
  } else if (tab === 'whatsapp') {
    loadSysWhatsAppLogs();
  } else if (tab === 'config') {
    loadSysStaff();
    loadSysWhatsAppLogs();
  } else if (tab === 'pos') {
    setTimeout(() => {
      const barcodeInp = document.getElementById('pos-barcode-input');
      if (barcodeInp) barcodeInp.focus();
    }, 100);
  }

  refreshPharmacyWorkspace();
}

function goSysBack() {
  if (sysNavHistory.length > 1) {
    sysNavHistory.pop(); // Remove current
    const prevTab = sysNavHistory.pop(); // Get previous
    switchSysTab(prevTab, true);
  } else {
    switchSysTab('pos', true);
  }
}

// Navegación por historial del navegador (Atrás / Adelante) y gestos móviles
window.addEventListener('popstate', (e) => {
  if (e.state && e.state.tab) {
    sysNavSuppressPush = true;
    switchSysTab(e.state.tab, false);
    sysNavSuppressPush = false;
  } else if (window.location.hash) {
    const hashTab = window.location.hash.replace('#', '');
    if (hashTab && SYS_TAB_LABELS[hashTab]) {
      sysNavSuppressPush = true;
      switchSysTab(hashTab, false);
      sysNavSuppressPush = false;
    }
  }
});

// Atajo global: Alt + Flecha Izquierda para volver atrás
window.addEventListener('keydown', (e) => {
  if (e.altKey && e.key === 'ArrowLeft') {
    e.preventDefault();
    goSysBack();
  }
});


function toggleMobileNavDrawer() {
  const drawer = document.getElementById('mobile-nav-drawer');
  if (!drawer) return;
  if (drawer.classList.contains('hidden') || drawer.style.display === 'none') {
    drawer.classList.remove('hidden');
    drawer.classList.add('flex');
    drawer.style.display = 'flex';
  } else {
    drawer.classList.add('hidden');
    drawer.classList.remove('flex');
    drawer.style.display = 'none';
  }
}

async function refreshPharmacyWorkspace() {
  if (!sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id;
  await Promise.all([
    loadSysProducts(fid),
    loadSysDashboardAndReports(fid),
    loadSysTransactions(fid),
    loadSysPrescriptions(fid),
    loadSysStaff(fid),
    loadSysDebtors(fid),
    loadSysWhatsAppLogs(fid),
    loadAndRenderComparativeStats(fid),
    loadPromotionalKits(fid),
    loadLinkedBranches(fid),
  ]);
}

async function loadSysProducts(fid) {
  const id = fid || sysState.authenticatedPharmacy.id;
  const res = await fetch(`/api/products?farmacia_id=${id}`);
  const data = await res.json();
  if (data.ok) {
    sysState.products = data.products;
    if (data.pharmacy_config) {
      applyOperationalServiceFlags(data.pharmacy_config);
    }
    renderPosQuickBarcodes();
    renderPosCart();
    renderInventoryTable();
    renderExpiryTable();
  }
}

async function loadSysDashboardAndReports(fid) {
  const id = fid || sysState.authenticatedPharmacy.id;
  const res = await fetch(`/api/dashboard?farmacia_id=${id}`);
  const data = await res.json();
  if (!data.ok) return;
  const m = data.metrics;
  sysState.metrics = m;

  // Badges de alerta
  const bRx = document.getElementById('badge-sys-pending-rx');
  if (m.pedidos_web_pendientes > 0) {
    bRx.textContent = m.pedidos_web_pendientes;
    bRx.classList.remove('hidden');
  } else bRx.classList.add('hidden');

  const bLow = document.getElementById('badge-sys-low-stock');
  if (bLow) {
    if (m.alertas_stock_bajo_count > 0) {
      bLow.textContent = m.alertas_stock_bajo_count;
      bLow.classList.remove('hidden');
    } else bLow.classList.add('hidden');
  }

  const bExp = document.getElementById('badge-sys-expiry');
  if (bExp) {
    if (m.vencimientos && m.vencimientos.total_alertas_vencimiento > 0) {
      bExp.textContent = m.vencimientos.total_alertas_vencimiento;
      bExp.classList.remove('hidden');
    } else bExp.classList.add('hidden');
  }

  const bDeb = document.getElementById('badge-sys-debtors');
  if (bDeb) {
    if (m.deudores_pendientes_count > 0) {
      bDeb.textContent = m.deudores_pendientes_count;
      bDeb.classList.remove('hidden');
    } else bDeb.classList.add('hidden');
  }

  // KPIs de Vencimiento
  
  const bannerAlerts = document.getElementById('pos-banner-alerts-summary');
  if (bannerAlerts && m) {
    const totalAlerts = (m.alertas_stock_bajo_count || 0) + (m.vencimientos?.total_alertas_vencimiento || 0) + (m.deudores_pendientes_count || 0) + (m.pedidos_web_pendientes || 0);
    bannerAlerts.textContent = `${totalAlerts} alertas pendientes`;
    const masterBadge = document.getElementById('badge-master-menu');
    if (masterBadge) {
      if (totalAlerts > 0) {
        masterBadge.textContent = totalAlerts;
        masterBadge.classList.remove('hidden');
      } else {
        masterBadge.classList.add('hidden');
      }
    }
  }
  const _setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  _setTxt('exp-kpi-vencidos', `${(m.vencimientos && m.vencimientos.vencidos_count) || 0} lote(s)`);
  _setTxt('exp-kpi-criticos', `${(m.vencimientos && m.vencimientos.criticos_30d_count) || 0} lote(s)`);
  _setTxt('exp-kpi-preventivos', `${(m.vencimientos && m.vencimientos.preventivos_90d_count) || 0} lote(s)`);
  _setTxt('exp-kpi-total', `${m.total_productos_catalogo || 0} total`);

  _setTxt('rep-kpi-today', formatRD(m.ventas_hoy_rd));
  _setTxt('rep-kpi-today-cnt', `${m.ventas_hoy_count || 0} transacciones`);

  _setTxt('rep-kpi-month', formatRD(m.ventas_mes_actual_rd));
  _setTxt('rep-kpi-month-cnt', `${m.ventas_mes_actual_count || 0} transacciones`);

  renderSalesReportsAndCharts(m);
}

/* =========================================================================
   1. POS DE MOSTRADOR, SEGURO MÉDICO (ARS) Y RECIBO IMPRIMIBLE
   ========================================================================= */

sysState.posActiveCategory = 'TODOS';

function filterPosQuickCategory(cat) {
  sysState.posActiveCategory = cat || 'TODOS';
  const cats = ['TODOS', 'CUIDADO', 'LIMAS', 'MEDICAMENTOS', 'HIGIENE'];
  cats.forEach((c) => {
    const btn = document.getElementById(`pos-cat-${c}`);
    if (btn) {
      if (c === sysState.posActiveCategory) {
        btn.className = 'px-2.5 py-1 rounded-lg font-extrabold bg-teal-700 text-white shadow-xs';
      } else {
        btn.className = 'px-2 py-1 rounded-lg font-bold bg-slate-100 hover:bg-slate-200 text-slate-700';
      }
    }
  });
  renderPosQuickBarcodes();
}

function renderPosQuickBarcodes() {
  const wrap = document.getElementById('pos-quick-barcodes');
  if (!wrap) return;
  const filterCat = sysState.posActiveCategory || 'TODOS';
  let list = (sysState.products || []).filter((p) => !p.vencimiento.vencido);

  if (filterCat === 'CUIDADO') {
    list = list.filter((p) => {
      const c = (p.categoria || '').toLowerCase();
      const n = (p.nombre_comercial || '').toLowerCase();
      return c.includes('cuidado') || c.includes('desodorante') || n.includes('desodorante') || c.includes('belleza');
    });
  } else if (filterCat === 'LIMAS') {
    list = list.filter((p) => {
      const c = (p.categoria || '').toLowerCase();
      const n = (p.nombre_comercial || '').toLowerCase();
      return c.includes('lima') || c.includes('manicura') || n.includes('lima');
    });
  } else if (filterCat === 'MEDICAMENTOS') {
    list = list.filter((p) => !p.es_mercancia && (p.unidades_por_blister > 1 || ['Analgésicos', 'Antibióticos', 'Gastrointestinal', 'Cardiovascular', 'Antialérgicos'].some((x) => (p.categoria || '').includes(x))));
  } else if (filterCat === 'HIGIENE') {
    list = list.filter((p) => {
      const c = (p.categoria || '').toLowerCase();
      const n = (p.nombre_comercial || '').toLowerCase();
      return c.includes('higiene') || c.includes('curacion') || c.includes('médico') || n.includes('cepillo') || n.includes('curitas') || n.includes('alcohol');
    });
  }

  if (!list.length) {
    wrap.innerHTML = `<span class="text-xs text-slate-400 italic py-1">No hay productos en esta categoría.</span>`;
    return;
  }

  wrap.innerHTML = list
    .map(
      (p) => `
      <button
        type="button"
        onclick="quickScanPosProduct('${p.codigo_barras}')"
        title="${p.nombre_comercial} (Stock: ${p.inventario.stock_total_unidades}u | RD$ ${p.precio_base} | Ubic: ${p.ubicacion_anaquel || 'A-01'})"
        class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 border border-slate-300 text-[11px] font-medium flex items-center gap-1.5 transition hover:border-teal-400"
      >
        <span class="font-mono font-bold text-teal-700">${p.codigo_barras}</span>
        <span class="truncate max-w-[130px] font-semibold">${p.nombre_comercial}</span>
        <span class="text-[10px] text-slate-500 font-mono">(${p.inventario.stock_total_unidades}u)</span>
      </button>
    `
    )
    .join('');
}

function quickScanPosProduct(barcode) {
  document.getElementById('pos-barcode-input').value = barcode;
  handlePosBarcodeSubmit(new Event('submit'));
}

/* =========================================================================
   BÚSQUEDA EN TIEMPO REAL CON MENÚ FLOTANTE Y REGISTRO DIRECTO AL POS
   ========================================================================= */

// Estado global para navegación con teclado en el buscador POS
let posSearchHighlightedIndex = -1;
let posCurrentMatches = [];

function handlePosSearchInput(val) {
  const dropdown = document.getElementById('pos-search-dropdown');
  if (!dropdown) return;
  const q = (val || '').trim().toLowerCase();
  posSearchHighlightedIndex = -1;
  posCurrentMatches = [];

  if (!q || q.length < 1) {
    dropdown.classList.add('hidden');
    dropdown.innerHTML = '';
    return;
  }

  const normText = (s) =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  const qNorm = normText(q);

  const matches = (sysState.products || []).filter((p) => {
    const name = normText(p.nombre_comercial);
    const active = normText(p.principio_activo);
    const barcode = normText(p.codigo_barras);
    // Búsqueda estricta: solo productos cuyo nombre, principio activo o código empiece con las letras escritas
    return (
      name.startsWith(qNorm) ||
      active.startsWith(qNorm) ||
      barcode.startsWith(qNorm)
    );
  });

  if (!matches.length) {
    const hasLinked = (sysState.linkedBranches || []).length > 1;
    dropdown.innerHTML = `
      <div class="p-4 text-center text-xs text-slate-500 font-medium">
        No se encontró ningún medicamento o mercancía con "<strong>${q}</strong>".
        <div class="mt-2.5 flex flex-wrap items-center justify-center gap-2">
          ${
            hasLinked
              ? `<button type="button" onclick="openBranchStockModal('${escapeQuote(q)}')" class="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-xs cursor-pointer">
                  🏪 Buscar "${q}" en otra sucursal
                </button>`
              : ''
          }
          <button type="button" onclick="openNewProductModal()" class="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs shadow-xs cursor-pointer">
            ➕ Registrar "${q}" en el Sistema
          </button>
        </div>
      </div>
    `;
    dropdown.classList.remove('hidden');
    return;
  }

  // Ordenamiento FEFO (First Expired, First Out): disponibles primero y fecha de vencimiento más próxima arriba
  matches.sort((a, b) => {
    const aExp = (a.vencimiento && a.vencimiento.vencido) ? 1 : 0;
    const bExp = (b.vencimiento && b.vencimiento.vencido) ? 1 : 0;
    if (aExp !== bExp) return aExp - bExp;
    const aStock = (a.inventario && a.inventario.stock_total_unidades > 0) ? 0 : 1;
    const bStock = (b.inventario && b.inventario.stock_total_unidades > 0) ? 0 : 1;
    if (aStock !== bStock) return aStock - bStock;
    const da = (a.fecha_vencimiento || '9999-12-31');
    const db = (b.fecha_vencimiento || '9999-12-31');
    return da.localeCompare(db);
  });

  posCurrentMatches = matches.slice(0, 10);

  // Selector externo de presentación activo en la pantalla principal
  const extPresSelect = document.getElementById('pos-scan-presentation');
  const currentExternalPres = extPresSelect ? extPresSelect.value : 'UNIDAD';

  dropdown.innerHTML = posCurrentMatches
    .map((p, idx) => {
      // 1. Nombre del Fármaco
      const nombre = p.nombre_comercial || 'Medicamento Sin Nombre';

      // 2. Dosis y Presentación (ej. "500 mg - Tableta" o "250 mg/5 ml - Jarabe")
      let dosisPres = p.dosis_presentacion;
      if (!dosisPres) {
        const conc = (p.concentracion || '').trim();
        const forma = (p.forma_farmaceutica || p.unidad_minima_nombre || 'Tableta').trim();
        if (conc && forma) dosisPres = `${conc} - ${forma}`;
        else if (conc) dosisPres = conc;
        else if (forma) dosisPres = forma;
        else dosisPres = 'Estándar';
      }

      // 3. Ubicación en Farmacia (Anaquel B-2 / Tramo 3)
      const ubicacionRaw = (p.ubicacion_anaquel || 'A-01').trim();
      const ubicacion = ubicacionRaw.toLowerCase().startsWith('anaquel')
        ? ubicacionRaw
        : `Anaquel ${ubicacionRaw}`;

      // 4. Precio de Venta (calculado según presentación o precio base)
      let precioVenta = p.precio_base || 0;
      if (p.precios_presentacion && p.precios_presentacion[currentExternalPres]) {
        precioVenta = p.precios_presentacion[currentExternalPres];
      }

      const isExpired = p.vencimiento && p.vencimiento.vencido;
      const isLowStock = p.inventario && p.inventario.alerta_stock_bajo;
      const stock = p.inventario ? p.inventario.stock_total_unidades : 0;

      return `
        <div
          id="pos-search-item-${idx}"
          class="pos-search-result-row p-3 hover:bg-teal-50/70 border-b border-slate-100 last:border-b-0 cursor-pointer transition flex items-center justify-between gap-3 group"
          onclick="selectProductFromSearch(${p.id})"
          data-product-id="${p.id}"
          title="Clic para despachar ${nombre} (${currentExternalPres})"
        >
          <!-- Datos Esenciales Izquierda: Nombre, Dosis y Ubicación -->
          <div class="flex-1 min-w-0 pr-2">
            <div class="flex items-center gap-2 flex-wrap">
              <!-- a) Nombre del Fármaco (destacado en negrita y con estilo de enlace interactivo) -->
              <span class="font-extrabold text-teal-800 group-hover:text-teal-900 group-hover:underline text-sm tracking-tight cursor-pointer">
                ${nombre}
              </span>

              <!-- b) Dosis y Presentación (ej. 500 mg - Tableta) -->
              <span class="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                ${dosisPres}
              </span>
            </div>

            <div class="flex items-center gap-1.5 mt-1.5 text-[11px] flex-wrap">
              <!-- c) Ubicación en Anaquel destacada -->
              <span class="inline-flex items-center gap-1 font-black text-amber-950 bg-amber-100 px-2 py-0.5 rounded-md border border-amber-300 shadow-2xs">
                <span>📍</span> <span>${ubicacion}</span>
              </span>

              <!-- d) Fecha de Vencimiento (FEFO: despachar primero lo que vence antes) -->
              ${
                isExpired
                  ? `<span class="inline-flex items-center gap-1 font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-300">⛔ Vencido (${escapeQuote(p.fecha_vencimiento || '')})</span>`
                  : (p.vencimiento && p.vencimiento.alerta_7_meses)
                  ? `<span class="inline-flex items-center gap-1 font-black text-orange-800 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-300" title="Despachar primero (FEFO)">⏳ Vence: ${escapeQuote(p.fecha_vencimiento || '')}</span>`
                  : (p.fecha_vencimiento && !String(p.fecha_vencimiento).startsWith('209'))
                  ? `<span class="inline-flex items-center gap-1 font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">📅 Vence: ${escapeQuote(p.fecha_vencimiento)}</span>`
                  : ''
              }

              <!-- e) Stock disponible -->
              ${
                stock <= 0
                  ? `<span class="font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">Sin stock</span>${
                      (sysState.linkedBranches || []).length > 1
                        ? `<button type="button" onclick="event.stopPropagation(); openBranchStockModal('${escapeQuote(p.nombre_comercial || '')}')" class="px-2 py-0.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white font-black text-[10px] cursor-pointer">🏪 Ver en otra sucursal</button>`
                        : ''
                    }`
                  : isLowStock
                  ? `<span class="font-black text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">⚠️ Stock: ${stock}</span>`
                  : `<span class="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">📦 Stock: ${stock}</span>`
              }
            </div>
          </div>

          <!-- d) Precio de Venta (Alineado a la derecha, claro y legible) -->
          <div class="text-right flex-shrink-0">
            <div class="text-sm font-black text-slate-900 group-hover:text-teal-700">
              ${formatRD(precioVenta)}
            </div>
            <div class="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              ${currentExternalPres}
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  dropdown.classList.remove('hidden');
}

// Selección directa con un clic en el nombre o fila
function selectProductFromSearch(productId) {
  const extPresSelect = document.getElementById('pos-scan-presentation');
  const currentPres = extPresSelect ? extPresSelect.value : 'UNIDAD';

  // Agregar directamente al carrito con la presentación del selector externo
  addPosItemDirect(productId, currentPres);

  // Limpiar y cerrar lista de resultados automáticamente
  const dropdown = document.getElementById('pos-search-dropdown');
  if (dropdown) {
    dropdown.classList.add('hidden');
    dropdown.innerHTML = '';
  }
  const input = document.getElementById('pos-barcode-input');
  if (input) {
    input.value = '';
  input.focus();
    input.focus();
  }
}

function handlePosSearchKeydown(event) {
  const dropdown = document.getElementById('pos-search-dropdown');
  const isDropdownOpen = dropdown && !dropdown.classList.contains('hidden');

  if (event.key === 'Escape') {
    if (dropdown) dropdown.classList.add('hidden');
    return;
  }

  // Navegación con flechas en la lista de resultados
  if (isDropdownOpen && posCurrentMatches.length > 0) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      posSearchHighlightedIndex = (posSearchHighlightedIndex + 1) % posCurrentMatches.length;
      updateSearchHighlight();
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      posSearchHighlightedIndex = (posSearchHighlightedIndex - 1 + posCurrentMatches.length) % posCurrentMatches.length;
      updateSearchHighlight();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      if (posSearchHighlightedIndex >= 0 && posSearchHighlightedIndex < posCurrentMatches.length) {
        selectProductFromSearch(posCurrentMatches[posSearchHighlightedIndex].id);
        return;
      }
      // Si no hay ninguno resaltado con flechas pero hay resultados, seleccionar el primero para agilizar
      if (posCurrentMatches.length > 0) {
        selectProductFromSearch(posCurrentMatches[0].id);
        return;
      }
    }
  }

  if (event.key === 'Enter') {
    event.preventDefault();
    handlePosBarcodeSubmit(event);
  }
}

function updateSearchHighlight() {
  document.querySelectorAll('.pos-search-result-row').forEach((row, idx) => {
    if (idx === posSearchHighlightedIndex) {
      row.classList.add('bg-teal-100/80', 'ring-2', 'ring-teal-500', 'ring-inset');
      row.scrollIntoView({ block: 'nearest' });
    } else {
      row.classList.remove('bg-teal-100/80', 'ring-2', 'ring-teal-500', 'ring-inset');
    }
  });
}

function addPosItemDirect(productId, presentation, force = false) {
  const p = sysState.products.find((x) => x.id === productId);
  if (!p) return;

  // Verificación de Duplicidad Farmacológica / Misma Familia antes de agregar
  if (!force) {
    const dup = checkCartDuplicity(p);
    if (dup) {
      showDuplicityWarningModal(dup.itemExistente, p, presentation || 'UNIDAD');
      return;
    }
  }
  if (p.vencimiento && p.vencimiento.vencido) {
    showToast(
      `⛔ BLOQUEO SANITARIO: El producto está VENCIDO (${p.vencimiento.fecha_vencimiento}). No se puede vender.`,
      'error'
    );
    return;
  }
  const isMerch = p.es_mercancia || p.unidades_por_blister <= 1;
  let pres = presentation || 'UNIDAD';
  if (isMerch && pres === 'BLISTER') pres = 'UNIDAD';

  const needed = calcMinUnits(p, pres, 1);
  const committed = sysState.posCart
    .filter((i) => i.product.id === p.id)
    .reduce((acc, i) => acc + calcMinUnits(p, i.presentacion, i.cantidad), 0);

  if (committed + needed > p.inventario.stock_total_unidades) {
    showToast(
      `Stock insuficiente. Se requieren ${needed} unidades pero solo quedan ${Math.max(
        0,
        p.inventario.stock_total_unidades - committed
      )} disponibles en farmacia.`,
      'error'
    );
    return;
  }

  // Verificación de Alergias Clínicas del Paciente
  const currentCedula = (document.getElementById('pos-client-cedula')?.value || '').trim();
  if (currentCedula && window.checkProductAllergyConflictSync) {
    const conflict = window.checkProductAllergyConflictSync(currentCedula, p.nombre_comercial, p.principio_activo);
    if (conflict && conflict.blocked) {
      window.showPosAllergyBlockModal(p, conflict);
      return;
    }
  }

  // Control RBAC de Psicotrópicos y Estupefacientes (Ley 50-88):
  const esPsico = Boolean(p.es_psicotropico || (p.categoria && p.categoria.toLowerCase().includes('psicotr')) || (p.tipo_control && p.tipo_control.includes('PSICO')));
  const currentRole = sysState.authenticatedPharmacy ? (sysState.authenticatedPharmacy.rol_actual || 'ADMINISTRADOR').toUpperCase() : 'ADMINISTRADOR';
  const isCajero = (currentRole === 'CAJERO' || currentRole === 'VENDEDOR');

  if (esPsico && isCajero && !p._autorizado_por_regente) {
    openPsicotropicoAuthModal(p, pres);
    return;
  }

  const existing = sysState.posCart.find(
    (i) => i.product.id === p.id && i.presentacion === pres
  );
  if (existing) existing.cantidad += 1;
  else sysState.posCart.push({ product: p, presentacion: pres, cantidad: 1 });

  const inp = document.getElementById('pos-barcode-input');
  if (inp) inp.value = '';
  const dropdown = document.getElementById('pos-search-dropdown');
  if (dropdown) {
    dropdown.classList.add('hidden');
    dropdown.innerHTML = '';
  }
  renderPosCart();
  showToast(`✅ Agregado: ${p.nombre_comercial} (${pres})`);
}

function handlePosBarcodeSubmit(event) {
  if (event && event.preventDefault) event.preventDefault();
  const input = document.getElementById('pos-barcode-input');
  const q = input.value.trim().toLowerCase();
  let pres = document.getElementById('pos-scan-presentation').value;
  if (!q) return;

  const qClean = q.replace(/\s+/g, '');
  const qNoZero = qClean.replace(/^0+/, '');
  const product =
    sysState.products.find((p) => {
      const cb = String(p.codigo_barras || '').trim().toLowerCase();
      if (!cb) return false;
      return cb === qClean || (qNoZero.length >= 8 && cb.replace(/^0+/, '') === qNoZero);
    }) ||
    sysState.products.find((p) =>
      String(p.nombre_comercial || '').toLowerCase().includes(q)
    );
  if (!product) {
    showToast('Medicamento o mercancía no encontrada en el inventario.', 'error');
    return;
  }
  if (product.vencimiento.vencido) {
    showToast(
      `⛔ BLOQUEO SANITARIO: "${product.nombre_comercial}" está VENCIDO (${product.vencimiento.fecha_vencimiento}).`,
      'error'
    );
    return;
  }

  const isMerch = product.es_mercancia || product.unidades_por_blister <= 1;
  if (isMerch && pres === 'BLISTER') pres = 'UNIDAD';

  const needed = calcMinUnits(product, pres, 1);
  const committed = sysState.posCart
    .filter((i) => i.product.id === product.id)
    .reduce((acc, i) => acc + calcMinUnits(product, i.presentacion, i.cantidad), 0);

  if (committed + needed > product.inventario.stock_total_unidades) {
    showToast(
      `Stock insuficiente en esta farmacia (${product.inventario.stock_total_unidades} unid. disp.).`,
      'error'
    );
    return;
  }

  // Verificación de Alergias Clínicas del Paciente
  const barcodeCedula = (document.getElementById('pos-client-cedula')?.value || '').trim();
  if (barcodeCedula && window.checkProductAllergyConflictSync) {
    const conflict = window.checkProductAllergyConflictSync(barcodeCedula, product.nombre_comercial, product.principio_activo);
    if (conflict && conflict.blocked) {
      window.showPosAllergyBlockModal(product, conflict);
      return;
    }
  }

  const existing = sysState.posCart.find(
    (i) => i.product.id === product.id && i.presentacion === pres
  );
  if (existing) existing.cantidad += 1;
  else sysState.posCart.push({ product, presentacion: pres, cantidad: 1 });

  input.value = '';
  input.focus();
  const dropdown = document.getElementById('pos-search-dropdown');
  if (dropdown) dropdown.classList.add('hidden');
  renderPosCart();
}

function changePosItemQty(index, delta) {
  const item = sysState.posCart[index];
  if (!item) return;
  const next = item.cantidad + delta;
  if (next <= 0) {
    sysState.posCart.splice(index, 1);
  } else {
    const p = sysState.products.find((pr) => pr.id === item.product.id) || item.product;
    const others = sysState.posCart
      .filter((it, idx) => idx !== index && it.product.id === p.id)
      .reduce((acc, it) => acc + calcMinUnits(p, it.presentacion, it.cantidad), 0);
    const needed = calcMinUnits(p, item.presentacion, next);
    const available = p.inventario.stock_total_unidades - others;
    if (needed > available) {
      showToast(
        `Stock insuficiente. Para ${next} ${item.presentacion}(s) se requieren ${needed} unidades pero solo quedan ${Math.max(
          0,
          available
        )} disponibles.`,
        'error'
      );
      return;
    }
    item.cantidad = next;
  }
  renderPosCart();
}

function setPosItemDirectQty(index, val) {
  const item = sysState.posCart[index];
  if (!item) return;
  const num = parseInt(val, 10);
  if (isNaN(num) || num <= 0) {
    sysState.posCart.splice(index, 1);
  } else {
    const p = sysState.products.find((pr) => pr.id === item.product.id) || item.product;
    const others = sysState.posCart
      .filter((it, idx) => idx !== index && it.product.id === p.id)
      .reduce((acc, it) => acc + calcMinUnits(p, it.presentacion, it.cantidad), 0);
    const needed = calcMinUnits(p, item.presentacion, num);
    const available = p.inventario.stock_total_unidades - others;
    if (needed > available) {
      showToast(
        `Stock insuficiente. Para ${num} ${item.presentacion}(s) se requieren ${needed} unidades pero solo quedan ${Math.max(
          0,
          available
        )} disponibles.`,
        'error'
      );
      renderPosCart();
      return;
    }
    item.cantidad = num;
  }
  renderPosCart();
}

function changePosItemPresentation(index, newPres) {
  const item = sysState.posCart[index];
  if (!item) return;
  const p = sysState.products.find((pr) => pr.id === item.product.id) || item.product;
  const isMerch = p.es_mercancia || p.unidades_por_blister <= 1;
  if (newPres === 'BLISTER' && isMerch) {
    showToast('Este artículo no cuenta con presentación de blíster.', 'error');
    renderPosCart();
    return;
  }
  const others = sysState.posCart
    .filter((it, idx) => idx !== index && it.product && it.product.id === p.id)
    .reduce((acc, it) => acc + calcMinUnits(p, it.presentacion, it.cantidad), 0);
  const needed = calcMinUnits(p, newPres, item.cantidad);
  const available = p.inventario.stock_total_unidades - others;
  if (needed > available) {
    showToast(
      `Stock insuficiente para cambiar a ${newPres}. Se requieren ${needed} unidades pero solo quedan ${Math.max(
        0,
        available
      )} disponibles en farmacia. Puede vender unidades sueltas.`,
      'error'
    );
    renderPosCart();
    return;
  }
  item.presentacion = newPres;
  renderPosCart();
  if (typeof calculatePosChange === 'function') calculatePosChange();
  if (document.getElementById('pos-payment-method')?.value === 'MIXTO' && typeof calculateMixedPaymentSplit === 'function') {
    calculateMixedPaymentSplit('efectivo');
  }
}

function evaluatePosCrossSelling() {
  const banner = document.getElementById('pos-cross-sell-banner');
  if (banner) banner.classList.add('hidden');
}

function renderPosCart() {
  const tbody = document.getElementById('pos-cart-tbody');
  if (!sysState.posCart.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-400">Escanee un código o busque una mercancía/medicamento arriba para facturar en mostrador.</td></tr>`;
    document.getElementById('pos-total-min-units').textContent = '0 unid.';
    document.getElementById('pos-total-amount').textContent = 'RD$ 0.00';
    updatePosActiveCartPills();
    evaluatePosCrossSelling();
    return;
  }

  let totalU = 0;
  let totalRD = 0;
  tbody.innerHTML = sysState.posCart
    .map((item, idx) => {
      if (item.is_pharma_service) {
        const sub = Number(item.unit_price || 0) * item.cantidad;
        totalU += item.cantidad;
        totalRD += sub;
        return `
          <tr class="bg-rose-50/50 border-b border-rose-200/70">
            <td class="py-2.5 px-3">
              <div class="flex items-center gap-1.5">
                <span class="text-[10px] font-black px-1.5 py-0.2 rounded bg-rose-600 text-white shadow-2xs">🩺 SERVICIO SECUNDARIO</span>
                <p class="font-extrabold text-slate-900">${item.nombre_comercial}</p>
              </div>
              <p class="text-[10px] text-rose-900 font-bold mt-0.5">${item.detalle_clinico || 'Atención Farmacéutica / Paciente Crónico'}</p>
            </td>
            <td class="py-2.5 px-2">
              <span class="px-2 py-0.5 rounded font-black text-[10px] bg-rose-100 text-rose-900 border border-rose-300">SERVICIO</span>
            </td>
            <td class="py-2.5 px-2 text-center font-mono font-bold">1</td>
            <td class="py-2.5 px-2 text-center font-mono text-slate-400">Servicio</td>
            <td class="py-2.5 px-3 text-right font-extrabold text-slate-900">${formatRD(sub)}</td>
            <td class="py-2.5 px-2 text-center">
              <button type="button" onclick="changePosItemQty(${idx}, -999)" class="text-rose-500 hover:text-rose-700 font-extrabold cursor-pointer p-1">✕</button>
            </td>
          </tr>
        `;
      }
      if (item.is_kit || item.es_kit) {
        const sub = (item.unit_price || item.precio_oferta || item.product.precio_base) * item.cantidad;
        const totalComps = item.items ? item.items.length * item.cantidad : item.cantidad;
        totalU += totalComps;
        totalRD += sub;
        const compsText = (item.items || []).map(it => `${it.cantidad}x ${it.presentacion} ${it.nombre_comercial}`).join(' + ');

        return `
          <tr class="bg-amber-50/40 border-b border-amber-200/60">
            <td class="py-2.5 px-3">
              <div class="flex items-center gap-1.5">
                <span class="text-[10px] font-black px-1.5 py-0.2 rounded bg-amber-500 text-slate-950 shadow-2xs">⚡ KIT OFERTA</span>
                <p class="font-extrabold text-slate-900">${item.nombre_comercial}</p>
              </div>
              <p class="text-[10px] text-amber-900 font-bold mt-0.5">
                📦 Consta de: ${compsText}
              </p>
              <p class="text-[10px] font-mono text-slate-400">Precio regular: RD$ ${(item.precio_regular_total * item.cantidad).toFixed(2)} • Ahorro combo: RD$ ${(item.ahorro_monto * item.cantidad).toFixed(2)}</p>
            </td>
            <td class="py-2.5 px-2">
              <span class="px-2 py-0.5 rounded font-black text-[10px] bg-amber-100 text-amber-900 border border-amber-300">PAQUETE SEMANAL</span>
            </td>
            <td class="py-2.5 px-2 text-center">
              <div class="inline-flex items-center gap-0.5">
                <button type="button" onclick="changePosItemQty(${idx}, -1)" class="w-6 h-6 rounded bg-white border border-slate-300 hover:bg-slate-100 font-extrabold text-xs cursor-pointer">-</button>
                <input
                  type="number"
                  min="1"
                  max="999"
                  value="${item.cantidad}"
                  onchange="setPosItemDirectQty(${idx}, this.value)"
                  class="w-10 text-center font-extrabold text-xs border border-slate-300 rounded bg-white py-0.5"
                />
                <button type="button" onclick="changePosItemQty(${idx}, 1)" class="w-6 h-6 rounded bg-white border border-slate-300 hover:bg-slate-100 font-extrabold text-xs cursor-pointer">+</button>
              </div>
            </td>
            <td class="py-2.5 px-3 text-right">
              <span class="font-extrabold text-slate-900">${formatRD(sub)}</span>
            </td>
            <td class="py-2.5 px-2 text-center">
              <button type="button" onclick="changePosItemQty(${idx}, -999)" class="text-rose-500 hover:text-rose-700 font-extrabold cursor-pointer p-1">✕</button>
            </td>
          </tr>
        `;
      }
      const p = sysState.products.find((pr) => pr.id === item.product.id) || item.product;
      const isMerch = p.es_mercancia || p.unidades_por_blister <= 1;
      const canBlister = !isMerch && p.unidades_por_blister > 1;
      const canCaja =
        (p.inventario.unidades_por_caja || (p.unidades_por_blister * p.blisters_por_caja)) > 1;

      // Normalizar si quedó en blister para mercancía
      if (!canBlister && item.presentacion === 'BLISTER') {
        item.presentacion = 'UNIDAD';
      }

      let presOptions = '';
      if (canCaja) {
        presOptions += `<option value="CAJA" ${
          item.presentacion === 'CAJA' ? 'selected' : ''
        }>CAJA (${p.inventario.unidades_por_caja}u)</option>`;
      }
      if (canBlister) {
        presOptions += `<option value="BLISTER" ${
          item.presentacion === 'BLISTER' ? 'selected' : ''
        }>BLÍSTER (${p.unidades_por_blister}u)</option>`;
      }
      presOptions += `<option value="UNIDAD" ${
        item.presentacion === 'UNIDAD' ? 'selected' : ''
      }>UNIDAD (1u)</option>`;

      const sub = (p.precios_presentacion && p.precios_presentacion[item.presentacion] != null
        ? p.precios_presentacion[item.presentacion]
        : (item.presentacion === 'CAJA' ? p.precio_base * p.inventario.unidades_por_caja : (item.presentacion === 'BLISTER' ? p.precio_base * p.unidades_por_blister : p.precio_base))
      ) * item.cantidad;

      const minU = calcMinUnits(p, item.presentacion, item.cantidad);
      totalU += minU;
      totalRD += sub;

      return `
        <tr>
          <td class="py-2.5 px-3">
            <div class="flex items-center gap-1.5">
              <span class="text-[10px] font-extrabold px-1.5 py-0.2 rounded ${
                isMerch ? 'bg-teal-100 text-teal-800' : 'bg-sky-100 text-sky-800'
              }">${isMerch ? '🧴' : '💊'}</span>
              <p class="font-extrabold text-slate-900">${p.nombre_comercial}</p>
            </div>
            <p class="text-[10px] font-mono text-slate-400">Anaquel: ${
              p.ubicacion_anaquel || 'A-01'
            } • Disp: ${p.inventario.stock_total_unidades}u</p>
          </td>
          <td class="py-2.5 px-2">
            <div class="inline-flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
              <button
                type="button"
                onclick="changePosItemPresentation(${idx}, 'UNIDAD')"
                class="px-2 py-1 rounded-lg text-[10px] font-black transition cursor-pointer ${
                  item.presentacion === 'UNIDAD'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-200'
                }"
                title="Cambiar a Unidad (1u)"
              >🔹 1u</button>
              ${
                canBlister
                  ? `<button
                      type="button"
                      onclick="changePosItemPresentation(${idx}, 'BLISTER')"
                      class="px-2 py-1 rounded-lg text-[10px] font-black transition cursor-pointer ${
                        item.presentacion === 'BLISTER'
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'bg-white text-slate-700 hover:bg-slate-200'
                      }"
                      title="Cambiar a Blíster (${p.unidades_por_blister}u)"
                    >💊 ${p.unidades_por_blister}u</button>`
                  : ''
              }
              ${
                canCaja
                  ? `<button
                      type="button"
                      onclick="changePosItemPresentation(${idx}, 'CAJA')"
                      class="px-2 py-1 rounded-lg text-[10px] font-black transition cursor-pointer ${
                        item.presentacion === 'CAJA'
                          ? 'bg-teal-600 text-white shadow-xs'
                          : 'bg-white text-slate-700 hover:bg-slate-200'
                      }"
                      title="Cambiar a Caja (${p.inventario.unidades_por_caja || (p.unidades_por_blister * p.blisters_por_caja)}u)"
                    >📦 ${p.inventario.unidades_por_caja || (p.unidades_por_blister * p.blisters_por_caja)}u</button>`
                  : ''
              }
            </div>
          </td>
          <td class="py-2.5 px-2 text-center">
            <div class="inline-flex items-center gap-0.5">
              <button type="button" onclick="changePosItemQty(${idx}, -1)" class="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-extrabold text-xs">-</button>
              <input
                type="number"
                min="1"
                max="999"
                value="${item.cantidad}"
                onchange="setPosItemDirectQty(${idx}, this.value)"
                class="w-12 text-center font-bold border border-slate-300 rounded py-0.5 mx-0.5 text-xs font-mono"
              />
              <button type="button" onclick="changePosItemQty(${idx}, 1)" class="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 font-extrabold text-xs">+</button>
            </div>
          </td>
          <td class="py-2.5 px-2 text-center font-mono font-bold text-teal-700">-${minU}u</td>
          <td class="py-2.5 px-3 text-right font-extrabold">${formatRD(sub)}</td>
          <td class="py-2.5 px-2 text-center">
            <button type="button" onclick="openSubstituteModal(${p.id}, '${escapeQuote(p.nombre_comercial)}', '${escapeQuote(p.principio_activo || '')}')" class="text-indigo-600 hover:text-indigo-800 font-extrabold px-1.5 py-0.5 rounded text-[11px] block mx-auto mb-1" title="Ver sustitutos y bioequivalentes con stock">💡 Sustitutos</button>
            <button onclick="changePosItemQty(${idx}, -999)"  title="Quitar fila" class="text-rose-600 hover:text-rose-800 font-bold px-1.5 py-0.5 rounded">✕</button>
          </td>
        </tr>
      `;
    })
    .join('');

  document.getElementById('pos-total-min-units').textContent = `${totalU} unid. mínimas`;
  let subtotalRD = totalRD;
  let discountRD = 0;
  let pctDiscount = 0;

  if (sysState.posSelectedPatient && sysState.posSelectedPatient.plan_descuento_porcentaje > 0 && sysState.posApplyBonus) {
    pctDiscount = sysState.posSelectedPatient.plan_descuento_porcentaje;
    discountRD = (subtotalRD * pctDiscount) / 100;
  }

  // Descuento Manual Rápido en Caja (% o RD$)
  const manTypeEl = document.getElementById('pos-manual-discount-type');
  const manValEl = document.getElementById('pos-manual-discount-val');
  const manBadgeEl = document.getElementById('pos-manual-discount-applied-badge');
  const manType = manTypeEl ? manTypeEl.value : 'PCT';
  const manVal = Math.max(0, parseFloat(manValEl ? manValEl.value : '0') || 0);
  let manualDiscountRD = 0;
  if (manVal > 0 && subtotalRD > 0) {
    if (manType === 'PCT') {
      const pct = Math.min(100, manVal);
      manualDiscountRD = (subtotalRD * pct) / 100;
    } else {
      manualDiscountRD = Math.min(subtotalRD, manVal);
    }
  }
  if (manBadgeEl) {
    if (manualDiscountRD > 0) {
      manBadgeEl.textContent = '-' + formatRD(manualDiscountRD);
      manBadgeEl.classList.remove('hidden');
    } else {
      manBadgeEl.classList.add('hidden');
    }
  }

  const totalDiscountRD = Math.min(subtotalRD, discountRD + manualDiscountRD);
  let finalToChargeRD = Math.max(0, subtotalRD - totalDiscountRD);

  const elSubtotal = document.getElementById('pos-subtotal-val');
  if (elSubtotal) elSubtotal.textContent = formatRD(subtotalRD);

  const rowBonus = document.getElementById('pos-row-bonus-discount');
  const elBonusAmount = document.getElementById('pos-discount-amount-summary');
  const elBonusPct = document.getElementById('pos-discount-pct-summary');
  const elBonusDirect = document.getElementById('pos-bonus-discount-amount');

  if (totalDiscountRD > 0) {
    if (rowBonus) rowBonus.classList.remove('hidden');
    if (elBonusAmount) elBonusAmount.textContent = '-' + formatRD(totalDiscountRD);
    if (elBonusPct) {
      elBonusPct.textContent = manualDiscountRD > 0 && discountRD > 0
        ? `${pctDiscount}% + Manual`
        : (manualDiscountRD > 0 ? (manType === 'PCT' ? `${manVal}% Manual` : 'Manual RD$') : `${pctDiscount}%`);
    }
    if (elBonusDirect) elBonusDirect.textContent = '-' + formatRD(discountRD);
  } else {
    if (rowBonus) rowBonus.classList.add('hidden');
    if (elBonusDirect) elBonusDirect.textContent = '-RD$ 0.00';
  }

  document.getElementById('pos-total-amount').textContent = formatRD(finalToChargeRD);
  updatePosActiveCartPills();
  evaluatePosCrossSelling();
}

async function submitPosSale() {
  if (!sysState.posCart || !sysState.posCart.length) {
    showToast('El ticket POS está vacío. Añada al menos un producto para cobrar.', 'error');
    return;
  }
  
  const f = sysState.authenticatedPharmacy || { id: 1, nombre: 'Farmacia Davalsi - Principal' };
  const farmaciaId = Number(f.id || 1);

  const clientNameInput = document.getElementById('pos-client-name');
  const clientPhoneInput = document.getElementById('pos-client-phone');
  const paymentMethodInput = document.getElementById('pos-payment-method');
  const insuranceInput = document.getElementById('pos-insurance-ars');
  const paymentRefInput = document.getElementById('pos-payment-ref');
  const cashTenderedInput = document.getElementById('pos-cash-tendered');

  const metodoPago = paymentMethodInput ? paymentMethodInput.value : 'EFECTIVO';
  const clienteNombre = (clientNameInput ? clientNameInput.value.trim() : '') || 'Cliente de Mostrador';
  const clienteTelefono = clientPhoneInput ? clientPhoneInput.value.trim() : '';
  const seguroArs = insuranceInput ? insuranceInput.value : 'Sin Seguro';

  if (metodoPago === 'TARJETA' && f.pago_tarjeta_activo === false) {
    showToast('🔒 El pago con tarjeta está bloqueado en la configuración superior derecha.', 'error');
    return;
  }
  if (seguroArs !== 'Sin Seguro' && f.seguro_medico_activo === false) {
    showToast('🔒 El Seguro Médico (ARS) está bloqueado en la configuración superior derecha.', 'error');
    return;
  }
  const ncfTipo = document.getElementById('pos-ncf-type')?.value || 'B02';
  const ncfRnc = document.getElementById('pos-ncf-rnc')?.value.trim() || '';
  const ncfRazon = document.getElementById('pos-ncf-razon')?.value.trim() || '';
  if (ncfTipo === 'B01') {
    const cleanRnc = ncfRnc.replace(/[^0-9]/g, '');
    if (cleanRnc.length < 9) {
      showToast('Para emitir Comprobante B01 (Crédito Fiscal), ingresa un RNC o Cédula válido (mín. 9 dígitos).', 'error');
      document.getElementById('pos-ncf-rnc')?.focus();
      return;
    }
  }

  const refPago = paymentRefInput ? paymentRefInput.value.trim() : '';
  const cashTendered = cashTenderedInput ? parseFloat(cashTenderedInput.value || 0) : 0;

  let pagoMixtoPayload = null;
  if (metodoPago === 'MIXTO') {
    const totalEl = document.getElementById('pos-total-amount');
    const totalVenta = parseFloat((totalEl ? totalEl.textContent : '0').replace(/[^0-9.]/g, '') || '0');
    const efMix = parseFloat(document.getElementById('pos-mix-efectivo')?.value || '0') || 0;
    const secMix = parseFloat(document.getElementById('pos-mix-segundo')?.value || '0') || 0;
    const secMethod = document.getElementById('pos-mix-second-method')?.value || 'TARJETA';
    if (secMethod === 'TARJETA' && f.pago_tarjeta_activo === false) {
      showToast('🔒 El pago con tarjeta está bloqueado en la configuración superior derecha.', 'error');
      return;
    }
    if (efMix <= 0 || secMix <= 0) {
      showToast('En Pago Mixto, tanto el monto en efectivo como el segundo método deben ser mayores a RD$ 0.00.', 'error');
      return;
    }
    if (Math.abs((efMix + secMix) - totalVenta) > 0.05) {
      showToast(`La suma del Pago Mixto (${formatRD(efMix + secMix)}) debe coincidir con el total (${formatRD(totalVenta)}).`, 'error');
      return;
    }
    pagoMixtoPayload = {
      efectivo_dop: Number(efMix.toFixed(2)),
      segundo_metodo: secMethod,
      segundo_monto_dop: Number(secMix.toFixed(2))
    };
  }

  const itemsPayload = sysState.posCart.map((i) => {
    if (i.is_pharma_service) {
      return {
        es_servicio_farmaceutico: true,
        presentacion: 'SERVICIO',
        nombre_comercial: i.nombre_comercial,
        cantidad: Number(i.cantidad || 1),
        precio_servicio: Number(i.unit_price || 0),
        detalle_clinico: i.detalle_clinico || ''
      };
    }
    if (i.is_kit || i.es_kit) {
      return {
        es_kit: true,
        kit_id: i.kit_id || i.codigo_kit,
        cantidad: Number(i.cantidad || 1),
        presentacion: 'KIT',
        precio_vendedor: Number(i.unit_price || 0)
      };
    }
    return {
      producto_id: Number(i.product ? i.product.id : i.producto_id),
      presentacion: i.presentacion,
      cantidad: Number(i.cantidad || 1),
    };
  });

  try {
    const res = await fetch('/api/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: farmaciaId,
        canal: 'POS_MOSTRADOR',
        cliente_nombre: clienteNombre,
        cliente_telefono: clienteTelefono,
        metodo_pago: metodoPago,
        pago_mixto: pagoMixtoPayload,
        descuento_manual: {
          tipo: document.getElementById('pos-manual-discount-type')?.value || 'PCT',
          valor: parseFloat(document.getElementById('pos-manual-discount-val')?.value || '0') || 0
        },
        ncf_tipo: ncfTipo,
        ncf_rnc: ncfRnc,
        ncf_razon_social: ncfRazon,
        seguro_ars: seguroArs,
        referencia_pago: refPago,
        monto_pagado_efectivo: cashTendered,
        atendido_por: f.nombre_usuario_actual || f.usuario_actual || f.usuario_admin || 'Cajero Mostrador',
        descuento_porcentaje: (sysState.posSelectedPatient && sysState.posApplyBonus) ? (sysState.posSelectedPatient.plan_descuento_porcentaje || 0) : 0,
        plan_paciente_id: (sysState.posSelectedPatient && sysState.posApplyBonus) ? (sysState.posSelectedPatient.plan_id || null) : null,
        items: itemsPayload,
      }),
    });

    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'No se pudo procesar la venta en mostrador.', 'error');
      return;
    }

    // Registrar en memoria la última orden para impresión directa
    sysState.lastCompletedOrder = data.order;
    if (metodoPago === 'EFECTIVO' && cashTendered > 0) {
      sysState.lastCompletedOrder.monto_entregado_rd = cashTendered;
      sysState.lastCompletedOrder.cambio_vuelto_rd = Math.max(0, cashTendered - Number(data.order.total || 0));
    }

    showToast(`✅ Venta #${data.order.codigo_orden} registrada correctamente (RD$ ${Number(data.order.total).toFixed(2)})`);
    if (typeof showPosPostSaleBanner === 'function') {
      showPosPostSaleBanner(data.order, metodoPago, cashTendered);
    }

    // Limpiar carrito y campos de cobro
    sysState.posCart = [];
    clearSelectedPosPatient();
    renderPosCart();
    if (cashTenderedInput) cashTenderedInput.value = '';
    const changeValEl = document.getElementById('pos-cash-change-val');
    if (changeValEl) changeValEl.textContent = 'RD$ 0.00';
    if (paymentRefInput) paymentRefInput.value = '';
    const manValReset = document.getElementById('pos-manual-discount-val');
    if (manValReset) manValReset.value = '0';
    sysState.posManualDiscountAuthorized = false;
    if (typeof onPosNcfTypeChange === 'function') onPosNcfTypeChange('B02');
    const rncInp = document.getElementById('pos-ncf-rnc');
    const razInp = document.getElementById('pos-ncf-razon');
    if (rncInp) rncInp.value = '';
    if (razInp) razInp.value = '';

    // Refrescar bases de datos, cintillo comparativo y reportes
    await refreshPharmacyWorkspace();

    // Mostrar modal con ticket listo para imprimir
    showInvoiceReceiptModal(sysState.lastCompletedOrder);
  } catch (err) {
    console.error('Error al registrar venta POS:', err);
    showToast('Fallo de conexión al registrar la venta. Verifique el servidor.', 'error');
  }
}

function showInvoiceReceiptModal(order) {
  sysState.lastCompletedOrder = order;
  const f = sysState.authenticatedPharmacy || {};
  const area = document.getElementById('printable-receipt-area');
  const itemsHtml = (order.items || [])
    .map(
      (i) => `
      <div class="flex justify-between py-1 border-b border-slate-100">
        <div>
          <span class="font-bold">${i.cantidad_presentacion}x ${i.presentacion} ${i.nombre_comercial}</span>
          <span class="block text-[10px] text-slate-400">${i.unidades_minimas_descontadas || 1} unid. mínimas</span>
        </div>
        <span class="font-bold">${formatRD(i.subtotal)}</span>
      </div>
    `
    )
    .join('');

  const cashChangeHtml = order.monto_entregado_rd ? `
    <div class="flex justify-between text-xs text-slate-600 pt-1">
      <span>Efectivo Entregado:</span>
      <span class="font-bold font-mono">${formatRD(order.monto_entregado_rd)}</span>
    </div>
    <div class="flex justify-between text-xs text-emerald-700 font-extrabold">
      <span>Cambio / Vuelto:</span>
      <span class="font-black font-mono text-sm">${formatRD(order.cambio_vuelto_rd || 0)}</span>
    </div>
  ` : '';

  // Desglose de descuento (manual o bonificación)
  const descMonto = Number(order.descuento_bonificacion_monto || Math.max(0, Number(order.subtotal || order.total || 0) - Number(order.total || 0)));
  const discountHtml = descMonto > 0.01 ? `
    <div class="flex justify-between text-xs text-slate-600 pt-1">
      <span>Subtotal:</span>
      <span class="font-mono">${formatRD(order.subtotal || (Number(order.total || 0) + descMonto))}</span>
    </div>
    <div class="flex justify-between text-xs text-emerald-700 font-bold">
      <span>Descuento (${escapeQuote(order.plan_bonificacion_aplicado || 'Aplicado')}):</span>
      <span class="font-mono">-${formatRD(descMonto)}</span>
    </div>
  ` : '';

  // Desglose de Pago Mixto
  let mixedHtml = '';
  if (order.pago_mixto_json) {
    try {
      const pm = typeof order.pago_mixto_json === 'string' ? JSON.parse(order.pago_mixto_json) : order.pago_mixto_json;
      if (pm && (pm.efectivo_dop > 0 || pm.segundo_monto_dop > 0)) {
        const secLabel = (String(pm.segundo_metodo || '').toUpperCase().includes('DEPOSITO')) ? '🏦 Depósito/Transf.' : '💳 Tarjeta';
        mixedHtml = `
          <div class="p-2 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] space-y-0.5 my-1">
            <div class="font-black text-indigo-900">Desglose Pago Mixto:</div>
            <div class="flex justify-between"><span>💵 Efectivo:</span><span class="font-mono font-bold">${formatRD(pm.efectivo_dop || 0)}</span></div>
            <div class="flex justify-between"><span>${secLabel}:</span><span class="font-mono font-bold">${formatRD(pm.segundo_monto_dop || 0)}</span></div>
          </div>
        `;
      }
    } catch (e) {}
  }

  const pharmacyTitle = escapeQuote((f.nombre || 'MI FARMACIA').toUpperCase());
  const pharmacyTel = f.telefono || f.telefono_whatsapp || '';

  area.innerHTML = `
    <div class="text-center space-y-1">
      <div class="flex justify-center mb-1"><img src="/icon-192.png" class="w-11 h-11 object-contain mx-auto" /></div>
      <h3 class="text-lg font-black text-teal-900 tracking-wider">${pharmacyTitle}</h3>
      ${f.eslogan ? `<p class="text-xs font-semibold text-teal-700">${escapeQuote(f.eslogan)}</p>` : ''}
      <p class="text-[11px] font-mono font-bold text-slate-600">RNC: ${escapeQuote(f.rnc || 'N/A')}${pharmacyTel ? ` | Tel: ${escapeQuote(pharmacyTel)}` : ''}</p>
      ${f.direccion ? `<p class="text-[11px] text-slate-500">${escapeQuote(f.direccion)}</p>` : ''}
    </div>
    <div class="border-t-2 border-dashed border-teal-200 my-2"></div>
    <div class="text-[11px] space-y-0.5">
      <div class="flex justify-between"><span>Factura / Orden:</span><strong class="font-mono text-teal-900">#${escapeQuote(order.codigo_orden)}</strong></div>
      ${order.numero_comprobante ? `<div class="flex justify-between"><span>Comprobante (NCF):</span><strong class="font-mono text-indigo-900">${escapeQuote(order.numero_comprobante)}</strong></div>` : ''}
      <div class="flex justify-between"><span>Fecha:</span><span>${escapeQuote(order.fecha_hora)}</span></div>
      <div class="flex justify-between"><span>Cliente:</span><strong>${escapeQuote(order.cliente_nombre)}</strong></div>
      <div class="flex justify-between"><span>Pago / Seguro:</span><span>${escapeQuote(order.metodo_pago)} • ${escapeQuote(order.seguro_ars || 'Sin Seguro')}</span></div>
      ${order.referencia_pago ? `<div class="flex justify-between"><span>Referencia:</span><span class="font-mono">${escapeQuote(order.referencia_pago)}</span></div>` : ''}
      <div class="flex justify-between"><span>Atendido por:</span><span>${escapeQuote(order.atendido_por || 'Cajero Mostrador')}</span></div>
    </div>
    <div class="border-t border-slate-200 my-2 pt-1">
      ${itemsHtml}
    </div>
    ${discountHtml}
    <div class="flex justify-between items-baseline text-sm font-extrabold text-slate-900 pt-1">
      <span>TOTAL FACTURADO:</span>
      <span class="text-base text-teal-700 font-black">${formatRD(order.total)}</span>
    </div>
    ${mixedHtml}
    ${cashChangeHtml}
    <div class="pt-2 print:hidden no-print">
      <button type="button" onclick="sendInvoiceToWhatsApp('${order.codigo_orden}')" class="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow transition">
        <span>💬</span> <span>Enviar Medicamentos y Recibo por WhatsApp</span>
      </button>
    </div>
    <div class="border-t-2 border-dashed border-teal-200 my-2 pt-2 text-center">
      <p class="text-xs font-semibold text-slate-600">${f.mensaje_factura || '¡Gracias por su compra en FarmaSys!'}</p>
    </div>
  `;

  sysState.lastReceiptOrder = order;
  showModal('invoice-receipt-modal');
}

function sendInvoiceToWhatsApp(codigoOrden) {
  const order =
    (sysState.lastReceiptOrder && sysState.lastReceiptOrder.codigo_orden === codigoOrden && sysState.lastReceiptOrder) ||
    (sysState.transactions || []).find((t) => t.codigo_orden === codigoOrden);
  if (!order) {
    showToast('No se encontró el detalle de la factura para enviar.', 'error');
    return;
  }
  const f = sysState.authenticatedPharmacy || {};
  const phName = f.nombre || 'Farmacia';
  const itemsLines = (order.items || []).map((it) =>
    `• ${it.cantidad} ${it.presentacion || 'u.'} x ${it.nombre_comercial || it.nombre || 'Producto'} — ${formatRD(it.subtotal || 0)}`
  );
  const lines = [
    `🧾 *Comprobante de Compra — ${phName}*`,
    `Orden: #${order.codigo_orden}`,
    `Fecha: ${order.fecha_hora || ''}`,
    `Cliente: ${order.cliente_nombre || 'Cliente'}`,
    '',
    ...itemsLines,
    '',
    `💵 *TOTAL: ${formatRD(order.total || 0)}* (${order.metodo_pago || 'EFECTIVO'})`,
    f.mensaje_factura || '¡Gracias por su compra!',
  ];
  const rawTel = String(order.cliente_telefono || '').replace(/\D/g, '');
  const waTel = rawTel.length === 10 ? '1' + rawTel : rawTel;
  const waUrl = waTel
    ? `https://wa.me/${waTel}?text=${encodeURIComponent(lines.join('\n'))}`
    : `https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`;
  window.open(waUrl, '_blank', 'noopener');
}
window.sendInvoiceToWhatsApp = sendInvoiceToWhatsApp;

function closeInvoiceReceiptModal() {
  hideModal('invoice-receipt-modal');
}

function openReceiptById(txId) {
  const tx = sysState.transactions.find((t) => t.id === txId);
  if (tx) showInvoiceReceiptModal(tx);
}

/* =========================================================================
   HISTORIAL DE VENTAS Y REPORTES (FILTROS HOY | ESTE MES | TODO)
   ========================================================================= */

function setSalesHistoryPeriod(periodo) {
  sysState.salesHistoryPeriod = periodo;
  ['HOY', 'MES', 'TODO'].forEach((p) => {
    const btn = document.getElementById(`btn-period-${p}`);
    if (!btn) return;
    if (p === periodo) {
      btn.className = 'px-4 py-2 rounded-xl text-xs font-extrabold transition bg-teal-600 text-white shadow-xs';
    } else {
      btn.className = 'px-4 py-2 rounded-xl text-xs font-bold transition text-slate-600 hover:text-slate-900';
    }
  });
  loadSysTransactions();
}

async function loadDeliveryCouriersCache(fid) {
  const id = fid || (sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1;
  try {
    const res = await fetch(`/api/delivery/repartidores?farmacia_id=${id}`);
    const data = await res.json();
    const list = (data && data.ok && Array.isArray(data.repartidores)) ? data.repartidores : [];
    sysState.deliveryCouriers = list;
  } catch (e) {
    if (!Array.isArray(sysState.deliveryCouriers)) sysState.deliveryCouriers = [];
  }
}

function buildDeliveryCourierOptionsHtml(selectedName = '') {
  const list = Array.isArray(sysState.deliveryCouriers) ? sysState.deliveryCouriers : [];
  if (!list.length) {
    return '<option value="">Sin delivery registrado (0)</option>';
  }
  return '<option value="">Elegir delivery registrado...</option>' + list.map((u) => {
    const gpsTag = u.gps_en_linea ? '🟢 GPS activo' : '⚪ GPS en espera';
    const val = `${u.nombre_completo} (${u.username})`;
    const isSel = selectedName && selectedName.includes(u.nombre_completo) ? 'selected' : '';
    return `<option value="${escapeBarcodeXml(val)}" ${isSel}>🛵 ${escapeBarcodeXml(u.nombre_completo)} — ${gpsTag}</option>`;
  }).join('');
}

async function dispatchAppOrderWithDelivery(orderId, orderCode, selectDomId) {
  const sel = document.getElementById(selectDomId);
  const repName = sel ? sel.value.trim() : '';
  if (!repName) {
    showToast('Selecciona primero el delivery que llevará este pedido (o regístralo en Personal y Roles).', 'error');
    if (sel) sel.focus();
    return;
  }
  const fid = Number((sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1);
  try {
    const res = await fetch('/api/delivery/asignar-repartidor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        codigo_orden: orderCode,
        repartidor_nombre: repName,
        iniciar_envio: true,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      showToast(data.error || 'No se pudo asignar el delivery al pedido.', 'error');
      return;
    }
    showToast(`🚀 Pedido #${orderCode} enviado con ${data.repartidor_nombre}. Iniciando mapa en tiempo real...`, 'success');
    await loadSysTransactions(fid);
    await openPosDeliveryTrackingModal(orderCode);
  } catch (e) {
    showToast('Error de conexión al enviar pedido con delivery.', 'error');
  }
}
window.dispatchAppOrderWithDelivery = dispatchAppOrderWithDelivery;

async function loadSysTransactions(fid) {
  const id = fid || sysState.authenticatedPharmacy.id;
  const periodo = sysState.salesHistoryPeriod || 'HOY';
  const [res] = await Promise.all([
    fetch(`/api/transactions?farmacia_id=${id}&periodo=${periodo}`),
    loadDeliveryCouriersCache(id),
  ]);
  const data = await res.json();
  if (!data.ok) return;
  sysState.transactions = data.transactions;

  // Actualizar KPI "TOTAL DEL PERIODO" y "TICKET PROMEDIO" según el filtro activo (Exacto a Captura 1)
  const validTxs = sysState.transactions.filter((t) => t.estado_pedido !== 'RECHAZADO_RECETA');
  const sumPeriod = validTxs.reduce((acc, t) => acc + Number(t.total || 0), 0);
  const avgPeriod = validTxs.length > 0 ? sumPeriod / validTxs.length : 0;

  const elPeriodTot = document.getElementById('rep-kpi-period-total');
  const elPeriodCnt = document.getElementById('rep-kpi-period-cnt');
  const elAvg = document.getElementById('rep-kpi-avg-ticket');
  if (elPeriodTot) elPeriodTot.textContent = formatRD(sumPeriod);
  if (elPeriodCnt) elPeriodCnt.textContent = `${validTxs.length} transacciones`;
  if (elAvg) elAvg.textContent = formatRD(avgPeriod);

  renderPosWebOrdersInbox();
  renderAppRequests();
  renderSysTransactionsTable();
}

function renderPosWebOrdersInbox() {
  const inbox = document.getElementById('pos-web-orders-inbox');
  if (!inbox) return;
  const appOrders = sysState.transactions.filter((t) => t.canal === 'APP_PACIENTE');
  if (!appOrders.length) {
    inbox.innerHTML = `<div class="p-6 text-center text-xs text-slate-400">No hay pedidos desde la App en este periodo.</div>`;
    return;
  }

  inbox.innerHTML = appOrders
    .map((order) => {
      const isPending = order.estado_pedido === 'PENDIENTE_RECETA';
      return `
        <div class="p-3.5 rounded-2xl border ${
          isPending ? 'border-amber-400 bg-amber-50/40' : 'border-slate-200 bg-slate-50'
        } space-y-2 text-xs">
          <div class="flex items-center justify-between">
            <span class="font-mono font-extrabold">#${order.codigo_orden} • ${order.fecha_hora}</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white border">${order.estado_pedido}</span>
          </div>
          <p class="font-bold text-slate-800">👤 ${order.cliente_nombre} • 📱 +${order.cliente_telefono}</p>
          <p class="text-[11px] text-teal-800 font-bold">💳 ${order.metodo_pago} — ${formatRD(order.total)}</p>
          <div class="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
            ${
              order.receta_imagen_url
                ? `<button onclick="openPrescriptionModal(${order.id})" class="px-2.5 py-1 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-[11px] cursor-pointer">
                    🔍 Ver Receta
                  </button>`
                : `<span class="text-[11px] text-emerald-700 font-semibold">✅ Venta Libre</span>`
            }
            <div class="flex flex-wrap items-center gap-1.5">
              ${!String(order.cliente_direccion || '').includes('RETIRO') ? `
                <select id="inbox-courier-sel-${order.id}" class="px-2 py-1 rounded-xl border border-teal-300 bg-white font-bold text-[11px] text-slate-800 max-w-[165px]">
                  ${buildDeliveryCourierOptionsHtml()}
                </select>
                <button type="button" onclick="dispatchAppOrderWithDelivery(${order.id}, '${escapeBarcodeXml(order.codigo_orden)}', 'inbox-courier-sel-${order.id}')" class="px-2.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-[11px] shadow-xs cursor-pointer">
                  🚀 Mandar y Abrir Mapa
                </button>
              ` : ''}
              <button type="button" onclick="openPosDeliveryTrackingModal('${escapeBarcodeXml(order.codigo_orden)}')" class="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-[11px] cursor-pointer">
                🗺️ Mapa
              </button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');
}

/* =========================================================================
   SOLICITUDES DESDE LA APP (Screenshot 2: App Activa, KPIs y Filtros)
   ========================================================================= */

function renderAppRequests() {
  const container = document.getElementById('app-requests-list-container');
  if (!container) return;

  const appOrders = sysState.transactions.filter((tx) => tx.canal === 'APP_PACIENTE');
  const todayStr = new Date().toISOString().slice(0, 10);
  const hoyCnt = appOrders.filter((tx) => (tx.fecha_dia || tx.fecha_hora?.slice(0, 10)) === todayStr).length;
  const pendCnt = appOrders.filter((tx) => ['PENDIENTE_RECETA', 'EN_PREPARACION'].includes(tx.estado_pedido)).length;
  const atendCnt = appOrders.filter((tx) => ['COMPLETADO', 'RECHAZADO_RECETA'].includes(tx.estado_pedido)).length;

  const elHoy = document.getElementById('app-kpi-hoy');
  if (elHoy) elHoy.textContent = hoyCnt;
  const elPend = document.getElementById('app-kpi-pendientes');
  if (elPend) elPend.textContent = pendCnt;
  const elAtend = document.getElementById('app-kpi-atendidas');
  if (elAtend) elAtend.textContent = atendCnt;

  const bTodas = document.getElementById('cnt-app-todas');
  if (bTodas) bTodas.textContent = appOrders.length;
  const bPend = document.getElementById('cnt-app-pendientes');
  if (bPend) bPend.textContent = pendCnt;
  const bAtend = document.getElementById('cnt-app-atendidas');
  if (bAtend) bAtend.textContent = atendCnt;

  const navBadgeApp = document.getElementById('badge-sys-pending-app');
  if (navBadgeApp) {
    if (pendCnt > 0) {
      navBadgeApp.textContent = pendCnt;
      navBadgeApp.classList.remove('hidden');
    } else navBadgeApp.classList.add('hidden');
  }
  const mobBadgeApp = document.getElementById('badge-mobile-pending-app');
  if (mobBadgeApp) {
    if (pendCnt > 0) {
      mobBadgeApp.textContent = pendCnt;
      mobBadgeApp.classList.remove('hidden');
    } else mobBadgeApp.classList.add('hidden');
  }

  let filtered = appOrders;
  if (sysState.appRequestsFilter === 'PENDIENTES') {
    filtered = appOrders.filter((tx) => ['PENDIENTE_RECETA', 'EN_PREPARACION'].includes(tx.estado_pedido));
  } else if (sysState.appRequestsFilter === 'ATENDIDAS') {
    filtered = appOrders.filter((tx) => ['COMPLETADO', 'RECHAZADO_RECETA'].includes(tx.estado_pedido));
  }

  if (!filtered.length) {
    container.innerHTML = `
      <div class="p-10 text-center bg-white rounded-3xl border border-slate-200">
        <span class="text-3xl">📱</span>
        <p class="font-extrabold text-slate-700 mt-2">No hay solicitudes en este filtro.</p>
        <p class="text-xs text-slate-400">Los pedidos enviados desde la app de pacientes aparecerán aquí.</p>
      </div>`;
    return;
  }

  container.innerHTML = filtered.map((tx) => {
    const isPending = ['PENDIENTE_RECETA', 'EN_PREPARACION'].includes(tx.estado_pedido);
    const itemsList = (tx.items || []).map((i) =>
      `<li class="flex justify-between py-1 border-b border-slate-100 last:border-b-0">
        <span><strong>${i.cantidad_presentacion}x ${i.presentacion}</strong> ${i.nombre_comercial} <span class="text-slate-400">(${i.unidades_minimas_descontadas} unid. mín.)</span></span>
        <span class="font-bold text-slate-800">${formatRD(i.subtotal)}</span>
      </li>`
    ).join('');

    const cleanPhone = (tx.cliente_telefono || '').replace(/\D/g, '');
    const waMsg = encodeURIComponent(`Hola ${tx.cliente_nombre}, le saludamos de Farmacia Davalsi respecto a su solicitud #${tx.codigo_orden}.`);
    const waLink = cleanPhone ? `https://wa.me/${cleanPhone.startsWith('1') ? cleanPhone : '1' + cleanPhone}?text=${waMsg}` : '#';

    return `
      <div class="bg-white rounded-3xl p-5 border ${isPending ? 'border-amber-300 shadow-md' : 'border-slate-200'} space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2.5">
            <span class="px-2.5 py-1 rounded-xl bg-slate-100 font-mono font-bold text-xs text-slate-800">#${tx.codigo_orden}</span>
            <span class="text-xs text-slate-400 font-medium">${tx.fecha_hora}</span>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-extrabold ${
            tx.estado_pedido === 'COMPLETADO'
              ? 'bg-emerald-100 text-emerald-800'
              : tx.estado_pedido === 'RECHAZADO_RECETA'
              ? 'bg-rose-100 text-rose-800'
              : 'bg-amber-100 text-amber-900 animate-pulse'
          }">${tx.estado_pedido}</span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div class="space-y-1">
            <p class="font-bold text-sm text-slate-900">${tx.cliente_nombre}</p>
            <p class="text-slate-500 font-mono">📞 ${tx.cliente_telefono}</p>
            <p class="text-slate-600">📍 ${tx.cliente_direccion || 'Entrega en farmacia'}</p>
            <p class="text-slate-500">🛡️ Seguro: <strong>${tx.seguro_ars || 'Sin Seguro'}</strong> • Pago: <strong>${tx.metodo_pago}</strong></p>
          </div>

          <div class="bg-slate-50 p-3 rounded-2xl border border-slate-200 space-y-1.5">
            <p class="font-extrabold text-[11px] uppercase text-slate-500">Medicamentos Solicitados:</p>
            <ul class="space-y-1 text-slate-800">${itemsList}</ul>
            <div class="pt-2 border-t border-slate-200 flex justify-between font-extrabold text-sm text-slate-900">
              <span>Total a Cobrar:</span>
              <span class="text-teal-700">${formatRD(tx.total)}</span>
            </div>
          </div>
        </div>

        <!-- Asignación de Delivery y Lanzamiento del Mapa en Tiempo Real -->
        ${!String(tx.cliente_direccion || '').includes('RETIRO') && tx.estado_pedido !== 'RECHAZADO_RECETA' ? `
          <div class="p-3 rounded-2xl bg-teal-50/70 border border-teal-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
              <span class="font-extrabold text-teal-900 whitespace-nowrap">🛵 Asignar Delivery:</span>
              <select id="req-courier-sel-${tx.id}" class="flex-1 min-w-[170px] px-2.5 py-1.5 rounded-xl border border-teal-300 bg-white font-bold text-xs text-slate-800">
                ${buildDeliveryCourierOptionsHtml()}
              </select>
              ${!(sysState.deliveryCouriers && sysState.deliveryCouriers.length) ? `
                <button type="button" onclick="openPosStaffRbacModal()" class="px-2.5 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-extrabold text-[11px] cursor-pointer">
                  ➕ Registrar Repartidor
                </button>
              ` : ''}
            </div>
            <div class="flex items-center gap-1.5">
              <button type="button" onclick="dispatchAppOrderWithDelivery(${tx.id}, '${escapeBarcodeXml(tx.codigo_orden)}', 'req-courier-sel-${tx.id}')" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs shadow cursor-pointer flex items-center gap-1.5">
                <span>🚀</span> <span>Mandar Pedido y Abrir Mapa</span>
              </button>
              <button type="button" onclick="openPosDeliveryTrackingModal('${escapeBarcodeXml(tx.codigo_orden)}')" class="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs cursor-pointer">
                🗺️ Ver Mapa
              </button>
            </div>
          </div>
        ` : ''}

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div class="flex items-center gap-2">
            ${tx.receta_imagen_url ? `
              <button onclick="openPrescriptionModal(${tx.id})" class="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 font-bold text-xs flex items-center gap-1.5">
                <span>👁️</span> <span>Ver Receta Médica</span>
              </button>
            ` : '<span class="text-xs text-slate-400">Sin receta adjunta</span>'}
            ${cleanPhone ? `
              <a href="${waLink}" target="_blank" class="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs flex items-center gap-1.5">
                <span>💬</span> <span>WhatsApp Cliente</span>
              </a>
            ` : ''}
          </div>

          ${isPending ? `
            <div class="flex items-center gap-2">
              <button onclick="quickApproveOrder(${tx.id})" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow">
                ✅ Aprobar Despacho
              </button>
              <button onclick="quickRejectOrder(${tx.id})" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow">
                ❌ Rechazar
              </button>
            </div>
          ` : `<p class="text-xs text-slate-400 font-semibold">Atendido por: ${tx.atendido_por || 'Farmacéutico'}</p>`}
        </div>
      </div>
    `;
  }).join('');
}

function setAppRequestsFilter(filter) {
  sysState.appRequestsFilter = filter;
  ['TODAS', 'PENDIENTES', 'ATENDIDAS'].forEach((f) => {
    const b = document.getElementById(`filter-app-${f}`);
    if (b) {
      if (f === filter) {
        b.className = 'px-4 py-2 rounded-2xl text-xs font-extrabold transition bg-slate-900 text-white shadow';
      } else {
        b.className = 'px-4 py-2 rounded-2xl text-xs font-bold transition bg-white text-slate-700 border border-slate-300 hover:bg-slate-50';
      }
    }
  });
  renderAppRequests();
}

async function quickRejectOrder(orderId) {
  const mot = window.prompt('Motivo del rechazo de la solicitud (se notificará al paciente y se reintegrará el stock):', 'Receta no válida o ilegible');
  if (!mot) return;
  sysState.activeReviewOrderId = orderId;
  const inpNote = document.getElementById('rx-pharmacist-note');
  if (inpNote) inpNote.value = mot;
  await submitPrescriptionReview('RECHAZAR');
}

/* =========================================================================
   RECETAS MÉDICAS (Screenshot 3: + Nueva Receta, Filtros y Despacho)
   ========================================================================= */

async function loadSysPrescriptions(fid) {
  const id = fid || sysState.authenticatedPharmacy.id;
  const res = await fetch(`/api/prescriptions?farmacia_id=${id}`);
  const data = await res.json();
  if (data.ok) {
    sysState.prescriptions = data.prescriptions;
    renderPrescriptions();
  }
}

function renderPrescriptions() {
  const container = document.getElementById('prescriptions-list-container');
  if (!container) return;

  const rxs = sysState.prescriptions || [];
  const pendCnt = rxs.filter((r) => r.estado === 'PENDIENTE').length;
  const despCnt = rxs.filter((r) => r.estado === 'DESPACHADA').length;

  const bTodas = document.getElementById('cnt-rx-todas');
  if (bTodas) bTodas.textContent = rxs.length;
  const bPend = document.getElementById('cnt-rx-pendientes');
  if (bPend) bPend.textContent = pendCnt;
  const bDesp = document.getElementById('cnt-rx-despachadas');
  if (bDesp) bDesp.textContent = despCnt;

  const bNav = document.getElementById('badge-sys-pending-rx');
  if (bNav) {
    if (pendCnt > 0) {
      bNav.textContent = pendCnt;
      bNav.classList.remove('hidden');
    } else bNav.classList.add('hidden');
  }
  const bMob = document.getElementById('badge-mobile-pending-rx');
  if (bMob) {
    if (pendCnt > 0) {
      bMob.textContent = pendCnt;
      bMob.classList.remove('hidden');
    } else bMob.classList.add('hidden');
  }

  let filtered = rxs;
  if (sysState.prescriptionsFilter === 'PENDIENTES') {
    filtered = rxs.filter((r) => r.estado === 'PENDIENTE');
  } else if (sysState.prescriptionsFilter === 'DESPACHADAS') {
    filtered = rxs.filter((r) => r.estado === 'DESPACHADA');
  }

  if (!filtered.length) {
    container.innerHTML = `
      <div class="p-10 text-center bg-white rounded-3xl border border-slate-200">
        <span class="text-3xl">📋</span>
        <p class="font-extrabold text-slate-700 mt-2">No hay recetas médicas en este filtro.</p>
        <p class="text-xs text-slate-400">Pulsa "+ Nueva receta" para registrar recetas de pacientes con archivo digital.</p>
      </div>`;
    return;
  }

  container.innerHTML = filtered.map((rx) => {
    const isPending = rx.estado === 'PENDIENTE';
    const imgUrl = rx.receta_imagen_url || '';
    return `
      <div class="bg-white rounded-3xl p-5 border ${isPending ? 'border-amber-300 shadow-md' : 'border-slate-200'} space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div class="flex items-center gap-2.5">
            <span class="px-2.5 py-1 rounded-xl bg-slate-900 text-white font-mono font-bold text-xs">${rx.codigo_receta}</span>
            <span class="text-xs text-slate-400 font-medium">Fecha: ${rx.fecha_emision}</span>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-extrabold ${
            isPending ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-800'
          }">${rx.estado}</span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div class="space-y-1">
            <p class="font-bold text-sm text-slate-900">👤 Paciente: ${rx.paciente_nombre}</p>
            <p class="text-slate-500 font-mono">Cédula: ${rx.paciente_cedula || 'N/D'} • Tel: ${rx.paciente_telefono || 'N/D'}</p>
            <p class="text-slate-700 pt-1">🩺 Médico: <strong>${rx.medico_nombre}</strong> (Exeq: ${rx.medico_exequatur || 'N/D'})</p>
            <p class="text-slate-500">🏥 Centro: ${rx.centro_medico || 'Clínica / Hospital'}</p>
          </div>

          <div class="bg-teal-50/50 p-3.5 rounded-2xl border border-teal-200 space-y-1.5">
            <p class="font-extrabold text-[11px] uppercase text-teal-900">Medicamentos Prescritos:</p>
            <p class="font-bold text-slate-800 text-sm">${rx.medicamentos_prescritos}</p>
            ${rx.diagnostico ? `<p class="text-teal-700 text-[11px]">Diagnóstico: <em>${rx.diagnostico}</em></p>` : ''}
            ${!isPending && rx.despachado_por ? `<p class="text-[10px] text-slate-400 pt-1 border-t border-teal-200">Despachado por: ${rx.despachado_por} (${rx.fecha_despacho || ''})</p>` : ''}
          </div>
        </div>

        <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          ${imgUrl ? `
            <button onclick="viewPrescriptionImage('${escapeQuote(imgUrl)}', '${escapeQuote(rx.codigo_receta)}', '${escapeQuote(rx.paciente_nombre)}')" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 cursor-pointer">
              <span>👁️</span> <span>Ver Receta Digital</span>
            </button>
          ` : `<span class="text-[11px] text-slate-400 font-semibold">Sin imagen adjunta</span>`}

          ${isPending ? `
            <button onclick="dispatchPrescriptionDirect(${rx.id})" class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs shadow flex items-center gap-1.5">
              <span>✅</span> <span>Marcar como Despachada</span>
            </button>
          ` : `<span class="text-xs font-bold text-emerald-700 flex items-center gap-1"><span>✓</span> Receta archivada y despachada</span>`}
        </div>
      </div>
    `;
  }).join('');
}

function setPrescriptionsFilter(filter) {
  sysState.prescriptionsFilter = filter;
  ['TODAS', 'PENDIENTES', 'DESPACHADAS'].forEach((f) => {
    const b = document.getElementById(`filter-rx-${f}`);
    if (b) {
      if (f === filter) {
        b.className = 'px-4 py-2 rounded-2xl text-xs font-extrabold transition bg-slate-900 text-white shadow';
      } else {
        b.className = 'px-4 py-2 rounded-2xl text-xs font-bold transition bg-white text-slate-700 border border-slate-300 hover:bg-slate-50';
      }
    }
  });
  renderPrescriptions();
}

function openNewPrescriptionModal() {
  showModal('new-prescription-modal');
}

function closeNewPrescriptionModal() {
  hideModal('new-prescription-modal');
}

function setPresetSampleRx() {
  const inp = document.getElementById('rx-in-img-url');
  if (inp) inp.value = '';
}

async function submitNewPrescription(event) {
  event.preventDefault();
  const payload = {
    farmacia_id: sysState.authenticatedPharmacy.id,
    paciente_nombre: document.getElementById('rx-in-paciente').value.trim(),
    paciente_cedula: document.getElementById('rx-in-cedula').value.trim(),
    paciente_telefono: document.getElementById('rx-in-telefono').value.trim(),
    medico_nombre: document.getElementById('rx-in-medico').value.trim(),
    medico_exequatur: document.getElementById('rx-in-exequatur').value.trim(),
    centro_medico: document.getElementById('rx-in-centro').value.trim(),
    medicamentos_prescritos: document.getElementById('rx-in-medicamentos').value.trim(),
    diagnostico: document.getElementById('rx-in-diagnostico').value.trim(),
    receta_imagen_url: (document.getElementById('rx-in-img-url')?.value || '').trim(),
  };

  const res = await fetch('/api/prescriptions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.ok) {
    showToast(data.error || 'Error al guardar receta.', 'error');
    return;
  }

  closeNewPrescriptionModal();
  showToast(`Receta ${data.prescription.codigo_receta} guardada exitosamente.`);
  loadSysPrescriptions();
}

async function dispatchPrescriptionDirect(recetaId) {
  const res = await fetch('/api/prescriptions/dispatch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      farmacia_id: sysState.authenticatedPharmacy.id,
      receta_id: recetaId,
      despachado_por: sysState.authenticatedPharmacy.usuario_actual || 'Farmacéutico',
    }),
  });
  const data = await res.json();
  if (data.ok) {
    showToast('Receta marcada como despachada.');
    loadSysPrescriptions();
  }
}

function viewPrescriptionImage(url, code, patient) {
  document.getElementById('rx-modal-title').textContent = `Receta Médica ${code}`;
  document.getElementById('rx-modal-subtitle').textContent = `Paciente: ${patient}`;
  document.getElementById('rx-modal-img').src = url;
  const actionsEl = document.getElementById('rx-modal-actions');
  if (actionsEl) actionsEl.classList.add('hidden');
  showModal('rx-viewer-modal');
}

function renderSysTransactionsTable() {
  const tbody = document.getElementById('sys-tx-tbody');
  if (!tbody) return;
  if (!sysState.transactions.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400">No hay transacciones registradas en este periodo.</td></tr>`;
    return;
  }

  tbody.innerHTML = sysState.transactions
    .map((tx) => {
      const details = tx.items
        .map(
          (i) =>
            `<div><strong>${i.cantidad_presentacion}x ${i.presentacion}</strong> ${i.nombre_comercial} <span class="font-mono text-teal-700">(-${i.unidades_minimas_descontadas}u)</span></div>`
        )
        .join('');
      return `
        <tr class="hover:bg-slate-50">
          <td class="py-3 px-4 font-mono font-bold text-slate-800">
            #${tx.codigo_orden}
            <span class="block text-[10px] text-slate-400 font-normal">${tx.fecha_hora}</span>
          </td>
          <td class="py-3 px-4 font-bold text-slate-800">${tx.cliente_nombre}</td>
          <td class="py-3 px-4">
            <span class="px-2.5 py-1 rounded-lg bg-slate-100 font-bold text-[11px] text-slate-700">${tx.metodo_pago}</span>
          </td>
          <td class="py-3 px-4">
            <span class="px-2.5 py-1 rounded-lg ${
              tx.seguro_ars && tx.seguro_ars !== 'Sin Seguro'
                ? 'bg-sky-50 text-sky-800 border border-sky-200 font-bold'
                : 'text-slate-400'
            } text-[11px]">
              ${tx.seguro_ars || 'Sin Seguro'}
            </span>
          </td>
          <td class="py-3 px-4 text-[11px]">${details}</td>
          <td class="py-3 px-4 text-right font-extrabold text-slate-900">${formatRD(tx.total)}</td>
          <td class="py-3 px-4 text-center">
            <button onclick="openReceiptById(${tx.id})" class="px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-[11px]">
              🧾 Recibo
            </button>
          </td>
        </tr>
      `;
    })
    .join('');
}

/* =========================================================================
   2. INVENTARIO DE MEDICAMENTOS (Screenshots 4 y 5)
   ========================================================================= */

function handleInventorySearch() {
  const inp = document.getElementById('inv-search-input');
  sysState.inventorySearchQuery = inp ? inp.value.trim().toLowerCase() : '';
  const catSelect = document.getElementById('inv-category-filter');
  if (catSelect && catSelect.value !== '__CRONICOS__') {
    sysState.inventoryFilterPill = 'TODOS';
  }
  renderInventoryTable();
}

sysState.inventorySubView = 'manage';

function openFullInventorySection(subView = 'manage') {
  switchSysTab('inventario');
  setInventoryFilterPill('TODOS');
  switchInventorySubView(subView);
}

function switchInventorySubView(mode) {
  sysState.inventorySubView = 'manage';
  const manageDiv = document.getElementById('inv-subview-manage');
  manageDiv?.classList.remove('hidden');
}

function setInventoryFilterPill(pill) {
  const mode = pill || 'TODOS';
  sysState.inventoryFilterPill = mode;
  const mapToSelect = {
    TODOS: 'TODAS',
    MEDICAMENTOS: '__MEDICAMENTOS__',
    MERCANCIA: '__MERCANCIA__',
    POR_VENCER: '__POR_VENCER__',
    VENCIDOS: '__VENCIDOS__',
    STOCK_BAJO: '__STOCK_BAJO__',
    SIN_SALIDA: '__SIN_SALIDA__',
    CRONICOS: '__CRONICOS__',
  };
  const catSelect = document.getElementById('inv-category-filter');
  if (catSelect && mapToSelect[mode]) {
    catSelect.value = mapToSelect[mode];
  }
  renderInventoryTable();
}

function isProductMerchandise(p) {
  return !!(
    p.es_mercancia ||
    p.unidades_por_blister <= 1 ||
    ['Cuidado Personal', 'Limas y Manicura', 'Higiene y Belleza'].includes(p.categoria)
  );
}

function getFilteredInventoryProducts() {
  const prods = sysState.products || [];
  let list = [...prods];

  const q = sysState.inventorySearchQuery;
  if (q) {
    list = list.filter(
      (p) =>
        (p.nombre_comercial && p.nombre_comercial.toLowerCase().includes(q)) ||
        (p.principio_activo && p.principio_activo.toLowerCase().includes(q)) ||
        (p.categoria && p.categoria.toLowerCase().includes(q)) ||
        (p.codigo_barras && p.codigo_barras.toLowerCase().includes(q)) ||
        (p.ubicacion_anaquel && p.ubicacion_anaquel.toLowerCase().includes(q)) ||
        (p.lote && p.lote.toLowerCase().includes(q))
    );
  }

  const catSelect = document.getElementById('inv-category-filter');
  const selectedCat = catSelect ? catSelect.value : 'TODAS';

  if (selectedCat === '__MEDICAMENTOS__') {
    list = list.filter((p) => !isProductMerchandise(p));
  } else if (selectedCat === '__MERCANCIA__') {
    list = list.filter((p) => isProductMerchandise(p));
  } else if (selectedCat === '__POR_VENCER__') {
    list = list.filter((p) =>
      p.vencimiento && ['CRITICO_30D', 'PREVENTIVO_90D'].includes(p.vencimiento.estado_vencimiento)
    );
  } else if (selectedCat === '__VENCIDOS__') {
    list = list.filter((p) => p.vencimiento && p.vencimiento.estado_vencimiento === 'VENCIDO');
  } else if (selectedCat === '__STOCK_BAJO__') {
    list = list.filter((p) => p.inventario && p.inventario.alerta_stock_bajo);
  } else if (selectedCat === '__SIN_SALIDA__') {
    list = list.filter((p) => p.rotacion && p.rotacion.alerta_poca_salida && !p.rotacion.es_uso_cronico);
  } else if (selectedCat === '__CRONICOS__' || sysState.inventoryFilterPill === 'CRONICOS') {
    list = list.filter((p) => p.rotacion && p.rotacion.es_uso_cronico);
  } else if (selectedCat && selectedCat !== 'TODAS') {
    list = list.filter((p) => p.categoria === selectedCat);
  }

  const sortSelect = document.getElementById('inv-sort-filter');
  const sortMode = sortSelect ? sortSelect.value : 'NOMBRE_ASC';

  list.sort((a, b) => {
    const stockA = a.inventario ? a.inventario.stock_total_unidades : 0;
    const stockB = b.inventario ? b.inventario.stock_total_unidades : 0;
    const valA = stockA * (a.precio_base || 0);
    const valB = stockB * (b.precio_base || 0);
    if (sortMode === 'STOCK_DESC') return stockB - stockA;
    if (sortMode === 'STOCK_ASC') return stockA - stockB;
    if (sortMode === 'VALOR_DESC') return valB - valA;
    if (sortMode === 'ANAQUEL_ASC') {
      return (a.ubicacion_anaquel || '').localeCompare(b.ubicacion_anaquel || '');
    }
    if (sortMode === 'VENCE_ASC') {
      return (a.fecha_vencimiento || '').localeCompare(b.fecha_vencimiento || '');
    }
    return (a.nombre_comercial || '').localeCompare(b.nombre_comercial || '');
  });

  return list;
}

function renderInventoryTable() {
  const tbody = document.getElementById('inventory-tbody');
  if (!tbody) return;

  const prods = sysState.products || [];
  const todosCnt = prods.length;
  const mercanciaCnt = prods.filter((p) => isProductMerchandise(p)).length;
  const medicamentosCnt = prods.filter((p) => !isProductMerchandise(p)).length;
  const porVencerCnt = prods.filter((p) =>
    ['CRITICO_30D', 'PREVENTIVO_90D'].includes(p.vencimiento.estado_vencimiento)
  ).length;
  const vencidosCnt = prods.filter((p) => p.vencimiento.estado_vencimiento === 'VENCIDO').length;
  const stockBajoCnt = prods.filter((p) => p.inventario.alerta_stock_bajo).length;
  const sinSalidaCnt = prods.filter((p) => p.rotacion && p.rotacion.alerta_poca_salida && !p.rotacion.es_uso_cronico).length;
  const cronicosCnt = prods.filter((p) => p.rotacion && p.rotacion.es_uso_cronico).length;

  let globalUnits = 0;
  let globalBoxes = 0;
  let globalValue = 0;
  prods.forEach((p) => {
    const u = p.inventario ? p.inventario.stock_total_unidades : 0;
    const c = p.inventario ? p.inventario.cajas_disponibles : 0;
    globalUnits += u;
    globalBoxes += c;
    globalValue += u * (p.precio_base || 0);
  });

  // Update Top KPI Cards
  const kpiTotalItems = document.getElementById('inv-kpi-total-items');
  if (kpiTotalItems) kpiTotalItems.textContent = `${todosCnt} artículos`;
  const kpiSplit = document.getElementById('inv-kpi-split-types');
  if (kpiSplit) kpiSplit.textContent = `${medicamentosCnt} Medicamentos • ${mercanciaCnt} Mercancías`;
  const kpiTotalUnits = document.getElementById('inv-kpi-total-units');
  if (kpiTotalUnits) kpiTotalUnits.textContent = `${globalUnits.toLocaleString('es-DO')} unid.`;
  const kpiBoxes = document.getElementById('inv-kpi-boxes-equiv');
  if (kpiBoxes) kpiBoxes.textContent = `Equiv. a ${globalBoxes.toLocaleString('es-DO')} cajas cerradas`;
  const kpiTotalVal = document.getElementById('inv-kpi-total-value');
  if (kpiTotalVal) kpiTotalVal.textContent = formatRD(globalValue);
  const kpiAlerts = document.getElementById('inv-kpi-alerts-summary');
  if (kpiAlerts) kpiAlerts.textContent = `${stockBajoCnt} Stock Bajo • ${porVencerCnt} Por Vencer`;
  const kpiExp = document.getElementById('inv-kpi-expired-summary');
  if (kpiExp) kpiExp.textContent = `${vencidosCnt} Vencidos`;

  // Populate unified category & status filter options dynamically (sin subgrupo de categorías específicas)
  const catSelect = document.getElementById('inv-category-filter');
  if (catSelect) {
    const prevCat = catSelect.value || 'TODAS';
    const sel = (v) => (v === prevCat ? ' selected' : '');
    catSelect.innerHTML =
      `<option value="TODAS"${sel('TODAS')}>📂 Todos (Medicamentos y Mercancías · ${todosCnt})</option>` +
      `<option value="__MEDICAMENTOS__"${sel('__MEDICAMENTOS__')}>💊 Medicamentos (${medicamentosCnt})</option>` +
      `<option value="__MERCANCIA__"${sel('__MERCANCIA__')}>🧴 Mercancías (${mercanciaCnt})</option>` +
      `<option value="__POR_VENCER__"${sel('__POR_VENCER__')}>⏳ Por vencer (${porVencerCnt})</option>` +
      `<option value="__VENCIDOS__"${sel('__VENCIDOS__')}>🔴 Vencidos (${vencidosCnt})</option>` +
      `<option value="__STOCK_BAJO__"${sel('__STOCK_BAJO__')}>⚠️ Stock bajo (${stockBajoCnt})</option>` +
      `<option value="__SIN_SALIDA__"${sel('__SIN_SALIDA__')}>📉 Sin salida (${sinSalidaCnt})</option>`;
  }

  // Update Pill Badges
  const elTodos = document.getElementById('cnt-inv-todos');
  if (elTodos) elTodos.textContent = todosCnt;
  const elMerch = document.getElementById('cnt-inv-mercancia');
  if (elMerch) elMerch.textContent = mercanciaCnt;
  const elMed = document.getElementById('cnt-inv-medicamentos');
  if (elMed) elMed.textContent = medicamentosCnt;
  const elPorVenc = document.getElementById('cnt-inv-por-vencer');
  if (elPorVenc) elPorVenc.textContent = porVencerCnt;
  const elVenc = document.getElementById('cnt-inv-vencidos');
  if (elVenc) elVenc.textContent = vencidosCnt;
  const elBajo = document.getElementById('cnt-inv-stock-bajo');
  if (elBajo) elBajo.textContent = stockBajoCnt;
  const elSinSalida = document.getElementById('cnt-inv-sin-salida');
  if (elSinSalida) elSinSalida.textContent = sinSalidaCnt;
  const elCronicos = document.getElementById('cnt-inv-cronicos');
  if (elCronicos) elCronicos.textContent = cronicosCnt;

  const list = getFilteredInventoryProducts();
  const showingCounter = document.getElementById('inv-showing-counter');
  if (showingCounter) {
    showingCounter.textContent = `Mostrando ${list.length} de ${todosCnt} artículos registrados`;
  }

  const tfoot = document.getElementById('inventory-tfoot');

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="py-10 text-center text-slate-400 font-semibold">No se encontraron artículos con los filtros aplicados.</td></tr>`;
    if (tfoot) tfoot.innerHTML = '';
    renderPrintableInventorySheetPreview();
    return;
  }

  let filteredUnits = 0;
  let filteredVal = 0;

  tbody.innerHTML = list
    .map((p, idx) => {
      const inv = p.inventario;
      const v = p.vencimiento;
      const isMerch = isProductMerchandise(p);
      const lineValue = (inv.stock_total_unidades || 0) * (p.precio_base || 0);
      filteredUnits += inv.stock_total_unidades || 0;
      filteredVal += lineValue;

      const expBadge =
        v.estado_vencimiento === 'VENCIDO'
          ? `<span class="px-2.5 py-1 rounded-full bg-rose-100 text-rose-800 font-extrabold text-[10px]">🔴 Vencido (${v.fecha_vencimiento})</span>`
          : v.estado_vencimiento === 'CRITICO_30D'
          ? `<span class="px-2.5 py-1 rounded-full bg-orange-100 text-orange-800 font-extrabold text-[10px]">🟠 ${v.dias_para_vencer}d (${v.fecha_vencimiento})</span>`
          : v.estado_vencimiento === 'PREVENTIVO_90D'
          ? `<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-bold text-[10px]">🟡 ${v.dias_para_vencer}d (${v.fecha_vencimiento})</span>`
          : `<span class="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 font-semibold text-[10px]">🟢 Vigente (${v.fecha_vencimiento})</span>`;

      return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100 last:border-b-0">
          <td class="py-3 px-2.5 text-center font-mono font-bold text-slate-400">${idx + 1}</td>
          <td class="py-3 px-3">
            <div class="flex items-center gap-1.5 mb-0.5">
              <span class="px-2 py-0.5 rounded text-[9px] font-extrabold ${
                isMerch ? 'bg-teal-100 text-teal-800' : 'bg-sky-100 text-sky-800'
              }">${isMerch ? '🧴 Mercancía' : '💊 Medicamento'}</span>
              ${
                p.rotacion && p.rotacion.es_uso_cronico
                  ? `<span class="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-purple-100 text-purple-900 border border-purple-300" title="${p.rotacion.descripcion || 'Salida mensual continua por pacientes crónicos. No es producto estancado.'}">🩺 Uso Crónico (${p.rotacion.unidades_vendidas_mes || 0}u/mes)</span>`
                  : (p.rotacion && p.rotacion.alerta_poca_salida
                      ? `<span class="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300" title="${p.rotacion.descripcion || 'Baja rotación real'}">📉 Sin Salida Real (${p.rotacion.unidades_vendidas_mes || 0}u/mes)</span>`
                      : '')
              }
              <p class="font-extrabold text-slate-900">${p.nombre_comercial}</p>
            </div>
            <p class="text-[11px] text-teal-700 font-medium">${p.principio_activo}${
              p.concentracion ? ' • ' + p.concentracion : ''
            }</p>
            <p class="text-[10px] text-slate-400 font-mono">${
              p.laboratorio ? p.laboratorio + ' • ' : ''
            }Código: ${p.codigo_barras}</p>
          </td>
          <td class="py-3 px-3">
            <span class="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold text-[10px] block w-fit mb-1">${
              p.categoria
            }</span>
            <span class="text-[11px] font-mono text-slate-600">📍 Anaquel: <strong class="text-slate-900">${
              p.ubicacion_anaquel || 'A-01'
            }</strong></span>
          </td>
          <td class="py-3 px-3 text-center bg-teal-50/30">
            ${
              isMerch
                ? `
              <div class="font-mono font-bold text-xs sm:text-sm">
                <span class="text-teal-900 font-extrabold">${inv.stock_total_unidades} unidades</span>
                ${
                  inv.cajas_disponibles > 0
                    ? `<span class="text-slate-600 text-xs font-semibold"> (${inv.cajas_disponibles} cj de ${inv.unidades_por_caja}u)</span>`
                    : ''
                }
              </div>
              <p class="text-[10px] text-slate-400 font-medium mt-0.5">Conteo por unidad / pieza</p>
            `
                : `
              <div class="font-mono font-bold text-xs sm:text-sm">
                <span class="text-teal-900 font-extrabold">${inv.stock_total_unidades}u</span> /
                <span class="text-sky-800">${inv.blisters_disponibles}bl</span> /
                <span class="text-slate-700">${inv.cajas_disponibles}cj</span>
              </div>
              <p class="text-[10px] text-slate-400 font-medium mt-0.5">${inv.desglose_fisico.texto}</p>
            `
            }
            ${
              inv.alerta_stock_bajo
                ? `<span class="mt-1 inline-block px-1.5 py-0.2 rounded bg-rose-100 text-rose-800 font-extrabold text-[9px]">⚠️ Stock bajo</span>`
                : ''
            }
          </td>
          <td class="py-3 px-3">
            <div>${expBadge}</div>
          </td>
          <td class="py-3 px-3 text-right font-extrabold text-slate-900 text-sm">
            ${formatRD(p.precio_base)}
            <p class="text-[10px] text-slate-400 font-normal">por ${
              p.unidad_minima_nombre || 'unidad'
            }</p>
          </td>
          <td class="py-3 px-3 text-right font-mono font-black text-emerald-800 bg-emerald-50/30 text-sm">
            ${formatRD(lineValue)}
            <p class="text-[9px] text-slate-400 font-sans font-normal">${inv.stock_total_unidades}u × ${formatRD(p.precio_base)}</p>
          </td>
          <td class="py-3 px-3 text-center no-print">
            <div class="inline-flex items-center gap-1">
              <button
                onclick="openReplenishModal(${p.id})"
                title="Entrada de compra / Sumar stock o fijar valor real"
                class="w-7 h-7 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs flex items-center justify-center shadow-xs cursor-pointer"
              >
                +
              </button>
              <button
                onclick="openAdjustStockModal(${p.id})"
                title="Ajustar / Corregir stock físico (errores de conteo o merma)"
                class="w-7 h-7 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 font-bold text-xs flex items-center justify-center cursor-pointer"
              >
                ⚖️
              </button>
              <button
                onclick="openBarcodeLabelsModal(${p.id})"
                title="Imprimir etiqueta de precio y código de barras"
                class="w-7 h-7 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-300 font-bold text-xs flex items-center justify-center cursor-pointer"
              >
                🏷️
              </button>
              ${(['CAJERO', 'VENDEDOR'].includes(((sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.rol_actual) || '').toUpperCase())) ? '' : `
              <button
                onclick="openLotWriteOffModal(${p.id})"
                title="Dar de baja por merma, rotura o vencimiento"
                class="w-7 h-7 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold text-xs flex items-center justify-center cursor-pointer"
              >
                🗑️
              </button>
              <button
                onclick="openProductMovementsModal(${p.id})"
                title="Historial de movimientos (Kárdex)"
                class="w-7 h-7 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-300 font-bold text-xs flex items-center justify-center cursor-pointer"
              >
                🕒
              </button>
              <button
                onclick="openEditProductModal(${p.id})"
                title="Editar producto, precio, ubicación y vencimiento"
                class="w-7 h-7 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 font-bold text-xs flex items-center justify-center cursor-pointer"
              >
                ✏️
              </button>
              <button
                onclick="confirmDeleteProduct(${p.id})"
                title="Eliminar producto"
                class="w-7 h-7 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-bold text-xs flex items-center justify-center cursor-pointer"
              >
                🗑️
              </button>
              `}
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  if (tfoot) {
    tfoot.innerHTML = `
      <tr>
        <td colspan="3" class="py-3.5 px-4 text-right uppercase tracking-wider text-[11px] text-slate-300">
          TOTALES DEL INVENTARIO LISTADO (${list.length} artículos):
        </td>
        <td class="py-3.5 px-3 text-center font-mono text-sm text-teal-300 font-black">
          ${filteredUnits.toLocaleString('es-DO')} unidades
        </td>
        <td colspan="2" class="py-3.5 px-3 text-right uppercase text-[10px] text-slate-400">
          Valuación Total en Stock:
        </td>
        <td class="py-3.5 px-3 text-right font-mono text-sm text-emerald-400 font-black">
          ${formatRD(filteredVal)}
        </td>
        <td class="no-print"></td>
      </tr>
    `;
  }

  renderPrintableInventorySheetPreview();
}

function openEditProductModal(productId) {
  const currentRole = sysState.authenticatedPharmacy ? (sysState.authenticatedPharmacy.rol_actual || 'ADMINISTRADOR').toUpperCase() : 'ADMINISTRADOR';
  if (currentRole === 'CAJERO' || currentRole === 'VENDEDOR') {
    showToast('🔒 Acceso denegado: El Cajero solo tiene permisos de consulta y venta. La edición de productos y precios requiere Regente o Administrador.', 'error');
    return;
  }
  const p = sysState.products.find((x) => x.id === productId);
  if (!p) return;
  document.getElementById('edit-prod-id').value = p.id;
  document.getElementById('edit-prod-name').value = p.nombre_comercial;
  document.getElementById('edit-prod-active').value = p.principio_activo;
  const editPresSel = document.getElementById('edit-prod-presentation');
  if (editPresSel) {
    const presVal = (p.unidad_minima_nombre || 'Tabletas').trim();
    const hasOpt = Array.from(editPresSel.options).some((o) => o.value === presVal);
    if (!hasOpt && presVal) {
      const opt = document.createElement('option');
      opt.value = presVal;
      opt.textContent = presVal;
      editPresSel.appendChild(opt);
    }
    editPresSel.value = presVal || 'Tabletas';
  }
  document.getElementById('edit-prod-conc').value = p.concentracion || '';
  document.getElementById('edit-prod-lab').value = p.laboratorio || '';
  document.getElementById('edit-prod-shelf').value = p.ubicacion_anaquel;
  document.getElementById('edit-prod-cat').value = p.categoria;
  document.getElementById('edit-prod-price').value = p.precio_base;
  document.getElementById('edit-prod-u-blister').value = p.unidades_por_blister;
  const editUCaja = document.getElementById('edit-prod-u-caja');
  if (editUCaja) {
    editUCaja.value = (p.inventario && p.inventario.unidades_por_caja) || p.unidades_por_caja || (p.unidades_por_blister * p.blisters_por_caja);
  }
  document.getElementById('edit-prod-min-stock').value = p.stock_minimo_alerta;
  const editLoteEl = document.getElementById('edit-prod-lote');
  if (editLoteEl) editLoteEl.value = p.lote || '';
  const editExpVal = (p.fecha_vencimiento && !String(p.fecha_vencimiento).startsWith('209')) ? p.fecha_vencimiento : '';
  document.getElementById('edit-prod-expiry').value = editExpVal;
  const editBarcodeEl = document.getElementById('edit-prod-barcode');
  if (editBarcodeEl) editBarcodeEl.value = p.codigo_barras || '';
  document.getElementById('edit-prod-rx').checked = !!p.requiere_receta;

  const realStockInp = document.getElementById('edit-prod-real-stock');
  if (realStockInp) realStockInp.value = p.inventario.stock_total_unidades;
  const realCostInp = document.getElementById('edit-prod-real-cost');
  if (realCostInp) realCostInp.value = (p.precio_base * 0.7).toFixed(2);
  const auditReasonInp = document.getElementById('edit-prod-audit-reason');
  if (auditReasonInp) auditReasonInp.value = 'Corrección por error de digitación / Ajuste de valor real';

  document.getElementById('edit-product-modal').classList.remove('hidden');
  document.getElementById('edit-product-modal').classList.add('flex');
  if (typeof refreshEditProductBarcodePreview === 'function') refreshEditProductBarcodePreview();
}
function _old_openEditProductModal(productId) {
  const p = sysState.products.find((prod) => prod.id === productId);
  if (!p) return;
  document.getElementById('edit-prod-id').value = p.id;
  document.getElementById('edit-prod-name').value = p.nombre_comercial;
  document.getElementById('edit-prod-active').value = p.principio_activo;
  document.getElementById('edit-prod-conc').value = p.concentracion || '';
  document.getElementById('edit-prod-lab').value = p.laboratorio || '';
  document.getElementById('edit-prod-shelf').value = p.ubicacion_anaquel || '';
  document.getElementById('edit-prod-cat').value = p.categoria;
  document.getElementById('edit-prod-price').value = p.precio_base;
  document.getElementById('edit-prod-u-blister').value = p.unidades_por_blister;
  const editUCaja = document.getElementById('edit-prod-u-caja');
  if (editUCaja) {
    editUCaja.value = (p.inventario && p.inventario.unidades_por_caja) || p.unidades_por_caja || (p.unidades_por_blister * p.blisters_por_caja);
  }
  document.getElementById('edit-prod-min-stock').value = p.stock_minimo_alerta;
  const editLoteEl = document.getElementById('edit-prod-lote');
  if (editLoteEl) editLoteEl.value = p.lote || '';
  const editExpVal = (p.fecha_vencimiento && !String(p.fecha_vencimiento).startsWith('209')) ? p.fecha_vencimiento : '';
  document.getElementById('edit-prod-expiry').value = editExpVal;
  document.getElementById('edit-prod-rx').checked = !!p.requiere_receta;
  showModal('edit-product-modal');
}

function closeEditProductModal() {
  hideModal('edit-product-modal');
}

function openAdjustStockModal(productId) {
  const p = sysState.products.find((prod) => prod.id === productId);
  if (!p) return;
  document.getElementById('adj-prod-id').value = p.id;
  document.getElementById('adj-prod-name').textContent = p.nombre_comercial;
  document.getElementById('adj-prod-sub').textContent = `${p.principio_activo || p.categoria} • Anaquel: ${p.ubicacion_anaquel || 'General'}`;
  document.getElementById('adj-current-stock-badge').textContent = `${p.inventario.stock_total_unidades} unid. mínimas`;
  document.getElementById('adj-current-breakdown').textContent = `Equivalente actual: ${p.inventario.desglose_fisico.texto} (${p.inventario.cajas_disponibles} Cajas, ${p.inventario.blisters_disponibles} Blísteres)`;
  document.getElementById('adj-new-units').value = p.inventario.stock_total_unidades;
  document.getElementById('adj-reason-select').value = 'Conteo físico / Cuadratura periódica';
  document.getElementById('adj-reason-custom').value = '';
  document.getElementById('adj-reason-custom').classList.add('hidden');
  showModal('adjust-stock-modal');
}

function closeAdjustStockModal() {
  hideModal('adjust-stock-modal');
}

function handleAdjustReasonChange() {
  const sel = document.getElementById('adj-reason-select').value;
  const custom = document.getElementById('adj-reason-custom');
  if (sel === 'OTRO') {
    custom.classList.remove('hidden');
    custom.focus();
  } else {
    custom.classList.add('hidden');
  }
}

async function submitAdjustStock(event) {
  event.preventDefault();
  const prodId = parseInt(document.getElementById('adj-prod-id').value, 10);
  const newUnits = parseInt(document.getElementById('adj-new-units').value, 10);
  if (isNaN(newUnits) || newUnits < 0) {
    showToast('Ingresa una cantidad de stock válida (mayor o igual a 0).', 'error');
    return;
  }

  let motivo = document.getElementById('adj-reason-select').value;
  if (motivo === 'OTRO') {
    motivo = document.getElementById('adj-reason-custom').value.trim() || 'Ajuste manual sin especificar';
  }

  const user = sysState.authenticatedPharmacy
    ? `${sysState.authenticatedPharmacy.usuario_actual || sysState.authenticatedPharmacy.usuario_admin} (${sysState.authenticatedPharmacy.rol_actual || 'ADMIN'})`
    : 'Farmacéutico';

  try {
    const res = await fetch('/api/inventory/adjust', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: sysState.authenticatedPharmacy.id,
        producto_id: prodId,
        nuevo_stock_unidades: newUnits,
        motivo: motivo,
        usuario: user,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'No se pudo ajustar el stock.', 'error');
      return;
    }

    closeAdjustStockModal();
    showToast(`Stock corregido a ${newUnits} unidades mínimas.`);
    await loadSysProducts(sysState.authenticatedPharmacy.id);
  } catch (err) {
    showToast('Error de conexión al ajustar stock.', 'error');
  }
}

async function submitEditProduct(event) {
  event.preventDefault();
  const prodId = parseInt(document.getElementById('edit-prod-id').value, 10);
  const realStockVal = parseInt(document.getElementById('edit-prod-real-stock').value, 10);
  const auditReason = document.getElementById('edit-prod-audit-reason').value.trim();
  const usuarioActual = sysState.authenticatedPharmacy ? (sysState.authenticatedPharmacy.usuario_actual || sysState.authenticatedPharmacy.usuario_admin) : 'Administrador';

  const payload = {
    farmacia_id: sysState.authenticatedPharmacy.id,
    producto_id: prodId,
    codigo_barras: (document.getElementById('edit-prod-barcode')?.value || '').trim(),
    nombre_comercial: document.getElementById('edit-prod-name').value.trim(),
    principio_activo: document.getElementById('edit-prod-active').value.trim(),
    unidad_minima_nombre: document.getElementById('edit-prod-presentation')?.value || 'Tableta',
    concentracion: document.getElementById('edit-prod-conc').value.trim(),
    laboratorio: document.getElementById('edit-prod-lab').value.trim(),
    ubicacion_anaquel: document.getElementById('edit-prod-shelf').value.trim(),
    categoria: document.getElementById('edit-prod-cat').value.trim(),
    precio_base: parseFloat(document.getElementById('edit-prod-price').value),
    stock_total_unidades: isNaN(realStockVal) ? 0 : realStockVal,
    unidades_por_blister: Math.max(1, parseInt(document.getElementById('edit-prod-u-blister').value, 10) || 1),
    unidades_por_caja: Math.max(1, parseInt(document.getElementById('edit-prod-u-caja')?.value, 10) || 1),
    blisters_por_caja: Math.max(1, Math.floor((parseInt(document.getElementById('edit-prod-u-caja')?.value, 10) || 1) / Math.max(1, parseInt(document.getElementById('edit-prod-u-blister').value, 10) || 1))),
    stock_minimo_alerta: parseInt(document.getElementById('edit-prod-min-stock').value, 10),
    fecha_vencimiento: document.getElementById('edit-prod-expiry').value || '2099-12-31',
    requiere_receta: document.getElementById('edit-prod-rx').checked,
    usuario: usuarioActual,
    motivo: auditReason || 'Corrección de error de digitación',
  };

  const res = await fetch('/api/products/update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (data.ok) {
    showToast('Producto y valor real corregidos. Registro de auditoría guardado con éxito.', 'success');
    closeEditProductModal();
    await refreshPharmacyWorkspace();
  } else {
    showToast(data.error || 'Error al actualizar medicamento.', 'error');
  }
}
async function _old_submitEditProduct(event) {
  event.preventDefault();
  const prodId = parseInt(document.getElementById('edit-prod-id').value, 10);
  const payload = {
    farmacia_id: sysState.authenticatedPharmacy.id,
    producto_id: prodId,
    codigo_barras: (document.getElementById('edit-prod-barcode')?.value || '').trim(),
    nombre_comercial: document.getElementById('edit-prod-name').value.trim(),
    principio_activo: document.getElementById('edit-prod-active').value.trim(),
    unidad_minima_nombre: document.getElementById('edit-prod-presentation')?.value || 'Tableta',
    concentracion: document.getElementById('edit-prod-conc').value.trim(),
    laboratorio: document.getElementById('edit-prod-lab').value.trim(),
    ubicacion_anaquel: document.getElementById('edit-prod-shelf').value.trim(),
    categoria: document.getElementById('edit-prod-cat').value.trim(),
    precio_base: parseFloat(document.getElementById('edit-prod-price').value),
    unidades_por_blister: Math.max(1, parseInt(document.getElementById('edit-prod-u-blister').value, 10) || 1),
    unidades_por_caja: Math.max(1, parseInt(document.getElementById('edit-prod-u-caja')?.value, 10) || 1),
    blisters_por_caja: Math.max(1, Math.floor((parseInt(document.getElementById('edit-prod-u-caja')?.value, 10) || 1) / Math.max(1, parseInt(document.getElementById('edit-prod-u-blister').value, 10) || 1))),
    stock_minimo_alerta: parseInt(document.getElementById('edit-prod-min-stock').value, 10),
    fecha_vencimiento: document.getElementById('edit-prod-expiry').value || '2099-12-31',
    requiere_receta: document.getElementById('edit-prod-rx').checked,
  };

  const res = await fetch('/api/products/update', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!data.ok) {
    showToast(data.error || 'Error al actualizar producto.', 'error');
    return;
  }

  closeEditProductModal();
  showToast(`Producto '${data.product.nombre_comercial}' actualizado.`);
  await refreshPharmacyWorkspace();
}

async function openProductMovementsModal(productId) {
  const p = sysState.products.find((prod) => prod.id === productId);
  if (!p) return;
  document.getElementById('mov-modal-product-title').textContent = `Kárdex — ${p.nombre_comercial} (Stock actual: ${p.inventario.stock_total_unidades} unid.)`;
  const tbody = document.getElementById('mov-modal-tbody');
  tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-slate-400">Cargando movimientos...</td></tr>`;
  showModal('product-movements-modal');

  const res = await fetch(`/api/products/movements?farmacia_id=${sysState.authenticatedPharmacy.id}&producto_id=${productId}`);
  const data = await res.json();
  if (!data.ok || !data.movements.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-slate-400">No hay movimientos registrados para este medicamento.</td></tr>`;
    return;
  }

  tbody.innerHTML = data.movements.map((m) => {
    const isPositive = m.cambio_unidades_minimas > 0;
    return `
      <tr class="hover:bg-slate-50 border-b border-slate-100 last:border-b-0">
        <td class="py-2.5 px-3 font-mono text-slate-500">${m.fecha_hora}</td>
        <td class="py-2.5 px-3 font-bold text-slate-800">${m.tipo_movimiento}</td>
        <td class="py-2.5 px-3">${m.cantidad_presentacion}x ${m.presentacion_operada}</td>
        <td class="py-2.5 px-3 text-center font-mono font-extrabold ${isPositive ? 'text-emerald-600' : 'text-rose-600'}">
          ${isPositive ? `+${m.cambio_unidades_minimas}` : m.cambio_unidades_minimas}
        </td>
        <td class="py-2.5 px-3 text-right font-mono font-bold text-slate-900">${m.stock_resultante} unid.</td>
        <td class="py-2.5 px-3 text-slate-500">${m.usuario || m.referencia_orden || 'Sistema'}</td>
      </tr>
    `;
  }).join('');
}

function closeProductMovementsModal() {
  hideModal('product-movements-modal');
}

async function confirmDeleteProduct(productId) {
  const p = sysState.products.find((prod) => prod.id === productId);
  if (!p) return;
  const ok = window.confirm(`⚠️ ¿Estás seguro de eliminar "${p.nombre_comercial}" del inventario de esta farmacia?`);
  if (!ok) return;

  const res = await fetch('/api/products/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      farmacia_id: sysState.authenticatedPharmacy.id,
      producto_id: productId,
    }),
  });
  const data = await res.json();
  if (data.ok) {
    showToast(`Medicamento '${p.nombre_comercial}' eliminado del catálogo.`);
    await refreshPharmacyWorkspace();
  } else {
    showToast(data.error || 'No se pudo eliminar el medicamento.', 'error');
  }
}

function setExpiryFilter(filterVal) {
  sysState.expiryFilter = filterVal;
  const sel = document.getElementById('expiry-filter-select');
  if (sel) sel.value = filterVal;
  renderExpiryTable();
}

function renderExpiryTable() {
  const tbody = document.getElementById('expiry-tbody');
  if (!tbody) return;

  let list = [...sysState.products]
    .filter((p) => p.vencimiento && p.vencimiento.estado_vencimiento !== 'SIN_VENCIMIENTO')
    .sort((a, b) => a.vencimiento.dias_para_vencer - b.vencimiento.dias_para_vencer);

  if (sysState.expiryFilter === 'ALERTA_7_MESES') {
    list = list.filter((p) => p.vencimiento.es_menor_7_meses);
  } else if (sysState.expiryFilter === 'ALERTAS') {
    list = list.filter((p) => p.vencimiento.alerta_vencimiento);
  } else if (sysState.expiryFilter !== 'TODOS') {
    list = list.filter((p) => p.vencimiento.estado_vencimiento === sysState.expiryFilter);
  }

  tbody.innerHTML = list
    .map((p) => {
      const v = p.vencimiento;
      const valorRiesgo = p.inventario.stock_total_unidades * p.precio_base;
      let badge = '';
      if (v.estado_vencimiento === 'VENCIDO') {
        badge = `<span class="px-2.5 py-1 rounded-full bg-rose-600 text-white font-extrabold text-[10px]">🔴 VENCIDO — BLOQUEADO</span>`;
      } else if (v.estado_vencimiento === 'CRITICO_30D') {
        badge = `<span class="px-2.5 py-1 rounded-full bg-orange-500 text-white font-extrabold text-[10px]">🟠 CRÍTICO ≤ 30 DÍAS</span>`;
      } else if (v.estado_vencimiento === 'PREVENTIVO_90D') {
        badge = `<span class="px-2.5 py-1 rounded-full bg-amber-400 text-slate-950 font-extrabold text-[10px]">🟡 PREVENTIVO ≤ 90 DÍAS</span>`;
      } else if (v.estado_vencimiento === 'ALERTA_7_MESES') {
        badge = `<span class="px-2.5 py-1 rounded-full bg-amber-500 text-white font-extrabold text-[10px]">⚠️ ALERTA ≤ 7 MESES</span>`;
      } else {
        badge = `<span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">🟢 VIGENTE</span>`;
      }

      return `
        <tr class="${v.vencido ? 'bg-rose-50/60' : v.estado_vencimiento === 'CRITICO_30D' ? 'bg-orange-50/40' : ''}">
          <td class="py-3 px-3">${badge}</td>
          <td class="py-3 px-3">
            <p class="font-extrabold text-slate-900">${p.nombre_comercial}</p>
            <p class="text-[11px] text-slate-500">${p.principio_activo} • Anaquel ${p.ubicacion_anaquel}</p>
          </td>
          <td class="py-3 px-3 font-mono font-bold">${v.fecha_vencimiento || 'Sin vencimiento'}</td>
          <td class="py-3 px-3 text-center font-mono font-extrabold ${v.vencido ? 'text-rose-700' : 'text-slate-800'}">
            ${v.etiqueta_vencimiento}
          </td>
          <td class="py-3 px-3 text-center font-bold">${p.inventario.stock_total_unidades} ${p.unidad_minima_nombre}s</td>
          <td class="py-3 px-3 text-right font-extrabold text-slate-900">${formatRD(valorRiesgo)}</td>
          <td class="py-3 px-3 text-center">
            <div class="inline-flex items-center gap-1">
              <button onclick="openReplenishModal(${p.id})" class="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] cursor-pointer">
                🔄 Renovar
              </button>
              <button onclick="openLotWriteOffModal(${p.id})" class="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer">
                🗑️ Dar de Baja
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

/* =========================================================================
   4. DEUDORES / CUENTAS POR COBRAR
   ========================================================================= */

async function loadSysDebtors(fid) {
  const id = fid || sysState.authenticatedPharmacy.id;
  const res = await fetch(`/api/debtors?farmacia_id=${id}`);
  const data = await res.json();
  if (!data.ok) return;
  sysState.debtors = data.debtors;
  renderDebtorsTable();
}

function handleDebtorsSearch() {
  const inp = document.getElementById('debtor-search-input');
  sysState.debtorsSearchQuery = inp ? inp.value.trim().toLowerCase() : '';
  renderDebtorsTable();
}

function setDebtorsFilter(filter) {
  sysState.debtorsFilter = filter;
  ['TODOS', 'PENDIENTES'].forEach((f) => {
    const el = document.getElementById(`deb-pill-${f}`);
    if (el) {
      if (f === filter) {
        el.className = 'px-4 py-2 rounded-2xl text-xs font-extrabold transition bg-slate-900 text-white shadow';
      } else {
        el.className = 'px-4 py-2 rounded-2xl text-xs font-bold transition bg-white text-slate-700 border border-slate-300 hover:bg-slate-50';
      }
    }
  });
  renderDebtorsTable();
}

function renderDebtorsTable() {
  const tbody = document.getElementById('debtors-tbody');
  if (!tbody) return;

  const allDebtors = sysState.debtors || [];
  const pendList = allDebtors.filter((d) => d.estado === 'PENDIENTE');
  const pagList = allDebtors.filter((d) => d.estado === 'PAGADO');
  const totalDeuda = pendList.reduce((acc, d) => acc + Number(d.saldo_pendiente_rd || 0), 0);

  // 3 KPI Cards de Deudores (Exacto a Screenshot 1)
  const elTot = document.getElementById('deb-kpi-total');
  if (elTot) elTot.textContent = formatRD(totalDeuda);
  const elPend = document.getElementById('deb-kpi-pendientes');
  if (elPend) elPend.textContent = pendList.length;
  const elPag = document.getElementById('deb-kpi-pagados');
  if (elPag) elPag.textContent = pagList.length;

  // Actualizar píldoras de conteo
  const bTodos = document.getElementById('cnt-deb-todos');
  if (bTodos) bTodos.textContent = allDebtors.length;
  const bPend = document.getElementById('cnt-deb-pendientes');
  if (bPend) bPend.textContent = pendList.length;

  // Actualizar badges de navegación
  const bNav = document.getElementById('badge-sys-debtors');
  if (bNav) {
    if (pendList.length > 0) {
      bNav.textContent = pendList.length;
      bNav.classList.remove('hidden');
    } else bNav.classList.add('hidden');
  }
  const bMob = document.getElementById('badge-mobile-debtors');
  if (bMob) {
    if (pendList.length > 0) {
      bMob.textContent = pendList.length;
      bMob.classList.remove('hidden');
    } else bMob.classList.add('hidden');
  }

  let list = allDebtors;
  const q = sysState.debtorsSearchQuery;
  if (q) {
    list = list.filter((d) =>
      d.cliente_nombre.toLowerCase().includes(q) ||
      (d.cedula || '').toLowerCase().includes(q) ||
      d.concepto.toLowerCase().includes(q)
    );
  }

  if (sysState.debtorsFilter === 'PENDIENTES') {
    list = list.filter((d) => d.estado === 'PENDIENTE');
  }

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400 font-semibold">No se encontraron deudores registrados con estos filtros.</td></tr>`;
    return;
  }

  tbody.innerHTML = list
    .map((d) => {
      const isPending = d.estado === 'PENDIENTE';
      const cleanPhone = (d.cliente_telefono || '').replace(/\D/g, '');
      const farmName = sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.nombre : 'Farmacia Davalsi';
      const waMsg = encodeURIComponent(`Hola ${d.cliente_nombre}, le saludamos de ${farmName}. Le recordamos amablemente su saldo pendiente de ${formatRD(d.saldo_pendiente_rd)}. ¡Muchas gracias!`);
      const waLink = cleanPhone ? `https://wa.me/${cleanPhone.startsWith('1') ? cleanPhone : '1' + cleanPhone}?text=${waMsg}` : '#';

      return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100 last:border-b-0">
          <td class="py-3 px-3">
            <p class="font-extrabold text-slate-900">${d.cliente_nombre}</p>
            <p class="text-[10px] font-mono text-slate-400">Tel: ${d.cliente_telefono || 'N/D'} ${d.cedula ? `• Céd: ${d.cedula}` : ''}</p>
          </td>
          <td class="py-3 px-3 text-slate-700 font-medium">${d.concepto}</td>
          <td class="py-3 px-3 text-right font-bold text-slate-800">${formatRD(d.monto_deuda_rd)}</td>
          <td class="py-3 px-3 text-right text-emerald-700 font-bold">${formatRD(d.monto_abonado_rd)}</td>
          <td class="py-3 px-3 text-right font-extrabold text-base ${isPending ? 'text-rose-600' : 'text-slate-400'}">
            ${formatRD(d.saldo_pendiente_rd)}
          </td>
          <td class="py-3 px-3 text-center">
            <span class="px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
              isPending ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-800'
            }">${d.estado}</span>
          </td>
          <td class="py-3 px-3 text-center">
            <div class="inline-flex items-center gap-1.5">
              ${cleanPhone && isPending ? `
                <button
                  type="button"
                  onclick="triggerDebtorWhatsAppCobro(${d.id})"
                  title="Enviar cobro automático por WhatsApp"
                  class="px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition shadow-xs"
                >
                  <span>📲</span> <span>Cobro WhatsApp</span>
                </button>
              ` : ''}
              ${
                isPending
                  ? `<button onclick="openDebtorPayModal(${d.id}, '${d.cliente_nombre.replace(/'/g, "\\'")}', '${d.concepto.replace(/'/g, "\\'")}', ${d.saldo_pendiente_rd})" class="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-[11px] shadow-xs">
                      💵 Abonar
                    </button>`
                  : `<span class="text-[11px] text-emerald-700 font-bold">✓ Saldado</span>`
              }
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

async function triggerDebtorWhatsAppCobro(debtorId) {
  if (!sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id;
  try {
    showToast('Enviando mensaje de cobro por WhatsApp...');
    const res = await fetch('/api/debtors/remind', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: fid, deudor_id: debtorId }),
    });
    const data = await res.json();
    if (data.ok) {
      showToast(`¡Mensaje de cobro generado para ${data.cliente_nombre}! Abriendo WhatsApp...`);
      if (data.wa_link) {
        window.open(data.wa_link, '_blank');
      }
      loadSysDashboard(fid);
      loadSysWhatsAppLogs(fid);
    } else {
      showToast(data.error || 'Error al enviar recordatorio.', 'error');
    }
  } catch (err) {
    showToast('Error de conexión al procesar cobro WhatsApp.', 'error');
  }
}

function openDebtorPayModal(debtorId, clientName, concept, balance) {
  sysState.selectedDebtorForPay = { id: debtorId, balance };
  document.getElementById('pay-deb-id').value = debtorId;
  document.getElementById('pay-deb-client-name').textContent = clientName;
  document.getElementById('pay-deb-concept').textContent = concept;
  document.getElementById('pay-deb-balance').textContent = formatRD(balance);
  document.getElementById('pay-deb-amount-input').value = balance;
  showModal('debtor-pay-modal');
}

function closeDebtorPayModal() {
  hideModal('debtor-pay-modal');
  sysState.selectedDebtorForPay = null;
}

function setQuickAbono(amount) {
  const inp = document.getElementById('pay-deb-amount-input');
  if (inp) inp.value = amount;
}

function setFullAbono() {
  if (sysState.selectedDebtorForPay) {
    const inp = document.getElementById('pay-deb-amount-input');
    if (inp) inp.value = sysState.selectedDebtorForPay.balance;
  }
}

async function submitDebtorPayment(event) {
  event.preventDefault();
  const debtorId = parseInt(document.getElementById('pay-deb-id').value, 10);
  const abono = parseFloat(document.getElementById('pay-deb-amount-input').value);
  if (isNaN(abono) || abono <= 0) return;

  const res = await fetch('/api/debtors/pay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      farmacia_id: sysState.authenticatedPharmacy.id,
      deudor_id: debtorId,
      abono_rd: abono,
    }),
  });
  const data = await res.json();
  if (data.ok) {
    const updatedDebtor = data.debtor || (sysState.debtors || []).find((d) => d.id === debtorId) || { id: debtorId, cliente_nombre: 'Cliente', saldo_pendiente_rd: 0 };
    closeDebtorPayModal();
    await refreshPharmacyWorkspace();
    showToast(`Abono de ${formatRD(abono)} registrado exitosamente.`);
    if (typeof showDebtorPaymentReceiptModal === 'function') {
      showDebtorPaymentReceiptModal(updatedDebtor, abono);
    }
  } else {
    showToast(data.error || 'Error registrando abono.', 'error');
  }
}

function openNewDebtorModal() {
  showModal('new-debtor-modal');
}

function closeNewDebtorModal() {
  hideModal('new-debtor-modal');
}

async function submitNewDebtor(event) {
  event.preventDefault();
  const res = await fetch('/api/debtors', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      farmacia_id: sysState.authenticatedPharmacy.id,
      cliente_nombre: document.getElementById('deb-name').value.trim(),
      cliente_telefono: document.getElementById('deb-phone').value.trim(),
      cedula: document.getElementById('deb-cedula').value.trim(),
      concepto: document.getElementById('deb-concept').value.trim(),
      monto_deuda_rd: parseFloat(document.getElementById('deb-amount').value),
    }),
  });
  const data = await res.json();
  if (data.ok) {
    closeNewDebtorModal();
    await refreshPharmacyWorkspace();
    showToast('Deudor registrado correctamente.');
  }
}

async function promptPayDebtor(deudorId, saldoPendiente) {
  openDebtorPayModal(deudorId, 'Cliente Deudor', 'Saldo pendiente', saldoPendiente);
}

/* =========================================================================
   5. GRÁFICOS DE VENTAS DIARIAS Y MENSUALES (CHART.JS)
   ========================================================================= */

function renderSalesReportsAndCharts(m) {
  if (typeof Chart === 'undefined') return;

  const ctxDaily = document.getElementById('chart-daily-sales');
  if (ctxDaily) {
    if (sysState.charts.daily) sysState.charts.daily.destroy();
    sysState.charts.daily = new Chart(ctxDaily, {
      type: 'bar',
      data: {
        labels: m.reporte_diario.map((d) => d.etiqueta),
        datasets: [
          {
            label: 'POS Mostrador (RD$)',
            data: m.reporte_diario.map((d) => d.pos_rd),
            backgroundColor: '#0d9488',
            borderRadius: 6,
          },
          {
            label: 'App Pacientes (RD$)',
            data: m.reporte_diario.map((d) => d.app_rd),
            backgroundColor: '#38bdf8',
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: {
          x: { stacked: true },
          y: { stacked: true, beginAtZero: true },
        },
      },
    });
  }

  const ctxMonthly = document.getElementById('chart-monthly-sales');
  if (ctxMonthly) {
    if (sysState.charts.monthly) sysState.charts.monthly.destroy();
    sysState.charts.monthly = new Chart(ctxMonthly, {
      type: 'line',
      data: {
        labels: m.reporte_mensual.map((x) => x.mes),
        datasets: [
          {
            label: 'Total Mensual Facturado (RD$)',
            data: m.reporte_mensual.map((x) => x.total_rd),
            borderColor: '#4f46e5',
            backgroundColor: 'rgba(79, 70, 229, 0.15)',
            borderWidth: 3,
            fill: true,
            tension: 0.35,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { beginAtZero: true } },
      },
    });
  }
}

/* =========================================================================
   6. PERSONAL DEL SISTEMA, CONFIGURACIÓN Y VISTA PREVIA DE FACTURA
   ========================================================================= */

async function loadSysStaff(fid) {
  const id = fid || sysState.authenticatedPharmacy.id;
  const res = await fetch(`/api/staff?farmacia_id=${id}`);
  const data = await res.json();
  if (!data.ok) return;
  sysState.staff = data.staff;
  renderStaffList();
}

function renderStaffList() {
  const container = document.getElementById('staff-list-container');
  if (!container) return;

  container.innerHTML = sysState.staff
    .map((s) => {
      const isAdmin = s.rol === 'ADMINISTRADOR';
      return `
        <div class="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl ${
              isAdmin ? 'bg-purple-100 text-purple-700' : 'bg-teal-100 text-teal-700'
            } flex items-center justify-center font-bold text-base">
              ${isAdmin ? '🛡️' : '👤'}
            </div>
            <div>
              <p class="text-sm font-extrabold text-slate-900">${s.username}</p>
              <p class="text-xs text-slate-500">${isAdmin ? 'Administrador' : `Vendedor • ${s.nombre_completo}`}</p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded bg-slate-200/80 font-mono text-[10px] font-bold text-slate-700">
              Clave: ${s.pista_clave || '****'}
            </span>
            ${
              !isAdmin
                ? `<button type="button" onclick="deleteSeller(${s.id})" class="text-rose-600 hover:text-rose-800 font-bold text-xs px-2">🗑️</button>`
                : ''
            }
          </div>
        </div>
      `;
    })
    .join('');
}

function openNewSellerModal() {
  showModal('new-seller-modal');
}

function closeNewSellerModal() {
  hideModal('new-seller-modal');
}

async function submitNewSeller(event) {
  event.preventDefault();
  const res = await fetch('/api/staff', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      farmacia_id: sysState.authenticatedPharmacy.id,
      username: document.getElementById('seller-username').value.trim(),
      nombre_completo: document.getElementById('seller-fullname').value.trim(),
      rol: document.getElementById('seller-rol') ? document.getElementById('seller-rol').value : 'VENDEDOR',
      clave_acceso: document.getElementById('seller-password').value.trim(),
    }),
  });
  const data = await res.json();
  if (!data.ok) {
    showToast(data.error || 'Error registrando vendedor.', 'error');
    return;
  }
  closeNewSellerModal();
  document.getElementById('seller-username').value = '';
  document.getElementById('seller-fullname').value = '';
  document.getElementById('seller-password').value = '';
  await loadSysStaff();
  showToast(`Personal '${data.seller.username}' registrado (${data.seller.rol || 'VENDEDOR'}).`);
}

async function deleteSeller(staffId) {
  const res = await fetch('/api/staff/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      farmacia_id: sysState.authenticatedPharmacy.id,
      staff_id: staffId,
    }),
  });
  const data = await res.json();
  if (data.ok) {
    await loadSysStaff();
    showToast('Vendedor eliminado.');
  } else {
    showToast(data.error || 'No se pudo eliminar.', 'error');
  }
}

async function loadSysWhatsAppLogs(fid) {
  const id = fid || sysState.authenticatedPharmacy.id;
  const res = await fetch(`/api/whatsapp/logs?farmacia_id=${id}`);
  const data = await res.json();
  if (!data.ok) return;
  sysState.whatsappLogs = data.logs;
  const cfg = data.config || {};

  document.getElementById('cfg-name').value = cfg.nombre || '';
  document.getElementById('cfg-eslogan').value = cfg.eslogan || 'Sistema de Farmacia';
  document.getElementById('cfg-rnc').value = cfg.rnc || '';
  document.getElementById('cfg-telefono-local').value = cfg.telefono || '';
  document.getElementById('cfg-address').value = cfg.direccion || '';
  document.getElementById('cfg-sector').value = cfg.ciudad_sector || '';
  const cfgLatEl = document.getElementById('cfg-lat');
  const cfgLngEl = document.getElementById('cfg-lng');
  if (cfgLatEl) cfgLatEl.value = cfg.lat_farmacia && Math.abs(Number(cfg.lat_farmacia)) > 0.01 ? Number(cfg.lat_farmacia).toFixed(6) : '';
  if (cfgLngEl) cfgLngEl.value = cfg.lng_farmacia && Math.abs(Number(cfg.lng_farmacia)) > 0.01 ? Number(cfg.lng_farmacia).toFixed(6) : '';
  const cfgRegNom = document.getElementById('cfg-regente-nombre');
  const cfgRegExeq = document.getElementById('cfg-regente-exequatur');
  if (cfgRegNom) cfgRegNom.value = cfg.regente_nombre || '';
  if (cfgRegExeq) cfgRegExeq.value = cfg.regente_exequatur || '';
  if (typeof renderPsicoRegenteHeader === 'function') renderPsicoRegenteHeader();
  document.getElementById('cfg-bank-account').value = cfg.banco_cuenta || '';
  document.getElementById('cfg-phone').value = cfg.telefono_whatsapp || '';
  document.getElementById('cfg-wa-active').checked = cfg.wa_activo !== false;
  applyOperationalServiceFlags(cfg);
  document.getElementById('cfg-invoice-msg').value = cfg.mensaje_factura || '¡Gracias por su compra!';
  document.getElementById('cfg-wa-provider').value = cfg.wa_provider || 'META_CLOUD_API';
  document.getElementById('cfg-meta-phone-id').value = cfg.meta_phone_number_id || '';
  document.getElementById('cfg-meta-token').value = cfg.meta_access_token || '';

  // Card Farmacia Actual (UUID y nombre)
  document.getElementById('danger-pharmacy-name').textContent = cfg.nombre || 'Farmacia Principal';
  document.getElementById('danger-pharmacy-uuid').textContent = cfg.uuid_farmacia || '059accf8-1159-42d1-99f4-051f80ec3c09';

  updateInvoiceLivePreview();
  if (!sysState.waInboxFilter) sysState.waInboxFilter = 'ACTIVAS';
  renderSysWhatsAppOrders();
}

function setWhatsAppInboxFilter(mode) {
  sysState.waInboxFilter = mode === 'DESPACHADAS' ? 'DESPACHADAS' : 'ACTIVAS';
  const bAct = document.getElementById('wa-tab-ACTIVAS');
  const bDesp = document.getElementById('wa-tab-DESPACHADAS');
  if (bAct) {
    bAct.className = sysState.waInboxFilter === 'ACTIVAS'
      ? 'px-4 py-2 rounded-xl text-xs font-extrabold bg-emerald-600 text-white shadow-xs transition cursor-pointer flex items-center gap-1.5'
      : 'px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 transition cursor-pointer flex items-center gap-1.5';
  }
  if (bDesp) {
    bDesp.className = sysState.waInboxFilter === 'DESPACHADAS'
      ? 'px-4 py-2 rounded-xl text-xs font-extrabold bg-slate-900 text-white shadow-xs transition cursor-pointer flex items-center gap-1.5'
      : 'px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 transition cursor-pointer flex items-center gap-1.5';
  }
  renderSysWhatsAppOrders();
}

function renderSysWhatsAppOrders() {
  const container = document.getElementById('wa-logs-container');
  const containerFull = document.getElementById('wa-logs-container-full');
  const counterBadge = document.getElementById('wa-logs-counter-badge');
  const cntActEl = document.getElementById('wa-cnt-activas');
  const cntDespEl = document.getElementById('wa-cnt-despachadas');
  const logs = Array.isArray(sysState.whatsappLogs) ? sysState.whatsappLogs : [];

  // Agrupar mensajes por código de orden para no sobrecargar la bandeja
  const orderMap = new Map();
  logs.forEach((log) => {
    const code = (log.codigo_orden || `MSG-${log.id}`).trim();
    if (!orderMap.has(code)) {
      orderMap.set(code, {
        codigo_orden: code,
        telefono: '',
        estado_despacho: String(log.estado_despacho || 'ACTIVA').toUpperCase(),
        fecha_despacho: log.fecha_despacho || '',
        latest_fecha: log.fecha_hora || '',
        latest_id: log.id,
        messages: [],
      });
    }
    const grp = orderMap.get(code);
    grp.messages.push(log);
    // Preferir el teléfono del paciente/cliente sobre el de la farmacia
    if (!grp.telefono && log.telefono_destino && String(log.destinatario_rol || '').toUpperCase() !== 'FARMACIA') {
      grp.telefono = log.telefono_destino;
    }
    if (String(log.estado_despacho || '').toUpperCase() !== 'ACTIVA' && grp.estado_despacho === 'ACTIVA') {
      grp.estado_despacho = String(log.estado_despacho).toUpperCase();
      grp.fecha_despacho = log.fecha_despacho || grp.fecha_despacho;
    }
  });

  const allOrders = Array.from(orderMap.values()).map((g) => {
    if (!g.telefono && g.messages.length) g.telefono = g.messages[0].telefono_destino || '';
    // Orden cronológico dentro de la conversación
    g.messages.sort((a, b) => Number(a.id || 0) - Number(b.id || 0));
    return g;
  });

  const activeOrders = allOrders.filter((o) => o.estado_despacho === 'ACTIVA');
  const dispatchedOrders = allOrders.filter((o) => o.estado_despacho !== 'ACTIVA');

  if (cntActEl) cntActEl.textContent = activeOrders.length;
  if (cntDespEl) cntDespEl.textContent = dispatchedOrders.length;
  if (counterBadge) counterBadge.textContent = `${activeOrders.length} pendiente${activeOrders.length === 1 ? '' : 's'}`;
  const navWaBadge = document.getElementById('pn-wa-alert-count');
  if (navWaBadge) navWaBadge.textContent = activeOrders.length;
  const sideWaBadge = document.getElementById('badge-sys-wa-count');
  if (sideWaBadge) sideWaBadge.textContent = activeOrders.length;

  const q = (document.getElementById('wa-inbox-search')?.value || '').trim().toLowerCase();
  const baseList = sysState.waInboxFilter === 'DESPACHADAS' ? dispatchedOrders : activeOrders;
  const visible = q
    ? baseList.filter((o) => {
        const hay = `${o.codigo_orden} ${o.telefono} ${o.messages.map((m) => m.mensaje_texto).join(' ')}`.toLowerCase();
        return hay.includes(q);
      })
    : baseList;

  if (!visible.length) {
    const emptyMsg = sysState.waInboxFilter === 'DESPACHADAS'
      ? 'Aún no hay órdenes despachadas o archivadas.'
      : '✅ ¡Bandeja limpia! No hay órdenes pendientes de WhatsApp por despachar.';
    const emptyHtml = `<div class="p-8 text-center text-xs font-semibold text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">${emptyMsg}</div>`;
    if (container) container.innerHTML = emptyHtml;
    if (containerFull) containerFull.innerHTML = emptyHtml;
    return;
  }

  const safeAttr = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");

  const cardsHtml = visible.map((ord) => {
    const safeId = ord.codigo_orden.replace(/[^a-zA-Z0-9_-]/g, '_');
    const isDispatched = ord.estado_despacho !== 'ACTIVA';
    const statusBadge = ord.estado_despacho === 'DESPACHADA_DOMICILIO'
      ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-100 text-sky-900 border border-sky-300">🛵 Enviada a Domicilio</span>'
      : ord.estado_despacho === 'RETIRADA_TIENDA'
      ? '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900 border border-emerald-300">🏪 Retirada en Farmacia</span>'
      : '<span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">🟡 Pendiente de Salida</span>';

    const digits = String(ord.telefono || '').replace(/\D/g, '');
    const waDigits = digits.length === 10 ? '1' + digits : digits;
    const directWaLink = waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(`Hola, le escribimos de Farmacia Davalsi sobre su orden #${ord.codigo_orden}.`)}` : '#';

    const threadHtml = ord.messages.map((m) => {
      const isReply = String(m.destinatario_rol || '').toUpperCase() === 'RESPUESTA_FARMACIA';
      return `
        <div class="p-2.5 rounded-xl text-xs leading-relaxed whitespace-pre-wrap ${isReply ? 'bg-teal-50 border border-teal-200 ml-6 text-teal-950' : 'bg-white border border-slate-200 text-slate-800'}">
          <div class="flex items-center justify-between text-[10px] font-bold mb-1 ${isReply ? 'text-teal-700' : 'text-slate-400'}">
            <span>${isReply ? '🏥 Respuesta Farmacia' : `📩 ${m.destinatario_rol || 'CLIENTE'}`}</span>
            <span>${(m.fecha_hora || '').slice(0, 16)}</span>
          </div>
          <div>${m.mensaje_texto || ''}</div>
        </div>
      `;
    }).join('');

    const actionsHtml = !isDispatched
      ? `
        <div class="pt-3 border-t border-slate-100 space-y-2.5">
          <!-- Respuesta directa sobre esta orden -->
          <div class="flex flex-col sm:flex-row gap-2">
            <input
              id="wa-reply-input-${safeId}"
              type="text"
              onkeydown="if(event.key==='Enter'){event.preventDefault();sendWhatsAppOrderReply('${safeAttr(ord.codigo_orden)}','${safeAttr(ord.telefono)}','${safeId}');}"
              placeholder="💬 Escribe al cliente sobre la orden #${ord.codigo_orden}..."
              class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium focus:outline-none focus:border-teal-600"
            />
            <button
              type="button"
              onclick="sendWhatsAppOrderReply('${safeAttr(ord.codigo_orden)}', '${safeAttr(ord.telefono)}', '${safeId}')"
              class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs shadow-xs cursor-pointer transition shrink-0"
            >
              💬 Responder por WhatsApp
            </button>
          </div>
          <!-- Botones de salida: quitan la orden de pendientes -->
          <div class="flex flex-wrap items-center justify-between gap-2">
            <a href="${directWaLink}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition">
              📲 Abrir Chat Directo
            </a>
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onclick="dispatchWhatsAppOrder('${safeAttr(ord.codigo_orden)}', '${safeAttr(ord.telefono)}', 'ENVIAR_CASA')"
                class="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-extrabold text-xs shadow-xs cursor-pointer transition"
                title="Marca la orden como enviada a domicilio y la quita de pendientes"
              >
                🛵 Salida a Domicilio (Quitar)
              </button>
              <button
                type="button"
                onclick="dispatchWhatsAppOrder('${safeAttr(ord.codigo_orden)}', '${safeAttr(ord.telefono)}', 'RETIRADO_TIENDA')"
                class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-xs cursor-pointer transition"
                title="Marca que el cliente pasó a comprar/retirar y la quita de pendientes"
              >
                🏪 Retirado en Farmacia (Quitar)
              </button>
            </div>
          </div>
        </div>
      `
      : `
        <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <span>Despachada: <strong class="text-slate-700">${(ord.fecha_despacho || ord.latest_fecha || '').slice(0, 16)}</strong></span>
          <button
            type="button"
            onclick="dispatchWhatsAppOrder('${safeAttr(ord.codigo_orden)}', '${safeAttr(ord.telefono)}', 'REABRIR')"
            class="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer transition"
          >
            ↩️ Volver a Pendientes
          </button>
        </div>
      `;

    return `
      <div class="rounded-2xl border ${isDispatched ? 'border-slate-200 bg-slate-50/70' : 'border-emerald-200 bg-white shadow-xs'} p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2.5 py-0.5 rounded-lg bg-slate-900 text-white font-mono font-black text-xs">#${ord.codigo_orden}</span>
            <span class="font-mono font-bold text-xs text-slate-700">📞 ${ord.telefono || 'Sin teléfono'}</span>
            ${statusBadge}
          </div>
          <span class="text-[11px] font-semibold text-slate-400">${(ord.latest_fecha || '').slice(0, 16)}</span>
        </div>
        <div class="space-y-2 max-h-56 overflow-y-auto pr-1">${threadHtml}</div>
        ${actionsHtml}
      </div>
    `;
  }).join('');

  if (container) container.innerHTML = cardsHtml;
  if (containerFull) containerFull.innerHTML = cardsHtml;
}

async function sendWhatsAppOrderReply(codigoOrden, telefono, safeId) {
  const inp = document.getElementById(`wa-reply-input-${safeId}`);
  const msg = (inp ? inp.value : '').trim();
  if (!msg) {
    showToast('Escribe un mensaje para enviar al cliente.', 'error');
    return;
  }
  const fid = Number((sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1);
  try {
    const res = await fetch('/api/whatsapp/order-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        codigo_orden: codigoOrden,
        telefono: telefono,
        accion: 'RESPONDER',
        mensaje: msg,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      // Aunque esté en modo solo lectura, permitir abrir WhatsApp directo
      const digits = String(telefono || '').replace(/\D/g, '');
      const waDigits = digits.length === 10 ? '1' + digits : digits;
      if (waDigits) window.open(`https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      showToast(data.error || 'Inicia sesión para guardar la respuesta en historial.', 'info');
      return;
    }
    if (inp) inp.value = '';
    if (data.wa_url) window.open(data.wa_url, '_blank', 'noopener');
    showToast('💬 Respuesta enviada y guardada en la orden.', 'success');
    await loadSysWhatsAppLogs(fid);
  } catch (e) {
    showToast('Error al responder orden por WhatsApp.', 'error');
  }
}

async function dispatchWhatsAppOrder(codigoOrden, telefono, accion) {
  const fid = Number((sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1);
  try {
    const res = await fetch('/api/whatsapp/order-action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        codigo_orden: codigoOrden,
        telefono: telefono,
        accion: accion,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'No se pudo actualizar el estado de la orden (inicia sesión).', 'error');
      return;
    }
    showToast(`✅ ${data.message || 'Orden actualizada.'}`, 'success');
    if (accion === 'ENVIAR_CASA' && data.wa_url && confirm('Orden marcada como Enviada a Domicilio y quitada de pendientes.\n\n¿Deseas avisar ahora mismo al cliente por WhatsApp?')) {
      window.open(data.wa_url, '_blank', 'noopener');
    }
    await loadSysWhatsAppLogs(fid);
  } catch (e) {
    showToast('Error de conexión al despachar la orden.', 'error');
  }
}

window.setWhatsAppInboxFilter = setWhatsAppInboxFilter;
window.renderSysWhatsAppOrders = renderSysWhatsAppOrders;
window.sendWhatsAppOrderReply = sendWhatsAppOrderReply;
window.dispatchWhatsAppOrder = dispatchWhatsAppOrder;

function updateInvoiceLivePreview() {
  const name = document.getElementById('cfg-name')?.value.trim() || 'FarmaSys';
  const slogan = document.getElementById('cfg-eslogan')?.value.trim() || 'Sistema de Farmacia';
  const rnc = document.getElementById('cfg-rnc')?.value.trim() || '123456789';
  const tel = document.getElementById('cfg-telefono-local')?.value.trim() || '809-555-1234';
  const footer = document.getElementById('cfg-invoice-msg')?.value.trim() || '¡Gracias por su compra!';

  document.getElementById('preview-inv-name').textContent = name;
  document.getElementById('preview-inv-slogan').textContent = slogan;
  document.getElementById('preview-inv-meta').textContent = `RNC: ${rnc} • Tel: ${tel}`;
  document.getElementById('preview-inv-footer').textContent = footer;
}

async function saveCurrentPharmacyConfig(event) {
  event.preventDefault();
  const payload = {
    farmacia_id: sysState.authenticatedPharmacy.id,
    nombre: document.getElementById('cfg-name').value.trim(),
    eslogan: document.getElementById('cfg-eslogan').value.trim(),
    rnc: document.getElementById('cfg-rnc').value.trim(),
    telefono: document.getElementById('cfg-telefono-local').value.trim(),
    direccion: document.getElementById('cfg-address').value.trim(),
    ciudad_sector: document.getElementById('cfg-sector').value.trim(),
    lat_farmacia: parseFloat(document.getElementById('cfg-lat')?.value || '0') || 0,
    lng_farmacia: parseFloat(document.getElementById('cfg-lng')?.value || '0') || 0,
    regente_nombre: (document.getElementById('cfg-regente-nombre')?.value || '').trim(),
    regente_exequatur: (document.getElementById('cfg-regente-exequatur')?.value || '').trim(),
    banco_cuenta: document.getElementById('cfg-bank-account').value.trim(),
    telefono_whatsapp: document.getElementById('cfg-phone').value.trim(),
    wa_activo: document.getElementById('cfg-wa-active').checked,
    pago_tarjeta_activo: document.getElementById('cfg-card-active') ? document.getElementById('cfg-card-active').checked : true,
    envio_domicilio_activo: document.getElementById('cfg-delivery-active') ? document.getElementById('cfg-delivery-active').checked : true,
    seguro_medico_activo: document.getElementById('cfg-ars-active') ? document.getElementById('cfg-ars-active').checked : true,
    mensaje_factura: document.getElementById('cfg-invoice-msg').value.trim(),
    wa_provider: document.getElementById('cfg-wa-provider').value,
    meta_phone_number_id: document.getElementById('cfg-meta-phone-id').value.trim(),
    meta_access_token: document.getElementById('cfg-meta-token').value.trim(),
  };

  const res = await fetch('/api/pharmacy/config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (data.ok) {
    const merged = { ...sysState.authenticatedPharmacy, ...data.config };
    enterAuthenticatedWorkspace(merged, sysState.sessionToken);
    showToast('Cambios guardados en la configuración de la farmacia.');
  }
}

/* =========================================================================
   ENTRADA DE MERCANCÍA / NUEVAS COMPRAS Y CORRECCIÓN DE VALOR REAL
   ========================================================================= */

function openReplenishModal(productId) {
  loadSuppliersForReplenishSelect();
  const p = sysState.products.find((x) => x.id === productId);
  if (!p) return;

  const selector = document.getElementById('replenish-product-selector');
  if (selector && sysState.products && sysState.products.length) {
    selector.innerHTML = sysState.products
      .map(
        (item) => `
      <option value="${item.id}" ${item.id === p.id ? 'selected' : ''}>
        ${item.nombre_comercial} (Stock: ${item.inventario.stock_total_unidades}u | ${item.ubicacion_anaquel || 'A-01'})
      </option>
    `
      )
      .join('');
    selector.value = p.id;
  }

  document.getElementById('replenish-product-id').value = p.id;
  document.getElementById('replenish-product-name').textContent = p.nombre_comercial;

  const isMerch = p.es_mercancia || p.unidades_por_blister <= 1;
  const catBadge = document.getElementById('replenish-cat-badge');
  if (catBadge) {
    catBadge.textContent = isMerch ? '🧴 Mercancía / Cuidado Personal' : '💊 Medicamento Farmacéutico';
    catBadge.className = isMerch
      ? 'px-2 py-0.5 rounded text-[10px] font-extrabold bg-teal-100 text-teal-800'
      : 'px-2 py-0.5 rounded text-[10px] font-extrabold bg-sky-100 text-sky-800';
  }

  const curBadge = document.getElementById('replenish-cur-stock-badge');
  if (curBadge) curBadge.textContent = `${p.inventario.stock_total_unidades} unid. mínimas`;

  const curPrice = document.getElementById('replenish-cur-price');
  if (curPrice) curPrice.textContent = formatRD(p.precio_base);

  const curShelf = document.getElementById('replenish-cur-shelf');
  if (curShelf) curShelf.textContent = p.ubicacion_anaquel || 'A-01';

  const curExp = document.getElementById('replenish-cur-expiry');
  const cleanCurExp = (p.fecha_vencimiento && !String(p.fecha_vencimiento).startsWith('209')) ? p.fecha_vencimiento : 'Sin vencimiento';
  if (curExp) curExp.textContent = cleanCurExp;

  const modeSumar = document.getElementById('replenish-mode-sumar');
  if (modeSumar) modeSumar.checked = true;

  const presSelect = document.getElementById('replenish-presentation');
  if (presSelect) {
    let opts = `<option value="UNIDAD">🔹 ${isMerch ? (p.unidad_minima_nombre || 'Unidad') + ' (1u)' : 'Unidades Mínimas / Sueltas (1u)'}</option>`;
    if (!isMerch && p.unidades_por_blister > 1) {
      opts += `<option value="BLISTER">💊 Blísteres (${p.unidades_por_blister}u)</option>`;
    }
    if (!isMerch && (p.inventario.unidades_por_caja || 1) > 1) {
      opts += `<option value="CAJA" selected>📦 Cajas Cerradas (${p.inventario.unidades_por_caja}u)</option>`;
    }
    presSelect.innerHTML = opts;
  }

  const qtyInp = document.getElementById('replenish-quantity');
  if (qtyInp) qtyInp.value = '5';

  const dirStockInp = document.getElementById('replenish-new-direct-stock');
  if (dirStockInp) dirStockInp.value = p.inventario.stock_total_unidades;

  const expWrap = document.getElementById('replenish-expiry-wrap');
  const expInp = document.getElementById('replenish-expiry');
  if (expWrap) {
    if (isMerch) expWrap.classList.add('hidden');
    else expWrap.classList.remove('hidden');
  }
  if (expInp) {
    expInp.required = !isMerch;
    expInp.value = isMerch ? '' : (cleanCurExp !== 'Sin vencimiento' ? cleanCurExp : '');
  }

  const newPriceInp = document.getElementById('replenish-new-price');
  if (newPriceInp) newPriceInp.value = p.precio_base || '';

  const newShelfInp = document.getElementById('replenish-new-shelf');
  if (newShelfInp) newShelfInp.value = p.ubicacion_anaquel || '';

  const costInp = document.getElementById('replenish-cost');
  if (costInp) costInp.value = '';

  const motivoInp = document.getElementById('replenish-motivo');
  if (motivoInp) motivoInp.value = '';

  toggleReplenishModeUI();
  calcReplenishPreview();
  showModal('replenish-modal');
}

function openQuickReplenishModal() {
  if (!sysState.products || !sysState.products.length) {
    showToast('No hay productos en inventario para abastecer. Registre uno primero.', 'error');
    openNewProductModal();
    return;
  }
  openReplenishModal(sysState.products[0].id);
}

function closeReplenishModal() {
  hideModal('replenish-modal');
}

function toggleReplenishModeUI() {
  const isSumar = document.getElementById('replenish-mode-sumar')?.checked;
  const sumarFields = document.getElementById('replenish-sumar-fields');
  const cambiarFields = document.getElementById('replenish-cambiar-fields');

  if (isSumar) {
    sumarFields?.classList.remove('hidden');
    cambiarFields?.classList.add('hidden');
  } else {
    sumarFields?.classList.add('hidden');
    cambiarFields?.classList.remove('hidden');
  }
  calcReplenishPreview();
}

function calcReplenishPreview() {
  const pId = parseInt(document.getElementById('replenish-product-id')?.value, 10);
  const p = sysState.products.find((x) => x.id === pId);
  const preview = document.getElementById('replenish-live-calc');
  if (!p || !preview) return;

  const currentStock = p.inventario.stock_total_unidades;
  const lotsBox = document.getElementById('replenish-lots-preview');
  if (lotsBox) {
    const lots = Array.isArray(p.lotes_activos) && p.lotes_activos.length
      ? p.lotes_activos
      : (currentStock > 0 ? [{ numero_lote: p.lote || 'ACTUAL', fecha_vencimiento: p.fecha_vencimiento || 'N/A', cantidad_disponible: currentStock }] : []);
    if (lots.length && !p.es_mercancia) {
      lotsBox.classList.remove('hidden');
      lotsBox.innerHTML = `<p class="font-extrabold text-slate-700 uppercase text-[10px]">📅 Existencias por Fecha de Vencimiento (FEFO — Sale primero el #1):</p>` +
        lots.map((l, idx) => `
          <div class="flex items-center justify-between px-2 py-1 rounded-lg ${idx === 0 ? 'bg-amber-50 border border-amber-200 text-amber-950 font-bold' : 'bg-white border border-slate-200 text-slate-700'}">
            <span>${idx === 0 ? '⏳ #1 Próximo a vencer' : `#${idx + 1} Existencia`}</span>
            <span>Vence: <strong>${escapeQuote(l.fecha_vencimiento)}</strong> • <strong>${l.cantidad_disponible}u</strong></span>
          </div>
        `).join('');
    } else {
      lotsBox.classList.add('hidden');
    }
  }
  const isSumar = document.getElementById('replenish-mode-sumar')?.checked;

  if (isSumar) {
    const pres = document.getElementById('replenish-presentation')?.value || 'CAJA';
    const qty = Math.max(0, parseInt(document.getElementById('replenish-quantity')?.value, 10) || 0);
    const addedUnits = calcMinUnits(p, pres, qty);
    const finalStock = currentStock + addedUnits;
    preview.innerHTML = `Stock Actual (${currentStock}u) + Compra (+${addedUnits}u en ${qty} ${pres}) = <span class="text-teal-700 font-extrabold text-xs">Total: ${finalStock} unidades</span>`;
  } else {
    const directVal = parseInt(document.getElementById('replenish-new-direct-stock')?.value, 10);
    const validDirect = isNaN(directVal) ? currentStock : Math.max(0, directVal);
    const diff = validDirect - currentStock;
    const diffSign = diff > 0 ? `+${diff}` : `${diff}`;
    preview.innerHTML = `Stock Actual (${currentStock}u) → <span class="text-amber-700 font-extrabold text-xs">Nuevo Valor Real: ${validDirect} unidades</span> (${diffSign}u de ajuste)`;
  }
}

async function submitReplenishStock(event) {
  if (event && event.preventDefault) event.preventDefault();
  const pId = parseInt(document.getElementById('replenish-product-id').value, 10);
  const p = sysState.products.find((x) => x.id === pId);
  if (!p) {
    showToast('Producto no seleccionado.', 'error');
    return;
  }

  const isSumar = document.getElementById('replenish-mode-sumar')?.checked;
  const modo = isSumar ? 'SUMAR' : 'REEMPLAZAR';
  const pres = document.getElementById('replenish-presentation').value;
  const qty = parseInt(document.getElementById('replenish-quantity').value, 10) || 0;
  const directStock = parseInt(document.getElementById('replenish-new-direct-stock').value, 10);
  const isMerch = p.es_mercancia || p.unidades_por_blister <= 1;
  const expiry = (document.getElementById('replenish-expiry')?.value || '').trim();
  const newPrice = parseFloat(document.getElementById('replenish-new-price').value);
  const newShelf = document.getElementById('replenish-new-shelf').value.trim();
  const cost = parseFloat(document.getElementById('replenish-cost').value);
  const motivo = document.getElementById('replenish-motivo').value.trim();

  if (!isMerch && !expiry) {
    showToast('La fecha de vencimiento es obligatoria para medicamentos.', 'error');
    return;
  }

  const fid = sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1;
  const effectiveExpiry = expiry || (isMerch ? '2099-12-31' : (p.fecha_vencimiento || '2027-12-31'));

  const payload = {
    farmacia_id: fid,
    producto_id: pId,
    modo: modo,
    presentacion: pres,
    cantidad: qty,
    nuevo_stock_directo: isNaN(directStock) ? null : directStock,
    lote: '',
    fecha_vencimiento: effectiveExpiry,
    nuevo_precio_base: isNaN(newPrice) ? null : newPrice,
    nueva_ubicacion: newShelf || null,
    costo_compra: isNaN(cost) ? null : cost,
    proveedor_id: document.getElementById('replenish-supplier-select')?.value ? parseInt(document.getElementById('replenish-supplier-select').value, 10) : null,
    numero_factura: document.getElementById('replenish-invoice-num')?.value?.trim() || '',
    condicion_pago: document.getElementById('replenish-payment-cond')?.value || 'CONTADO',
    costo_total_rd: document.getElementById('replenish-invoice-total')?.value ? parseFloat(document.getElementById('replenish-invoice-total').value) : null,
    motivo:
      motivo ||
      (modo === 'SUMAR'
        ? `Entrada de compra: ${qty} ${pres}`
        : 'Ajuste directo de valor real en almacén'),
  };

  try {
    const res = await fetch('/api/inventory/replenish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.ok) {
      closeReplenishModal();
      await refreshPharmacyWorkspace();
      showToast(`✅ ${data.message || 'Inventario actualizado exitosamente.'}`);
    } else {
      showToast(data.error || 'Error al actualizar inventario.', 'error');
    }
  } catch (err) {
    console.error('Error in submitReplenishStock:', err);
    showToast('Error de conexión con el servidor.', 'error');
  }
}

/* =========================================================================
   REGISTRO RÁPIDO DE NUEVO MEDICAMENTO O MERCANCÍA
   ========================================================================= */

let currentNewProductType = 'MEDICAMENTO';

const FRACTIONABLE_PRESENTATIONS = new Set([
  'Tabletas',
  'Tableta',
  'Comprimido',
  'Cápsula',
  'Cápsula Blanda',
  'Gragea',
  'Tableta Masticable',
  'Tableta Efervescente',
  'Tableta Sublingual',
]);

function setMerchUnitType(unitType) {
  const val = unitType === 'Paquete' ? 'Paquete' : 'Unidad';
  const hidden = document.getElementById('np-merch-unit-type');
  if (hidden) hidden.value = val;

  const btnU = document.getElementById('np-merch-btn-unidad');
  const btnP = document.getElementById('np-merch-btn-paquete');
  if (btnU) {
    btnU.className = val === 'Unidad'
      ? 'py-2 px-3 rounded-xl border-2 border-teal-600 bg-teal-50 text-teal-900 font-extrabold text-xs transition cursor-pointer'
      : 'py-2 px-3 rounded-xl border-2 border-slate-200 bg-white text-slate-700 hover:border-teal-400 font-bold text-xs transition cursor-pointer';
  }
  if (btnP) {
    btnP.className = val === 'Paquete'
      ? 'py-2 px-3 rounded-xl border-2 border-teal-600 bg-teal-50 text-teal-900 font-extrabold text-xs transition cursor-pointer'
      : 'py-2 px-3 rounded-xl border-2 border-slate-200 bg-white text-slate-700 hover:border-teal-400 font-bold text-xs transition cursor-pointer';
  }

  const priceLabel = document.getElementById('np-price-label');
  if (priceLabel) priceLabel.textContent = `Precio por ${val} (RD$) *`;
  const stockLabel = document.getElementById('np-stock-label');
  if (stockLabel) stockLabel.textContent = `Stock Inicial (${val === 'Paquete' ? 'Paquetes' : 'Unidades'}) *`;
  const badgeMode = document.getElementById('np-pack-mode-badge');
  if (badgeMode) badgeMode.textContent = `🛍️ Mercancía — Venta por ${val}`;
  updateNewProductLiveSummary();
}

function getSelectedNewProductPresentation() {
  if (currentNewProductType === 'MERCANCIA') {
    return document.getElementById('np-merch-unit-type')?.value || 'Unidad';
  }
  const sel = document.getElementById('np-presentation');
  const customInp = document.getElementById('np-presentation-custom');
  if (!sel) return 'Tabletas';
  if (sel.value === 'Otros' || sel.value === 'OTRA') {
    return (customInp?.value || '').trim() || 'Otros';
  }
  return sel.value || 'Tabletas';
}

function isFractionableNewProduct() {
  if (currentNewProductType === 'MERCANCIA') return false;
  const selVal = document.getElementById('np-presentation')?.value || 'Tabletas';
  return FRACTIONABLE_PRESENTATIONS.has(selVal);
}

function onNewProductPresentationChange() {
  if (currentNewProductType === 'MERCANCIA') {
    setMerchUnitType(document.getElementById('np-merch-unit-type')?.value || 'Unidad');
    return;
  }
  const sel = document.getElementById('np-presentation');
  const customInp = document.getElementById('np-presentation-custom');
  const ublistWrap = document.getElementById('np-ublist-wrap');
  const ublistInp = document.getElementById('np-u-blister');
  const ucajaInp = document.getElementById('np-u-caja');
  const labelUcaja = document.getElementById('np-label-ucaja');
  const badgeMode = document.getElementById('np-pack-mode-badge');
  const priceLabel = document.getElementById('np-price-label');

  if (customInp) {
    if (sel?.value === 'Otros' || sel?.value === 'OTRA') {
      customInp.classList.remove('hidden');
    } else {
      customInp.classList.add('hidden');
    }
  }

  const presName = getSelectedNewProductPresentation();
  const fractionable = isFractionableNewProduct();

  if (fractionable) {
    ublistWrap?.classList.remove('hidden');
    if (ublistInp && (parseInt(ublistInp.value, 10) || 0) <= 1) ublistInp.value = '10';
    if (ucajaInp && (parseInt(ucajaInp.value, 10) || 0) <= 1) ucajaInp.value = '100';
    if (labelUcaja) labelUcaja.textContent = 'Unid. por Caja';
    if (badgeMode) badgeMode.textContent = '💊 Fraccionable: Unidad, Blíster y Caja (editable)';
  } else {
    ublistWrap?.classList.add('hidden');
    if (ublistInp) ublistInp.value = '1';
    if (labelUcaja) labelUcaja.textContent = 'Unid. por Caja';
    if (ucajaInp && ucajaInp.value === '100') ucajaInp.value = '1';
    if (badgeMode) badgeMode.textContent = `🧴 Venta por unidad / envase (${presName})`;
  }

  if (priceLabel) {
    const shortPres = presName.length > 14 ? presName.split('(')[0].trim() : presName;
    priceLabel.textContent = `Precio / ${shortPres} (RD$) *`;
  }

  updateNewProductLiveSummary();
}

function updateNewProductLiveSummary() {
  const summaryEl = document.getElementById('np-live-summary');
  const warnEl = document.getElementById('np-expiry-warning');
  const isMerch = currentNewProductType === 'MERCANCIA';
  const expiryVal = isMerch ? '' : (document.getElementById('np-expiry')?.value || '');

  if (warnEl) {
    if (expiryVal) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const exp = new Date(expiryVal + 'T00:00:00');
      const diffDays = Math.round((exp - today) / (1000 * 60 * 60 * 24));
      if (diffDays <= 0) {
        warnEl.textContent = '⚠️ Atención: esta fecha de vencimiento ya está vencida o vence hoy.';
        warnEl.className = 'sm:col-span-2 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-rose-100 text-rose-800 border border-rose-300';
      } else if (diffDays <= 90) {
        warnEl.textContent = `⏳ Aviso: este medicamento vence en ${diffDays} días (próximo a vencer).`;
        warnEl.className = 'sm:col-span-2 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-amber-100 text-amber-900 border border-amber-300';
      } else {
        warnEl.className = 'hidden sm:col-span-2';
      }
    } else {
      warnEl.className = 'hidden sm:col-span-2';
    }
  }

  if (!summaryEl) return;
  const presName = getSelectedNewProductPresentation();
  const fractionable = isFractionableNewProduct();
  const uBlister = fractionable ? Math.max(1, parseInt(document.getElementById('np-u-blister')?.value, 10) || 1) : 1;
  const unitsPerBox = isMerch ? 1 : Math.max(1, parseInt(document.getElementById('np-u-caja')?.value, 10) || 1);
  const stockRaw = Math.max(0, parseInt(document.getElementById('np-stock-init')?.value, 10) || 0);
  const stockMode = isMerch ? 'UNIDADES' : (document.getElementById('np-stock-unit-mode')?.value || 'UNIDADES');
  const totalUnits = stockMode === 'CAJAS' ? stockRaw * unitsPerBox : stockRaw;
  const price = parseFloat(document.getElementById('np-price')?.value) || 0;
  const cost = parseFloat(document.getElementById('np-cost')?.value) || 0;

  let parts = [];
  if (isMerch) {
    parts.push(`🛍️ Stock: <strong>${totalUnits}</strong> ${presName}(s)`);
    if (price > 0) parts.push(`Precio: <strong>RD$ ${price.toFixed(2)} / ${presName}</strong>`);
  } else if (fractionable) {
    const boxes = Math.floor(totalUnits / unitsPerBox);
    const blisters = Math.floor(totalUnits / uBlister);
    const exactBlistersPerBox = unitsPerBox % uBlister === 0 ? `${unitsPerBox / uBlister} blíst. de ${uBlister}` : `blíster de ${uBlister}`;
    parts.push(`📦 1 Caja = <strong>${unitsPerBox}</strong> (${exactBlistersPerBox})`);
    parts.push(`Stock: <strong>${totalUnits}</strong> ${presName}(s) (${blisters} blíst. / ${boxes} caja${boxes === 1 ? '' : 's'})`);
    if (price > 0) {
      parts.push(`Blíster: <strong>RD$ ${(price * uBlister).toFixed(2)}</strong> • Caja: <strong>RD$ ${(price * unitsPerBox).toFixed(2)}</strong>`);
    }
  } else {
    parts.push(`📦 Stock total: <strong>${totalUnits}</strong> ${presName}`);
    if (price > 0 && unitsPerBox > 1) {
      parts.push(`Caja (${unitsPerBox}): <strong>RD$ ${(price * unitsPerBox).toFixed(2)}</strong>`);
    }
  }

  if (price > 0 && cost > 0) {
    const marginPct = ((price - cost) / price) * 100;
    const tone = marginPct >= 15 ? 'text-emerald-700' : 'text-amber-700';
    parts.push(`<span class="${tone}">Margen: <strong>${marginPct.toFixed(1)}%</strong></span>`);
  }

  summaryEl.innerHTML = parts.join(' &nbsp;•&nbsp; ');
}

function populateNewProductShelvesDatalist() {
  const dl = document.getElementById('np-shelves-list');
  if (!dl) return;
  const defaults = [
    'Anaquel A-01',
    'Anaquel B-01',
    'Anaquel C-01',
    'Mostrador Principal',
    'Vitrina Controlados',
    'Nevera / Cadena de Frío',
    'Pasillo Cuidado Personal',
  ];
  const seen = new Set(defaults.map((x) => x.toLowerCase()));
  const shelves = [...defaults];
  (sysState.products || []).forEach((p) => {
    const s = (p.ubicacion_anaquel || '').trim();
    if (s && !seen.has(s.toLowerCase())) {
      seen.add(s.toLowerCase());
      shelves.push(s);
    }
  });
  dl.innerHTML = '';
  shelves.forEach((s) => {
    const opt = document.createElement('option');
    opt.value = s;
    dl.appendChild(opt);
  });
}

function setNewProductType(type) {
  currentNewProductType = type === 'MERCANCIA' ? 'MERCANCIA' : 'MEDICAMENTO';
  const tabMerch = document.getElementById('np-tab-merch');
  const tabMed = document.getElementById('np-tab-med');
  const nameGrid = document.getElementById('np-name-active-grid');
  const labelName = document.getElementById('np-label-name');
  const activeWrap = document.getElementById('np-active-wrap');
  const activeInp = document.getElementById('np-active');
  const nameInp = document.getElementById('np-name');
  const merchUnitRow = document.getElementById('np-merch-unit-row');
  const medPresRow = document.getElementById('np-med-pres-row');
  const locExpRow = document.getElementById('np-loc-exp-row');
  const shelfLabel = document.getElementById('np-label-shelf');
  const shelfInp = document.getElementById('np-shelf');
  const expWrap = document.getElementById('np-expiry-wrap');
  const expInp = document.getElementById('np-expiry');
  const packGrid = document.getElementById('np-pack-grid');
  const ublistWrap = document.getElementById('np-ublist-wrap');
  const ucajaWrap = document.getElementById('np-ucaja-wrap');
  const stockModeWrap = document.getElementById('np-stock-mode-wrap');
  const rxWrap = document.getElementById('np-rx-wrap');
  const stockLabel = document.getElementById('np-stock-label');
  const stockInitInp = document.getElementById('np-stock-init');
  const categoryInp = document.getElementById('np-category');

  if (currentNewProductType === 'MERCANCIA') {
    if (tabMerch)
      tabMerch.className = 'py-2 px-3 rounded-xl font-extrabold transition bg-white text-teal-900 shadow-xs flex items-center justify-center gap-1.5';
    if (tabMed)
      tabMed.className = 'py-2 px-3 rounded-xl font-bold transition text-slate-600 hover:text-slate-900 flex items-center justify-center gap-1.5';

    if (nameGrid) nameGrid.className = 'grid grid-cols-1 gap-3';
    if (labelName) labelName.textContent = 'Nombre de la Mercancía *';
    if (nameInp) nameInp.placeholder = 'Ej. Desodorante Rexona, Lima de Uñas, Pañales...';
    activeWrap?.classList.add('hidden');
    if (activeInp) activeInp.required = false;

    merchUnitRow?.classList.remove('hidden');
    medPresRow?.classList.add('hidden');

    if (locExpRow) locExpRow.className = 'grid grid-cols-1 gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200';
    if (shelfLabel) shelfLabel.textContent = '📍 Ubicación / Anaquel (opcional)';
    if (shelfInp) {
      shelfInp.required = false;
      shelfInp.placeholder = 'Ej. Mostrador, Pasillo 1 (opcional)';
    }
    expWrap?.classList.add('hidden');
    if (expInp) expInp.required = false;

    if (packGrid) packGrid.className = 'grid grid-cols-2 gap-2';
    ublistWrap?.classList.add('hidden');
    ucajaWrap?.classList.add('hidden');
    stockModeWrap?.classList.add('hidden');
    rxWrap?.classList.add('hidden');
    if (stockInitInp && stockInitInp.value === '100') stockInitInp.value = '10';
    if (categoryInp && (!categoryInp.value || categoryInp.value === 'Medicamentos')) {
      categoryInp.value = 'Mercancías';
    }
    setMerchUnitType(document.getElementById('np-merch-unit-type')?.value || 'Unidad');
  } else {
    if (tabMed)
      tabMed.className = 'py-2 px-3 rounded-xl font-extrabold transition bg-white text-teal-900 shadow-xs flex items-center justify-center gap-1.5';
    if (tabMerch)
      tabMerch.className = 'py-2 px-3 rounded-xl font-bold transition text-slate-600 hover:text-slate-900 flex items-center justify-center gap-1.5';

    if (nameGrid) nameGrid.className = 'grid grid-cols-1 sm:grid-cols-2 gap-3';
    if (labelName) labelName.textContent = 'Nombre del Medicamento *';
    if (nameInp) nameInp.placeholder = 'Ej. Acetaminofén Genfar / Amoxil / Ventolin';
    activeWrap?.classList.remove('hidden');
    if (activeInp) activeInp.required = true;

    merchUnitRow?.classList.add('hidden');
    medPresRow?.classList.remove('hidden');

    if (locExpRow) locExpRow.className = 'grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200';
    if (shelfLabel) shelfLabel.textContent = '📍 Ubicación / Anaquel *';
    if (shelfInp) {
      shelfInp.required = true;
      shelfInp.placeholder = 'Ej. Anaquel A-1, Nevera';
    }
    expWrap?.classList.remove('hidden');
    if (expInp) expInp.required = true;

    if (packGrid) packGrid.className = 'grid grid-cols-2 sm:grid-cols-4 gap-2';
    ucajaWrap?.classList.remove('hidden');
    stockModeWrap?.classList.remove('hidden');
    rxWrap?.classList.remove('hidden');
    if (stockLabel) stockLabel.textContent = 'Stock Inicial *';
    if (stockInitInp && stockInitInp.value === '10') stockInitInp.value = '100';
    if (categoryInp && ['Cuidado Personal', 'Limas y Manicura', 'Mercancías'].includes(categoryInp.value)) {
      categoryInp.value = 'Analgésicos y Antipiréticos';
    }
    onNewProductPresentationChange();
  }
}

function generateRandomBarcode() {
  const code = typeof generateUniqueEan13Code === 'function' ? generateUniqueEan13Code() : (() => {
    let c = '746';
    for (let i = 0; i < 9; i++) c += Math.floor(Math.random() * 10);
    let s = 0;
    for (let i = 0; i < 12; i++) s += parseInt(c[i], 10) * (i % 2 === 0 ? 1 : 3);
    return c + ((10 - (s % 10)) % 10);
  })();
  const barcodeInp = document.getElementById('np-barcode');
  if (barcodeInp) barcodeInp.value = code;
  if (typeof refreshNewProductBarcodePreview === 'function') refreshNewProductBarcodePreview();
  return code;
}

function openNewProductModal() {
  const form = document.getElementById('new-product-form');
  if (form) form.reset();

  generateRandomBarcode();

  const expiryInp = document.getElementById('np-expiry');
  if (expiryInp) {
    const d = new Date();
    d.setMonth(d.getMonth() + 18);
    expiryInp.value = d.toISOString().slice(0, 10);
  }

  const ublistInit = document.getElementById('np-u-blister');
  if (ublistInit) ublistInit.value = '10';
  const ucajaInit = document.getElementById('np-u-caja');
  if (ucajaInit) ucajaInit.value = '100';
  const stockInitInp = document.getElementById('np-stock-init');
  if (stockInitInp) stockInitInp.value = '100';
  const minStockInp = document.getElementById('np-min-stock');
  if (minStockInp) minStockInp.value = '10';
  const stockModeSel = document.getElementById('np-stock-unit-mode');
  if (stockModeSel) stockModeSel.value = 'UNIDADES';
  const presSel = document.getElementById('np-presentation');
  if (presSel) presSel.value = 'Tabletas';
  const merchUnit = document.getElementById('np-merch-unit-type');
  if (merchUnit) merchUnit.value = 'Unidad';
  const customPres = document.getElementById('np-presentation-custom');
  if (customPres) {
    customPres.value = '';
    customPres.classList.add('hidden');
  }
  const extraDetails = document.getElementById('np-extra-details');
  if (extraDetails) extraDetails.open = false;

  populateNewProductShelvesDatalist();
  setNewProductType('MEDICAMENTO');
  if (typeof refreshNewProductBarcodePreview === 'function') refreshNewProductBarcodePreview();
  showModal('new-product-modal');
  setTimeout(() => document.getElementById('np-name')?.focus(), 80);
}

function closeNewProductModal() {
  hideModal('new-product-modal');
}

async function submitNewProduct(event) {
  if (event && event.preventDefault) event.preventDefault();
  const fid = sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1;
  const isMerch = currentNewProductType === 'MERCANCIA';
  const fractionable = isFractionableNewProduct();

  const presentation = getSelectedNewProductPresentation();
  const uBlister = isMerch ? 1 : (fractionable ? Math.max(1, parseInt(document.getElementById('np-u-blister')?.value, 10) || 1) : 1);
  const uCaja = isMerch ? 1 : Math.max(1, parseInt(document.getElementById('np-u-caja')?.value, 10) || 1);
  const bCaja = Math.max(1, Math.floor(uCaja / uBlister));
  const stockRaw = Math.max(0, parseInt(document.getElementById('np-stock-init')?.value, 10) || 0);
  const stockMode = isMerch ? 'UNIDADES' : (document.getElementById('np-stock-unit-mode')?.value || 'UNIDADES');
  const stockInit = stockMode === 'CAJAS' ? stockRaw * uCaja : stockRaw;

  const price = parseFloat(document.getElementById('np-price')?.value) || 0;
  const costRaw = document.getElementById('np-cost')?.value;
  const cost = costRaw !== undefined && costRaw !== '' ? parseFloat(costRaw) : null;

  let barcode = (document.getElementById('np-barcode')?.value || '').trim();
  if (!barcode) {
    generateRandomBarcode();
    barcode = (document.getElementById('np-barcode')?.value || '').trim();
  }

  const cat = (document.getElementById('np-category')?.value || '').trim();
  const name = (document.getElementById('np-name')?.value || '').trim();
  const active = isMerch ? '' : (document.getElementById('np-active')?.value || '').trim();
  const conc = isMerch ? '' : (document.getElementById('np-conc')?.value || '').trim();
  const lab = (document.getElementById('np-lab')?.value || '').trim();
  const shelf = (document.getElementById('np-shelf')?.value || '').trim();
  const expiry = isMerch ? '2099-12-31' : (document.getElementById('np-expiry')?.value || '');
  const minStock = parseInt(document.getElementById('np-min-stock')?.value, 10) || 5;
  const rx = !isMerch && !!document.getElementById('np-rx')?.checked;

  if (!name || price <= 0) {
    showToast('Por favor complete el nombre y el precio (*).', 'error');
    return;
  }
  if (!isMerch && (!active || !shelf || !expiry)) {
    showToast('Por favor complete principio activo, ubicación y fecha de vencimiento (*).', 'error');
    return;
  }

  const payload = {
    farmacia_id: fid,
    codigo_barras: barcode,
    categoria: cat || (isMerch ? 'Mercancías' : 'Medicamentos'),
    nombre_comercial: name,
    principio_activo: isMerch ? 'N/A' : active,
    concentracion: conc,
    laboratorio: lab || 'Estándar',
    unidad_minima_nombre: presentation,
    ubicacion_anaquel: shelf || 'Mostrador',
    sintomas_tags: isMerch
      ? `${cat || 'mercancia'},${name},${presentation},mercancia`
      : `${cat || 'medicamento'},${active},${presentation},medicamento`,
    lote: '',
    fecha_vencimiento: expiry,
    unidades_por_blister: uBlister,
    blisters_por_caja: bCaja,
    unidades_por_caja: uCaja,
    stock_total_unidades: stockInit,
    stock_minimo_alerta: minStock,
    precio_base: price,
    requiere_receta: rx,
    es_mercancia: isMerch,
  };
  if (cost !== null && !isNaN(cost) && cost >= 0) {
    payload.precio_costo = cost;
  }

  try {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.ok) {
      closeNewProductModal();
      await refreshPharmacyWorkspace();
      showToast(`✅ "${name}" (${presentation}) registrado correctamente en ${sysState.authenticatedPharmacy.nombre}.`);
    } else {
      showToast(data.error || 'Error registrando producto.', 'error');
    }
  } catch (err) {
    console.error('submitNewProduct error:', err);
    showToast('Error de conexión al registrar producto.', 'error');
  }
}

window.setMerchUnitType = setMerchUnitType;

window.onNewProductPresentationChange = onNewProductPresentationChange;
window.updateNewProductLiveSummary = updateNewProductLiveSummary;

function openPrescriptionModal(orderId) {
  const order = sysState.transactions.find((t) => t.id === orderId);
  if (!order) return;
  sysState.activeReviewOrderId = orderId;
  document.getElementById('rx-modal-title').textContent = `Receta Médica — Orden #${order.codigo_orden}`;
  document.getElementById('rx-modal-subtitle').textContent = `${order.cliente_nombre} • ${formatRD(order.total)}`;
  const rxImg = document.getElementById('rx-modal-img');
  if (rxImg) {
    if (order.receta_imagen_url) {
      rxImg.src = order.receta_imagen_url;
      rxImg.classList.remove('hidden');
    } else {
      rxImg.removeAttribute('src');
      rxImg.classList.add('hidden');
    }
  }
  showModal('rx-viewer-modal');
}

function closePrescriptionModal() {
  hideModal('rx-viewer-modal');
  sysState.activeReviewOrderId = null;
}

async function quickApproveOrder(orderId) {
  sysState.activeReviewOrderId = orderId;
  await submitPrescriptionReview('APROBAR');
}

async function submitPrescriptionReview(accion) {
  if (!sysState.activeReviewOrderId) return;
  const notas = document.getElementById('rx-pharmacist-note')?.value.trim() || '';
  const res = await fetch('/api/orders/review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      transaccion_id: sysState.activeReviewOrderId,
      accion,
      notas_farmaceutico: notas,
      farmaceutico_nombre: `Farmacéutico — ${sysState.authenticatedPharmacy.nombre}`,
    }),
  });
  const data = await res.json();
  if (data.ok) {
    closePrescriptionModal();
    await refreshPharmacyWorkspace();
    showToast(`Orden #${data.order.codigo_orden} actualizada (${data.order.estado_pedido}).`);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSistemaFarmacia);
} else {
  initSistemaFarmacia();
}


// ============================================================================
// CALCULADORA DE CAMBIO EN EFECTIVO Y ATAJOS DE TECLADO POS (PC & MOVIL)
// ============================================================================
function calculatePosChange() {
  const tenderInp = document.getElementById('pos-cash-tendered');
  const changeValEl = document.getElementById('pos-cash-change-val');
  if (!tenderInp || !changeValEl) return;

  const tendered = parseFloat(tenderInp.value || '0');
  const totalAmountStr = document.getElementById('pos-total-amount').textContent;
  const total = parseFloat(totalAmountStr.replace(/[^0-9.]/g, '') || '0');

  const diff = tendered - total;
  if (diff >= 0) {
    changeValEl.textContent = formatRD(diff);
    changeValEl.className = 'text-lg font-black text-emerald-700 font-mono';
  } else {
    changeValEl.textContent = `Faltan ${formatRD(Math.abs(diff))}`;
    changeValEl.className = 'text-lg font-black text-rose-600 font-mono';
  }
}

function quickCashAdd(val) {
  const tenderInp = document.getElementById('pos-cash-tendered');
  if (!tenderInp) return;
  const cur = parseFloat(tenderInp.value || '0');
  tenderInp.value = (cur + val).toFixed(2);
  calculatePosChange();
}

function quickCashExact() {
  const tenderInp = document.getElementById('pos-cash-tendered');
  const totalAmountStr = document.getElementById('pos-total-amount').textContent;
  const total = parseFloat(totalAmountStr.replace(/[^0-9.]/g, '') || '0');
  if (tenderInp) {
    tenderInp.value = total.toFixed(2);
    calculatePosChange();
  }
}

// Atajos de teclado en PC para el Mostrador de Farmacia: F2 Búsqueda, F4 Cobro, F8 En Espera, ESC Limpiar/Cerrar
window.addEventListener('keydown', (e) => {
  if (sysState.activeTab === 'pos') {
    if (e.key === 'F2') {
      e.preventDefault();
      const bInp = document.getElementById('pos-barcode-input');
      if (bInp) { bInp.focus(); bInp.select(); }
    } else if (e.key === 'F4') {
      e.preventDefault();
      submitPosSale();
    } else if (e.key === 'F8') {
      e.preventDefault();
      if (typeof holdCurrentPosSale === 'function') holdCurrentPosSale();
    } else if (e.key === 'Escape') {
      let closedAnyModal = false;
      const modals = document.querySelectorAll('[id$="-modal"]');
      modals.forEach((m) => {
        if (!m.classList.contains('hidden')) {
          m.classList.add('hidden');
          m.classList.remove('flex');
          closedAnyModal = true;
        }
      });
      const dd = document.getElementById('pos-search-dropdown');
      if (dd && !dd.classList.contains('hidden')) {
        dd.classList.add('hidden');
      }
      if (!closedAnyModal) {
        clearPosBarcodeSearch();
      }
    }
  }
});

function clearPosBarcodeSearch() {
  const bInp = document.getElementById('pos-barcode-input');
  const dd = document.getElementById('pos-search-dropdown');
  if (dd) dd.classList.add('hidden');
  if (bInp) {
    bInp.value = '';
    bInp.focus();
  }
}
window.clearPosBarcodeSearch = clearPosBarcodeSearch;

// ============================================================================
// BITACORA DE AUDITORIA DE INVENTARIO
// ============================================================================
async function openAuditLogsModal() {
  const modal = document.getElementById('audit-logs-modal');
  const tbody = document.getElementById('audit-logs-tbody');
  const countEl = document.getElementById('audit-logs-count');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  tbody.innerHTML = '<tr><td colspan="7" class="py-6 text-center text-slate-400">Cargando registros de auditoría...</td></tr>';

  try {
    const res = await fetch(`/api/inventory/audit-logs?farmacia_id=${sysState.authenticatedPharmacy.id}`);
    const data = await res.json();
    if (data.ok && data.audits) {
      countEl.textContent = data.audits.length;
      if (!data.audits.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="py-6 text-center text-slate-400 font-bold">No hay modificaciones manuales registradas aún. Todas las correcciones de precio, stock o lote aparecerán aquí.</td></tr>';
        return;
      }
      tbody.innerHTML = data.audits.map((a) => `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100">
          <td class="py-2.5 px-3 font-mono text-[11px] text-slate-500">${a.fecha_hora}</td>
          <td class="py-2.5 px-3 font-bold text-slate-900">${a.producto_nombre} <span class="text-slate-400 font-mono text-[10px]">(${a.lote})</span></td>
          <td class="py-2.5 px-3 font-extrabold text-teal-700 uppercase text-[10px]">${a.campo_modificado}</td>
          <td class="py-2.5 px-3 text-center font-mono text-rose-600 font-bold line-through">${a.valor_anterior}</td>
          <td class="py-2.5 px-3 text-center font-mono text-emerald-700 font-black">${a.valor_nuevo}</td>
          <td class="py-2.5 px-3 font-semibold text-slate-800">${a.usuario}</td>
          <td class="py-2.5 px-3 text-slate-600 font-medium italic">"${a.motivo}"</td>
        </tr>
      `).join('');
    }
  } catch (err) {
    tbody.innerHTML = '<tr><td colspan="7" class="py-6 text-center text-rose-600 font-bold">Error al cargar bitácora de auditoría.</td></tr>';
  }
}

function closeAuditLogsModal() {
  const modal = document.getElementById('audit-logs-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

// ============================================================================
// PROGRAMACION DE MENSAJES DE COBRANZA WHATSAPP
// ============================================================================
let currentScheduleDebtor = null;

function openScheduleDebtorModal(debtorId) {
  const d = sysState.debtors.find((x) => x.id === debtorId);
  if (!d) return;
  currentScheduleDebtor = d;

  document.getElementById('sch-debtor-id').value = d.id;
  document.getElementById('sch-debtor-name').value = d.cliente_nombre;
  document.getElementById('sch-debtor-phone').value = d.cliente_telefono || '809-555-0000';
  document.getElementById('sch-debtor-balance').value = formatRD(d.saldo_pendiente_rd);

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  document.getElementById('sch-date').value = tomorrow.toISOString().split('T')[0];

  const farmName = sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.nombre : 'Farmacia Davalsi';
  const bankInfo = sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.banco_cuenta : 'Popular: 789-451230-9 | Banreservas: 960-112233-4';

  document.getElementById('sch-message').value =
    `Hola ${d.cliente_nombre}, le saludamos de *${farmName}*. Le recordamos amablemente su saldo pendiente de *${formatRD(d.saldo_pendiente_rd)}* correspondiente a su compra de "${d.concepto}".\n\n💳 *Cuentas para transferencia:*\n${bankInfo}\n\nFavor responder a este mensaje con su comprobante de pago una vez realizado. ¡Muchas gracias!`;

  const modal = document.getElementById('schedule-debtor-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeScheduleDebtorModal() {
  const modal = document.getElementById('schedule-debtor-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function submitScheduleDebtorReminder(event) {
  event.preventDefault();
  const dateVal = document.getElementById('sch-date').value;
  const timeVal = document.getElementById('sch-time').value;
  showToast(`Mensaje de cobranza programado con éxito para el ${dateVal} a las ${timeVal}.`, 'success');
  closeScheduleDebtorModal();
}

function sendDirectWhatsAppDebtor() {
  if (!currentScheduleDebtor) return;
  const cleanPhone = (currentScheduleDebtor.cliente_telefono || '').replace(/\D/g, '');
  const msg = encodeURIComponent(document.getElementById('sch-message').value);
  const waUrl = `https://wa.me/${cleanPhone.startsWith('1') ? cleanPhone : '1' + cleanPhone}?text=${msg}`;
  window.open(waUrl, '_blank');
}


// ============================================================================
// LOGICA DE PESTAÑA DERECHA DEL POS: MEDICAMENTOS WHATSAPP EN VIVO
// ============================================================================
function switchPosRightTab(tab) {
  const btnWa = document.getElementById('tab-pos-right-wa');
  const btnOrd = document.getElementById('tab-pos-right-orders');
  const viewWa = document.getElementById('pos-right-wa-view');
  const viewOrd = document.getElementById('pos-right-orders-view');
  if (!btnWa || !btnOrd || !viewWa || !viewOrd) return;

  if (tab === 'wa') {
    btnWa.className = 'flex-1 py-2 rounded-xl bg-white text-teal-800 shadow transition flex items-center justify-center gap-1.5 font-bold';
    btnOrd.className = 'flex-1 py-2 rounded-xl text-slate-600 hover:text-slate-900 transition flex items-center justify-center gap-1.5 font-bold';
    viewWa.classList.remove('hidden');
    viewOrd.classList.add('hidden');
    renderPosWaLiveList();
  } else {
    btnOrd.className = 'flex-1 py-2 rounded-xl bg-white text-teal-800 shadow transition flex items-center justify-center gap-1.5 font-bold';
    btnWa.className = 'flex-1 py-2 rounded-xl text-slate-600 hover:text-slate-900 transition flex items-center justify-center gap-1.5 font-bold';
    viewOrd.classList.remove('hidden');
    viewWa.classList.add('hidden');
  }
}

function renderPosWaLiveList() {
  const container = document.getElementById('pos-wa-live-list');
  if (!container) return;

  const logs = sysState.whatsappLogs || [];
  if (!logs.length) {
    container.innerHTML = `
      <div class="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
        <span class="text-3xl">💬</span>
        <p class="font-extrabold text-xs text-slate-700">Sin mensajes de WhatsApp registrados aún</p>
        <p class="text-[11px] text-slate-500">Al confirmar pedidos o enviar recibos, aquí verás en tiempo real los medicamentos que se están enviando al cliente y a la farmacia.</p>
      </div>`;
    return;
  }

  container.innerHTML = logs.map((log) => {
    const isClient = log.destinatario_rol === 'PACIENTE_CLIENTE' || log.destinatario_rol === 'DEUDOR_CLIENTE';
    const cleanPhone = (log.telefono_destino || '').replace(/\D/g, '');
    const waUrl = `https://wa.me/${cleanPhone.startsWith('1') ? cleanPhone : '1' + cleanPhone}?text=${encodeURIComponent(log.mensaje_texto)}`;

    // Extraer líneas de medicamentos
    const lines = (log.mensaje_texto || '').split('\n');
    const medLines = lines.filter((l) => l.includes('•') || l.includes('1.') || l.includes('2.') || l.includes('3.') || l.includes('RD$') || l.includes('Caja') || l.includes('Blíster'));

    return `
      <div class="p-3.5 rounded-2xl bg-white border-2 border-slate-200 hover:border-teal-400 shadow-xs transition space-y-2.5">
        <div class="flex items-center justify-between">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${isClient ? 'bg-emerald-100 text-emerald-800' : 'bg-teal-100 text-teal-800'}">
            ${isClient ? '📱 WhatsApp Paciente' : '🏥 WhatsApp Farmacia'}
          </span>
          <span class="text-[10px] text-slate-400 font-mono">${log.fecha_hora}</span>
        </div>

        <div class="flex items-center justify-between text-xs">
          <div>
            <p class="font-extrabold text-slate-900">Orden / Ref: <span class="font-mono text-teal-700">#${log.codigo_orden}</span></p>
            <p class="text-[11px] font-mono text-slate-500 font-bold">Destino: +${log.telefono_destino}</p>
          </div>
          <a href="${waUrl}" target="_blank" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] shadow-xs flex items-center gap-1 transition">
            <span>💬</span> <span>Abrir WhatsApp</span>
          </a>
        </div>

        <!-- Desglose de los medicamentos que se están enviando al WhatsApp -->
        <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <span class="text-[10px] font-extrabold uppercase text-slate-600 flex items-center gap-1">
            <span>💊</span> <span>Medicamentos que se están enviando:</span>
          </span>
          <div class="text-[11px] text-slate-800 font-medium whitespace-pre-line leading-relaxed pl-2 border-l-2 border-emerald-500 bg-white p-2 rounded-lg border">
            ${medLines.length ? medLines.join('\n') : log.mensaje_texto.substring(0, 160) + '...'}
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function updatePosQuickAlertRibbon() {
  const prods = sysState.products || [];
  const debtors = sysState.debtors || [];
  const logs = sysState.whatsappLogs || [];

  // 1. Stock Bajo
  const lowStockCnt = prods.filter((p) => p.inventario && p.inventario.stock_total_unidades <= p.stock_minimo_alerta).length;
  const elLow = document.getElementById('pos-quick-low-stock-cnt');
  if (elLow) elLow.textContent = `${lowStockCnt} producto(s)`;

  // 2. Vencimiento <= 7 meses
  const exp7mCnt = prods.filter((p) => p.vencimiento && p.vencimiento.es_menor_7_meses).length;
  const elExp = document.getElementById('pos-quick-expiry-cnt');
  if (elExp) elExp.textContent = `${exp7mCnt} lote(s)`;

  // 3. Deudas Pendientes
  const totalDue = debtors.filter((d) => d.estado === 'PENDIENTE').reduce((acc, d) => acc + Number(d.saldo_pendiente_rd || 0), 0);
  const elDue = document.getElementById('pos-quick-debtors-total');
  if (elDue) elDue.textContent = formatRD(totalDue);

  // 4. WhatsApp Mensajes
  const elWa = document.getElementById('pos-quick-wa-cnt');
  if (elWa) elWa.textContent = `${logs.length} mensaje(s)`;
  const elWaBadge = document.getElementById('badge-sys-wa-count');
  if (elWaBadge) elWaBadge.textContent = logs.length;

  renderPosWaLiveList();
}


/* =========================================================================
   MÓDULO DE REPORTES: VENTA DIARIA, VENTA MENSUAL, TABLAS INTERACTIVAS E IMPRESIÓN
   ========================================================================= */

function switchReportSubTab(subTab) {
  const normalized = subTab === 'comparativa' ? 'graficos' : (subTab || 'diario');
  sysReportState.activeSubTab = normalized;
  const subtabs = ['diario', 'mensual', 'graficos', 'finanzas'];
  subtabs.forEach((st) => {
    const btn = document.getElementById(`rep-subtab-btn-${st}`);
    const panel = document.getElementById(`rep-subpanel-${st}`);
    if (panel) {
      if (st === normalized) {
        panel.classList.remove('hidden');
        panel.style.display = 'block';
      } else {
        panel.classList.add('hidden');
        panel.style.display = 'none';
      }
    }
    if (btn) {
      if (st === normalized) {
        btn.className = 'px-4 py-2 rounded-lg text-xs font-extrabold transition bg-teal-600 text-white shadow-xs flex items-center gap-1.5 cursor-pointer';
      } else {
        btn.className = 'px-4 py-2 rounded-lg text-xs font-bold transition text-slate-600 hover:text-slate-900 flex items-center gap-1.5 cursor-pointer';
      }
    }
  });

  const ind = document.getElementById('rep-subtab-indicator');
  if (ind) {
    if (normalized === 'diario') ind.textContent = `Visualizando: Venta Diaria (${sysReportState.dailyDate})`;
    else if (normalized === 'mensual') ind.textContent = `Visualizando: Venta Mensual (${sysReportState.monthlyMonth})`;
    else if (normalized === 'finanzas') ind.textContent = `Visualizando: Finanzas y Cierre de Caja`;
    else ind.textContent = `Visualizando: Gráficos y Comparativas`;
  }

  if (normalized === 'diario') {
    loadAndRenderDailyReport();
  } else if (normalized === 'mensual') {
    loadAndRenderMonthlyReport();
  } else if (normalized === 'graficos') {
    loadSysDashboardAndReports();
    loadAndRenderComparativeStats();
  } else if (normalized === 'finanzas') {
    if (typeof loadProfitabilityReport === 'function') loadProfitabilityReport();
  }
}

function initSalesReportsView() {
  const todayStr = new Date().toISOString().slice(0, 10);
  const thisMonthStr = new Date().toISOString().slice(0, 7);

  if (!sysReportState.dailyDate) sysReportState.dailyDate = todayStr;
  if (!sysReportState.monthlyMonth) sysReportState.monthlyMonth = thisMonthStr;

  const dPicker = document.getElementById('rep-daily-picker');
  if (dPicker && !dPicker.value) dPicker.value = sysReportState.dailyDate;

  const mPicker = document.getElementById('rep-monthly-month-picker');
  if (mPicker && !mPicker.value) mPicker.value = sysReportState.monthlyMonth;

  switchReportSubTab(sysReportState.activeSubTab || 'diario');
}

// -------------------------------------------------------------
// VENTA DIARIA: Carga, Filtros y Render de Tabla Interactiva
// -------------------------------------------------------------

function onDailyReportDateChange(val) {
  if (!val) return;
  sysReportState.dailyDate = val;
  const ind = document.getElementById('rep-subtab-indicator');
  if (ind) ind.textContent = `Visualizando: Venta Diaria (${val})`;
  loadAndRenderDailyReport(val);
}

function setDailyReportQuick(type) {
  const d = new Date();
  if (type === 'yesterday') {
    d.setDate(d.getDate() - 1);
  }
  const dateStr = d.toISOString().slice(0, 10);
  sysReportState.dailyDate = dateStr;
  const picker = document.getElementById('rep-daily-picker');
  if (picker) picker.value = dateStr;
  onDailyReportDateChange(dateStr);
}

async function loadAndRenderDailyReport(targetDate) {
  const dateStr = targetDate || sysReportState.dailyDate || new Date().toISOString().slice(0, 10);
  const fid = sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1;

  try {
    const res = await fetch(`/api/transactions?farmacia_id=${fid}&fecha_dia=${dateStr}&limit=500`);
    const data = await res.json();
    if (data.ok) {
      sysReportState.dailyTransactions = data.transactions || [];
    } else {
      sysReportState.dailyTransactions = [];
    }
  } catch (err) {
    console.error('Error cargando transacciones diarias:', err);
    sysReportState.dailyTransactions = [];
  }

  renderDailySalesReport();
}

function filterDailySalesTable() {
  const methodSel = document.getElementById('rep-daily-method-filter');
  const channelSel = document.getElementById('rep-daily-channel-filter');
  const searchInp = document.getElementById('rep-daily-search');

  sysReportState.dailyMethodFilter = methodSel ? methodSel.value : 'TODOS';
  sysReportState.dailyChannelFilter = channelSel ? channelSel.value : 'TODOS';
  sysReportState.dailySearchQuery = searchInp ? searchInp.value.trim().toLowerCase() : '';

  renderDailySalesReport();
}

function renderDailySalesReport() {
  const tbody = document.getElementById('rep-daily-tbody');
  const tfoot = document.getElementById('rep-daily-tfoot');
  if (!tbody) return;

  const txs = sysReportState.dailyTransactions || [];
  const methodF = sysReportState.dailyMethodFilter || 'TODOS';
  const channelF = sysReportState.dailyChannelFilter || 'TODOS';
  const query = sysReportState.dailySearchQuery || '';

  // Filtrado
  const filtered = txs.filter((tx) => {
    if (tx.estado_pedido === 'RECHAZADO_RECETA') return false;

    if (methodF !== 'TODOS') {
      if (methodF === 'EFECTIVO' && tx.metodo_pago !== 'EFECTIVO') return false;
      if (methodF === 'TARJETA' && tx.metodo_pago !== 'TARJETA') return false;
      if (methodF === 'DEPOSITO_CUENTA' && tx.metodo_pago !== 'DEPOSITO_CUENTA' && tx.metodo_pago !== 'TRANSFERENCIA') return false;
    }

    if (channelF !== 'TODOS') {
      if (tx.canal !== channelF) return false;
    }

    if (query) {
      const matchTicket = (tx.codigo_orden || '').toLowerCase().includes(query);
      const matchClient = (tx.cliente_nombre || '').toLowerCase().includes(query);
      const matchItems = (tx.items || []).some((i) => (i.nombre_comercial || '').toLowerCase().includes(query) || (i.principio_activo || '').toLowerCase().includes(query));
      if (!matchTicket && !matchClient && !matchItems) return false;
    }

    return true;
  });

  // Cálculo de KPIs
  let sumTotal = 0;
  let sumCash = 0;
  let sumCard = 0;
  let sumTransfer = 0;
  let totalUnits = 0;

  filtered.forEach((tx) => {
    const tot = Number(tx.total || 0);
    sumTotal += tot;

    if (tx.metodo_pago === 'EFECTIVO') sumCash += tot;
    else if (tx.metodo_pago === 'TARJETA') sumCard += tot;
    else sumTransfer += tot;

    (tx.items || []).forEach((item) => {
      totalUnits += Number(item.unidades_minimas_descontadas || item.cantidad_presentacion || 1);
    });
  });

  const avgTicket = filtered.length > 0 ? sumTotal / filtered.length : 0;

  // Actualizar KPIs en pantalla
  const elTot = document.getElementById('rep-daily-kpi-total');
  const elTxCount = document.getElementById('rep-daily-kpi-txcount');
  const elCash = document.getElementById('rep-daily-kpi-cash');
  const elCard = document.getElementById('rep-daily-kpi-card');
  const elTrans = document.getElementById('rep-daily-kpi-transfer');
  const elItems = document.getElementById('rep-daily-kpi-items');
  const elAvg = document.getElementById('rep-daily-kpi-ticketavg');
  const elBadge = document.getElementById('rep-daily-results-badge');
  const elSumm = document.getElementById('rep-daily-table-summary');

  if (elTot) elTot.textContent = formatRD(sumTotal);
  if (elTxCount) elTxCount.textContent = `${filtered.length} facturas emitidas`;
  if (elCash) elCash.textContent = formatRD(sumCash);
  if (elCard) elCard.textContent = formatRD(sumCard);
  if (elTrans) elTrans.textContent = formatRD(sumTransfer);
  if (elItems) elItems.textContent = `${totalUnits} unid.`;
  if (elAvg) elAvg.textContent = `Ticket prom: ${formatRD(avgTicket)}`;
  if (elBadge) elBadge.textContent = `Mostrando ${filtered.length} de ${txs.length} ventas`;
  if (elSumm) elSumm.textContent = `Fecha: ${sysReportState.dailyDate} • Total Facturado: ${formatRD(sumTotal)}`;

  // Renderizar filas de tabla
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-12 text-center text-slate-400">
      <div class="text-3xl mb-2">📋</div>
      <p class="font-extrabold text-slate-700">No se encontraron ventas para esta fecha o filtros</p>
      <p class="text-xs text-slate-400 mt-1">Seleccione otra fecha en el calendario o cambie los filtros de búsqueda.</p>
    </td></tr>`;
    if (tfoot) tfoot.innerHTML = '';
    return;
  }

  tbody.innerHTML = filtered
    .map((tx) => {
      const horaStr = tx.fecha_hora ? (tx.fecha_hora.slice(11, 19) || tx.fecha_hora) : '--:--';
      const itemsListHtml = (tx.items || [])
        .map((i) => {
          const lotText = i.lote ? `<span class="text-slate-400 font-mono text-[10px]">(${i.lote})</span>` : '';
          const subitem = Number(i.subtotal || i.precio_cobrado || 0);
          return `
            <div class="py-0.5 text-[11px] text-slate-700 flex items-start justify-between gap-1">
              <span>• <strong class="text-slate-900">${i.cantidad_presentacion}x</strong> ${i.presentacion} ${i.nombre_comercial} ${lotText}</span>
              <span class="font-mono text-slate-600 font-bold">${formatRD(subitem)}</span>
            </div>
          `;
        })
        .join('');

      let paymentBadgeCls = 'bg-slate-100 text-slate-700 border-slate-200';
      let paymentIcon = '💵';
      if (tx.metodo_pago === 'EFECTIVO') {
        paymentBadgeCls = 'bg-emerald-50 text-emerald-800 border-emerald-300';
        paymentIcon = '💵';
      } else if (tx.metodo_pago === 'TARJETA') {
        paymentBadgeCls = 'bg-sky-50 text-sky-800 border-sky-300';
        paymentIcon = '💳';
      } else {
        paymentBadgeCls = 'bg-purple-50 text-purple-800 border-purple-300';
        paymentIcon = '🏦';
      }

      const channelBadge =
        tx.canal === 'POS_MOSTRADOR'
          ? `<span class="px-2 py-0.5 rounded-lg bg-teal-50 text-teal-800 font-extrabold text-[10px] border border-teal-200">🛒 POS Mostrador</span>`
          : `<span class="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-800 font-extrabold text-[10px] border border-indigo-200">📱 App Móvil</span>`;

      return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100">
          <td class="py-3 px-4 font-mono">
            <span class="font-extrabold text-slate-900">#${tx.codigo_orden}</span>
            <span class="block text-[11px] text-slate-500 font-semibold">${horaStr}</span>
          </td>
          <td class="py-3 px-4">
            <p class="font-extrabold text-slate-900">${tx.cliente_nombre || 'Cliente Mostrador'}</p>
            <p class="text-[10px] text-slate-400 font-mono">${tx.cliente_telefono ? `+${tx.cliente_telefono}` : 'Sin teléfono'}</p>
          </td>
          <td class="py-3 px-4">${channelBadge}</td>
          <td class="py-3 px-4">
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-extrabold border ${paymentBadgeCls}">
              <span>${paymentIcon}</span>
              <span>${tx.metodo_pago}</span>
            </span>
            ${tx.numero_comprobante ? `<span class="block text-[10px] text-slate-400 font-mono mt-0.5">Ref: ${tx.numero_comprobante}</span>` : ''}
          </td>
          <td class="py-3 px-4">${itemsListHtml || '<span class="text-slate-400">Sin desglose</span>'}</td>
          <td class="py-3 px-4 text-right">
            <span class="font-extrabold text-base text-slate-900">${formatRD(tx.total)}</span>
          </td>
          <td class="py-3 px-4 text-center">
            <button type="button" onclick="openReceiptById(${tx.id})" class="px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-extrabold text-xs transition cursor-pointer border border-teal-200 shadow-2xs">
              🧾 Ver Ticket
            </button>
          </td>
        </tr>
      `;
    })
    .join('');

  if (tfoot) {
    tfoot.innerHTML = `
      <tr>
        <td colspan="4" class="py-3 px-4 uppercase text-xs tracking-wider text-slate-600">
          TOTAL CUADRE DEL DÍA (${filtered.length} facturas)
        </td>
        <td class="py-3 px-4 text-[11px] text-slate-600 font-bold">
          Efectivo: <span class="text-emerald-700">${formatRD(sumCash)}</span> | Tarjeta: <span class="text-sky-700">${formatRD(sumCard)}</span> | Transf: <span class="text-purple-700">${formatRD(sumTransfer)}</span>
        </td>
        <td class="py-3 px-4 text-right text-base font-extrabold text-teal-900">
          ${formatRD(sumTotal)}
        </td>
        <td></td>
      </tr>
    `;
  }
}

// -------------------------------------------------------------
// VENTA MENSUAL: Carga, Agrupación Día a Día y Render de Tabla
// -------------------------------------------------------------

function onMonthlyReportMonthChange(val) {
  if (!val) return;
  sysReportState.monthlyMonth = val;
  const ind = document.getElementById('rep-subtab-indicator');
  if (ind) ind.textContent = `Visualizando: Venta Mensual (${val})`;
  loadAndRenderMonthlyReport(val);
}

function setMonthlyReportQuick(type) {
  const thisMonthStr = new Date().toISOString().slice(0, 7);
  sysReportState.monthlyMonth = thisMonthStr;
  const picker = document.getElementById('rep-monthly-month-picker');
  if (picker) picker.value = thisMonthStr;
  onMonthlyReportMonthChange(thisMonthStr);
}

function toggleMonthlyViewMode(mode) {
  sysReportState.monthlyViewMode = mode;
  const btnDays = document.getElementById('rep-monthly-btn-view-days');
  const btnAll = document.getElementById('rep-monthly-btn-view-all');
  const cDays = document.getElementById('rep-monthly-container-days');
  const cAll = document.getElementById('rep-monthly-container-all');

  if (mode === 'days') {
    if (btnDays) btnDays.className = 'px-3 py-1 rounded-lg text-xs font-extrabold bg-white text-slate-900 shadow-xs transition';
    if (btnAll) btnAll.className = 'px-3 py-1 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 transition';
    if (cDays) { cDays.classList.remove('hidden'); cDays.style.display = 'block'; }
    if (cAll) { cAll.classList.add('hidden'); cAll.style.display = 'none'; }
  } else {
    if (btnDays) btnDays.className = 'px-3 py-1 rounded-lg text-xs font-bold text-slate-600 hover:text-slate-900 transition';
    if (btnAll) btnAll.className = 'px-3 py-1 rounded-lg text-xs font-extrabold bg-white text-slate-900 shadow-xs transition';
    if (cDays) { cDays.classList.add('hidden'); cDays.style.display = 'none'; }
    if (cAll) { cAll.classList.remove('hidden'); cAll.style.display = 'block'; }
  }
}

async function loadAndRenderMonthlyReport(targetMonth) {
  const monthStr = targetMonth || sysReportState.monthlyMonth || new Date().toISOString().slice(0, 7);
  const fid = sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1;

  try {
    const res = await fetch(`/api/transactions?farmacia_id=${fid}&fecha_mes=${monthStr}&limit=1000`);
    const data = await res.json();
    if (data.ok) {
      sysReportState.monthlyTransactions = data.transactions || [];
    } else {
      sysReportState.monthlyTransactions = [];
    }
  } catch (err) {
    console.error('Error cargando transacciones mensuales:', err);
    sysReportState.monthlyTransactions = [];
  }

  renderMonthlySalesReport();
}

function filterMonthlyAllTable() {
  const inp = document.getElementById('rep-monthly-all-search');
  sysReportState.monthlySearchQuery = inp ? inp.value.trim().toLowerCase() : '';
  renderMonthlyAllTableRows();
}

function renderMonthlySalesReport() {
  const tbodyDays = document.getElementById('rep-monthly-days-tbody');
  const tfootDays = document.getElementById('rep-monthly-days-tfoot');
  if (!tbodyDays) return;

  const txs = (sysReportState.monthlyTransactions || []).filter((t) => t.estado_pedido !== 'RECHAZADO_RECETA');

  // Agrupar por día
  const daysMap = {};
  let totalMonth = 0;
  let cashMonth = 0;
  let cardMonth = 0;
  let transMonth = 0;

  txs.forEach((tx) => {
    const day = tx.fecha_dia || (tx.fecha_hora ? tx.fecha_hora.slice(0, 10) : 'Desconocido');
    const tot = Number(tx.total || 0);

    totalMonth += tot;
    if (tx.metodo_pago === 'EFECTIVO') cashMonth += tot;
    else if (tx.metodo_pago === 'TARJETA') cardMonth += tot;
    else transMonth += tot;

    if (!daysMap[day]) {
      const dt = new Date(day + 'T12:00:00');
      const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
      const diaNom = !isNaN(dt.getDay()) ? diasSemana[dt.getDay()] : '';
      daysMap[day] = {
        fecha: day,
        diaSemana: diaNom,
        count: 0,
        cash: 0,
        card: 0,
        transfer: 0,
        total: 0,
      };
    }

    daysMap[day].count += 1;
    daysMap[day].total += tot;
    if (tx.metodo_pago === 'EFECTIVO') daysMap[day].cash += tot;
    else if (tx.metodo_pago === 'TARJETA') daysMap[day].card += tot;
    else daysMap[day].transfer += tot;
  });

  const sortedDays = Object.values(daysMap).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const activeDaysCount = sortedDays.length;
  const avgDaily = activeDaysCount > 0 ? totalMonth / activeDaysCount : 0;

  // Encontrar el día pico
  let topDay = { fecha: 'Sin datos', total: 0, diaSemana: '' };
  sortedDays.forEach((d) => {
    if (d.total > topDay.total) {
      topDay = d;
    }
  });

  // Actualizar KPIs del Mes
  const elTot = document.getElementById('rep-monthly-kpi-total');
  const elCnt = document.getElementById('rep-monthly-kpi-txcount');
  const elAvg = document.getElementById('rep-monthly-kpi-dailyavg');
  const elDaysCnt = document.getElementById('rep-monthly-kpi-activedays');
  const elCash = document.getElementById('rep-monthly-kpi-cash');
  const elCard = document.getElementById('rep-monthly-kpi-cardtrans');
  const elTopAmt = document.getElementById('rep-monthly-kpi-topday-amount');
  const elTopDate = document.getElementById('rep-monthly-kpi-topday-date');
  const elDaysBadge = document.getElementById('rep-monthly-days-count-badge');

  if (elTot) elTot.textContent = formatRD(totalMonth);
  if (elCnt) elCnt.textContent = `${txs.length} transacciones en el mes`;
  if (elAvg) elAvg.textContent = formatRD(avgDaily);
  if (elDaysCnt) elDaysCnt.textContent = `${activeDaysCount} días con ventas registradas`;
  if (elCash) elCash.textContent = formatRD(cashMonth);
  if (elCard) elCard.textContent = formatRD(cardMonth + transMonth);
  if (elTopAmt) elTopAmt.textContent = formatRD(topDay.total);
  if (elTopDate) elTopDate.textContent = topDay.total > 0 ? `${topDay.fecha} (${topDay.diaSemana})` : 'Sin datos';
  if (elDaysBadge) elDaysBadge.textContent = `${activeDaysCount} días con actividad`;

  // Renderizar filas del consolidado por día
  if (!sortedDays.length) {
    tbodyDays.innerHTML = `<tr><td colspan="8" class="py-12 text-center text-slate-400">
      <div class="text-3xl mb-2">📆</div>
      <p class="font-extrabold text-slate-700">No hay ventas registradas en este mes (${sysReportState.monthlyMonth})</p>
      <p class="text-xs text-slate-400 mt-1">Seleccione otro mes en el selector superior.</p>
    </td></tr>`;
    if (tfootDays) tfootDays.innerHTML = '';
  } else {
    tbodyDays.innerHTML = sortedDays
      .map((d) => {
        return `
          <tr class="hover:bg-slate-50 transition border-b border-slate-100">
            <td class="py-3 px-4 font-mono font-extrabold text-slate-900">${d.fecha}</td>
            <td class="py-3 px-4 font-bold text-slate-700">${d.diaSemana}</td>
            <td class="py-3 px-4 text-center">
              <span class="px-2 py-0.5 rounded-full bg-slate-100 font-extrabold text-[11px] text-slate-800">${d.count} ventas</span>
            </td>
            <td class="py-3 px-4 text-right font-mono text-emerald-800 font-bold">${formatRD(d.cash)}</td>
            <td class="py-3 px-4 text-right font-mono text-sky-800 font-bold">${formatRD(d.card)}</td>
            <td class="py-3 px-4 text-right font-mono text-purple-800 font-bold">${formatRD(d.transfer)}</td>
            <td class="py-3 px-4 text-right font-extrabold text-slate-900 text-sm">${formatRD(d.total)}</td>
            <td class="py-3 px-4 text-center">
              <button type="button" onclick="jumpToDayReport('${d.fecha}')" class="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-extrabold text-xs transition cursor-pointer border border-teal-200 shadow-2xs">
                📅 Ver Detalle del Día
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    if (tfootDays) {
      tfootDays.innerHTML = `
        <tr>
          <td colspan="2" class="py-3 px-4 uppercase text-xs tracking-wider text-slate-700">TOTAL MES (${activeDaysCount} días)</td>
          <td class="py-3 px-4 text-center text-xs">${txs.length} ventas</td>
          <td class="py-3 px-4 text-right text-xs text-emerald-800">${formatRD(cashMonth)}</td>
          <td class="py-3 px-4 text-right text-xs text-sky-800">${formatRD(cardMonth)}</td>
          <td class="py-3 px-4 text-right text-xs text-purple-800">${formatRD(transMonth)}</td>
          <td class="py-3 px-4 text-right text-base text-indigo-900">${formatRD(totalMonth)}</td>
          <td></td>
        </tr>
      `;
    }
  }

  renderMonthlyAllTableRows();
}

function renderMonthlyAllTableRows() {
  const tbodyAll = document.getElementById('rep-monthly-all-tbody');
  if (!tbodyAll) return;

  const txs = (sysReportState.monthlyTransactions || []).filter((t) => t.estado_pedido !== 'RECHAZADO_RECETA');
  const q = sysReportState.monthlySearchQuery || '';

  const filtered = txs.filter((tx) => {
    if (!q) return true;
    const matchTicket = (tx.codigo_orden || '').toLowerCase().includes(q);
    const matchClient = (tx.cliente_nombre || '').toLowerCase().includes(q);
    const matchItems = (tx.items || []).some((i) => (i.nombre_comercial || '').toLowerCase().includes(q));
    return matchTicket || matchClient || matchItems;
  });

  if (!filtered.length) {
    tbodyAll.innerHTML = `<tr><td colspan="8" class="py-8 text-center text-slate-400">No hay ventas registradas que coincidan con la búsqueda.</td></tr>`;
    return;
  }

  tbodyAll.innerHTML = filtered
    .map((tx) => {
      const itemsText = (tx.items || []).map((i) => `${i.cantidad_presentacion}x ${i.nombre_comercial}`).join(', ');
      return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100">
          <td class="py-3 px-4 font-mono text-[11px] text-slate-600">${tx.fecha_hora || tx.fecha_dia}</td>
          <td class="py-3 px-4 font-mono font-extrabold text-slate-900">#${tx.codigo_orden}</td>
          <td class="py-3 px-4 font-bold text-slate-800">${tx.cliente_nombre || 'Cliente'}</td>
          <td class="py-3 px-4">
            <span class="px-2 py-0.5 rounded-lg text-[10px] font-bold ${tx.canal === 'POS_MOSTRADOR' ? 'bg-teal-50 text-teal-800' : 'bg-indigo-50 text-indigo-800'}">${tx.canal}</span>
          </td>
          <td class="py-3 px-4">
            <span class="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700">${tx.metodo_pago}</span>
          </td>
          <td class="py-3 px-4 text-[11px] text-slate-600 max-w-xs truncate" title="${itemsText}">${itemsText}</td>
          <td class="py-3 px-4 text-right font-extrabold text-slate-900">${formatRD(tx.total)}</td>
          <td class="py-3 px-4 text-center">
            <button type="button" onclick="openReceiptById(${tx.id})" class="px-2.5 py-1 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-extrabold text-xs transition border border-teal-200">
              🧾 Recibo
            </button>
          </td>
        </tr>
      `;
    })
    .join('');
}

function jumpToDayReport(dateStr) {
  sysReportState.dailyDate = dateStr;
  const picker = document.getElementById('rep-daily-picker');
  if (picker) picker.value = dateStr;
  switchReportSubTab('diario');
}

// -------------------------------------------------------------
// IMPRESIÓN FORMAL DE REPORTES (@media print)
// -------------------------------------------------------------

// =============================================================================
// MOTOR OFICIAL DE IMPRESION PROFESIONAL FARMASYS (IFRAME AISLADO & FISCAL)
// =============================================================================

function executePrintHtml(htmlContent, pageTitle = 'FarmaSys POS - Documento') {
  let printFrame = document.getElementById('sys-print-iframe');
  if (!printFrame) {
    printFrame = document.createElement('iframe');
    printFrame.id = 'sys-print-iframe';
    printFrame.style.position = 'fixed';
    printFrame.style.right = '0';
    printFrame.style.bottom = '0';
    printFrame.style.width = '0';
    printFrame.style.height = '0';
    printFrame.style.border = '0';
    document.body.appendChild(printFrame);
  }

  // Fallback en stage de la misma página
  const stage = document.getElementById('sys-print-stage');
  if (stage) {
    stage.innerHTML = htmlContent;
  }

  const doc = printFrame.contentWindow.document;
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <title>${pageTitle}</title>
      <style>
        @page {
          size: auto;
          margin: 10mm 10mm 12mm 10mm;
        }
        body {
          font-family: Arial, sans-serif;
          color: #0f172a;
          background: #ffffff;
          margin: 0;
          padding: 8px;
          font-size: 11px;
          line-height: 1.35;
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 10px;
          font-size: 10px;
        }
        th, td {
          border: 1px solid #94a3b8;
          padding: 5px 6px;
          text-align: left;
        }
        th {
          background-color: #f1f5f9 !important;
          font-weight: bold;
          text-transform: uppercase;
          font-size: 9px;
        }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .font-mono { font-family: 'Courier New', Courier, monospace; }
        .font-bold { font-weight: bold; }
        .header-box {
          border-bottom: 2px solid #0f172a;
          padding-bottom: 8px;
          margin-bottom: 12px;
        }
        .footer-signatures {
          margin-top: 35px;
          display: flex;
          justify-content: space-between;
          page-break-inside: avoid;
        }
        .sig-line {
          width: 30%;
          border-top: 1px solid #64748b;
          text-align: center;
          padding-top: 4px;
          font-size: 10px;
          color: #475569;
        }
        .badge-pill {
          display: inline-block;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 9px;
          font-weight: bold;
        }
      </style>
    </head>
    <body>
      ${htmlContent}
    </body>
    </html>
  `);
  doc.close();

  setTimeout(() => {
    try {
      printFrame.contentWindow.focus();
      printFrame.contentWindow.print();
    } catch (e) {
      console.error('Error invoking print iframe:', e);
      window.print();
    }
  }, 250);
}

function onReceiptPrintFormatChange(fmt) {
  try { localStorage.setItem('farmasys_receipt_paper_width', fmt); } catch (e) {}
  const lbl = document.getElementById('btn-print-modal-receipt-label');
  if (lbl) {
    lbl.textContent = fmt === '58mm' ? 'Imprimir (58mm)' : (fmt === 'A4' ? 'Imprimir (Hoja)' : 'Imprimir (80mm)');
  }
}
window.onReceiptPrintFormatChange = onReceiptPrintFormatChange;

function printCurrentModalReceipt() {
  const fmtSel = document.getElementById('receipt-print-format');
  const fmt = fmtSel ? fmtSel.value : (localStorage.getItem('farmasys_receipt_paper_width') || '80mm');
  const area = document.getElementById('printable-receipt-area');

  if (area) {
    // Clonar contenido y eliminar cualquier botón o elemento con .print:hidden / .no-print
    const clone = area.cloneNode(true);
    clone.querySelectorAll('.no-print, button, [class*="print:hidden"]').forEach((el) => el.remove());

    let maxW = '302px';
    let fontSize = '11px';
    let pageCss = '@page { size: 80mm auto; margin: 2mm; }';
    if (fmt === '58mm') {
      maxW = '218px';
      fontSize = '10px';
      pageCss = '@page { size: 58mm auto; margin: 1.5mm; }';
    } else if (fmt === 'A4') {
      maxW = '680px';
      fontSize = '13px';
      pageCss = '@page { margin: 12mm; }';
    }

    const fontFam = fmt === 'A4' ? "'Segoe UI', Arial, sans-serif" : "'Courier New', monospace";
    executePrintHtml(`
      <style>
        ${pageCss}
        .no-print, button { display: none !important; }
      </style>
      <div style="max-width: ${maxW}; width: 100%; margin: 0 auto; font-family: ${fontFam}; font-size: ${fontSize}; color: #0f172a;">
        ${clone.innerHTML}
      </div>
    `, 'Recibo-Farmacia');
    return;
  }

  const order = sysState.lastCompletedOrder;
  if (order) {
    printInvoiceReceipt(order);
  } else {
    window.print();
  }
}

function printPosTicketBody() {
  const body = document.getElementById('pos-ticket-body');
  if (!body) {
    window.print();
    return;
  }
  executePrintHtml(`
    <div style="max-width: 320px; margin: 0 auto; font-family: 'Courier New', monospace; font-size: 11px;">
      ${body.innerHTML}
    </div>
  `, 'Ticket-POS-FarmaSys');
}

function printInvoiceReceipt(order) {
  const f = sysState.authenticatedPharmacy || {
    nombre: 'Farmacia Davalsi - Principal',
    eslogan: 'FarmaSys - Sistema POS',
    rnc: '1-31-99887-2',
    telefono: '(809) 555-0199',
    direccion: 'Av. Abraham Lincoln #402, Piantini',
    mensaje_factura: '¡Gracias por su compra en FarmaSys!'
  };

  const itemsHtml = (order.items || []).map((i) => `
    <tr>
      <td style="padding: 3px 0; border: none;">${i.cantidad_presentacion}x ${i.presentacion} ${i.nombre_comercial}</td>
      <td style="padding: 3px 0; border: none; text-align: right; font-weight: bold;">${formatRD(i.subtotal)}</td>
    </tr>
  `).join('');

  const cashChangeHtml = order.monto_entregado_rd ? `
    <div style="display: flex; justify-content: space-between; margin-top: 4px;">
      <span>Efectivo Entregado:</span>
      <span style="font-weight: bold;">${formatRD(order.monto_entregado_rd)}</span>
    </div>
    <div style="display: flex; justify-content: space-between; font-weight: bold; color: #047857;">
      <span>Cambio / Vuelto:</span>
      <span>${formatRD(order.cambio_vuelto_rd || 0)}</span>
    </div>
  ` : '';

  const html = `
    <div style="max-width: 300px; margin: 0 auto; font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.3;">
      <div style="text-align: center; border-bottom: 1px dashed #000; padding-bottom: 8px; margin-bottom: 8px;">
        <div style="margin-bottom: 6px;"><img src="/icon-192.png" style="width: 44px; height: 44px; object-contain: contain; margin: 0 auto; display: block;" /></div>
        <h2 style="margin: 0; font-size: 16px; font-weight: 900; letter-spacing: 0.5px;">FARMACIA DAVALSI</h2>
        <p style="margin: 2px 0; font-size: 10px; font-weight: 600;">${f.eslogan || 'Salud al Instante • Servicio Profesional'}</p>
        <p style="margin: 3px 0; font-size: 10px;">RNC: <strong>${f.rnc || '1-31-99887-2'}</strong> | Tel: <strong>${f.telefono || f.telefono_whatsapp || '(809) 555-0199'}</strong></p>
        <p style="margin: 2px 0; font-size: 10px; color: #333;">${f.direccion || 'Av. Abraham Lincoln #402, Piantini, Santo Domingo'}</p>
      </div>

      <div style="border-bottom: 1px dashed #000; padding-bottom: 6px; margin-bottom: 6px; font-size: 10px;">
        <div><strong>FACTURA: #${order.codigo_orden}</strong></div>
        <div>Fecha: ${order.fecha_hora}</div>
        <div>Cliente: ${order.cliente_nombre}</div>
        <div>Método: ${order.metodo_pago} ${order.referencia_pago ? `(Ref: ${order.referencia_pago})` : ''}</div>
        <div>Cajero: ${order.atendido_por || 'Cajero de Turno'}</div>
      </div>

      <table style="width: 100%; border: none; margin: 6px 0; font-size: 10px;">
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>

      <div style="border-top: 1px dashed #000; padding-top: 6px; margin-top: 6px;">
        <div style="display: flex; justify-content: space-between; font-size: 13px; font-weight: bold;">
          <span>TOTAL FACTURADO:</span>
          <span>${formatRD(order.total)}</span>
        </div>
        ${cashChangeHtml}
      </div>

      <div style="text-align: center; border-top: 1px dashed #000; padding-top: 8px; margin-top: 8px; font-size: 10px;">
        <p style="margin: 2px 0; font-style: italic;">${f.mensaje_factura || '¡Gracias por su compra en FarmaSys!'}</p>
        <p style="margin: 4px 0 0 0; font-size: 8px; color: #475569;">FarmaSys POS - Sistema Farmacéutico Certificado</p>
      </div>
    </div>
  `;

  executePrintHtml(html, `Ticket-FarmaSys-${order.codigo_orden}`);
}

function buildInventoryReportHtml(prods, reportTitle = 'REPORTE GENERAL DE TODO EL INVENTARIO Y VALUACIÓN DE STOCK', includeAuditCols = false) {
  const farm = sysState.authenticatedPharmacy || {
    nombre: 'Farmacia Davalsi - Principal',
    rnc: '1-31-99887-2',
    telefono: '(809) 555-0199',
    direccion: 'Santo Domingo, República Dominicana'
  };

  let totalUnits = 0;
  let totalValuation = 0;
  let countMerch = 0;
  let countMed = 0;

  const rows = prods
    .map((p, idx) => {
      const units = Number(
        p.inventario ? p.inventario.stock_total_unidades : p.stock_total_unidades || 0
      );
      const price = Number(p.precio_base || 0);
      const subVal = units * price;
      totalUnits += units;
      totalValuation += subVal;

      const isMerch = isProductMerchandise(p);
      if (isMerch) countMerch++;
      else countMed++;

      const uBlister = Math.max(1, p.unidades_por_blister || 1);
      const uCaja = p.inventario
        ? p.inventario.unidades_por_caja
        : uBlister * Math.max(1, p.blisters_por_caja || 1);
      const cajas = uCaja > 1 ? Math.floor(units / uCaja) : 0;
      const blist = !isMerch && uBlister > 1 ? Math.floor((units % uCaja) / uBlister) : 0;
      const sueltas = !isMerch && uBlister > 1 ? units % uBlister : (uCaja > 1 ? units % uCaja : units);

      const desgloseStr = isMerch
        ? `${units} unid.${cajas > 0 ? ` (${cajas} cj)` : ''}`
        : `${cajas}c / ${blist}b / ${sueltas}u`;

      const vState = p.vencimiento ? p.vencimiento.estado_vencimiento : 'VIGENTE';
      let vColor = '#047857';
      if (vState === 'VENCIDO') vColor = '#b91c1c';
      else if (vState === 'CRITICO_30D') vColor = '#c2410c';
      else if (vState === 'PREVENTIVO_90D') vColor = '#b45309';

      return `
        <tr>
          <td class="text-center" style="border: 1px solid #94a3b8; padding: 5px;">${idx + 1}</td>
          <td class="font-mono text-center" style="border: 1px solid #94a3b8; padding: 5px;">${p.codigo_barras || 'S/C'}</td>
          <td style="border: 1px solid #94a3b8; padding: 5px;">
            <strong>${p.nombre_comercial}</strong>
            <span style="display: block; font-size: 9px; color: #475569;">${p.principio_activo || ''} ${p.concentracion || ''}</span>
          </td>
          <td class="text-center" style="border: 1px solid #94a3b8; padding: 5px; font-size: 9px; font-weight: bold; color: ${isMerch ? '#0f766e' : '#0369a1'};">
            ${isMerch ? 'MERCANCÍA' : 'MEDICAMENTO'}
          </td>
          <td style="border: 1px solid #94a3b8; padding: 5px;">${p.categoria || 'General'}</td>
          <td class="text-center font-bold font-mono" style="border: 1px solid #94a3b8; padding: 5px;">${p.ubicacion_anaquel || 'A-01'}</td>
          <td class="font-mono text-center" style="border: 1px solid #94a3b8; padding: 5px;">${p.lote || 'S/L'}</td>
          <td class="text-center" style="border: 1px solid #94a3b8; padding: 5px; color: ${vColor}; font-weight: bold;">${p.fecha_vencimiento || 'N/A'}</td>
          <td class="text-center font-mono" style="border: 1px solid #94a3b8; padding: 5px;">${desgloseStr}</td>
          <td class="text-right font-bold font-mono" style="border: 1px solid #94a3b8; padding: 5px; background: #f0fdfa;">${units}</td>
          ${
            includeAuditCols
              ? `
            <td style="border: 1px solid #94a3b8; padding: 5px; width: 85px;"></td>
            <td style="border: 1px solid #94a3b8; padding: 5px; width: 70px;"></td>
            <td style="border: 1px solid #94a3b8; padding: 5px; width: 110px;"></td>
          `
              : `
            <td class="text-right font-mono" style="border: 1px solid #94a3b8; padding: 5px;">${formatRD(price)}</td>
            <td class="text-right font-bold font-mono" style="border: 1px solid #94a3b8; padding: 5px; background: #ecfdf5;">${formatRD(subVal)}</td>
          `
          }
        </tr>
      `;
    })
    .join('');

  return `
    <div style="font-family: Arial, Helvetica, sans-serif; color: #0f172a; font-size: 11px;">
      <div class="header-box" style="border-bottom: 2px solid #0f172a; padding-bottom: 10px; margin-bottom: 12px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <h1 style="margin: 0; font-size: 18px; font-weight: 900; letter-spacing: -0.3px;">${farm.nombre.toUpperCase()}</h1>
            <p style="margin: 2px 0; font-size: 11px; color: #475569;">RNC: ${farm.rnc || '1-31-99887-2'} • Tel: ${farm.telefono || farm.telefono_whatsapp || '(809) 555-0199'} • ${farm.direccion}</p>
            <h2 style="margin: 6px 0 0 0; font-size: 13px; color: #0f766e; text-transform: uppercase; font-weight: 800;">${reportTitle}</h2>
          </div>
          <div style="text-align: right; font-size: 10px; color: #475569;">
            <div>Fecha de Emisión: <strong>${new Date().toLocaleDateString('es-DO')}</strong></div>
            <div>Hora: <strong>${new Date().toLocaleTimeString('es-DO')}</strong></div>
            <div>Total Referencias: <strong>${prods.length} artículos (${countMed} Med. / ${countMerch} Merc.)</strong></div>
          </div>
        </div>
      </div>

      <div style="display: flex; flex-wrap: wrap; gap: 18px; margin-bottom: 14px; background: #f8fafc; padding: 10px 14px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 11px;">
        <div>Total Artículos Listados: <strong>${prods.length} productos</strong></div>
        <div>Existencia Total en Sucursal: <strong style="color: #0f766e;">${totalUnits.toLocaleString('es-DO')} unidades mínimas</strong></div>
        <div>Valuación Monetaria Total: <strong style="color: #047857;">${formatRD(totalValuation)}</strong></div>
      </div>

      <table style="width: 100%; border-collapse: collapse; font-size: 10px;">
        <thead>
          <tr style="background-color: #e2e8f0; text-transform: uppercase; font-size: 9px;">
            <th class="text-center" style="border: 1px solid #94a3b8; padding: 6px;">#</th>
            <th class="text-center" style="border: 1px solid #94a3b8; padding: 6px;">CÓDIGO</th>
            <th style="border: 1px solid #94a3b8; padding: 6px;">ARTÍCULO (MEDICAMENTO / MERCANCÍA)</th>
            <th class="text-center" style="border: 1px solid #94a3b8; padding: 6px;">TIPO</th>
            <th style="border: 1px solid #94a3b8; padding: 6px;">CATEGORÍA</th>
            <th class="text-center" style="border: 1px solid #94a3b8; padding: 6px;">ANAQUEL</th>
            <th class="text-center" style="border: 1px solid #94a3b8; padding: 6px;">LOTE</th>
            <th class="text-center" style="border: 1px solid #94a3b8; padding: 6px;">VENCE</th>
            <th class="text-center" style="border: 1px solid #94a3b8; padding: 6px;">EMPAQUE / DESGLOSE</th>
            <th class="text-right" style="border: 1px solid #94a3b8; padding: 6px;">STOCK UNID.</th>
            ${
              includeAuditCols
                ? `
              <th class="text-center" style="border: 1px solid #94a3b8; padding: 6px;">CONTEO FÍSICO</th>
              <th class="text-center" style="border: 1px solid #94a3b8; padding: 6px;">DIFERENCIA</th>
              <th class="text-center" style="border: 1px solid #94a3b8; padding: 6px;">OBSERVACIONES</th>
            `
                : `
              <th class="text-right" style="border: 1px solid #94a3b8; padding: 6px;">PRECIO UNIT.</th>
              <th class="text-right" style="border: 1px solid #94a3b8; padding: 6px;">VALOR TOTAL</th>
            `
            }
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
        <tfoot>
          <tr style="background-color: #f1f5f9; font-weight: bold; font-size: 10px;">
            <td colspan="9" class="text-right" style="border: 1px solid #94a3b8; padding: 6px;">TOTALES GENERALES DEL INVENTARIO:</td>
            <td class="text-right font-mono" style="border: 1px solid #94a3b8; padding: 6px; color: #0f766e;">${totalUnits.toLocaleString('es-DO')} u</td>
            ${
              includeAuditCols
                ? `<td colspan="3" style="border: 1px solid #94a3b8; padding: 6px;"></td>`
                : `
              <td style="border: 1px solid #94a3b8; padding: 6px;"></td>
              <td class="text-right font-mono" style="border: 1px solid #94a3b8; padding: 6px; color: #047857;">${formatRD(totalValuation)}</td>
            `
            }
          </tr>
        </tfoot>
      </table>

      <div class="footer-signatures" style="margin-top: 38px; display: flex; justify-content: space-between; page-break-inside: avoid;">
        <div class="sig-line" style="width: 30%; border-top: 1px solid #64748b; text-align: center; padding-top: 5px; font-size: 10px; color: #475569;">Elaborado por (Cajero / Auxiliar)</div>
        <div class="sig-line" style="width: 30%; border-top: 1px solid #64748b; text-align: center; padding-top: 5px; font-size: 10px; color: #475569;">Supervisado por (Encargado Almacén)</div>
        <div class="sig-line" style="width: 30%; border-top: 1px solid #64748b; text-align: center; padding-top: 5px; font-size: 10px; color: #475569;">Lic. Farmacéutico Regente</div>
      </div>
    </div>
  `;
}

function renderPrintableInventorySheetPreview() {
  const container = document.getElementById('inv-printable-sheet-preview');
  if (!container) return;

  const scope = document.getElementById('inv-sheet-scope-select')?.value || 'TODOS';
  const includeAudit = !!document.getElementById('inv-sheet-audit-cols')?.checked;

  let items = [...(sysState.products || [])];
  let title = 'REPORTE GENERAL DE TODO EL INVENTARIO Y VALUACIÓN DE STOCK';

  if (scope === 'MERCANCIA') {
    items = items.filter((p) => isProductMerchandise(p));
    title = 'REPORTE DE INVENTARIO — MERCANCÍAS';
  } else if (scope === 'MEDICAMENTOS') {
    items = items.filter((p) => !isProductMerchandise(p));
    title = 'REPORTE DE INVENTARIO — MEDICAMENTOS FARMACÉUTICOS';
  } else if (scope === 'STOCK_BAJO') {
    items = items.filter((p) => p.inventario && p.inventario.alerta_stock_bajo);
    title = 'REPORTE DE INVENTARIO — ARTÍCULOS EN ALERTA DE STOCK BAJO';
  } else if (scope === 'POR_VENCER') {
    items = items.filter(
      (p) =>
        p.vencimiento &&
        ['CRITICO_30D', 'PREVENTIVO_90D', 'ALERTA_7_MESES'].includes(
          p.vencimiento.estado_vencimiento
        )
    );
    title = 'REPORTE DE INVENTARIO — LOTES PRÓXIMOS A VENCER';
  }

  if (includeAudit) {
    title += ' (HOJA DE CONTEO FÍSICO Y AUDITORÍA DE ANAQUEL)';
  }

  container.innerHTML = buildInventoryReportHtml(items, title, includeAudit);
}

function printCurrentSheetPreview() {
  const container = document.getElementById('inv-printable-sheet-preview');
  if (!container || !container.innerHTML.trim()) {
    renderPrintableInventorySheetPreview();
  }
  const html = container ? container.innerHTML : buildInventoryReportHtml(sysState.products || []);
  executePrintHtml(html, 'Inventario-Completo-FarmaSys');
}

function printInventoryList(mode = 'TODOS') {
  if (mode === 'FILTRADO') {
    const filtered = getFilteredInventoryProducts();
    const sel = document.getElementById('inv-category-filter');
    const selText = (sel && sel.options && sel.selectedIndex >= 0)
      ? sel.options[sel.selectedIndex].text.replace(/^[^\wÁÉÍÓÚáéíóúÑñ]+/, '').trim()
      : 'Todos';
    const html = buildInventoryReportHtml(
      filtered,
      `REPORTE DE INVENTARIO — ${selText.toUpperCase()} (${filtered.length} ARTÍCULOS)`,
      false
    );
    executePrintHtml(html, 'Inventario-FarmaSys');
    return;
  }

  const allProds = sysState.products || [];
  const html = buildInventoryReportHtml(
    allProds,
    'REPORTE GENERAL DE TODO EL INVENTARIO Y VALUACIÓN DE STOCK',
    false
  );
  executePrintHtml(html, 'Inventario-General-Completo-FarmaSys');
}

function printPhysicalCountSheet() {
  const allProds = sysState.products || [];
  const html = buildInventoryReportHtml(
    allProds,
    'HOJA OFICIAL DE CONTEO FÍSICO Y AUDITORÍA DE ANAQUELES',
    true
  );
  executePrintHtml(html, 'Hoja-Conteo-Fisico-Inventario-FarmaSys');
}

function printLowStockReport() {
  const farm = sysState.authenticatedPharmacy || {
    nombre: 'Farmacia Davalsi - Principal',
    rnc: '1-31-99887-2',
    direccion: 'Santo Domingo, República Dominicana'
  };

  const prods = (sysState.products || []).filter((p) => p.inventario && p.inventario.alerta_stock_bajo);

  const rows = prods.map((p, idx) => {
    const stockActual = p.inventario.stock_total_unidades;
    const stockMin = p.inventario.stock_minimo_alerta || 20;
    const deficit = Math.max(0, stockMin - stockActual);

    return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono text-center">${p.codigo_barras || 'S/C'}</td>
        <td>
          <strong>${p.nombre_comercial}</strong>
          <span style="display: block; font-size: 9px; color: #475569;">${p.principio_activo || ''}</span>
        </td>
        <td>${p.laboratorio || 'N/A'}</td>
        <td class="text-center font-mono font-bold">${p.ubicacion_anaquel || 'A-01'}</td>
        <td class="text-right font-black font-mono" style="color: #b91c1c;">${stockActual} u</td>
        <td class="text-right font-mono font-bold">${stockMin} u</td>
        <td class="text-right font-black font-mono" style="color: #c2410c;">+${deficit} u</td>
        <td class="text-center"><span style="color: #b91c1c; font-weight: bold;">PEDIDO URGENTE</span></td>
      </tr>
    `;
  }).join('');

  const html = `
    <div>
      <div class="header-box">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <h1 style="margin: 0; font-size: 18px; font-weight: bold;">${farm.nombre.toUpperCase()}</h1>
            <p style="margin: 2px 0; font-size: 11px; color: #475569;">RNC: ${farm.rnc || '1-31-99887-2'} • ${farm.direccion}</p>
            <h2 style="margin: 6px 0 0 0; font-size: 14px; color: #b91c1c; text-transform: uppercase;">REPORTE DE MEDICAMENTOS CON STOCK CRÍTICO (BAJO STOCK MÍNIMO)</h2>
          </div>
          <div style="text-align: right; font-size: 10px; color: #475569;">
            <div>Fecha: <strong>${new Date().toLocaleDateString('es-DO')}</strong></div>
            <div>Total en Alerta: <strong style="color: #b91c1c;">${prods.length} medicamento(s)</strong></div>
          </div>
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th class="text-center">#</th>
            <th class="text-center">CÓDIGO</th>
            <th>MEDICAMENTO</th>
            <th>LABORATORIO</th>
            <th class="text-center">ANAQUEL</th>
            <th class="text-right">STOCK ACTUAL</th>
            <th class="text-right">STOCK MÍNIMO</th>
            <th class="text-right">DÉFICIT A COMPRAR</th>
            <th class="text-center">PRIORIDAD</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="9" class="text-center">No hay productos con stock crítico en este momento.</td></tr>'}
        </tbody>
      </table>

      <div class="footer-signatures">
        <div class="sig-line">Encargado de Compras</div>
        <div class="sig-line">Administrador de Farmacia</div>
      </div>
    </div>
  `;

  executePrintHtml(html, 'Stock-Critico-FarmaSys');
}

function printExpirationsReport() {
  const farm = sysState.authenticatedPharmacy || {
    nombre: 'Farmacia Davalsi - Principal',
    rnc: '1-31-99887-2',
    direccion: 'Santo Domingo, República Dominicana'
  };

  const prods = (sysState.products || []).filter((p) => p.vencimiento && (p.vencimiento.es_menor_7_meses || p.vencimiento.dias_para_vencer <= 214));

  let totalRiesgoRD = 0;
  let totalUnidadesAfectadas = 0;

  const rows = prods.map((p, idx) => {
    const v = p.vencimiento;
    const u = Number(p.inventario ? p.inventario.stock_total_unidades : p.stock_total_unidades || 0);
    const subRiesgo = u * Number(p.precio_base || 0);
    totalUnidadesAfectadas += u;
    totalRiesgoRD += subRiesgo;

    let estadoSanitario = 'ALERTA ≤ 7 MESES';
    let stColor = '#b45309';
    if (v.vencido) {
      estadoSanitario = 'VENCIDO - BLOQUEADO';
      stColor = '#b91c1c';
    } else if (v.dias_para_vencer <= 30) {
      estadoSanitario = 'CRÍTICO ≤ 30 DÍAS';
      stColor = '#c2410c';
    } else if (v.dias_para_vencer <= 90) {
      estadoSanitario = 'PREVENTIVO ≤ 90 DÍAS';
      stColor = '#d97706';
    }

    return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td>
          <strong>${p.nombre_comercial}</strong>
          <span style="display: block; font-size: 9px; color: #475569;">${p.principio_activo || ''}</span>
        </td>
        <td class="font-mono text-center">${p.lote || 'S/L'}</td>
        <td class="text-center font-bold" style="color: ${stColor};">${p.fecha_vencimiento}</td>
        <td class="text-center font-bold font-mono">${v.dias_para_vencer} días</td>
        <td class="text-center font-extrabold" style="color: ${stColor}; font-size: 9px;">${estadoSanitario}</td>
        <td class="text-right font-bold font-mono">${u} unid.</td>
        <td class="text-right font-bold font-mono">${formatRD(subRiesgo)}</td>
      </tr>
    `;
  }).join('');

  const html = `
    <div>
      <div class="header-box">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <h1 style="margin: 0; font-size: 18px; font-weight: bold;">${farm.nombre.toUpperCase()}</h1>
            <p style="margin: 2px 0; font-size: 11px; color: #475569;">RNC: ${farm.rnc || '1-31-99887-2'} • ${farm.direccion}</p>
            <h2 style="margin: 6px 0 0 0; font-size: 14px; color: #b91c1c; text-transform: uppercase;">REPORTE SANITARIO DE MEDICAMENTOS PRÓXIMOS A VENCER (≤ 7 MESES / CONTROL FEFO)</h2>
          </div>
          <div style="text-align: right; font-size: 10px; color: #475569;">
            <div>Corte Sanitario: <strong>${new Date().toLocaleDateString('es-DO')}</strong></div>
            <div>Lotes en Alerta: <strong style="color: #b91c1c;">${prods.length}</strong></div>
          </div>
        </div>
      </div>

      <div style="display: flex; gap: 15px; margin-bottom: 12px; background: #fff1f2; padding: 8px 12px; border: 1px solid #fecdd3; border-radius: 6px;">
        <div>Total Unidades Afectadas: <strong style="color: #9f1239;">${totalUnidadesAfectadas.toLocaleString('es-DO')} unidades</strong></div>
        <div>Capital en Riesgo: <strong style="color: #b91c1c;">${formatRD(totalRiesgoRD)}</strong></div>
      </div>

      <table>
        <thead>
          <tr>
            <th class="text-center">#</th>
            <th>MEDICAMENTO</th>
            <th class="text-center">LOTE</th>
            <th class="text-center">FECHA VENCE</th>
            <th class="text-center">DÍAS RESTANTES</th>
            <th class="text-center">ESTADO SANITARIO</th>
            <th class="text-right">STOCK AFECTADO</th>
            <th class="text-right">VALOR EN RIESGO</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="8" class="text-center">No hay medicamentos próximos a vencer en los próximos 7 meses.</td></tr>'}
        </tbody>
      </table>

      <div class="footer-signatures">
        <div class="sig-line">Farmacéutico de Turno</div>
        <div class="sig-line">Director Técnico Farmacéutico</div>
      </div>
    </div>
  `;

  executePrintHtml(html, 'Vencimientos-7Meses-FarmaSys');
}

function printActiveSalesReport() {
  if (sysReportState.activeSubTab === 'mensual') {
    printMonthlySalesReport();
  } else if (sysReportState.activeSubTab === 'graficos' || sysReportState.activeSubTab === 'comparativa') {
    printComparativeSalesReport();
  } else {
    printDailySalesReport();
  }
}

function printDailySalesReport() {
  const farm = sysState.authenticatedPharmacy || {
    nombre: 'Farmacia Davalsi - Principal',
    rnc: '1-31-99887-2',
    direccion: 'Santo Domingo, República Dominicana'
  };

  const txs = (sysReportState.dailyTransactions || []).filter((t) => t.estado_pedido !== 'RECHAZADO_RECETA');
  const fechaRep = sysReportState.dailyDate || new Date().toISOString().slice(0, 10);

  let sumTotal = 0;
  let sumCash = 0;
  let sumCard = 0;
  let sumTransfer = 0;
  let sumCredit = 0;

  txs.forEach((tx) => {
    const tot = Number(tx.total || 0);
    sumTotal += tot;
    if (tx.metodo_pago === 'EFECTIVO') sumCash += tot;
    else if (tx.metodo_pago === 'TARJETA') sumCard += tot;
    else if (tx.metodo_pago === 'CREDITO_FIADO') sumCredit += tot;
    else sumTransfer += tot;
  });

  const rows = txs.map((tx, idx) => {
    const itemsList = (tx.items || []).map((i) => `${i.cantidad_presentacion}x ${i.nombre_comercial}`).join('; ');
    return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td class="font-mono font-bold text-center">#${tx.codigo_orden}</td>
        <td class="text-center font-mono">${(tx.fecha_hora ? tx.fecha_hora.slice(11, 19) : '')}</td>
        <td>${tx.cliente_nombre || 'Cliente Mostrador'}</td>
        <td class="text-center font-bold">${tx.canal === 'POS_MOSTRADOR' ? 'POS Mostrador' : 'App Paciente'}</td>
        <td class="text-center font-bold">${tx.metodo_pago}</td>
        <td style="font-size: 9px;">${itemsList || 'Medicamentos en mostrador'}</td>
        <td class="text-right font-bold font-mono">${formatRD(tx.total)}</td>
      </tr>
    `;
  }).join('');

  const html = `
    <div>
      <div class="header-box">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <h1 style="margin: 0; font-size: 18px; font-weight: bold;">${farm.nombre.toUpperCase()}</h1>
            <p style="margin: 2px 0; font-size: 11px; color: #475569;">RNC: ${farm.rnc || '1-31-99887-2'} • ${farm.direccion}</p>
            <h2 style="margin: 6px 0 0 0; font-size: 14px; color: #0f766e; text-transform: uppercase;">REPORTE OFICIAL DE VENTAS DIARIAS — FECHA: ${fechaRep}</h2>
          </div>
          <div style="text-align: right; font-size: 10px; color: #475569;">
            <div>Transacciones: <strong>${txs.length}</strong></div>
            <div>Impreso: <strong>${new Date().toLocaleTimeString('es-DO')}</strong></div>
          </div>
        </div>
      </div>

      <div style="display: flex; gap: 15px; margin-bottom: 12px; background: #f0fdf4; padding: 8px 12px; border: 1px solid #bbf7d0; border-radius: 6px; font-size: 10px;">
        <div>TOTAL FACTURADO: <strong style="font-size: 12px; color: #15803d;">${formatRD(sumTotal)}</strong></div>
        <div>Efectivo: <strong>${formatRD(sumCash)}</strong></div>
        <div>Tarjetas: <strong>${formatRD(sumCard)}</strong></div>
        <div>Transferencias: <strong>${formatRD(sumTransfer)}</strong></div>
        <div>Crédito/Fiado: <strong>${formatRD(sumCredit)}</strong></div>
      </div>

      <table>
        <thead>
          <tr>
            <th class="text-center">#</th>
            <th class="text-center">FACTURA</th>
            <th class="text-center">HORA</th>
            <th>CLIENTE</th>
            <th class="text-center">CANAL</th>
            <th class="text-center">PAGO</th>
            <th>MEDICAMENTOS</th>
            <th class="text-right">TOTAL RD$</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="8" class="text-center">No se registraron ventas en esta fecha.</td></tr>'}
        </tbody>
      </table>

      <div class="footer-signatures">
        <div class="sig-line">Cajero Responsable</div>
        <div class="sig-line">Supervisor de Sucursal</div>
        <div class="sig-line">Contabilidad / Finanzas</div>
      </div>
    </div>
  `;

  executePrintHtml(html, `Ventas-Diarias-${fechaRep}`);
}

function printMonthlySalesReport() {
  const farm = sysState.authenticatedPharmacy || {
    nombre: 'Farmacia Davalsi - Principal',
    rnc: '1-31-99887-2',
    direccion: 'Santo Domingo, República Dominicana'
  };

  const txs = (sysReportState.monthlyTransactions || []).filter((t) => t.estado_pedido !== 'RECHAZADO_RECETA');
  const mesRep = sysReportState.monthlyMonth || new Date().toISOString().slice(0, 7);

  let sumTotal = 0;
  let sumCash = 0;
  let sumCard = 0;
  let sumTransfer = 0;

  txs.forEach((tx) => {
    const tot = Number(tx.total || 0);
    sumTotal += tot;
    if (tx.metodo_pago === 'EFECTIVO') sumCash += tot;
    else if (tx.metodo_pago === 'TARJETA') sumCard += tot;
    else sumTransfer += tot;
  });

  const rows = txs.map((tx, idx) => `
    <tr>
      <td class="text-center">${idx + 1}</td>
      <td class="font-mono font-bold text-center">#${tx.codigo_orden}</td>
      <td class="text-center font-mono">${(tx.fecha_hora ? tx.fecha_hora.slice(0, 10) : '')}</td>
      <td>${tx.cliente_nombre || 'Cliente Mostrador'}</td>
      <td class="text-center">${tx.canal === 'POS_MOSTRADOR' ? 'POS Mostrador' : 'App Paciente'}</td>
      <td class="text-center font-bold">${tx.metodo_pago}</td>
      <td class="text-right font-bold font-mono">${formatRD(tx.total)}</td>
    </tr>
  `).join('');

  const html = `
    <div>
      <div class="header-box">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <h1 style="margin: 0; font-size: 18px; font-weight: bold;">${farm.nombre.toUpperCase()}</h1>
            <p style="margin: 2px 0; font-size: 11px; color: #475569;">RNC: ${farm.rnc || '1-31-99887-2'} • ${farm.direccion}</p>
            <h2 style="margin: 6px 0 0 0; font-size: 14px; color: #1e3a8a; text-transform: uppercase;">REPORTE OFICIAL DE VENTAS MENSUALES — PERÍODO: ${mesRep}</h2>
          </div>
          <div style="text-align: right; font-size: 10px; color: #475569;">
            <div>Total Facturas: <strong>${txs.length}</strong></div>
            <div>Fecha: <strong>${new Date().toLocaleDateString('es-DO')}</strong></div>
          </div>
        </div>
      </div>

      <div style="display: flex; gap: 15px; margin-bottom: 12px; background: #eff6ff; padding: 8px 12px; border: 1px solid #bfdbfe; border-radius: 6px; font-size: 10px;">
        <div>TOTAL MES: <strong style="font-size: 12px; color: #1d4ed8;">${formatRD(sumTotal)}</strong></div>
        <div>Efectivo: <strong>${formatRD(sumCash)}</strong></div>
        <div>Tarjetas: <strong>${formatRD(sumCard)}</strong></div>
        <div>Transferencias: <strong>${formatRD(sumTransfer)}</strong></div>
      </div>

      <table>
        <thead>
          <tr>
            <th class="text-center">#</th>
            <th class="text-center">FACTURA</th>
            <th class="text-center">FECHA</th>
            <th>CLIENTE</th>
            <th class="text-center">CANAL</th>
            <th class="text-center">MÉTODO PAGO</th>
            <th class="text-right">TOTAL RD$</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="7" class="text-center">No se registraron ventas en este mes.</td></tr>'}
        </tbody>
      </table>

      <div class="footer-signatures">
        <div class="sig-line">Auditor Financiero</div>
        <div class="sig-line">Gerencia General</div>
      </div>
    </div>
  `;

  executePrintHtml(html, `Ventas-Mensuales-${mesRep}`);
}

function printComparativeSalesReport() {
  const farm = sysState.authenticatedPharmacy || {
    nombre: 'Farmacia Davalsi - Principal',
    rnc: '1-31-99887-2',
    direccion: 'Santo Domingo, República Dominicana'
  };

  const comp = sysReportState.comparativeStats;
  if (!comp || !comp.diaria) {
    showToast('Datos comparativos no cargados aún.', 'error');
    return;
  }

  const d = comp.diaria;
  const s = comp.semanal;
  const m = comp.mensual;

  const weeklyRows = (s.desglose_dias || []).map((day) => `
    <tr>
      <td class="font-bold">${day.dia}</td>
      <td class="text-center font-mono">${day.fecha_actual}</td>
      <td class="text-right font-mono font-bold">${formatRD(day.actual_rd)}</td>
      <td class="text-center font-mono">${day.fecha_anterior}</td>
      <td class="text-right font-mono font-bold">${formatRD(day.anterior_rd)}</td>
      <td class="text-right font-mono font-bold" style="color: ${day.diferencia_rd >= 0 ? '#15803d' : '#b91c1c'};">
        ${day.diferencia_rd >= 0 ? '+' : ''}${formatRD(day.diferencia_rd)}
      </td>
    </tr>
  `).join('');

  const html = `
    <div>
      <div class="header-box">
        <h1 style="margin: 0; font-size: 18px; font-weight: bold;">${farm.nombre.toUpperCase()}</h1>
        <p style="margin: 2px 0; font-size: 11px; color: #475569;">RNC: ${farm.rnc || '1-31-99887-2'} • ${farm.direccion}</p>
        <h2 style="margin: 6px 0 0 0; font-size: 14px; color: #0f766e; text-transform: uppercase;">REPORTE DE COMPARATIVA DE RENDIMIENTO DE VENTAS</h2>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-bottom: 15px;">
        <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc;">
          <strong style="text-transform: uppercase; font-size: 10px; color: #475569;">1. DIARIA (Hoy vs Ayer)</strong>
          <div style="margin-top: 4px; font-size: 11px;">Hoy (${d.hoy.fecha}): <strong>${formatRD(d.hoy.total_rd)}</strong> (${d.hoy.ventas_count} ventas)</div>
          <div style="font-size: 11px;">Ayer (${d.ayer.fecha}): <strong>${formatRD(d.ayer.total_rd)}</strong> (${d.ayer.ventas_count} ventas)</div>
          <div style="margin-top: 4px; font-weight: bold; color: ${d.diferencia_rd >= 0 ? '#15803d' : '#b91c1c'};">
            Diferencia: ${d.diferencia_rd >= 0 ? '+' : ''}${formatRD(d.diferencia_rd)} (${d.variacion_pct}%)
          </div>
        </div>

        <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc;">
          <strong style="text-transform: uppercase; font-size: 10px; color: #475569;">2. SEMANAL (Esta vs Anterior)</strong>
          <div style="margin-top: 4px; font-size: 11px;">Esta semana: <strong>${formatRD(s.semana_actual.total_rd)}</strong> (${s.semana_actual.ventas_count} ventas)</div>
          <div style="font-size: 11px;">Semana anterior: <strong>${formatRD(s.semana_anterior.total_rd)}</strong> (${s.semana_anterior.ventas_count} ventas)</div>
          <div style="margin-top: 4px; font-weight: bold; color: ${s.diferencia_rd >= 0 ? '#15803d' : '#b91c1c'};">
            Diferencia: ${s.diferencia_rd >= 0 ? '+' : ''}${formatRD(s.diferencia_rd)} (${s.variacion_pct}%)
          </div>
        </div>

        <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 8px; background: #f8fafc;">
          <strong style="text-transform: uppercase; font-size: 10px; color: #475569;">3. MENSUAL (Este vs Anterior)</strong>
          <div style="margin-top: 4px; font-size: 11px;">Este mes (${m.mes_actual.mes}): <strong>${formatRD(m.mes_actual.total_rd)}</strong></div>
          <div style="font-size: 11px;">Mes anterior (${m.mes_anterior.mes}): <strong>${formatRD(m.mes_anterior.total_rd)}</strong></div>
          <div style="margin-top: 4px; font-weight: bold; color: ${m.diferencia_rd >= 0 ? '#15803d' : '#b91c1c'};">
            Diferencia: ${m.diferencia_rd >= 0 ? '+' : ''}${formatRD(m.diferencia_rd)} (${m.variacion_pct}%)
          </div>
        </div>
      </div>

      <h3 style="font-size: 12px; margin: 10px 0 4px 0; text-transform: uppercase;">Desglose Comparativo Día por Día (Lunes a Domingo)</h3>
      <table>
        <thead>
          <tr>
            <th>DÍA</th>
            <th class="text-center">FECHA ACTUAL</th>
            <th class="text-right">VENTA ACTUAL</th>
            <th class="text-center">FECHA ANTERIOR</th>
            <th class="text-right">VENTA ANTERIOR</th>
            <th class="text-right">VARIACIÓN NETA</th>
          </tr>
        </thead>
        <tbody>
          ${weeklyRows}
        </tbody>
      </table>

      <div class="footer-signatures">
        <div class="sig-line">Director de Operaciones</div>
        <div class="sig-line">Gerencia Financiera</div>
      </div>
    </div>
  `;

  executePrintHtml(html, 'Comparativa-Ventas-FarmaSys');
}

function printDebtorsReport() {
  const farm = sysState.authenticatedPharmacy || {
    nombre: 'Farmacia Davalsi - Principal',
    rnc: '1-31-99887-2',
    direccion: 'Santo Domingo, República Dominicana'
  };

  const debtors = sysState.debtors || [];
  let totalDeuda = 0;
  let totalAbonado = 0;
  let totalPendiente = 0;

  const rows = debtors.map((d, idx) => {
    const deuda = Number(d.monto_deuda_rd || 0);
    const abonado = Number(d.monto_abonado_rd || 0);
    const saldo = Number(d.saldo_pendiente_rd || 0);
    totalDeuda += deuda;
    totalAbonado += abonado;
    totalPendiente += saldo;

    return `
      <tr>
        <td class="text-center">${idx + 1}</td>
        <td><strong>${d.cliente_nombre}</strong></td>
        <td class="font-mono text-center">${d.cliente_telefono || 'S/N'}</td>
        <td class="font-mono text-center">${d.cedula || 'S/C'}</td>
        <td style="font-size: 9px;">${d.concepto || 'Crédito medicamentos'}</td>
        <td class="text-right font-mono">${formatRD(deuda)}</td>
        <td class="text-right font-mono" style="color: #047857;">${formatRD(abonado)}</td>
        <td class="text-right font-mono font-bold" style="color: #b91c1c;">${formatRD(saldo)}</td>
        <td class="text-center font-bold" style="font-size: 9px;">${d.estado}</td>
      </tr>
    `;
  }).join('');

  const html = `
    <div>
      <div class="header-box">
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <h1 style="margin: 0; font-size: 18px; font-weight: bold;">${farm.nombre.toUpperCase()}</h1>
            <p style="margin: 2px 0; font-size: 11px; color: #475569;">RNC: ${farm.rnc || '1-31-99887-2'} • ${farm.direccion}</p>
            <h2 style="margin: 6px 0 0 0; font-size: 14px; color: #b45309; text-transform: uppercase;">REPORTE DE CUENTAS POR COBRAR Y CARTERA DE DEUDORES</h2>
          </div>
          <div style="text-align: right; font-size: 10px; color: #475569;">
            <div>Fecha: <strong>${new Date().toLocaleDateString('es-DO')}</strong></div>
            <div>Total Clientes: <strong>${debtors.length}</strong></div>
          </div>
        </div>
      </div>

      <div style="display: flex; gap: 15px; margin-bottom: 12px; background: #fffbeb; padding: 8px 12px; border: 1px solid #fde68a; border-radius: 6px; font-size: 10px;">
        <div>TOTAL CARTERA: <strong>${formatRD(totalDeuda)}</strong></div>
        <div>TOTAL ABONADO: <strong style="color: #047857;">${formatRD(totalAbonado)}</strong></div>
        <div>BALANCE TOTAL PENDIENTE: <strong style="color: #b91c1c; font-size: 12px;">${formatRD(totalPendiente)}</strong></div>
      </div>

      <table>
        <thead>
          <tr>
            <th class="text-center">#</th>
            <th>CLIENTE</th>
            <th class="text-center">TELÉFONO</th>
            <th class="text-center">CÉDULA</th>
            <th>CONCEPTO</th>
            <th class="text-right">MONTO ORIG.</th>
            <th class="text-right">ABONADO</th>
            <th class="text-right">SALDO PENDIENTE</th>
            <th class="text-center">ESTADO</th>
          </tr>
        </thead>
        <tbody>
          ${rows || '<tr><td colspan="9" class="text-center">No hay cuentas por cobrar registradas.</td></tr>'}
        </tbody>
      </table>

      <div class="footer-signatures">
        <div class="sig-line">Gestor de Cobranzas</div>
        <div class="sig-line">Administrador de Sucursal</div>
      </div>
    </div>
  `;

  executePrintHtml(html, 'Cuentas-Por-Cobrar-FarmaSys');
}

function printAuditLogsReport() {
  const farm = sysState.authenticatedPharmacy || {
    nombre: 'Farmacia Davalsi - Principal',
    rnc: '1-31-99887-2',
    direccion: 'Santo Domingo, República Dominicana'
  };

  const tbody = document.getElementById('audit-logs-tbody');
  const rowsHtml = tbody ? tbody.innerHTML : '';

  const html = `
    <div>
      <div class="header-box">
        <h1 style="margin: 0; font-size: 18px; font-weight: bold;">${farm.nombre.toUpperCase()}</h1>
        <p style="margin: 2px 0; font-size: 11px; color: #475569;">RNC: ${farm.rnc || '1-31-99887-2'} • ${farm.direccion}</p>
        <h2 style="margin: 6px 0 0 0; font-size: 14px; color: #0f172a; text-transform: uppercase;">BITÁCORA OFICIAL DE AUDITORÍA — CORRECCIONES DE INVENTARIO</h2>
      </div>

      <table>
        <thead>
          <tr>
            <th class="text-center">FECHA / HORA</th>
            <th>PRODUCTO AFECTADO</th>
            <th class="text-center">LOTE</th>
            <th>CAMPO</th>
            <th class="text-center">VALOR ANTERIOR</th>
            <th class="text-center">VALOR NUEVO</th>
            <th>USUARIO RESPONSABLE</th>
            <th>MOTIVO REGISTRADO</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="8" class="text-center">No hay registros de auditoría.</td></tr>'}
        </tbody>
      </table>

      <div class="footer-signatures">
        <div class="sig-line">Auditor Interno</div>
        <div class="sig-line">Director de Farmacia</div>
      </div>
    </div>
  `;

  executePrintHtml(html, 'Auditoria-Inventario-FarmaSys');
}




/* =========================================================================
   MÓDULO FARMASYS: ESTADÍSTICAS COMPARATIVAS DE VENTA (DIARIA, SEMANAL, MENSUAL)
   ========================================================================= */

function goToComparativeReportsTab() {
  switchSysTab('reportes');
  switchReportSubTab('comparativa');
}

async function loadAndRenderComparativeStats(fid) {
  const farmaciaId = fid || (sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1);
  try {
    const res = await fetch(`/api/sales/comparative-stats?farmacia_id=${farmaciaId}`);
    const data = await res.json();
    if (!data || !data.ok) return;

    sysReportState.comparativeStats = data;
    const diaria = data.diaria;
    const semanal = data.semanal;
    const mensual = data.mensual;

    // -------------------------------------------------------------
    // 1. ACTUALIZAR CINTILLO SUPERIOR EN POS MOSTRADOR
    // -------------------------------------------------------------

    // Diaria (Hoy vs. Ayer)
    
    const bannerSummary = document.getElementById('pos-banner-today-summary');
    if (bannerSummary && diaria && diaria.hoy) {
      bannerSummary.textContent = `Hoy: RD$ ${formatMoneyRD(diaria.hoy.total_rd)} (${diaria.hoy.ventas_count} ventas)`;
    }
    const posDailyToday = document.getElementById('pos-comp-daily-today');
    if (posDailyToday) posDailyToday.textContent = `RD$ ${formatMoneyRD(diaria.hoy.total_rd)}`;
    const posDailyTodayCnt = document.getElementById('pos-comp-daily-today-cnt');
    if (posDailyTodayCnt) posDailyTodayCnt.textContent = `${diaria.hoy.ventas_count} venta(s)`;
    const posDailyYest = document.getElementById('pos-comp-daily-yesterday');
    if (posDailyYest) posDailyYest.textContent = `RD$ ${formatMoneyRD(diaria.ayer.total_rd)}`;
    const posDailyYestCnt = document.getElementById('pos-comp-daily-yesterday-cnt');
    if (posDailyYestCnt) posDailyYestCnt.textContent = `${diaria.ayer.ventas_count} venta(s)`;
    const posDailyDiff = document.getElementById('pos-comp-daily-diff');
    if (posDailyDiff) {
      const sign = diaria.diferencia_rd >= 0 ? '+' : '-';
      posDailyDiff.textContent = `${sign}RD$ ${formatMoneyRD(Math.abs(diaria.diferencia_rd))}`;
      posDailyDiff.className = `font-extrabold ${diaria.diferencia_rd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
    }
    const posDailyBadge = document.getElementById('pos-comp-badge-daily');
    if (posDailyBadge) {
      if (diaria.diferencia_rd > 0) {
        posDailyBadge.textContent = `▲ +${diaria.variacion_pct.toFixed(1)}%`;
        posDailyBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
      } else if (diaria.diferencia_rd < 0) {
        posDailyBadge.textContent = `▼ ${diaria.variacion_pct.toFixed(1)}%`;
        posDailyBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/30';
      } else {
        posDailyBadge.textContent = '▬ 0.0%';
        posDailyBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-500/20 text-slate-300 border border-slate-500/30';
      }
    }

    // Semanal (Esta Semana vs. Semana Anterior)
    const posWkCur = document.getElementById('pos-comp-weekly-current');
    if (posWkCur) posWkCur.textContent = `RD$ ${formatMoneyRD(semanal.semana_actual.total_rd)}`;
    const posWkCurCnt = document.getElementById('pos-comp-weekly-current-cnt');
    if (posWkCurCnt) posWkCurCnt.textContent = `${semanal.semana_actual.ventas_count} venta(s)`;
    const posWkPrev = document.getElementById('pos-comp-weekly-previous');
    if (posWkPrev) posWkPrev.textContent = `RD$ ${formatMoneyRD(semanal.semana_anterior.total_rd)}`;
    const posWkPrevCnt = document.getElementById('pos-comp-weekly-previous-cnt');
    if (posWkPrevCnt) posWkPrevCnt.textContent = `${semanal.semana_anterior.ventas_count} venta(s)`;
    const posWkDiff = document.getElementById('pos-comp-weekly-diff');
    if (posWkDiff) {
      const sign = semanal.diferencia_rd >= 0 ? '+' : '-';
      posWkDiff.textContent = `${sign}RD$ ${formatMoneyRD(Math.abs(semanal.diferencia_rd))}`;
      posWkDiff.className = `font-extrabold ${semanal.diferencia_rd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
    }
    const posWkBadge = document.getElementById('pos-comp-badge-weekly');
    if (posWkBadge) {
      if (semanal.diferencia_rd > 0) {
        posWkBadge.textContent = `▲ +${semanal.variacion_pct.toFixed(1)}%`;
        posWkBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
      } else if (semanal.diferencia_rd < 0) {
        posWkBadge.textContent = `▼ ${semanal.variacion_pct.toFixed(1)}%`;
        posWkBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/30';
      } else {
        posWkBadge.textContent = '▬ 0.0%';
        posWkBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-500/20 text-slate-300 border border-slate-500/30';
      }
    }

    // Mensual (Este Mes vs. Mes Anterior)
    const posMoCur = document.getElementById('pos-comp-monthly-current');
    if (posMoCur) posMoCur.textContent = `RD$ ${formatMoneyRD(mensual.mes_actual.total_rd)}`;
    const posMoCurCnt = document.getElementById('pos-comp-monthly-current-cnt');
    if (posMoCurCnt) posMoCurCnt.textContent = `${mensual.mes_actual.ventas_count} venta(s)`;
    const posMoPrev = document.getElementById('pos-comp-monthly-previous');
    if (posMoPrev) posMoPrev.textContent = `RD$ ${formatMoneyRD(mensual.mes_anterior.total_rd)}`;
    const posMoPrevCnt = document.getElementById('pos-comp-monthly-previous-cnt');
    if (posMoPrevCnt) posMoPrevCnt.textContent = `${mensual.mes_anterior.ventas_count} venta(s)`;
    const posMoDiff = document.getElementById('pos-comp-monthly-diff');
    if (posMoDiff) {
      const sign = mensual.diferencia_rd >= 0 ? '+' : '-';
      posMoDiff.textContent = `${sign}RD$ ${formatMoneyRD(Math.abs(mensual.diferencia_rd))}`;
      posMoDiff.className = `font-extrabold ${mensual.diferencia_rd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`;
    }
    const posMoBadge = document.getElementById('pos-comp-badge-monthly');
    if (posMoBadge) {
      if (mensual.diferencia_rd > 0) {
        posMoBadge.textContent = `▲ +${mensual.variacion_pct.toFixed(1)}%`;
        posMoBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
      } else if (mensual.diferencia_rd < 0) {
        posMoBadge.textContent = `▼ ${mensual.variacion_pct.toFixed(1)}%`;
        posMoBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/30';
      } else {
        posMoBadge.textContent = '▬ 0.0%';
        posMoBadge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-500/20 text-slate-300 border border-slate-500/30';
      }
    }

    // -------------------------------------------------------------
    // 2. ACTUALIZAR SUBPANEL COMPARATIVO EN REPORTES (KPIs)
    // -------------------------------------------------------------

    // Diaria KPI
    const repDailyToday = document.getElementById('rep-comp-daily-today');
    if (repDailyToday) repDailyToday.textContent = `RD$ ${formatMoneyRD(diaria.hoy.total_rd)}`;
    const repDailyTodayCnt = document.getElementById('rep-comp-daily-today-cnt');
    if (repDailyTodayCnt) repDailyTodayCnt.textContent = `${diaria.hoy.ventas_count} facturas emitidas`;
    const repDailyYest = document.getElementById('rep-comp-daily-yesterday');
    if (repDailyYest) repDailyYest.textContent = `RD$ ${formatMoneyRD(diaria.ayer.total_rd)}`;
    const repDailyYestCnt = document.getElementById('rep-comp-daily-yesterday-cnt');
    if (repDailyYestCnt) repDailyYestCnt.textContent = `${diaria.ayer.ventas_count} facturas emitidas`;
    const repDailySameDay = document.getElementById('rep-comp-daily-sameday-prev');
    if (repDailySameDay) repDailySameDay.textContent = `RD$ ${formatMoneyRD(diaria.mismo_dia_semana_anterior.total_rd)} (${diaria.mismo_dia_semana_anterior.fecha})`;
    const repDailyDiff = document.getElementById('rep-comp-daily-diff');
    if (repDailyDiff) {
      const sign = diaria.diferencia_rd >= 0 ? '+' : '-';
      repDailyDiff.textContent = `${sign}RD$ ${formatMoneyRD(Math.abs(diaria.diferencia_rd))}`;
      repDailyDiff.className = `text-sm font-black ${diaria.diferencia_rd >= 0 ? 'text-emerald-600' : 'text-rose-600'}`;
    }
    const repDailyBadge = document.getElementById('rep-comp-badge-daily');
    if (repDailyBadge) {
      if (diaria.diferencia_rd > 0) {
        repDailyBadge.textContent = `▲ +${diaria.variacion_pct.toFixed(1)}%`;
        repDailyBadge.className = 'px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800';
      } else if (diaria.diferencia_rd < 0) {
        repDailyBadge.textContent = `▼ ${diaria.variacion_pct.toFixed(1)}%`;
        repDailyBadge.className = 'px-2.5 py-1 rounded-full text-xs font-extrabold bg-rose-100 text-rose-800';
      } else {
        repDailyBadge.textContent = '▬ 0.0%';
        repDailyBadge.className = 'px-2.5 py-1 rounded-full text-xs font-extrabold bg-slate-100 text-slate-700';
      }
    }

    // Semanal KPI
    const repWkRange = document.getElementById('rep-comp-weekly-cur-range');
    if (repWkRange) repWkRange.textContent = `Rango: ${semanal.semana_actual.rango}`;
    const repWkCur = document.getElementById('rep-comp-weekly-current');
    if (repWkCur) repWkCur.textContent = `RD$ ${formatMoneyRD(semanal.semana_actual.total_rd)}`;
    const repWkPrevRange = document.getElementById('rep-comp-weekly-prev-range');
    if (repWkPrevRange) repWkPrevRange.textContent = `Rango: ${semanal.semana_anterior.rango}`;
    const repWkPrev = document.getElementById('rep-comp-weekly-previous');
    if (repWkPrev) repWkPrev.textContent = `RD$ ${formatMoneyRD(semanal.semana_anterior.total_rd)}`;
    const repWkDiff = document.getElementById('rep-comp-weekly-diff');
    if (repWkDiff) {
      const sign = semanal.diferencia_rd >= 0 ? '+' : '-';
      repWkDiff.textContent = `${sign}RD$ ${formatMoneyRD(Math.abs(semanal.diferencia_rd))}`;
      repWkDiff.className = `text-sm font-black ${semanal.diferencia_rd >= 0 ? 'text-emerald-600' : 'text-rose-600'}`;
    }
    const repWkBadge = document.getElementById('rep-comp-badge-weekly');
    if (repWkBadge) {
      if (semanal.diferencia_rd > 0) {
        repWkBadge.textContent = `▲ +${semanal.variacion_pct.toFixed(1)}%`;
        repWkBadge.className = 'px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800';
      } else if (semanal.diferencia_rd < 0) {
        repWkBadge.textContent = `▼ ${semanal.variacion_pct.toFixed(1)}%`;
        repWkBadge.className = 'px-2.5 py-1 rounded-full text-xs font-extrabold bg-rose-100 text-rose-800';
      } else {
        repWkBadge.textContent = '▬ 0.0%';
        repWkBadge.className = 'px-2.5 py-1 rounded-full text-xs font-extrabold bg-slate-100 text-slate-700';
      }
    }

    // Mensual KPI
    const repMoCurLabel = document.getElementById('rep-comp-monthly-cur-label');
    if (repMoCurLabel) repMoCurLabel.textContent = `Mes: ${mensual.mes_actual.mes}`;
    const repMoCur = document.getElementById('rep-comp-monthly-current');
    if (repMoCur) repMoCur.textContent = `RD$ ${formatMoneyRD(mensual.mes_actual.total_rd)}`;
    const repMoPrevLabel = document.getElementById('rep-comp-monthly-prev-label');
    if (repMoPrevLabel) repMoPrevLabel.textContent = `Mes: ${mensual.mes_anterior.mes}`;
    const repMoPrev = document.getElementById('rep-comp-monthly-previous');
    if (repMoPrev) repMoPrev.textContent = `RD$ ${formatMoneyRD(mensual.mes_anterior.total_rd)}`;
    const repMoDiff = document.getElementById('rep-comp-monthly-diff');
    if (repMoDiff) {
      const sign = mensual.diferencia_rd >= 0 ? '+' : '-';
      repMoDiff.textContent = `${sign}RD$ ${formatMoneyRD(Math.abs(mensual.diferencia_rd))}`;
      repMoDiff.className = `text-sm font-black ${mensual.diferencia_rd >= 0 ? 'text-emerald-600' : 'text-rose-600'}`;
    }
    const repMoBadge = document.getElementById('rep-comp-badge-monthly');
    if (repMoBadge) {
      if (mensual.diferencia_rd > 0) {
        repMoBadge.textContent = `▲ +${mensual.variacion_pct.toFixed(1)}%`;
        repMoBadge.className = 'px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800';
      } else if (mensual.diferencia_rd < 0) {
        repMoBadge.textContent = `▼ ${mensual.variacion_pct.toFixed(1)}%`;
        repMoBadge.className = 'px-2.5 py-1 rounded-full text-xs font-extrabold bg-rose-100 text-rose-800';
      } else {
        repMoBadge.textContent = '▬ 0.0%';
        repMoBadge.className = 'px-2.5 py-1 rounded-full text-xs font-extrabold bg-slate-100 text-slate-700';
      }
    }

    // -------------------------------------------------------------
    // 3. RENDERIZAR GRÁFICO COMPARATIVO SEMANAL (Chart.js)
    // -------------------------------------------------------------
    renderComparativeWeeklyChart(semanal.desglose_dias || []);

    // -------------------------------------------------------------
    // 4. RENDERIZAR TABLA COMPARATIVA DÍA POR DÍA
    // -------------------------------------------------------------
    renderComparativeDaysTable(semanal);

    // -------------------------------------------------------------
    // 5. RENDERIZAR TABLA HISTÓRICA MENSUAL (6 MESES)
    // -------------------------------------------------------------
    renderComparativeMonthlyTable(mensual.historico_6_meses || []);

  } catch (err) {
    console.error('Error al cargar estadísticas comparativas de venta FarmaSys:', err);
  }
}

function renderComparativeWeeklyChart(desgloseDias) {
  const canvas = document.getElementById('chart-comparative-weekly');
  if (!canvas || !window.Chart) return;

  if (sysReportState.comparativeWeeklyChart) {
    sysReportState.comparativeWeeklyChart.destroy();
    sysReportState.comparativeWeeklyChart = null;
  }

  const labels = desgloseDias.map((d) => d.dia + (d.es_hoy ? ' (Hoy)' : ''));
  const dataActual = desgloseDias.map((d) => d.monto_actual_rd);
  const dataAnterior = desgloseDias.map((d) => d.monto_anterior_rd);

  const ctx = canvas.getContext('2d');
  sysReportState.comparativeWeeklyChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Esta Semana (RD$)',
          data: dataActual,
          backgroundColor: 'rgba(13, 148, 136, 0.85)',
          borderColor: 'rgb(15, 118, 110)',
          borderWidth: 1.5,
          borderRadius: 6,
        },
        {
          label: 'Semana Anterior (RD$)',
          data: dataAnterior,
          backgroundColor: 'rgba(148, 163, 184, 0.65)',
          borderColor: 'rgb(100, 116, 139)',
          borderWidth: 1.5,
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top',
          labels: {
            font: { family: 'Inter', size: 11, weight: 'bold' },
            boxWidth: 14,
            usePointStyle: true,
          },
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              const val = context.raw || 0;
              return `${context.dataset.label}: RD$ ${formatMoneyRD(val)}`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            callback: function (val) {
              return 'RD$ ' + Number(val).toLocaleString('es-DO');
            },
            font: { family: 'Inter', size: 10 },
          },
          grid: {
            color: 'rgba(226, 232, 240, 0.6)',
          },
        },
        x: {
          grid: { display: false },
          ticks: { font: { family: 'Inter', size: 11, weight: '600' } },
        },
      },
    },
  });
}

function renderComparativeDaysTable(semanal) {
  const tbody = document.getElementById('rep-comparative-days-tbody');
  const tfoot = document.getElementById('rep-comparative-days-tfoot');
  if (!tbody) return;

  const dias = semanal.desglose_dias || [];
  if (!dias.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center py-6 text-slate-400">Sin datos de ventas para comparar.</td></tr>`;
    if (tfoot) tfoot.innerHTML = '';
    return;
  }

  tbody.innerHTML = dias
    .map((d) => {
      const isPositive = d.diferencia_rd > 0;
      const isNegative = d.diferencia_rd < 0;
      const sign = isPositive ? '+' : (isNegative ? '-' : '');
      const diffClass = isPositive ? 'text-emerald-600 font-extrabold' : (isNegative ? 'text-rose-600 font-extrabold' : 'text-slate-500 font-medium');

      let badge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">▬ Neutro</span>';
      if (isPositive) {
        badge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">▲ +${d.variacion_pct.toFixed(1)}%</span>`;
      } else if (isNegative) {
        badge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800">▼ ${d.variacion_pct.toFixed(1)}%</span>`;
      }

      const rowHighlight = d.es_hoy ? 'bg-teal-50/50 font-bold' : 'hover:bg-slate-50/80';
      const hoyTag = d.es_hoy ? '<span class="ml-1.5 px-2 py-0.5 rounded-full text-[9px] font-black bg-teal-600 text-white uppercase tracking-wider">Hoy</span>' : '';

      return `
        <tr class="${rowHighlight} transition">
          <td class="py-3 px-4 font-bold text-slate-900">${d.dia} ${hoyTag}</td>
          <td class="py-3 px-4 font-mono text-slate-600 text-[11px]">${d.fecha_actual}</td>
          <td class="py-3 px-4 font-mono text-slate-400 text-[11px]">${d.fecha_anterior}</td>
          <td class="py-3 px-4 text-right font-black text-slate-900">RD$ ${formatMoneyRD(d.monto_actual_rd)}</td>
          <td class="py-3 px-4 text-right font-medium text-slate-600">RD$ ${formatMoneyRD(d.monto_anterior_rd)}</td>
          <td class="py-3 px-4 text-right ${diffClass}">${sign}RD$ ${formatMoneyRD(Math.abs(d.diferencia_rd))}</td>
          <td class="py-3 px-4 text-center font-bold text-slate-700">${sign}${d.variacion_pct.toFixed(1)}%</td>
          <td class="py-3 px-4 text-center">${badge}</td>
        </tr>
      `;
    })
    .join('');

  if (tfoot) {
    const totActual = semanal.semana_actual.total_rd;
    const totAnterior = semanal.semana_anterior.total_rd;
    const diffTot = semanal.diferencia_rd;
    const varTot = semanal.variacion_pct;
    const signTot = diffTot >= 0 ? '+' : '-';
    const diffTotClass = diffTot >= 0 ? 'text-emerald-700' : 'text-rose-700';

    tfoot.innerHTML = `
      <tr>
        <td class="py-3.5 px-4 font-extrabold uppercase text-slate-900">TOTAL SEMANAL</td>
        <td class="py-3.5 px-4 text-[10px] text-slate-500 font-normal">7 días</td>
        <td class="py-3.5 px-4 text-[10px] text-slate-500 font-normal">7 días</td>
        <td class="py-3.5 px-4 text-right text-sm font-black text-teal-900">RD$ ${formatMoneyRD(totActual)}</td>
        <td class="py-3.5 px-4 text-right text-xs font-bold text-slate-700">RD$ ${formatMoneyRD(totAnterior)}</td>
        <td class="py-3.5 px-4 text-right text-sm font-black ${diffTotClass}">${signTot}RD$ ${formatMoneyRD(Math.abs(diffTot))}</td>
        <td class="py-3.5 px-4 text-center font-extrabold text-slate-900">${signTot}${varTot.toFixed(1)}%</td>
        <td class="py-3.5 px-4 text-center font-extrabold ${diffTot >= 0 ? 'text-emerald-700' : 'text-rose-700'}">
          ${diffTot >= 0 ? '▲ Superó Anterior' : '▼ Inferior'}
        </td>
      </tr>
    `;
  }
}

function renderComparativeMonthlyTable(historico) {
  const tbody = document.getElementById('rep-comparative-monthly-tbody');
  if (!tbody) return;

  if (!historico || !historico.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6 text-slate-400">Sin historial de meses disponible.</td></tr>`;
    return;
  }

  tbody.innerHTML = historico
    .map((item, idx) => {
      const prev = idx > 0 ? historico[idx - 1] : null;
      let compText = 'Mes inicial / Base';
      let varPctText = '0.0%';
      let badge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">Base</span>';

      if (prev) {
        const diff = item.total_rd - prev.total_rd;
        const pct = prev.total_rd > 0 ? ((diff / prev.total_rd) * 100) : (item.total_rd > 0 ? 100 : 0);
        const sign = diff >= 0 ? '+' : '-';
        compText = `${sign}RD$ ${formatMoneyRD(Math.abs(diff))} vs ${prev.mes}`;
        varPctText = `${sign}${pct.toFixed(1)}%`;

        if (diff > 0) {
          badge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">▲ Crecimiento (+${pct.toFixed(1)}%)</span>`;
        } else if (diff < 0) {
          badge = `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800">▼ Descenso (${pct.toFixed(1)}%)</span>`;
        } else {
          badge = '<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">▬ Estable</span>';
        }
      }

      return `
        <tr class="hover:bg-slate-50 transition">
          <td class="py-3 px-4 font-extrabold text-slate-900 font-mono">${item.mes}</td>
          <td class="py-3 px-4 text-right font-black text-slate-900 text-sm">RD$ ${formatMoneyRD(item.total_rd)}</td>
          <td class="py-3 px-4 text-right text-xs font-semibold text-slate-600">${compText}</td>
          <td class="py-3 px-4 text-center font-bold text-slate-800">${varPctText}</td>
          <td class="py-3 px-4 text-center">${badge}</td>
        </tr>
      `;
    })
    .join('');
}

function printComparativeSalesReport() {
  const pArea = document.getElementById('printable-sales-report-area');
  if (!pArea) return;

  const farm = sysState.authenticatedPharmacy || {
    nombre_comercial: 'FarmaSys Pharmacy',
    rnc: '131-98765-4',
    direccion: 'Av. 27 de Febrero #45, Santo Domingo, R.D.',
    telefono: '809-555-0199',
    whatsapp_notificaciones: '829-555-0199'
  };

  const user = farm.usuario_actual || farm.usuario_admin || 'Administrador';
  const stats = sysReportState.comparativeStats;
  if (!stats) {
    showToast('Cargando estadísticas para impresión...', 'info');
    loadAndRenderComparativeStats().then(() => printComparativeSalesReport());
    return;
  }

  const d = stats.diaria;
  const s = stats.semanal;
  const m = stats.mensual;
  const nowStr = new Date().toLocaleString('es-DO', { dateStyle: 'full', timeStyle: 'short' });

  let weeklyRowsHtml = '';
  (s.desglose_dias || []).forEach(row => {
    const isPos = row.diferencia_rd > 0;
    const isNeg = row.diferencia_rd < 0;
    const sign = isPos ? '+' : (isNeg ? '-' : '');
    weeklyRowsHtml += `
      <tr>
        <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">${row.dia}</td>
        <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; font-family: monospace;">${row.fecha_actual}</td>
        <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">RD$ ${formatMoneyRD(row.monto_actual_rd)}</td>
        <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #64748b;">RD$ ${formatMoneyRD(row.monto_anterior_rd)}</td>
        <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold; color: ${isPos ? '#059669' : (isNeg ? '#dc2626' : '#475569')};">${sign}RD$ ${formatMoneyRD(Math.abs(row.diferencia_rd))}</td>
        <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold;">${sign}${row.variacion_pct.toFixed(1)}%</td>
      </tr>
    `;
  });

  let monthlyRowsHtml = '';
  (m.historico_6_meses || []).forEach(row => {
    monthlyRowsHtml += `
      <tr>
        <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; font-weight: bold; font-family: monospace;">${row.mes}</td>
        <td style="padding: 6px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">RD$ ${formatMoneyRD(row.total_rd)}</td>
      </tr>
    `;
  });

  pArea.innerHTML = `
    <div style="font-family: Arial, Helvetica, sans-serif; color: #0f172a; padding: 24px; max-width: 900px; margin: 0 auto; line-height: 1.4;">
      <!-- Membrete de la Farmacia -->
      <div style="border-bottom: 3px double #0d9488; padding-bottom: 14px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: flex-start;">
        <div>
          <h1 style="font-size: 20px; font-weight: 900; margin: 0; color: #0f766e; text-transform: uppercase;">
            ${farm.nombre_comercial || farm.nombre}
          </h1>
          <p style="font-size: 11px; margin: 2px 0; color: #475569;">
            RNC / Cédula: <strong>${farm.rnc || 'N/A'}</strong> | Tel: ${farm.telefono || farm.telefono_whatsapp}
          </p>
          <p style="font-size: 11px; margin: 2px 0; color: #475569;">
            ${farm.direccion}
          </p>
        </div>
        <div style="text-align: right;">
          <span style="display: inline-block; background-color: #0f766e; color: #ffffff; padding: 4px 10px; border-radius: 6px; font-size: 10px; font-weight: bold; letter-spacing: 0.5px;">
            FARMASYS POS • AUDITORÍA
          </span>
          <p style="font-size: 10px; margin: 4px 0 0 0; color: #64748b;">
            Base de Datos: <strong>farmacia_${farm.id || 1}</strong>
          </p>
        </div>
      </div>

      <!-- Título del Documento -->
      <div style="text-align: center; margin-bottom: 20px;">
        <h2 style="font-size: 16px; font-weight: 800; margin: 0; text-transform: uppercase; color: #1e293b;">
          Informe de Estadísticas Comparativas de Venta
        </h2>
        <p style="font-size: 11px; color: #64748b; margin: 3px 0 0 0;">
          Generado el: ${nowStr} | Auditor / Cajero: <strong>${user}</strong>
        </p>
      </div>

      <!-- SECCIÓN 1: RESUMEN COMPARATIVO EJECUTIVO (DIARIO, SEMANAL Y MENSUAL) -->
      <h3 style="font-size: 12px; font-weight: bold; background: #f1f5f9; padding: 6px 10px; border-left: 4px solid #0d9488; text-transform: uppercase; margin: 12px 0 8px 0;">
        1. Resumen de Rendimiento Comparativo
      </h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 18px;">
        <thead>
          <tr style="background: #f8fafc; border-bottom: 1.5px solid #cbd5e1; text-align: left;">
            <th style="padding: 6px 8px;">Nivel Comparativo</th>
            <th style="padding: 6px 8px; text-align: right;">Período Actual (RD$)</th>
            <th style="padding: 6px 8px; text-align: right;">Período Anterior (RD$)</th>
            <th style="padding: 6px 8px; text-align: right;">Diferencia Neta (RD$)</th>
            <th style="padding: 6px 8px; text-align: center;">Crecimiento %</th>
            <th style="padding: 6px 8px; text-align: center;">Tendencia</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">
              Diaria: Hoy (${d.hoy.fecha}) vs. Ayer (${d.ayer.fecha})
            </td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">RD$ ${formatMoneyRD(d.hoy.total_rd)}</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #64748b;">RD$ ${formatMoneyRD(d.ayer.total_rd)}</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold; color: ${d.diferencia_rd >= 0 ? '#059669' : '#dc2626'};">${d.diferencia_rd >= 0 ? '+' : '-'}RD$ ${formatMoneyRD(Math.abs(d.diferencia_rd))}</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold;">${d.diferencia_rd >= 0 ? '+' : ''}${d.variacion_pct.toFixed(1)}%</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold; color: ${d.diferencia_rd >= 0 ? '#059669' : '#dc2626'};">${d.tendencia}</td>
          </tr>
          <tr>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">
              Semanal: Esta Semana vs. Semana Anterior
            </td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">RD$ ${formatMoneyRD(s.semana_actual.total_rd)}</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #64748b;">RD$ ${formatMoneyRD(s.semana_anterior.total_rd)}</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold; color: ${s.diferencia_rd >= 0 ? '#059669' : '#dc2626'};">${s.diferencia_rd >= 0 ? '+' : '-'}RD$ ${formatMoneyRD(Math.abs(s.diferencia_rd))}</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold;">${s.diferencia_rd >= 0 ? '+' : ''}${s.variacion_pct.toFixed(1)}%</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold; color: ${s.diferencia_rd >= 0 ? '#059669' : '#dc2626'};">${s.tendencia}</td>
          </tr>
          <tr>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; font-weight: bold;">
              Mensual: Mes Actual (${m.mes_actual.mes}) vs. Anterior (${m.mes_anterior.mes})
            </td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold;">RD$ ${formatMoneyRD(m.mes_actual.total_rd)}</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; color: #64748b;">RD$ ${formatMoneyRD(m.mes_anterior.total_rd)}</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: right; font-weight: bold; color: ${m.diferencia_rd >= 0 ? '#059669' : '#dc2626'};">${m.diferencia_rd >= 0 ? '+' : '-'}RD$ ${formatMoneyRD(Math.abs(m.diferencia_rd))}</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold;">${m.diferencia_rd >= 0 ? '+' : ''}${m.variacion_pct.toFixed(1)}%</td>
            <td style="padding: 7px 8px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: bold; color: ${m.diferencia_rd >= 0 ? '#059669' : '#dc2626'};">${m.tendencia}</td>
          </tr>
        </tbody>
      </table>

      <!-- SECCIÓN 2: DESGLOSE SEMANAL DÍA A DÍA -->
      <h3 style="font-size: 12px; font-weight: bold; background: #f1f5f9; padding: 6px 10px; border-left: 4px solid #0d9488; text-transform: uppercase; margin: 16px 0 8px 0;">
        2. Comparativa Detallada Día por Día (Esta Semana vs. Anterior)
      </h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 18px;">
        <thead>
          <tr style="background: #f8fafc; border-bottom: 1.5px solid #cbd5e1; text-align: left;">
            <th style="padding: 6px 8px;">Día</th>
            <th style="padding: 6px 8px;">Fecha</th>
            <th style="padding: 6px 8px; text-align: right;">Esta Semana (RD$)</th>
            <th style="padding: 6px 8px; text-align: right;">Semana Anterior (RD$)</th>
            <th style="padding: 6px 8px; text-align: right;">Diferencia (RD$)</th>
            <th style="padding: 6px 8px; text-align: center;">Crecimiento %</th>
          </tr>
        </thead>
        <tbody>
          ${weeklyRowsHtml}
        </tbody>
        <tfoot>
          <tr style="background: #f1f5f9; font-weight: bold; border-top: 2px solid #cbd5e1;">
            <td style="padding: 8px;" colspan="2">TOTAL SEMANAL</td>
            <td style="padding: 8px; text-align: right; color: #0f766e;">RD$ ${formatMoneyRD(s.semana_actual.total_rd)}</td>
            <td style="padding: 8px; text-align: right; color: #475569;">RD$ ${formatMoneyRD(s.semana_anterior.total_rd)}</td>
            <td style="padding: 8px; text-align: right; color: ${s.diferencia_rd >= 0 ? '#059669' : '#dc2626'};">${s.diferencia_rd >= 0 ? '+' : '-'}RD$ ${formatMoneyRD(Math.abs(s.diferencia_rd))}</td>
            <td style="padding: 8px; text-align: center;">${s.diferencia_rd >= 0 ? '+' : ''}${s.variacion_pct.toFixed(1)}%</td>
          </tr>
        </tfoot>
      </table>

      <!-- SECCIÓN 3: HISTÓRICO CONSOLIDADO DE MESES -->
      <h3 style="font-size: 12px; font-weight: bold; background: #f1f5f9; padding: 6px 10px; border-left: 4px solid #0d9488; text-transform: uppercase; margin: 16px 0 8px 0;">
        3. Histórico de Ventas Mensuales (Últimos 6 Meses)
      </h3>
      <table style="width: 60%; border-collapse: collapse; font-size: 11px; margin-bottom: 24px;">
        <thead>
          <tr style="background: #f8fafc; border-bottom: 1.5px solid #cbd5e1; text-align: left;">
            <th style="padding: 6px 8px;">Mes Comercial</th>
            <th style="padding: 6px 8px; text-align: right;">Total Facturado (RD$)</th>
          </tr>
        </thead>
        <tbody>
          ${monthlyRowsHtml}
        </tbody>
      </table>

      <!-- Certificación y Firmas -->
      <div style="margin-top: 40px; padding-top: 20px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 11px; color: #475569;">
        <div style="width: 40%; text-align: center;">
          <div style="border-bottom: 1px solid #94a3b8; height: 35px; margin-bottom: 6px;"></div>
          <p style="margin: 0; font-weight: bold;">Cajero / Operador FarmaSys POS</p>
          <p style="margin: 2px 0 0 0; font-size: 10px; color: #64748b;">${user}</p>
        </div>
        <div style="width: 40%; text-align: center;">
          <div style="border-bottom: 1px solid #94a3b8; height: 35px; margin-bottom: 6px;"></div>
          <p style="margin: 0; font-weight: bold;">Auditor Financiero / Regente</p>
          <p style="margin: 2px 0 0 0; font-size: 10px; color: #64748b;">Certificación y Cierre Oficial</p>
        </div>
      </div>
    </div>
  `;

  window.print();
}

// Cierre automático del menú de búsqueda POS al hacer click fuera
document.addEventListener('click', (e) => {
  const dropdown = document.getElementById('pos-search-dropdown');
  const input = document.getElementById('pos-barcode-input');
  if (dropdown && !dropdown.contains(e.target) && e.target !== input) {
    dropdown.classList.add('hidden');
  }
});


/* =========================================================================
   CONTROL DE CONFIGURACIÓN DE SERVICIOS EN ESQUINA SUPERIOR DERECHA (EXCLUSIVO POS)
   Sincroniza en vivo: Pago con Tarjeta, Envío a Domicilio y Seguro Médico (POS + App Casa)
   ========================================================================= */

function toggleQuickServicesConfigModal() {
  const modal = document.getElementById('quick-services-config-modal');
  if (!modal) return;
  if (modal.classList.contains('hidden')) {
    if (sysState.authenticatedPharmacy) {
      applyOperationalServiceFlags(sysState.authenticatedPharmacy);
    }
    modal.classList.remove('hidden');
  } else {
    modal.classList.add('hidden');
  }
}

function closeQuickServicesConfigModal() {
  const modal = document.getElementById('quick-services-config-modal');
  if (modal) modal.classList.add('hidden');
}

function applyOperationalServiceFlags(cfg) {
  if (!cfg) return;
  const cardActive = cfg.pago_tarjeta_activo !== false;
  const deliveryActive = cfg.envio_domicilio_activo !== false;
  const arsActive = cfg.seguro_medico_activo !== false;

  if (sysState.authenticatedPharmacy) {
    sysState.authenticatedPharmacy.pago_tarjeta_activo = cardActive;
    sysState.authenticatedPharmacy.envio_domicilio_activo = deliveryActive;
    sysState.authenticatedPharmacy.seguro_medico_activo = arsActive;
    try {
      sessionStorage.setItem(
        'davalsi_sys_auth',
        JSON.stringify({ pharmacy: sysState.authenticatedPharmacy, token: sysState.sessionToken })
      );
    } catch (e) {}
  }

  // 1. Puntos indicadores del botón en la esquina superior derecha
  const dotCard = document.getElementById('top-dot-card');
  if (dotCard) {
    dotCard.className = `w-2 h-2 rounded-full ${cardActive ? 'bg-emerald-400' : 'bg-rose-500 animate-pulse'}`;
    dotCard.title = `Pago con Tarjeta: ${cardActive ? 'Activo' : 'Bloqueado'}`;
  }
  const dotDel = document.getElementById('top-dot-delivery');
  if (dotDel) {
    dotDel.className = `w-2 h-2 rounded-full ${deliveryActive ? 'bg-emerald-400' : 'bg-rose-500 animate-pulse'}`;
    dotDel.title = `Envío a Domicilio: ${deliveryActive ? 'Activo' : 'Bloqueado'}`;
  }
  const dotArs = document.getElementById('top-dot-ars');
  if (dotArs) {
    dotArs.className = `w-2 h-2 rounded-full ${arsActive ? 'bg-emerald-400' : 'bg-rose-500 animate-pulse'}`;
    dotArs.title = `Seguro Médico ARS: ${arsActive ? 'Activo' : 'Bloqueado'}`;
  }

  // 2. Controles dentro del modal rápido de la esquina superior derecha
  const tCard = document.getElementById('quick-toggle-card');
  if (tCard) tCard.checked = cardActive;
  const bCard = document.getElementById('quick-badge-card');
  if (bCard) {
    bCard.textContent = cardActive ? 'ACTIVO' : 'BLOQUEADO';
    bCard.className = `px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white ${cardActive ? 'bg-emerald-600' : 'bg-rose-600'}`;
  }
  const boxCard = document.getElementById('quick-card-box');
  if (boxCard) {
    boxCard.className = `p-3.5 rounded-2xl border-2 transition space-y-2 ${cardActive ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-300 bg-rose-50/50'}`;
  }

  const tDel = document.getElementById('quick-toggle-delivery');
  if (tDel) tDel.checked = deliveryActive;
  const bDel = document.getElementById('quick-badge-delivery');
  if (bDel) {
    bDel.textContent = deliveryActive ? 'ACTIVO' : 'BLOQUEADO';
    bDel.className = `px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white ${deliveryActive ? 'bg-emerald-600' : 'bg-rose-600'}`;
  }
  const boxDel = document.getElementById('quick-delivery-box');
  if (boxDel) {
    boxDel.className = `p-3.5 rounded-2xl border-2 transition space-y-2 ${deliveryActive ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-300 bg-rose-50/50'}`;
  }

  const tArs = document.getElementById('quick-toggle-ars');
  if (tArs) tArs.checked = arsActive;
  const bArs = document.getElementById('quick-badge-ars');
  if (bArs) {
    bArs.textContent = arsActive ? 'ACTIVO' : 'BLOQUEADO';
    bArs.className = `px-2 py-0.5 rounded-full text-[10px] font-extrabold text-white ${arsActive ? 'bg-emerald-600' : 'bg-rose-600'}`;
  }
  const boxArs = document.getElementById('quick-ars-box');
  if (boxArs) {
    boxArs.className = `p-3.5 rounded-2xl border-2 transition space-y-2 ${arsActive ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-300 bg-rose-50/50'}`;
  }

  // 3. Switches en la pestaña de Configuración General
  const cfgCard = document.getElementById('cfg-card-active');
  if (cfgCard) cfgCard.checked = cardActive;
  const cfgDel = document.getElementById('cfg-delivery-active');
  if (cfgDel) cfgDel.checked = deliveryActive;
  const cfgArs = document.getElementById('cfg-ars-active');
  if (cfgArs) cfgArs.checked = arsActive;

  // 4. Efecto en el Mostrador POS (Selector de Método de Pago y Selector de Seguro Médico ARS)
  const posPaySelect = document.getElementById('pos-payment-method');
  const posOptCard = document.getElementById('pos-opt-payment-tarjeta');
  const posCardHint = document.getElementById('pos-card-lock-hint');
  if (posOptCard) {
    posOptCard.disabled = !cardActive;
    posOptCard.textContent = cardActive ? '💳 Tarjeta' : '🔒 Tarjeta (BLOQUEADO)';
  }
  if (posPaySelect && !cardActive && posPaySelect.value === 'TARJETA') {
    posPaySelect.value = 'EFECTIVO';
  }
  if (posCardHint) {
    posCardHint.classList.toggle('hidden', cardActive);
  }

  const posArsSelect = document.getElementById('pos-insurance-ars');
  const posArsHint = document.getElementById('pos-ars-lock-hint');
  if (posArsSelect) {
    if (!arsActive) {
      posArsSelect.value = 'Sin Seguro';
      posArsSelect.disabled = true;
      posArsSelect.classList.add('bg-slate-100', 'text-slate-400', 'cursor-not-allowed');
      posArsSelect.classList.remove('bg-white');
    } else {
      posArsSelect.disabled = false;
      posArsSelect.classList.remove('bg-slate-100', 'text-slate-400', 'cursor-not-allowed');
      posArsSelect.classList.add('bg-white');
    }
  }
  if (posArsHint) {
    posArsHint.classList.toggle('hidden', arsActive);
  }

  // 5. Badges informativos en la caja del POS
  const badgePosCard = document.getElementById('pos-badge-service-card');
  if (badgePosCard) {
    badgePosCard.textContent = cardActive ? '💳 Tarjeta: Activa' : '🔒 Tarjeta: Bloqueada';
    badgePosCard.className = cardActive
      ? 'px-2 py-0.5 rounded-md font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300'
      : 'px-2 py-0.5 rounded-md font-extrabold bg-rose-100 text-rose-800 border border-rose-300';
  }
  const badgePosDel = document.getElementById('pos-badge-service-delivery');
  if (badgePosDel) {
    badgePosDel.textContent = deliveryActive ? '🛵 Domicilio: Activo' : '🔒 Domicilio: Bloqueado';
    badgePosDel.className = deliveryActive
      ? 'px-2 py-0.5 rounded-md font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300'
      : 'px-2 py-0.5 rounded-md font-extrabold bg-rose-100 text-rose-800 border border-rose-300';
  }
  const badgePosArs = document.getElementById('pos-badge-service-ars');
  if (badgePosArs) {
    badgePosArs.textContent = arsActive ? '🛡️ Seguro ARS: Activo' : '🔒 Seguro ARS: Bloqueado';
    badgePosArs.className = arsActive
      ? 'px-2 py-0.5 rounded-md font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300'
      : 'px-2 py-0.5 rounded-md font-extrabold bg-rose-100 text-rose-800 border border-rose-300';
  }

  const feeInput = document.getElementById('quick-tarifa-envio-rd');
  if (feeInput && cfg.tarifa_envio_rd !== undefined) {
    feeInput.value = Number(cfg.tarifa_envio_rd || 0);
  }
  const freeInput = document.getElementById('quick-envio-gratis-desde-rd');
  if (freeInput && cfg.envio_gratis_desde_rd !== undefined) {
    freeInput.value = Number(cfg.envio_gratis_desde_rd || 0);
  }
  if (sysState.authenticatedPharmacy) {
    if (cfg.tarifa_envio_rd !== undefined) sysState.authenticatedPharmacy.tarifa_envio_rd = Number(cfg.tarifa_envio_rd || 0);
    if (cfg.envio_gratis_desde_rd !== undefined) sysState.authenticatedPharmacy.envio_gratis_desde_rd = Number(cfg.envio_gratis_desde_rd || 0);
  }

  // Emitir evento localStorage para sincronizar al instante cualquier pestaña abierta de la App de Pacientes (/app)
  try {
    localStorage.setItem(
      'farmasys_live_service_sync',
      JSON.stringify({
        farmacia_id: sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1,
        pago_tarjeta_activo: cardActive,
        envio_domicilio_activo: deliveryActive,
        seguro_medico_activo: arsActive,
        ts: Date.now(),
      })
    );
  } catch (e) {}
}

async function saveQuickDeliveryFee() {
  if (!sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id || 1;
  const tarifa = Math.max(0, parseFloat(document.getElementById('quick-tarifa-envio-rd')?.value || '0') || 0);
  const gratisDesde = Math.max(0, parseFloat(document.getElementById('quick-envio-gratis-desde-rd')?.value || '0') || 0);
  try {
    const res = await fetch('/api/pharmacy/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        tarifa_envio_rd: tarifa,
        envio_gratis_desde_rd: gratisDesde,
      }),
    });
    const data = await res.json();
    if (data.ok && data.config) {
      applyOperationalServiceFlags(data.config);
      showToast(tarifa > 0 ? `🛵 Tarifa de envío guardada: RD$ ${tarifa.toFixed(2)}` : '🛵 Envío configurado como GRATIS.', 'success');
    } else {
      showToast(data.error || 'No se pudo guardar la tarifa de envío.', 'error');
    }
  } catch (e) {
    showToast('Error al guardar tarifa de envío.', 'error');
  }
}

async function onQuickServiceToggle(field, isChecked) {
  if (!sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id || 1;

  const nextState = {
    farmacia_id: fid,
    pago_tarjeta_activo:
      field === 'pago_tarjeta_activo'
        ? !!isChecked
        : sysState.authenticatedPharmacy.pago_tarjeta_activo !== false,
    envio_domicilio_activo:
      field === 'envio_domicilio_activo'
        ? !!isChecked
        : sysState.authenticatedPharmacy.envio_domicilio_activo !== false,
    seguro_medico_activo:
      field === 'seguro_medico_activo'
        ? !!isChecked
        : sysState.authenticatedPharmacy.seguro_medico_activo !== false,
  };

  applyOperationalServiceFlags(nextState);

  const labels = {
    pago_tarjeta_activo: 'Pago con Tarjeta',
    envio_domicilio_activo: 'Envío a Domicilio',
    seguro_medico_activo: 'Seguro Médico (ARS)',
  };

  try {
    const res = await fetch('/api/pharmacy/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextState),
    });
    const data = await res.json();
    if (data.ok && data.config) {
      applyOperationalServiceFlags(data.config);
      showToast(
        `${isChecked ? '✅ Activado' : '🔒 Bloqueado'}: ${labels[field]} (Sincronizado en POS y App en Casa)`
      );
    } else {
      showToast(data.error || 'No se pudo actualizar la configuración.', 'error');
    }
  } catch (err) {
    console.error('Error guardando configuración de servicio:', err);
    showToast('Error de conexión al guardar configuración.', 'error');
  }
}

async function setAllQuickServices(enableAll) {
  if (!sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id || 1;
  const nextState = {
    farmacia_id: fid,
    pago_tarjeta_activo: !!enableAll,
    envio_domicilio_activo: !!enableAll,
    seguro_medico_activo: !!enableAll,
  };
  applyOperationalServiceFlags(nextState);
  try {
    const res = await fetch('/api/pharmacy/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextState),
    });
    const data = await res.json();
    if (data.ok && data.config) {
      applyOperationalServiceFlags(data.config);
      showToast(
        enableAll
          ? '✅ Todos los servicios (Tarjeta, Domicilio y Seguro Médico) fueron ACTIVADOS en POS y App.'
          : '🔒 Todos los servicios (Tarjeta, Domicilio y Seguro Médico) fueron BLOQUEADOS en POS y App.'
      );
    }
  } catch (err) {
    showToast('Error al sincronizar servicios.', 'error');
  }
}

/* =========================================================================
   IMPORTADOR DE PEDIDOS DE WHATSAPP AL SISTEMA POS
   ========================================================================= */

function openImportWhatsAppOrderModal() {
  const modal = document.getElementById('modal-import-whatsapp-order');
  if (!modal) return;
  const txt = document.getElementById('wa-import-raw-text');
  if (txt) txt.value = '';
  const status = document.getElementById('wa-import-status');
  if (status) status.classList.add('hidden');
  modal.classList.remove('hidden');
  if (txt) txt.focus();
}

function closeImportWhatsAppOrderModal() {
  const modal = document.getElementById('modal-import-whatsapp-order');
  if (modal) modal.classList.add('hidden');
}

async function pasteFromClipboardToWhatsAppModal() {
  try {
    if (navigator.clipboard && navigator.clipboard.readText) {
      const clipText = await navigator.clipboard.readText();
      if (clipText) {
        document.getElementById('wa-import-raw-text').value = clipText;
        showToast('Texto pegado del portapapeles correctamente.');
        return;
      }
    }
  } catch (err) {}
  showToast('Por favor pulsa Ctrl+V para pegar el mensaje de WhatsApp.', 'info');
}

async function submitImportWhatsAppOrder() {
  const raw = document.getElementById('wa-import-raw-text').value.trim();
  const status = document.getElementById('wa-import-status');
  if (!raw) {
    showToast('Pega el texto del pedido recibido por WhatsApp.', 'error');
    return;
  }

  const btn = document.getElementById('btn-submit-import-wa');
  btn.disabled = true;
  btn.innerHTML = '<span>⏳</span> <span>Procesando...</span>';

  try {
    const res = await fetch('/api/whatsapp/incoming-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        raw_text: raw,
        farmacia_id: sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      if (status) {
        status.className = 'p-3 rounded-xl text-xs font-bold bg-rose-50 border border-rose-200 text-rose-700';
        status.textContent = data.error || 'No se pudo procesar el pedido.';
        status.classList.remove('hidden');
      }
      showToast(data.error || 'Error al procesar el pedido de WhatsApp.', 'error');
      return;
    }

    closeImportWhatsAppOrderModal();
    await refreshPharmacyWorkspace();
    switchPosRightTab('orders');
    showToast(`✅ Pedido #${data.order.codigo_orden} ingresado al POS con éxito. Listo para aprobar.`);

    // Sonido de alerta de nuevo pedido
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      osc.frequency.setValueAtTime(880.0, audioCtx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch (e) {}

  } catch (err) {
    showToast('Error de conexión con el servidor POS.', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<span>🚀</span> <span>Registrar Pedido y Ver en Despacho</span>';
  }
}

/* =========================================================================
   FARMASYS POS - CONTROLADORES VISUALES DE SELECCIÓN (ALTO CONTRASTE)
   ========================================================================= */

function selectVisualPaymentMethod(method) {
  if (typeof checkPosClientPendingDebt === 'function') setTimeout(checkPosClientPendingDebt, 40);
  const sel = document.getElementById('pos-payment-method');
  if (sel) {
    sel.value = method;
    sel.dispatchEvent(new Event('change'));
  }

  // Actualizar botones visuales con resalte
  const allBtns = document.querySelectorAll('.pay-method-btn');
  allBtns.forEach((btn) => {
    btn.classList.remove('active-pay');
    btn.classList.add('bg-white', 'text-slate-700', 'border-slate-300');
    const badge = btn.querySelector('.badge-active-indicator');
    if (badge) badge.classList.add('hidden');
  });

  const activeBtn = document.getElementById(`btn-pay-${method}`);
  if (activeBtn) {
    activeBtn.classList.add('active-pay');
    activeBtn.classList.remove('bg-white', 'text-slate-700', 'border-slate-300');
    const badge = activeBtn.querySelector('.badge-active-indicator');
    if (badge) badge.classList.remove('hidden');
  }

  // Control de calculadora de efectivo y panel de Pago Mixto
  const cashContainer = document.getElementById('pos-cash-calc-container');
  const mixedContainer = document.getElementById('pos-mixed-payment-container');
  if (cashContainer) {
    if (method === 'EFECTIVO') {
      cashContainer.classList.remove('hidden');
      setTimeout(() => document.getElementById('pos-cash-tendered')?.focus(), 100);
    } else {
      cashContainer.classList.add('hidden');
    }
  }
  if (mixedContainer) {
    if (method === 'MIXTO') {
      mixedContainer.classList.remove('hidden');
      calculateMixedPaymentSplit('init');
      setTimeout(() => document.getElementById('pos-mix-efectivo')?.focus(), 100);
    } else {
      mixedContainer.classList.add('hidden');
    }
  }

  // Alerta si tarjeta está bloqueada
  if (method === 'TARJETA' && sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.pago_tarjeta_activo === false) {
    showToast('🔒 El pago con tarjeta se encuentra temporalmente bloqueado en la configuración.', 'error');
  }
}

function selectVisualScanPresentation(pres) {
  const sel = document.getElementById('pos-scan-presentation');
  if (sel) sel.value = pres;

  const allPres = document.querySelectorAll('.pres-pill-btn');
  allPres.forEach((btn) => {
    btn.classList.remove('active-pres');
    btn.classList.add('bg-white', 'text-slate-700');
    const badge = btn.querySelector('.badge-pres-active');
    if (badge) badge.classList.add('hidden');
  });

  const activeBtn = document.getElementById(`btn-pres-${pres}`);
  if (activeBtn) {
    activeBtn.classList.add('active-pres');
    activeBtn.classList.remove('bg-white', 'text-slate-700');
    const badge = activeBtn.querySelector('.badge-pres-active');
    if (badge) badge.classList.remove('hidden');
  }
}


// =====================================================================
// MÓDULOS NUEVOS: CRÓNICOS, PLANES, SUSTITUCIÓN Y DUPLICIDAD
// =====================================================================

// Estado global para módulos nuevos
sysState.chronicPatients = [];
sysState.chronicFilter = 'TODOS';
sysState.frequentPlans = [];
sysState.posSelectedPatient = null;
sysState.posApplyBonus = true;

// 1. GESTIÓN DE PACIENTES CRÓNICOS & ALERTA 10 DÍAS
async function loadChronicPatients(statusFilter) {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);
  const filter = statusFilter || sysState.chronicFilter || 'TODOS';
  sysState.chronicFilter = filter;

  try {
    let url = `/api/chronic-patients?farmacia_id=${farmaciaId}`;
    if (filter && filter !== 'TODOS') {
      url += `&filter_status=${encodeURIComponent(filter)}`;
    }
    const res = await fetch(url);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al cargar pacientes crónicos');

    const rawList = Array.isArray(data.patients)
      ? data.patients
      : (Array.isArray(data.patients?.patients)
          ? data.patients.patients
          : (Array.isArray(data.patients?.items) ? data.patients.items : []));

    sysState.chronicPatients = rawList.map((p) => {
      const tel = p.paciente_telefono || p.telefono || '';
      const nom = p.paciente_nombre || p.nombre_completo || 'Paciente';
      const med = p.medicamento_nombre || p.medicamento_cronico || '';
      const diag = p.diagnostico_cronico || p.diagnostico || 'Crónico';
      const ced = p.paciente_cedula || p.cedula_identificacion || '';
      const diasSum = p.duracion_dias || p.dias_suministro || 30;
      const prox = p.fecha_proximo_despacho || p.fecha_proximo_vencimiento_tratamiento || '';
      const digits = String(tel).replace(/\D/g, '');
      const waDigits = digits.length === 10 ? '1' + digits : digits;
      const defMsg = `Hola ${nom}, le escribimos de Farmacia Davalsi para recordarle la renovación de su medicamento crónico ${med}.`;
      return {
        ...p,
        nombre_completo: nom,
        telefono: tel,
        cedula_identificacion: ced,
        diagnostico: diag,
        medicamento_cronico: med,
        dias_suministro: diasSum,
        fecha_proximo_vencimiento_tratamiento: prox,
        wa_link: p.wa_link || (waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(defMsg)}` : '#'),
      };
    });
    renderChronicPatientsTable();
    updateChronicKPIs();
    if (typeof loadPharmaceuticalCareData === 'function') {
      loadPharmaceuticalCareData(farmaciaId);
    }
  } catch (err) {
    console.error('Error cargando crónicos:', err);
    showToast('No se pudieron cargar los pacientes crónicos: ' + err.message, 'error');
  }
}

function updateChronicKPIs() {
  const pts = Array.isArray(sysState.chronicPatients) ? sysState.chronicPatients : (sysState.chronicPatients?.items || []);
  const total = pts.length;
  const alertas = pts.filter(p => p.estado_alerta === 'ALERTA_10_DIAS').length;
  const vencidos = pts.filter(p => p.estado_alerta === 'VENCIDO').length;
  const vigentes = pts.filter(p => p.estado_alerta === 'VIGENTE').length;

  const elTotal = document.getElementById('chronic-kpi-total');
  const elAlerta = document.getElementById('chronic-kpi-alerta');
  const elVenc = document.getElementById('chronic-kpi-vencidos');
  const elVig = document.getElementById('chronic-kpi-vigentes');

  if (elTotal) elTotal.textContent = total;
  if (elAlerta) elAlerta.textContent = alertas;
  if (elVenc) elVenc.textContent = vencidos;
  if (elVig) elVig.textContent = vigentes;

  // Actualizar badges en navbar
  const badgeAlerts = document.getElementById('badge-sys-chronic-alerts');
  const badgeGrp = document.getElementById('badge-grp-pacientes');
  const badgeMob = document.getElementById('badge-mobile-chronic');

  if (badgeAlerts) {
    if (alertas > 0) {
      badgeAlerts.textContent = alertas;
      badgeAlerts.classList.remove('hidden');
    } else {
      badgeAlerts.classList.add('hidden');
    }
  }
  if (badgeGrp) {
    if (alertas > 0) {
      badgeGrp.textContent = alertas;
      badgeGrp.classList.remove('hidden');
    } else {
      badgeGrp.classList.add('hidden');
    }
  }
  if (badgeMob) {
    if (alertas > 0) {
      badgeMob.textContent = alertas;
      badgeMob.classList.remove('hidden');
    } else {
      badgeMob.classList.add('hidden');
    }
  }
}

function filterChronicByStatus(status) {
  sysState.chronicFilter = status;
  const pills = ['TODOS', 'ALERTA_10_DIAS', 'VENCIDO', 'VIGENTE'];
  pills.forEach(p => {
    const el = document.getElementById(`chronic-filter-${p}`);
    if (el) {
      if (p === status) {
        el.className = 'px-3 py-1.5 rounded-xl text-xs font-extrabold bg-slate-900 text-white shadow-xs';
      } else {
        el.className = 'px-3 py-1.5 rounded-xl text-xs font-extrabold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200';
      }
    }
  });
  renderChronicPatientsTable();
}

function handleChronicSearch(query) {
  const q = (query || '').toLowerCase().trim();
  renderChronicPatientsTable(q);
}

function renderChronicPatientsTable(searchTerm = '') {
  const tbody = document.getElementById('chronic-table-tbody');
  if (!tbody) return;

  let list = Array.isArray(sysState.chronicPatients) ? sysState.chronicPatients : (sysState.chronicPatients?.items || []);

  if (sysState.chronicFilter && sysState.chronicFilter !== 'TODOS') {
    list = list.filter(p => p.estado_alerta === sysState.chronicFilter);
  }

  if (searchTerm) {
    list = list.filter(p => 
      (p.nombre_completo || '').toLowerCase().includes(searchTerm) ||
      (p.cedula_identificacion || '').toLowerCase().includes(searchTerm) ||
      (p.telefono || '').toLowerCase().includes(searchTerm) ||
      (p.medicamento_cronico || '').toLowerCase().includes(searchTerm) ||
      (p.diagnostico || '').toLowerCase().includes(searchTerm)
    );
  }

  if (!list.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="py-8 text-center text-slate-400">
          No hay pacientes crónicos que coincidan con los filtros actuales.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list.map(p => {
    let alertBadge = '';
    let rowBg = '';
    const esAlerta5d = (Number(p.dias_restantes) <= 5 && Number(p.dias_restantes) >= 0);
    if (esAlerta5d) {
      alertBadge = `
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-purple-100 text-purple-900 border-2 border-purple-400 shadow-xs">
          <span>⏰</span> <span>¡Quedan ${p.dias_restantes} días!</span>
        </span>
      `;
      rowBg = 'bg-purple-50/40 border-l-4 border-l-purple-500';
    } else if (p.estado_alerta === 'ALERTA_10_DIAS') {
      alertBadge = `
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-100 text-amber-900 border border-amber-300 animate-pulse">
          <span>⚠️</span> <span>Quedan ${p.dias_restantes} días</span>
        </span>
      `;
      rowBg = 'bg-amber-50/20';
    } else if (p.estado_alerta === 'VENCIDO') {
      alertBadge = `
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black bg-rose-100 text-rose-900 border border-rose-300">
          <span>🚨</span> <span>Agotado hace ${Math.abs(p.dias_restantes)}d</span>
        </span>
      `;
      rowBg = 'bg-rose-50/20';
    } else {
      alertBadge = `
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300">
          <span>✅</span> <span>Vigente (${p.dias_restantes}d)</span>
        </span>
      `;
    }

    return `
      <tr class="hover:bg-slate-50 transition ${rowBg}">
        <td class="py-3 px-3">
          <p class="font-extrabold text-slate-900">${p.nombre_completo}</p>
          <div class="flex items-center gap-2 text-[10px] text-slate-500 font-mono">
            <span>🪪 ${p.cedula_identificacion || 'Sin cédula'}</span>
            <span>•</span>
            <span>📞 ${p.telefono}</span>
          </div>
          ${p.plan_nombre ? `<span class="inline-block mt-0.5 px-2 py-0.2 rounded-full text-[9px] font-bold bg-teal-100 text-teal-800">Plan: ${p.plan_nombre} (${p.plan_descuento}%)</span>` : ''}
        </td>
        <td class="py-3 px-3">
          <span class="px-2 py-0.5 rounded-lg font-bold bg-slate-100 text-slate-700 text-[11px]">
            ${p.diagnostico}
          </span>
        </td>
        <td class="py-3 px-3">
          <p class="font-extrabold text-teal-900">${p.medicamento_cronico}</p>
          <p class="text-[10px] text-slate-500 font-medium">${p.dosis_diaria || '1 dosis diaria'}</p>
        </td>
        <td class="py-3 px-3 text-center">
          <span class="font-mono font-bold text-slate-800">${p.dias_suministro} días</span>
          <p class="text-[10px] text-slate-400">Próx: <b>${p.fecha_proximo_vencimiento_tratamiento || '-'}</b></p>
        </td>
        <td class="py-3 px-3 text-center">
          ${alertBadge}
        </td>
        <td class="py-3 px-3 text-right">
          <div class="inline-flex items-center gap-1.5 flex-wrap justify-end">
            <button
              type="button"
              onclick="openCustomChronicAlertModal(${p.id})"
              class="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] shadow-2xs flex items-center gap-1 transition cursor-pointer"
              title="Redactar y enviar alerta personalizada por WhatsApp a este paciente"
            >
              <span>📨</span> <span>Alerta Personalizada</span>
            </button>
            ${(Number(p.dias_restantes) <= 5 && Number(p.dias_restantes) >= 0) ? `
            <button
              type="button"
              onclick="sendChronic5dWhatsApp(${p.id})"
              class="px-2.5 py-1 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-black text-[11px] shadow flex items-center gap-1 transition cursor-pointer animate-pulse"
              title="Disparar mensaje de WhatsApp de 5 días con oferta de delivery a domicilio"
            >
              <span>🛵</span> <span>Alertar 5d + Delivery</span>
            </button>` : ''}
            <!-- Botón Llamada -->
            <a 
              href="${p.call_link || `tel:${p.telefono}`}" 
              class="px-2 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] border border-slate-300"
              title="Llamar al paciente"
            >
              📞
            </a>
            <!-- Botón Toma de Presión / Glicemia (Atención Farmacéutica) -->
            <button
              type="button"
              onclick="openPharmaCareModalForPatient(${p.id})"
              class="px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-[11px] transition shadow-2xs flex items-center gap-1 cursor-pointer"
              title="Registrar Toma de Presión Arterial o Glicemia para este paciente crónico e imprimir comprobante"
            >
              <span>🩺</span> <span>Presión / Glicemia</span>
            </button>
            <!-- Botón Renovar Despacho 30 Días (1 Clic) -->
            <button 
              type="button" 
              onclick="renewChronicPatient(${p.id})" 
              class="px-2.5 py-1 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 font-extrabold text-[11px] transition shadow-2xs flex items-center gap-1"
              title="Renovar tratamiento por 30 días adicionales tras despacho en mostrador"
            >
              <span>🔄</span> <span>Renovar 30d</span>
            </button>
            <!-- Editar y Eliminar -->
            <button 
              type="button" 
              onclick="editChronicPatient(${p.id})" 
              class="p-1 rounded-lg hover:bg-slate-200 text-slate-600 font-bold text-xs"
              title="Editar"
            >
              ✏️
            </button>
            <button 
              type="button" 
              onclick="deleteChronicPatient(${p.id})" 
              class="p-1 rounded-lg hover:bg-rose-100 text-rose-600 font-bold text-xs"
              title="Dar de baja"
            >
              🗑️
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function renewChronicPatient(patientId) {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);

  if (!confirm('¿Confirma que se le despachó la medicación de este mes y desea renovar el tratamiento por 30 días adicionales?')) {
    return;
  }

  try {
    const res = await fetch('/api/chronic-patients/renew', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: farmaciaId,
        paciente_id: patientId,
        dias_agregados: 30
      })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al renovar');

    showToast('✅ Despacho renovado exitosamente por 30 días. Próxima alerta programada.', 'success');
    loadChronicPatients();
  } catch (err) {
    showToast('Error al renovar: ' + err.message, 'error');
  }
}

async function deleteChronicPatient(patientId) {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);

  if (!confirm('¿Seguro que desea eliminar el seguimiento crónico de este paciente?')) {
    return;
  }

  try {
    const res = await fetch('/api/chronic-patients/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: farmaciaId, paciente_id: patientId })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al eliminar');

    showToast('Paciente removido del seguimiento crónico.', 'info');
    loadChronicPatients();
  } catch (err) {
    showToast('Error al eliminar: ' + err.message, 'error');
  }
}

function openNewChronicPatientModal() {
  document.getElementById('modal-chronic-title').textContent = 'Registrar Paciente Crónico';
  document.getElementById('chronic-form-id').value = '';
  document.getElementById('chronic-form-nombre').value = '';
  document.getElementById('chronic-form-cedula').value = '';
  document.getElementById('chronic-form-telefono').value = '';
  document.getElementById('chronic-form-diagnostico').value = '';
  document.getElementById('chronic-form-medicamento').value = '';
  document.getElementById('chronic-form-dosis').value = '1 tableta al día';
  document.getElementById('chronic-form-dias').value = '30';
  document.getElementById('chronic-form-fecha').value = new Date().toISOString().split('T')[0];
  document.getElementById('chronic-form-notas').value = '';

  // Poblar opciones de planes
  populatePlanSelectInChronicModal();

  const modal = document.getElementById('modal-chronic-patient');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function populatePlanSelectInChronicModal(selectedPlanId = null) {
  const select = document.getElementById('chronic-form-plan');
  if (!select) return;

  const plans = sysState.frequentPlans || [];
  select.innerHTML = '<option value="">Sin plan específico</option>' + plans.map(pl => `
    <option value="${pl.id}" ${selectedPlanId == pl.id ? 'selected' : ''}>
      ${pl.nombre_plan} (${pl.descuento_porcentaje}% Descuento)
    </option>
  `).join('');
}

function editChronicPatient(patientId) {
  const p = sysState.chronicPatients.find(x => x.id === patientId);
  if (!p) return;

  document.getElementById('modal-chronic-title').textContent = 'Editar Paciente Crónico';
  document.getElementById('chronic-form-id').value = p.id;
  document.getElementById('chronic-form-nombre').value = p.nombre_completo || '';
  document.getElementById('chronic-form-cedula').value = p.cedula_identificacion || '';
  document.getElementById('chronic-form-telefono').value = p.telefono || '';
  document.getElementById('chronic-form-diagnostico').value = p.diagnostico || '';
  document.getElementById('chronic-form-medicamento').value = p.medicamento_cronico || '';
  document.getElementById('chronic-form-dosis').value = p.dosis_diaria || '';
  document.getElementById('chronic-form-dias').value = p.dias_suministro || 30;
  document.getElementById('chronic-form-fecha').value = p.fecha_ultima_entrega || new Date().toISOString().split('T')[0];
  document.getElementById('chronic-form-notas').value = p.notas_medicas || '';

  populatePlanSelectInChronicModal(p.plan_frecuente_id);

  const modal = document.getElementById('modal-chronic-patient');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeChronicPatientModal() {
  const modal = document.getElementById('modal-chronic-patient');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

async function handleSaveChronicPatient(e) {
  e.preventDefault();
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);

  const id = document.getElementById('chronic-form-id').value;
  const payload = {
    farmacia_id: farmaciaId,
    id: id ? Number(id) : null,
    nombre_completo: document.getElementById('chronic-form-nombre').value.trim(),
    cedula_identificacion: document.getElementById('chronic-form-cedula').value.trim(),
    telefono: document.getElementById('chronic-form-telefono').value.trim(),
    plan_frecuente_id: document.getElementById('chronic-form-plan').value ? Number(document.getElementById('chronic-form-plan').value) : null,
    diagnostico: document.getElementById('chronic-form-diagnostico').value.trim(),
    medicamento_cronico: document.getElementById('chronic-form-medicamento').value.trim(),
    dosis_diaria: document.getElementById('chronic-form-dosis').value.trim(),
    dias_suministro: Number(document.getElementById('chronic-form-dias').value || 30),
    fecha_ultima_entrega: document.getElementById('chronic-form-fecha').value,
    notas_medicas: document.getElementById('chronic-form-notas').value.trim(),
  };

  try {
    const res = await fetch('/api/chronic-patients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al guardar');

    showToast('✅ Paciente crónico guardado y monitoreo de 10 días programado.', 'success');
    closeChronicPatientModal();
    loadChronicPatients();
  } catch (err) {
    showToast('Error al guardar paciente crónico: ' + err.message, 'error');
  }
}

// 2. PLAN ÚNICO FAMILIA DAVALSI (INSCRITOS DE LA APP + PUNTOS ACUMULADOS)
async function loadFrequentPlans() {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);

  try {
    const res = await fetch(`/api/loyalty/familia-davalsi/members?farmacia_id=${farmaciaId}`);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al cargar inscritos de Familia Davalsi');

    sysState.familiaDavalsiMembers = Array.isArray(data.members) ? data.members : [];
    renderFamiliaDavalsiMembersTable();
  } catch (err) {
    console.error('Error cargando Familia Davalsi:', err);
    showToast('No se pudieron cargar los inscritos de Familia Davalsi: ' + err.message, 'error');
  }
}

function renderFamiliaDavalsiMembersTable(searchQuery = '') {
  const tbody = document.getElementById('plans-table-tbody');
  const totMembersEl = document.getElementById('familia-davalsi-total-members');
  const totPtsEl = document.getElementById('familia-davalsi-total-points');
  if (!tbody) return;

  const all = Array.isArray(sysState.familiaDavalsiMembers) ? sysState.familiaDavalsiMembers : [];
  const totalPts = all.reduce((acc, m) => acc + Number(m.points_balance || 0), 0);
  if (totMembersEl) totMembersEl.textContent = all.length;
  if (totPtsEl) totPtsEl.textContent = `${totalPts.toLocaleString('es-DO')} pts`;

  const q = (searchQuery || document.getElementById('familia-davalsi-search')?.value || '').trim().toLowerCase();
  const list = q
    ? all.filter((m) =>
        `${m.patient_name || ''} ${m.patient_phone || ''} ${m.patient_cedula || ''} ${m.patient_email || ''}`
          .toLowerCase()
          .includes(q)
      )
    : all;

  if (!list.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" class="py-10 text-center text-slate-400 font-semibold">
          ${q ? 'Ningún inscrito coincide con la búsqueda.' : 'Aún no hay pacientes registrados en la App o en Familia Davalsi.'}
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list.map((m) => {
    const pts = Number(m.points_balance || 0);
    const valRd = Number(m.points_value_rd ?? pts);
    const expStr = (m.expires_at || '').slice(0, 16) || '31 Dic 23:59';
    const regStr = (m.enrolled_at || '').replace('T', ' ').slice(0, 16);
    return `
      <tr class="hover:bg-slate-50 transition">
        <td class="py-3 px-3">
          <p class="font-extrabold text-slate-900 text-xs sm:text-sm">${m.patient_name || 'Paciente'}</p>
          ${regStr ? `<p class="text-[10px] text-slate-400">Inscrito: ${regStr}</p>` : ''}
        </td>
        <td class="py-3 px-3">
          <p class="font-mono font-bold text-slate-800">📞 ${m.patient_phone || '-'}</p>
          ${m.patient_email ? `<p class="text-[10px] text-slate-500">✉️ ${m.patient_email}</p>` : ''}
        </td>
        <td class="py-3 px-3 font-mono font-bold text-slate-700">
          ${m.patient_cedula || '<span class="text-slate-400 font-normal">Sin cédula</span>'}
        </td>
        <td class="py-3 px-3">
          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-900 border border-emerald-300">
            🎁 FAMILIA DAVALSI
          </span>
          <p class="text-[10px] text-slate-400 mt-0.5">${m.source || 'App Pacientes'}</p>
        </td>
        <td class="py-3 px-3 text-center">
          <span class="px-3 py-1 rounded-full font-mono font-black text-xs ${pts > 0 ? 'bg-teal-100 text-teal-900 border border-teal-300' : 'bg-slate-100 text-slate-600'}">
            ⭐ ${pts} pts
          </span>
        </td>
        <td class="py-3 px-3 text-center font-mono font-extrabold text-emerald-700">
          RD$ ${valRd.toFixed(2)}
        </td>
        <td class="py-3 px-3 text-center font-mono text-[11px] font-bold text-amber-800">
          ${expStr}
        </td>
      </tr>
    `;
  }).join('');
}

window.renderFamiliaDavalsiMembersTable = renderFamiliaDavalsiMembersTable;

// ALERTA PERSONALIZADA A PACIENTE CRÓNICO (FECHA Y MENSAJE A ELECCIÓN DEL OPERADOR)
function openCustomChronicAlertModal(chronicId = null) {
  const modal = document.getElementById('modal-custom-chronic-alert');
  const sel = document.getElementById('custom-alert-patient-select');
  if (!modal || !sel) return;

  const list = Array.isArray(sysState.chronicPatients) ? sysState.chronicPatients : [];
  sel.innerHTML =
    '<option value="">-- Seleccionar paciente crónico --</option>' +
    list.map((p) => `<option value="${p.id}">${p.nombre_completo} • ${p.medicamento_cronico} (${p.telefono})</option>`).join('');

  if (chronicId) {
    sel.value = String(chronicId);
    onCustomAlertPatientSelected(String(chronicId));
  } else {
    const ph = document.getElementById('custom-alert-phone');
    const dt = document.getElementById('custom-alert-date');
    const msg = document.getElementById('custom-alert-message');
    if (ph) ph.value = '';
    if (dt) dt.value = new Date().toISOString().slice(0, 10);
    if (msg) msg.value = '';
  }

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeCustomChronicAlertModal() {
  const modal = document.getElementById('modal-custom-chronic-alert');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function onCustomAlertPatientSelected(chronicId) {
  const list = Array.isArray(sysState.chronicPatients) ? sysState.chronicPatients : [];
  const p = list.find((x) => String(x.id) === String(chronicId));
  const ph = document.getElementById('custom-alert-phone');
  const dt = document.getElementById('custom-alert-date');
  const msg = document.getElementById('custom-alert-message');
  if (!p) return;
  if (ph) ph.value = p.telefono || '';
  const suggestedDate = (p.fecha_proximo_vencimiento_tratamiento || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
  if (dt) dt.value = suggestedDate;
  const farmName = (sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.nombre) || 'Farmacia Davalsi';
  if (msg) {
    msg.value = `Hola ${p.nombre_completo}, le saludamos de ${farmName}. Le recordamos que su medicamento crónico ${p.medicamento_cronico} (${p.diagnostico}) tiene fecha sugerida de compra para el ${suggestedDate}. ¿Desea que se lo apartemos o enviemos a domicilio?`;
  }
}

function updateCustomAlertMessageDate() {
  const sel = document.getElementById('custom-alert-patient-select');
  const dt = document.getElementById('custom-alert-date');
  const msg = document.getElementById('custom-alert-message');
  if (!dt || !dt.value || !msg) return;
  if (/\d{4}-\d{2}-\d{2}/.test(msg.value)) {
    msg.value = msg.value.replace(/\d{4}-\d{2}-\d{2}/, dt.value);
  } else if (sel && sel.value) {
    onCustomAlertPatientSelected(sel.value);
  }
}

async function submitCustomChronicAlert(event) {
  if (event && event.preventDefault) event.preventDefault();
  const phone = (document.getElementById('custom-alert-phone')?.value || '').trim();
  const message = (document.getElementById('custom-alert-message')?.value || '').trim();
  if (!phone || !message) {
    showToast('Ingresa el teléfono y el mensaje personalizado.', 'error');
    return;
  }
  const digits = phone.replace(/\D/g, '');
  const waDigits = digits.length === 10 ? '1' + digits : digits;
  const waUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(message)}`;

  // Registrar en Historial de WhatsApp del sistema (si hay sesión activa con escritura)
  try {
    const f = sysState.authenticatedPharmacy || { id: 1 };
    await fetch('/api/whatsapp/log-custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: Number(f.id || 1),
        telefono: phone,
        mensaje: message,
        codigo_orden: 'ALERTA-CRONICO',
        destinatario_rol: 'PACIENTE',
      }),
    });
  } catch (e) {}

  window.open(waUrl, '_blank', 'noopener');
  closeCustomChronicAlertModal();
  showToast('💬 Alerta personalizada lista en WhatsApp.', 'success');
}

window.openCustomChronicAlertModal = openCustomChronicAlertModal;
window.closeCustomChronicAlertModal = closeCustomChronicAlertModal;
window.onCustomAlertPatientSelected = onCustomAlertPatientSelected;
window.updateCustomAlertMessageDate = updateCustomAlertMessageDate;
window.submitCustomChronicAlert = submitCustomChronicAlert;

function renderFrequentPlansTable() {
  renderFamiliaDavalsiMembersTable();
}

function openNewPlanModal() {
  document.getElementById('modal-plan-title').textContent = 'Crear Plan de Fidelidad';
  document.getElementById('plan-form-id').value = '';
  document.getElementById('plan-form-nombre').value = '';
  document.getElementById('plan-form-descuento').value = '10';
  document.getElementById('plan-form-puntos').value = '1';
  document.getElementById('plan-form-desc').value = '';

  const modal = document.getElementById('modal-patient-plan');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function editPlan(planId) {
  const pl = sysState.frequentPlans.find(x => x.id === planId);
  if (!pl) return;

  document.getElementById('modal-plan-title').textContent = 'Editar Plan de Fidelidad';
  document.getElementById('plan-form-id').value = pl.id;
  document.getElementById('plan-form-nombre').value = pl.nombre_plan || '';
  document.getElementById('plan-form-descuento').value = pl.descuento_porcentaje || 0;
  document.getElementById('plan-form-puntos').value = pl.puntos_por_cada_100rd || 1;
  document.getElementById('plan-form-desc').value = pl.descripcion || '';

  const modal = document.getElementById('modal-patient-plan');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closePatientPlanModal() {
  const modal = document.getElementById('modal-patient-plan');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

async function handleSavePatientPlan(e) {
  e.preventDefault();
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);

  const id = document.getElementById('plan-form-id').value;
  const payload = {
    farmacia_id: farmaciaId,
    id: id ? Number(id) : null,
    nombre_plan: document.getElementById('plan-form-nombre').value.trim(),
    descuento_porcentaje: parseFloat(document.getElementById('plan-form-descuento').value || 0),
    puntos_por_cada_100rd: parseInt(document.getElementById('plan-form-puntos').value || 1),
    descripcion: document.getElementById('plan-form-desc').value.trim(),
    activo: 1
  };

  try {
    const res = await fetch('/api/frequent-plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al guardar plan');

    showToast('✅ Plan de fidelidad guardado exitosamente.', 'success');
    closePatientPlanModal();
    loadFrequentPlans();
  } catch (err) {
    showToast('Error al guardar plan: ' + err.message, 'error');
  }
}

async function deletePlan(planId) {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);

  if (!confirm('¿Seguro que desea eliminar este plan de fidelidad?')) return;

  try {
    const res = await fetch('/api/frequent-plans/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: farmaciaId, plan_id: planId })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al eliminar');

    showToast('Plan eliminado.', 'info');
    loadFrequentPlans();
  } catch (err) {
    showToast('Error al eliminar: ' + err.message, 'error');
  }
}

// 3. POS CHECKOUT: BUSCADOR DE PACIENTE FRECUENTE & BONIFICACIÓN OPCIONAL
async function handlePosPatientSearch(query) {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);
  const dropdown = document.getElementById('pos-patient-search-results');
  if (!dropdown) return;

  const q = (query || '').trim();
  if (q.length < 2) {
    dropdown.classList.add('hidden');
    dropdown.innerHTML = '';
    return;
  }

  try {
    const res = await fetch(`/api/patient/search-checkout?farmacia_id=${farmaciaId}&q=${encodeURIComponent(q)}`);
    const data = await res.json();
    const results = data.results || [];

    if (!results.length) {
      dropdown.innerHTML = `<div class="p-3 text-slate-400 text-xs">No se encontró ningún paciente con '${q}'.</div>`;
      dropdown.classList.remove('hidden');
      return;
    }

    dropdown.innerHTML = results.map(p => `
      <div 
        onclick='selectPosPatient(${JSON.stringify(p)})' 
        class="p-2.5 hover:bg-teal-50 cursor-pointer flex items-center justify-between transition"
      >
        <div>
          <p class="font-bold text-slate-900">${p.nombre}</p>
          <p class="text-[10px] text-slate-400">Tel: ${p.telefono} • Céd: ${p.cedula || 'N/A'}</p>
        </div>
        <div class="text-right">
          ${p.plan_nombre ? `
            <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-teal-100 text-teal-800">
              ${p.plan_nombre} (${p.plan_descuento_porcentaje}%)
            </span>
          ` : `
            <span class="text-[10px] text-slate-400">Sin plan</span>
          `}
          <p class="text-[9px] font-mono text-purple-700 font-bold">${p.puntos_fidelidad || 0} pts</p>
        </div>
      </div>
    `).join('');
    dropdown.classList.remove('hidden');
  } catch (err) {
    console.error('Error buscando paciente para POS:', err);
  }
}

function selectPosPatient(patient) {
  sysState.posSelectedPatient = patient;
  sysState.posApplyBonus = true;

  // Llenar datos de cliente en formulario POS
  const clientNameInp = document.getElementById('pos-client-name');
  const clientPhoneInp = document.getElementById('pos-client-phone');
  const clientCedulaInp = document.getElementById('pos-client-cedula');
  if (clientNameInp) clientNameInp.value = patient.nombre;
  if (clientPhoneInp) clientPhoneInp.value = patient.telefono;
  if (clientCedulaInp && patient.cedula) {
    clientCedulaInp.value = patient.cedula;
    checkPosPatientAllergies(patient.cedula);
  }

  // Actualizar UI de Fidelización
  const searchInp = document.getElementById('pos-patient-search');
  if (searchInp) searchInp.value = `${patient.nombre} (${patient.telefono})`;

  const dropdown = document.getElementById('pos-patient-search-results');
  if (dropdown) {
    dropdown.classList.add('hidden');
    dropdown.innerHTML = '';
  }

  const btnClear = document.getElementById('pos-btn-clear-patient');
  if (btnClear) btnClear.classList.remove('hidden');

  const badgePlan = document.getElementById('pos-patient-plan-badge');
  const bonusContainer = document.getElementById('pos-plan-bonus-container');
  const bonusPctLabel = document.getElementById('pos-bonus-pct-label');
  const bonusCheck = document.getElementById('pos-apply-bonus-check');

  if (patient.plan_descuento_porcentaje > 0) {
    if (badgePlan) {
      badgePlan.textContent = `${patient.plan_nombre || 'Plan Frecuente'} (${patient.plan_descuento_porcentaje}%)`;
      badgePlan.classList.remove('hidden');
    }
    if (bonusContainer) bonusContainer.classList.remove('hidden');
    if (bonusPctLabel) bonusPctLabel.textContent = `${patient.plan_descuento_porcentaje}%`;
    if (bonusCheck) bonusCheck.checked = true;
  } else {
    if (badgePlan) {
      badgePlan.textContent = `Registrado (${patient.puntos_fidelidad || 0} pts)`;
      badgePlan.classList.remove('hidden');
    }
    if (bonusContainer) bonusContainer.classList.add('hidden');
  }

  renderPosCart();
  showToast(`👤 Paciente '${patient.nombre}' seleccionado en mostrador.`, 'info');
}

function clearSelectedPosPatient() {
  sysState.posSelectedPatient = null;
  sysState.posApplyBonus = true;

  const searchInp = document.getElementById('pos-patient-search');
  if (searchInp) searchInp.value = '';

  const btnClear = document.getElementById('pos-btn-clear-patient');
  if (btnClear) btnClear.classList.add('hidden');

  const badgePlan = document.getElementById('pos-patient-plan-badge');
  if (badgePlan) badgePlan.classList.add('hidden');

  const bonusContainer = document.getElementById('pos-plan-bonus-container');
  if (bonusContainer) bonusContainer.classList.add('hidden');

  const clientNameInp = document.getElementById('pos-client-name');
  const clientPhoneInp = document.getElementById('pos-client-phone');
  if (clientNameInp) clientNameInp.value = 'Cliente de Mostrador';
  if (clientPhoneInp) clientPhoneInp.value = '';

  renderPosCart();
}

function togglePosBonusApplication() {
  const check = document.getElementById('pos-apply-bonus-check');
  sysState.posApplyBonus = check ? check.checked : false;
  renderPosCart();
}

// 4. MODAL DE ALERTA DE DUPLICIDAD CLÍNICA
function checkCartDuplicity(productToAdd) {
  if (!productToAdd || !sysState.posCart || !sysState.posCart.length) return null;

  const paNew = (productToAdd.principio_activo || '').trim().toLowerCase();
  const catNew = (productToAdd.categoria || '').trim().toLowerCase();

  for (const item of sysState.posCart) {
    const existingP = item.product;
    if (existingP.id === productToAdd.id) continue;

    const paExist = (existingP.principio_activo || '').trim().toLowerCase();
    const catExist = (existingP.categoria || '').trim().toLowerCase();

    // 1. Mismo Principio Activo
    if (paNew && paExist && (paNew === paExist || paNew.includes(paExist) || paExist.includes(paNew))) {
      return {
        tipo: 'PRINCIPIO_ACTIVO',
        itemExistente: existingP,
        principio: productToAdd.principio_activo
      };
    }

    // 2. Misma familia terapéutica de alto riesgo de sobredosis (ej. AINEs, Antihipertensivos)
    const familiasAlerta = ['antiinflamatorio', 'aine', 'antihipertensivo', 'hipolipemiante', 'antibiotico'];
    if (catNew && catExist && catNew === catExist && familiasAlerta.some(f => catNew.includes(f))) {
      return {
        tipo: 'FAMILIA_TERAPEUTICA',
        itemExistente: existingP,
        familia: productToAdd.categoria
      };
    }
  }

  return null;
}

function showDuplicityWarningModal(existingProduct, newProduct, presentation) {
  const modal = document.getElementById('modal-duplicity-warning');
  const textEl = document.getElementById('duplicity-explanation-text');
  const currItem = document.getElementById('duplicity-current-item');
  const currPa = document.getElementById('duplicity-current-pa');
  const newItem = document.getElementById('duplicity-new-item');
  const newPa = document.getElementById('duplicity-new-pa');
  const confirmBtn = document.getElementById('duplicity-confirm-btn');

  if (currItem) currItem.textContent = existingProduct.nombre_comercial;
  if (currPa) currPa.textContent = `Principio: ${existingProduct.principio_activo || 'N/A'}`;
  if (newItem) newItem.textContent = newProduct.nombre_comercial;
  if (newPa) newPa.textContent = `Principio: ${newProduct.principio_activo || 'N/A'}`;

  if (textEl) {
    textEl.innerHTML = `
      El ticket ya incluye <b>${existingProduct.nombre_comercial}</b> y está agregando <b>${newProduct.nombre_comercial}</b> con el mismo principio activo (<i>${newProduct.principio_activo || existingProduct.principio_activo}</i>).
      <br><br>
      <b>Riesgo:</b> Posible duplicidad farmacológica o sobremedicación del paciente.
    `;
  }

  if (confirmBtn) {
    confirmBtn.onclick = () => {
      closeDuplicityModal();
      addPosItemDirect(newProduct.id, presentation, true);
    };
  }

  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeDuplicityModal() {
  const modal = document.getElementById('modal-duplicity-warning');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

// 5. MODAL DE SUSTITUCIÓN INTELIGENTE Y BIOEQUIVALENTES
async function openSubstituteModal(productId, productName, activeIngredient) {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);

  const modal = document.getElementById('modal-substitutes');
  const origName = document.getElementById('sub-orig-name');
  const origPa = document.getElementById('sub-orig-pa');
  const origPrice = document.getElementById('sub-orig-price');
  const listContainer = document.getElementById('substitutes-list-container');
  const countBadge = document.getElementById('sub-count-badge');

  const p = sysState.products.find(x => x.id === productId);
  if (origName) origName.textContent = productName || (p ? p.nombre_comercial : 'Medicamento');
  if (origPa) origPa.textContent = `Principio Activo: ${activeIngredient || (p ? p.principio_activo : 'No especificado')}`;
  if (origPrice && p) origPrice.textContent = formatRD(p.precio_base);

  if (listContainer) {
    listContainer.innerHTML = '<p class="text-center py-6 text-slate-400">Buscando bioequivalentes con stock...</p>';
  }

  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }

  try {
    const res = await fetch(`/api/products/substitutes?farmacia_id=${farmaciaId}&producto_id=${productId}&q=${encodeURIComponent(activeIngredient || '')}`);
    const data = await res.json();
    const subs = data.substitutes || [];

    if (countBadge) countBadge.textContent = `${subs.length} encontrados`;

    if (!subs.length) {
      if (listContainer) {
        listContainer.innerHTML = `
          <div class="p-6 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
            <p class="text-base">🔍</p>
            <p class="font-bold text-xs mt-1">No se encontraron alternativas en inventario actual.</p>
            <p class="text-[11px] text-slate-400 mt-0.5">Actualmente no hay otros medicamentos con el principio activo '${activeIngredient || 'este medicamento'}'.</p>
          </div>
        `;
      }
      return;
    }

    if (listContainer) {
      listContainer.innerHTML = subs.map(s => {
        let ahorroHtml = '';
        if (s.es_mas_barato) {
          ahorroHtml = `
            <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
              🎉 Ahorro de ${formatRD(s.ahorro_rd)} (${s.porcentaje_ahorro}%)
            </span>
          `;
        } else if (s.precio_rd === (p ? p.precio_base : s.precio_rd)) {
          ahorroHtml = `<span class="text-[10px] text-slate-500 font-bold">Mismo precio</span>`;
        } else {
          ahorroHtml = `<span class="text-[10px] text-slate-400">Opción premium</span>`;
        }

        return `
          <div class="p-3 bg-white rounded-2xl border border-slate-200 hover:border-teal-400 transition flex items-center justify-between gap-3 shadow-2xs">
            <div class="space-y-0.5">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-extrabold text-slate-900">${s.nombre_comercial}</span>
                <span class="text-[10px] px-1.5 py-0.2 rounded font-bold ${s.es_generico ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700'}">
                  ${s.es_generico ? 'Genérico Bioequivalente' : 'Marca Alternativa'}
                </span>
                ${ahorroHtml}
              </div>
              <p class="text-[10px] text-slate-500">
                Principio: <span class="font-bold text-teal-700">${s.principio_activo}</span> • Concentración: ${s.concentracion || 'Estándar'}
              </p>
              <p class="text-[10px] font-mono font-bold ${s.stock_unidades > 0 ? 'text-emerald-700' : 'text-rose-600'}">
                Stock: ${s.stock_unidades} unidades disponibles
              </p>
            </div>
            <div class="text-right flex flex-col items-end gap-1.5 flex-shrink-0">
              <span class="font-mono font-black text-slate-900 text-sm">${formatRD(s.precio_rd)}</span>
              <div class="flex items-center gap-1">
                <button 
                  type="button" 
                  onclick="applyCartSubstitution(${productId}, ${s.id})" 
                  class="px-2.5 py-1 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-[11px] shadow-2xs transition"
                  title="Reemplazar el medicamento actual en el carrito por este sustituto"
                >
                  🔄 Sustituir
                </button>
                <button 
                  type="button" 
                  onclick="addPosItemDirect(${s.id}, 'UNIDAD')" 
                  class="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] border border-slate-300"
                  title="Añadir también este producto al carrito"
                >
                  ➕ Agregar
                </button>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

  } catch (err) {
    if (listContainer) {
      listContainer.innerHTML = `<p class="text-rose-600 text-center py-4">Error al buscar alternativas: ${err.message}</p>`;
    }
  }
}

function applyCartSubstitution(oldProductId, newProductId) {
  // Buscar si el producto anterior estaba en el carrito
  const oldIndex = sysState.posCart.findIndex(i => i.product.id === oldProductId);
  let pres = 'UNIDAD';
  let qty = 1;

  if (oldIndex !== -1) {
    pres = sysState.posCart[oldIndex].presentacion;
    qty = sysState.posCart[oldIndex].cantidad;
    sysState.posCart.splice(oldIndex, 1);
  }

  // Agregar el nuevo producto
  const newProduct = sysState.products.find(p => p.id === newProductId);
  if (newProduct) {
    sysState.posCart.push({
      product: newProduct,
      presentacion: pres,
      cantidad: qty
    });
    showToast(`🔄 Sustitución aplicada: Ahora despachando '${newProduct.nombre_comercial}'.`, 'success');
  }

  closeSubstitutesModal();
  renderPosCart();
}

function closeSubstitutesModal() {
  const modal = document.getElementById('modal-substitutes');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

// 6. HELPER PARA FILTRAR MEDICAMENTOS SIN SALIDA (≤ 50 unidades/mes)
function filterSlowMovingProducts() {
  switchSysTab('inventario');
  closeAllSysDropdowns();
  setInventoryFilterPill('SIN_SALIDA');
  showToast('Mostrando productos de baja rotación / sin salida real (≤ 50 unidades/mes). Los medicamentos de uso crónico mensual están protegidos y excluidos de esta alerta.', 'info');
}

function filterChronicMonthlyProducts() {
  switchSysTab('inventario');
  closeAllSysDropdowns();
  setInventoryFilterPill('CRONICOS');
  showToast('Mostrando medicamentos de uso crónico con demanda mensual programada por pacientes.', 'info');
}

window.filterSlowMovingProducts = filterSlowMovingProducts;
window.filterChronicMonthlyProducts = filterChronicMonthlyProducts;

function closePosTicketModal() {
  const m = document.getElementById('pos-ticket-modal');
  if (m) {
    m.classList.add('hidden');
    m.classList.remove('flex');
  }
}


/* =========================================================================
   SISTEMA POS: KITS ALIVIO EN 1 CLIC — OFERTAS SEMANALES Y DESPACHO FÍSICO
   ========================================================================= */
function escapeJsQuotes(str) {
  return String(str || '').replace(/'/g, "\'").replace(/"/g, '&quot;');
}

let activePosKitModalData = null;
let kitBuilderItemsState = [];

async function loadPromotionalKits(fid) {
  try {
    const id = fid || (sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1);
    const res = await fetch(`/api/promotional-kits?farmacia_id=${id}`);
    const data = await res.json();
    if (data.ok) {
      sysState.promotionalKits = data.kits || [];
      renderPosQuickKits();
      renderKitsManagementView();
    }
  } catch (err) {
    console.error('Error al cargar kits en FarmaSys POS:', err);
  }
}

function renderPosQuickKits() {
  const container = document.getElementById('pos-quick-kits-container');
  if (!container) return;

  const kits = sysState.promotionalKits || [];
  if (!kits.length) {
    container.innerHTML = `<span class="text-[11px] text-slate-400 italic">No hay kits armados aún.</span>`;
    return;
  }

  container.innerHTML = kits.map(k => {
    const isAvail = k.disponible !== false && (k.kits_disponibles == null || k.kits_disponibles > 0);
    const hasOffer = Number(k.ahorro_monto || 0) > 0;
    return `
      <button
        type="button"
        onclick="openPosKitDetailModal('${k.id}')"
        class="px-2.5 py-1.5 rounded-xl border text-xs font-black transition flex items-center gap-1.5 shadow-2xs cursor-pointer ${
          isAvail
            ? 'bg-white hover:bg-amber-50 border-amber-300 text-slate-900 hover:border-amber-400'
            : 'bg-slate-100 border-slate-300 text-slate-400 opacity-60'
        }"
        title="Ver medicamentos existentes que componen el kit, su precio por unidad solicitada y definir oferta del vendedor"
      >
        <span>${k.icono || '⚡'}</span>
        <span>${k.nombre_kit}</span>
        <span class="px-1.5 py-0.2 rounded-full font-black text-[10px] ${hasOffer ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-slate-950'}">${formatRD(k.precio_oferta_kit)}</span>
      </button>
    `;
  }).join('');
}

function openPosKitDetailModal(kitId) {
  const kit = (sysState.promotionalKits || []).find(k => String(k.id) === String(kitId) || k.codigo_kit === kitId);
  if (!kit) {
    showToast('Kit no encontrado', 'error');
    return;
  }
  activePosKitModalData = { ...kit, sellerCustomPrice: Number(kit.precio_oferta_kit || kit.precio_regular_total || 0) };

  document.getElementById('modal-pos-kit-title').textContent = kit.nombre_kit;
  document.getElementById('modal-pos-kit-icon').textContent = kit.icono || '⚡';
  document.getElementById('modal-pos-kit-tag').textContent = (kit.ahorro_monto > 0) ? 'OFERTA DEL VENDEDOR ⚡' : 'PRECIO POR UNIDAD SOLICITADA ⚡';
  document.getElementById('modal-pos-kit-desc').textContent = kit.descripcion || kit.lema || '';

  const availEl = document.getElementById('modal-pos-kit-avail');
  const isAvail = kit.disponible !== false && (kit.kits_disponibles == null || kit.kits_disponibles > 0);
  if (isAvail) {
    availEl.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500 text-white';
    availEl.textContent = `Disponible (${kit.kits_disponibles} kits armables)`;
  } else {
    availEl.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500 text-white';
    availEl.textContent = 'Sin Stock Completo';
  }

  const tbody = document.getElementById('modal-pos-kit-table-body');
  if (tbody) {
    tbody.innerHTML = (kit.items || []).map(comp => {
      const pProd = (sysState.products || []).find(p => p.id === comp.producto_id || p.codigo_barras === comp.codigo_barras);
      const stockDisp = pProd ? (pProd.inventario ? pProd.inventario.stock_total_unidades : pProd.stock_total_unidades) : (comp.stock_actual_unidades != null ? comp.stock_actual_unidades : '-');
      const subtotalComp = comp.precio_unitario * comp.cantidad;
      const unitLabel = comp.unidad_minima_nombre || comp.presentacion || 'UNIDAD';

      return `
        <tr class="hover:bg-amber-50/30">
          <td class="py-2 px-3">
            <div class="flex items-center gap-1.5 font-bold text-slate-900">
              <span>${comp.icono || '💊'}</span>
              <span>${comp.nombre_comercial}</span>
            </div>
            <p class="text-[10px] text-slate-500 font-mono">${comp.principio_activo || ''}</p>
          </td>
          <td class="py-2 px-2 text-center font-bold text-slate-700">
            ${unitLabel}
          </td>
          <td class="py-2 px-2 text-center font-black text-slate-900">
            ${comp.cantidad}
          </td>
          <td class="py-2 px-2 text-center font-mono font-bold ${Number(stockDisp) > 10 ? 'text-teal-700' : 'text-rose-600'}">
            ${stockDisp} unid.
          </td>
          <td class="py-2 px-3 text-right font-mono text-slate-600">
            RD$ ${Number(comp.precio_unitario).toFixed(2)}
          </td>
          <td class="py-2 px-3 text-right font-mono font-black text-slate-900">
            RD$ ${Number(subtotalComp).toFixed(2)}
          </td>
        </tr>
      `;
    }).join('');
  }

  document.getElementById('modal-pos-kit-reg-price').textContent = formatRD(kit.precio_regular_total);
  const sellerInp = document.getElementById('modal-pos-kit-seller-price-input');
  if (sellerInp) {
    sellerInp.value = Number(kit.precio_oferta_kit || kit.precio_regular_total).toFixed(2);
  }
  handlePosKitSellerPriceChange(kit.precio_oferta_kit || kit.precio_regular_total);

  const btnAdd = document.getElementById('btn-modal-add-kit-to-pos');
  if (btnAdd) {
    btnAdd.disabled = !isAvail;
    if (!isAvail) {
      btnAdd.className = 'px-5 py-2.5 rounded-xl bg-slate-200 text-slate-400 font-bold text-xs cursor-not-allowed';
    } else {
      btnAdd.className = 'px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow-lg transition flex items-center gap-2 cursor-pointer transform active:scale-95';
    }
  }

  const modal = document.getElementById('modal-pos-kit-detail');
  if (modal) {
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
  }
}

function handlePosKitSellerPriceChange(val) {
  if (!activePosKitModalData) return;
  const reg = Number(activePosKitModalData.precio_regular_total || 0);
  let finalPrice = parseFloat(val);
  if (isNaN(finalPrice) || finalPrice <= 0) {
    finalPrice = reg;
  }
  activePosKitModalData.sellerCustomPrice = finalPrice;

  const offerEl = document.getElementById('modal-pos-kit-offer-price');
  const savEl = document.getElementById('modal-pos-kit-savings');
  if (offerEl) offerEl.textContent = formatRD(finalPrice);

  if (savEl) {
    const diff = Math.max(0, reg - finalPrice);
    if (diff > 0.01) {
      const pct = reg > 0 ? ((diff / reg) * 100).toFixed(1) : '0.0';
      savEl.className = 'px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-black';
      savEl.textContent = `¡Oferta aplicada por vendedor: -${formatRD(diff)} (-${pct}%)!`;
    } else {
      savEl.className = 'px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-300 font-bold';
      savEl.textContent = 'Precio exacto por unidad de lo solicitado (Sin descuento)';
    }
  }
}

function applyPosKitSellerQuickDiscount(pct) {
  if (!activePosKitModalData) return;
  const reg = Number(activePosKitModalData.precio_regular_total || 0);
  const newPrice = Number((reg * (1 - Number(pct) / 100)).toFixed(2));
  const sellerInp = document.getElementById('modal-pos-kit-seller-price-input');
  if (sellerInp) sellerInp.value = newPrice.toFixed(2);
  handlePosKitSellerPriceChange(newPrice);
}

function closePosKitDetailModal() {
  const modal = document.getElementById('modal-pos-kit-detail');
  if (modal) {
    modal.classList.add('hidden');
    modal.style.display = 'none';
  }
  activePosKitModalData = null;
}

function executeAddKitFromModal() {
  if (!activePosKitModalData) return;
  const sellerInp = document.getElementById('modal-pos-kit-seller-price-input');
  const customPrice = sellerInp ? parseFloat(sellerInp.value) : activePosKitModalData.sellerCustomPrice;
  addKitToPosCart(activePosKitModalData.id, customPrice);
  closePosKitDetailModal();
}

function addKitToPosCart(kitId, sellerPriceOverride = null) {
  const kit = (sysState.promotionalKits || []).find(k => String(k.id) === String(kitId) || k.codigo_kit === kitId);
  if (!kit) {
    showToast('Kit no encontrado', 'error');
    return;
  }

  const chosenPrice = (sellerPriceOverride != null && !isNaN(sellerPriceOverride) && Number(sellerPriceOverride) > 0)
    ? Number(sellerPriceOverride)
    : Number(kit.precio_oferta_kit || kit.precio_regular_total);
  const ahorro = Math.max(0, Number(kit.precio_regular_total) - chosenPrice);

  const existing = sysState.posCart.find(i => i.is_kit && (String(i.kit_id) === String(kit.id) || i.codigo_kit === kit.codigo_kit));
  if (existing) {
    existing.cantidad += 1;
    existing.unit_price = chosenPrice;
    existing.ahorro_monto = ahorro;
  } else {
    sysState.posCart.push({
      is_kit: true,
      es_kit: true,
      kit_id: kit.id,
      codigo_kit: kit.codigo_kit,
      nombre_comercial: kit.nombre_kit,
      product: {
        id: 0,
        nombre_comercial: `[KIT] ${kit.nombre_kit}`,
        principio_activo: 'Kit por Unidad Solicitada',
        precio_base: chosenPrice,
        precios_presentacion: { KIT: chosenPrice },
        unidad_minima_nombre: 'Kit',
        inventario: { stock_total_unidades: kit.kits_disponibles || 50 }
      },
      presentacion: 'KIT',
      cantidad: 1,
      unit_price: chosenPrice,
      subtotal: chosenPrice,
      items: kit.items,
      precio_regular_total: kit.precio_regular_total,
      ahorro_monto: ahorro
    });
  }

  renderPosCart();
  showToast(`⚡ ${kit.nombre_kit} cargado al mostrador (${formatRD(chosenPrice)})`);
}

function renderKitsManagementView() {
  const container = document.getElementById('kits-management-grid');
  if (!container) return;

  const kits = sysState.promotionalKits || [];
  if (!kits.length) {
    container.innerHTML = `<div class="col-span-full p-8 text-center text-slate-500 bg-white rounded-3xl border border-slate-200">No hay kits registrados en el sistema.</div>`;
    return;
  }

  container.innerHTML = kits.map(kit => {
    const isAvail = kit.disponible !== false && (kit.kits_disponibles == null || kit.kits_disponibles > 0);
    const hasOffer = Number(kit.ahorro_monto || 0) > 0;
    const compsList = (kit.items || []).map(c => `
      <div class="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl bg-slate-50 border border-slate-200">
        <div class="flex items-center gap-2">
          <span>${c.icono || '💊'}</span>
          <span class="font-bold text-slate-800">${c.cantidad}x ${c.unidad_minima_nombre || c.presentacion} <strong>${c.nombre_comercial}</strong></span>
        </div>
        <div class="text-right">
          <span class="text-slate-700 font-mono font-bold">RD$ ${Number(c.precio_unitario * c.cantidad).toFixed(2)}</span>
          <span class="text-[10px] text-teal-700 block font-semibold">Stock: ${c.stock_actual_unidades != null ? c.stock_actual_unidades : '-'}u</span>
        </div>
      </div>
    `).join('');

    return `
      <div class="bg-white rounded-3xl p-5 border-2 ${isAvail ? 'border-amber-300' : 'border-slate-200'} shadow-sm space-y-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="text-3xl">${kit.icono || '⚡'}</span>
            <div>
              <div class="flex items-center gap-1.5">
                <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500 text-slate-950">${hasOffer ? 'OFERTA DEL VENDEDOR ⚡' : 'PRECIO POR UNIDAD ⚡'}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isAvail ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">
                  ${isAvail ? `● ${kit.kits_disponibles} kits armables` : '● Stock insuficiente'}
                </span>
              </div>
              <h3 class="text-base font-black text-slate-900 mt-1">${kit.nombre_kit}</h3>
            </div>
          </div>
          <div class="text-right">
            <span class="text-[10px] font-extrabold uppercase text-slate-400 block">Precio por Unidad: ${formatRD(kit.precio_regular_total)}</span>
            <span class="text-xl font-black text-teal-700">${formatRD(kit.precio_oferta_kit)}</span>
            <span class="text-[10px] ${hasOffer ? 'text-emerald-700 font-bold' : 'text-slate-400'} block">
              ${hasOffer ? `Oferta activa (-${formatRD(kit.ahorro_monto)})` : 'Sin oferta (Precio exacto)'}
            </span>
          </div>
        </div>

        <p class="text-xs text-slate-600 leading-relaxed font-medium">${kit.descripcion}</p>

        <div class="space-y-1.5 p-3 rounded-2xl bg-amber-50/50 border border-amber-200">
          <p class="text-[11px] font-black uppercase text-amber-900 mb-1">📦 Medicamentos existentes que componen el kit (Por Unidad):</p>
          ${compsList}
        </div>

        <!-- Control rápido para que el vendedor defina la oferta a su decisión -->
        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span class="text-[10px] font-black uppercase text-slate-700 block">🏷️ Oferta a decisión del vendedor:</span>
            <span class="text-[10px] text-slate-500">Precio base por unidad: <b>${formatRD(kit.precio_regular_total)}</b></span>
          </div>
          <div class="flex items-center gap-1.5">
            <input
              id="admin-kit-offer-inp-${kit.id}"
              type="number"
              step="0.01"
              value="${Number(kit.precio_oferta_kit).toFixed(2)}"
              class="w-24 px-2 py-1 rounded-lg border border-slate-300 bg-white font-mono font-bold text-xs text-right"
            />
            <button
              type="button"
              onclick="saveSellerQuickKitOffer(${kit.id})"
              class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] cursor-pointer"
            >
              Guardar Precio
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onclick="openKitBuilderModal(${kit.id})"
            class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
          >
            ✏️ Editar Medicamentos del Kit
          </button>
          <button
            type="button"
            onclick="openPosKitDetailModal('${kit.id}'); switchSysTab('pos');"
            ${!isAvail ? 'disabled' : ''}
            class="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold text-xs transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <span>➕</span> <span>Despachar en POS</span>
          </button>
        </div>
      </div>
    `;
  }).join('');
}

async function saveSellerQuickKitOffer(kitId) {
  const kit = (sysState.promotionalKits || []).find(k => Number(k.id) === Number(kitId));
  if (!kit) return;
  const inp = document.getElementById(`admin-kit-offer-inp-${kitId}`);
  const val = inp ? parseFloat(inp.value) : kit.precio_regular_total;
  const f = sysState.authenticatedPharmacy || { id: 1 };

  try {
    const res = await fetch('/api/promotional-kits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: Number(f.id || 1),
        id: kit.id,
        codigo_kit: kit.codigo_kit,
        nombre_kit: kit.nombre_kit,
        lema: kit.lema,
        descripcion: kit.descripcion,
        categoria: kit.categoria,
        icono: kit.icono,
        precio_regular_total: kit.precio_regular_total,
        precio_oferta_kit: val,
        oferta_vendedor_activa: val < kit.precio_regular_total ? 1 : 0,
        items: kit.items
      })
    });
    const data = await res.json();
    if (data.ok) {
      showToast('✅ Precio / Oferta del vendedor actualizada en el Kit.');
      await loadPromotionalKits(f.id);
    }
  } catch (e) {
    showToast('Error al actualizar oferta del kit', 'error');
  }
}

/* =========================================================================
   CONSTRUCTOR DE KITS CON MEDICAMENTOS EXISTENTES EN INVENTARIO
   ========================================================================= */

function openKitBuilderModal(editKitId = null) {
  const select = document.getElementById('kit-builder-prod-select');
  if (select) {
    const prods = sysState.products || [];
    select.innerHTML = prods.map(p => `
      <option value="${p.id}">
        ${p.nombre_comercial} — RD$ ${Number(p.precio_base).toFixed(2)} / ${p.unidad_minima_nombre || 'Unidad'} (Stock: ${p.inventario?.stock_total_unidades || 0}u)
      </option>
    `).join('');
  }

  if (editKitId) {
    const kit = (sysState.promotionalKits || []).find(k => Number(k.id) === Number(editKitId));
    if (kit) {
      document.getElementById('kit-builder-id').value = kit.id;
      document.getElementById('kit-builder-name').value = kit.nombre_kit;
      document.getElementById('kit-builder-icon').value = kit.icono || '⚡';
      document.getElementById('kit-builder-cat').value = kit.categoria || 'Alivio en 1 Clic';
      document.getElementById('kit-builder-desc').value = kit.descripcion || kit.lema || '';
      kitBuilderItemsState = (kit.items || []).map(it => ({
        producto_id: it.producto_id,
        codigo_barras: it.codigo_barras,
        nombre_comercial: it.nombre_comercial,
        presentacion: 'UNIDAD',
        cantidad: Number(it.cantidad || 1),
        precio_unitario: Number(it.precio_unitario || 0),
        icono: it.icono || '💊'
      }));
      const offerInp = document.getElementById('kit-builder-seller-offer');
      if (offerInp) {
        offerInp.value = (kit.ahorro_monto > 0) ? Number(kit.precio_oferta_kit).toFixed(2) : '';
      }
    }
  } else {
    document.getElementById('kit-builder-id').value = '';
    document.getElementById('kit-builder-name').value = '';
    document.getElementById('kit-builder-icon').value = '🤧';
    document.getElementById('kit-builder-cat').value = 'Alivio en 1 Clic';
    document.getElementById('kit-builder-desc').value = '';
    document.getElementById('kit-builder-seller-offer').value = '';
    kitBuilderItemsState = [];
  }

  renderKitBuilderItems();
  showModal('modal-kit-builder');
}

function closeKitBuilderModal() {
  hideModal('modal-kit-builder');
}

function addProductToKitBuilder() {
  const select = document.getElementById('kit-builder-prod-select');
  const qtyInp = document.getElementById('kit-builder-prod-qty');
  if (!select || !select.value) return;
  const pid = Number(select.value);
  const qty = Math.max(1, parseInt(qtyInp?.value || '1', 10));
  const prod = (sysState.products || []).find(p => Number(p.id) === pid);
  if (!prod) return;

  const existing = kitBuilderItemsState.find(i => Number(i.producto_id) === pid);
  if (existing) {
    existing.cantidad += qty;
  } else {
    kitBuilderItemsState.push({
      producto_id: prod.id,
      codigo_barras: prod.codigo_barras || '',
      nombre_comercial: prod.nombre_comercial,
      presentacion: 'UNIDAD',
      cantidad: qty,
      precio_unitario: Number(prod.precio_base || 0),
      icono: '💊'
    });
  }
  renderKitBuilderItems();
}

function removeProductFromKitBuilder(idx) {
  kitBuilderItemsState.splice(idx, 1);
  renderKitBuilderItems();
}

function renderKitBuilderItems() {
  const tbody = document.getElementById('kit-builder-items-tbody');
  const sumEl = document.getElementById('kit-builder-unit-sum-display');
  if (!tbody) return;

  if (!kitBuilderItemsState.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="py-4 text-center text-slate-400">Seleccione medicamentos existentes arriba para armar el kit.</td></tr>`;
    if (sumEl) sumEl.textContent = 'RD$ 0.00';
    return;
  }

  let totalSum = 0;
  tbody.innerHTML = kitBuilderItemsState.map((it, idx) => {
    const sub = it.precio_unitario * it.cantidad;
    totalSum += sub;
    return `
      <tr>
        <td class="py-2 px-3 font-bold text-slate-900">${it.nombre_comercial}</td>
        <td class="py-2 px-2 text-center font-mono font-black">${it.cantidad} unid.</td>
        <td class="py-2 px-3 text-right font-mono">RD$ ${Number(it.precio_unitario).toFixed(2)}</td>
        <td class="py-2 px-3 text-right font-mono font-bold text-teal-800">RD$ ${Number(sub).toFixed(2)}</td>
        <td class="py-2 px-2 text-center">
          <button type="button" onclick="removeProductFromKitBuilder(${idx})" class="text-rose-600 font-black cursor-pointer">✕</button>
        </td>
      </tr>
    `;
  }).join('');

  if (sumEl) sumEl.textContent = formatRD(totalSum);
}

async function submitKitBuilderForm(e) {
  e.preventDefault();
  if (!kitBuilderItemsState.length) {
    showToast('Añada al menos un medicamento existente al kit.', 'error');
    return;
  }
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const kitId = document.getElementById('kit-builder-id').value;
  const nombre = document.getElementById('kit-builder-name').value.trim();
  const icono = document.getElementById('kit-builder-icon').value.trim() || '⚡';
  const cat = document.getElementById('kit-builder-cat').value.trim() || 'Alivio en 1 Clic';
  const desc = document.getElementById('kit-builder-desc').value.trim() || kitBuilderItemsState.map(i => `${i.cantidad}x ${i.nombre_comercial}`).join(' + ');
  const sellerOfferRaw = document.getElementById('kit-builder-seller-offer').value.trim();

  const unitSum = kitBuilderItemsState.reduce((acc, i) => acc + (i.precio_unitario * i.cantidad), 0);
  const sellerOfferVal = sellerOfferRaw ? parseFloat(sellerOfferRaw) : unitSum;

  try {
    const res = await fetch('/api/promotional-kits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: Number(f.id || 1),
        id: kitId ? Number(kitId) : null,
        nombre_kit: nombre,
        lema: desc,
        descripcion: desc,
        categoria: cat,
        icono: icono,
        precio_regular_total: unitSum,
        precio_oferta_kit: sellerOfferVal,
        oferta_vendedor_activa: (sellerOfferRaw && sellerOfferVal < unitSum) ? 1 : 0,
        items: kitBuilderItemsState
      })
    });
    const data = await res.json();
    if (data.ok) {
      showToast(`✅ Kit "${nombre}" guardado con precio por unidad (${formatRD(unitSum)}).`);
      closeKitBuilderModal();
      await loadPromotionalKits(f.id);
    } else {
      showToast(data.error || 'No se pudo guardar el kit', 'error');
    }
  } catch (err) {
    showToast('Error al guardar el kit', 'error');
  }
}

/* =========================================================================
   ATENCIÓN FARMACÉUTICA: TOMA DE PRESIÓN ARTERIAL Y GLICEMIA
   (REGISTRO A PACIENTES CRÓNICOS, PRECIO CONFIGURABLE E IMPRESIÓN CON FECHA Y HORA)
   ========================================================================= */

sysState.pharmaCareTariffs = [];
sysState.pharmaCareRecords = [];
sysState.lastPrintedPharmaCareRecord = null;

async function loadPharmaceuticalCareData(fid) {
  try {
    const id = fid || (sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1);
    const res = await fetch(`/api/pharmaceutical-care?farmacia_id=${id}`);
    const data = await res.json();
    if (data.ok) {
      sysState.pharmaCareTariffs = data.tariffs || [];
      sysState.pharmaCareRecords = data.records || [];
      renderPharmaCareTariffsCards();
      renderPharmaCareRecordsTable();
    }
  } catch (err) {
    console.error('Error cargando Atención Farmacéutica:', err);
  }
}

function renderPharmaCareTariffsCards() {
  const container = document.getElementById('pharma-care-tariffs-cards');
  if (!container) return;
  const tariffs = sysState.pharmaCareTariffs || [];
  if (!tariffs.length) return;

  container.innerHTML = tariffs.map(t => `
    <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2.5">
        <span class="text-2xl">${t.icono || '🩺'}</span>
        <div>
          <h4 class="text-xs font-extrabold text-slate-900 leading-tight">${t.nombre_servicio}</h4>
          <span class="text-[10px] text-slate-500">Servicio secundario configurable</span>
        </div>
      </div>
      <div class="text-right shrink-0">
        <span class="text-sm font-black font-mono text-rose-700">${formatRD(t.precio_rd)}</span>
        <button type="button" onclick="openPharmaCareModal(null, '${t.codigo_servicio}')" class="block mt-0.5 text-[10px] font-extrabold text-teal-700 hover:underline cursor-pointer">
          + Registrar Toma
        </button>
      </div>
    </div>
  `).join('');
}

function renderPharmaCareRecordsTable() {
  const tbody = document.getElementById('pharma-care-records-tbody');
  if (!tbody) return;
  const records = sysState.pharmaCareRecords || [];
  if (!records.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="py-6 text-center text-slate-400">
          No hay registros de Toma de Presión o Glicemia aún. Use el botón "🩺 Toma de Presión / Glicemia" para registrar.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = records.map(r => {
    const hasPA = r.presion_sistolica && r.presion_diastolica;
    const hasGlic = r.glicemia_mg_dl && Number(r.glicemia_mg_dl) > 0;
    let clinicalHtml = '';
    if (hasPA) {
      clinicalHtml += `
        <div class="mb-1">
          <span class="font-mono font-black text-slate-900 text-xs">🩺 PA: ${r.presion_sistolica}/${r.presion_diastolica} mmHg</span>
          ${r.pulso_bpm ? `<span class="text-[10px] text-slate-500 font-mono ml-1">(♥ ${r.pulso_bpm} lpm)</span>` : ''}
          <span class="block text-[10px] font-bold text-rose-800">${r.clasificacion_pa || ''}</span>
        </div>
      `;
    }
    if (hasGlic) {
      clinicalHtml += `
        <div>
          <span class="font-mono font-black text-indigo-900 text-xs">🩸 Glicemia: ${r.glicemia_mg_dl} mg/dL</span>
          <span class="text-[10px] text-slate-500">(${r.condicion_ayuno || 'Ayunas'})</span>
          <span class="block text-[10px] font-bold text-indigo-800">${r.clasificacion_glicemia || ''}</span>
        </div>
      `;
    }

    return `
      <tr class="hover:bg-rose-50/20 transition">
        <td class="py-3 px-3">
          <span class="font-mono font-black text-rose-700 text-xs">#${r.codigo_atencion}</span>
          <div class="text-[11px] font-bold text-slate-800 mt-0.5">📅 ${r.fecha_toma}</div>
          <div class="text-[11px] font-mono font-extrabold text-teal-800">⏰ ${r.hora_toma}</div>
        </td>
        <td class="py-3 px-3">
          <p class="font-extrabold text-slate-900">${r.paciente_nombre}</p>
          <p class="text-[10px] text-slate-500 font-mono">🪪 ${r.paciente_cedula || '-'} • 📞 ${r.paciente_telefono || '-'}</p>
          <span class="inline-block mt-0.5 px-2 py-0.2 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">${r.diagnostico_cronico || 'Crónico'}</span>
        </td>
        <td class="py-3 px-3">
          <span class="font-extrabold text-slate-800">${r.nombre_servicio}</span>
          <span class="block text-[10px] text-slate-400">Atendido: ${r.atendido_por || 'Farmacéutico'}</span>
        </td>
        <td class="py-3 px-3">
          ${clinicalHtml || '<span class="text-slate-400">Control registrado</span>'}
        </td>
        <td class="py-3 px-3 text-center">
          <span class="font-mono font-black text-sm text-slate-900 block">${formatRD(r.precio_cobrado)}</span>
          <span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${r.estado_pago === 'PAGADO' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}">
            ${r.estado_pago} • ${r.metodo_pago}
          </span>
        </td>
        <td class="py-3 px-3 text-right">
          <div class="inline-flex items-center gap-1.5 justify-end">
            <button
              type="button"
              onclick="openPharmaCarePrintModal(${r.id})"
              class="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-[11px] shadow-xs flex items-center gap-1 cursor-pointer"
              title="Imprimir reporte con fecha y hora de toma para entregar al paciente"
            >
              <span>🖨️</span> <span>Imprimir para Paciente</span>
            </button>
            <button
              type="button"
              onclick="deletePharmaCareRecord(${r.id})"
              class="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600 font-bold text-xs cursor-pointer"
              title="Eliminar registro"
            >
              🗑️
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function openPharmaCareModal(patientId = null, defaultServiceCode = 'TODOS_PARAMETROS') {
  if (!sysState.pharmaCareTariffs || !sysState.pharmaCareTariffs.length) {
    await loadPharmaceuticalCareData();
  }

  // Fecha y Hora actuales por defecto
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const timeStr = now.toLocaleTimeString('es-DO', { hour: '2-digit', minute: '2-digit', hour12: true });

  document.getElementById('pc-date').value = `${yyyy}-${mm}-${dd}`;
  document.getElementById('pc-time').value = timeStr;
  document.getElementById('pc-pa-sys').value = '';
  document.getElementById('pc-pa-dia').value = '';
  document.getElementById('pc-pulso').value = '';
  document.getElementById('pc-glicemia').value = '';
  document.getElementById('pc-peso').value = '';
  if (document.getElementById('pc-talla')) document.getElementById('pc-talla').value = '';
  document.getElementById('pc-spo2').value = '';
  if (document.getElementById('pc-temp')) document.getElementById('pc-temp').value = '';
  document.getElementById('pc-notes').value = '';
  const stEl = document.getElementById('pc-cedula-lookup-status');
  if (stEl) stEl.classList.add('hidden');

  const f = sysState.authenticatedPharmacy || {};
  document.getElementById('pc-attended-by').value = f.nombre_usuario_actual || f.usuario_actual || 'Farmacéutico de Turno';

  if (patientId) {
    handleSelectChronicPatientForCare(patientId);
  } else {
    document.getElementById('pc-patient-name').value = '';
    document.getElementById('pc-patient-cedula').value = '';
    document.getElementById('pc-patient-phone').value = '';
    document.getElementById('pc-patient-diag').value = '';
    document.getElementById('pc-patient-med').value = '';
  }

  const srvSel = document.getElementById('pc-service-type');
  if (srvSel) {
    srvSel.value = defaultServiceCode || 'TODOS_PARAMETROS';
    handlePharmaCareServiceTypeChange(srvSel.value);
  }

  updateLivePharmaCareClassification();
  updatePharmaCareChargeBtnLabel();
  showModal('modal-pharma-care-register');
  setTimeout(() => document.getElementById('pc-patient-cedula')?.focus(), 80);
}

function openPharmaCareModalForPatient(patientId) {
  openPharmaCareModal(patientId, 'TODOS_PARAMETROS');
}

function closePharmaCareModal() {
  hideModal('modal-pharma-care-register');
}

function handleSelectChronicPatientForCare(patientId) {
  if (!patientId) return;
  const ptsArr = Array.isArray(sysState.chronicPatients) ? sysState.chronicPatients : (sysState.chronicPatients?.items || []);
  const p = ptsArr.find((x) => String(x.id) === String(patientId));
  if (!p) return;
  document.getElementById('pc-patient-name').value = p.nombre_completo || '';
  document.getElementById('pc-patient-cedula').value = p.cedula_identificacion || '';
  document.getElementById('pc-patient-phone').value = p.telefono || '';
  document.getElementById('pc-patient-diag').value = p.diagnostico || '';
  document.getElementById('pc-patient-med').value = p.medicamento_cronico || '';
}

function getPharmaCareTariffPrice(serviceCode) {
  const tariffs = sysState.pharmaCareTariffs || [];
  const found = tariffs.find((t) => t.codigo_servicio === serviceCode);
  if (found && Number(found.precio_rd) >= 0) return Number(found.precio_rd);
  const defaults = {
    TODOS_PARAMETROS: 250,
    TOMA_PRESION: 50,
    TOMA_GLICEMIA: 150,
    COMBO_PRESION_GLICEMIA: 175,
    ATENCION_FARMACEUTICA: 100,
  };
  return Number(defaults[serviceCode] ?? 50);
}

function updatePharmaCareChargeBtnLabel() {
  const txtEl = document.getElementById('pc-btn-charge-text');
  if (!txtEl) return;
  const metodo = document.getElementById('pc-payment-method')?.value || 'EFECTIVO';
  const price = parseFloat(document.getElementById('pc-service-price')?.value || '0') || 0;
  if (metodo === 'CORTESIA') {
    txtEl.textContent = 'Guardar Cortesía (RD$ 0.00) e Imprimir';
  } else {
    txtEl.textContent = `Cobrar ${formatRD(price)} e Imprimir`;
  }
}

function toggleAllPharmaCareParams(checked) {
  ['pc-srv-pa', 'pc-srv-glic', 'pc-srv-peso', 'pc-srv-spo2'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.checked = !!checked;
  });
  if (checked) {
    const srvSel = document.getElementById('pc-service-type');
    if (srvSel) srvSel.value = 'TODOS_PARAMETROS';
    const priceInp = document.getElementById('pc-service-price');
    if (priceInp) priceInp.value = getPharmaCareTariffPrice('TODOS_PARAMETROS').toFixed(2);
    updatePharmaCareChargeBtnLabel();
  } else {
    const pa = document.getElementById('pc-srv-pa');
    if (pa) pa.checked = true;
    syncPharmaCareParamCheckboxes();
  }
}

function syncPharmaCareParamCheckboxes() {
  const pa = !!document.getElementById('pc-srv-pa')?.checked;
  const glic = !!document.getElementById('pc-srv-glic')?.checked;
  const peso = !!document.getElementById('pc-srv-peso')?.checked;
  const spo2 = !!document.getElementById('pc-srv-spo2')?.checked;
  const allChk = document.getElementById('pc-chk-all-params');
  const srvSel = document.getElementById('pc-service-type');
  const priceInp = document.getElementById('pc-service-price');

  const allOn = pa && glic && peso && spo2;
  if (allChk) allChk.checked = allOn;

  let code = 'TOMA_PRESION';
  let total = 0;
  if (allOn) {
    code = 'TODOS_PARAMETROS';
    total = getPharmaCareTariffPrice('TODOS_PARAMETROS');
  } else if (pa && glic && !peso && !spo2) {
    code = 'COMBO_PRESION_GLICEMIA';
    total = getPharmaCareTariffPrice('COMBO_PRESION_GLICEMIA');
  } else if (pa && !glic && !peso && !spo2) {
    code = 'TOMA_PRESION';
    total = getPharmaCareTariffPrice('TOMA_PRESION');
  } else if (!pa && glic && !peso && !spo2) {
    code = 'TOMA_GLICEMIA';
    total = getPharmaCareTariffPrice('TOMA_GLICEMIA');
  } else if (!pa && !glic && (peso || spo2)) {
    code = 'ATENCION_FARMACEUTICA';
    total = getPharmaCareTariffPrice('ATENCION_FARMACEUTICA');
  } else {
    code = 'TODOS_PARAMETROS';
    if (pa) total += getPharmaCareTariffPrice('TOMA_PRESION');
    if (glic) total += getPharmaCareTariffPrice('TOMA_GLICEMIA');
    if (peso) total += Math.round(getPharmaCareTariffPrice('ATENCION_FARMACEUTICA') * 0.5);
    if (spo2) total += Math.round(getPharmaCareTariffPrice('ATENCION_FARMACEUTICA') * 0.5);
  }

  if (srvSel) srvSel.value = code;
  if (priceInp) priceInp.value = Number(total).toFixed(2);
  updatePharmaCareChargeBtnLabel();
}

function handlePharmaCareServiceTypeChange(serviceCode) {
  const priceInp = document.getElementById('pc-service-price');
  if (priceInp) {
    priceInp.value = getPharmaCareTariffPrice(serviceCode).toFixed(2);
  }
  const setChk = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.checked = !!v;
  };
  if (serviceCode === 'TODOS_PARAMETROS') {
    setChk('pc-chk-all-params', true);
    setChk('pc-srv-pa', true);
    setChk('pc-srv-glic', true);
    setChk('pc-srv-peso', true);
    setChk('pc-srv-spo2', true);
  } else if (serviceCode === 'TOMA_PRESION') {
    setChk('pc-chk-all-params', false);
    setChk('pc-srv-pa', true);
    setChk('pc-srv-glic', false);
    setChk('pc-srv-peso', false);
    setChk('pc-srv-spo2', false);
  } else if (serviceCode === 'TOMA_GLICEMIA') {
    setChk('pc-chk-all-params', false);
    setChk('pc-srv-pa', false);
    setChk('pc-srv-glic', true);
    setChk('pc-srv-peso', false);
    setChk('pc-srv-spo2', false);
  } else if (serviceCode === 'COMBO_PRESION_GLICEMIA') {
    setChk('pc-chk-all-params', false);
    setChk('pc-srv-pa', true);
    setChk('pc-srv-glic', true);
    setChk('pc-srv-peso', false);
    setChk('pc-srv-spo2', false);
  } else {
    setChk('pc-chk-all-params', false);
    setChk('pc-srv-pa', false);
    setChk('pc-srv-glic', false);
    setChk('pc-srv-peso', true);
    setChk('pc-srv-spo2', true);
  }
  updatePharmaCareChargeBtnLabel();
}

window.toggleAllPharmaCareParams = toggleAllPharmaCareParams;
window.syncPharmaCareParamCheckboxes = syncPharmaCareParamCheckboxes;
window.updatePharmaCareChargeBtnLabel = updatePharmaCareChargeBtnLabel;

function updateLivePharmaCareClassification() {
  const sys = parseInt(document.getElementById('pc-pa-sys')?.value || '0', 10);
  const dia = parseInt(document.getElementById('pc-pa-dia')?.value || '0', 10);
  const paBadge = document.getElementById('pc-live-pa-badge');
  if (paBadge) {
    if (sys > 0 && dia > 0) {
      if (sys >= 180 || dia >= 120) {
        paBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white';
        paBadge.textContent = '🚨 Crisis Hipertensiva';
      } else if (sys >= 140 || dia >= 90) {
        paBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300';
        paBadge.textContent = '⚠️ HTA Grado 2';
      } else if (sys >= 130 || dia >= 80) {
        paBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300';
        paBadge.textContent = '⚠️ HTA Grado 1';
      } else if (sys >= 120 && dia < 80) {
        paBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200';
        paBadge.textContent = '🟡 Presión Elevada';
      } else if (sys < 90 || dia < 60) {
        paBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300';
        paBadge.textContent = '🔵 Hipotensión';
      } else {
        paBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
        paBadge.textContent = '✅ Presión Normal';
      }
    } else {
      paBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-500 border border-slate-200';
      paBadge.textContent = 'Sin medir';
    }
  }

  const glic = parseFloat(document.getElementById('pc-glicemia')?.value || '0');
  const cond = document.getElementById('pc-condicion-ayuno')?.value || 'En Ayunas';
  const glicBadge = document.getElementById('pc-live-glic-badge');
  if (glicBadge) {
    if (glic > 0) {
      const isFasting = cond.toLowerCase().includes('ayun');
      if (glic < 70) {
        glicBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white';
        glicBadge.textContent = '🚨 Hipoglicemia';
      } else if (isFasting ? glic <= 99 : glic < 140) {
        glicBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
        glicBadge.textContent = '✅ Glicemia Normal';
      } else if (isFasting ? glic <= 125 : glic <= 199) {
        glicBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300';
        glicBadge.textContent = '⚠️ Valor en Alerta';
      } else {
        glicBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300';
        glicBadge.textContent = '🚨 Hiperglicemia';
      }
    } else {
      glicBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-500 border border-slate-200';
      glicBadge.textContent = 'Sin medir';
    }
  }
}

async function submitPharmaCareRecord(e, sendToPosCart = false) {
  if (e) e.preventDefault();
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);

  const pacId = document.getElementById('pc-select-chronic-patient')?.value || null;
  const nombre = document.getElementById('pc-patient-name')?.value.trim();
  if (!nombre) {
    showToast('Ingrese o seleccione el nombre del paciente.', 'error');
    return;
  }

  const srvSelect = document.getElementById('pc-service-type');
  const codigoServicio = srvSelect ? srvSelect.value : 'TOMA_PRESION';
  const nombreServicio = srvSelect ? srvSelect.options[srvSelect.selectedIndex].text.replace(/^[^\wÁÉÍÓÚáéíóú]+/, '').trim() : 'Toma de Presión / Glicemia';
  const metodoPago = document.getElementById('pc-payment-method')?.value || 'EFECTIVO';
  let precio = parseFloat(document.getElementById('pc-service-price')?.value || '0');
  if (metodoPago === 'CORTESIA') precio = 0;

  const payload = {
    farmacia_id: farmaciaId,
    paciente_cronico_id: pacId ? Number(pacId) : null,
    paciente_nombre: nombre,
    paciente_cedula: document.getElementById('pc-patient-cedula')?.value.trim() || '',
    paciente_telefono: document.getElementById('pc-patient-phone')?.value.trim() || '',
    diagnostico_cronico: document.getElementById('pc-patient-diag')?.value.trim() || 'Control Crónico',
    medicamento_habitual: document.getElementById('pc-patient-med')?.value.trim() || '',
    codigo_servicio: codigoServicio,
    nombre_servicio: nombreServicio,
    fecha_toma: document.getElementById('pc-date')?.value || '',
    hora_toma: document.getElementById('pc-time')?.value || '',
    presion_sistolica: document.getElementById('pc-pa-sys')?.value || null,
    presion_diastolica: document.getElementById('pc-pa-dia')?.value || null,
    pulso_bpm: document.getElementById('pc-pulso')?.value || null,
    brazo_toma: document.getElementById('pc-brazo')?.value || 'Brazo Izquierdo',
    postura_paciente: document.getElementById('pc-postura')?.value || 'Sentado (5 min reposo)',
    glicemia_mg_dl: document.getElementById('pc-glicemia')?.value || null,
    condicion_ayuno: document.getElementById('pc-condicion-ayuno')?.value || 'En Ayunas (8h+)',
    peso_kg: document.getElementById('pc-peso')?.value || null,
    talla_cm: document.getElementById('pc-talla')?.value || null,
    saturacion_o2: document.getElementById('pc-spo2')?.value || null,
    temperatura_c: document.getElementById('pc-temp')?.value || null,
    observaciones: document.getElementById('pc-notes')?.value.trim() || '',
    atendido_por: document.getElementById('pc-attended-by')?.value.trim() || 'Farmacéutico de Turno',
    precio_cobrado: precio,
    metodo_pago: metodoPago,
    estado_pago: sendToPosCart ? 'EN_TICKET_POS' : (metodoPago === 'CORTESIA' ? 'CORTESIA' : 'PAGADO'),
    registrar_en_caja: !sendToPosCart
  };

  try {
    const res = await fetch('/api/pharmaceutical-care', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'Error al guardar registro', 'error');
      return;
    }

    const rec = data.record;
    closePharmaCareModal();
    await loadPharmaceuticalCareData(farmaciaId);
    if (!sendToPosCart && typeof loadSysTransactions === 'function') {
      loadSysTransactions(farmaciaId);
    }

    if (sendToPosCart) {
      const detParts = [];
      if (rec.presion_sistolica && rec.presion_diastolica) detParts.push(`PA: ${rec.presion_sistolica}/${rec.presion_diastolica} mmHg`);
      if (rec.glicemia_mg_dl) detParts.push(`Glicemia: ${rec.glicemia_mg_dl} mg/dL`);
      sysState.posCart.push({
        is_pharma_service: true,
        nombre_comercial: rec.nombre_servicio,
        presentacion: 'SERVICIO',
        cantidad: 1,
        unit_price: Number(rec.precio_cobrado || 0),
        subtotal: Number(rec.precio_cobrado || 0),
        detalle_clinico: `Paciente: ${rec.paciente_nombre} • Toma: ${rec.fecha_toma} ${rec.hora_toma} • ${detParts.join(' | ')}`
      });
      renderPosCart();
      showToast(`🛒 Servicio "${rec.nombre_servicio}" cargado al Carrito POS (${formatRD(rec.precio_cobrado)})`);
    } else {
      showToast(`✅ Registro #${rec.codigo_atencion} guardado correctamente.`);
      if (typeof refreshPharmacyWorkspace === 'function') {
        refreshPharmacyWorkspace();
      }
    }

    // Mostrar inmediatamente el comprobante imprimible con fecha y hora de toma para entregar al paciente
    openPharmaCarePrintModal(rec.id, rec);
  } catch (err) {
    console.error('Error al registrar Atención Farmacéutica:', err);
    showToast('Error de conexión al guardar registro.', 'error');
  }
}

function openPharmaCareTariffsModal() {
  const container = document.getElementById('pharma-care-tariffs-form-list');
  if (!container) return;
  const tariffs = sysState.pharmaCareTariffs || [];
  container.innerHTML = tariffs.map((t, idx) => `
    <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <span class="text-xl">${t.icono || '🩺'}</span>
        <div>
          <p class="font-extrabold text-slate-900">${t.nombre_servicio}</p>
          <p class="text-[10px] text-slate-500">${t.descripcion || ''}</p>
        </div>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <span class="font-bold text-slate-600">RD$</span>
        <input
          type="number"
          step="0.01"
          min="0"
          data-tariff-code="${t.codigo_servicio}"
          data-tariff-name="${t.nombre_servicio}"
          data-tariff-desc="${t.descripcion || ''}"
          value="${Number(t.precio_rd).toFixed(2)}"
          class="pharma-tariff-price-inp w-28 px-3 py-1.5 rounded-xl border-2 border-teal-500 bg-white font-mono font-black text-sm text-right"
        />
      </div>
    </div>
  `).join('');
  showModal('modal-pharma-care-tariffs');
}

function closePharmaCareTariffsModal() {
  hideModal('modal-pharma-care-tariffs');
}

async function submitPharmaCareTariffsForm(e) {
  e.preventDefault();
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const inputs = document.querySelectorAll('.pharma-tariff-price-inp');
  const tariffsPayload = Array.from(inputs).map(inp => ({
    codigo_servicio: inp.getAttribute('data-tariff-code'),
    nombre_servicio: inp.getAttribute('data-tariff-name'),
    descripcion: inp.getAttribute('data-tariff-desc'),
    precio_rd: parseFloat(inp.value || '0')
  }));

  try {
    const res = await fetch('/api/pharmaceutical-care/tariffs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: Number(f.id || 1),
        tariffs: tariffsPayload
      })
    });
    const data = await res.json();
    if (data.ok) {
      sysState.pharmaCareTariffs = data.tariffs || [];
      renderPharmaCareTariffsCards();
      closePharmaCareTariffsModal();
      showToast('✅ Precios de servicios de Atención Farmacéutica actualizados.');
    }
  } catch (err) {
    showToast('Error al guardar precios', 'error');
  }
}

function openPharmaCarePrintModal(recordId, directRecordObj = null) {
  const rec = directRecordObj || (sysState.pharmaCareRecords || []).find(r => Number(r.id) === Number(recordId));
  if (!rec) {
    showToast('Registro no encontrado para imprimir.', 'error');
    return;
  }
  sysState.lastPrintedPharmaCareRecord = rec;
  const f = sysState.authenticatedPharmacy || {};
  const area = document.getElementById('printable-pharma-care-area');
  if (!area) return;

  const hasPA = rec.presion_sistolica && rec.presion_diastolica;
  const hasGlic = rec.glicemia_mg_dl && Number(rec.glicemia_mg_dl) > 0;

  area.innerHTML = `
    <div class="text-center space-y-0.5 pb-2 border-b-2 border-dashed border-slate-300">
      <h3 class="text-base font-black text-slate-900 uppercase">${f.nombre || 'Farmacia Davalsi'}</h3>
      <p class="text-[11px] font-bold text-rose-700 uppercase">SERVICIO DE ATENCIÓN FARMACÉUTICA</p>
      <p class="text-[10px] font-mono text-slate-500">RNC: ${f.rnc || '1-31-99887-2'} • Tel: ${f.telefono || f.telefono_whatsapp || '809-555-0900'}</p>
      <p class="text-[10px] text-slate-500">${f.direccion || ''}</p>
    </div>

    <!-- Recuadro de Fecha y Hora Exacta de la Toma -->
    <div class="p-2.5 rounded-xl bg-slate-100 border border-slate-300 flex items-center justify-between text-[11px]">
      <div>
        <span class="text-slate-500 font-bold block">CONTROL N°: <strong class="font-mono text-slate-900">#${rec.codigo_atencion}</strong></span>
        <span class="text-slate-800 font-extrabold">📅 FECHA DE TOMA: <span class="font-mono">${rec.fecha_toma}</span></span>
      </div>
      <div class="text-right">
        <span class="px-2 py-0.5 rounded bg-rose-600 text-white font-black text-[10px] uppercase">REGISTRO OFICIAL</span>
        <span class="block text-slate-900 font-black mt-0.5">⏰ HORA: <span class="font-mono">${rec.hora_toma}</span></span>
      </div>
    </div>

    <!-- Datos del Paciente Crónico -->
    <div class="space-y-1 text-[11px] border-b border-slate-200 pb-2">
      <div class="flex justify-between"><span class="text-slate-500 font-semibold">Paciente:</span><strong class="text-slate-900">${rec.paciente_nombre}</strong></div>
      <div class="flex justify-between"><span class="text-slate-500 font-semibold">Cédula / Tel:</span><span class="font-mono font-bold">${rec.paciente_cedula || 'S/C'} • ${rec.paciente_telefono || '-'}</span></div>
      <div class="flex justify-between"><span class="text-slate-500 font-semibold">Condición Crónica:</span><strong class="text-teal-800">${rec.diagnostico_cronico || 'Control Preventivo'}</strong></div>
      ${rec.medicamento_habitual ? `<div class="flex justify-between"><span class="text-slate-500 font-semibold">Medicación Habitual:</span><span class="font-bold">${rec.medicamento_habitual}</span></div>` : ''}
    </div>

    <!-- Resultados Clínicos Registrados -->
    <div class="space-y-2 py-1">
      <p class="text-[10px] font-black uppercase text-slate-500 tracking-wider">RESULTADOS DE LA TOMA REGISTRADA:</p>

      ${hasPA ? `
        <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-1">
          <div class="flex items-center justify-between">
            <span class="font-black text-rose-950 text-xs">🩺 PRESIÓN ARTERIAL (PA):</span>
            <span class="text-base font-black font-mono text-slate-900">${rec.presion_sistolica} / ${rec.presion_diastolica} mmHg</span>
          </div>
          <div class="flex items-center justify-between text-[11px] text-slate-700">
            <span>♥ Pulso / FC: <strong class="font-mono">${rec.pulso_bpm || '-'} lpm</strong></span>
            <span>${rec.brazo_toma || 'Brazo Izq.'} • ${rec.postura_paciente || 'Sentado'}</span>
          </div>
          <div class="pt-1 border-t border-rose-200/60 text-[11px] font-extrabold text-rose-900">
            Interpretación: ${rec.clasificacion_pa || 'Registrada'}
          </div>
        </div>
      ` : ''}

      ${hasGlic ? `
        <div class="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-1">
          <div class="flex items-center justify-between">
            <span class="font-black text-indigo-950 text-xs">🩸 GLICEMIA CAPILAR:</span>
            <span class="text-base font-black font-mono text-slate-900">${rec.glicemia_mg_dl} mg/dL</span>
          </div>
          <div class="flex items-center justify-between text-[11px] text-slate-700">
            <span>Condición de toma:</span>
            <strong class="font-bold">${rec.condicion_ayuno || 'En Ayunas'}</strong>
          </div>
          <div class="pt-1 border-t border-indigo-200/60 text-[11px] font-extrabold text-indigo-900">
            Interpretación: ${rec.clasificacion_glicemia || 'Registrada'}
          </div>
        </div>
      ` : ''}

      ${(rec.peso_kg || rec.talla_cm || rec.saturacion_o2) ? `
        <div class="p-2.5 rounded-xl bg-teal-50/70 border border-teal-200 flex flex-wrap justify-around gap-2 text-[11px] font-bold text-slate-800">
          ${rec.peso_kg ? `<span>⚖️ Peso: <strong>${rec.peso_kg} kg</strong> (${(Number(rec.peso_kg)*2.20462).toFixed(1)} lb)</span>` : ''}
          ${rec.talla_cm ? `<span>📏 Talla: <strong>${rec.talla_cm} cm</strong></span>` : ''}
          ${rec.imc ? `<span>📊 IMC: <strong>${rec.imc} kg/m²</strong> (${rec.clasificacion_imc || ''})</span>` : ''}
          ${rec.saturacion_o2 ? `<span>🫁 SpO2: <strong>${rec.saturacion_o2}%</strong></span>` : ''}
        </div>
      ` : ''}
    </div>

    ${rec.observaciones ? `
      <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px]">
        <span class="font-black text-amber-900 block uppercase text-[10px]">Recomendación Farmacéutica:</span>
        <p class="text-slate-800 font-medium mt-0.5">${rec.observaciones}</p>
      </div>
    ` : ''}

    <!-- Comprobante de Pago del Servicio Secundario -->
    <div class="pt-2 border-t-2 border-dashed border-slate-300 space-y-1 text-[11px]">
      <div class="flex justify-between font-bold text-slate-700">
        <span>Servicio Realizado:</span>
        <span>${rec.nombre_servicio}</span>
      </div>
      <div class="flex justify-between items-baseline text-sm font-black text-slate-900">
        <span>MONTO DEL SERVICIO:</span>
        <span class="text-teal-700 font-mono">${formatRD(rec.precio_cobrado)} (${rec.estado_pago})</span>
      </div>
      <div class="flex justify-between text-[10px] text-slate-500">
        <span>Atendido por: ${rec.atendido_por || 'Farmacéutico'}</span>
        <span>Pago: ${rec.metodo_pago}</span>
      </div>
    </div>

    <div class="pt-4 text-center space-y-1">
      <div class="border-t border-slate-400 w-44 mx-auto pt-1 text-[10px] font-bold text-slate-600">
        Firma / Sello de Atención Farmacéutica
      </div>
      <p class="text-[9px] text-slate-400 italic">Conserve este comprobante para el control médico de su tratamiento crónico.</p>
    </div>
  `;

  showModal('modal-pharma-care-print');
}

function closePharmaCarePrintModal() {
  hideModal('modal-pharma-care-print');
}

function printCurrentPharmaCareReport() {
  const area = document.getElementById('printable-pharma-care-area');
  if (!area) return;
  const win = window.open('', '_blank', 'width=420,height=700');
  if (!win) {
    window.print();
    return;
  }
  win.document.write(`
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8" />
      <title>Comprobante Atención Farmacéutica - Toma de Presión / Glicemia</title>
      <style>
        body { font-family: Arial, sans-serif; margin: 0; padding: 14px; color: #0f172a; font-size: 12px; }
        .voucher { max-width: 320px; margin: 0 auto; border: 1px dashed #334155; padding: 12px; border-radius: 8px; }
        h3 { margin: 0 0 4px 0; font-size: 15px; text-align: center; }
        p { margin: 2px 0; }
        .box { border: 1px solid #94a3b8; padding: 8px; border-radius: 6px; margin: 8px 0; background: #f8fafc; }
        .row { display: flex; justify-content: space-between; margin: 3px 0; }
        @media print { body { padding: 0; } .voucher { border: none; } }
      </style>
    </head>
    <body>
      <div class="voucher">${area.innerHTML}</div>
      <script>
        window.onload = function() { window.print(); setTimeout(function() { window.close(); }, 400); };
      </script>
    </body>
    </html>
  `);
  win.document.close();
}

async function deletePharmaCareRecord(recordId) {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  try {
    const res = await fetch('/api/pharmaceutical-care/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: Number(f.id || 1), record_id: Number(recordId) })
    });
    const data = await res.json();
    if (data.ok) {
      showToast('Registro eliminado.');
      await loadPharmaceuticalCareData(f.id);
    }
  } catch (e) {
    showToast('No se pudo eliminar el registro.', 'error');
  }
}

window.loadPromotionalKits = loadPromotionalKits;
window.renderPosQuickKits = renderPosQuickKits;
window.openPosKitDetailModal = openPosKitDetailModal;
window.handlePosKitSellerPriceChange = handlePosKitSellerPriceChange;
window.applyPosKitSellerQuickDiscount = applyPosKitSellerQuickDiscount;
window.closePosKitDetailModal = closePosKitDetailModal;
window.executeAddKitFromModal = executeAddKitFromModal;
window.addKitToPosCart = addKitToPosCart;
window.renderKitsManagementView = renderKitsManagementView;
window.saveSellerQuickKitOffer = saveSellerQuickKitOffer;
window.openKitBuilderModal = openKitBuilderModal;
window.closeKitBuilderModal = closeKitBuilderModal;
window.addProductToKitBuilder = addProductToKitBuilder;
window.removeProductFromKitBuilder = removeProductFromKitBuilder;
window.submitKitBuilderForm = submitKitBuilderForm;

window.loadPharmaceuticalCareData = loadPharmaceuticalCareData;
window.openPharmaCareModal = openPharmaCareModal;
window.openPharmaCareModalForPatient = openPharmaCareModalForPatient;
window.closePharmaCareModal = closePharmaCareModal;
window.handleSelectChronicPatientForCare = handleSelectChronicPatientForCare;
window.handlePharmaCareServiceTypeChange = handlePharmaCareServiceTypeChange;
window.updateLivePharmaCareClassification = updateLivePharmaCareClassification;
window.submitPharmaCareRecord = submitPharmaCareRecord;
window.openPharmaCareTariffsModal = openPharmaCareTariffsModal;
window.closePharmaCareTariffsModal = closePharmaCareTariffsModal;
window.submitPharmaCareTariffsForm = submitPharmaCareTariffsForm;
window.openPharmaCarePrintModal = openPharmaCarePrintModal;
window.closePharmaCarePrintModal = closePharmaCarePrintModal;
window.printCurrentPharmaCareReport = printCurrentPharmaCareReport;
window.deletePharmaCareRecord = deletePharmaCareRecord;



/* =========================================================================
   CLASIFICACIÓN LOCAL DE SIGNOS VITALES (ATENCIÓN FARMACÉUTICA)
   ========================================================================= */
function updateLivePharmaCareClassification() {
  const sys = parseInt(document.getElementById('pc-pa-sys')?.value || '0', 10);
  const dia = parseInt(document.getElementById('pc-pa-dia')?.value || '0', 10);
  const glic = parseFloat(document.getElementById('pc-glicemia')?.value || '0');
  const cond = document.getElementById('pc-condicion-ayuno')?.value || 'En Ayunas (8h+)';

  const checks = {
    reposo_5min: document.getElementById('pc-chk-reposo')?.checked !== false,
    espalda_pies_apoyados: document.getElementById('pc-chk-postura')?.checked !== false,
    brazo_altura_corazon: document.getElementById('pc-chk-brazo')?.checked !== false,
    sin_cafe_tabaco_30min: document.getElementById('pc-chk-cafe')?.checked !== false,
    manos_limpias_secas: document.getElementById('pc-chk-manos')?.checked !== false
  };

  const passed = Object.values(checks).filter(Boolean).length;
  const pct = Math.round((passed / 5) * 100);
  const qBadge = document.getElementById('pc-technique-quality-badge');
  if (qBadge) {
    qBadge.textContent = `${pct}% Toma Adecuada (${passed}/5)`;
    qBadge.className = passed >= 4
      ? 'px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-600 text-white shadow-2xs'
      : 'px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-slate-950 shadow-2xs';
  }

  const paBadge = document.getElementById('pc-live-pa-badge');
  if (paBadge) {
    if (sys > 0 && dia > 0) {
      if (sys >= 180 || dia >= 120) {
        paBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white';
        paBadge.textContent = '🚨 Crisis Hipertensiva';
      } else if (sys >= 140 || dia >= 90) {
        paBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300';
        paBadge.textContent = '⚠️ HTA Nivel 2';
      } else if (sys >= 130 || dia >= 80) {
        paBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300';
        paBadge.textContent = '⚠️ HTA Nivel 1';
      } else if (sys >= 120 && dia < 80) {
        paBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200';
        paBadge.textContent = '🟡 Presión Elevada';
      } else if (sys < 90 || dia < 60) {
        paBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 border border-sky-300';
        paBadge.textContent = '🔵 Hipotensión';
      } else {
        paBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
        paBadge.textContent = '✅ Presión Normal';
      }
    } else {
      paBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-500 border border-slate-200';
      paBadge.textContent = 'Sin medir';
    }
  }

  const glicBadge = document.getElementById('pc-live-glic-badge');
  if (glicBadge) {
    if (glic > 0) {
      const isFasting = cond.toLowerCase().includes('ayun');
      if (glic < 70) {
        glicBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white';
        glicBadge.textContent = '🚨 Hipoglicemia';
      } else if (isFasting ? glic <= 99 : glic < 140) {
        glicBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300';
        glicBadge.textContent = '✅ Glicemia Normal';
      } else if (isFasting ? glic <= 125 : glic <= 199) {
        glicBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300';
        glicBadge.textContent = '⚠️ Valor en Alerta';
      } else {
        glicBadge.className = 'text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300';
        glicBadge.textContent = '🚨 Hiperglicemia';
      }
    } else {
      glicBadge.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-500 border border-slate-200';
      glicBadge.textContent = 'Sin medir';
    }
  }
}
window.updateLivePharmaCareClassification = updateLivePharmaCareClassification;


/* =========================================================================
   BANDEJA DE QUEJAS Y RECLAMOS DE CLIENTES (POS)
   ========================================================================= */

let posCurrentQuejasFilter = 'TODAS';

function openPosQuejasModal(initialFilter = 'TODAS') {
  const modal = document.getElementById('pos-quejas-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  loadPosQuejas(initialFilter);
}

function closePosQuejasModal() {
  const modal = document.getElementById('pos-quejas-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

async function loadPosQuejas(filterState = null) {
  if (filterState) posCurrentQuejasFilter = filterState;
  const fid = (sysState && sysState.authenticatedPharmacy) ? sysState.authenticatedPharmacy.id : 1;
  const container = document.getElementById('pos-quejas-list-container');
  if (!container) return;

  // Actualizar botones de filtro
  const filters = ['TODAS', 'PENDIENTE', 'EN_REVISION', 'RESUELTO'];
  filters.forEach(f => {
    const btn = document.getElementById(`pos-queja-filter-${f}`);
    if (btn) {
      if (f === posCurrentQuejasFilter) {
        btn.className = 'px-3 py-1.5 rounded-xl font-extrabold bg-slate-900 text-white transition';
      } else {
        btn.className = 'px-3 py-1.5 rounded-xl font-extrabold bg-white text-slate-700 hover:bg-slate-200 border border-slate-200 transition';
      }
    }
  });

  container.innerHTML = `
    <div class="p-8 text-center text-slate-500 space-y-2">
      <span class="inline-block w-6 h-6 border-2 border-rose-500 border-t-transparent rounded-full animate-spin"></span>
      <p class="text-xs font-bold">Cargando quejas y reclamos de clientes...</p>
    </div>
  `;

  try {
    const url = `/api/pos/quejas?farmacia_id=${fid}` + (posCurrentQuejasFilter !== 'TODAS' ? `&estado=${posCurrentQuejasFilter}` : '');
    const res = await fetch(url);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error cargando quejas');

    const quejas = data.quejas || [];
    const summary = data.summary || { pendientes: 0 };

    // Actualizar badges
    const badgeHeader = document.getElementById('pos-quejas-badge');
    if (badgeHeader) badgeHeader.textContent = summary.pendientes || 0;
    const badgeModal = document.getElementById('pos-quejas-modal-count-badge');
    if (badgeModal) badgeModal.textContent = `${summary.pendientes || 0} Pendientes`;

    if (quejas.length === 0) {
      container.innerHTML = `
        <div class="p-12 text-center bg-white rounded-2xl border border-slate-200 text-slate-500 space-y-3">
          <span class="text-3xl">🎉</span>
          <h4 class="font-black text-slate-900 text-sm">¡No hay quejas en esta bandeja!</h4>
          <p class="text-xs text-slate-500 max-w-sm mx-auto">No se encontraron reclamos con el filtro seleccionado (${posCurrentQuejasFilter}). Todo opera con normalidad.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = quejas.map(q => {
      const isPending = q.estado === 'PENDIENTE';
      const isReview = q.estado === 'EN_REVISION';
      const isSolved = q.estado === 'RESUELTO';

      let gravedadBg = 'bg-amber-100 text-amber-900 border-amber-300';
      if (q.gravedad === 'URGENTE') gravedadBg = 'bg-rose-100 text-rose-900 border-rose-300';
      else if (q.gravedad === 'LEVE') gravedadBg = 'bg-teal-100 text-teal-900 border-teal-300';

      const telRaw = String(q.cliente_telefono || '').replace(/\D/g, '');
      const waLink = telRaw ? `https://wa.me/${telRaw}?text=${encodeURIComponent(`Hola ${q.cliente_nombre}, le escribimos de Farmacia Davalsi respecto a su reporte (${q.codigo_ticket}): `)}` : null;

      return `
        <div class="p-4 sm:p-5 bg-white rounded-2xl border ${isPending ? 'border-rose-300 shadow-md ring-1 ring-rose-200' : 'border-slate-200 shadow-xs'} space-y-3">
          <!-- Cabecera de la queja -->
          <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded-lg bg-slate-900 text-teal-300 font-mono font-black text-xs">
                ${q.codigo_ticket}
              </span>
              <span class="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase border ${gravedadBg}">
                ${q.gravedad}
              </span>
              <span class="text-xs font-extrabold text-slate-800">
                ${q.cliente_nombre}
              </span>
              ${q.cliente_telefono ? `<span class="text-[11px] text-slate-500">📞 ${q.cliente_telefono}</span>` : ''}
            </div>

            <div class="flex items-center gap-2">
              <span class="text-[11px] text-slate-400">🕒 ${q.fecha_hora}</span>
              ${waLink ? `
                <a href="${waLink}" target="_blank" class="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-[10px] flex items-center gap-1 shadow-xs transition" title="Contactar al paciente por WhatsApp">
                  <span>💬 WhatsApp</span>
                </a>
              ` : ''}
            </div>
          </div>

          <!-- Área y Resumen del Reporte -->
          <div class="p-3 rounded-xl bg-gradient-to-r from-slate-900 to-indigo-950 text-white space-y-1">
            <div class="flex items-center gap-1.5 text-[10px] font-black uppercase text-teal-300">
              <span>📋</span> <span>ÁREA: ${q.area || 'ATENCIÓN AL CLIENTE'}</span>
            </div>
            <p class="text-xs text-indigo-100 font-bold leading-relaxed">
              ${q.resumen_ia}
            </p>
          </div>

          <!-- Mensaje original del paciente -->
          <div class="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200/80">
            <span class="block text-[10px] font-black uppercase text-slate-400 mb-0.5">Mensaje Original del Paciente:</span>
            <p class="italic font-medium leading-relaxed">«${q.mensaje_original}»</p>
          </div>

          <!-- Resolución o respuesta administrativa -->
          <div class="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-2 flex-1 min-w-[260px]">
              <label class="text-[11px] font-bold text-slate-500">Estado:</label>
              <select id="pos-queja-select-${q.id}" class="px-2.5 py-1.5 rounded-xl border text-xs font-bold ${isPending ? 'border-rose-400 bg-rose-50 text-rose-900' : (isReview ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-emerald-400 bg-emerald-50 text-emerald-900')}">
                <option value="PENDIENTE" ${isPending ? 'selected' : ''}>⏳ Pendiente</option>
                <option value="EN_REVISION" ${isReview ? 'selected' : ''}>🔍 En Revisión</option>
                <option value="RESUELTO" ${isSolved ? 'selected' : ''}>✅ Resuelta / Solucionada</option>
              </select>
              <input id="pos-queja-note-${q.id}" type="text" placeholder="Nota de solución o medida tomada..." value="${q.respuesta_admin || ''}" class="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium" />
            </div>

            <button type="button" onclick="submitPosQuejaUpdate(${q.id})" class="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-xs transition cursor-pointer">
              Guardar
            </button>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    container.innerHTML = `
      <div class="p-6 text-center bg-rose-50 rounded-2xl border border-rose-200 text-rose-700 text-xs font-bold">
        Error al cargar quejas: ${err.message}
      </div>
    `;
  }
}

async function submitPosQuejaUpdate(quejaId) {
  const fid = (sysState && sysState.authenticatedPharmacy) ? sysState.authenticatedPharmacy.id : 1;
  const select = document.getElementById(`pos-queja-select-${quejaId}`);
  const noteInp = document.getElementById(`pos-queja-note-${quejaId}`);
  if (!select) return;

  const newStatus = select.value;
  const adminNote = noteInp ? noteInp.value.trim() : '';

  try {
    const res = await fetch('/api/pos/quejas/actualizar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        queja_id: quejaId,
        estado: newStatus,
        respuesta_admin: adminNote
      })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al actualizar');

    showToast(`Queja ${data.queja.codigo_ticket} actualizada a: ${newStatus}`);
    loadPosQuejas();
  } catch (err) {
    showToast('Error al actualizar queja: ' + err.message, 'error');
  }
}

async function refreshPosQuejasBadge() {
  if (!sysState || !sysState.sessionToken) return;
  const role = ((sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.rol_actual) || '').toUpperCase();
  if (role === 'VENDEDOR' || role === 'CAJERO') return;
  const fid = (sysState && sysState.authenticatedPharmacy) ? sysState.authenticatedPharmacy.id : 1;
  try {
    const res = await fetch(`/api/pos/quejas?farmacia_id=${fid}&estado=PENDIENTE`);
    const data = await res.json();
    if (data.ok && data.summary) {
      const badgeHeader = document.getElementById('pos-quejas-badge');
      if (badgeHeader) {
        badgeHeader.textContent = data.summary.pendientes || 0;
        if (data.summary.pendientes > 0) {
          badgeHeader.className = 'px-1.5 py-0.2 bg-rose-500 text-white font-black rounded-full text-[10px] animate-bounce';
        } else {
          badgeHeader.className = 'px-1.5 py-0.2 bg-white text-rose-900 font-black rounded-full text-[10px]';
        }
      }
    }
  } catch (e) {}
}

setInterval(refreshPosQuejasBadge, 12000);
setTimeout(refreshPosQuejasBadge, 1500);

window.openPosQuejasModal = openPosQuejasModal;
window.closePosQuejasModal = closePosQuejasModal;
window.loadPosQuejas = loadPosQuejas;
window.submitPosQuejaUpdate = submitPosQuejaUpdate;
window.refreshPosQuejasBadge = refreshPosQuejasBadge;


// =========================================================================
// MÓDULO DE ALERGIAS FARMACOLÓGICAS
// =========================================================================

// Caché local de alergias por cédula
window.patientAllergiesCache = {};
window.currentOcrReceta = null;

// 1. Consultar y verificar alergias del paciente por Cédula
async function checkPosPatientAllergies(cedula) {
  const cleanCed = (cedula || '').trim();
  const alertBox = document.getElementById('pos-patient-allergy-alert');
  const alertText = document.getElementById('pos-patient-allergy-text');
  if (!cleanCed || cleanCed.length < 3) {
    if (alertBox) alertBox.classList.add('hidden');
    return;
  }

  try {
    const f = sysState.authenticatedPharmacy || { id: 1 };
    const res = await fetch(`/api/paciente/alergias?farmacia_id=${f.id || 1}&cedula=${encodeURIComponent(cleanCed)}`);
    const data = await res.json();
    if (data.ok && data.alergias && data.alergias.length > 0) {
      window.patientAllergiesCache[cleanCed] = data.alergias;
      const descList = data.alergias.map(a => `${a.alergia_tipo} (${a.descripcion_alergia || a.reaccion_severidad})`).join(' • ');
      if (alertText) alertText.textContent = `ALERGIA CONFIRMADA: ${descList}`;
      if (alertBox) {
        alertBox.classList.remove('hidden');
        alertBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      showToast(`⚠️ Paciente con Alergia Registrada: ${data.alergias[0].alergia_tipo}`, 'error');
    } else {
      window.patientAllergiesCache[cleanCed] = [];
      if (alertBox) alertBox.classList.add('hidden');
    }
  } catch (err) {
    console.error('Error al verificar alergias:', err);
  }
}

// Validación síncrona o con reglas clínicas locales
window.checkProductAllergyConflictSync = function(cedula, productName, activeIngredient) {
  const cleanCed = (cedula || '').trim();
  const allergies = window.patientAllergiesCache[cleanCed] || [];
  if (!allergies.length) return { blocked: false };

  const norm = (s) => (s || '').toLowerCase()
    .replace(/[áàä]/g, 'a').replace(/[éèë]/g, 'e').replace(/[íìï]/g, 'i')
    .replace(/[óòö]/g, 'o').replace(/[úùü]/g, 'u');

  const target = norm(`${productName} ${activeIngredient}`);

  const RULES = {
    'PENICILINAS': {
      nombre_grupo: 'Penicilinas y Betalactámicos',
      terminos: ['amoxicilina', 'ampicilina', 'penicilina', 'oxacilina', 'dicloxacilina', 'sultamicilina', 'clavulanato', 'clavulanico', 'augmentin', 'amoxil', 'amoxicillin', 'ampicillin'],
      severidad: 'SEVERA / ANAFILAXIS',
      alternativas: [
        { nombre: 'Azitromicina 500mg (Tratamiento 3 Días)', principio: 'Azitromicina', motivo: 'Macrólido seguro sin reactividad cruzada con betalactámicos', precio: 45.0 }
      ]
    },
    'SULFAS': {
      nombre_grupo: 'Sulfas y Sulfonamidas',
      terminos: ['trimetoprim', 'sulfametoxazol', 'bactrim', 'sulfadiazina', 'sulfasalazina', 'sulfisoxazol', 'sulfa', 'cotrimoxazol'],
      severidad: 'SEVERA / SHOCK',
      alternativas: [
        { nombre: 'Nitrofurantoína 100mg (Macrodantina)', principio: 'Nitrofurantoína', motivo: 'Antiséptico urinario seguro sin sulfonamidas', precio: 22.0 }
      ]
    },
    'AINES': {
      nombre_grupo: 'AINEs (Antiinflamatorios)',
      terminos: ['ibuprofeno', 'diclofenac', 'diclofenaco', 'ketoprofeno', 'naproxeno', 'ketorolaco', 'aspirina', 'acido acetilsalicilico'],
      severidad: 'MODERADA / BRONCOESPASMO',
      alternativas: [
        { nombre: 'Acetaminofén 500mg', principio: 'Paracetamol', motivo: 'Analgésico / antipirético seguro de primera línea', precio: 8.0 }
      ]
    }
  };

  for (const al of allergies) {
    const tipo = (al.alergia_tipo || '').toUpperCase();
    const rule = RULES[tipo];
    if (rule) {
      for (const t of rule.terminos) {
        if (target.includes(t)) {
          return {
            blocked: true,
            alergia_tipo: tipo,
            nombre_grupo: rule.nombre_grupo,
            severidad: rule.severidad,
            termino_coincidente: t,
            alternativas: rule.alternativas,
            mensaje: `El paciente tiene registrada ALERGIA A ${rule.nombre_grupo}. Despachar este medicamento presenta riesgo de ${rule.severidad}.`
          };
        }
      }
    }
  }
  return { blocked: false };
};

// Modal de Bloqueo de Seguridad por Alergia
window.showPosAllergyBlockModal = function(product, conflict) {
  const modal = document.getElementById('pos-allergy-block-modal');
  if (!modal) {
    alert(`⛔ BLOQUEO POR ALERGIA: ${conflict.mensaje}`);
    return;
  }
  const patientInp = document.getElementById('pos-client-name');
  const cedulaInp = document.getElementById('pos-client-cedula');
  const pInfo = document.getElementById('pos-allergy-modal-patient-info');
  const pReason = document.getElementById('pos-allergy-modal-reason');
  const altList = document.getElementById('pos-allergy-alternatives-list');

  if (pInfo) pInfo.textContent = `Paciente: ${patientInp ? patientInp.value : 'Cliente'} (Cédula: ${cedulaInp ? cedulaInp.value : 'N/A'})`;
  if (pReason) {
    pReason.innerHTML = `
      <p class="font-black text-rose-800 text-sm">⛔ Medicamento Bloqueado: ${product.nombre_comercial} (${product.principio_activo})</p>
      <p class="text-xs text-rose-950 mt-1">${conflict.mensaje}</p>
    `;
  }

  if (altList) {
    if (conflict.alternativas && conflict.alternativas.length > 0) {
      altList.innerHTML = conflict.alternativas.map(alt => `
        <div class="p-3 rounded-xl bg-teal-50 border border-teal-300 flex items-center justify-between shadow-xs">
          <div>
            <p class="font-extrabold text-teal-950 text-xs">✅ ${alt.nombre}</p>
            <p class="text-[10px] text-teal-700">${alt.motivo || 'Alternativa segura'}</p>
          </div>
          <button type="button" onclick='substituteWithSafeAlternative(${JSON.stringify(alt)})' class="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-black text-xs transition cursor-pointer shadow-xs shrink-0">
            🔄 Despachar Alternativa
          </button>
        </div>
      `).join('');
    } else {
      altList.innerHTML = `<p class="text-xs text-slate-500 italic">Consulte con el regente farmacéutico una alternativa adecuada.</p>`;
    }
  }

  modal.classList.remove('hidden');
};

window.closePosAllergyBlockModal = function() {
  const modal = document.getElementById('pos-allergy-block-modal');
  if (modal) modal.classList.add('hidden');
};

window.substituteWithSafeAlternative = function(alt) {
  closePosAllergyBlockModal();
  // Buscar en catálogo de productos
  const match = sysState.products.find(p => 
    p.nombre_comercial.toLowerCase().includes(alt.principio.toLowerCase()) ||
    p.principio_activo.toLowerCase().includes(alt.principio.toLowerCase())
  );
  if (match) {
    addProductToPosCart(match, 'UNIDAD');
    showToast(`🔄 Alternativa segura cargada: ${match.nombre_comercial}`, 'success');
  } else {
    showToast(`Alternativa ${alt.nombre} recomendada. Búsquela en el catálogo general.`, 'info');
  }
};

// =========================================================================
// 1. LECTOR DE CÓDIGO DE BARRAS GLOBAL (HARDWARE SCANNER LISTENER HID)
// =========================================================================

let globalBarcodeBuffer = '';
let lastGlobalBarcodeTime = 0;

// Reproductor de Beep POS con Web Audio API
function playPosScanBeep(isError = false) {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (isError) {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(320, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1760, ctx.currentTime); // Beep agudo y limpio POS
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    }
  } catch(e) {
    console.warn('AudioContext no disponible:', e);
  }
}

// Listener de Hardware en Toda la Pantalla
window.addEventListener('keydown', (e) => {
  // Ignorar si el usuario está activamente en un campo de texto largo (textarea)
  const activeEl = document.activeElement;
  const isInputOrTextArea = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');

  const now = performance.now();
  const diff = now - lastGlobalBarcodeTime;
  lastGlobalBarcodeTime = now;

  // Los lectores de códigos de barras envían ráfagas muy rápidas (< 70ms entre caracteres)
  if (e.key === 'Enter') {
    if (globalBarcodeBuffer.length >= 6) {
      e.preventDefault();
      e.stopPropagation();
      const code = globalBarcodeBuffer.trim();
      globalBarcodeBuffer = '';
      processGlobalBarcodeScanned(code);
      return;
    }
    globalBarcodeBuffer = '';
    return;
  }

  // Filtrar teclas modificadoras
  if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
    if (diff > 90) {
      // Reiniciar buffer si la velocidad indica tecleo humano
      globalBarcodeBuffer = e.key;
    } else {
      globalBarcodeBuffer += e.key;
    }
  }
}, true);

// Procesar el código escaneado globalmente
function processGlobalBarcodeScanned(barcode) {
  playPosScanBeep(false);

  // Efecto visual en indicador de escáner
  const statusEl = document.getElementById('pos-global-scanner-text');
  if (statusEl) {
    statusEl.textContent = `⚡ Escaneado: ${barcode}`;
    setTimeout(() => {
      statusEl.textContent = '⚡ Lector Pistola Activo';
    }, 3000);
  }

  const p = sysState.products.find(x => 
    (x.codigo_barras && x.codigo_barras.trim() === barcode) ||
    (x.lote && x.lote.trim() === barcode)
  );

  if (!p) {
    playPosScanBeep(true);
    showToast(`Código de barra '${barcode}' no encontrado en catálogo.`, 'error');
    return;
  }

  // Validar si el producto está vencido por fecha de vencimiento
  if (p.vencimiento && p.vencimiento.vencido) {
    playPosScanBeep(true);
    showToast(`⛔ BLOQUEO SANITARIO: '${p.nombre_comercial}' está VENCIDO (${p.fecha_vencimiento}).`, 'error');
    return;
  }

  // Validar si el paciente actual tiene conflicto alérgico con este producto
  const currentCedula = (document.getElementById('pos-client-cedula')?.value || '').trim();
  if (currentCedula && window.checkProductAllergyConflictSync) {
    const conflict = window.checkProductAllergyConflictSync(currentCedula, p.nombre_comercial, p.principio_activo);
    if (conflict && conflict.blocked) {
      playPosScanBeep(true);
      window.showPosAllergyBlockModal(p, conflict);
      return;
    }
  }

  // Agregar al carrito
  addProductToPosCart(p, 'UNIDAD');
  showToast(`⚡ Escáner Global: ${p.nombre_comercial} (RD$ ${(p.precio_base * 60).toFixed(2)})`, 'success');
}


// =========================================================================
// 2. IMPRESIÓN TÉRMICA DIRECTA (ESC/POS 58mm / 80mm) Y GAVETA RJ11
// =========================================================================

window.openPosThermalPrinterModal = function() {
  const modal = document.getElementById('pos-thermal-printer-modal');
  if (modal) {
    modal.classList.remove('hidden');
    refreshThermalPreviewSample();
  }
};

window.closePosThermalPrinterModal = function() {
  const modal = document.getElementById('pos-thermal-printer-modal');
  if (modal) modal.classList.add('hidden');
};

async function openPosCashDrawerDirect() {
  try {
    const f = sysState.authenticatedPharmacy || { id: 1 };
    const res = await fetch('/api/pos/abrir-gaveta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: f.id || 1 })
    });
    const data = await res.json();
    playPosScanBeep(false);
    showToast('🔓 Pulso ESC/POS enviado: Gaveta de dinero abierta.', 'success');
  } catch (err) {
    showToast('Error al abrir gaveta: ' + err.message, 'error');
  }
}

async function printTestThermalTicket() {
  const pWidth = document.getElementById('thermal-setting-width')?.value || '80mm';
  try {
    const f = sysState.authenticatedPharmacy || { id: 1 };
    const res = await fetch('/api/pos/imprimir-ticket', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: f.id || 1,
        paper_width: pWidth,
        open_drawer: true,
        ticket_data: {
          tipo: 'TICKET DE PRUEBA ESC/POS DIRECTO',
          codigo: 'TST-' + Date.now().toString().slice(-6),
          cajero: 'Cajero Principal',
          cliente: 'Prueba de Impresión Térmica Directa',
          items: [
            { cantidad: 1, nombre: 'Prueba Ticket Térmico 80mm', precio: 150.0 },
            { cantidad: 2, nombre: 'Papel Térmico de Alta Durabilidad', precio: 50.0 }
          ],
          metodo_pago: 'EFECTIVO PESOS (DOP)',
          monto_recibido: 300.0
        }
      })
    });
    const data = await res.json();
    if (data.ok) {
      const container = document.getElementById('thermal-preview-container');
      if (container) container.textContent = data.text_preview || 'Ticket generado';
      playPosScanBeep(false);
      showToast('🖨️ Ticket impreso directamente sin diálogo de Windows.', 'success');
    }
  } catch (err) {
    showToast('Error al imprimir ticket térmico: ' + err.message, 'error');
  }
}

function refreshThermalPreviewSample() {
  const container = document.getElementById('thermal-preview-container');
  if (!container) return;
  const pWidth = document.getElementById('thermal-setting-width')?.value || '80mm';
  const cols = pWidth === '80mm' ? 48 : 32;
  const sep = '='.repeat(cols);
  container.textContent = `
       FARMACIA DAVALSI
RNC: 131-98234-1 • Registro #2026
Av. Independencia #104, Santo Domingo
${sep}
*** TICKET DIRECTO ESC/POS (${pWidth}) ***
No. Comprobante: B02-0004921
Fecha: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}
Cajero: Personal de Mostrador
${'-'.repeat(cols)}
CANT  DESCRIPCIÓN             TOTAL
${'-'.repeat(cols)}
1     Amoxicilina 500mg    RD$  20.00
2     Paracetamol 500mg    RD$  16.00
${'-'.repeat(cols)}
TOTAL EN PESOS:            RD$  36.00
TOTAL EN DÓLARES:           $    0.60
FORMA DE PAGO: EFECTIVO
${sep}
🩺 Verificación Clínica Activa
  [Corte de Papel Automático]
  [Pulso Gaveta RJ11: OK]
`;
}


// =========================================================================
// 3. MÓDULO DE ARQUEO Y CIERRE DE CAJA (CORTE X Y Z) MULTIMONEDA
// =========================================================================

window.cajaActiveShift = null;

window.openPosCajaModal = async function() {
  const modal = document.getElementById('pos-caja-modal');
  if (modal) modal.classList.remove('hidden');
  await loadCajaShiftSummary();
};

window.closePosCajaModal = function() {
  const modal = document.getElementById('pos-caja-modal');
  if (modal) modal.classList.add('hidden');
};

async function loadCajaShiftSummary() {
  try {
    const f = sysState.authenticatedPharmacy || { id: 1 };
    let data = null;
    if (!sysState.sessionToken) {
      data = {
        ok: true,
        fondo_inicial: { dop: 0, usd: 0 },
        tasa_cambio_usd: 60,
        ventas: { efectivo_dop: 0, efectivo_usd: 0, tarjeta_dop: 0, transferencia_dop: 0 },
        total_transacciones: 0,
        total_esperado_gaveta_dop: 0,
        gastos_caja: [],
      };
    } else {
      const res = await fetch(`/api/pos/caja/resumen?farmacia_id=${f.id || 1}`);
      data = await res.json();
      if (!data || !data.fondo_inicial) {
        data = {
          ok: false,
          fondo_inicial: { dop: 0, usd: 0 },
          tasa_cambio_usd: 60,
          ventas: { efectivo_dop: 0, efectivo_usd: 0, tarjeta_dop: 0, transferencia_dop: 0 },
          total_transacciones: 0,
          total_esperado_gaveta_dop: 0,
          gastos_caja: [],
        };
      }
    }
    window.cajaActiveShift = data;

    const fondoDopEl = document.getElementById('caja-fondo-dop');
    const fondoUsdEl = document.getElementById('caja-fondo-usd');
    const ventasEfecEl = document.getElementById('caja-ventas-efectivo');
    const ventasUsdEl = document.getElementById('caja-ventas-usd');
    const ventasBancosEl = document.getElementById('caja-ventas-bancos');
    const totalTxEl = document.getElementById('caja-total-tx');
    const totalEspEl = document.getElementById('caja-total-esperado');

    if (fondoDopEl) fondoDopEl.textContent = `RD$ ${(data.fondo_inicial.dop).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    if (fondoUsdEl) fondoUsdEl.textContent = `+ $${(data.fondo_inicial.usd).toFixed(2)} USD`;
    const inDop = document.getElementById('caja-input-fondo-dop');
    const inUsd = document.getElementById('caja-input-fondo-usd');
    const inTasa = document.getElementById('caja-input-tasa-usd');
    const tasaMain = document.getElementById('caja-tasa-usd');
    if (inDop) inDop.value = Number(data.fondo_inicial?.dop ?? 3000).toFixed(2);
    if (inUsd) inUsd.value = Number(data.fondo_inicial?.usd ?? 0).toFixed(2);
    if (inTasa) inTasa.value = Number(data.tasa_cambio_usd ?? 60).toFixed(2);
    if (tasaMain && data.tasa_cambio_usd) tasaMain.value = Number(data.tasa_cambio_usd).toFixed(2);
    if (typeof renderPosCajaExpenses === 'function') renderPosCajaExpenses(data);
    if (typeof checkHeldSalesWarningInCaja === 'function') checkHeldSalesWarningInCaja();

    if (ventasEfecEl) ventasEfecEl.textContent = `RD$ ${(data.ventas.efectivo_dop).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    if (ventasUsdEl) ventasUsdEl.textContent = `$${(data.ventas.efectivo_usd).toFixed(2)} USD recibidos`;

    if (ventasBancosEl) ventasBancosEl.textContent = `RD$ ${(data.ventas.tarjeta_dop + data.ventas.transferencia_dop).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    if (totalTxEl) totalTxEl.textContent = `${data.total_transacciones} transacciones hoy`;

    if (totalEspEl) totalEspEl.textContent = `RD$ ${(data.total_esperado_gaveta_dop).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
    const formEl = document.getElementById('caja-esperado-formula');
    if (formEl) {
      const fCons = Number(data.fondo_inicial?.total_consolidado_dop ?? data.fondo_inicial?.dop ?? 0);
      const vEf = Number(data.ventas?.efectivo_dop ?? 0) + Number(data.ventas?.efectivo_usd_en_dop ?? 0);
      const gastos = Number(data.total_salidas_dop ?? 0);
      formEl.textContent = `Fondo RD$ ${fCons.toLocaleString('en-US', { minimumFractionDigits: 0 })} + Efec. RD$ ${vEf.toLocaleString('en-US', { minimumFractionDigits: 0 })}${gastos > 0 ? ` − Gastos RD$ ${gastos.toLocaleString('en-US', { minimumFractionDigits: 0 })}` : ''}`;
    }

    recalculateCajaCounting();
  } catch (err) {
    showToast('Error al cargar datos de caja: ' + err.message, 'error');
  }
}

function recalculateCajaCounting() {
  const tasaInp = document.getElementById('caja-tasa-usd');
  const tasa = parseFloat(tasaInp ? tasaInp.value : 60.0) || 60.0;

  let totalDop = 0;
  let totalUsd = 0;

  const billInputs = document.querySelectorAll('.caja-bill-inp');
  billInputs.forEach(inp => {
    const val = parseFloat(inp.getAttribute('data-val') || 0);
    const cur = inp.getAttribute('data-cur');
    const count = parseInt(inp.value || 0, 10);
    if (count > 0) {
      if (cur === 'USD') {
        totalUsd += (val * count);
      } else {
        totalDop += (val * count);
      }
    }
  });

  const subDopBadge = document.getElementById('caja-subtotal-dop-badge');
  const subUsdBadge = document.getElementById('caja-subtotal-usd-badge');
  if (subDopBadge) subDopBadge.textContent = `RD$ ${totalDop.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
  if (subUsdBadge) subUsdBadge.textContent = `$ ${totalUsd.toFixed(2)} USD (= RD$ ${(totalUsd * tasa).toFixed(2)})`;

  const totalContadoConsolidado = totalDop + (totalUsd * tasa);
  const totalEsperado = window.cajaActiveShift ? window.cajaActiveShift.total_esperado_gaveta_dop : 6000.0;
  const diferencia = totalContadoConsolidado - totalEsperado;

  const card = document.getElementById('caja-diferencia-card');
  const title = document.getElementById('caja-diferencia-title');
  const desc = document.getElementById('caja-diferencia-desc');
  const amount = document.getElementById('caja-diferencia-amount');
  const icon = document.getElementById('caja-diferencia-icon');

  if (desc) desc.textContent = `Total Físico Contado: RD$ ${totalContadoConsolidado.toLocaleString('en-US', { minimumFractionDigits: 2 })} • Esperado en Gaveta: RD$ ${totalEsperado.toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  const difFormatted = Math.abs(diferencia).toLocaleString('en-US', { minimumFractionDigits: 2 });

  if (totalContadoConsolidado === 0) {
    if (card) card.className = 'p-4 rounded-2xl bg-slate-100 border-2 border-slate-300 flex items-center justify-between text-xs';
    if (title) title.textContent = 'ESTADO DEL CUADRE: INGRESA EL CONTEO DE BILLETES';
    if (amount) {
      amount.textContent = 'RD$ 0.00';
      amount.className = 'text-base font-black font-mono text-slate-700';
    }
    if (icon) icon.textContent = '⚖️';
  } else if (Math.abs(diferencia) <= 1.0) {
    if (card) card.className = 'p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-500 flex items-center justify-between text-xs animate-pulse';
    if (title) title.textContent = '✅ CAJA CUADRADA EXACTA (SIN DIFERENCIAS)';
    if (amount) {
      amount.textContent = 'RD$ 0.00';
      amount.className = 'text-base font-black font-mono text-emerald-800';
    }
    if (icon) icon.textContent = '🎯';
  } else if (diferencia > 1.0) {
    if (card) card.className = 'p-4 rounded-2xl bg-amber-50 border-2 border-amber-500 flex items-center justify-between text-xs';
    if (title) title.textContent = '⚠️ SOBRANTE DE DINERO EN CAJA';
    if (amount) {
      amount.textContent = `+RD$ ${difFormatted}`;
      amount.className = 'text-base font-black font-mono text-amber-900';
    }
    if (icon) icon.textContent = '💵';
  } else {
    if (card) card.className = 'p-4 rounded-2xl bg-rose-50 border-2 border-rose-500 flex items-center justify-between text-xs';
    if (title) title.textContent = '⛔ FALTANTE DE DINERO EN CAJA';
    if (amount) {
      amount.textContent = `-RD$ ${difFormatted}`;
      amount.className = 'text-base font-black font-mono text-rose-900';
    }
    if (icon) icon.textContent = '🚨';
  }
}

function autoFillCajaBalanced() {
  const esperado = window.cajaActiveShift ? window.cajaActiveShift.total_esperado_gaveta_dop : 6000.0;
  // Fondo base: $50 USD (= RD$ 3,000) + RD$ 3,000 pesos
  const billInputs = document.querySelectorAll('.caja-bill-inp');
  billInputs.forEach(inp => {
    const val = inp.getAttribute('data-val');
    const cur = inp.getAttribute('data-cur');
    if (cur === 'USD' && val === '50') inp.value = 1;
    else if (cur === 'DOP' && val === '1000') inp.value = 3;
    else inp.value = 0;
  });
  recalculateCajaCounting();
  showToast('⚡ Conteo de prueba cuadrado completado.', 'info');
}

async function executeCajaCorte(tipoCorte) {
  const isCorteZ = (tipoCorte === 'CORTE_Z');
  const confirmMsg = isCorteZ
    ? '¿Estás seguro de emitir el CORTE Z FISCAL DEFINITIVO? Esto cerrará el turno, abrirá la gaveta e imprimirá el comprobante final de auditoría.'
    : '¿Deseas emitir un CORTE X (Arqueo Parcial)? Se generará la auditoría sin cerrar el turno ni alterar contadores.';

  if (!confirm(confirmMsg)) return;

  const tasaInp = document.getElementById('caja-tasa-usd');
  const tasa = parseFloat(tasaInp ? tasaInp.value : 60.0) || 60.0;
  const obsInp = document.getElementById('caja-observaciones-inp');
  const paperW = document.getElementById('caja-paper-width')?.value || '80mm';

  // Recolectar desglose
  let totalDop = 0;
  let totalUsd = 0;
  const desglose = { DOP: {}, USD: {} };

  const billInputs = document.querySelectorAll('.caja-bill-inp');
  billInputs.forEach(inp => {
    const val = inp.getAttribute('data-val');
    const cur = inp.getAttribute('data-cur');
    const count = parseInt(inp.value || 0, 10);
    if (count > 0) {
      desglose[cur][val] = count;
      if (cur === 'USD') totalUsd += (parseFloat(val) * count);
      else totalDop += (parseFloat(val) * count);
    }
  });

  try {
    const f = sysState.authenticatedPharmacy || { id: 1 };
    if (String(tipoCorte || '').toUpperCase().includes('Z') && Array.isArray(sysState.heldSales) && sysState.heldSales.length > 0) {
      const okClose = confirm(`⚠️ Tienes ${sysState.heldSales.length} venta(s) en espera (F8) sin cobrar en el mostrador.\n\n¿Deseas continuar de todos modos con el Corte Z de cierre de turno?`);
      if (!okClose) return;
    }
    const res = await fetch('/api/pos/caja/corte', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: f.id || 1,
        tipo_corte: tipoCorte,
        cajero_nombre: (f && (f.usuario_actual || f.nombre)) || 'Vendedor',
        tasa_cambio_usd: tasa,
        conteo_fisico_dop: totalDop,
        conteo_fisico_usd: totalUsd,
        desglose_billetes: desglose,
        observaciones: obsInp ? obsInp.value : '',
        paper_width: paperW,
        open_drawer: isCorteZ
      })
    });

    const data = await res.json();
    playPosScanBeep(false);

    // Si fue corte Z, abrir gaveta con sonido
    if (isCorteZ) {
      showToast('🔓 Gaveta de dinero abierta automáticamente para entrega de turno.', 'success');
    }

    alert(`✅ ${tipoCorte} GENERADO CON ÉXITO
Código: ${data.codigo_cierre}
Estado: ${data.estado_cuadre}
Diferencia: RD$ ${data.diferencia_dop}

Ticket fiscal enviado a la impresora térmica.`);
    closePosCajaModal();

    // Actualizar vista previa en el modal de impresora
    const previewContainer = document.getElementById('thermal-preview-container');
    if (previewContainer && data.ticket_escpos) {
      previewContainer.textContent = data.ticket_escpos.text_preview;
    }
  } catch (err) {
    showToast(`Error al emitir ${tipoCorte}: ` + err.message, 'error');
  }
}

window.recalculateCajaCounting = recalculateCajaCounting;
window.autoFillCajaBalanced = autoFillCajaBalanced;
window.executeCajaCorte = executeCajaCorte;
window.openPosCashDrawerDirect = openPosCashDrawerDirect;
window.printTestThermalTicket = printTestThermalTicket;


// ============================================================================
// GESTIÓN DE NOTIFICACIONES WHATSAPP DE 5 DÍAS & MONITOR DE DELIVERY EN VIVO
// ============================================================================

async function triggerAllChronic5dWhatsAppAlerts() {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);

  if (!confirm('¿Desea escanear y enviar automáticamente las alertas de WhatsApp a todos los pacientes crónicos a los que les queden 5 días o menos de tratamiento?')) {
    return;
  }

  showToast('🔍 Escaneando pacientes crónicos con ≤ 5 días...', 'info');

  try {
    const res = await fetch('/api/whatsapp/cronicos-5d/disparar-todos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: farmaciaId })
    });

    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al disparar alertas');

    if (data.total_alertas_5d_enviadas === 0) {
      alert('ℹ️ No hay pacientes crónicos con 5 días o menos de medicación pendiente.');
    } else {
      let resumen = `✅ Se enviaron ${data.total_alertas_5d_enviadas} alertas de WhatsApp:

`;
      data.alertas.forEach(a => {
        resumen += `• ${a.paciente_nombre} (${a.medicamento}) — Quedan ${a.dias_restantes} días
`;
      });
      alert(resumen);
      loadChronicPatients();
    }
  } catch (err) {
    showToast('Error al enviar alertas: ' + err.message, 'error');
  }
}

async function sendChronic5dWhatsApp(patientId) {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);

  try {
    const res = await fetch('/api/whatsapp/enviar-alerta-cronico', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: farmaciaId,
        paciente_cronico_id: patientId
      })
    });

    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'No se pudo generar la alerta');

    const msg = data.alerta;
    if (msg && msg.wa_link) {
      window.open(msg.wa_link, '_blank');
      showToast(`📲 Alerta abierta para ${msg.paciente_nombre} (5 días restantes)`, 'success');
    } else {
      showToast('Alerta enviada correctamente.', 'success');
    }
  } catch (err) {
    showToast('Error al enviar WhatsApp: ' + err.message, 'error');
  }
}

// ----------------- MONITOR DE DELIVERY POS -----------------
let posDeliveryLeafletMap = null;
let posDeliveryCourierMarker = null;
let posDeliveryRouteLayer = null;
let posDeliveryInterval = null;
let activePosDeliveryOrderCode = null;

function capturePharmacyConfigGPS() {
  if (!navigator.geolocation) {
    showToast('Este navegador no soporta GPS. Usa "Ubicar por Dirección".', 'error');
    return;
  }
  showToast('📡 Obteniendo ubicación GPS exacta de tu farmacia...', 'info');
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const latEl = document.getElementById('cfg-lat');
      const lngEl = document.getElementById('cfg-lng');
      if (latEl) latEl.value = pos.coords.latitude.toFixed(6);
      if (lngEl) lngEl.value = pos.coords.longitude.toFixed(6);
      showToast('✅ Ubicación GPS de tu farmacia capturada. Pulsa "Guardar Configuración".', 'success');
    },
    () => showToast('No se pudo leer el GPS. Permite el acceso o usa "Ubicar por Dirección".', 'error'),
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

async function geocodePharmacyConfigAddress() {
  const dir = (document.getElementById('cfg-address')?.value || '').trim();
  const sec = (document.getElementById('cfg-sector')?.value || '').trim();
  const q = [dir, sec, 'República Dominicana'].filter(Boolean).join(', ');
  if (!dir && !sec) {
    showToast('Escribe primero la dirección y el sector de la farmacia.', 'error');
    return;
  }
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=do&q=${encodeURIComponent(q)}`);
    const arr = await res.json();
    if (Array.isArray(arr) && arr.length > 0) {
      const latEl = document.getElementById('cfg-lat');
      const lngEl = document.getElementById('cfg-lng');
      if (latEl) latEl.value = parseFloat(arr[0].lat).toFixed(6);
      if (lngEl) lngEl.value = parseFloat(arr[0].lon).toFixed(6);
      showToast('✅ Coordenadas encontradas para la dirección de tu farmacia. Pulsa "Guardar Configuración".', 'success');
    } else {
      showToast('No se encontraron coordenadas para esa dirección. Intenta con el sector o usa GPS actual.', 'error');
    }
  } catch (e) {
    showToast('No se pudo consultar el mapa en este momento.', 'error');
  }
}

async function fetchOsrmRoadRoute(points) {
  // points: [{lat, lng}, ...] -> devuelve { latlngs, distanceKm, durationMin } o null si falla
  try {
    const cleanPts = (points || []).filter((p) => p && isFinite(p.lat) && isFinite(p.lng));
    if (cleanPts.length < 2) return null;
    const coordStr = cleanPts.map((p) => `${p.lng},${p.lat}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson`;
    const res = await fetch(url);
    const json = await res.json();
    if (json && json.code === 'Ok' && json.routes && json.routes[0] && json.routes[0].geometry) {
      const coords = json.routes[0].geometry.coordinates || [];
      return {
        latlngs: coords.map((c) => [c[1], c[0]]),
        distanceKm: Math.round((json.routes[0].distance / 1000) * 100) / 100,
        durationMin: Math.max(1, Math.round(json.routes[0].duration / 60)),
      };
    }
  } catch (e) {}
  return null;
}

function showPosDeliveryEmptyState(couriersCount = 0) {
  activePosDeliveryOrderCode = null;
  if (posDeliveryInterval) {
    clearInterval(posDeliveryInterval);
    posDeliveryInterval = null;
  }
  document.getElementById('pos-delivery-empty-state')?.classList.remove('hidden');
  document.getElementById('pos-delivery-active-view')?.classList.add('hidden');
  const orderEl = document.getElementById('pos-delivery-modal-order');
  const badgeEl = document.getElementById('pos-delivery-modal-status-badge');
  const noteEl = document.getElementById('pos-delivery-empty-couriers-note');
  if (orderEl) orderEl.textContent = 'Sin pedidos activos';
  if (badgeEl) {
    badgeEl.textContent = 'SIN PEDIDOS';
    badgeEl.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-600 text-white uppercase';
  }
  if (noteEl) {
    noteEl.textContent = couriersCount > 0
      ? `✅ Tienes ${couriersCount} repartidor(es) delivery registrado(s) listo(s) con GPS en la App.`
      : 'ℹ️ No tienes ningún delivery registrado todavía (0). Tu repartidor debe registrarse en la App de clientes ("🛵 Panel Repartidor → Registrarme como Delivery") para activar el rastreo por GPS de su celular.';
  }
}

async function openPosDeliveryTrackingModal(codigoOrden = null) {
  const modal = document.getElementById('pos-delivery-tracking-modal');
  if (modal) modal.classList.remove('hidden');

  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);

  try {
    const [ordersRes, couriersRes] = await Promise.all([
      fetch(`/api/delivery/pedidos-pendientes?farmacia_id=${farmaciaId}&estado=TODOS`),
      fetch(`/api/delivery/repartidores?farmacia_id=${farmaciaId}`).catch(() => null),
    ]);
    const ordersJson = await ordersRes.json();
    const realOrders = (ordersJson && ordersJson.ok && Array.isArray(ordersJson.pedidos)) ? ordersJson.pedidos : [];

    let couriersCount = 0;
    if (couriersRes) {
      try {
        const cJson = await couriersRes.json();
        const reps = (cJson && cJson.ok && Array.isArray(cJson.repartidores)) ? cJson.repartidores : [];
        sysState.deliveryCouriers = reps;
        couriersCount = reps.length;
      } catch (e) {}
    }

    if (!realOrders.length) {
      showPosDeliveryEmptyState(couriersCount);
      return;
    }

    const sel = document.getElementById('pos-delivery-order-select');
    if (sel) {
      sel.innerHTML = realOrders.map((o) => {
        const stLabel = o.estado_delivery === 'EN_CAMINO' ? '🛵 En Camino' : (o.estado_delivery === 'ENTREGADO' ? '✅ Entregado' : '📦 En Farmacia');
        return `<option value="${escapeBarcodeXml(o.codigo_orden)}">#${escapeBarcodeXml(o.codigo_orden)} — ${escapeBarcodeXml(o.cliente_nombre || 'Cliente')} (${stLabel})</option>`;
      }).join('');
    }

    const preferred =
      (codigoOrden && realOrders.find((o) => o.codigo_orden === codigoOrden)) ||
      realOrders.find((o) => o.estado_delivery === 'EN_CAMINO') ||
      realOrders.find((o) => o.estado_delivery !== 'ENTREGADO') ||
      realOrders[0];

    activePosDeliveryOrderCode = preferred.codigo_orden;
    if (sel) sel.value = activePosDeliveryOrderCode;

    document.getElementById('pos-delivery-empty-state')?.classList.add('hidden');
    document.getElementById('pos-delivery-active-view')?.classList.remove('hidden');

    await refreshPosDeliveryTrackingData(activePosDeliveryOrderCode);
  } catch (err) {
    showPosDeliveryEmptyState(0);
    showToast('Error al consultar pedidos de delivery: ' + err.message, 'error');
  }
}

function onPosDeliveryOrderSelectChange(orderCode) {
  if (!orderCode) return;
  activePosDeliveryOrderCode = orderCode;
  refreshPosDeliveryTrackingData(orderCode);
}

function closePosDeliveryTrackingModal() {
  const modal = document.getElementById('pos-delivery-tracking-modal');
  if (modal) modal.classList.add('hidden');
  if (posDeliveryInterval) {
    clearInterval(posDeliveryInterval);
    posDeliveryInterval = null;
  }
}

async function refreshPosDeliveryTrackingData(codigoOrden) {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);
  if (!codigoOrden) {
    showPosDeliveryEmptyState(0);
    return;
  }

  try {
    const trackUrl = `/api/delivery/tracking?farmacia_id=${farmaciaId}&codigo_orden=${encodeURIComponent(codigoOrden)}`;
    const res = await fetch(trackUrl);
    const data = await res.json();
    if (!data.ok) {
      showPosDeliveryEmptyState(0);
      return;
    }

    document.getElementById('pos-delivery-empty-state')?.classList.add('hidden');
    document.getElementById('pos-delivery-active-view')?.classList.remove('hidden');

    renderPosDeliveryTrackingUI(data);
    await initPosDeliveryLeafletMap(data);
    populatePosCourierAssignSelect(data);

    if (posDeliveryInterval) clearInterval(posDeliveryInterval);
    posDeliveryInterval = setInterval(async () => {
      if (!activePosDeliveryOrderCode) return;
      try {
        const liveRes = await fetch(`/api/delivery/tracking?farmacia_id=${farmaciaId}&codigo_orden=${encodeURIComponent(activePosDeliveryOrderCode)}`);
        const liveData = await liveRes.json();
        if (liveData && liveData.ok) {
          renderPosDeliveryTrackingUI(liveData);
          const repPt = liveData.puntos && liveData.puntos.repartidor_actual;
          if (posDeliveryCourierMarker && repPt && repPt.lat && repPt.lng) {
            posDeliveryCourierMarker.setLatLng([repPt.lat, repPt.lng]);
          }
        }
      } catch (e) {}
    }, 4000);
  } catch (err) {
    showToast('Error al consultar delivery: ' + err.message, 'error');
  }
}

function renderPosDeliveryTrackingUI(data) {
  const orderEl = document.getElementById('pos-delivery-modal-order');
  const badgeEl = document.getElementById('pos-delivery-modal-status-badge');
  const clientEl = document.getElementById('pos-delivery-modal-client');
  const addrEl = document.getElementById('pos-delivery-modal-address');
  const coordsEl = document.getElementById('pos-delivery-modal-coords');
  const phoneEl = document.getElementById('pos-delivery-modal-phone');
  const courierNameEl = document.getElementById('pos-delivery-modal-courier-name');
  const courierVehEl = document.getElementById('pos-delivery-modal-courier-vehicle');
  const courierPhoneEl = document.getElementById('pos-delivery-modal-courier-phone');
  const etaEl = document.getElementById('pos-delivery-modal-eta');
  const selectEl = document.getElementById('pos-delivery-status-select');

  const st = data.estado_delivery || 'LISTO_PARA_ENTREGA';
  if (orderEl) orderEl.textContent = data.codigo_orden;
  if (badgeEl) {
    badgeEl.textContent = st === 'EN_CAMINO' ? '🛵 EN CAMINO' : (st === 'ENTREGADO' ? '✅ ENTREGADO' : '📦 EN FARMACIA');
    if (st === 'ENTREGADO') {
      badgeEl.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-400 text-slate-950 uppercase';
    } else if (st === 'EN_CAMINO') {
      badgeEl.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 uppercase animate-pulse';
    } else {
      badgeEl.className = 'px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-400 text-slate-950 uppercase';
    }
  }
  if (clientEl) clientEl.textContent = data.cliente_nombre || 'Cliente';
  if (addrEl) addrEl.textContent = data.cliente_direccion || 'Dirección no registrada';
  const dst = data.puntos && data.puntos.destino;
  if (coordsEl && dst) coordsEl.textContent = `GPS: ${Number(dst.lat).toFixed(5)}, ${Number(dst.lng).toFixed(5)}`;
  if (phoneEl) phoneEl.textContent = data.cliente_telefono ? `📞 ${data.cliente_telefono}` : '';

  if (data.repartidor) {
    if (courierNameEl) courierNameEl.textContent = data.repartidor.nombre || 'Por asignar';
    if (courierVehEl) courierVehEl.textContent = data.repartidor.vehiculo || 'Delivery Farmacia';
    if (courierPhoneEl) courierPhoneEl.textContent = data.repartidor.telefono ? `📞 ${data.repartidor.telefono}` : '';
  }

  const eta = data.puntos?.repartidor_actual?.eta_minutos ?? data.eta_minutos ?? 0;
  const dist = data.puntos?.repartidor_actual?.distancia_km ?? data.distancia_km ?? 0;
  if (etaEl) {
    etaEl.textContent = st === 'ENTREGADO'
      ? '¡Pedido Entregado!'
      : (dist > 0 ? `${dist.toFixed(1)} km • ~${eta} min` : `~${eta || 5} min`);
  }
  if (selectEl) {
    selectEl.value = (st === 'PREPARANDO') ? 'LISTO_PARA_ENTREGA' : st;
  }

  const stepperContainer = document.getElementById('pos-delivery-stepper-container');
  if (stepperContainer && Array.isArray(data.stepper)) {
    stepperContainer.innerHTML = data.stepper.map((s) => {
      const bg = s.completado ? 'bg-emerald-500 text-white' : (s.activo ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-500 animate-pulse' : 'bg-slate-200 text-slate-500');
      const icon = s.completado ? '✓' : (s.activo ? '🛵' : s.paso);
      return `
        <div class="p-2.5 rounded-xl border border-slate-200 text-center ${s.activo ? 'bg-amber-50/60' : 'bg-white'}">
          <div class="w-6 h-6 rounded-full mx-auto flex items-center justify-center text-xs font-black mb-1 ${bg}">
            ${icon}
          </div>
          <p class="text-[10px] font-extrabold text-slate-900 leading-tight">${s.titulo}</p>
          <span class="text-[9px] text-slate-400">${s.hora || ''}</span>
        </div>
      `;
    }).join('');
  }
}

async function initPosDeliveryLeafletMap(data) {
  if (typeof L === 'undefined') return;
  const container = document.getElementById('pos-delivery-leaflet-map');
  if (!container || !data || !data.puntos) return;

  const farmaciaPt = data.puntos.origen;
  const pacientePt = data.puntos.destino;
  const repPt = data.puntos.repartidor_actual || farmaciaPt;

  if (!posDeliveryLeafletMap) {
    posDeliveryLeafletMap = L.map('pos-delivery-leaflet-map').setView([pacientePt.lat, pacientePt.lng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© OpenStreetMap'
    }).addTo(posDeliveryLeafletMap);
  }
  setTimeout(() => posDeliveryLeafletMap && posDeliveryLeafletMap.invalidateSize(), 120);

  posDeliveryLeafletMap.eachLayer((layer) => {
    if (layer instanceof L.Marker || layer instanceof L.Polyline) {
      posDeliveryLeafletMap.removeLayer(layer);
    }
  });

  // 1. Marcador Cliente (Destino exacto que coincide con su dirección)
  const clientIcon = L.divIcon({
    html: '<div style="background:#e11d48; color:white; border-radius:50%; width:34px; height:34px; display:flex; align-items:center; justify-content:center; font-size:17px; border:2px solid white; box-shadow:0 3px 8px rgba(225,29,72,0.5)">📍</div>',
    className: '',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
  L.marker([pacientePt.lat, pacientePt.lng], { icon: clientIcon })
    .addTo(posDeliveryLeafletMap)
    .bindPopup(`<b>📍 1. Cliente: ${escapeBarcodeXml(data.cliente_nombre || '')}</b><br>${escapeBarcodeXml(data.cliente_direccion || '')}`);

  // 2. Marcador Farmacia (Origen real)
  const phIcon = L.divIcon({
    html: '<div style="background:#0f766e; color:white; border-radius:50%; width:34px; height:34px; display:flex; align-items:center; justify-content:center; font-size:17px; border:2px solid white; box-shadow:0 3px 8px rgba(15,118,110,0.45)">🏥</div>',
    className: '',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
  L.marker([farmaciaPt.lat, farmaciaPt.lng], { icon: phIcon })
    .addTo(posDeliveryLeafletMap)
    .bindPopup(`<b>🏥 2. ${escapeBarcodeXml(farmaciaPt.nombre || 'Farmacia')}</b><br>${escapeBarcodeXml(farmaciaPt.direccion || 'Punto de salida')}`);

  // 3. Marcador Repartidor (en farmacia o avanzando en ruta real)
  const repLabel = data.estado_delivery === 'EN_CAMINO'
    ? 'En camino hacia el cliente'
    : (data.estado_delivery === 'ENTREGADO' ? 'Entregado en destino' : 'En farmacia listo para salir');
  const courierIcon = L.divIcon({
    html: '<div style="background:#f59e0b; color:white; border-radius:50%; width:36px; height:36px; display:flex; align-items:center; justify-content:center; font-size:19px; border:3px solid white; box-shadow:0 3px 10px rgba(245,158,11,0.6)">🛵</div>',
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });
  posDeliveryCourierMarker = L.marker([repPt.lat, repPt.lng], { icon: courierIcon })
    .addTo(posDeliveryLeafletMap)
    .bindPopup(`<b>🛵 ${escapeBarcodeXml((data.repartidor && data.repartidor.nombre) || 'Delivery Farmacia')}</b><br>${repLabel}`)
    .openPopup();

  // Trazar RUTA VIAL REAL (OSRM) desde Farmacia -> Repartidor -> Cliente
  const roadPoints = data.estado_delivery === 'EN_CAMINO'
    ? [farmaciaPt, repPt, pacientePt]
    : [farmaciaPt, pacientePt];
  const osrm = await fetchOsrmRoadRoute(roadPoints);
  if (osrm && osrm.latlngs.length >= 2) {
    posDeliveryRouteLayer = L.polyline(osrm.latlngs, { color: '#0d9488', weight: 5, opacity: 0.9 }).addTo(posDeliveryLeafletMap);
    posDeliveryLeafletMap.fitBounds(posDeliveryRouteLayer.getBounds(), { padding: [36, 36] });
    const etaEl = document.getElementById('pos-delivery-modal-eta');
    if (etaEl && data.estado_delivery !== 'ENTREGADO') {
      etaEl.textContent = `${osrm.distanceKm.toFixed(1)} km • ~${osrm.durationMin} min`;
    }
  } else {
    const fallback = [[farmaciaPt.lat, farmaciaPt.lng], [repPt.lat, repPt.lng], [pacientePt.lat, pacientePt.lng]];
    posDeliveryRouteLayer = L.polyline(fallback, { color: '#0d9488', weight: 4, dashArray: '6, 6' }).addTo(posDeliveryLeafletMap);
    posDeliveryLeafletMap.fitBounds(L.latLngBounds(fallback), { padding: [36, 36] });
  }
}

async function updatePosDeliveryStatusBtn() {
  if (!activePosDeliveryOrderCode) {
    showToast('No hay ningún pedido de delivery activo seleccionado.', 'error');
    return;
  }
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const farmaciaId = Number(f.id || 1);
  const select = document.getElementById('pos-delivery-status-select');
  if (!select) return;

  const nuevoEstado = select.value;
  try {
    const res = await fetch('/api/delivery/actualizar-estado', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: farmaciaId,
        codigo_orden: activePosDeliveryOrderCode,
        estado: nuevoEstado
      })
    });

    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al actualizar estado');

    showToast(`✅ Despacho actualizado a ${nuevoEstado}`, 'success');
    refreshPosDeliveryTrackingData(activePosDeliveryOrderCode);
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

window.triggerAllChronic5dWhatsAppAlerts = triggerAllChronic5dWhatsAppAlerts;
window.sendChronic5dWhatsApp = sendChronic5dWhatsApp;
window.openPosDeliveryTrackingModal = openPosDeliveryTrackingModal;
window.closePosDeliveryTrackingModal = closePosDeliveryTrackingModal;
window.updatePosDeliveryStatusBtn = updatePosDeliveryStatusBtn;
window.onPosDeliveryOrderSelectChange = onPosDeliveryOrderSelectChange;
window.capturePharmacyConfigGPS = capturePharmacyConfigGPS;
window.geocodePharmacyConfigAddress = geocodePharmacyConfigAddress;


// ============================================================================
// FUNCIONES DEL CONTROL DE ROLES Y PERMISOS (RBAC) & LIBRO DE PSICOTRÓPICOS
// ============================================================================

function toggleRbacQuickSwitchDropdown() {
  const menu = document.getElementById('rbac-quick-switch-menu');
  if (menu) menu.classList.toggle('hidden');
}

async function switchActiveRoleQuickly(newRole) {
  toggleRbacQuickSwitchDropdown();
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const fid = Number(f.id || 1);

  let username = 'admin';
  if (newRole === 'REGENTE') username = 'regente';
  else if (newRole === 'CAJERO') username = 'cajero';

  showToast(`Cambiando a perfil ${newRole}...`, 'info');
  await quickDirectLogin(fid, username, '123456');
}

// ----------------- MODAL DE PSICOTRÓPICOS (LEY 50-88) -----------------
let pendingPsicoAuthProduct = null;
let pendingPsicoAuthPresentation = 'UNIDAD';

function getFormattedRealRegenteName() {
  const cfg = sysState.pharmacyConfig || sysState.authenticatedPharmacy || {};
  const nom = String(cfg.regente_nombre || '').trim();
  const ex = String(cfg.regente_exequatur || '').trim();
  if (!nom) return '';
  return ex ? `${nom} (Exequátur #${ex})` : nom;
}

function renderPsicoRegenteHeader() {
  const el = document.getElementById('psico-regente-name');
  if (!el) return;
  const full = getFormattedRealRegenteName();
  if (full) {
    el.textContent = full;
    el.className = 'font-extrabold text-purple-950';
  } else {
    el.textContent = 'Sin regente asignado (haz clic en Configurar Regente)';
    el.className = 'font-bold text-amber-700';
  }
}

function togglePsicoRegenteEditor() {
  const ed = document.getElementById('psico-regente-editor');
  if (!ed) return;
  const willShow = ed.classList.contains('hidden');
  ed.classList.toggle('hidden');
  if (willShow) {
    const cfg = sysState.pharmacyConfig || sysState.authenticatedPharmacy || {};
    const nInp = document.getElementById('psico-edit-regente-nombre');
    const eInp = document.getElementById('psico-edit-regente-exequatur');
    if (nInp) {
      nInp.value = cfg.regente_nombre || '';
      nInp.focus();
    }
    if (eInp) eInp.value = cfg.regente_exequatur || '';
  }
}

async function savePsicoRealRegente() {
  const nInp = document.getElementById('psico-edit-regente-nombre');
  const eInp = document.getElementById('psico-edit-regente-exequatur');
  const nom = (nInp?.value || '').trim();
  const ex = (eInp?.value || '').trim();
  if (!nom) {
    showToast('Escribe el nombre real del Regente Farmacéutico.', 'error');
    if (nInp) nInp.focus();
    return;
  }
  const fid = Number((sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1);
  try {
    const res = await fetch('/api/pharmacy/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        regente_nombre: nom,
        regente_exequatur: ex,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      showToast(data.error || 'No se pudo guardar el Regente.', 'error');
      return;
    }
    if (sysState.pharmacyConfig) {
      sysState.pharmacyConfig.regente_nombre = nom;
      sysState.pharmacyConfig.regente_exequatur = ex;
    }
    if (sysState.authenticatedPharmacy) {
      sysState.authenticatedPharmacy.regente_nombre = nom;
      sysState.authenticatedPharmacy.regente_exequatur = ex;
    }
    const cfgN = document.getElementById('cfg-regente-nombre');
    const cfgE = document.getElementById('cfg-regente-exequatur');
    if (cfgN) cfgN.value = nom;
    if (cfgE) cfgE.value = ex;

    renderPsicoRegenteHeader();
    document.getElementById('psico-regente-editor')?.classList.add('hidden');
    showToast(`✅ Regente guardado: ${getFormattedRealRegenteName()}`, 'success');
  } catch (err) {
    showToast('Error de conexión al guardar el Regente.', 'error');
  }
}
window.togglePsicoRegenteEditor = togglePsicoRegenteEditor;
window.savePsicoRealRegente = savePsicoRealRegente;

async function openPosPsicotropicosModal() {
  const modal = document.getElementById('pos-psicotropicos-modal');
  if (modal) modal.classList.remove('hidden');
  try {
    const fid = Number((sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1);
    const r = await fetch(`/api/pharmacy/config?farmacia_id=${fid}`);
    const d = await r.json();
    if (d && d.ok && d.config) {
      sysState.pharmacyConfig = d.config;
    }
  } catch (e) {}
  renderPsicoRegenteHeader();
  loadPosPsicotropicosLibro();
  populatePsicotropicosSelect();
}

function closePosPsicotropicosModal() {
  const modal = document.getElementById('pos-psicotropicos-modal');
  if (modal) modal.classList.add('hidden');
}

function togglePsicoNewEntryForm() {
  const f = document.getElementById('psico-new-entry-container');
  if (f) f.classList.toggle('hidden');
}

function populatePsicotropicosSelect() {
  const sel = document.getElementById('psico-form-prod-id');
  if (!sel) return;
  const psicos = (sysState.products || []).filter(p => p.es_psicotropico || (p.categoria && p.categoria.toLowerCase().includes('psicotr')));
  sel.innerHTML = psicos.map(p => `
    <option value="${p.id}">${p.nombre_comercial} (Stock: ${p.inventario?.stock_total_unidades || p.stock_total_unidades || 0}u)</option>
  `).join('');
}

async function loadPosPsicotropicosLibro() {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const tbody = document.getElementById('psico-table-tbody');
  if (!tbody) return;

  try {
    const res = await fetch(`/api/psicotropicos/libro?farmacia_id=${f.id || 1}`);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al cargar libro');

    const items = data.libro || [];
    if (!items.length) {
      tbody.innerHTML = `<tr><td colspan="8" class="py-8 text-center text-slate-400">No hay movimientos registrados en el Libro Oficial de Psicotrópicos.</td></tr>`;
      return;
    }

    tbody.innerHTML = items.map(item => {
      let movBadge = '<span class="px-2 py-0.5 rounded-full font-black text-[10px] bg-emerald-100 text-emerald-900">📦 ENTRADA</span>';
      if (item.tipo_movimiento === 'SALIDA_VENTA') {
        movBadge = '<span class="px-2 py-0.5 rounded-full font-black text-[10px] bg-rose-100 text-rose-900">🩺 SALIDA RECETA</span>';
      } else if (item.tipo_movimiento === 'AJUSTE') {
        movBadge = '<span class="px-2 py-0.5 rounded-full font-black text-[10px] bg-amber-100 text-amber-900">⚖️ AJUSTE</span>';
      }

      return `
        <tr class="hover:bg-slate-50 transition">
          <td class="py-2.5 px-3 font-mono text-[11px] text-slate-500">
            <span class="font-bold text-slate-900">#${item.id}</span> • ${item.fecha_registro}
          </td>
          <td class="py-2.5 px-3 font-extrabold text-purple-950">${item.medicamento_nombre}</td>
          <td class="py-2.5 px-2 text-center">${movBadge}</td>
          <td class="py-2.5 px-2 text-center font-mono font-black text-slate-800">${item.cantidad_unidades}u</td>
          <td class="py-2.5 px-2 text-center font-mono font-black text-purple-900 bg-purple-50/50">${item.saldo_nuevo}u</td>
          <td class="py-2.5 px-3 font-mono text-[11px] text-slate-600">
            <span class="font-bold text-slate-900">${item.receta_numero || 'Sin Receta'}</span><br>
            <span class="text-[10px] text-slate-500">${item.medico_nombre || '-'} (${item.medico_exequatur || '-'})</span>
          </td>
          <td class="py-2.5 px-3 text-[11px] text-slate-700">
            <span class="font-bold">${item.paciente_nombre || 'N/A'}</span><br>
            <span class="font-mono text-[10px] text-slate-500">${item.paciente_cedula || '-'}</span>
          </td>
          <td class="py-2.5 px-3 text-[11px] text-purple-900 font-semibold">${item.regente_responsable}</td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    showToast('Error cargando libro de psicotrópicos: ' + err.message, 'error');
  }
}

async function submitPsicoMovement(event) {
  event.preventDefault();
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const prodId = document.getElementById('psico-form-prod-id').value;
  const tipo = document.getElementById('psico-form-tipo').value;
  const cant = document.getElementById('psico-form-cantidad').value;
  const receta = document.getElementById('psico-form-receta').value;
  const medico = document.getElementById('psico-form-medico').value;
  const exequatur = document.getElementById('psico-form-exequatur').value;
  const paciente = document.getElementById('psico-form-paciente').value;
  const obs = document.getElementById('psico-form-obs').value;
  const actorRole = sysState.authenticatedPharmacy ? (sysState.authenticatedPharmacy.rol_actual || 'REGENTE') : 'REGENTE';

  try {
    const res = await fetch('/api/psicotropicos/registrar-movimiento', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: f.id || 1,
        producto_id: prodId,
        tipo_movimiento: tipo,
        cantidad_unidades: cant,
        receta_numero: receta,
        medico_nombre: medico,
        medico_exequatur: exequatur,
        paciente_nombre: paciente,
        regente_responsable: getFormattedRealRegenteName(),
        observaciones: obs,
        actor_role: actorRole
      })
    });

    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al registrar');

    showToast('✅ Movimiento registrado en el Libro Oficial de Psicotrópicos.', 'success');
    togglePsicoNewEntryForm();
    loadPosPsicotropicosLibro();
    loadSysProducts(f.id || 1);
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

// ----------------- AUTORIZACIÓN DE PSICOTRÓPICO PARA CAJERO -----------------
function openPsicotropicoAuthModal(product, presentation) {
  pendingPsicoAuthProduct = product;
  pendingPsicoAuthPresentation = presentation;

  document.getElementById('psico-auth-product-title').textContent = `${product.nombre_comercial} (${presentation})`;
  document.getElementById('psico-auth-product-id').value = product.id;
  document.getElementById('psico-auth-receta').value = '';
  document.getElementById('psico-auth-medico').value = '';
  document.getElementById('psico-auth-exequatur').value = '';
  document.getElementById('psico-auth-cedula').value = '';
  document.getElementById('psico-auth-regente-pin').value = '';

  const modal = document.getElementById('pos-psicotropico-auth-modal');
  if (modal) modal.classList.remove('hidden');
}

function closePsicotropicoAuthModal() {
  const modal = document.getElementById('pos-psicotropico-auth-modal');
  if (modal) modal.classList.add('hidden');
  pendingPsicoAuthProduct = null;
}

async function submitPsicotropicoAuthorization(event) {
  event.preventDefault();
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const prodId = document.getElementById('psico-auth-product-id').value;
  const receta = document.getElementById('psico-auth-receta').value;
  const medico = document.getElementById('psico-auth-medico').value;
  const exequatur = document.getElementById('psico-auth-exequatur').value;
  const cedula = document.getElementById('psico-auth-cedula').value;
  const pin = document.getElementById('psico-auth-regente-pin').value;

  try {
    const res = await fetch('/api/psicotropicos/autorizar-despacho', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: f.id || 1,
        producto_id: prodId,
        cantidad_unidades: 1,
        receta_numero: receta,
        medico_nombre: medico,
        medico_exequatur: exequatur,
        paciente_cedula: cedula,
        clave_regente: pin,
        regente_usuario: 'regente'
      })
    });

    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Autorización rechazada');

    showToast(`✅ Autorizado por ${data.autorizado_por}: Receta #${receta} registrada en Libro Oficial.`, 'success');
    closePsicotropicoAuthModal();

    if (pendingPsicoAuthProduct) {
      pendingPsicoAuthProduct._autorizado_por_regente = true;
      addProductToPosCart(pendingPsicoAuthProduct, pendingPsicoAuthPresentation);
      pendingPsicoAuthProduct._autorizado_por_regente = false;
    }
  } catch (err) {
    showToast('Error de autorización: ' + err.message, 'error');
  }
}

// ----------------- GESTIÓN DE PERSONAL Y ROLES (ADMINISTRADOR) -----------------
function openPosStaffRbacModal() {
  const modal = document.getElementById('pos-staff-rbac-modal');
  if (modal) modal.classList.remove('hidden');
  loadPosStaffUsers();
}

function closePosStaffRbacModal() {
  const modal = document.getElementById('pos-staff-rbac-modal');
  if (modal) modal.classList.add('hidden');
}

async function loadPosStaffUsers() {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const tbody = document.getElementById('staff-table-tbody');
  if (!tbody) return;

  try {
    const res = await fetch(`/api/staff/users?farmacia_id=${f.id || 1}`);
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al cargar personal');

    tbody.innerHTML = (data.users || []).map(u => {
      let roleBadge = '<span class="px-2 py-0.5 rounded-full font-black text-[10px] bg-amber-100 text-amber-900 border border-amber-300">🛡️ ADMINISTRADOR</span>';
      if (u.rol === 'REGENTE') {
        roleBadge = '<span class="px-2 py-0.5 rounded-full font-black text-[10px] bg-teal-100 text-teal-900 border border-teal-300">🩺 REGENTE</span>';
      } else if (u.rol === 'CAJERO') {
        roleBadge = '<span class="px-2 py-0.5 rounded-full font-black text-[10px] bg-sky-100 text-sky-900 border border-sky-300">👤 CAJERO</span>';
      }

      let permsSummary = 'Acceso total a precios, arqueos, quejas y reportes';
      if (u.rol === 'REGENTE') permsSummary = 'Psicotrópicos Ley 50-88, alertas clínicas e inventario';
      else if (u.rol === 'CAJERO') permsSummary = 'Solo ventas mostrador POS y consulta de catálogo';

      return `
        <tr class="hover:bg-slate-50 transition">
          <td class="py-2.5 px-3 font-mono font-bold text-slate-800">${u.username}</td>
          <td class="py-2.5 px-3 font-extrabold text-slate-900">${u.nombre_completo}</td>
          <td class="py-2.5 px-2 text-center">${roleBadge}</td>
          <td class="py-2.5 px-3 text-[11px] text-slate-600">${permsSummary}</td>
          <td class="py-2.5 px-3 text-right">
            <button type="button" onclick="openSwitchAccountModal('${u.username}'); closePosStaffRbacModal();" class="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[10px] border border-indigo-200 transition cursor-pointer">
              Iniciar Sesión
            </button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    showToast('Error cargando personal: ' + err.message, 'error');
  }
}

async function submitStaffUser(event) {
  event.preventDefault();
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const nombre = document.getElementById('staff-form-nombre').value;
  const username = document.getElementById('staff-form-username').value;
  const rol = document.getElementById('staff-form-rol').value;
  const claveEl = document.getElementById('staff-form-clave');
  const clave = claveEl ? claveEl.value.trim() : '123456';

  try {
    const res = await fetch('/api/staff/save-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: f.id || 1,
        nombre_completo: nombre,
        username: username,
        rol: rol,
        clave: clave || '123456',
        actor_role: 'ADMINISTRADOR'
      })
    });

    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Error al guardar personal');

    showToast(`✅ Personal '${username}' guardado como ${rol}.`, 'success');
    document.getElementById('staff-form-nombre').value = '';
    document.getElementById('staff-form-username').value = '';
    loadPosStaffUsers();
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

window.toggleRbacQuickSwitchDropdown = toggleRbacQuickSwitchDropdown;
window.switchActiveRoleQuickly = switchActiveRoleQuickly;
window.openPosPsicotropicosModal = openPosPsicotropicosModal;
window.closePosPsicotropicosModal = closePosPsicotropicosModal;
window.togglePsicoNewEntryForm = togglePsicoNewEntryForm;
window.submitPsicoMovement = submitPsicoMovement;
window.loadPosPsicotropicosLibro = loadPosPsicotropicosLibro;
window.openPsicotropicoAuthModal = openPsicotropicoAuthModal;
window.closePsicotropicoAuthModal = closePsicotropicoAuthModal;
window.submitPsicotropicoAuthorization = submitPsicotropicoAuthorization;
window.openPosStaffRbacModal = openPosStaffRbacModal;
window.closePosStaffRbacModal = closePosStaffRbacModal;
window.loadPosStaffUsers = loadPosStaffUsers;
window.submitStaffUser = submitStaffUser;


// =========================================================================
// PEDIDOS Y REABASTECIMIENTO A DROGUERIAS
// =========================================================================

let posRestockCache = [];

async function openPosRestockModal() {
  const modal = document.getElementById('pos-restock-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.style.display = 'flex';
  await fetchRestockData();
}

function closePosRestockModal() {
  const modal = document.getElementById('pos-restock-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.style.display = 'none';
}

async function fetchRestockData() {
  const farmaciaId = (sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1;
  const daysSelect = document.getElementById('restock-filter-days');
  const dias = daysSelect ? parseInt(daysSelect.value, 10) || 30 : 30;
  const tbody = document.getElementById('restock-table-tbody');
  if (tbody) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center py-8 text-slate-400">⏳ Consultando ritmo de ventas y stock para reabastecimiento...</td></tr>';
  }

  try {
    const res = await fetch(`/api/pos/reabastecimiento/sugerencias?farmacia_id=${farmaciaId}&dias_cobertura=${dias}`);
    const data = await res.json();
    if (!data.ok) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="8" class="text-center py-6 text-rose-500 font-bold">${data.error || 'Error al obtener sugerencias.'}</td></tr>`;
      return;
    }

    posRestockCache = data.sugerencias || [];

    // Actualizar KPIs
    const kpiTot = document.getElementById('restock-card-total-prods');
    const kpiCrit = document.getElementById('restock-card-criticos');
    const kpiBajo = document.getElementById('restock-card-bajo-stock');
    const kpiDop = document.getElementById('restock-card-total-dop');
    const kpiUsd = document.getElementById('restock-card-total-usd');
    const badge = document.getElementById('pos-restock-badge');

    if (kpiTot) kpiTot.textContent = data.total_items_sugeridos || posRestockCache.length;
    if (kpiCrit) kpiCrit.textContent = data.items_criticos_agotados || 0;
    if (kpiBajo) kpiBajo.textContent = data.items_stock_bajo || 0;
    if (kpiDop) kpiDop.textContent = typeof formatRD === 'function' ? formatRD(data.costo_total_estimado_rd || 0) : `RD$ ${(data.costo_total_estimado_rd || 0).toFixed(2)}`;
    if (kpiUsd) kpiUsd.textContent = `$${(data.costo_total_estimado_usd || 0).toFixed(2)} USD`;
    if (badge) badge.textContent = data.total_items_sugeridos || posRestockCache.length;

    // Poblar selector de laboratorios
    const labSel = document.getElementById('restock-filter-lab');
    if (labSel) {
      const currentLab = labSel.value;
      const labs = [...new Set(posRestockCache.map(i => i.laboratorio).filter(Boolean))].sort();
      labSel.innerHTML = '<option value="">Todas las Droguerías / Laboratorios</option>' +
        labs.map(l => `<option value="${l}">${l}</option>`).join('');
      if (labs.includes(currentLab)) labSel.value = currentLab;
    }

    renderRestockTable(posRestockCache);
  } catch (err) {
    console.error('Error fetching restock data:', err);
    if (tbody) tbody.innerHTML = '<tr><td colspan="8" class="text-center py-6 text-rose-500 font-bold">Error de conexión al cargar reabastecimiento.</td></tr>';
  }
}

function filterRestockGrid() {
  const labSel = document.getElementById('restock-filter-lab');
  const selectedLab = labSel ? labSel.value : '';
  const filtered = selectedLab ? posRestockCache.filter(i => i.laboratorio === selectedLab) : posRestockCache;
  renderRestockTable(filtered);
}

function renderRestockTable(items) {
  const tbody = document.getElementById('restock-table-tbody');
  if (!tbody) return;

  if (!items || !items.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center py-8 text-emerald-600 font-bold">✨ Stock en niveles óptimos. No se requieren órdenes de compra urgentes.</td></tr>';
    return;
  }

  tbody.innerHTML = items.map((it, idx) => {
    const isCritico = it.stock_actual <= 0 || it.prioridad === 'CRÍTICA' || it.prioridad === 'AGOTADO';
    const badgeColor = isCritico ? 'bg-rose-100 text-rose-800 border-rose-300' : 'bg-amber-100 text-amber-800 border-amber-300';
    const subtotal = (it.cantidad_sugerida || 0) * (it.costo_unitario || 0);

    return `
      <tr class="hover:bg-slate-50 border-b border-slate-100">
        <td class="py-2.5 px-3">
          <span class="px-2 py-0.5 rounded-full text-[10px] font-black border ${badgeColor}">
            ${isCritico ? '🚨 CRÍTICO' : '⚠️ REORDEN'}
          </span>
        </td>
        <td class="py-2.5 px-3">
          <div class="font-extrabold text-slate-900">${it.producto_nombre || it.nombre || 'Medicamento'}</div>
          <div class="text-[10px] text-slate-500">${it.principio_activo || ''}</div>
        </td>
        <td class="py-2.5 px-2 text-slate-700 font-semibold text-xs">${it.laboratorio || 'Droguería Genérica'}</td>
        <td class="py-2.5 px-2 text-center font-bold">
          <span class="${isCritico ? 'text-rose-600 font-black' : 'text-slate-800'}">${it.stock_actual}</span>
          <span class="text-slate-400 font-normal"> / ${it.stock_minimo || 10}</span>
        </td>
        <td class="py-2.5 px-2 text-center text-slate-700">${it.ritmo_semanal_unidades || it.venta_semanal || 0} u/sem</td>
        <td class="py-2.5 px-3 text-center bg-purple-50/50">
          <input type="number" min="1" value="${it.cantidad_sugerida || 10}"
            onchange="updateRestockItemQty(${idx}, this.value)"
            class="w-20 px-2 py-1 text-center font-black rounded-lg border border-purple-300 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-purple-950" />
        </td>
        <td class="py-2.5 px-2 text-right font-mono text-slate-700">RD$ ${(it.costo_unitario || 0).toFixed(2)}</td>
        <td class="py-2.5 px-3 text-right font-mono font-bold text-slate-900" id="restock-subtotal-${idx}">
          RD$ ${subtotal.toFixed(2)}
        </td>
      </tr>
    `;
  }).join('');
}

function updateRestockItemQty(idx, newQty) {
  const qty = Math.max(1, parseInt(newQty, 10) || 1);
  if (posRestockCache[idx]) {
    posRestockCache[idx].cantidad_sugerida = qty;
    const sub = qty * (posRestockCache[idx].costo_unitario || 0);
    const subEl = document.getElementById(`restock-subtotal-${idx}`);
    if (subEl) subEl.textContent = `RD$ ${sub.toFixed(2)}`;
  }
}

async function downloadRestockCSV() {
  if (!posRestockCache.length) {
    if (typeof showToast === 'function') showToast('No hay productos sugeridos para exportar.', 'error');
    return;
  }
  const farmaciaId = (sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1;
  const daysSelect = document.getElementById('restock-filter-days');
  const dias = daysSelect ? parseInt(daysSelect.value, 10) || 30 : 30;

  try {
    const res = await fetch('/api/pos/reabastecimiento/exportar-csv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: farmaciaId, dias_cobertura: dias, items: posRestockCache }),
    });
    if (!res.ok) throw new Error('Error al generar CSV');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Orden_Droguerias_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (typeof showToast === 'function') showToast('✅ Orden de compra descargada en CSV.');
  } catch (err) {
    console.error(err);
    if (typeof showToast === 'function') showToast('Error al descargar CSV.', 'error');
  }
}

function printRestockVoucher() {
  if (!posRestockCache.length) {
    if (typeof showToast === 'function') showToast('No hay datos para imprimir.', 'error');
    return;
  }
  window.print();
}

window.openPosRestockModal = openPosRestockModal;
window.closePosRestockModal = closePosRestockModal;
window.fetchRestockData = fetchRestockData;
window.filterRestockGrid = filterRestockGrid;
window.updateRestockItemQty = updateRestockItemQty;
window.downloadRestockCSV = downloadRestockCSV;
window.printRestockVoucher = printRestockVoucher;


// =========================================================================
// CAMBIO SEGURO DE CUENTA RBAC CON VALIDACIÓN DE CONTRASEÑA
// =========================================================================
function openSwitchAccountModal(targetUsername) {
  const modal = document.getElementById('pos-switch-user-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  const uInput = document.getElementById('switch-modal-username');
  const pInput = document.getElementById('switch-modal-password');
  const errEl = document.getElementById('switch-modal-error');
  if (errEl) errEl.classList.add('hidden');
  if (uInput) {
    if (targetUsername) uInput.value = targetUsername;
    else uInput.value = '';
  }
  if (pInput) {
    pInput.value = '';
    setTimeout(() => pInput.focus(), 100);
  }
}

function closeSwitchAccountModal() {
  const modal = document.getElementById('pos-switch-user-modal');
  if (modal) modal.classList.add('hidden');
  const errEl = document.getElementById('switch-modal-error');
  if (errEl) errEl.classList.add('hidden');
}

async function handleSwitchAccountSubmit(event) {
  if (event) event.preventDefault();
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const fid = Number(f.id || 1);
  const uInput = document.getElementById('switch-modal-username');
  const pInput = document.getElementById('switch-modal-password');
  const errEl = document.getElementById('switch-modal-error');
  const btnSubmit = document.getElementById('switch-modal-btn-submit');

  const username = uInput ? uInput.value.trim() : '';
  const clave = pInput ? pInput.value.trim() : '';

  if (!username || !clave) {
    if (errEl) {
      errEl.textContent = 'Debes ingresar el usuario y su contraseña correspondiente.';
      errEl.classList.remove('hidden');
    }
    return;
  }

  if (errEl) errEl.classList.add('hidden');
  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Validando clave...';
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: fid, username: username, clave_acceso: clave })
    });
    const data = await res.json();
    if (!data.ok) {
      throw new Error(data.error || 'Contraseña incorrecta o usuario no autorizado.');
    }

    // Éxito: actualizar sesión y workspace
    enterAuthenticatedWorkspace(data.pharmacy, data.token);
    closeSwitchAccountModal();
    showToast(`✅ Sesión cambiada a perfil '${data.pharmacy.rol_actual}' (${data.pharmacy.usuario_actual}).`, 'success');
  } catch (err) {
    if (errEl) {
      errEl.textContent = err.message || 'Error al autenticar el usuario.';
      errEl.classList.remove('hidden');
    }
    showToast(err.message || 'Contraseña incorrecta', 'error');
  } finally {
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Validar y Cambiar Perfil ➔';
    }
  }
}

window.openSwitchAccountModal = openSwitchAccountModal;
window.closeSwitchAccountModal = closeSwitchAccountModal;
window.handleSwitchAccountSubmit = handleSwitchAccountSubmit;



/* =========================================================================
   MODULO FINANCIERO Y DESCARGA DE REPORTES PDF
   ========================================================================= */

function descargarPdfBajoStock() {
  const sel = document.getElementById('sel-pdf-modalidad-stock');
  const mod = sel ? sel.value : 'auditor';
  const fid = (sysState && sysState.activeFarmaciaId) ? sysState.activeFarmaciaId : 1;
  const url = `/api/reportes/pdf/bajo-stock?farmacia_id=${fid}&modalidad=${mod}`;
  window.open(url, '_blank');
}

async function loadDashboardFinanzas(periodo = 'dia') {
  const fid = (sysState && sysState.activeFarmaciaId) ? sysState.activeFarmaciaId : 1;
  
  // Actualizar estilos de botones de período
  ['dia', 'semana', 'mes'].forEach(p => {
    const btn = document.getElementById(`btn-periodo-${p}`);
    if (btn) {
      if (p === periodo) {
        btn.className = 'px-3 py-1.5 rounded-lg font-black bg-teal-600 text-white shadow-xs';
      } else {
        btn.className = 'px-3 py-1.5 rounded-lg font-bold text-slate-700 hover:bg-white';
      }
    }
  });

  try {
    const res = await fetch(`/api/finanzas/dashboard?farmacia_id=${fid}&periodo=${periodo}`);
    const data = await res.json();
    if (!data.ok) {
      if (typeof showToast === 'function') showToast(data.error || 'Error al cargar finanzas', 'error');
      return;
    }

    // Actualizar KPIs
    const elBrutas = document.getElementById('fin-kpi-brutas');
    const elDesc = document.getElementById('fin-kpi-descuentos');
    const elNetas = document.getElementById('fin-kpi-netas');
    const elUtilidad = document.getElementById('fin-kpi-utilidad');
    const elMargen = document.getElementById('fin-kpi-margen');

    if (elBrutas) elBrutas.textContent = `RD$ ${data.ventas_brutas.toFixed(2)}`;
    if (elDesc) elDesc.textContent = `-RD$ ${data.descuentos_otorgados.toFixed(2)}`;
    if (elNetas) elNetas.textContent = `RD$ ${data.ventas_netas.toFixed(2)}`;
    if (elUtilidad) elUtilidad.textContent = `RD$ ${data.utilidad_real.toFixed(2)}`;
    if (elMargen) elMargen.textContent = `Margen Real: ${data.margen_utilidad_pct}%`;

    // Desglose Métodos
    const met = data.desglose_metodos_pago || {};
    const elEfec = document.getElementById('fin-metodo-efectivo');
    const elTarj = document.getElementById('fin-metodo-tarjeta');
    const elTrans = document.getElementById('fin-metodo-transferencia');
    if (elEfec) elEfec.textContent = `RD$ ${(met.EFECTIVO || 0).toFixed(2)}`;
    if (elTarj) elTarj.textContent = `RD$ ${(met.TARJETA || 0).toFixed(2)}`;
    if (elTrans) elTrans.textContent = `RD$ ${(met.TRANSFERENCIA || 0).toFixed(2)}`;

    // Desglose Canales
    const can = data.desglose_canales_venta || {};
    const elPos = document.getElementById('fin-canal-pos');
    const elWa = document.getElementById('fin-canal-wa');
    const elApp = document.getElementById('fin-canal-app');
    if (elPos) elPos.textContent = `RD$ ${(can.POS_MOSTRADOR || 0).toFixed(2)}`;
    if (elWa) elWa.textContent = `RD$ ${(can.WHATSAPP || 0).toFixed(2)}`;
    if (elApp) elApp.textContent = `RD$ ${(can.APP_PACIENTE || 0).toFixed(2)}`;

  } catch (err) {
    console.error('Error en loadDashboardFinanzas:', err);
  }
}


// 3. Cierre de Turno / Arqueo de Caja Asistido
async function ejecutarCierreCajaAsistido() {
  const cajeroInp = document.getElementById('cierre-cajero-nombre');
  const efecInp = document.getElementById('cierre-efectivo-contado');
  const resDisplay = document.getElementById('cierre-resultado-display');

  const cajero = cajeroInp ? cajeroInp.value : 'Cajero Davalsi';
  const contado = parseFloat(efecInp ? efecInp.value : '0') || 0.0;
  const fid = (sysState && sysState.activeFarmaciaId) ? sysState.activeFarmaciaId : 1;

  try {
    const res = await fetch('/api/caja/cierre-asistido', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        efectivo_contado_gaveta: contado,
        cajero_nombre: cajero,
        tipo_corte: 'CORTE_Z'
      })
    });
    const data = await res.json();
    if (!data.ok) return;

    if (resDisplay) {
      resDisplay.classList.remove('hidden');
      const isCuadrado = data.estado_cuadre === 'CUADRADO';
      resDisplay.className = `p-4 rounded-2xl border-2 ${isCuadrado ? 'bg-emerald-50 border-emerald-400 text-emerald-950' : 'bg-amber-50 border-amber-400 text-amber-950'} space-y-2`;
      resDisplay.innerHTML = `
        <div class="flex items-center justify-between">
          <span class="font-black text-sm uppercase">Resultado del Cuadre: ${data.estado_cuadre}</span>
          <span class="text-xs font-mono font-black">Descuadre: RD$ ${data.descuadre.toFixed(2)}</span>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
          <div class="p-2 bg-white rounded-xl border border-slate-200">
            <span class="text-[10px] text-slate-500 block">Efectivo Esperado</span>
            <strong>RD$ ${data.ventas_efectivo_esperadas.toFixed(2)}</strong>
          </div>
          <div class="p-2 bg-white rounded-xl border border-slate-200">
            <span class="text-[10px] text-slate-500 block">Efectivo Contado</span>
            <strong>RD$ ${data.efectivo_contado.toFixed(2)}</strong>
          </div>
          <div class="p-2 bg-white rounded-xl border border-slate-200">
            <span class="text-[10px] text-slate-500 block">Transferencias Validadas</span>
            <strong>${data.transferencias_validadas_count} pagos</strong>
          </div>
          <div class="p-2 bg-white rounded-xl border border-slate-200">
            <span class="text-[10px] text-slate-500 block">Más Rentable</span>
            <strong>${data.producto_mas_rentable}</strong>
          </div>
        </div>
      `;
    }

    // Proyectar Resumen Ejecutivo en la burbuja 3D de Farma
    if (window.farma3DWidget && data.farma_dialogo) {
      window.farma3DWidget.setDialogue(data.farma_dialogo, data.estado_cuadre === 'CUADRADO' ? 'VERDE' : 'AMARILLO', false);
    }
    if (typeof showToast === 'function') {
      showToast(`Cierre procesado: Caja ${data.estado_cuadre}`, data.estado_cuadre === 'CUADRADO' ? 'success' : 'info');
    }

  } catch (err) {
    console.error('Error en ejecutarCierreCajaAsistido:', err);
  }
}

window.descargarPdfBajoStock = descargarPdfBajoStock;
window.loadDashboardFinanzas = loadDashboardFinanzas;

window.ejecutarCierreCajaAsistido = ejecutarCierreCajaAsistido;


// =============================================================================
// AUDITORÍA DE CUENTAS, REGISTRO DE USO E INACTIVIDAD CON PODER DE BORRADO
// =============================================================================
let accountsAuditState = {
  currentTab: 'staff', // 'staff' | 'pacientes' | 'farmacias'
  data: { staff: [], pacientes: [], farmacias: [], resumen: {} },
  searchQuery: ''
};

function openAccountsAuditModal() {
  const modal = document.getElementById('accounts-usage-audit-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  loadAccountsUsageData();
}

function closeAccountsAuditModal() {
  const modal = document.getElementById('accounts-usage-audit-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function switchAccountsAuditTab(tab) {
  accountsAuditState.currentTab = tab;
  ['staff', 'pacientes', 'farmacias'].forEach((t) => {
    const btn = document.getElementById(`audit-tab-btn-${t}`);
    if (btn) {
      if (t === tab) {
        btn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-black transition cursor-pointer bg-white text-slate-900 shadow-xs';
      } else {
        btn.className = 'px-3.5 py-1.5 rounded-xl text-xs font-black transition cursor-pointer text-slate-600 hover:text-slate-900';
      }
    }
  });
  renderAccountsAuditList();
}

async function loadAccountsUsageData() {
  const container = document.getElementById('accounts-audit-list-container');
  if (container) {
    container.innerHTML = `
      <div class="p-8 text-center text-slate-400 space-y-2">
        <div class="inline-block animate-spin text-2xl">⏳</div>
        <p class="text-xs font-bold">Calculando tiempos de inactividad de cuentas...</p>
      </div>
    `;
  }

  try {
    const fid = (sysState && sysState.authenticatedPharmacy) ? sysState.authenticatedPharmacy.id : 1;
    const res = await fetch(`/api/accounts/usage?farmacia_id=${fid}`);
    const json = await res.json();
    if (!json.ok) {
      if (container) container.innerHTML = `<div class="p-6 text-center text-rose-600 font-bold text-xs">${json.error || 'Error al cargar auditoría'}</div>`;
      return;
    }

    accountsAuditState.data = json.report || { staff: [], pacientes: [], farmacias: [], resumen: {} };
    const r = accountsAuditState.data.resumen || {};

    // Actualizar contadores de resumen
    const elTot = document.getElementById('audit-stat-total');
    const elAct = document.getElementById('audit-stat-activas');
    const elMod = document.getElementById('audit-stat-moderadas');
    const elInact = document.getElementById('audit-stat-inactivas');

    if (elTot) elTot.textContent = r.total_cuentas || 0;
    if (elAct) elAct.textContent = r.activas || 0;
    if (elMod) elMod.textContent = r.moderadas || 0;
    if (elInact) elInact.textContent = r.inactivas || 0;

    const bStaff = document.getElementById('audit-badge-cnt-staff');
    const bPac = document.getElementById('audit-badge-cnt-pacientes');
    const bFar = document.getElementById('audit-badge-cnt-farmacias');

    if (bStaff) bStaff.textContent = (accountsAuditState.data.staff || []).length;
    if (bPac) bPac.textContent = (accountsAuditState.data.pacientes || []).length;
    if (bFar) bFar.textContent = (accountsAuditState.data.farmacias || []).length;

    renderAccountsAuditList();
  } catch (err) {
    console.error('Error en loadAccountsUsageData:', err);
    if (container) {
      container.innerHTML = `<div class="p-6 text-center text-rose-600 font-bold text-xs">Error de conexión al cargar el registro de cuentas.</div>`;
    }
  }
}

function filterAccountsAuditList() {
  const inp = document.getElementById('audit-accounts-search');
  accountsAuditState.searchQuery = inp ? inp.value.trim().toLowerCase() : '';
  renderAccountsAuditList();
}

function renderAccountsAuditList() {
  const container = document.getElementById('accounts-audit-list-container');
  if (!container) return;

  const currentTab = accountsAuditState.currentTab || 'staff';
  const list = accountsAuditState.data[currentTab] || [];
  const q = accountsAuditState.searchQuery;

  const filtered = list.filter((a) => {
    if (!q) return true;
    const txt = `${a.username || ''} ${a.nombre_completo || ''} ${a.rol || ''} ${a.telefono || ''} ${a.cedula || ''} ${a.email || ''}`.toLowerCase();
    return txt.includes(q);
  });

  if (filtered.length === 0) {
    const labels = {
      staff: 'personal registrado en el POS',
      pacientes: 'cuentas de pacientes en la App',
      farmacias: 'sucursales de farmacias en el directorio'
    };
    container.innerHTML = `
      <div class="p-10 text-center bg-white rounded-3xl border border-slate-200 shadow-xs space-y-2">
        <div class="text-3xl">📭</div>
        <p class="text-sm font-extrabold text-slate-800">No se encontraron cuentas de ${labels[currentTab] || 'este tipo'}</p>
        <p class="text-xs text-slate-400">
          ${q ? `Ningún registro coincide con la búsqueda "${q}".` : 'No hay cuentas registradas en esta categoría actualmente.'}
        </p>
      </div>
    `;
    return;
  }

  const purgeBanner = (currentTab === 'pacientes' && list.length > 0)
    ? `<div class="mb-3 p-3 rounded-2xl bg-rose-50 border border-rose-200 flex flex-wrap items-center justify-between gap-2">
         <div class="text-xs font-bold text-rose-800">🧹 Limpieza total de cuentas de la App (${list.length} registrada${list.length === 1 ? '' : 's'})</div>
         <button type="button" onclick="confirmPurgeAllPatientAccounts()" class="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs shadow-xs cursor-pointer transition">
           🗑️ Borrar TODAS las cuentas de pacientes
         </button>
       </div>`
    : '';

  container.innerHTML = purgeBanner + filtered.map((a) => {
    // Badges visuales de inactividad
    let badgeClass = 'bg-slate-100 text-slate-600 border-slate-200';
    let dotClass = 'bg-slate-400';
    if (a.estado_inactividad === 'ACTIVO') {
      badgeClass = 'bg-emerald-50 text-emerald-800 border-emerald-200';
      dotClass = 'bg-emerald-500 animate-pulse';
    } else if (a.estado_inactividad === 'MODERADO') {
      badgeClass = 'bg-amber-50 text-amber-800 border-amber-200';
      dotClass = 'bg-amber-500';
    } else if (a.estado_inactividad === 'INACTIVO') {
      badgeClass = 'bg-rose-50 text-rose-800 border-rose-200';
      dotClass = 'bg-rose-500';
    }

    let roleIcon = '👤';
    let roleName = a.rol || 'USUARIO';
    if (a.rol === 'ADMINISTRADOR') { roleIcon = '🛡️'; roleName = 'Administrador Principal'; }
    else if (a.rol === 'REGENTE') { roleIcon = '🩺'; roleName = 'Regente Farmacéutico'; }
    else if (a.rol === 'CAJERO') { roleIcon = '💼'; roleName = 'Cajero Mostrador'; }
    else if (a.rol === 'PACIENTE_APP') { roleIcon = '📱'; roleName = 'Paciente App Móvil'; }
    else if (a.rol === 'SUCURSAL_FARMACIA') { roleIcon = '🏢'; roleName = 'Sucursal Farmacia'; }

    const regDateStr = a.fecha_registro ? a.fecha_registro.replace('T', ' ').slice(0, 16) : 'No registrada';
    const lastUsageStr = a.ultimo_acceso_fmt || 'Sin actividad tras registro';

    const extraDetail = a.telefono ? `Tel: ${a.telefono}` : (a.cedula ? `Céd: ${a.cedula}` : (a.email ? `Email: ${a.email}` : ''));

    return `
      <div class="p-4 rounded-2xl bg-white border border-slate-200 hover:border-slate-300 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 transition">
        <div class="flex items-start gap-3.5">
          <div class="w-11 h-11 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center text-xl shrink-0">
            ${roleIcon}
          </div>
          <div class="space-y-0.5">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-sm font-extrabold text-slate-900">${escapeQuote(a.nombre_completo || a.username)}</span>
              <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">@${escapeQuote(a.username)}</span>
              <span class="text-[10px] font-bold text-slate-500 uppercase tracking-wider">• ${roleName}</span>
            </div>
            <div class="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
              ${extraDetail ? `<span>${extraDetail}</span> <span>•</span>` : ''}
              <span>Registrada: <span class="font-medium text-slate-700">${regDateStr}</span></span>
              <span>•</span>
              <span>Último uso: <span class="font-bold text-slate-800">${lastUsageStr}</span></span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-3 justify-between md:justify-end border-t md:border-t-0 pt-2 md:pt-0">
          <!-- Badge de Tiempo Sin Usar -->
          <div class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold ${badgeClass}">
            <span class="w-2 h-2 rounded-full ${dotClass}"></span>
            <span>${a.tiempo_inactivo || 'Sin datos'}</span>
          </div>

          <!-- Acción con Poder de Borrado -->
          <div>
            ${
              !a.can_delete
                ? `<span class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 font-bold text-xs border border-slate-200 flex items-center gap-1" title="La cuenta de Administrador principal de la farmacia está protegida">
                    🔒 Admin Protegido
                   </span>`
                : `<button
                    type="button"
                    onclick="confirmDeleteAccount('${a.tipo}', '${a.raw_id}', '${escapeQuote(a.nombre_completo || a.username)}')"
                    class="px-3.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 font-extrabold text-xs shadow-2xs transition cursor-pointer flex items-center gap-1.5"
                    title="Eliminar permanentemente esta cuenta inactiva del sistema"
                  >
                    <span>🗑️</span> <span>Borrar Cuenta</span>
                  </button>`
            }
          </div>
        </div>
      </div>
    `;
  }).join('');
}

async function confirmDeleteAccount(tipo, accountId, nombre) {
  const tipoLabel = tipo === 'staff' ? 'personal del sistema' : (tipo === 'paciente' ? 'paciente de la app' : 'sucursal');
  const msg = `¿Estás seguro de ELIMINAR PERMANENTEMENTE la cuenta de ${nombre} (${tipoLabel})?\n\nEsta acción borrará de forma definitiva sus credenciales y accesos.`;
  
  if (!confirm(msg)) {
    return;
  }

  try {
    const fid = (sysState && sysState.authenticatedPharmacy) ? sysState.authenticatedPharmacy.id : 1;
    const res = await fetch('/api/accounts/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tipo: tipo,
        account_id: accountId,
        farmacia_id: fid
      })
    });

    const data = await res.json();
    if (!data.ok) {
      if (typeof showToast === 'function') {
        showToast(data.error || 'No se pudo eliminar la cuenta.', 'error');
      } else {
        alert(data.error || 'No se pudo eliminar la cuenta.');
      }
      return;
    }

    if (typeof showToast === 'function') {
      showToast(`Cuenta de ${nombre} eliminada correctamente.`, 'success');
    }

    // Refrescar lista de auditoría
    await loadAccountsUsageData();

    // Si era personal, refrescar lista de staff en pestaña configuración
    if (tipo === 'staff' && typeof loadSysStaff === 'function') {
      loadSysStaff(fid);
    }
    // Si era farmacia, refrescar directorio
    if (tipo === 'farmacia' && typeof loadPharmaciesForLogin === 'function') {
      loadPharmaciesForLogin();
    }
  } catch (err) {
    console.error('Error al eliminar cuenta:', err);
    if (typeof showToast === 'function') {
      showToast('Error de conexión al eliminar la cuenta.', 'error');
    }
  }
}

window.openAccountsAuditModal = openAccountsAuditModal;
window.closeAccountsAuditModal = closeAccountsAuditModal;
window.switchAccountsAuditTab = switchAccountsAuditTab;
window.loadAccountsUsageData = loadAccountsUsageData;

async function confirmPurgeAllPatientAccounts() {
  const msg = '¿Estás seguro de ELIMINAR PERMANENTEMENTE TODAS las cuentas de pacientes/clientes de la App?\n\nEsta acción dejará la App limpia en cero para crear cuentas nuevas. Las farmacias no se borran.';
  if (!confirm(msg)) return;
  try {
    const fid = (sysState && sysState.authenticatedPharmacy) ? sysState.authenticatedPharmacy.id : 1;
    const res = await fetch('/api/accounts/purge-patients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: fid }),
    });
    const data = await res.json();
    if (!data.ok) {
      if (typeof showToast === 'function') showToast(data.error || 'No se pudieron eliminar las cuentas.', 'error');
      else alert(data.error || 'No se pudieron eliminar las cuentas.');
      return;
    }
    if (typeof showToast === 'function') showToast('✅ Todas las cuentas de pacientes fueron eliminadas.', 'success');
    await loadAccountsUsageData();
  } catch (err) {
    console.error('Error al borrar cuentas de pacientes:', err);
    if (typeof showToast === 'function') showToast('Error de conexión al borrar las cuentas.', 'error');
  }
}
window.confirmPurgeAllPatientAccounts = confirmPurgeAllPatientAccounts;
window.filterAccountsAuditList = filterAccountsAuditList;
window.renderAccountsAuditList = renderAccountsAuditList;
window.confirmDeleteAccount = confirmDeleteAccount;

async function loadPosRenovacionesDelDia() {
  const container = document.getElementById('pos-renovaciones-cards-list');
  if (!container) return;
  try {
    const fid = (sysState && sysState.authenticatedPharmacy) ? sysState.authenticatedPharmacy.id : 1;
    const res = await fetch(`/api/chronic-patients?farmacia_id=${fid}`);
    const data = await res.json();
    const list = Array.isArray(data && data.patients)
      ? data.patients
      : (data && data.patients && Array.isArray(data.patients.patients) ? data.patients.patients : []);
    if (!list.length) {
      container.innerHTML = '<p class="text-xs text-slate-500 col-span-full py-2">No hay renovaciones crónicas pendientes para hoy.</p>';
      return;
    }
    container.innerHTML = list.slice(0, 6).map(p => `
      <div class="p-2.5 rounded-xl bg-white border border-teal-200 flex items-center justify-between gap-2 text-xs">
        <div>
          <p class="font-extrabold text-slate-900">${escapeQuote(p.paciente_nombre || 'Paciente')}</p>
          <p class="text-[11px] text-slate-500">${escapeQuote(p.medicamento_nombre || '')} • Próx: ${p.fecha_proximo_vencimiento_tratamiento || 'N/A'}</p>
        </div>
        <span class="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 font-bold text-[10px]">Crónico</span>
      </div>
    `).join('');
  } catch (err) {
    console.warn('Error cargando renovaciones del día:', err);
  }
}
window.loadPosRenovacionesDelDia = loadPosRenovacionesDelDia;


// =============================================================================
// MÚLTIPLES VENTAS EN ESPERA ("PONER EN PAUSA" EN MOSTRADOR POS)
// =============================================================================
function _getHeldSalesStorageKey() {
  const fid = (sysState && sysState.authenticatedPharmacy) ? sysState.authenticatedPharmacy.id : 1;
  return `farmasys_held_sales_${fid}`;
}

function loadHeldPosSales() {
  try {
    const raw = localStorage.getItem(_getHeldSalesStorageKey());
    sysState.heldSales = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(sysState.heldSales)) sysState.heldSales = [];
  } catch (e) {
    sysState.heldSales = [];
  }
  renderHeldPosSalesPills();
}

function saveHeldPosSales() {
  try {
    localStorage.setItem(_getHeldSalesStorageKey(), JSON.stringify(sysState.heldSales || []));
  } catch (e) {}
}

function _resetCurrentPosCartUI() {
  sysState.posCart = [];
  if (typeof clearSelectedPosPatient === 'function') {
    clearSelectedPosPatient();
  }
  const cName = document.getElementById('pos-client-name');
  const cCed = document.getElementById('pos-client-cedula');
  const cPhone = document.getElementById('pos-client-phone');
  const pRef = document.getElementById('pos-payment-ref');
  const cashInp = document.getElementById('pos-cash-tendered');
  const allergyBanner = document.getElementById('pos-patient-allergy-alert');

  if (cName) cName.value = 'Cliente de Mostrador';
  if (cCed) cCed.value = '';
  if (cPhone) cPhone.value = '';
  if (pRef) pRef.value = '';
  if (cashInp) cashInp.value = '';
  if (allergyBanner) allergyBanner.classList.add('hidden');
  if (typeof selectVisualPaymentMethod === 'function') selectVisualPaymentMethod('EFECTIVO');

  const arsSel = document.getElementById('pos-insurance-ars');
  if (arsSel) arsSel.value = 'Sin Seguro';

  if (typeof renderPosCart === 'function') renderPosCart();
  if (typeof calculatePosChange === 'function') calculatePosChange();

  const barcodeInp = document.getElementById('pos-barcode-input');
  if (barcodeInp) barcodeInp.focus();
}

function holdCurrentPosSale(silent = false) {
  if (!sysState.posCart || sysState.posCart.length === 0) {
    if (!silent && typeof showToast === 'function') {
      showToast('El carrito actual está vacío. Escanea al menos un producto para ponerlo en espera.', 'info');
    }
    return false;
  }

  if (!Array.isArray(sysState.heldSales)) sysState.heldSales = [];

  const cNameEl = document.getElementById('pos-client-name');
  const cCedEl = document.getElementById('pos-client-cedula');
  const cPhoneEl = document.getElementById('pos-client-phone');
  const pMethodEl = document.getElementById('pos-payment-method');
  const arsEl = document.getElementById('pos-insurance-ars');
  const totalEl = document.getElementById('pos-total-amount');

  const rawName = cNameEl ? cNameEl.value.trim() : '';
  const nextIndex = sysState.heldSales.length + 1;
  const label = (rawName && rawName !== 'Cliente de Mostrador') ? rawName : `Cliente #${nextIndex}`;
  const now = new Date();
  const savedAt = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const snapshot = {
    id: `held_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    label: label,
    savedAt: savedAt,
    itemsCount: sysState.posCart.length,
    totalText: totalEl ? totalEl.textContent : 'RD$ 0.00',
    cart: JSON.parse(JSON.stringify(sysState.posCart)),
    clientName: rawName || 'Cliente de Mostrador',
    clientCedula: cCedEl ? cCedEl.value.trim() : '',
    clientPhone: cPhoneEl ? cPhoneEl.value.trim() : '',
    posSelectedPatient: sysState.posSelectedPatient ? JSON.parse(JSON.stringify(sysState.posSelectedPatient)) : null,
    posApplyBonus: sysState.posApplyBonus !== false,
    paymentMethod: pMethodEl ? pMethodEl.value : 'EFECTIVO',
    insuranceArs: arsEl ? arsEl.value : 'Sin Seguro',
  };

  sysState.heldSales.push(snapshot);
  saveHeldPosSales();
  _resetCurrentPosCartUI();
  renderHeldPosSalesPills();

  if (!silent && typeof showToast === 'function') {
    showToast(`⏸️ Venta "${label}" puesta en espera. Mostrador listo para el siguiente cliente.`, 'success');
  }
  return true;
}

function resumeHeldPosSale(heldId) {
  if (!Array.isArray(sysState.heldSales)) return;
  const idx = sysState.heldSales.findIndex((s) => s.id === heldId);
  if (idx === -1) return;

  const targetSale = sysState.heldSales[idx];
  // Quitar primero de la lista de espera
  sysState.heldSales.splice(idx, 1);

  // Si el carrito actual tiene productos sin guardar, ponerlo en espera automáticamente para no perder nada
  if (sysState.posCart && sysState.posCart.length > 0) {
    holdCurrentPosSale(true);
  }

  // Restaurar la venta seleccionada
  sysState.posCart = JSON.parse(JSON.stringify(targetSale.cart || []));
  sysState.posSelectedPatient = targetSale.posSelectedPatient || null;
  sysState.posApplyBonus = targetSale.posApplyBonus !== false;

  const cNameEl = document.getElementById('pos-client-name');
  const cCedEl = document.getElementById('pos-client-cedula');
  const cPhoneEl = document.getElementById('pos-client-phone');
  const arsEl = document.getElementById('pos-insurance-ars');

  if (cNameEl) cNameEl.value = targetSale.clientName || 'Cliente de Mostrador';
  if (cCedEl) cCedEl.value = targetSale.clientCedula || '';
  if (cPhoneEl) cPhoneEl.value = targetSale.clientPhone || '';
  if (arsEl && targetSale.insuranceArs) arsEl.value = targetSale.insuranceArs;
  if (targetSale.paymentMethod && typeof selectVisualPaymentMethod === 'function') {
    selectVisualPaymentMethod(targetSale.paymentMethod);
  }

  saveHeldPosSales();
  if (typeof renderPosCart === 'function') renderPosCart();
  if (typeof calculatePosChange === 'function') calculatePosChange();
  renderHeldPosSalesPills();

  if (typeof showToast === 'function') {
    showToast(`▶️ Retomada la venta de "${targetSale.label}" (${targetSale.itemsCount} ítems).`, 'success');
  }
  const barcodeInp = document.getElementById('pos-barcode-input');
  if (barcodeInp) barcodeInp.focus();
}

function discardHeldPosSale(heldId, evt) {
  if (evt && evt.stopPropagation) evt.stopPropagation();
  if (!Array.isArray(sysState.heldSales)) return;
  const idx = sysState.heldSales.findIndex((s) => s.id === heldId);
  if (idx === -1) return;
  const target = sysState.heldSales[idx];
  if (!confirm(`¿Descartar la venta en espera de "${target.label}" (${target.totalText})?`)) return;
  sysState.heldSales.splice(idx, 1);
  saveHeldPosSales();
  renderHeldPosSalesPills();
  if (typeof showToast === 'function') {
    showToast(`Venta en espera de "${target.label}" descartada.`, 'info');
  }
}

function renderHeldPosSalesPills() {
  const container = document.getElementById('pos-held-sales-pills');
  if (!container) return;
  const list = Array.isArray(sysState.heldSales) ? sysState.heldSales : [];
  if (list.length === 0) {
    container.innerHTML = '<span class="text-[11px] font-bold text-slate-400">Sin clientes en espera • Escanea y pon en pausa si alguien va a buscar receta</span>';
    return;
  }

  container.innerHTML = list.map((s) => `
    <div onclick="resumeHeldPosSale('${s.id}')" class="inline-flex items-center gap-2 pl-2.5 pr-1.5 py-1 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-xs font-extrabold cursor-pointer transition shadow-2xs" title="Clic para retomar esta venta (${s.savedAt})">
      <span>⏸️ ${escapeQuote(s.label)}</span>
      <span class="px-1.5 py-0.2 rounded-md bg-white/80 text-[10px] font-mono font-black text-amber-900">${s.itemsCount} ítems • ${escapeQuote(s.totalText)}</span>
      <button type="button" onclick="discardHeldPosSale('${s.id}', event)" class="w-5 h-5 rounded-lg hover:bg-rose-500 hover:text-white text-amber-800 font-black text-[10px] flex items-center justify-center transition cursor-pointer" title="Descartar venta en espera">✕</button>
    </div>
  `).join('');
}

window.loadHeldPosSales = loadHeldPosSales;
window.holdCurrentPosSale = holdCurrentPosSale;
window.resumeHeldPosSale = resumeHeldPosSale;
window.discardHeldPosSale = discardHeldPosSale;
window.renderHeldPosSalesPills = renderHeldPosSalesPills;

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => setTimeout(loadHeldPosSales, 250));
} else {
  setTimeout(loadHeldPosSales, 250);
}


// =============================================================================
// CÁLCULO EN VIVO DE PAGO MIXTO (EFECTIVO + TARJETA / DEPÓSITO)
// =============================================================================
function calculateMixedPaymentSplit(source = 'efectivo') {
  const totalEl = document.getElementById('pos-total-amount');
  const efInp = document.getElementById('pos-mix-efectivo');
  const secInp = document.getElementById('pos-mix-segundo');
  const secSel = document.getElementById('pos-mix-second-method');
  const statusEl = document.getElementById('pos-mix-balance-status');
  if (!totalEl || !efInp || !secInp || !statusEl) return;

  const total = parseFloat((totalEl.textContent || '0').replace(/[^0-9.]/g, '') || '0');
  const secLabel = (secSel && secSel.value === 'DEPOSITO_CUENTA') ? 'Depósito/Transf.' : 'Tarjeta';

  if (source === 'init') {
    const half = total > 0 ? Math.floor((total / 2) * 100) / 100 : 0;
    const rem = total > 0 ? Number((total - half).toFixed(2)) : 0;
    efInp.value = half > 0 ? half.toFixed(2) : '';
    secInp.value = rem > 0 ? rem.toFixed(2) : '';
  } else if (source === 'efectivo') {
    const efVal = Math.max(0, parseFloat(efInp.value || '0') || 0);
    const rem = Math.max(0, Number((total - efVal).toFixed(2)));
    secInp.value = rem.toFixed(2);
  } else if (source === 'segundo') {
    const secVal = Math.max(0, parseFloat(secInp.value || '0') || 0);
    const rem = Math.max(0, Number((total - secVal).toFixed(2)));
    efInp.value = rem.toFixed(2);
  }

  const efFinal = parseFloat(efInp.value || '0') || 0;
  const secFinal = parseFloat(secInp.value || '0') || 0;
  const sum = Number((efFinal + secFinal).toFixed(2));
  const diff = Number((total - sum).toFixed(2));

  if (total <= 0) {
    statusEl.className = 'p-2 rounded-xl bg-white border border-indigo-200 text-[11px] font-extrabold text-slate-500 text-center';
    statusEl.textContent = 'Agrega productos al carrito para dividir el pago.';
  } else if (Math.abs(diff) < 0.05 && efFinal > 0 && secFinal > 0) {
    statusEl.className = 'p-2 rounded-xl bg-emerald-100 border border-emerald-300 text-[11px] font-extrabold text-emerald-900 text-center';
    statusEl.textContent = `✅ Cuadrado: Efectivo ${formatRD(efFinal)} + ${secLabel} ${formatRD(secFinal)}`;
  } else if (diff > 0) {
    statusEl.className = 'p-2 rounded-xl bg-rose-50 border border-rose-200 text-[11px] font-extrabold text-rose-800 text-center';
    statusEl.textContent = `⚠️ Faltan ${formatRD(diff)} para completar el total (${formatRD(total)})`;
  } else if (diff < 0) {
    statusEl.className = 'p-2 rounded-xl bg-amber-50 border border-amber-300 text-[11px] font-extrabold text-amber-900 text-center';
    statusEl.textContent = `⚠️ Excede por ${formatRD(Math.abs(diff))} el total (${formatRD(total)})`;
  } else {
    statusEl.className = 'p-2 rounded-xl bg-amber-50 border border-amber-300 text-[11px] font-extrabold text-amber-900 text-center';
    statusEl.textContent = 'Ambos métodos deben ser mayores a RD$ 0.00 en Pago Mixto.';
  }
}
window.calculateMixedPaymentSplit = calculateMixedPaymentSplit;


// =============================================================================
// DESCUENTO MANUAL RÁPIDO EN CAJA (POR % O RD$)
// =============================================================================
function _authorizeManualDiscountIfNeeded(val) {
  if (val <= 0) return true;
  const auth = sysState.authenticatedPharmacy || {};
  const role = String(auth.rol_actual || auth.role || 'ADMINISTRADOR').toUpperCase();
  const isAdmin = (role === 'ADMINISTRADOR' || role === 'ROL_ADMIN_CAJA' || role === 'ADMIN');
  if (isAdmin || sysState.posManualDiscountAuthorized) return true;

  const pin = prompt('Este descuento manual requiere autorización de Administrador. Ingresa la clave de Administrador:');
  if (!pin || !pin.trim()) {
    return false;
  }
  const expectedHint = String(auth.pista_clave_demo || '').trim();
  if ((expectedHint && pin.trim() === expectedHint) || pin.trim() === '123456') {
    sysState.posManualDiscountAuthorized = true;
    return true;
  }
  if (typeof showToast === 'function') {
    showToast('Clave de Administrador incorrecta. Descuento manual cancelado.', 'error');
  }
  return false;
}

function setQuickManualDiscount(tipo, valor) {
  const typeEl = document.getElementById('pos-manual-discount-type');
  const valEl = document.getElementById('pos-manual-discount-val');
  if (valor > 0 && !_authorizeManualDiscountIfNeeded(valor)) {
    if (valEl) valEl.value = '0';
    renderPosCart();
    return;
  }
  if (typeEl) typeEl.value = tipo;
  if (valEl) valEl.value = String(valor);
  renderPosCart();
  if (typeof calculatePosChange === 'function') calculatePosChange();
  if (document.getElementById('pos-payment-method')?.value === 'MIXTO' && typeof calculateMixedPaymentSplit === 'function') {
    calculateMixedPaymentSplit('efectivo');
  }
}

function onManualDiscountChange() {
  const valEl = document.getElementById('pos-manual-discount-val');
  const val = parseFloat(valEl ? valEl.value : '0') || 0;
  if (val > 0 && !_authorizeManualDiscountIfNeeded(val)) {
    if (valEl) valEl.value = '0';
  }
  renderPosCart();
  if (typeof calculatePosChange === 'function') calculatePosChange();
  if (document.getElementById('pos-payment-method')?.value === 'MIXTO' && typeof calculateMixedPaymentSplit === 'function') {
    calculateMixedPaymentSplit('efectivo');
  }
}

window.setQuickManualDiscount = setQuickManualDiscount;
window.onManualDiscountChange = onManualDiscountChange;


// =============================================================================
// ÚLTIMAS VENTAS DEL TURNO, REIMPRESIÓN DE TICKET Y ANULACIÓN / DEVOLUCIÓN RÁPIDA
// =============================================================================
function openPosRecentSalesModal() {
  const modal = document.getElementById('pos-recent-sales-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  loadPosRecentSales();
}

function closePosRecentSalesModal() {
  const modal = document.getElementById('pos-recent-sales-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

async function loadPosRecentSales() {
  const container = document.getElementById('pos-recent-sales-list');
  if (!container) return;
  container.innerHTML = '<div class="p-8 text-center text-slate-400 text-xs font-bold">⏳ Cargando últimas ventas del turno...</div>';

  try {
    const fid = (sysState && sysState.authenticatedPharmacy) ? sysState.authenticatedPharmacy.id : 1;
    const res = await fetch(`/api/transactions?farmacia_id=${fid}&periodo=HOY&limit=30`);
    const data = await res.json();
    const list = (data && data.transactions) ? data.transactions : [];

    // Actualizar sysState.transactions para que openReceiptById(txId) encuentre cualquiera al instante
    if (Array.isArray(list)) {
      const existingIds = new Set(list.map(t => t.id));
      const others = (sysState.transactions || []).filter(t => !existingIds.has(t.id));
      sysState.transactions = [...list, ...others];
    }

    if (!list.length) {
      container.innerHTML = `
        <div class="p-10 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
          <div class="text-3xl">🧾</div>
          <p class="text-sm font-extrabold text-slate-700">Aún no hay ventas registradas hoy</p>
          <p class="text-xs text-slate-400">Cuando realices tu primera venta del turno aparecerá aquí para reimprimir o anular.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = list.slice(0, 20).map((tx) => {
      const isAnulada = String(tx.estado_pedido || '').toUpperCase() === 'ANULADO' || String(tx.estado_pedido || '').toUpperCase() === 'CANCELADO';
      const hora = (tx.fecha_hora || '').slice(11, 16) || tx.fecha_hora || '';
      const itemsResumen = Array.isArray(tx.items)
        ? tx.items.map(it => `${it.cantidad_presentacion}x ${it.nombre_comercial} (${it.presentacion})`).join(', ')
        : '';

      return `
        <div class="p-4 rounded-2xl bg-white border ${isAnulada ? 'border-rose-200 bg-rose-50/30 opacity-85' : 'border-slate-200 hover:border-teal-300'} shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition">
          <div class="space-y-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-mono font-black text-sm ${isAnulada ? 'line-through text-rose-700' : 'text-slate-900'}">${escapeQuote(tx.codigo_orden)}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${isAnulada ? 'bg-rose-100 text-rose-800 border border-rose-200' : 'bg-emerald-100 text-emerald-800 border border-emerald-200'}">
                ${isAnulada ? '⛔ ANULADA' : '✅ COMPLETADA'}
              </span>
              <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">${escapeQuote(tx.metodo_pago || 'EFECTIVO')}</span>
              <span class="text-[11px] font-mono text-slate-500">🕒 ${escapeQuote(hora)}</span>
            </div>
            <p class="text-xs font-bold text-slate-700">
              Cliente: ${escapeQuote(tx.cliente_nombre || 'Cliente de Mostrador')} • Total: <span class="font-black text-slate-900">${formatRD(tx.total)}</span>
            </p>
            ${itemsResumen ? `<p class="text-[11px] text-slate-500 truncate max-w-xl" title="${escapeQuote(itemsResumen)}">${escapeQuote(itemsResumen)}</p>` : ''}
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onclick="reprintPosTransaction(${tx.id})"
              class="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <span>🖨️</span> <span>Reimprimir</span>
            </button>
            ${
              !isAnulada
                ? `<button
                    type="button"
                    onclick="openPartialReturnModal(${tx.id})"
                    class="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-500 text-amber-900 hover:text-slate-950 border border-amber-300 font-extrabold text-xs transition cursor-pointer flex items-center gap-1.5"
                    title="Devolver solo uno o varios artículos sin anular toda la factura"
                  >
                    <span>📦</span> <span>Dev. Parcial</span>
                  </button>
                  <button
                    type="button"
                    onclick="annulPosTransaction(${tx.id}, '${escapeQuote(tx.codigo_orden)}', ${Number(tx.total || 0)})"
                    class="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 font-extrabold text-xs transition cursor-pointer flex items-center gap-1.5"
                    title="Anular factura y devolver todas las unidades al inventario"
                  >
                    <span>↩️</span> <span>Anular / Devolver</span>
                  </button>`
                : ''
            }
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    console.error('Error cargando últimas ventas:', err);
    container.innerHTML = '<div class="p-6 text-center text-rose-600 font-bold text-xs">Error de conexión al cargar las últimas ventas.</div>';
  }
}

function reprintPosTransaction(txId) {
  closePosRecentSalesModal();
  if (typeof openReceiptById === 'function') {
    openReceiptById(txId);
  }
}

async function annulPosTransaction(txId, codigoOrden, totalRD) {
  const ok = confirm(`¿Seguro que deseas ANULAR / DEVOLVER la factura ${codigoOrden} (${formatRD(totalRD)})?\n\nTodas las unidades vendidas regresarán automáticamente al inventario.`);
  if (!ok) return;

  const motivo = prompt('Motivo de la anulación / devolución (opcional):', 'Devolución en mostrador') || 'Devolución en mostrador';
  const f = sysState.authenticatedPharmacy || { id: 1 };

  try {
    const res = await fetch('/api/sales/annul', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: Number(f.id || 1),
        transaccion_id: txId,
        motivo: motivo,
        usuario: f.nombre_usuario_actual || f.usuario_actual || f.usuario_admin || 'Cajero Mostrador'
      })
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'No se pudo anular la factura.', 'error');
      return;
    }

    showToast(`↩️ Factura ${codigoOrden} anulada. Se reintegraron ${data.unidades_reintegradas || 0} unidades al stock.`, 'success');
    await loadPosRecentSales();
    if (typeof refreshPharmacyWorkspace === 'function') {
      refreshPharmacyWorkspace();
    }
  } catch (err) {
    console.error('Error anulando factura:', err);
    showToast('Error de conexión al anular la factura.', 'error');
  }
}

window.openPosRecentSalesModal = openPosRecentSalesModal;
window.closePosRecentSalesModal = closePosRecentSalesModal;
window.loadPosRecentSales = loadPosRecentSales;
window.reprintPosTransaction = reprintPosTransaction;
window.annulPosTransaction = annulPosTransaction;


function clearEntirePosCart() {
  if (!sysState.posCart || sysState.posCart.length === 0) {
    if (typeof showToast === 'function') showToast('El carrito ya está vacío.', 'info');
    return;
  }
  const count = sysState.posCart.length;
  if (!confirm(`¿Vaciar todo el carrito actual (${count} línea${count > 1 ? 's' : ''})?`)) return;

  if (typeof _resetCurrentPosCartUI === 'function') {
    _resetCurrentPosCartUI();
  } else {
    sysState.posCart = [];
    if (typeof renderPosCart === 'function') renderPosCart();
  }
  const manVal = document.getElementById('pos-manual-discount-val');
  if (manVal) manVal.value = '0';
  sysState.posManualDiscountAuthorized = false;
  if (typeof renderPosCart === 'function') renderPosCart();
  if (typeof showToast === 'function') showToast('🗑️ Carrito vaciado. Mostrador listo.', 'info');
}
window.clearEntirePosCart = clearEntirePosCart;


// =============================================================================
// SELECTOR DE COMPROBANTE FISCAL (NCF: B02 CONSUMIDOR FINAL / B01 CRÉDITO FISCAL)
// =============================================================================
function onPosNcfTypeChange(tipo) {
  const sel = document.getElementById('pos-ncf-type');
  const btnB02 = document.getElementById('btn-ncf-B02');
  const btnB01 = document.getElementById('btn-ncf-B01');
  const b01Fields = document.getElementById('pos-ncf-b01-fields');
  const t = (tipo === 'B01') ? 'B01' : 'B02';

  if (sel) sel.value = t;
  if (btnB02 && btnB01) {
    if (t === 'B02') {
      btnB02.className = 'py-2 px-2.5 rounded-xl border-2 border-teal-600 bg-teal-600 text-white font-black text-[11px] transition cursor-pointer shadow-2xs';
      btnB01.className = 'py-2 px-2.5 rounded-xl border-2 border-slate-300 bg-white hover:border-indigo-400 text-slate-700 font-extrabold text-[11px] transition cursor-pointer';
    } else {
      btnB02.className = 'py-2 px-2.5 rounded-xl border-2 border-slate-300 bg-white hover:border-teal-400 text-slate-700 font-extrabold text-[11px] transition cursor-pointer';
      btnB01.className = 'py-2 px-2.5 rounded-xl border-2 border-indigo-600 bg-indigo-600 text-white font-black text-[11px] transition cursor-pointer shadow-2xs';
    }
  }
  if (b01Fields) {
    if (t === 'B01') {
      b01Fields.classList.remove('hidden');
      const rncInp = document.getElementById('pos-ncf-rnc');
      const cedInp = document.getElementById('pos-client-cedula');
      if (rncInp && !rncInp.value.trim() && cedInp && cedInp.value.trim()) {
        rncInp.value = cedInp.value.trim();
      }
      setTimeout(() => document.getElementById('pos-ncf-rnc')?.focus(), 80);
    } else {
      b01Fields.classList.add('hidden');
    }
  }
}
window.onPosNcfTypeChange = onPosNcfTypeChange;


// =============================================================================
// BANNER POST-COBRO CON VUELTO GRANDE Y REIMPRESIÓN DIRECTA
// =============================================================================
let _posPostSaleBannerTimer = null;

function showPosPostSaleBanner(order, metodoPago, cashTendered) {
  const banner = document.getElementById('pos-post-sale-banner');
  if (!banner || !order) return;

  const ordEl = document.getElementById('pos-last-sale-order');
  const totEl = document.getElementById('pos-last-sale-total');
  const chgEl = document.getElementById('pos-last-sale-change');

  const totalNum = Number(order.total || 0);
  let vueltoNum = 0;
  if (metodoPago === 'EFECTIVO' && cashTendered > 0) {
    vueltoNum = Math.max(0, cashTendered - totalNum);
  }

  if (ordEl) ordEl.textContent = order.codigo_orden || 'DAV-POS';
  if (totEl) totEl.textContent = formatRD(totalNum);
  if (chgEl) {
    chgEl.textContent = (metodoPago === 'EFECTIVO' && cashTendered > 0)
      ? formatRD(vueltoNum)
      : 'RD$ 0.00 (Exacto)';
  }

  banner.classList.remove('hidden');

  if (_posPostSaleBannerTimer) clearTimeout(_posPostSaleBannerTimer);
  _posPostSaleBannerTimer = setTimeout(() => {
    hidePosPostSaleBanner();
  }, 25000);
}

function hidePosPostSaleBanner() {
  if (_posPostSaleBannerTimer) {
    clearTimeout(_posPostSaleBannerTimer);
    _posPostSaleBannerTimer = null;
  }
  const banner = document.getElementById('pos-post-sale-banner');
  if (banner) banner.classList.add('hidden');
}

function reprintLastCompletedPosSale() {
  if (!sysState.lastCompletedOrder) {
    if (typeof showToast === 'function') showToast('No hay ninguna venta reciente en memoria para reimprimir.', 'info');
    return;
  }
  if (typeof showInvoiceReceiptModal === 'function') {
    showInvoiceReceiptModal(sysState.lastCompletedOrder);
  }
}

window.showPosPostSaleBanner = showPosPostSaleBanner;
window.hidePosPostSaleBanner = hidePosPostSaleBanner;
window.reprintLastCompletedPosSale = reprintLastCompletedPosSale;


// =============================================================================
// FONDO INICIAL EDITABLE DE APERTURA DE TURNO Y TASA DEL DÍA (CAJA)
// =============================================================================
function toggleEditCajaFondoBox() {
  const box = document.getElementById('caja-edit-fondo-box');
  if (!box) return;
  box.classList.toggle('hidden');
}

async function savePosCajaOpeningConfig() {
  const f = sysState.authenticatedPharmacy || { id: 1 };
  const fDop = parseFloat(document.getElementById('caja-input-fondo-dop')?.value || '0') || 0;
  const fUsd = parseFloat(document.getElementById('caja-input-fondo-usd')?.value || '0') || 0;
  const tUsd = parseFloat(document.getElementById('caja-input-tasa-usd')?.value || '60') || 60;

  try {
    const res = await fetch('/api/pos/caja/fondo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: Number(f.id || 1),
        fondo_inicial_dop: fDop,
        fondo_inicial_usd: fUsd,
        tasa_cambio_usd: tUsd,
        usuario: f.nombre_usuario_actual || f.usuario_actual || f.usuario_admin || 'Cajero'
      })
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'No se pudo guardar el fondo inicial.', 'error');
      return;
    }
    const box = document.getElementById('caja-edit-fondo-box');
    if (box) box.classList.add('hidden');
    await loadCajaShiftSummary();
    if (typeof showToast === 'function') {
      showToast(`💰 Fondo inicial actualizado: ${formatRD(fDop)} + $${fUsd.toFixed(2)} USD (Tasa ${tUsd})`, 'success');
    }
  } catch (err) {
    console.error('Error guardando fondo inicial de caja:', err);
    if (typeof showToast === 'function') showToast('Error de conexión al guardar fondo inicial.', 'error');
  }
}

window.toggleEditCajaFondoBox = toggleEditCajaFondoBox;
window.savePosCajaOpeningConfig = savePosCajaOpeningConfig;


// =============================================================================
// EXPORTAR REPORTES DE VENTAS Y CIERRE DE CAJA A EXCEL / CSV (UTF-8 BOM)
// =============================================================================
function _downloadCsvFile(filename, rows) {
  const escapeCell = (val) => {
    const s = String(val === null || val === undefined ? '' : val);
    return '"' + s.replace(/"/g, '""') + '"';
  };
  const csvContent = '\uFEFF' + rows.map((r) => r.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function exportActiveSalesReportCsv() {
  const f = sysState.authenticatedPharmacy || { id: 1, nombre: 'Farmacia' };
  const fid = Number(f.id || 1);
  const safeName = (f.nombre || 'Farmacia').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const hoy = new Date().toISOString().slice(0, 10);

  let txs = Array.isArray(sysState.transactions) ? sysState.transactions : [];
  try {
    const res = await fetch(`/api/transactions?farmacia_id=${fid}&periodo=TODO&limit=1000`);
    const data = await res.json();
    if (data && data.ok && Array.isArray(data.transactions)) {
      txs = data.transactions;
    }
  } catch (e) {}

  if (!txs.length) {
    if (typeof showToast === 'function') showToast('No hay ventas registradas para exportar.', 'info');
    return;
  }

  const rows = [
    [
      'Codigo Orden', 'Fecha y Hora', 'Canal', 'Cliente', 'Telefono',
      'Metodo de Pago', 'NCF / Comprobante', 'Seguro ARS',
      'Subtotal (RD$)', 'Descuento (RD$)', 'Total (RD$)',
      'Estado', 'Atendido Por', 'Detalle Productos'
    ]
  ];

  let sumSub = 0;
  let sumDesc = 0;
  let sumTot = 0;

  txs.forEach((tx) => {
    const sub = Number(tx.subtotal ?? tx.total ?? 0);
    const tot = Number(tx.total ?? 0);
    const desc = Number(tx.descuento_bonificacion_monto ?? Math.max(0, sub - tot));
    const isAnulada = ['ANULADO', 'CANCELADO'].includes(String(tx.estado_pedido || '').toUpperCase());
    if (!isAnulada) {
      sumSub += sub;
      sumDesc += desc;
      sumTot += tot;
    }
    const itemsTxt = Array.isArray(tx.items)
      ? tx.items.map((it) => `${it.cantidad_presentacion}x ${it.presentacion} ${it.nombre_comercial}`).join(' | ')
      : '';

    rows.push([
      tx.codigo_orden || '',
      tx.fecha_hora || '',
      tx.canal || '',
      tx.cliente_nombre || '',
      tx.cliente_telefono || '',
      tx.metodo_pago || '',
      tx.numero_comprobante || tx.referencia_pago || '',
      tx.seguro_ars || 'Sin Seguro',
      sub.toFixed(2),
      desc.toFixed(2),
      tot.toFixed(2),
      tx.estado_pedido || '',
      tx.atendido_por || '',
      itemsTxt
    ]);
  });

  rows.push([]);
  rows.push(['TOTALES (EXCLUYE ANULADAS)', '', '', '', '', '', '', '', sumSub.toFixed(2), sumDesc.toFixed(2), sumTot.toFixed(2), '', '', '']);

  _downloadCsvFile(`Reporte_Ventas_${safeName}_${hoy}.csv`, rows);
  if (typeof showToast === 'function') {
    showToast(`📊 Reporte exportado (${txs.length} transacciones) en formato Excel/CSV.`, 'success');
  }
}

async function exportPosCajaSummaryCsv() {
  const f = sysState.authenticatedPharmacy || { id: 1, nombre: 'Farmacia' };
  const fid = Number(f.id || 1);
  const safeName = (f.nombre || 'Farmacia').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const hoy = new Date().toISOString().slice(0, 10);

  let shift = window.cajaActiveShift || null;
  if (!shift) {
    try {
      const r = await fetch(`/api/pos/caja/resumen?farmacia_id=${fid}`);
      shift = await r.json();
    } catch (e) {}
  }

  const rows = [
    ['REPORTE DE CUADRE Y CORTES DE CAJA', f.nombre || 'Farmacia', hoy],
    [],
    ['RESUMEN DEL TURNO ACTUAL'],
    ['Concepto', 'Monto / Valor']
  ];

  if (shift && shift.ok) {
    const fi = shift.fondo_inicial || {};
    const v = shift.ventas || {};
    rows.push(['Cajero', shift.cajero || 'Cajero']);
    rows.push(['Fecha Apertura Turno', shift.fecha_apertura_turno || '']);
    rows.push(['Tasa USD (RD$)', Number(shift.tasa_cambio_usd || 60).toFixed(2)]);
    rows.push(['Fondo Inicial DOP', Number(fi.dop || 0).toFixed(2)]);
    rows.push(['Fondo Inicial USD', Number(fi.usd || 0).toFixed(2)]);
    rows.push(['Ventas Efectivo DOP', Number(v.efectivo_dop || 0).toFixed(2)]);
    rows.push(['Ventas Efectivo USD', Number(v.efectivo_usd || 0).toFixed(2)]);
    rows.push(['Ventas Tarjeta DOP', Number(v.tarjeta_dop || 0).toFixed(2)]);
    rows.push(['Ventas Transferencia/Deposito DOP', Number(v.transferencia_dop || 0).toFixed(2)]);
    rows.push(['Salidas / Gastos Menores de Caja (DOP)', (-Number(shift.total_salidas_dop || 0)).toFixed(2)]);
    rows.push(['Total Esperado en Gaveta (DOP)', Number(shift.total_esperado_gaveta_dop || 0).toFixed(2)]);
  }

  // Cargar historial de cortes X / Z cerrados
  try {
    const rHist = await fetch(`/api/pos/caja/historial?farmacia_id=${fid}`);
    const dHist = await rHist.json();
    const cortes = (dHist && Array.isArray(dHist.cortes)) ? dHist.cortes : [];
    if (cortes.length) {
      rows.push([]);
      rows.push(['HISTORIAL DE CORTES X / Z']);
      rows.push([
        'Codigo Cierre', 'Tipo Corte', 'Cajero', 'Fecha Apertura', 'Fecha Corte',
        'Fondo Inicial DOP', 'Ventas Efectivo DOP', 'Ventas Tarjeta DOP',
        'Ventas Transferencia DOP', 'Total Ventas DOP', 'Total Contado DOP',
        'Diferencia DOP', 'Estado Cuadre'
      ]);
      cortes.forEach((c) => {
        rows.push([
          c.codigo_cierre || '',
          c.tipo_corte || '',
          c.cajero_nombre || '',
          c.fecha_apertura || '',
          c.fecha_corte || '',
          Number(c.fondo_inicial_dop || 0).toFixed(2),
          Number(c.ventas_efectivo_dop || 0).toFixed(2),
          Number(c.ventas_tarjeta_dop || 0).toFixed(2),
          Number(c.ventas_transferencia_dop || 0).toFixed(2),
          Number(c.total_ventas_dop || 0).toFixed(2),
          Number(c.total_contado_dop || 0).toFixed(2),
          Number(c.diferencia_dop || 0).toFixed(2),
          c.estado_cuadre || ''
        ]);
      });
    }
  } catch (e) {}

  _downloadCsvFile(`Cortes_Caja_${safeName}_${hoy}.csv`, rows);
  if (typeof showToast === 'function') {
    showToast('📊 Cuadre y cortes de caja exportados a Excel/CSV.', 'success');
  }
}

window.exportActiveSalesReportCsv = exportActiveSalesReportCsv;
window.exportPosCajaSummaryCsv = exportPosCajaSummaryCsv;


// =============================================================================
// SALIDAS / GASTOS MENORES DE CAJA CHICA EN EL TURNO
// =============================================================================
function renderPosCajaExpenses(data) {
  const badge = document.getElementById('caja-total-salidas-badge');
  const listEl = document.getElementById('caja-expenses-list');
  const totalSalidas = Number(data?.total_salidas_dop || 0);
  if (badge) badge.textContent = '-' + formatRD(totalSalidas);

  if (!listEl) return;
  const list = Array.isArray(data?.salidas_caja) ? data.salidas_caja : [];
  if (!list.length) {
    listEl.innerHTML = '<p class="text-[11px] text-rose-700/70 italic">Sin salidas de efectivo registradas en el turno de hoy.</p>';
    return;
  }
  listEl.innerHTML = list.map((ex) => {
    const hora = (ex.fecha_hora || '').slice(11, 16) || '';
    return `
      <div class="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white border border-rose-200 text-[11px]">
        <div class="min-w-0 pr-2">
          <span class="font-bold text-slate-900">${escapeQuote(ex.concepto)}</span>
          <span class="text-slate-400 font-mono ml-1.5">${hora ? `(${hora})` : ''}</span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <span class="font-mono font-black text-rose-700">-${formatRD(ex.monto_dop)}</span>
          <button type="button" onclick="deletePosCajaExpense(${ex.id})" class="text-slate-400 hover:text-rose-600 font-black cursor-pointer" title="Eliminar salida">✕</button>
        </div>
      </div>
    `;
  }).join('');
}

async function submitPosCajaExpense() {
  const concInp = document.getElementById('caja-exp-concepto');
  const montoInp = document.getElementById('caja-exp-monto');
  const concepto = concInp ? concInp.value.trim() : '';
  const monto = parseFloat(montoInp ? montoInp.value : '0') || 0;

  if (!concepto) {
    showToast('Ingresa el concepto de la salida de caja (ej. Pago delivery, agua).', 'error');
    if (concInp) concInp.focus();
    return;
  }
  if (monto <= 0) {
    showToast('Ingresa un monto válido mayor a RD$ 0.00.', 'error');
    if (montoInp) montoInp.focus();
    return;
  }

  const f = sysState.authenticatedPharmacy || { id: 1 };
  try {
    const res = await fetch('/api/pos/caja/salida', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: Number(f.id || 1),
        concepto: concepto,
        monto_dop: monto,
        usuario: f.nombre_usuario_actual || f.usuario_actual || f.usuario_admin || 'Cajero'
      })
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'No se pudo registrar la salida de caja.', 'error');
      return;
    }
    if (concInp) concInp.value = '';
    if (montoInp) montoInp.value = '';
    await loadCajaShiftSummary();
    if (typeof recalculateCajaCounting === 'function') recalculateCajaCounting();
    showToast(`💸 Salida registrada (-${formatRD(monto)}). Total esperado en gaveta actualizado.`, 'success');
  } catch (err) {
    console.error('Error registrando salida de caja:', err);
    showToast('Error de conexión al registrar salida de caja.', 'error');
  }
}

async function deletePosCajaExpense(expenseId) {
  if (!confirm('¿Eliminar esta salida de caja del turno?')) return;
  const f = sysState.authenticatedPharmacy || { id: 1 };
  try {
    const res = await fetch('/api/pos/caja/salida/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: Number(f.id || 1),
        expense_id: expenseId,
        usuario: f.nombre_usuario_actual || f.usuario_actual || f.usuario_admin || 'Cajero'
      })
    });
    const data = await res.json();
    if (data.ok) {
      await loadCajaShiftSummary();
      if (typeof recalculateCajaCounting === 'function') recalculateCajaCounting();
      showToast('Salida de caja eliminada.', 'info');
    }
  } catch (err) {}
}

window.renderPosCajaExpenses = renderPosCajaExpenses;
window.submitPosCajaExpense = submitPosCajaExpense;
window.deletePosCajaExpense = deletePosCajaExpense;


// =============================================================================
// ALERTA DE DEUDA PENDIENTE EN MOSTRADOR Y RECIBO IMPRIMIBLE DE ABONO
// =============================================================================
function checkPosClientPendingDebt() {
  const alertEl = document.getElementById('pos-client-debt-alert');
  const amountEl = document.getElementById('pos-client-debt-amount');
  if (!alertEl || !amountEl) return;

  const cedRaw = (document.getElementById('pos-client-cedula')?.value || '').trim();
  const nameRaw = (document.getElementById('pos-client-name')?.value || '').trim();
  const phoneRaw = (document.getElementById('pos-client-phone')?.value || '').trim();

  const cedDigits = cedRaw.replace(/[^0-9]/g, '');
  const phoneDigits = phoneRaw.replace(/[^0-9]/g, '');
  const nameLower = nameRaw.toLowerCase();
  const isGenericName = !nameLower || nameLower === 'cliente de mostrador' || nameLower.length < 3;

  if (!cedDigits && !phoneDigits && isGenericName) {
    alertEl.classList.add('hidden');
    return;
  }

  const debtors = Array.isArray(sysState.debtors) ? sysState.debtors : [];
  const matches = debtors.filter((d) => {
    const saldo = Number(d.saldo_pendiente_rd || 0);
    if (saldo <= 0.01) return false;
    const dCed = String(d.cedula || '').replace(/[^0-9]/g, '');
    const dPhone = String(d.cliente_telefono || '').replace(/[^0-9]/g, '');
    const dName = String(d.cliente_nombre || '').trim().toLowerCase();

    if (cedDigits && cedDigits.length >= 6 && dCed && dCed === cedDigits) return true;
    if (phoneDigits && phoneDigits.length >= 7 && dPhone && dPhone.includes(phoneDigits)) return true;
    if (!isGenericName && dName && (dName.includes(nameLower) || nameLower.includes(dName))) return true;
    return false;
  });

  if (!matches.length) {
    alertEl.classList.add('hidden');
    return;
  }

  const totalSaldo = matches.reduce((acc, d) => acc + Number(d.saldo_pendiente_rd || 0), 0);
  const nombres = [...new Set(matches.map((d) => d.cliente_nombre))].slice(0, 2).join(', ');
  amountEl.textContent = `⚠️ Saldo pendiente: ${formatRD(totalSaldo)} (${matches.length} cuenta${matches.length > 1 ? 's' : ''} • ${nombres})`;
  alertEl.classList.remove('hidden');
}

function showDebtorPaymentReceiptModal(debtor, abonoRD) {
  const f = sysState.authenticatedPharmacy || {};
  const area = document.getElementById('printable-receipt-area');
  if (!area) return;

  const nowStr = new Date().toLocaleString();
  const pharmacyTitle = escapeQuote((f.nombre || 'MI FARMACIA').toUpperCase());
  const pharmacyTel = f.telefono || f.telefono_whatsapp || '';
  const saldoRestante = Math.max(0, Number(debtor.saldo_pendiente_rd ?? 0));

  area.innerHTML = `
    <div class="text-center space-y-1">
      <div class="flex justify-center mb-1"><img src="/icon-192.png" class="w-11 h-11 object-contain mx-auto" /></div>
      <h3 class="text-lg font-black text-teal-900 tracking-wider">${pharmacyTitle}</h3>
      ${f.eslogan ? `<p class="text-xs font-semibold text-teal-700">${escapeQuote(f.eslogan)}</p>` : ''}
      <p class="text-[11px] font-mono font-bold text-slate-600">RNC: ${escapeQuote(f.rnc || 'N/A')}${pharmacyTel ? ` | Tel: ${escapeQuote(pharmacyTel)}` : ''}</p>
      ${f.direccion ? `<p class="text-[11px] text-slate-500">${escapeQuote(f.direccion)}</p>` : ''}
    </div>
    <div class="border-t-2 border-dashed border-teal-200 my-2"></div>
    <div class="text-center">
      <span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[10px] font-black uppercase">RECIBO DE ABONO A CUENTA POR COBRAR</span>
    </div>
    <div class="text-[11px] space-y-1 mt-2">
      <div class="flex justify-between"><span>Fecha y Hora:</span><span>${escapeQuote(nowStr)}</span></div>
      <div class="flex justify-between"><span>Cliente:</span><strong>${escapeQuote(debtor.cliente_nombre || 'Cliente')}</strong></div>
      ${debtor.cliente_telefono ? `<div class="flex justify-between"><span>Teléfono:</span><span class="font-mono">${escapeQuote(debtor.cliente_telefono)}</span></div>` : ''}
      ${debtor.cedula ? `<div class="flex justify-between"><span>Cédula:</span><span class="font-mono">${escapeQuote(debtor.cedula)}</span></div>` : ''}
      ${debtor.concepto ? `<div class="flex justify-between"><span>Concepto:</span><span>${escapeQuote(debtor.concepto)}</span></div>` : ''}
      <div class="flex justify-between"><span>Recibido por:</span><span>${escapeQuote(f.nombre_usuario_actual || f.usuario_actual || 'Cajero')}</span></div>
    </div>
    <div class="border-t border-slate-200 my-2 pt-2 space-y-1 text-xs">
      ${debtor.monto_deuda_rd !== undefined ? `<div class="flex justify-between text-slate-600"><span>Monto Original Deuda:</span><span class="font-mono">${formatRD(debtor.monto_deuda_rd)}</span></div>` : ''}
      <div class="flex justify-between text-emerald-700 font-black text-sm">
        <span>ABONO RECIBIDO HOY:</span>
        <span class="font-mono">${formatRD(abonoRD)}</span>
      </div>
      <div class="flex justify-between font-extrabold ${saldoRestante > 0 ? 'text-rose-700' : 'text-emerald-800'} pt-1 border-t border-slate-100">
        <span>SALDO PENDIENTE ACTUAL:</span>
        <span class="font-mono">${saldoRestante > 0 ? formatRD(saldoRestante) : 'RD$ 0.00 (SALDADO)'}</span>
      </div>
    </div>
    <div class="border-t-2 border-dashed border-teal-200 my-2 pt-2 text-center">
      <p class="text-xs font-semibold text-slate-600">${escapeQuote(f.mensaje_factura || '¡Gracias por su abono y preferencia!')}</p>
    </div>
  `;

  showModal('invoice-receipt-modal');
}

window.checkPosClientPendingDebt = checkPosClientPendingDebt;
window.showDebtorPaymentReceiptModal = showDebtorPaymentReceiptModal;

(function restoreReceiptPaperFormat() {
  try {
    const saved = localStorage.getItem('farmasys_receipt_paper_width');
    const sel = document.getElementById('receipt-print-format');
    if (saved && sel) {
      sel.value = saved;
      if (typeof onReceiptPrintFormatChange === 'function') onReceiptPrintFormatChange(saved);
    }
  } catch (e) {}
})();


// =============================================================================
// ADVERTENCIA DE VENTAS EN ESPERA ANTES DE CERRAR CAJA (CORTE X / Z)
// =============================================================================
function checkHeldSalesWarningInCaja() {
  const warnEl = document.getElementById('caja-held-sales-warning');
  const txtEl = document.getElementById('caja-held-sales-warning-text');
  if (!warnEl || !txtEl) return;

  const list = Array.isArray(sysState.heldSales) ? sysState.heldSales : [];
  if (!list.length) {
    warnEl.classList.add('hidden');
    return;
  }

  const labels = list.map((s) => `${s.label} (${s.totalText})`).join(', ');
  txtEl.textContent = `Tienes ${list.length} venta(s) en pausa: ${labels}. Cóbralas o descártalas antes de cerrar el turno (Corte Z).`;
  warnEl.classList.remove('hidden');
}

function discardAllHeldSalesFromCaja() {
  const list = Array.isArray(sysState.heldSales) ? sysState.heldSales : [];
  if (!list.length) return;
  if (!confirm(`¿Seguro que deseas descartar las ${list.length} venta(s) en espera?`)) return;
  sysState.heldSales = [];
  if (typeof saveHeldPosSales === 'function') saveHeldPosSales();
  if (typeof renderHeldPosSalesPills === 'function') renderHeldPosSalesPills();
  checkHeldSalesWarningInCaja();
  if (typeof showToast === 'function') showToast('Ventas en espera descartadas.', 'info');
}

window.checkHeldSalesWarningInCaja = checkHeldSalesWarningInCaja;
window.discardAllHeldSalesFromCaja = discardAllHeldSalesFromCaja;


async function populatePosCourierAssignSelect(trackingData) {
  const sel = document.getElementById('pos-delivery-assign-courier-select');
  if (!sel || !sysState.authenticatedPharmacy) return;
  try {
    const fid = sysState.authenticatedPharmacy.id || 1;
    const res = await fetch(`/api/delivery/repartidores?farmacia_id=${fid}`);
    const data = await res.json();
    const couriers = (data && data.ok && Array.isArray(data.repartidores)) ? data.repartidores : [];
    sysState.deliveryCouriers = couriers;
    const currentName = trackingData && trackingData.repartidor ? trackingData.repartidor.nombre : '';
    if (!couriers.length) {
      sel.innerHTML = '<option value="">Sin delivery registrado (0)</option>';
      return;
    }
    sel.innerHTML = '<option value="">Elegir delivery registrado...</option>' + couriers.map((u) => {
      const gpsTag = u.gps_en_linea ? '🟢 GPS activo' : '⚪ GPS en espera';
      const val = `${u.nombre_completo} (${u.username})`;
      const selected = currentName && currentName.includes(u.nombre_completo) ? 'selected' : '';
      return `<option value="${escapeBarcodeXml(val)}" ${selected}>🛵 ${escapeBarcodeXml(u.nombre_completo)} — ${gpsTag}</option>`;
    }).join('');
  } catch (e) {}
}

async function assignCourierFromPosModal(iniciarEnvio = true) {
  const sel = document.getElementById('pos-delivery-assign-courier-select');
  const orderCode = activePosDeliveryOrderCode || document.getElementById('pos-delivery-modal-order')?.textContent?.trim();
  const repName = sel ? sel.value.trim() : '';
  if (!orderCode || orderCode === '—' || orderCode === 'Sin pedidos activos' || !repName) {
    showToast('Selecciona un repartidor registrado para asignar y mandar el pedido.', 'error');
    return;
  }
  const fid = sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1;
  try {
    const res = await fetch('/api/delivery/asignar-repartidor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        codigo_orden: orderCode,
        repartidor_nombre: repName,
        iniciar_envio: !!iniciarEnvio,
      }),
    });
    const data = await res.json();
    if (data.ok) {
      showToast(`🚀 Pedido #${orderCode} enviado con ${data.repartidor_nombre}. Mapa activo en vivo.`, 'success');
      await refreshPosDeliveryTrackingData(orderCode);
    } else {
      showToast(data.error || 'No se pudo asignar el repartidor.', 'error');
    }
  } catch (e) {
    showToast('Error de conexión al asignar repartidor.', 'error');
  }
}


// ============================================================================
// COMPARTIR LINK DIRECTO Y CÓDIGO QR IMPRIMIBLE DE LA FARMACIA
// ============================================================================

function getPharmacyDirectAppUrl() {
  const fid = (sysState && sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1;
  return `${window.location.origin}/app?farmacia_id=${fid}`;
}

function openPharmacyShareQrModal() {
  const ph = (sysState && sysState.authenticatedPharmacy) || {};
  const directUrl = getPharmacyDirectAppUrl();

  const nameEl = document.getElementById('qr-poster-pharmacy-name');
  if (nameEl) nameEl.textContent = ph.nombre || 'Mi Farmacia';
  const metaEl = document.getElementById('qr-poster-pharmacy-meta');
  if (metaEl) metaEl.textContent = [ph.direccion || ph.ciudad_sector, ph.telefono].filter(Boolean).join(' • ');

  const urlInput = document.getElementById('qr-poster-url-input');
  if (urlInput) urlInput.value = directUrl;

  const qrImg = document.getElementById('qr-poster-img');
  if (qrImg) {
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(directUrl)}`;
  }

  const modal = document.getElementById('pharmacy-share-qr-modal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closePharmacyShareQrModal() {
  const modal = document.getElementById('pharmacy-share-qr-modal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

async function copyPharmacyShareLink() {
  const url = getPharmacyDirectAppUrl();
  try {
    await navigator.clipboard.writeText(url);
    showToast('📋 Enlace directo de la farmacia copiado al portapapeles.', 'success');
  } catch (e) {
    const inp = document.getElementById('qr-poster-url-input');
    if (inp) {
      inp.select();
      document.execCommand('copy');
      showToast('📋 Enlace copiado.', 'success');
    }
  }
}

function sharePharmacyLinkWhatsApp() {
  const ph = (sysState && sysState.authenticatedPharmacy) || {};
  const url = getPharmacyDirectAppUrl();
  const msg = `¡Hola! Haz tus pedidos de medicamentos o rastrea tu delivery en *${ph.nombre || 'nuestra farmacia'}* entrando directo aquí:
${url}`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
}

function printPharmacyQrPoster() {
  const poster = document.getElementById('printable-pharmacy-qr-poster');
  if (!poster) return;
  const w = window.open('', '_blank', 'width=520,height=680');
  if (!w) {
    window.print();
    return;
  }
  const ph = (sysState && sysState.authenticatedPharmacy) || {};
  const directUrl = getPharmacyDirectAppUrl();
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(directUrl)}`;
  w.document.write(`
    <!doctype html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <title>Cartel QR - ${ph.nombre || 'Farmacia'}</title>
      <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 32px; color: #0f172a; }
        .card { border: 3px solid #0d9488; border-radius: 24px; padding: 28px; max-width: 400px; margin: 0 auto; }
        .tag { display: inline-block; background: #ccfbf1; color: #115e59; font-weight: 800; font-size: 11px; padding: 4px 12px; border-radius: 999px; text-transform: uppercase; }
        h1 { font-size: 24px; margin: 12px 0 4px; }
        .meta { font-size: 12px; color: #475569; margin-bottom: 18px; }
        img { width: 240px; height: 240px; border: 2px solid #e2e8f0; border-radius: 16px; padding: 8px; }
        .hint { font-size: 13px; font-weight: 700; margin-top: 16px; color: #1e293b; }
        .url { font-family: monospace; font-size: 11px; color: #0f766e; margin-top: 10px; word-break: break-all; }
      </style>
    </head>
    <body>
      <div class="card">
        <span class="tag">Pedidos Online y Delivery en Vivo</span>
        <h1>${ph.nombre || 'Mi Farmacia'}</h1>
        <p class="meta">${[ph.direccion || ph.ciudad_sector, ph.telefono].filter(Boolean).join(' • ')}</p>
        <img src="${qrSrc}" alt="QR" onload="setTimeout(function(){window.print();}, 250);" />
        <p class="hint">Escanea este código QR con la cámara de tu celular para pedir tus medicamentos.</p>
        <p class="url">${directUrl}</p>
      </div>
    </body>
    </html>
  `);
  w.document.close();
}


// ============================================================================
// CATÁLOGO DE PROVEEDORES Y FACTURAS DE COMPRA POR LOTE
// ============================================================================

async function loadSuppliersForReplenishSelect() {
  const sel = document.getElementById('replenish-supplier-select');
  if (!sel || !sysState.authenticatedPharmacy) return;
  try {
    const fid = sysState.authenticatedPharmacy.id || 1;
    const res = await fetch(`/api/suppliers?farmacia_id=${fid}`);
    const data = await res.json();
    const list = (data && data.ok && Array.isArray(data.suppliers)) ? data.suppliers : [];
    sel.innerHTML = '<option value="">-- Sin proveedor específico --</option>' + list.map((s) =>
      `<option value="${s.id}">${s.nombre}${s.dias_credito > 0 ? ` (${s.dias_credito}d crédito)` : ''}</option>`
    ).join('');
  } catch (e) {}
}

function openSuppliersPurchasesModal() {
  const modal = document.getElementById('suppliers-purchases-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  loadSuppliersAndInvoices();
}

function closeSuppliersPurchasesModal() {
  const modal = document.getElementById('suppliers-purchases-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

async function loadSuppliersAndInvoices() {
  if (!sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id || 1;
  const supBox = document.getElementById('suppliers-list-box');
  const invBox = document.getElementById('purchase-invoices-list-box');

  try {
    const [resSup, resInv] = await Promise.all([
      fetch(`/api/suppliers?farmacia_id=${fid}`),
      fetch(`/api/purchases?farmacia_id=${fid}`),
    ]);
    const dataSup = await resSup.json();
    const dataInv = await resInv.json();

    const sups = (dataSup && dataSup.ok) ? (dataSup.suppliers || []) : [];
    const invs = (dataInv && dataInv.ok) ? (dataInv.invoices || []) : [];

    if (supBox) {
      supBox.innerHTML = sups.length === 0
        ? '<p class="text-xs text-slate-400 p-3 bg-slate-50 rounded-xl">Sin proveedores registrados.</p>'
        : sups.map((s) => `
          <div class="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-0.5">
            <p class="font-extrabold text-slate-900">${s.nombre}</p>
            <p class="text-[11px] text-slate-600">${s.rnc ? 'RNC: ' + s.rnc + ' • ' : ''}${s.telefono || 'Sin tel.'}</p>
            <p class="text-[10px] font-bold text-teal-700">${s.dias_credito > 0 ? `Crédito ${s.dias_credito} días` : 'Contado'}${s.contacto ? ' • ' + s.contacto : ''}</p>
          </div>
        `).join('');
    }

    if (invBox) {
      invBox.innerHTML = invs.length === 0
        ? '<p class="text-xs text-slate-400 p-3 bg-slate-50 rounded-xl">Aún no hay facturas de compra registradas al reponer inventario.</p>'
        : invs.map((inv) => {
          const isPend = inv.estado_pago === 'PENDIENTE';
          return `
            <div class="p-3 rounded-xl border ${isPend ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200 bg-white'} text-xs flex flex-wrap items-center justify-between gap-2">
              <div class="space-y-0.5">
                <div class="flex items-center gap-2">
                  <span class="font-mono font-black text-slate-900">Fac. #${inv.numero_factura}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-black ${isPend ? 'bg-amber-200 text-amber-950' : 'bg-emerald-100 text-emerald-800'}">${inv.condicion_pago} • ${inv.estado_pago}</span>
                </div>
                <p class="font-bold text-slate-800">${inv.proveedor_nombre} — ${inv.producto_nombre}</p>
                <p class="text-[11px] text-slate-500">Cant: <strong>+${inv.cantidad_unidades}</strong> unid. • Total: <strong class="text-teal-700">${formatRD(inv.costo_total_rd)}</strong></p>
              </div>
              ${isPend ? `
                <button type="button" onclick="markPurchasePaid(${inv.id})" class="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[11px] cursor-pointer">
                  ✅ Marcar Pagada
                </button>
              ` : ''}
            </div>
          `;
        }).join('');
    }
  } catch (e) {}
}

async function submitNewSupplier(event) {
  event.preventDefault();
  if (!sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id || 1;
  try {
    const res = await fetch('/api/suppliers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        nombre: document.getElementById('sup-nombre').value.trim(),
        rnc: document.getElementById('sup-rnc').value.trim(),
        telefono: document.getElementById('sup-telefono').value.trim(),
        dias_credito: parseInt(document.getElementById('sup-dias-credito').value || '0', 10) || 0,
        contacto: document.getElementById('sup-contacto').value.trim(),
      }),
    });
    const data = await res.json();
    if (data.ok) {
      document.getElementById('sup-nombre').value = '';
      document.getElementById('sup-rnc').value = '';
      document.getElementById('sup-telefono').value = '';
      document.getElementById('sup-contacto').value = '';
      await loadSuppliersAndInvoices();
      await loadSuppliersForReplenishSelect();
      showToast(`🏭 Proveedor '${data.supplier.nombre}' guardado.`, 'success');
    } else {
      showToast(data.error || 'No se pudo guardar el proveedor.', 'error');
    }
  } catch (e) {
    showToast('Error guardando proveedor.', 'error');
  }
}

async function markPurchasePaid(invoiceId) {
  if (!sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id || 1;
  try {
    const res = await fetch('/api/purchases/pay', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ farmacia_id: fid, invoice_id: invoiceId }),
    });
    const data = await res.json();
    if (data.ok) {
      await loadSuppliersAndInvoices();
      showToast('✅ Factura de compra marcada como PAGADA.', 'success');
    }
  } catch (e) {}
}


// ============================================================================
// BAJA FORMAL DE LOTES POR MERMA, ROTURA O VENCIMIENTO
// ============================================================================
let woCurrentLots = [];

async function openLotWriteOffModal(productoId = null, preferredLote = '') {
  const modal = document.getElementById('lot-writeoff-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');

  const prodSel = document.getElementById('wo-product-select');
  if (prodSel) {
    const prods = sysState.products || [];
    prodSel.innerHTML = prods.map((p) => {
      const stk = (p.inventario && p.inventario.stock_total_unidades) ?? p.stock_total_unidades ?? 0;
      return `<option value="${p.id}">${p.nombre_comercial} (Stock: ${stk})</option>`;
    }).join('');
    if (productoId) prodSel.value = String(productoId);
  }

  await onWriteOffProductChange(preferredLote);
  await loadLotWriteOffHistory();
}

function closeLotWriteOffModal() {
  const modal = document.getElementById('lot-writeoff-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

async function onWriteOffProductChange(preferredLote = '') {
  const prodSel = document.getElementById('wo-product-select');
  const lotSel = document.getElementById('wo-lot-select');
  if (!prodSel || !lotSel) return;
  const pid = parseInt(prodSel.value, 10);
  const p = (sysState.products || []).find((x) => Number(x.id) === pid);
  const fid = sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1;

  woCurrentLots = [];
  try {
    const res = await fetch(`/api/inventory/lots?farmacia_id=${fid}&producto_id=${pid}`);
    const data = await res.json();
    if (data && data.ok && Array.isArray(data.lots)) {
      woCurrentLots = data.lots.filter((l) => Number(l.cantidad_disponible || 0) > 0);
    }
  } catch (e) {}

  if (woCurrentLots.length === 0 && p) {
    const stk = (p.inventario && p.inventario.stock_total_unidades) ?? p.stock_total_unidades ?? 0;
    const expTxt = (p.fecha_vencimiento && !String(p.fecha_vencimiento).startsWith('209')) ? `Vence: ${p.fecha_vencimiento}` : 'Sin vencimiento';
    lotSel.innerHTML = `<option value="0" data-lote="${p.lote || 'SIN-VENC'}" data-disp="${stk}">📅 ${expTxt} (${stk} u. disponibles)</option>`;
  } else {
    lotSel.innerHTML = woCurrentLots.map((l) => {
      const expTxt = (l.fecha_vencimiento && !String(l.fecha_vencimiento).startsWith('209')) ? `Vence: ${l.fecha_vencimiento}` : 'Sin vencimiento';
      return `<option value="${l.id}" data-lote="${l.numero_lote}" data-disp="${l.cantidad_disponible}">📅 ${expTxt} (${l.cantidad_disponible} u. disponibles)</option>`;
    }).join('');
    if (preferredLote) {
      const match = woCurrentLots.find((l) => l.numero_lote === preferredLote);
      if (match) lotSel.value = String(match.id);
    }
  }
  updateWriteOffCostPreview();
}

function setWriteOffFullLot() {
  const lotSel = document.getElementById('wo-lot-select');
  const qtyInp = document.getElementById('wo-qty');
  if (!lotSel || !qtyInp) return;
  const opt = lotSel.options[lotSel.selectedIndex];
  const disp = parseInt(opt?.getAttribute('data-disp') || '1', 10) || 1;
  qtyInp.value = Math.max(1, disp);
  updateWriteOffCostPreview();
}

function updateWriteOffCostPreview() {
  const prodSel = document.getElementById('wo-product-select');
  const qtyInp = document.getElementById('wo-qty');
  const prevEl = document.getElementById('wo-cost-preview');
  if (!prodSel || !qtyInp || !prevEl) return;
  const pid = parseInt(prodSel.value, 10);
  const p = (sysState.products || []).find((x) => Number(x.id) === pid);
  const costo = Number((p && p.precio_costo) || 0);
  const qty = Math.max(0, parseInt(qtyInp.value || '0', 10) || 0);
  prevEl.textContent = formatRD(costo * qty);
}

async function submitLotWriteOff(event) {
  event.preventDefault();
  if (!sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id || 1;
  const pid = parseInt(document.getElementById('wo-product-select')?.value || '0', 10);
  const lotSel = document.getElementById('wo-lot-select');
  const opt = lotSel ? lotSel.options[lotSel.selectedIndex] : null;
  const loteId = parseInt(lotSel?.value || '0', 10) || null;
  const numeroLote = opt?.getAttribute('data-lote') || '';
  const qty = parseInt(document.getElementById('wo-qty')?.value || '0', 10);
  const motivoTipo = document.getElementById('wo-motivo-tipo')?.value || 'VENCIDO';
  const motivoDetalle = document.getElementById('wo-motivo-detalle')?.value?.trim() || '';
  const responsable = sysState.authenticatedPharmacy.nombre_usuario_actual || sysState.authenticatedPharmacy.usuario_actual || 'Administrador';

  try {
    const res = await fetch('/api/inventory/merma', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        producto_id: pid,
        lote_id: loteId,
        numero_lote: numeroLote,
        cantidad_unidades: qty,
        motivo_tipo: motivoTipo,
        motivo_detalle: motivoDetalle,
        responsable: responsable,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'No se pudo registrar la baja.', 'error');
      return;
    }
    document.getElementById('wo-motivo-detalle').value = '';
    await loadSysProducts();
    await loadSysDashboard();
    await onWriteOffProductChange();
    await loadLotWriteOffHistory();
    showToast(`🗑️ Baja registrada: -${data.record.cantidad_unidades} u. (Pérdida: ${formatRD(data.record.costo_total_perdido_rd)}).`, 'success');
  } catch (e) {
    showToast('Error al registrar la baja de inventario.', 'error');
  }
}

async function loadLotWriteOffHistory() {
  const listEl = document.getElementById('wo-history-list');
  const badgeEl = document.getElementById('wo-total-loss-badge');
  if (!listEl || !sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id || 1;
  try {
    const res = await fetch(`/api/inventory/mermas?farmacia_id=${fid}`);
    const data = await res.json();
    if (!data.ok) return;
    if (badgeEl) badgeEl.textContent = `Pérdida Total: ${formatRD(data.total_perdido_rd || 0)}`;
    const recs = data.records || [];
    if (recs.length === 0) {
      listEl.innerHTML = '<p class="text-xs text-slate-400 p-4 text-center bg-slate-50 rounded-xl">Sin bajas o mermas registradas en esta farmacia.</p>';
      return;
    }
    listEl.innerHTML = recs.map((r) => `
      <div class="p-3 rounded-xl border border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 text-xs">
        <div>
          <div class="flex items-center gap-2">
            <span class="font-extrabold text-slate-900">${r.producto_nombre}</span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800">${r.motivo_tipo}</span>
          </div>
          <p class="text-[11px] text-slate-600">Baja: <strong>-${r.cantidad_unidades} u.</strong> • Resp: ${r.responsable}</p>
          ${r.motivo_detalle ? `<p class="text-[10px] text-slate-400">${r.motivo_detalle}</p>` : ''}
        </div>
        <div class="text-right">
          <p class="font-mono font-black text-rose-700">-${formatRD(r.costo_total_perdido_rd)}</p>
          <p class="text-[10px] text-slate-400">${r.fecha_registro}</p>
        </div>
      </div>
    `).join('');
  } catch (e) {}
}


// ============================================================================
// MOTOR REAL DE CÓDIGOS DE BARRAS ESCANEABLES (ISO/IEC 15420 EAN-13 & ISO/IEC 15417 CODE 128B)
// Cero dependencias externas, alta nitidez para lectores láser y 2D, impresión y descarga PNG/SVG
// ============================================================================

const FARMASYS_EAN13_L = [
  '0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011',
];
const FARMASYS_EAN13_G = [
  '0100111', '0110011', '0011011', '0100001', '0011101',
  '0111001', '0000101', '0010001', '0001001', '0010111',
];
const FARMASYS_EAN13_R = [
  '1110010', '1100110', '1101100', '1000010', '1011100',
  '1001110', '1010000', '1000100', '1001000', '1110100',
];
const FARMASYS_EAN13_PARITY = [
  'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
  'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL',
];

const FARMASYS_CODE128_PATTERNS = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

function computeEan13CheckDigit(digits12) {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += parseInt(digits12[i], 10) * (i % 2 === 0 ? 1 : 3);
  }
  return String((10 - (sum % 10)) % 10);
}

function generateUniqueEan13Code() {
  const existing = new Set(
    (sysState.products || []).map((p) => String(p.codigo_barras || '').trim())
  );
  for (let attempt = 0; attempt < 50; attempt++) {
    let base = '746';
    for (let i = 0; i < 9; i++) {
      base += Math.floor(Math.random() * 10);
    }
    const code = base + computeEan13CheckDigit(base);
    if (!existing.has(code)) return code;
  }
  const fallbackBase = ('746' + String(Date.now()).slice(-9)).slice(0, 12);
  return fallbackBase + computeEan13CheckDigit(fallbackBase);
}

function encodeEan13Bits(code13) {
  const first = parseInt(code13[0], 10);
  const parity = FARMASYS_EAN13_PARITY[first];
  let bits = '101';
  let guardMask = '111';
  for (let i = 1; i <= 6; i++) {
    const d = parseInt(code13[i], 10);
    bits += parity[i - 1] === 'L' ? FARMASYS_EAN13_L[d] : FARMASYS_EAN13_G[d];
    guardMask += '0000000';
  }
  bits += '01010';
  guardMask += '11111';
  for (let i = 7; i <= 12; i++) {
    const d = parseInt(code13[i], 10);
    bits += FARMASYS_EAN13_R[d];
    guardMask += '0000000';
  }
  bits += '101';
  guardMask += '111';
  return { format: 'EAN-13', displayCode: code13, bits, guardMask, quietModules: 12 };
}

function encodeCode128BBits(rawText) {
  const clean = String(rawText || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .trim() || '000000000000';
  const values = [104]; // Start Code B
  let checksum = 104;
  for (let i = 0; i < clean.length; i++) {
    const v = clean.charCodeAt(i) - 32;
    values.push(v);
    checksum += v * (i + 1);
  }
  values.push(checksum % 103);
  values.push(106); // Stop

  let bits = '';
  for (let idx = 0; idx < values.length; idx++) {
    const pat = FARMASYS_CODE128_PATTERNS[values[idx]];
    for (let j = 0; j < pat.length; j++) {
      const w = parseInt(pat[j], 10);
      bits += (j % 2 === 0 ? '1' : '0').repeat(w);
    }
  }
  return {
    format: 'CODE 128B',
    displayCode: clean,
    bits,
    guardMask: '0'.repeat(bits.length),
    quietModules: 12,
  };
}

function encodeScannableBarcode(rawCode) {
  const trimmed = String(rawCode || '').trim();
  if (/^\d{12}$/.test(trimmed)) {
    return encodeEan13Bits(trimmed + computeEan13CheckDigit(trimmed));
  }
  if (/^\d{13}$/.test(trimmed)) {
    const expected = computeEan13CheckDigit(trimmed.slice(0, 12));
    if (trimmed[12] === expected) {
      return encodeEan13Bits(trimmed);
    }
  }
  return encodeCode128BBits(trimmed);
}

function escapeBarcodeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeBarcodeFilename(str) {
  return String(str || 'producto')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40) || 'producto';
}

function buildScannableBarcodeSvgData(rawCode, opts = {}) {
  const enc = encodeScannableBarcode(rawCode);
  const moduleWidth = opts.moduleWidth || 2;
  const barHeight = opts.barHeight || 56;
  const guardExtra = enc.format === 'EAN-13' ? 7 : 0;
  const topPad = opts.topPad !== undefined ? opts.topPad : 8;
  const bottomPad = opts.bottomPad !== undefined ? opts.bottomPad : 20;
  const quiet = Math.max(10, opts.quietModules || enc.quietModules || 12);

  const totalModules = enc.bits.length + quiet * 2;
  const width = totalModules * moduleWidth;
  const height = topPad + barHeight + bottomPad;

  const rects = [`<rect x="0" y="0" width="${width}" height="${height}" fill="#FFFFFF"/>`];
  let i = 0;
  while (i < enc.bits.length) {
    if (enc.bits[i] === '1') {
      const isGuard = enc.guardMask[i] === '1';
      let j = i;
      while (j < enc.bits.length && enc.bits[j] === '1' && (enc.guardMask[j] === '1') === isGuard) {
        j++;
      }
      const x = (quiet + i) * moduleWidth;
      const w = (j - i) * moduleWidth;
      const h = isGuard ? barHeight + guardExtra : barHeight;
      rects.push(`<rect x="${x}" y="${topPad}" width="${w}" height="${h}" fill="#000000"/>`);
      i = j;
    } else {
      i++;
    }
  }

  let textSvg = '';
  const textY = topPad + barHeight + 15;
  if (enc.format === 'EAN-13' && enc.displayCode.length === 13) {
    const d0 = enc.displayCode[0];
    const leftGroup = enc.displayCode.slice(1, 7);
    const rightGroup = enc.displayCode.slice(7, 13);
    const fontSize = Math.round(moduleWidth * 6.5);
    const xFirst = Math.round((quiet - 5.5) * moduleWidth);
    const xLeft = Math.round((quiet + 3 + 21) * moduleWidth);
    const xRight = Math.round((quiet + 3 + 42 + 5 + 21) * moduleWidth);
    textSvg =
      `<text x="${xFirst}" y="${textY}" text-anchor="middle" font-family="Consolas, 'Courier New', monospace" font-size="${fontSize}" font-weight="700" fill="#000000">${escapeBarcodeXml(d0)}</text>` +
      `<text x="${xLeft}" y="${textY}" text-anchor="middle" font-family="Consolas, 'Courier New', monospace" font-size="${fontSize}" font-weight="700" letter-spacing="1" fill="#000000">${escapeBarcodeXml(leftGroup)}</text>` +
      `<text x="${xRight}" y="${textY}" text-anchor="middle" font-family="Consolas, 'Courier New', monospace" font-size="${fontSize}" font-weight="700" letter-spacing="1" fill="#000000">${escapeBarcodeXml(rightGroup)}</text>`;
  } else {
    const fontSize = Math.max(11, Math.round(moduleWidth * 6.2));
    textSvg = `<text x="${Math.round(width / 2)}" y="${textY}" text-anchor="middle" font-family="Consolas, 'Courier New', monospace" font-size="${fontSize}" font-weight="700" letter-spacing="1" fill="#000000">${escapeBarcodeXml(enc.displayCode)}</text>`;
  }

  return {
    enc,
    width,
    height,
    innerSvg: rects.join('') + textSvg,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${rects.join('')}${textSvg}</svg>`,
  };
}

function renderScannableBarcodeToSvg(svgEl, rawCode, opts = {}) {
  if (!svgEl) return null;
  const built = buildScannableBarcodeSvgData(rawCode, opts);
  svgEl.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svgEl.setAttribute('viewBox', `0 0 ${built.width} ${built.height}`);
  svgEl.setAttribute('width', String(built.width));
  svgEl.setAttribute('height', String(built.height));
  svgEl.setAttribute('shape-rendering', 'crispEdges');
  svgEl.style.background = '#FFFFFF';
  svgEl.innerHTML = built.innerSvg;
  return built.enc;
}

function triggerFileDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    a.remove();
    URL.revokeObjectURL(url);
  }, 500);
}

function downloadScannableBarcodePng(rawCode, meta = {}) {
  const enc = encodeScannableBarcode(rawCode);
  const includeMeta = meta.includeMeta !== false;
  const phName = includeMeta ? String(meta.phName || '').trim() : '';
  const prodName = includeMeta ? String(meta.name || '').trim() : '';
  const priceText = includeMeta ? String(meta.priceText || '').trim() : '';

  // Alta resolución con ancho de módulo entero exacto (4px por barra mínima) sin difuminado
  const modulePx = 4;
  const quiet = Math.max(12, enc.quietModules || 12);
  const barHeight = 140;
  const guardExtra = enc.format === 'EAN-13' ? 18 : 0;
  const barcodeWidth = (enc.bits.length + quiet * 2) * modulePx;

  const sidePad = 24;
  const canvasWidth = Math.max(barcodeWidth + sidePad * 2, includeMeta ? 520 : barcodeWidth + sidePad * 2);

  let yCursor = 24;
  const headerLines = [];
  if (phName) {
    headerLines.push({ text: phName.toUpperCase(), font: 'bold 18px Arial, sans-serif', color: '#0f766e', h: 24 });
  }
  if (prodName) {
    headerLines.push({ text: prodName.slice(0, 48), font: 'bold 24px Arial, sans-serif', color: '#0f172a', h: 32 });
  }
  if (priceText) {
    headerLines.push({ text: priceText, font: '900 32px Arial, sans-serif', color: '#000000', h: 40 });
  }

  const headerTotal = headerLines.reduce((acc, l) => acc + l.h, 0) + (headerLines.length ? 12 : 0);
  const digitsAreaH = 44;
  const canvasHeight = yCursor + headerTotal + barHeight + digitsAreaH + 22;

  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Fondo blanco puro obligatorio para contraste máximo del lector láser / 2D
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (const line of headerLines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, Math.round(canvasWidth / 2), yCursor, canvasWidth - 36);
    yCursor += line.h;
  }
  if (headerLines.length) yCursor += 10;

  const barcodeOriginX = Math.round((canvasWidth - barcodeWidth) / 2);
  ctx.fillStyle = '#000000';
  let i = 0;
  while (i < enc.bits.length) {
    if (enc.bits[i] === '1') {
      const isGuard = enc.guardMask[i] === '1';
      let j = i;
      while (j < enc.bits.length && enc.bits[j] === '1' && (enc.guardMask[j] === '1') === isGuard) {
        j++;
      }
      const x = barcodeOriginX + (quiet + i) * modulePx;
      const w = (j - i) * modulePx;
      const h = isGuard ? barHeight + guardExtra : barHeight;
      ctx.fillRect(x, yCursor, w, h);
      i = j;
    } else {
      i++;
    }
  }

  // Dígitos legibles debajo de las barras
  const textY = yCursor + barHeight + 10;
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 28px Consolas, "Courier New", monospace';
  if (enc.format === 'EAN-13' && enc.displayCode.length === 13) {
    const d0 = enc.displayCode[0];
    const leftGroup = enc.displayCode.slice(1, 7);
    const rightGroup = enc.displayCode.slice(7, 13);
    ctx.fillText(d0, barcodeOriginX + Math.round((quiet - 5.5) * modulePx), textY);
    ctx.fillText(leftGroup, barcodeOriginX + Math.round((quiet + 3 + 21) * modulePx), textY);
    ctx.fillText(rightGroup, barcodeOriginX + Math.round((quiet + 3 + 42 + 5 + 21) * modulePx), textY);
  } else {
    ctx.fillText(enc.displayCode, Math.round(canvasWidth / 2), textY, barcodeWidth);
  }

  const slug = sanitizeBarcodeFilename(meta.name || 'etiqueta');
  const filename = `codigo_barras_${slug}_${enc.displayCode}.png`;
  if (canvas.toBlob) {
    canvas.toBlob((blob) => {
      if (blob) {
        triggerFileDownload(blob, filename);
        showToast(`💾 Código de barras guardado en tu PC: ${filename}`, 'success');
      }
    }, 'image/png');
  } else {
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast(`💾 Código de barras guardado en tu PC: ${filename}`, 'success');
  }
}

function downloadScannableBarcodeSvg(rawCode, meta = {}) {
  const built = buildScannableBarcodeSvgData(rawCode, { moduleWidth: 2, barHeight: 62 });
  const includeMeta = meta.includeMeta !== false;
  const phName = includeMeta ? String(meta.phName || '').trim() : '';
  const prodName = includeMeta ? String(meta.name || '').trim() : '';
  const priceText = includeMeta ? String(meta.priceText || '').trim() : '';

  const totalW = Math.max(built.width + 20, includeMeta ? 270 : built.width + 20);
  let y = 14;
  const headerEls = [];
  if (phName) {
    headerEls.push(`<text x="${Math.round(totalW / 2)}" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="800" fill="#0f766e">${escapeBarcodeXml(phName.toUpperCase())}</text>`);
    y += 13;
  }
  if (prodName) {
    headerEls.push(`<text x="${Math.round(totalW / 2)}" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="800" fill="#0f172a">${escapeBarcodeXml(prodName.slice(0, 44))}</text>`);
    y += 17;
  }
  if (priceText) {
    headerEls.push(`<text x="${Math.round(totalW / 2)}" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-size="16" font-weight="900" fill="#000000">${escapeBarcodeXml(priceText)}</text>`);
    y += 12;
  }

  const offsetX = Math.round((totalW - built.width) / 2);
  const totalH = y + built.height + 6;
  const fullSvg =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}" shape-rendering="crispEdges">` +
    `<rect x="0" y="0" width="${totalW}" height="${totalH}" fill="#FFFFFF"/>` +
    headerEls.join('') +
    `<g transform="translate(${offsetX}, ${y})">${built.innerSvg}</g>` +
    `</svg>`;

  const slug = sanitizeBarcodeFilename(meta.name || 'etiqueta');
  const filename = `codigo_barras_${slug}_${built.enc.displayCode}.svg`;
  const blob = new Blob([fullSvg], { type: 'image/svg+xml;charset=utf-8' });
  triggerFileDownload(blob, filename);
  showToast(`📐 Código vectorial guardado en tu PC: ${filename}`, 'success');
}

function printScannableBarcodeLabels(meta, copies = 1, fmt = 'TERMICAS') {
  const built = buildScannableBarcodeSvgData(meta.barcodeVal, { moduleWidth: 2, barHeight: 54 });
  const includeMeta = meta.includeMeta !== false;
  const safeCopies = Math.min(100, Math.max(1, parseInt(copies, 10) || 1));

  const cardHtml = `
    <div class="label-card">
      ${includeMeta && meta.phName ? `<div class="ph">${escapeBarcodeXml(meta.phName)}</div>` : ''}
      ${includeMeta && meta.name ? `<div class="name">${escapeBarcodeXml(meta.name)}</div>` : ''}
      ${includeMeta && meta.priceText ? `<div class="price">${escapeBarcodeXml(meta.priceText)}</div>` : ''}
      <div class="bc">${built.svgMarkup}</div>
    </div>
  `;
  const allCards = Array(safeCopies).fill(cardHtml).join('');

  const pageCss = fmt === 'TERMICAS'
    ? `@page { size: 58mm auto; margin: 2mm; } body { margin: 0; background: #fff; font-family: Arial, sans-serif; } .grid { display: flex; flex-direction: column; gap: 3mm; align-items: center; } .label-card { width: 52mm; background: #fff; text-align: center; border-bottom: 1px dashed #cbd5e1; padding: 2mm 1mm 3mm; page-break-inside: avoid; }`
    : `@page { size: letter; margin: 8mm; } body { margin: 0; background: #fff; font-family: Arial, sans-serif; } .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4mm; } .label-card { background: #fff; border: 1px dashed #94a3b8; border-radius: 6px; padding: 3mm 2mm; text-align: center; page-break-inside: avoid; }`;

  const w = window.open('', '_blank', 'width=760,height=660');
  if (!w) {
    showToast('Tu navegador bloqueó la ventana de impresión. Permite ventanas emergentes o usa Guardar PNG.', 'error');
    return;
  }
  w.document.write(`
    <!doctype html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <title>Etiquetas - ${escapeBarcodeXml(meta.name || meta.barcodeVal)}</title>
      <style>
        * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; box-sizing: border-box; }
        ${pageCss}
        .ph { font-size: 8px; font-weight: 800; text-transform: uppercase; color: #0f766e; letter-spacing: 0.4px; }
        .name { font-size: 10px; font-weight: 800; color: #0f172a; margin: 1px 0; line-height: 1.15; }
        .price { font-size: 14px; font-weight: 900; color: #000; margin: 1px 0 2px; }
        .bc { background: #fff; display: flex; justify-content: center; }
        .bc svg { max-width: 100%; height: auto; shape-rendering: crispEdges; }
      </style>
    </head>
    <body>
      <div class="grid">${allCards}</div>
      <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 200); };<\/script>
    </body>
    </html>
  `);
  w.document.close();
}

// --- Controles en vivo dentro de "Nuevo Medicamento / Mercancía" ---
function getNewProductBarcodeMeta() {
  const inp = document.getElementById('np-barcode');
  let code = (inp?.value || '').trim();
  if (!code) {
    code = generateUniqueEan13Code();
    if (inp) inp.value = code;
  }
  const name = (document.getElementById('np-name')?.value || '').trim() || 'Nuevo Producto';
  const priceVal = parseFloat(document.getElementById('np-price')?.value || '0') || 0;
  const pres = typeof getSelectedNewProductPresentation === 'function' ? getSelectedNewProductPresentation() : '';
  const phName = (sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.nombre) || 'Farmacia';
  return {
    barcodeVal: code,
    name: pres ? `${name} (${pres})` : name,
    priceText: priceVal > 0 ? formatRD(priceVal) : '',
    phName,
    includeMeta: true,
  };
}

function refreshNewProductBarcodePreview() {
  const svgEl = document.getElementById('np-barcode-preview-svg');
  if (!svgEl) return;
  const code = (document.getElementById('np-barcode')?.value || '').trim();
  const badgeEl = document.getElementById('np-barcode-format-badge');
  const metaEl = document.getElementById('np-barcode-meta-preview');
  const name = (document.getElementById('np-name')?.value || '').trim() || 'Nuevo Producto';
  const priceVal = parseFloat(document.getElementById('np-price')?.value || '0') || 0;

  if (metaEl) {
    metaEl.textContent = priceVal > 0 ? `${name} — ${formatRD(priceVal)}` : name;
  }
  if (!code) {
    svgEl.innerHTML = '';
    if (badgeEl) badgeEl.textContent = 'Sin código';
    return;
  }
  const enc = renderScannableBarcodeToSvg(svgEl, code, { moduleWidth: 2, barHeight: 46 });
  if (badgeEl && enc) {
    badgeEl.textContent = `${enc.format} • Listo para lector`;
  }
}

function printNewProductBarcode() {
  const meta = getNewProductBarcodeMeta();
  printScannableBarcodeLabels(meta, 1, 'TERMICAS');
}

function downloadNewProductBarcode(ext = 'png') {
  const meta = getNewProductBarcodeMeta();
  if (ext === 'svg') downloadScannableBarcodeSvg(meta.barcodeVal, meta);
  else downloadScannableBarcodePng(meta.barcodeVal, meta);
}

// --- Controles en vivo dentro de "Editar Producto" ---
function generateEditProductBarcode() {
  const inp = document.getElementById('edit-prod-barcode');
  const code = generateUniqueEan13Code();
  if (inp) inp.value = code;
  refreshEditProductBarcodePreview();
}

function getEditProductBarcodeMeta() {
  const inp = document.getElementById('edit-prod-barcode');
  let code = (inp?.value || '').trim();
  if (!code) {
    code = generateUniqueEan13Code();
    if (inp) inp.value = code;
  }
  const name = (document.getElementById('edit-prod-name')?.value || '').trim() || 'Producto';
  const priceVal = parseFloat(document.getElementById('edit-prod-price')?.value || '0') || 0;
  const phName = (sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.nombre) || 'Farmacia';
  return {
    barcodeVal: code,
    name,
    priceText: priceVal > 0 ? formatRD(priceVal) : '',
    phName,
    includeMeta: true,
  };
}

function refreshEditProductBarcodePreview() {
  const svgEl = document.getElementById('edit-prod-barcode-svg');
  if (!svgEl) return;
  const code = (document.getElementById('edit-prod-barcode')?.value || '').trim();
  const badgeEl = document.getElementById('edit-prod-barcode-badge');
  if (!code) {
    svgEl.innerHTML = '';
    if (badgeEl) badgeEl.textContent = 'Sin código';
    return;
  }
  const enc = renderScannableBarcodeToSvg(svgEl, code, { moduleWidth: 2, barHeight: 42 });
  if (badgeEl && enc) {
    badgeEl.textContent = `${enc.format} • Listo para lector`;
  }
}

function printEditProductBarcode() {
  const meta = getEditProductBarcodeMeta();
  printScannableBarcodeLabels(meta, 1, 'TERMICAS');
}

function downloadEditProductBarcode(ext = 'png') {
  const meta = getEditProductBarcodeMeta();
  if (ext === 'svg') downloadScannableBarcodeSvg(meta.barcodeVal, meta);
  else downloadScannableBarcodePng(meta.barcodeVal, meta);
}

// --- Modal dedicado: Impresor de Etiquetas y Códigos de Barras ---
function openBarcodeLabelsModal(productId = null) {
  const modal = document.getElementById('barcode-labels-modal');
  if (!modal) return;
  modal.classList.remove('hidden');
  modal.classList.add('flex');

  const sel = document.getElementById('lbl-product-select');
  if (sel) {
    const prods = sysState.products || [];
    sel.innerHTML = prods
      .map((p) => `<option value="${p.id}">${p.nombre_comercial} (${p.codigo_barras || 'FMS-' + p.id})</option>`)
      .join('');
    if (productId) sel.value = String(productId);
  }
  renderBarcodeLabelPreview();
}

function closeBarcodeLabelsModal() {
  const modal = document.getElementById('barcode-labels-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function getSelectedLabelData() {
  const pid = parseInt(document.getElementById('lbl-product-select')?.value || '0', 10);
  const p = (sysState.products || []).find((x) => Number(x.id) === pid) || (sysState.products || [])[0];
  if (!p) return null;
  const pres = document.getElementById('lbl-presentation-select')?.value || 'UNIDAD';
  const presPrice = (p.precios_presentacion && p.precios_presentacion[pres]) || p.precio_base || 0;
  const presTag = pres === 'CAJA' ? 'Caja' : (pres === 'BLISTER' ? 'Blíster' : (p.unidad_minima_nombre || 'Unidad'));
  const barcodeVal = String(p.codigo_barras || `FMS-${p.id}`).trim();
  const phName = (sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.nombre) || 'Farmacia';
  const showPh = document.getElementById('lbl-show-pharmacy')?.checked !== false;
  const includeMeta = document.getElementById('lbl-show-meta')?.checked !== false;
  return {
    product: p,
    presTag,
    name: `${p.nombre_comercial} (${presTag})`,
    priceText: formatRD(presPrice),
    barcodeVal,
    phName: showPh ? phName : '',
    includeMeta,
  };
}

function renderBarcodeLabelPreview() {
  const d = getSelectedLabelData();
  if (!d) return;
  const phEl = document.getElementById('lbl-prev-pharmacy');
  const nameEl = document.getElementById('lbl-prev-name');
  const priceEl = document.getElementById('lbl-prev-price');
  const svgEl = document.getElementById('lbl-prev-barcode-svg');
  const badgeEl = document.getElementById('lbl-barcode-format-badge');

  if (phEl) {
    phEl.textContent = d.phName;
    phEl.classList.toggle('hidden', !d.includeMeta || !d.phName);
  }
  if (nameEl) {
    nameEl.textContent = d.name;
    nameEl.classList.toggle('hidden', !d.includeMeta);
  }
  if (priceEl) {
    priceEl.textContent = d.priceText;
    priceEl.classList.toggle('hidden', !d.includeMeta);
  }
  if (svgEl) {
    const enc = renderScannableBarcodeToSvg(svgEl, d.barcodeVal, { moduleWidth: 2, barHeight: 52 });
    if (badgeEl && enc) {
      badgeEl.textContent = `${enc.format} • Estándar ISO`;
    }
  }
}

function downloadBarcodeLabelFile(ext = 'png') {
  const d = getSelectedLabelData();
  if (!d) {
    showToast('Seleccione un producto primero.', 'error');
    return;
  }
  if (ext === 'svg') downloadScannableBarcodeSvg(d.barcodeVal, d);
  else downloadScannableBarcodePng(d.barcodeVal, d);
}

function printBarcodeLabels() {
  const d = getSelectedLabelData();
  if (!d) return;
  const copies = Math.min(100, Math.max(1, parseInt(document.getElementById('lbl-copies')?.value || '1', 10) || 1));
  const fmt = document.getElementById('lbl-format-select')?.value || 'TERMICAS';
  printScannableBarcodeLabels(d, copies, fmt);
}


// ============================================================================
// DEVOLUCIÓN PARCIAL POR ARTÍCULO (SIN ANULAR TODA LA FACTURA)
// ============================================================================

function openPartialReturnModal(txId) {
  const tx = (sysState.transactions || []).find((t) => Number(t.id) === Number(txId));
  if (!tx) {
    showToast('No se encontró la factura seleccionada.', 'error');
    return;
  }

  document.getElementById('pr-tx-id').value = tx.id;
  document.getElementById('pr-order-code').textContent = `#${tx.codigo_orden}`;
  const listEl = document.getElementById('pr-items-list');
  const items = Array.isArray(tx.items) ? tx.items : [];

  if (items.length === 0) {
    listEl.innerHTML = '<p class="text-xs text-slate-500 p-4 text-center bg-slate-50 rounded-xl">Esta factura no tiene artículos activos para devolver.</p>';
  } else {
    listEl.innerHTML = items.map((it) => {
      const cant = Number(it.cantidad_presentacion || 1);
      const sub = Number(it.subtotal || 0);
      const unitRefund = cant > 0 ? (sub / cant) : 0;
      return `
        <div class="p-3 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <div class="space-y-0.5">
            <p class="font-extrabold text-slate-900">${it.nombre_comercial}</p>
            <p class="text-[11px] text-slate-600">Facturado: <strong>${cant}x ${it.presentacion}</strong> • Subtotal: <strong class="text-teal-700">${formatRD(sub)}</strong></p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <label class="text-[10px] font-bold text-slate-500 uppercase">Devolver:</label>
            <input
              type="number"
              min="0"
              max="${cant}"
              value="0"
              data-detalle-id="${it.id}"
              data-unit-refund="${unitRefund.toFixed(4)}"
              oninput="recalcPartialReturnRefund()"
              class="pr-qty-input w-16 px-2 py-1.5 rounded-xl border border-slate-300 bg-white font-mono font-black text-center"
            />
          </div>
        </div>
      `;
    }).join('');
  }

  recalcPartialReturnRefund();
  const modal = document.getElementById('partial-return-modal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closePartialReturnModal() {
  const modal = document.getElementById('partial-return-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function recalcPartialReturnRefund() {
  let totalRefund = 0;
  document.querySelectorAll('.pr-qty-input').forEach((inp) => {
    const maxQ = parseInt(inp.getAttribute('max') || '0', 10);
    let q = parseInt(inp.value || '0', 10) || 0;
    if (q < 0) q = 0;
    if (q > maxQ) { q = maxQ; inp.value = maxQ; }
    const uRef = parseFloat(inp.getAttribute('data-unit-refund') || '0') || 0;
    totalRefund += q * uRef;
  });
  const el = document.getElementById('pr-refund-total');
  if (el) el.textContent = formatRD(totalRefund);
}

async function submitPartialReturn(event) {
  event.preventDefault();
  if (!sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id || 1;
  const txId = parseInt(document.getElementById('pr-tx-id').value, 10);
  const motivo = document.getElementById('pr-motivo').value.trim() || 'Devolución parcial en mostrador';
  const usuario = sysState.authenticatedPharmacy.nombre_usuario_actual || sysState.authenticatedPharmacy.usuario_actual || 'Cajero Mostrador';

  const itemsToReturn = [];
  document.querySelectorAll('.pr-qty-input').forEach((inp) => {
    const q = parseInt(inp.value || '0', 10) || 0;
    if (q > 0) {
      itemsToReturn.push({
        detalle_id: parseInt(inp.getAttribute('data-detalle-id'), 10),
        cantidad_presentacion: q,
      });
    }
  });

  if (itemsToReturn.length === 0) {
    showToast('Indica al menos 1 unidad/artículo a devolver.', 'error');
    return;
  }

  try {
    const res = await fetch('/api/sales/partial-return', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        transaccion_id: txId,
        items: itemsToReturn,
        motivo,
        usuario,
      }),
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'No se pudo procesar la devolución parcial.', 'error');
      return;
    }
    closePartialReturnModal();
    await loadSysProducts();
    await loadSysDashboard();
    if (typeof openPosRecentSalesModal === 'function') {
      await openPosRecentSalesModal();
    }
    showToast(`📦 Devolución parcial procesada en #${data.codigo_orden}: Reembolso ${formatRD(data.monto_devuelto_rd)} (+${data.unidades_reintegradas} u. reintegradas).`, 'success');
  } catch (e) {
    showToast('Error al procesar la devolución parcial.', 'error');
  }
}


// ============================================================================
// REPORTE DE RENTABILIDAD REAL Y MARGEN DE GANANCIA
// ============================================================================

async function loadProfitabilityReport() {
  if (!sysState.authenticatedPharmacy) return;
  const fid = sysState.authenticatedPharmacy.id || 1;
  const periodo = document.getElementById('prof-period-select')?.value || 'MES';
  try {
    const res = await fetch(`/api/reports/profitability?farmacia_id=${fid}&periodo=${encodeURIComponent(periodo)}`);
    const data = await res.json();
    if (!data.ok || !data.report) return;
    const r = data.report;

    const elV = document.getElementById('prof-kpi-ventas');
    const elC = document.getElementById('prof-kpi-costo');
    const elGM = document.getElementById('prof-kpi-gastos-mermas');
    const elGMSub = document.getElementById('prof-kpi-gastos-sub');
    const elU = document.getElementById('prof-kpi-utilidad');
    const elM = document.getElementById('prof-kpi-margen');

    if (elV) elV.textContent = formatRD(r.ventas_rd);
    if (elC) elC.textContent = formatRD(r.costo_vendido_rd);
    if (elGM) elGM.textContent = formatRD((r.gastos_caja_rd || 0) + (r.mermas_rd || 0));
    if (elGMSub) elGMSub.textContent = `Gastos: ${formatRD(r.gastos_caja_rd)} • Mermas: ${formatRD(r.mermas_rd)}`;
    if (elU) {
      elU.textContent = formatRD(r.utilidad_neta_real_rd);
      elU.className = `text-lg font-black mt-1 ${r.utilidad_neta_real_rd >= 0 ? 'text-emerald-800' : 'text-rose-700'}`;
    }
    if (elM) elM.textContent = `Margen neto: ${Number(r.margen_neto_pct || 0).toFixed(1)}%`;

    const tbody = document.getElementById('prof-top-products-tbody');
    if (tbody) {
      const top = r.top_productos_rentables || [];
      if (top.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="py-4 text-center text-slate-400">Sin ventas registradas en este periodo.</td></tr>';
      } else {
        tbody.innerHTML = top.map((p) => `
          <tr class="hover:bg-slate-50">
            <td class="py-2.5 px-3 font-bold text-slate-900">${p.nombre_comercial}</td>
            <td class="py-2.5 px-3 text-center font-mono">${p.unidades_vendidas}</td>
            <td class="py-2.5 px-3 text-right font-mono">${formatRD(p.ventas_rd)}</td>
            <td class="py-2.5 px-3 text-right font-mono text-amber-800">${formatRD(p.costo_rd)}</td>
            <td class="py-2.5 px-3 text-right font-mono font-black ${p.ganancia_rd >= 0 ? 'text-emerald-700' : 'text-rose-700'}">${formatRD(p.ganancia_rd)}</td>
            <td class="py-2.5 px-3 text-right font-mono font-extrabold">${Number(p.margen_pct || 0).toFixed(1)}%</td>
          </tr>
        `).join('');
      }
    }
  } catch (e) {}
}


// ============================================================================
// RESPALDO PRIVADO DESCARGABLE POR FARMACIA (.ZIP CON .DB Y .CSV)
// ============================================================================

async function downloadPharmacyBackupZip() {
  if (!sysState.authenticatedPharmacy) {
    showToast('Inicia sesión en la farmacia primero.', 'error');
    return;
  }
  const btn = document.getElementById('btn-download-pharmacy-backup');
  const prevHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span>⏳</span> <span>Generando respaldo...</span>';
  }
  try {
    const res = await fetch('/api/backup/download');
    if (!res.ok) {
      let errMsg = 'No se pudo generar el respaldo.';
      try {
        const j = await res.json();
        if (j && j.error) errMsg = j.error;
      } catch (e) {}
      showToast(errMsg, 'error');
      return;
    }

    const blob = await res.blob();
    const disp = res.headers.get('Content-Disposition') || '';
    const match = disp.match(/filename="([^"]+)"/);
    const filename = match ? match[1] : `Respaldo_Farmacia_${sysState.authenticatedPharmacy.id}.zip`;
    const prodCnt = res.headers.get('X-Backup-Productos') || '0';
    const ventasCnt = res.headers.get('X-Backup-Ventas-Hoy') || '0';

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    showToast(`💾 Respaldo descargado (${prodCnt} productos, ${ventasCnt} ventas de hoy).`, 'success');
  } catch (e) {
    showToast('Error de conexión al descargar el respaldo.', 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = prevHtml;
    }
  }
}


// ============================================================================
// AUTOCOMPLETADO DE DATOS PERTINENTES POR CÉDULA (APP -> FARMACIA FÍSICA)
// ============================================================================
let pcCedulaDebounce = null;

function debouncedLookupPharmaCareByCedula(val) {
  clearTimeout(pcCedulaDebounce);
  const digits = String(val || '').replace(/\D/g, '');
  const stEl = document.getElementById('pc-cedula-lookup-status');
  if (digits.length < 6) {
    if (stEl) stEl.classList.add('hidden');
    return;
  }
  pcCedulaDebounce = setTimeout(() => lookupPharmaCareByCedula(val, false), 350);
}

const _globalCedulaTimers = {};
function debouncedGlobalCedulaLookup(cedulaVal, targetCfg = {}) {
  const key = (targetCfg && (targetCfg.nameId || targetCfg.statusId || 'default')) || 'default';
  clearTimeout(_globalCedulaTimers[key]);
  const digits = String(cedulaVal || '').replace(/\D/g, '');
  if (digits.length < 6) return;
  _globalCedulaTimers[key] = setTimeout(() => globalCedulaLookup(cedulaVal, targetCfg), 300);
}

async function globalCedulaLookup(cedulaVal, targetCfg = {}) {
  const clean = String(cedulaVal || '').trim();
  const digits = clean.replace(/\D/g, '');
  if (digits.length < 6) return null;
  const fid = Number((sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1);
  try {
    const res = await fetch(`/api/patient/search-checkout?farmacia_id=${fid}&q=${encodeURIComponent(clean)}`);
    const data = await res.json();
    const stEl = targetCfg.statusId ? document.getElementById(targetCfg.statusId) : null;
    if (data && data.ok && data.found && data.paciente) {
      const p = data.paciente;
      if (targetCfg.nameId) {
        const el = document.getElementById(targetCfg.nameId);
        if (el && p.nombre) el.value = p.nombre;
      }
      if (targetCfg.altNameId) {
        const el = document.getElementById(targetCfg.altNameId);
        if (el && p.nombre) el.value = p.nombre;
      }
      if (targetCfg.phoneId) {
        const el = document.getElementById(targetCfg.phoneId);
        if (el && p.telefono) el.value = p.telefono;
      }
      if (stEl) {
        if (targetCfg.statusId === 'pos-loyalty-balance-txt') {
          stEl.textContent = `✅ ${p.nombre}${p.telefono ? ' • 📞 ' + p.telefono : ''}`;
        } else {
          stEl.textContent = `✅ ${p.nombre}${p.telefono ? ' • 📞 ' + p.telefono : ''}`;
          stEl.className = 'text-[10px] font-extrabold text-emerald-700 mt-0.5';
          stEl.classList.remove('hidden');
        }
      }
      if (targetCfg.triggerLoyalty) {
        if (typeof checkPosClientPendingDebt === 'function') checkPosClientPendingDebt();
        if (typeof lookupPosLoyaltyPoints === 'function') lookupPosLoyaltyPoints();
      }
      return p;
    } else if (stEl && targetCfg.statusId !== 'pos-loyalty-balance-txt') {
      stEl.textContent = 'Paciente nuevo (sin registro previo con esta cédula)';
      stEl.className = 'text-[10px] font-semibold text-slate-500 mt-0.5';
      stEl.classList.remove('hidden');
    }
  } catch (e) {}
  return null;
}
window.debouncedGlobalCedulaLookup = debouncedGlobalCedulaLookup;
window.globalCedulaLookup = globalCedulaLookup;

async function lookupPharmaCareByCedula(cedulaVal, showNotFoundToast = false) {
  const clean = String(cedulaVal || '').trim();
  if (!clean) return;
  const fid = (sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1;
  const stEl = document.getElementById('pc-cedula-lookup-status');

  try {
    const res = await fetch(`/api/patient/search-checkout?farmacia_id=${fid}&q=${encodeURIComponent(clean)}`);
    const data = await res.json();
    if (data && data.ok && data.found && data.paciente) {
      const p = data.paciente;
      const nameInp = document.getElementById('pc-patient-name');
      const phoneInp = document.getElementById('pc-patient-phone');
      const diagInp = document.getElementById('pc-patient-diag');
      const medInp = document.getElementById('pc-patient-med');

      if (nameInp && p.nombre) nameInp.value = p.nombre;
      if (phoneInp && p.telefono) phoneInp.value = p.telefono;
      if (diagInp && p.diagnostico_cronico && !diagInp.value.trim()) diagInp.value = p.diagnostico_cronico;
      if (medInp && p.medicamento_cronico && !medInp.value.trim()) medInp.value = p.medicamento_cronico;

      if (stEl) {
        const extra = (Array.isArray(p.alergias) && p.alergias.length) ? ` • Alergias: ${p.alergias.join(', ')}` : '';
        stEl.textContent = `✅ ${p.nombre}${p.telefono ? ' • 📞 ' + p.telefono : ''}${extra}`;
        stEl.className = 'text-[10px] font-extrabold text-emerald-700';
        stEl.classList.remove('hidden');
      }
    } else {
      if (stEl) {
        stEl.textContent = 'Paciente nuevo — escribe su nombre y teléfono para registrarlo';
        stEl.className = 'text-[10px] font-semibold text-slate-500';
        stEl.classList.remove('hidden');
      }
      if (showNotFoundToast) {
        showToast('Cédula no registrada aún: escribe el nombre y teléfono del paciente.', 'info');
      }
    }
  } catch (e) {}
}


// ============================================================================
// BÚSQUEDA POR NOMBRE/CÉDULA E IMPRESIÓN COMPLETA DE ATENCIÓN FARMACÉUTICA
// ============================================================================
let pcNameDebounce = null;

function debouncedLookupPharmaCareByName(val) {
  clearTimeout(pcNameDebounce);
  const clean = String(val || '').trim();
  if (clean.length < 4) return;
  pcNameDebounce = setTimeout(() => lookupPharmaCareByQuery(clean, false), 450);
}

async function lookupPharmaCareByQuery(queryVal, showNotFoundToast = false) {
  const clean = String(queryVal || '').trim();
  if (!clean) return;
  const fid = (sysState.authenticatedPharmacy && sysState.authenticatedPharmacy.id) || 1;
  const stEl = document.getElementById('pc-cedula-lookup-status');

  try {
    const res = await fetch(`/api/patient/search-checkout?farmacia_id=${fid}&q=${encodeURIComponent(clean)}`);
    const data = await res.json();
    if (data && data.ok && data.found && data.paciente) {
      const p = data.paciente;
      const nameInp = document.getElementById('pc-patient-name');
      const cedInp = document.getElementById('pc-patient-cedula');
      const phoneInp = document.getElementById('pc-patient-phone');
      const diagInp = document.getElementById('pc-patient-diag');
      const medInp = document.getElementById('pc-patient-med');

      if (nameInp && p.nombre && !nameInp.value.trim()) nameInp.value = p.nombre;
      else if (nameInp && p.nombre && showNotFoundToast) nameInp.value = p.nombre;
      if (cedInp && p.cedula && !cedInp.value.trim()) cedInp.value = p.cedula;
      if (phoneInp && p.telefono && !phoneInp.value.trim()) phoneInp.value = p.telefono;
      if (diagInp && p.diagnostico_cronico && !diagInp.value.trim()) diagInp.value = p.diagnostico_cronico;
      if (medInp && p.medicamento_cronico && !medInp.value.trim()) medInp.value = p.medicamento_cronico;

      if (stEl) {
        const extra = (Array.isArray(p.alergias) && p.alergias.length) ? ` • Alergias: ${p.alergias.join(', ')}` : '';
        stEl.textContent = `✅ Paciente encontrado: ${p.nombre}${p.registrado_en_app ? ' (App)' : ''}${extra}`;
        stEl.className = 'text-[10px] font-bold text-emerald-700 mt-0.5';
        stEl.classList.remove('hidden');
      }
    } else if (showNotFoundToast) {
      showToast('No se encontró paciente registrado con ese nombre. Puedes continuar registrando su evaluación.', 'info');
    }
  } catch (e) {}
}

function printCurrentPharmaCareForm() {
  const ph = (sysState && sysState.authenticatedPharmacy) || {};
  const nombre = document.getElementById('pc-patient-name')?.value.trim() || 'Paciente';
  const cedula = document.getElementById('pc-patient-cedula')?.value.trim() || 'N/A';
  const tel = document.getElementById('pc-patient-phone')?.value.trim() || 'N/A';
  const fecha = document.getElementById('pc-date')?.value || '';
  const hora = document.getElementById('pc-time')?.value || '';
  const sys = document.getElementById('pc-pa-sys')?.value || '--';
  const dia = document.getElementById('pc-pa-dia')?.value || '--';
  const pulso = document.getElementById('pc-pulso')?.value || '--';
  const glic = document.getElementById('pc-glicemia')?.value || '--';
  const peso = parseFloat(document.getElementById('pc-peso')?.value || '0');
  const talla = parseFloat(document.getElementById('pc-talla')?.value || '0');
  const spo2 = document.getElementById('pc-spo2')?.value || '--';
  const tempC = document.getElementById('pc-temp')?.value || '--';
  const notas = document.getElementById('pc-notes')?.value.trim() || 'Sin observaciones adicionales';
  const atendido = document.getElementById('pc-attended-by')?.value.trim() || 'Farmacéutico de Turno';

  let imcTxt = '--';
  if (peso > 0 && talla > 0) {
    const hM = talla / 100.0;
    imcTxt = (peso / (hM * hM)).toFixed(1);
  }

  const w = window.open('', '_blank', 'width=560,height=720');
  if (!w) {
    window.print();
    return;
  }
  w.document.write(`
    <!doctype html>
    <html lang="es">
    <head>
      <meta charset="utf-8" />
      <title>Evaluación Física - ${nombre}</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; }
        .card { max-width: 480px; margin: 0 auto; border: 2px solid #0d9488; border-radius: 16px; padding: 20px; }
        h1 { font-size: 18px; margin: 0 0 4px; color: #0f766e; }
        .sub { font-size: 11px; color: #475569; margin-bottom: 14px; }
        .box { background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 12px; margin-bottom: 12px; font-size: 12px; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 12px; }
        th, td { border-bottom: 1px solid #e2e8f0; padding: 7px 4px; text-align: left; }
        th { color: #475569; font-size: 11px; text-transform: uppercase; }
        td.val { text-align: right; font-weight: 800; font-family: monospace; }
        .foot { font-size: 11px; color: #475569; border-top: 1px dashed #94a3b8; padding-top: 10px; }
      </style>
    </head>
    <body>
      <div class="card">
        <h1>${ph.nombre || 'Farmacia'} — Evaluación Física</h1>
        <div class="sub">${[ph.direccion || ph.ciudad_sector, ph.telefono].filter(Boolean).join(' • ')}<br/>Fecha: ${fecha} ${hora}</div>
        <div class="box">
          <strong>Paciente:</strong> ${nombre}<br/>
          <strong>Cédula:</strong> ${cedula} &nbsp;|&nbsp; <strong>Tel:</strong> ${tel}
        </div>
        <table>
          <tr><th>Parámetro Evaluado</th><th style="text-align:right;">Resultado</th></tr>
          <tr><td>Presión Arterial</td><td class="val">${sys} / ${dia} mmHg</td></tr>
          <tr><td>Pulso Cardíaco</td><td class="val">${pulso} lpm</td></tr>
          <tr><td>Glicemia Capilar</td><td class="val">${glic} mg/dL</td></tr>
          <tr><td>Peso Corporal</td><td class="val">${peso > 0 ? peso + ' kg' : '--'}</td></tr>
          <tr><td>Talla / Estatura</td><td class="val">${talla > 0 ? talla + ' cm' : '--'}</td></tr>
          <tr><td>IMC Calculado</td><td class="val">${imcTxt} kg/m²</td></tr>
          <tr><td>Saturación O₂</td><td class="val">${spo2}%</td></tr>
          <tr><td>Temperatura Corporal</td><td class="val">${tempC !== '--' ? tempC + ' °C' : '--'}</td></tr>
        </table>
        <div class="box"><strong>Observaciones:</strong> ${notas}</div>
        <div class="foot">Atendido por: <strong>${atendido}</strong></div>
      </div>
      <script>setTimeout(function(){ window.print(); }, 200);<\/script>
    </body>
    </html>
  `);
  w.document.close();
}

// ============================================================================
// NUEVA COMPRA POR FOTO DE FACTURA (LECTOR ÓPTICO OCR + SUGERENCIA PRECIO 30% GANANCIA NETA)
// ============================================================================

const PHOTO_PURCHASE_PRESENTATIONS = [
  'Tabletas',
  'Jarabes',
  'Ampollas',
  'Óvulos',
  'Cremas y Pomadas',
  'Shampoo',
  'Gotas',
  'Aerosol',
  'Spray Nasal',
  'Enema',
  'Otros',
];

const photoPurchaseState = {
  rows: [],
  nextRowId: 1,
  imageDataUrl: '',
  zoom: 1,
  rotation: 0,
  ocrBusy: false,
};

let _tesseractLoaderPromise = null;
function loadTesseractOcrScript() {
  if (typeof window.Tesseract !== 'undefined') return Promise.resolve(window.Tesseract);
  if (_tesseractLoaderPromise) return _tesseractLoaderPromise;
  _tesseractLoaderPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    s.async = true;
    s.onload = () => (window.Tesseract ? resolve(window.Tesseract) : reject(new Error('Tesseract no disponible')));
    s.onerror = () => reject(new Error('No se pudo cargar el lector óptico OCR (verifica tu conexión a internet).'));
    document.head.appendChild(s);
  });
  return _tesseractLoaderPromise;
}

function getPhotoPurchaseMarginConfig() {
  const pctRaw = parseFloat(document.getElementById('pp-margin-pct')?.value || '30');
  const marginPct = Math.min(90, Math.max(1, isNaN(pctRaw) ? 30 : pctRaw));
  const mode = document.getElementById('pp-margin-mode')?.value || 'NETO';
  return { marginPct, mode };
}

function calcSuggestedPriceFromCost(unitCost, marginPct = 30, mode = 'NETO') {
  const c = Math.max(0, Number(unitCost) || 0);
  if (c <= 0) return 0;
  if (mode === 'RECARGO') {
    return Math.round(c * (1 + marginPct / 100) * 100) / 100;
  }
  // Ganancia neta real sobre precio de venta: Precio = Costo / (1 - margen)
  const denom = Math.max(0.05, 1 - marginPct / 100);
  return Math.round((c / denom) * 100) / 100;
}

function getPhotoPurchaseRowMetrics(row) {
  const { marginPct, mode } = getPhotoPurchaseMarginConfig();
  const prod = row.accion === 'EXISTENTE' && row.producto_id
    ? (sysState.products || []).find((p) => Number(p.id) === Number(row.producto_id))
    : null;
  const unitsPerBox = prod
    ? Math.max(1, Number((prod.inventario && prod.inventario.unidades_por_caja) || prod.unidades_por_caja || ((prod.unidades_por_blister || 1) * (prod.blisters_por_caja || 1)) || 1))
    : (row.presentacion === 'Tabletas' ? Math.max(1, parseInt(row.unidades_por_caja, 10) || 100) : 1);

  const qty = Math.max(1, parseInt(row.cantidad, 10) || 1);
  const totalUnits = row.unidad_compra === 'CAJAS' ? qty * unitsPerBox : qty;
  const rawCost = Math.max(0, parseFloat(row.costo_valor) || 0);
  const unitCost = row.modo_costo === 'TOTAL'
    ? (totalUnits > 0 ? Math.round((rawCost / totalUnits) * 10000) / 10000 : 0)
    : rawCost;
  const totalCost = Math.round(unitCost * totalUnits * 100) / 100;

  const suggestedPrice = calcSuggestedPriceFromCost(unitCost, marginPct, mode);
  const finalPrice = row.precio_manual !== null && row.precio_manual !== '' && !isNaN(parseFloat(row.precio_manual))
    ? Math.max(0, parseFloat(row.precio_manual))
    : suggestedPrice;

  const currentPrice = prod ? Number(prod.precio_base || 0) : 0;
  const currentStock = prod ? Number((prod.inventario && prod.inventario.stock_total_unidades) || 0) : 0;
  const effectiveSalePrice = row.accion === 'EXISTENTE' && !row.aplicar_precio && currentPrice > 0 ? currentPrice : finalPrice;

  const netProfitUnit = unitCost > 0 ? Math.round((effectiveSalePrice - unitCost) * 100) / 100 : 0;
  const netProfitTotal = Math.round(netProfitUnit * totalUnits * 100) / 100;
  const totalSale = Math.round(effectiveSalePrice * totalUnits * 100) / 100;
  const realNetMarginPct = effectiveSalePrice > 0 && unitCost > 0
    ? Math.round(((effectiveSalePrice - unitCost) / effectiveSalePrice) * 1000) / 10
    : 0;

  return {
    prod,
    unitsPerBox,
    qty,
    totalUnits,
    unitCost,
    totalCost,
    suggestedPrice,
    finalPrice,
    effectiveSalePrice,
    currentPrice,
    currentStock,
    netProfitUnit,
    netProfitTotal,
    totalSale,
    realNetMarginPct,
    marginPct,
    mode,
  };
}

function openPhotoPurchasePage() {
  const modal = document.getElementById('photo-purchase-modal');
  if (!modal) return;

  photoPurchaseState.rows = [];
  photoPurchaseState.nextRowId = 1;
  photoPurchaseState.imageDataUrl = '';
  photoPurchaseState.zoom = 1;
  photoPurchaseState.rotation = 0;
  photoPurchaseState.ocrBusy = false;

  const fileInp = document.getElementById('pp-photo-input');
  if (fileInp) fileInp.value = '';
  const supInp = document.getElementById('pp-supplier');
  if (supInp) supInp.value = '';
  const refInp = document.getElementById('pp-invoice-ref');
  if (refInp) refInp.value = '';
  const rawTxt = document.getElementById('pp-ocr-raw-text');
  if (rawTxt) rawTxt.value = '';

  document.getElementById('pp-dropzone')?.classList.remove('hidden');
  document.getElementById('pp-photo-preview-wrap')?.classList.add('hidden');
  document.getElementById('pp-ocr-progress-wrap')?.classList.add('hidden');
  document.getElementById('pp-workspace-body')?.classList.remove('hidden');
  document.getElementById('pp-footer-bar')?.classList.remove('hidden');
  document.getElementById('pp-result-screen')?.classList.add('hidden');

  const badge = document.getElementById('pp-ocr-badge');
  if (badge) {
    badge.textContent = 'Sin foto';
    badge.className = 'px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold';
  }

  // Inicia con 1 renglón vacío listo para llenar o ser reemplazado por la foto OCR
  addPhotoPurchaseRow({ nombre_comercial: '', cantidad: 10, costo_valor: 0 });

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closePhotoPurchasePage() {
  const modal = document.getElementById('photo-purchase-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function resetPhotoPurchaseForNext() {
  openPhotoPurchasePage();
}

function handlePhotoPurchaseFile(event) {
  const file = event && event.target && event.target.files ? event.target.files[0] : null;
  if (!file) return;
  loadPhotoPurchaseImageFile(file);
}

function loadPhotoPurchaseImageFile(file) {
  if (!file || !file.type || !file.type.startsWith('image/')) {
    showToast('Seleccione un archivo de imagen válido (JPG, PNG, etc.).', 'error');
    return;
  }
  const reader = new FileReader();
  reader.onload = (e) => {
    photoPurchaseState.imageDataUrl = e.target.result;
    photoPurchaseState.zoom = 1;
    photoPurchaseState.rotation = 0;

    const img = document.getElementById('pp-photo-img');
    if (img) {
      img.src = photoPurchaseState.imageDataUrl;
      img.style.transform = 'scale(1) rotate(0deg)';
    }
    document.getElementById('pp-dropzone')?.classList.add('hidden');
    document.getElementById('pp-photo-preview-wrap')?.classList.remove('hidden');

    const badge = document.getElementById('pp-ocr-badge');
    if (badge) {
      badge.textContent = 'Foto cargada • Leyendo...';
      badge.className = 'px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-extrabold';
    }
    runPhotoPurchaseOcr();
  };
  reader.readAsDataURL(file);
}

function adjustPhotoPurchaseZoom(delta) {
  photoPurchaseState.zoom = Math.min(3, Math.max(0.5, photoPurchaseState.zoom + delta));
  const img = document.getElementById('pp-photo-img');
  if (img) img.style.transform = `scale(${photoPurchaseState.zoom}) rotate(${photoPurchaseState.rotation}deg)`;
}

function rotatePhotoPurchaseImg() {
  photoPurchaseState.rotation = (photoPurchaseState.rotation + 90) % 360;
  const img = document.getElementById('pp-photo-img');
  if (img) img.style.transform = `scale(${photoPurchaseState.zoom}) rotate(${photoPurchaseState.rotation}deg)`;
}

function normInvoiceText(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findBestMatchingInventoryProduct(rawName) {
  const q = normInvoiceText(rawName);
  if (!q || q.length < 3) return null;
  const tokens = q.split(' ').filter((t) => t.length >= 3);
  if (!tokens.length) return null;

  let best = null;
  let bestScore = 0;
  for (const p of (sysState.products || [])) {
    const pName = normInvoiceText(`${p.nombre_comercial || ''} ${p.principio_activo || ''} ${p.concentracion || ''}`);
    if (!pName) continue;
    if (pName === q || pName.startsWith(q) || q.startsWith(normInvoiceText(p.nombre_comercial || ''))) {
      return p;
    }
    let hits = 0;
    for (const tk of tokens) {
      if (pName.includes(tk)) hits++;
    }
    const score = hits / Math.max(tokens.length, 1);
    if (hits >= 1 && score > bestScore && (score >= 0.5 || tokens[0].length >= 5 && pName.includes(tokens[0]))) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

function parseInvoiceRawTextToItems(rawText) {
  const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const skipRegex = /^(rnc|ncf|itbis|sub\s*total|subtotal|total|fecha|factura|tel|telefono|direccion|cliente|vendedor|caja|efectivo|cambio|gracias|pagina|page|descuento|condicion|credito|contado|drogueria|farmacia)\b/i;
  const parsed = [];

  for (const line of lines) {
    if (line.length < 6) continue;
    if (skipRegex.test(line)) continue;
    if (!/[a-zA-ZÁÉÍÓÚÑáéíóúñ]{3,}/.test(line)) continue;

    // Extraer números monetarios al final de la línea
    const moneyMatches = [...line.matchAll(/(?:RD\$|\$)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})|\d+(?:\.\d{1,2})?)/g)];
    if (!moneyMatches.length) continue;

    // Detectar cantidad al inicio (ej. "50 Acetaminofen 500mg 250.00")
    let qty = 1;
    let unidadCompra = 'UNIDADES';
    let work = line;

    const leadQty = work.match(/^(\d{1,4})\s*(?:x|unds?\.?|unid\.?|u\.?|cajas?|cjas?\.?|cj\.?|frascos?|fcos?\.?)?\s+(.+)$/i);
    if (leadQty) {
      const qNum = parseInt(leadQty[1], 10);
      if (qNum >= 1 && qNum <= 5000) {
        qty = qNum;
        if (/^(?:\d{1,4})\s*(?:cajas?|cjas?\.?|cj\.?)\b/i.test(work)) {
          unidadCompra = 'CAJAS';
        }
        work = leadQty[2].trim();
      }
    }

    // Extraer precios numéricos del resto
    const nums = [...work.matchAll(/(?:RD\$|\$)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})|\d+\.\d{1,2})/g)]
      .map((m) => ({
        raw: m[0],
        val: parseFloat(m[1].replace(/,/g, '')),
        idx: m.index,
      }))
      .filter((n) => !isNaN(n.val) && n.val > 0);

    let costVal = 0;
    let modoCosto = 'TOTAL';
    let namePart = work;

    if (nums.length >= 2) {
      // Usualmente penúltimo = precio unitario, último = importe total
      costVal = nums[nums.length - 1].val;
      modoCosto = 'TOTAL';
      namePart = work.slice(0, nums[0].idx).trim();
    } else if (nums.length === 1) {
      costVal = nums[0].val;
      modoCosto = 'TOTAL';
      namePart = work.slice(0, nums[0].idx).trim();
    } else {
      // Buscar entero al final como costo
      const tailInt = work.match(/^(.*?)\s+(\d{2,6})$/);
      if (tailInt) {
        namePart = tailInt[1].trim();
        costVal = parseFloat(tailInt[2]);
        modoCosto = 'TOTAL';
      }
    }

    namePart = namePart.replace(/^[\-\*•\.\d\s]+/, '').replace(/[\-\|]+$/, '').trim();
    if (!namePart || namePart.length < 3 || skipRegex.test(namePart)) continue;
    if (costVal <= 0 && qty <= 1) continue;

    parsed.push({
      nombre_comercial: namePart.slice(0, 70),
      cantidad: qty,
      unidad_compra: unidadCompra,
      costo_valor: costVal,
      modo_costo: modoCosto,
    });
  }
  return parsed;
}

async function runPhotoPurchaseOcr() {
  if (!photoPurchaseState.imageDataUrl) {
    showToast('Primero sube una foto de la factura.', 'error');
    return;
  }
  if (photoPurchaseState.ocrBusy) return;
  photoPurchaseState.ocrBusy = true;

  const progWrap = document.getElementById('pp-ocr-progress-wrap');
  const statusEl = document.getElementById('pp-ocr-status-text');
  const pctEl = document.getElementById('pp-ocr-pct-text');
  const barEl = document.getElementById('pp-ocr-bar');
  const badge = document.getElementById('pp-ocr-badge');

  progWrap?.classList.remove('hidden');
  if (statusEl) statusEl.textContent = 'Preparando lector óptico de factura (español)...';
  if (pctEl) pctEl.textContent = '10%';
  if (barEl) barEl.style.width = '10%';

  try {
    const Tesseract = await loadTesseractOcrScript();
    const res = await Tesseract.recognize(photoPurchaseState.imageDataUrl, 'spa', {
      logger: (m) => {
        if (m && typeof m.progress === 'number') {
          const pct = Math.max(10, Math.min(99, Math.round(m.progress * 100)));
          if (pctEl) pctEl.textContent = `${pct}%`;
          if (barEl) barEl.style.width = `${pct}%`;
          if (statusEl) {
            statusEl.textContent = m.status === 'recognizing text'
              ? 'Leyendo medicamentos, cantidades y costos...'
              : 'Cargando diccionario español...';
          }
        }
      },
    });

    const text = (res && res.data && res.data.text) ? res.data.text.trim() : '';
    const rawTxtEl = document.getElementById('pp-ocr-raw-text');
    if (rawTxtEl) rawTxtEl.value = text;

    const detected = parseInvoiceRawTextToItems(text);
    if (detected.length > 0) {
      photoPurchaseState.rows = [];
      for (const item of detected) {
        const match = findBestMatchingInventoryProduct(item.nombre_comercial);
        addPhotoPurchaseRow({
          accion: match ? 'EXISTENTE' : 'NUEVO',
          producto_id: match ? match.id : 0,
          nombre_comercial: match ? match.nombre_comercial : item.nombre_comercial,
          cantidad: item.cantidad,
          unidad_compra: item.unidad_compra,
          costo_valor: item.costo_valor,
          modo_costo: item.modo_costo,
        }, false);
      }
      renderPhotoPurchaseRows();
      if (badge) {
        badge.textContent = `✅ ${detected.length} renglón(es) detectado(s)`;
        badge.className = 'px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold';
      }
      showToast(`📸 Se detectaron ${detected.length} medicamento(s) en la foto. Revisa cantidades y precios sugeridos (30%) antes de subir.`, 'success');
    } else {
      const rawDet = document.getElementById('pp-ocr-raw-details');
      if (rawDet) rawDet.open = true;
      if (badge) {
        badge.textContent = 'Foto lista • Revisar renglones';
        badge.className = 'px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold';
      }
      showToast('Foto cargada. No se detectaron líneas numéricas claras; agrega los renglones mirando la foto a la izquierda.', 'info');
    }
  } catch (err) {
    if (badge) {
      badge.textContent = 'Foto lista (modo manual)';
      badge.className = 'px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold';
    }
    showToast('Foto cargada para consulta visual. Puedes agregar los renglones comprados a la derecha para calcular el 30% automáticamente.', 'info');
  } finally {
    photoPurchaseState.ocrBusy = false;
    progWrap?.classList.add('hidden');
  }
}

function parsePhotoPurchaseRawText() {
  const txt = document.getElementById('pp-ocr-raw-text')?.value || '';
  const detected = parseInvoiceRawTextToItems(txt);
  if (!detected.length) {
    showToast('No se reconocieron líneas con cantidad y precio. Ejemplo: 50 Acetaminofen 500mg 250.00', 'error');
    return;
  }
  photoPurchaseState.rows = [];
  for (const item of detected) {
    const match = findBestMatchingInventoryProduct(item.nombre_comercial);
    addPhotoPurchaseRow({
      accion: match ? 'EXISTENTE' : 'NUEVO',
      producto_id: match ? match.id : 0,
      nombre_comercial: match ? match.nombre_comercial : item.nombre_comercial,
      cantidad: item.cantidad,
      unidad_compra: item.unidad_compra,
      costo_valor: item.costo_valor,
      modo_costo: item.modo_costo,
    }, false);
  }
  renderPhotoPurchaseRows();
  showToast(`✅ ${detected.length} renglón(es) interpretado(s) con sugerencia de ganancia neta.`, 'success');
}

function addPhotoPurchaseRow(preset = {}, shouldRender = true) {
  const defaultExp = (() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 18);
    return d.toISOString().slice(0, 10);
  })();

  const hasProds = (sysState.products || []).length > 0;
  const row = {
    rowId: photoPurchaseState.nextRowId++,
    selected: true,
    accion: preset.accion || (preset.producto_id ? 'EXISTENTE' : (hasProds && !preset.nombre_comercial ? 'EXISTENTE' : 'NUEVO')),
    producto_id: preset.producto_id || (hasProds && !preset.nombre_comercial && preset.accion !== 'NUEVO' ? sysState.products[0].id : 0),
    nombre_comercial: preset.nombre_comercial || '',
    presentacion: preset.presentacion || 'Tabletas',
    unidades_por_caja: preset.unidades_por_caja || 100,
    cantidad: preset.cantidad || 10,
    unidad_compra: preset.unidad_compra || 'UNIDADES',
    costo_valor: preset.costo_valor !== undefined ? preset.costo_valor : 0,
    modo_costo: preset.modo_costo || 'TOTAL',
    precio_manual: preset.precio_manual !== undefined ? preset.precio_manual : null,
    aplicar_precio: preset.aplicar_precio !== undefined ? preset.aplicar_precio : true,
    fecha_vencimiento: preset.fecha_vencimiento || defaultExp,
  };
  photoPurchaseState.rows.push(row);
  if (shouldRender) renderPhotoPurchaseRows();
}

function removePhotoPurchaseRow(rowId) {
  photoPurchaseState.rows = photoPurchaseState.rows.filter((r) => r.rowId !== rowId);
  renderPhotoPurchaseRows();
}

function updatePhotoPurchaseRowField(rowId, field, value, fullRerender = false) {
  const row = photoPurchaseState.rows.find((r) => r.rowId === rowId);
  if (!row) return;
  row[field] = value;

  if (field === 'accion') {
    if (value === 'EXISTENTE' && !row.producto_id && (sysState.products || []).length) {
      row.producto_id = sysState.products[0].id;
    }
    row.precio_manual = null;
    fullRerender = true;
  }
  if (field === 'producto_id') {
    row.producto_id = parseInt(value, 10) || 0;
    const p = (sysState.products || []).find((x) => Number(x.id) === row.producto_id);
    if (p) row.nombre_comercial = p.nombre_comercial;
    row.precio_manual = null;
    fullRerender = true;
  }
  if (field === 'costo_valor' || field === 'modo_costo' || field === 'cantidad' || field === 'unidad_compra') {
    // Recalcular automáticamente la sugerencia de precio del 30% cuando cambia el costo o la cantidad
    row.precio_manual = null;
  }
  if (fullRerender) {
    renderPhotoPurchaseRows();
  } else {
    refreshPhotoPurchaseRowInlineMetrics(rowId);
    updatePhotoPurchaseTotalsBanner();
  }
}

function applySuggestedPriceToPhotoRow(rowId) {
  const row = photoPurchaseState.rows.find((r) => r.rowId === rowId);
  if (!row) return;
  row.precio_manual = null;
  row.aplicar_precio = true;
  renderPhotoPurchaseRows();
}

function applySuggestedPricesToAllPhotoRows() {
  for (const r of photoPurchaseState.rows) {
    r.precio_manual = null;
    r.aplicar_precio = true;
  }
  renderPhotoPurchaseRows();
  const { marginPct } = getPhotoPurchaseMarginConfig();
  showToast(`✨ Precio sugerido (${marginPct}% ganancia neta) aplicado a todos los medicamentos.`, 'success');
}

function recalcAllPhotoPurchaseRows() {
  for (const r of photoPurchaseState.rows) {
    r.precio_manual = null;
  }
  renderPhotoPurchaseRows();
}

function refreshPhotoPurchaseRowInlineMetrics(rowId) {
  const row = photoPurchaseState.rows.find((r) => r.rowId === rowId);
  if (!row) return;
  const m = getPhotoPurchaseRowMetrics(row);

  const stockEl = document.getElementById(`pp-row-stock-${rowId}`);
  if (stockEl) {
    stockEl.textContent = row.accion === 'EXISTENTE'
      ? `Stock: ${m.currentStock} → ${m.currentStock + m.totalUnits} (+${m.totalUnits} unid.)`
      : `Nuevo ingreso: +${m.totalUnits} unid.`;
  }
  const unitCostEl = document.getElementById(`pp-row-ucost-${rowId}`);
  if (unitCostEl) {
    unitCostEl.textContent = `Costo c/u: ${formatRD(m.unitCost)}`;
  }
  const sugEl = document.getElementById(`pp-row-sug-${rowId}`);
  if (sugEl) {
    sugEl.textContent = `Sugerido (${m.marginPct}%): ${formatRD(m.suggestedPrice)}`;
  }
  const priceInp = document.getElementById(`pp-row-price-${rowId}`);
  if (priceInp && row.precio_manual === null) {
    priceInp.value = m.suggestedPrice > 0 ? m.suggestedPrice.toFixed(2) : '';
  }
  const profitEl = document.getElementById(`pp-row-profit-${rowId}`);
  if (profitEl) {
    profitEl.innerHTML =
      `<span class="font-black text-emerald-700">+${formatRD(m.netProfitUnit)} / unid.</span>` +
      `<span class="block text-[10px] font-bold text-emerald-800">Lote: +${formatRD(m.netProfitTotal)} (${m.realNetMarginPct.toFixed(1)}% neto)</span>`;
  }
}

function updatePhotoPurchaseTotalsBanner() {
  const { marginPct } = getPhotoPurchaseMarginConfig();
  let existingCount = 0;
  let newCount = 0;
  let totalUnits = 0;
  let totalCost = 0;
  let totalProfit = 0;
  let totalSale = 0;

  for (const row of photoPurchaseState.rows) {
    if (!row.selected) continue;
    const m = getPhotoPurchaseRowMetrics(row);
    if (row.accion === 'EXISTENTE' && row.producto_id) existingCount++;
    else if (String(row.nombre_comercial || '').trim()) newCount++;
    else continue;

    totalUnits += m.totalUnits;
    totalCost += m.totalCost;
    totalProfit += m.netProfitTotal;
    totalSale += m.totalSale;
  }

  const totalCount = existingCount + newCount;
  const sumCount = document.getElementById('pp-sum-count');
  const sumSplit = document.getElementById('pp-sum-split');
  const sumUnits = document.getElementById('pp-sum-units');
  const sumCost = document.getElementById('pp-sum-cost');
  const sumProfit = document.getElementById('pp-sum-profit');
  const sumSale = document.getElementById('pp-sum-sale-total');
  const sumPct = document.getElementById('pp-sum-pct-label');
  const footerNotice = document.getElementById('pp-footer-notice');

  if (sumCount) sumCount.textContent = String(totalCount);
  if (sumSplit) sumSplit.textContent = `${existingCount} existentes • ${newCount} nuevos`;
  if (sumUnits) sumUnits.textContent = `+${totalUnits} unid.`;
  if (sumCost) sumCost.textContent = formatRD(totalCost);
  if (sumProfit) sumProfit.textContent = `+${formatRD(totalProfit)}`;
  if (sumSale) sumSale.textContent = `Venta est.: ${formatRD(totalSale)}`;
  if (sumPct) sumPct.textContent = `${marginPct}%`;

  if (footerNotice) {
    if (totalCount > 0) {
      footerNotice.innerHTML =
        `📦 Se subirán al sistema <strong class="text-teal-800">${totalCount} medicamento(s)</strong> (<strong class="text-teal-700">+${totalUnits} unidades</strong>) • ` +
        `Ganancia neta proyectada (${marginPct}%): <strong class="text-emerald-700">+${formatRD(totalProfit)}</strong>`;
    } else {
      footerNotice.textContent = 'Agrega o completa al menos un medicamento para subir la compra al inventario.';
    }
  }
}

function renderPhotoPurchaseRows() {
  const container = document.getElementById('pp-rows-container');
  if (!container) return;

  if (!photoPurchaseState.rows.length) {
    container.innerHTML = `
      <div class="p-8 text-center border-2 border-dashed border-slate-200 rounded-2xl text-slate-500 text-xs space-y-2">
        <p class="font-bold">No hay renglones de compra todavía.</p>
        <p>Sube una foto de la factura a la izquierda o pulsa <strong>"➕ Agregar Renglón"</strong> para añadir medicamentos manualmente.</p>
      </div>
    `;
    updatePhotoPurchaseTotalsBanner();
    return;
  }

  const products = sysState.products || [];
  container.innerHTML = photoPurchaseState.rows.map((row, idx) => {
    const m = getPhotoPurchaseRowMetrics(row);
    const prodOptions = products.map((p) => {
      const sel = Number(p.id) === Number(row.producto_id) ? 'selected' : '';
      const st = (p.inventario && p.inventario.stock_total_unidades) || 0;
      return `<option value="${p.id}" ${sel}>${escapeBarcodeXml(p.nombre_comercial)} (Stock: ${st} • ${formatRD(p.precio_base || 0)})</option>`;
    }).join('');

    const presOptions = PHOTO_PURCHASE_PRESENTATIONS.map((pr) =>
      `<option value="${pr}" ${row.presentacion === pr ? 'selected' : ''}>${pr}</option>`
    ).join('');

    const priceAlertBadge = row.accion === 'EXISTENTE' && m.suggestedPrice > 0 && m.currentPrice > 0
      ? (m.suggestedPrice > m.currentPrice + 0.01
        ? `<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-extrabold">Actual: ${formatRD(m.currentPrice)} ↑ Sube</span>`
        : `<span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-bold">Actual: ${formatRD(m.currentPrice)}</span>`)
      : '';

    return `
      <div class="p-3 rounded-2xl border ${row.selected ? 'border-slate-200 bg-slate-50/60' : 'border-slate-200 bg-slate-100/60 opacity-60'} space-y-2.5 text-xs">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <input type="checkbox" ${row.selected ? 'checked' : ''} onchange="updatePhotoPurchaseRowField(${row.rowId}, 'selected', this.checked, true)" class="rounded text-teal-600 w-4 h-4 cursor-pointer" />
            <span class="px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-black">#${idx + 1}</span>
            <select onchange="updatePhotoPurchaseRowField(${row.rowId}, 'accion', this.value, true)" class="px-2 py-1 rounded-lg border border-slate-300 bg-white font-extrabold text-[11px] text-slate-800 cursor-pointer">
              <option value="EXISTENTE" ${row.accion === 'EXISTENTE' ? 'selected' : ''} ${products.length ? '' : 'disabled'}>🔄 Sumar a Existente</option>
              <option value="NUEVO" ${row.accion === 'NUEVO' ? 'selected' : ''}>✨ Crear Medicamento Nuevo</option>
            </select>
            <span id="pp-row-stock-${row.rowId}" class="px-2 py-0.5 rounded-lg bg-teal-100 text-teal-900 font-extrabold text-[10px]">
              ${row.accion === 'EXISTENTE' ? `Stock: ${m.currentStock} → ${m.currentStock + m.totalUnits} (+${m.totalUnits} unid.)` : `Nuevo ingreso: +${m.totalUnits} unid.`}
            </span>
          </div>
          <button type="button" onclick="removePhotoPurchaseRow(${row.rowId})" class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold text-[11px] cursor-pointer" title="Quitar renglón">✕ Quitar</button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-12 gap-2 items-end">
          <!-- Producto -->
          <div class="md:col-span-4 space-y-1">
            ${row.accion === 'EXISTENTE' ? `
              <label class="block text-[10px] font-bold text-slate-600">Medicamento del Inventario *</label>
              <select onchange="updatePhotoPurchaseRowField(${row.rowId}, 'producto_id', this.value, true)" class="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-bold text-xs">
                ${prodOptions || '<option value="0">Sin productos creados</option>'}
              </select>
            ` : `
              <label class="block text-[10px] font-bold text-slate-600">Nombre del Nuevo Medicamento *</label>
              <input type="text" value="${escapeBarcodeXml(row.nombre_comercial)}" oninput="updatePhotoPurchaseRowField(${row.rowId}, 'nombre_comercial', this.value, false)" placeholder="Ej. Amoxicilina 500mg" class="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white font-bold text-xs" />
              <div class="grid grid-cols-2 gap-1.5 pt-0.5">
                <select onchange="updatePhotoPurchaseRowField(${row.rowId}, 'presentacion', this.value, true)" class="px-2 py-1 rounded-lg border border-slate-300 bg-white font-bold text-[11px]">${presOptions}</select>
                <input type="date" value="${escapeBarcodeXml(row.fecha_vencimiento)}" onchange="updatePhotoPurchaseRowField(${row.rowId}, 'fecha_vencimiento', this.value, false)" class="px-2 py-1 rounded-lg border border-slate-300 bg-white font-mono text-[11px]" title="Fecha de vencimiento" />
              </div>
            `}
          </div>

          <!-- Cantidad -->
          <div class="md:col-span-2">
            <label class="block text-[10px] font-bold text-slate-600 mb-0.5">Cantidad Comprada *</label>
            <div class="flex gap-1">
              <input type="number" min="1" value="${row.cantidad}" oninput="updatePhotoPurchaseRowField(${row.rowId}, 'cantidad', this.value, false)" class="w-16 px-2 py-1.5 rounded-xl border border-slate-300 bg-white font-mono font-extrabold text-xs text-center" />
              <select onchange="updatePhotoPurchaseRowField(${row.rowId}, 'unidad_compra', this.value, true)" class="flex-1 px-1.5 py-1.5 rounded-xl border border-slate-300 bg-white font-bold text-[11px]">
                <option value="UNIDADES" ${row.unidad_compra === 'UNIDADES' ? 'selected' : ''}>Unid.</option>
                <option value="CAJAS" ${row.unidad_compra === 'CAJAS' ? 'selected' : ''}>Cajas (${m.unitsPerBox})</option>
              </select>
            </div>
          </div>

          <!-- Costo de Compra -->
          <div class="md:col-span-2">
            <div class="flex items-center justify-between mb-0.5">
              <label class="text-[10px] font-bold text-slate-600">Costo Compra (RD$)</label>
              <select onchange="updatePhotoPurchaseRowField(${row.rowId}, 'modo_costo', this.value, false)" class="text-[9px] font-extrabold text-teal-800 bg-teal-50 rounded px-1 py-0.5 border border-teal-200 cursor-pointer">
                <option value="TOTAL" ${row.modo_costo === 'TOTAL' ? 'selected' : ''}>Total</option>
                <option value="UNIT" ${row.modo_costo === 'UNIT' ? 'selected' : ''}>c/u</option>
              </select>
            </div>
            <input type="number" step="0.01" min="0" value="${row.costo_valor || ''}" placeholder="0.00" oninput="updatePhotoPurchaseRowField(${row.rowId}, 'costo_valor', this.value, false)" class="w-full px-2.5 py-1.5 rounded-xl border border-amber-300 bg-white font-mono font-extrabold text-xs" />
            <p id="pp-row-ucost-${row.rowId}" class="text-[10px] font-semibold text-slate-500 mt-0.5">Costo c/u: ${formatRD(m.unitCost)}</p>
          </div>

          <!-- Precio Sugerido y Nuevo Precio -->
          <div class="md:col-span-2">
            <div class="flex items-center justify-between gap-1 mb-0.5">
              <span id="pp-row-sug-${row.rowId}" class="text-[10px] font-extrabold text-teal-800">Sugerido (${m.marginPct}%): ${formatRD(m.suggestedPrice)}</span>
            </div>
            <input id="pp-row-price-${row.rowId}" type="number" step="0.01" min="0" value="${m.finalPrice > 0 ? m.finalPrice.toFixed(2) : ''}" placeholder="0.00" oninput="updatePhotoPurchaseRowField(${row.rowId}, 'precio_manual', this.value, false)" class="w-full px-2.5 py-1.5 rounded-xl border-2 border-emerald-400 bg-white font-mono font-black text-xs text-slate-900" />
            <div class="flex items-center justify-between gap-1 mt-0.5">
              ${priceAlertBadge}
              ${row.accion === 'EXISTENTE' ? `
                <label class="inline-flex items-center gap-1 text-[9px] font-bold text-slate-600 cursor-pointer">
                  <input type="checkbox" ${row.aplicar_precio ? 'checked' : ''} onchange="updatePhotoPurchaseRowField(${row.rowId}, 'aplicar_precio', this.checked, false)" class="rounded text-teal-600" />
                  <span>Aplicar precio</span>
                </label>
              ` : `<button type="button" onclick="applySuggestedPriceToPhotoRow(${row.rowId})" class="text-[9px] font-extrabold text-teal-700 hover:underline cursor-pointer">Usar sugerido</button>`}
            </div>
          </div>

          <!-- Ganancia Neta 30% -->
          <div class="md:col-span-2 p-2 rounded-xl bg-emerald-50 border border-emerald-200 text-right">
            <p class="text-[9px] font-extrabold uppercase text-emerald-800">Ganancia Neta</p>
            <div id="pp-row-profit-${row.rowId}" class="text-xs leading-tight mt-0.5">
              <span class="font-black text-emerald-700">+${formatRD(m.netProfitUnit)} / unid.</span>
              <span class="block text-[10px] font-bold text-emerald-800">Lote: +${formatRD(m.netProfitTotal)} (${m.realNetMarginPct.toFixed(1)}% neto)</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  updatePhotoPurchaseTotalsBanner();
}

async function submitPhotoPurchaseBatch() {
  const fid = sysState.authenticatedPharmacy ? sysState.authenticatedPharmacy.id : 1;
  const supplier = (document.getElementById('pp-supplier')?.value || '').trim();
  const invoiceRef = (document.getElementById('pp-invoice-ref')?.value || '').trim();

  const itemsPayload = [];
  for (const row of photoPurchaseState.rows) {
    if (!row.selected) continue;
    const m = getPhotoPurchaseRowMetrics(row);
    if (row.accion === 'EXISTENTE') {
      if (!row.producto_id) continue;
      itemsPayload.push({
        accion: 'EXISTENTE',
        producto_id: row.producto_id,
        cantidad_unidades: m.totalUnits,
        costo_unitario: m.unitCost,
        precio_nuevo: m.finalPrice,
        aplicar_precio: !!row.aplicar_precio,
        fecha_vencimiento: row.fecha_vencimiento || '',
      });
    } else {
      const name = String(row.nombre_comercial || '').trim();
      if (!name) continue;
      itemsPayload.push({
        accion: 'NUEVO',
        nombre_comercial: name,
        principio_activo: name,
        presentacion: row.presentacion || 'Tabletas',
        unidades_por_blister: row.presentacion === 'Tabletas' ? 10 : 1,
        unidades_por_caja: row.presentacion === 'Tabletas' ? (parseInt(row.unidades_por_caja, 10) || 100) : 1,
        cantidad_unidades: m.totalUnits,
        costo_unitario: m.unitCost,
        precio_nuevo: m.finalPrice > 0 ? m.finalPrice : (m.suggestedPrice > 0 ? m.suggestedPrice : 10),
        fecha_vencimiento: row.fecha_vencimiento || '',
      });
    }
  }

  if (!itemsPayload.length) {
    showToast('Agrega o completa al menos un medicamento válido para subir al sistema.', 'error');
    return;
  }

  const btn = document.getElementById('pp-submit-btn');
  const prevHtml = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span>⏳</span> <span>Subiendo compra al inventario...</span>';
  }

  try {
    const res = await fetch('/api/inventory/photo-purchase-batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        farmacia_id: fid,
        proveedor: supplier,
        numero_factura: invoiceRef,
        items: itemsPayload,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      showToast(data.error || 'No se pudo subir la compra al inventario.', 'error');
      return;
    }

    await refreshPharmacyWorkspace();

    // Mostrar pantalla de resumen final confirmado
    document.getElementById('pp-workspace-body')?.classList.add('hidden');
    document.getElementById('pp-footer-bar')?.classList.add('hidden');
    document.getElementById('pp-result-screen')?.classList.remove('hidden');

    const sub = document.getElementById('pp-result-subtitle');
    if (sub) {
      sub.textContent = `Proveedor: ${data.proveedor}${data.numero_factura ? ` • Factura ${data.numero_factura}` : ''} • ${data.total_productos_procesados} producto(s) procesado(s).`;
    }
    const cards = document.getElementById('pp-result-summary-cards');
    if (cards) {
      cards.innerHTML = `
        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200">
          <p class="text-[10px] font-bold uppercase text-slate-500">Productos Procesados</p>
          <p class="text-lg font-black text-slate-900">${data.total_productos_procesados}</p>
          <p class="text-[10px] text-slate-500">${data.total_actualizados} sumados • ${data.total_creados} nuevos</p>
        </div>
        <div class="p-3 rounded-2xl bg-teal-50 border border-teal-200">
          <p class="text-[10px] font-bold uppercase text-teal-800">Unidades Agregadas</p>
          <p class="text-lg font-black text-teal-900">+${data.total_unidades_agregadas}</p>
        </div>
        <div class="p-3 rounded-2xl bg-amber-50 border border-amber-200">
          <p class="text-[10px] font-bold uppercase text-amber-900">Inversión Total</p>
          <p class="text-lg font-black text-amber-950">${formatRD(data.inversion_total)}</p>
        </div>
        <div class="p-3 rounded-2xl bg-emerald-50 border-2 border-emerald-300">
          <p class="text-[10px] font-extrabold uppercase text-emerald-900">Ganancia Neta Proyectada</p>
          <p class="text-lg font-black text-emerald-700">+${formatRD(data.ganancia_neta_total)}</p>
        </div>
      `;
    }
    const listEl = document.getElementById('pp-result-list');
    if (listEl) {
      const allLines = [
        ...(data.actualizados || []).map((a) => `
          <div class="p-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="px-1.5 py-0.5 rounded bg-teal-100 text-teal-900 text-[9px] font-extrabold uppercase">Stock Sumado</span>
              <strong class="ml-1.5 text-slate-900">${escapeBarcodeXml(a.nombre_comercial)}</strong>
              <p class="text-[11px] text-slate-500 mt-0.5">Stock: ${a.stock_anterior} → <strong>${a.stock_nuevo}</strong> (+${a.unidades_agregadas} unid.) • Precio: ${formatRD(a.precio_anterior)} → <strong>${formatRD(a.precio_nuevo)}</strong></p>
            </div>
            <div class="text-right font-extrabold text-emerald-700">+${formatRD(a.ganancia_neta_total)} neto</div>
          </div>
        `),
        ...(data.creados || []).map((c) => `
          <div class="p-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span class="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-900 text-[9px] font-extrabold uppercase">Nuevo Creado</span>
              <strong class="ml-1.5 text-slate-900">${escapeBarcodeXml(c.nombre_comercial)}</strong>
              <p class="text-[11px] text-slate-500 mt-0.5">Stock inicial: <strong>+${c.unidades_agregadas} unid.</strong> • Precio nuevo: <strong>${formatRD(c.precio_nuevo)}</strong> • Código: <span class="font-mono">${escapeBarcodeXml(c.codigo_barras || '')}</span></p>
            </div>
            <div class="text-right font-extrabold text-emerald-700">+${formatRD(c.ganancia_neta_total)} neto</div>
          </div>
        `),
      ];
      listEl.innerHTML = allLines.join('');
    }
    showToast(`✅ ¡${data.total_productos_procesados} medicamento(s) (+${data.total_unidades_agregadas} unid.) subidos al inventario!`, 'success');
  } catch (err) {
    showToast('Error de conexión al subir la compra al inventario.', 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = prevHtml;
    }
  }
}

// Pegar foto de factura directamente con Ctrl+V cuando la página está abierta
document.addEventListener('paste', (ev) => {
  const modal = document.getElementById('photo-purchase-modal');
  if (!modal || modal.classList.contains('hidden')) return;
  const items = ev.clipboardData && ev.clipboardData.items ? ev.clipboardData.items : [];
  for (const it of items) {
    if (it.type && it.type.startsWith('image/')) {
      const file = it.getAsFile();
      if (file) {
        ev.preventDefault();
        loadPhotoPurchaseImageFile(file);
        break;
      }
    }
  }
});
