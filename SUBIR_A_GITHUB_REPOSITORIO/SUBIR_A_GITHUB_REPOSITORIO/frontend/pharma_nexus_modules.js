/* ==========================================================================
   PHARMA NEXUS ERP 2.0 - Integración Visual de Módulos (Fases 1, 3 y 4)
   Auditoría Inmutable, Ventas Suspendidas, Seguros ARS y Contabilidad
   ========================================================================== */
(function () {
  function getFid() {
    if (window.sysState && window.sysState.authenticatedPharmacy && window.sysState.authenticatedPharmacy.id) {
      return String(window.sysState.authenticatedPharmacy.id);
    }
    return window.currentFarmaciaId || localStorage.getItem('farmacia_id') || '1';
  }

  function getAuthHeaders() {
    const token =
      (window.sysState && window.sysState.sessionToken) ||
      localStorage.getItem('pharmacy_token') ||
      localStorage.getItem('token') ||
      '';
    const h = { 'Content-Type': 'application/json' };
    if (token) h['Authorization'] = 'Bearer ' + token;
    return h;
  }

  window.openOwnerConfigAuthModal = function () {
    const existing = document.getElementById('pn-owner-auth-modal');
    if (existing) existing.remove();
    const modal = document.createElement('div');
    modal.id = 'pn-owner-auth-modal';
    modal.className = 'fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4';
    modal.innerHTML = `
      <div class="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div class="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div>
            <span class="text-[10px] font-black uppercase tracking-wider text-amber-300">Área Técnica Protegida</span>
            <h3 class="text-base font-extrabold">🔒 Configuración del Dueño</h3>
          </div>
          <button type="button" onclick="document.getElementById('pn-owner-auth-modal').remove()" class="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer">✕</button>
        </div>
        <form onsubmit="submitOwnerConfigAuth(event)" class="p-5 space-y-3">
          <p class="text-xs text-slate-600">Ingresa la <strong>contraseña de administrador</strong> de la farmacia o la clave exclusiva de configuración definida por el dueño.</p>
          <input id="pn-owner-auth-pwd" type="password" required autofocus placeholder="Contraseña de Administrador / Dueño" class="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-300 focus:border-emerald-600 focus:outline-none text-sm font-bold text-slate-900" />
          <div id="pn-owner-auth-err" class="hidden p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700"></div>
          <div class="flex gap-2 pt-1">
            <button type="button" onclick="document.getElementById('pn-owner-auth-modal').remove()" class="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer">Cancelar</button>
            <button type="submit" class="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow cursor-pointer">🔓 Desbloquear</button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);
  };

  window.submitOwnerConfigAuth = async function (event) {
    event.preventDefault();
    const pwdEl = document.getElementById('pn-owner-auth-pwd');
    const errEl = document.getElementById('pn-owner-auth-err');
    const password = (pwdEl ? pwdEl.value : '').trim();
    if (errEl) errEl.classList.add('hidden');
    try {
      const res = await fetch('/api/auth/verify-owner-config', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ farmacia_id: Number(getFid()), password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (errEl) {
          errEl.textContent = data.error || 'Contraseña incorrecta.';
          errEl.classList.remove('hidden');
        }
        return;
      }
      document.getElementById('pn-owner-auth-modal')?.remove();
      window.openOwnerConfigPanel(password);
    } catch (e) {
      if (errEl) {
        errEl.textContent = 'Error de conexión verificando contraseña.';
        errEl.classList.remove('hidden');
      }
    }
  };

  window.openOwnerConfigPanel = function (verifiedCurrentPwd) {
    const existing = document.getElementById('pn-owner-panel-modal');
    if (existing) existing.remove();
    const modal = document.createElement('div');
    modal.id = 'pn-owner-panel-modal';
    modal.className = 'fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4';
    modal.innerHTML = `
      <div class="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div class="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div>
            <span class="text-[10px] font-black uppercase tracking-wider text-emerald-400">Acceso Autorizado</span>
            <h3 class="text-base font-extrabold">⚙️ Panel de Configuración Técnica</h3>
          </div>
          <button type="button" onclick="document.getElementById('pn-owner-panel-modal').remove()" class="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer">✕</button>
        </div>
        <div class="p-5 space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-bold">
            <button type="button" onclick="document.getElementById('pn-owner-panel-modal').remove(); switchSysTab('config');" class="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-left flex items-center gap-2.5 cursor-pointer">
              <span class="text-lg">⚙️</span><span>Configuración Farmacia</span>
            </button>
            <button type="button" onclick="document.getElementById('pn-owner-panel-modal').remove(); toggleQuickServicesConfigModal();" class="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-left flex items-center gap-2.5 cursor-pointer">
              <span class="text-lg">💳</span><span>Pago / Domicilio / ARS</span>
            </button>
            <button type="button" onclick="document.getElementById('pn-owner-panel-modal').remove(); openPosStaffRbacModal();" class="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-left flex items-center gap-2.5 cursor-pointer">
              <span class="text-lg">🔐</span><span>Personal y Roles</span>
            </button>
            <button type="button" onclick="document.getElementById('pn-owner-panel-modal').remove(); switchSysTab('reportes');" class="p-3 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 text-left flex items-center gap-2.5 cursor-pointer">
              <span class="text-lg">📈</span><span>Reportes y Gestión</span>
            </button>
            <button type="button" onclick="document.getElementById('pn-owner-panel-modal').remove(); openPharmaNexusPanel('holds');" class="p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-left flex items-center gap-2.5 cursor-pointer">
              <span class="text-lg">🧩</span><span>Módulos ERP</span>
            </button>
            <button type="button" onclick="document.getElementById('pn-owner-panel-modal').remove(); if (window.farmaBackup) window.farmaBackup.openModal();" class="p-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-900 text-left flex items-center gap-2.5 cursor-pointer">
              <span class="text-lg">💾</span><span>Respaldo Local (.ZIP)</span>
            </button>
          </div>
          <form onsubmit="submitOwnerCustomPassword(event)" class="pt-3 border-t border-slate-200 space-y-2">
            <label class="block text-[11px] font-black uppercase text-slate-600">🔑 Elegir Clave Exclusiva de Configuración (Opcional)</label>
            <div class="flex gap-2">
              <input id="pn-owner-current-pwd" type="hidden" value="" />
              <input id="pn-owner-new-pwd" type="password" minlength="4" required placeholder="Nueva clave (mín. 4 caracteres)" class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold" />
              <button type="submit" class="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer">Guardar</button>
            </div>
            <p id="pn-owner-pwd-msg" class="hidden text-xs font-bold"></p>
          </form>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    const curEl = document.getElementById('pn-owner-current-pwd');
    if (curEl) curEl.value = verifiedCurrentPwd || '';
  };

  window.submitOwnerCustomPassword = async function (event) {
    event.preventDefault();
    const curPwd = (document.getElementById('pn-owner-current-pwd')?.value || '').trim();
    const newPwd = (document.getElementById('pn-owner-new-pwd')?.value || '').trim();
    const msgEl = document.getElementById('pn-owner-pwd-msg');
    if (!msgEl) return;
    msgEl.classList.remove('hidden', 'text-emerald-700', 'text-rose-700');
    try {
      const res = await fetch('/api/auth/set-owner-config-password', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          farmacia_id: Number(getFid()),
          current_password: curPwd,
          new_password: newPwd,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        msgEl.textContent = data.error || 'No se pudo actualizar la clave.';
        msgEl.classList.add('text-rose-700');
        return;
      }
      msgEl.textContent = '✅ Clave exclusiva de configuración guardada.';
      msgEl.classList.add('text-emerald-700');
      const curEl = document.getElementById('pn-owner-current-pwd');
      if (curEl) curEl.value = newPwd;
      document.getElementById('pn-owner-new-pwd').value = '';
    } catch (e) {
      msgEl.textContent = 'Error de red guardando la clave.';
      msgEl.classList.add('text-rose-700');
    }
  };

  window.openPharmaNexusPanel = async function (tab = 'holds') {
    let modal = document.getElementById('pn-erp-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'pn-erp-modal';
      modal.className = 'fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4';
      modal.innerHTML = `
        <div class="pn-card w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
          <div class="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-700">
            <div class="flex items-center gap-2">
              <span class="text-lg font-extrabold">🧩 Pharma Nexus ERP 2.0</span>
              <span class="pn-badge pn-badge-success">Módulos Activos</span>
            </div>
            <button onclick="document.getElementById('pn-erp-modal').remove()" class="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold">✕ Cerrar</button>
          </div>
          <div class="flex gap-2 px-5 py-2.5 border-b border-slate-200 bg-slate-50">
            <button onclick="openPharmaNexusPanel('holds')" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-slate-200 hover:bg-emerald-50">⏸️ Ventas Suspendidas</button>
            <button onclick="openPharmaNexusPanel('ars')" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-slate-200 hover:bg-emerald-50">🏥 Seguros ARS</button>
            <button onclick="openPharmaNexusPanel('accounting')" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-slate-200 hover:bg-emerald-50">📒 Balance Contable</button>
            <button onclick="openPharmaNexusPanel('audit')" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-white border border-slate-200 hover:bg-emerald-50">🛡️ Auditoría</button>
          </div>
          <div id="pn-erp-body" class="p-5 overflow-y-auto text-sm">Cargando...</div>
        </div>
      `;
      document.body.appendChild(modal);
    }

    const body = document.getElementById('pn-erp-body');
    const fid = getFid();
    body.innerHTML = '<p class="text-slate-500">Consultando servidor...</p>';

    try {
      if (tab === 'holds') {
        const res = await fetch(`/api/pos/holds?farmacia_id=${fid}`, { headers: getAuthHeaders() });
        const data = await res.json();
        const holds = data.holds || [];
        body.innerHTML = `
          <h3 class="font-bold text-base mb-3">Ventas Suspendidas (${holds.length})</h3>
          ${holds.length === 0 ? '<p class="text-slate-500">No hay ventas suspendidas pendientes.</p>' : `
            <table class="w-full text-left border-collapse text-xs">
              <thead><tr class="border-b"><th class="py-2">Código</th><th>Cliente</th><th>Ítems</th><th>Fecha</th></tr></thead>
              <tbody>${holds.map(h => `<tr class="border-b"><td class="py-2 font-mono font-bold">${h.hold_code}</td><td>${h.customer_name || '-'}</td><td>${(h.items || []).length}</td><td>${h.created_at}</td></tr>`).join('')}</tbody>
            </table>
          `}
        `;
      } else if (tab === 'ars') {
        const [r1, r2] = await Promise.all([
          fetch(`/api/ars/insurers?farmacia_id=${fid}`, { headers: getAuthHeaders() }),
          fetch(`/api/ars/claims?farmacia_id=${fid}`, { headers: getAuthHeaders() })
        ]);
        const ins = (await r1.json()).insurers || [];
        const claims = (await r2.json()).claims || [];
        body.innerHTML = `
          <h3 class="font-bold text-base mb-2">Aseguradoras / ARS (${ins.length})</h3>
          <p class="text-xs text-slate-500 mb-4">${ins.map(i => `${i.name} (${i.default_coverage_pct}%)`).join(' · ') || 'Sin aseguradoras registradas.'}</p>
          <h3 class="font-bold text-base mb-2">Reclamaciones Recientes (${claims.length})</h3>
          ${claims.length === 0 ? '<p class="text-slate-500">Sin reclamaciones registradas.</p>' : `
            <table class="w-full text-left border-collapse text-xs">
              <thead><tr class="border-b"><th class="py-2">Código</th><th>ARS</th><th>Afiliado</th><th>Total</th><th>Cobertura</th><th>Copago</th><th>Estado</th></tr></thead>
              <tbody>${claims.map(c => `<tr class="border-b"><td class="py-2 font-mono">${c.claim_code}</td><td>${c.insurer_name}</td><td>${c.affiliate_code}</td><td>$${c.total_amount}</td><td>$${c.covered_amount}</td><td>$${c.patient_copay}</td><td>${c.status}</td></tr>`).join('')}</tbody>
            </table>
          `}
        `;
      } else if (tab === 'accounting') {
        const res = await fetch(`/api/accounting/trial-balance?farmacia_id=${fid}`, { headers: getAuthHeaders() });
        const rows = (await res.json()).trial_balance || [];
        body.innerHTML = `
          <h3 class="font-bold text-base mb-3">Balance de Comprobación (Partida Doble)</h3>
          <table class="w-full text-left border-collapse text-xs">
            <thead><tr class="border-b"><th class="py-2">Código</th><th>Cuenta</th><th>Tipo</th><th>Debe</th><th>Haber</th><th>Saldo</th></tr></thead>
            <tbody>${rows.map(r => `<tr class="border-b"><td class="py-2 font-mono">${r.code}</td><td>${r.name}</td><td>${r.account_type}</td><td>$${r.total_debit}</td><td>$${r.total_credit}</td><td class="font-bold">$${r.balance}</td></tr>`).join('')}</tbody>
          </table>
        `;
      } else if (tab === 'audit') {
        const res = await fetch(`/api/audit-logs?farmacia_id=${fid}&limit=50`, { headers: getAuthHeaders() });
        const logs = (await res.json()).logs || [];
        body.innerHTML = `
          <h3 class="font-bold text-base mb-3">Bitácora de Auditoría Inmutable (${logs.length})</h3>
          ${logs.length === 0 ? '<p class="text-slate-500">Sin eventos registrados aún.</p>' : `
            <table class="w-full text-left border-collapse text-xs">
              <thead><tr class="border-b"><th class="py-2">Fecha</th><th>Usuario</th><th>Operación</th><th>Entidad</th><th>Motivo</th></tr></thead>
              <tbody>${logs.map(l => `<tr class="border-b"><td class="py-2">${l.created_at}</td><td>${l.username}</td><td class="font-bold">${l.operation}</td><td>${l.entity} #${l.entity_id}</td><td>${l.reason || '-'}</td></tr>`).join('')}</tbody>
            </table>
          `}
        `;
      }
    } catch (err) {
      body.innerHTML = `<p class="text-rose-600 font-semibold">Error consultando módulo: ${err.message}</p>`;
    }
  };

  // Consulta y canje de puntos Familia Davalsi en caja POS (1 punto = RD$ 1.00)
  window.checkPosLoyaltyPoints = async function () {
    const ced = (document.getElementById('pos-client-cedula')?.value || '').trim();
    const ph = (document.getElementById('pos-client-phone')?.value || '').trim();
    const nm = (document.getElementById('pos-client-name')?.value || '').trim();
    const lbl = document.getElementById('pos-loyalty-balance-txt');
    if (!ced && !ph) {
      if (lbl) lbl.textContent = '⚠️ Escribe cédula o teléfono';
      return;
    }
    try {
      const qs = new URLSearchParams({ farmacia_id: getFid(), cedula: ced, phone: ph, name: nm });
      const res = await fetch('/api/loyalty/familia-davalsi?' + qs.toString(), { headers: getAuthHeaders() });
      const d = await res.json();
      if (d && d.ok && d.member) {
        const pts = Number(d.member.points_balance || 0);
        if (lbl) lbl.textContent = `Disponibles: ${pts} pts (RD$ ${pts.toFixed(2)})`;
        const inp = document.getElementById('pos-loyalty-redeem-input');
        if (inp) inp.max = String(pts);
      } else if (lbl) {
        lbl.textContent = d.error || 'No se pudo consultar puntos';
      }
    } catch (e) {
      if (lbl) lbl.textContent = 'Error de conexión';
    }
  };

  window.applyPosLoyaltyRedemption = async function () {
    const ced = (document.getElementById('pos-client-cedula')?.value || '').trim();
    const ph = (document.getElementById('pos-client-phone')?.value || '').trim();
    const inp = document.getElementById('pos-loyalty-redeem-input');
    const lbl = document.getElementById('pos-loyalty-balance-txt');
    const pts = parseInt((inp && inp.value) || '0', 10);
    if (!ced && !ph) {
      if (lbl) lbl.textContent = '⚠️ Escribe cédula o teléfono';
      return;
    }
    if (!pts || pts <= 0) {
      if (lbl) lbl.textContent = '⚠️ Indica cuántos puntos canjear';
      return;
    }
    try {
      const res = await fetch('/api/loyalty/redeem', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ farmacia_id: Number(getFid()), cedula: ced, phone: ph, points: pts }),
      });
      const d = await res.json();
      if (!res.ok || !d.ok) {
        if (lbl) lbl.textContent = '❌ ' + (d.error || 'No se pudo canjear');
        return;
      }
      const red = d.redemption;
      const typeSel = document.getElementById('pos-manual-discount-type');
      const valInp = document.getElementById('pos-manual-discount-val');
      if (typeSel) typeSel.value = 'RD';
      if (valInp) {
        const cur = parseFloat(valInp.value || '0') || 0;
        valInp.value = (cur + Number(red.discount_rd || 0)).toFixed(2);
      }
      if (typeof onManualDiscountChange === 'function') onManualDiscountChange();
      if (lbl) lbl.textContent = `✅ Canjeados ${red.points_redeemed} pts (-RD$ ${Number(red.discount_rd).toFixed(2)}) · Quedan: ${red.remaining_balance} pts`;
      if (inp) inp.value = '';
    } catch (e) {
      if (lbl) lbl.textContent = 'Error de conexión al canjear';
    }
  };

  // Resaltado persistente de la opción activa en el menú lateral izquierdo
  document.addEventListener('click', function (ev) {
    const btn = ev.target && ev.target.closest ? ev.target.closest('#mobile-nav-drawer button') : null;
    if (!btn) return;
    const oc = btn.getAttribute('onclick') || '';
    if (oc.includes('logoutPharmacy') || oc.includes('toggleMobileNavDrawer()') && btn.textContent.trim() === '✕') return;
    document.querySelectorAll('#mobile-nav-drawer button.pn-nav-active').forEach((el) => {
      el.classList.remove('pn-nav-active');
    });
    btn.classList.add('pn-nav-active');
  });

  // Marcar "Venta Mostrador (POS)" como activo al cargar
  document.addEventListener('DOMContentLoaded', function () {
    const posBtn = document.getElementById('mob-tab-pos');
    if (posBtn) posBtn.classList.add('pn-nav-active');
  });
})();
