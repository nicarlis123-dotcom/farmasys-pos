/* =========================================================================
   FARMASYS POS — RESPALDO COMPLETO Y RESTAURACIÓN EN 1 CLIC (.zip)
   - Descarga un ZIP completo con farmasys_master.db (farmacias, usuarios y
     pacientes App) + todas las sucursales (tenants/*.db) + CSV para Excel.
   - Permite restaurar cualquier respaldo .zip en 1 clic desde Configuración
     o desde la pantalla de inicio (ideal al re-desplegar en Render/GitHub).
   ========================================================================= */
(function () {
  'use strict';

  class FarmaBackupManager {
    constructor() {
      this.isDownloading = false;
      this.isRestoring = false;
    }

    injectButton() {
      const existing = document.getElementById('btn-davalsi-backup');
      if (existing) existing.remove();
      const dock = document.getElementById('davalsi-quick-dock');
      if (dock && !dock.children.length) dock.remove();
    }

    getAuthToken() {
      if (window.sysState && window.sysState.sessionToken) return window.sysState.sessionToken;
      try {
        const auth = JSON.parse(sessionStorage.getItem('davalsi_sys_auth') || '{}');
        return auth.token || '';
      } catch (e) {
        return '';
      }
    }

    isLoggedIn() {
      return Boolean(this.getAuthToken());
    }

    _ensureModal() {
      let modal = document.getElementById('davalsi-backup-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'davalsi-backup-modal';
        modal.className = 'fixed inset-0 z-[99998] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4';
        modal.addEventListener('click', (ev) => {
          if (ev.target === modal && !this.isRestoring) modal.classList.add('hidden');
        });
        document.body.appendChild(modal);
      }
      modal.classList.remove('hidden');
      return modal;
    }

    async openModal(optsExtra = {}) {
      const restoreOnly = Boolean(optsExtra && optsExtra.restoreOnly);
      this._ensureModal();
      this.render({ cargando: !restoreOnly, restoreOnly });

      if (restoreOnly) {
        this.render({ restoreOnly: true, respaldos: [] });
        return;
      }

      if (!this.isLoggedIn()) {
        this.render({
          error: 'Inicie sesión como administrador de la farmacia para descargar respaldos o restaurar sobre una farmacia existente.',
          allowRestoreSection: true,
        });
        return;
      }
      try {
        const res = await fetch('/api/backup/list');
        const data = await res.json();
        this.render({
          respaldos: (data && data.respaldos) || [],
          carpeta: data && data.carpeta,
          error: data && data.ok ? '' : (data && data.error),
          allowRestoreSection: true,
        });
      } catch (e) {
        this.render({ respaldos: [], error: 'No se pudo consultar la lista de respaldos.', allowRestoreSection: true });
      }
    }

    openRestoreModal() {
      this.openModal({ restoreOnly: true });
    }

    render(opts) {
      const modal = document.getElementById('davalsi-backup-modal');
      if (!modal) return;
      const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
      const restoreOnly = Boolean(opts.restoreOnly);
      const lista = (opts.respaldos || []).slice(0, 8).map(r => `
        <li class="flex justify-between text-xs py-1 border-b border-slate-800">
          <span class="font-mono text-slate-300">${esc(r.archivo)}</span>
          <span class="text-slate-400">${esc(r.fecha)} · ${esc(r.tamano_kb)} KB</span>
        </li>`).join('');

      modal.innerHTML = `
        <div class="w-full max-w-2xl bg-slate-950 border-2 border-sky-500/60 rounded-3xl shadow-2xl overflow-hidden text-slate-100 max-h-[92vh] flex flex-col">
          <div class="px-5 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between shrink-0">
            <div>
              <div class="text-base font-black text-sky-300">${restoreOnly ? '📤 Restaurar Respaldo Completo (.zip)' : '💾 Respaldo y Restauración del Sistema'}</div>
              <div class="text-[11px] text-slate-400">Copia 100% completa: farmacias, usuarios, pacientes App, inventario, ventas, cierres, deudores y WhatsApp.</div>
            </div>
            <button type="button" onclick="if(!window.farmaBackup.isRestoring) document.getElementById('davalsi-backup-modal').classList.add('hidden')" class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-black text-xs cursor-pointer">✕ Cerrar</button>
          </div>
          <div class="p-5 space-y-4 overflow-y-auto">
            ${opts.error ? `<div class="p-3 rounded-xl bg-rose-950/50 border border-rose-500/50 text-rose-300 text-xs font-bold">${esc(opts.error)}</div>` : ''}

            ${!restoreOnly ? `
              <div class="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-xs text-slate-300 space-y-1">
                <div>🏛️ <strong>farmasys_master.db</strong> — tus farmacias creadas, claves de acceso y cuentas de pacientes de la App.</div>
                <div>📦 <strong>tenants/*.db</strong> — inventario completo, ventas, cierres de caja, deudores, crónicos, alergias, recetas y WhatsApp.</div>
                <div>📊 <strong>inventario.csv</strong> y <strong>ventas_del_dia.csv</strong> — reportes listos para abrir en Excel.</div>
              </div>
              <button type="button" id="btn-davalsi-backup-download" ${opts.cargando || opts.error ? 'disabled' : ''}
                onclick="window.farmaBackup.download()"
                class="w-full px-5 py-3 rounded-2xl ${opts.cargando || opts.error ? 'bg-slate-800 text-slate-500 cursor-not-allowed' : 'bg-gradient-to-r from-sky-500 to-teal-500 hover:from-sky-400 hover:to-teal-400 text-slate-950 cursor-pointer'} font-black text-sm shadow-lg">
                ${opts.cargando ? 'Cargando…' : '⬇️ Descargar Respaldo Completo Ahora (.zip)'}
              </button>
            ` : ''}

            <!-- BLOQUE DE RESTAURACIÓN EN 1 CLIC -->
            <div class="p-4 rounded-2xl bg-amber-950/30 border-2 border-amber-500/50 space-y-3">
              <div class="flex items-start gap-2.5">
                <span class="text-xl">📤</span>
                <div>
                  <div class="text-xs font-black uppercase text-amber-300">Restaurar desde Archivo de Respaldo (.zip)</div>
                  <p class="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                    Si acabas de subir una actualización a GitHub/Render y el sistema arrancó en blanco (o quieres volver a una copia anterior), selecciona tu archivo <strong class="text-white">.zip</strong> descargado previamente y todos tus datos volverán automáticamente.
                  </p>
                </div>
              </div>
              <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  id="davalsi-restore-file-input"
                  type="file"
                  accept=".zip,application/zip"
                  class="flex-1 text-xs text-slate-200 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-extrabold file:bg-amber-400 file:text-slate-950 hover:file:bg-amber-300 file:cursor-pointer bg-slate-900 border border-slate-700 rounded-xl p-1.5"
                />
                <button
                  type="button"
                  id="btn-davalsi-backup-restore"
                  onclick="window.farmaBackup.restoreSelectedFile()"
                  class="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shadow cursor-pointer shrink-0 transition"
                >
                  🔄 Restaurar Ahora
                </button>
              </div>
              <div id="davalsi-restore-status" class="hidden text-xs font-bold rounded-xl p-2.5"></div>
            </div>

            ${!restoreOnly ? `
              <div class="text-[11px] text-slate-400">
                🔁 <strong>Respaldo automático diario:</strong> el servidor guarda 1 copia por día en
                <span class="font-mono text-slate-300">${esc(opts.carpeta || 'farmacia-davalsi/respaldos')}</span> (últimos 14 días).
              </div>
              ${lista ? `<div><div class="text-[10px] font-black uppercase text-slate-400 mb-1">Últimos respaldos guardados</div><ul>${lista}</ul></div>` : ''}
            ` : ''}
          </div>
        </div>`;
    }

    async download() {
      if (this.isDownloading) return;
      this.isDownloading = true;
      const btn = document.getElementById('btn-davalsi-backup-download');
      if (btn) btn.textContent = '⏳ Generando respaldo completo…';
      try {
        const res = await fetch('/api/backup/download');
        if (!res.ok) {
          let msg = 'No se pudo generar el respaldo.';
          try { msg = (await res.json()).error || msg; } catch (e) {}
          throw new Error(msg);
        }
        const blob = await res.blob();
        const cd = res.headers.get('Content-Disposition') || '';
        const m = cd.match(/filename="([^"]+)"/);
        const filename = m ? m[1] : `Respaldo_Completo_FarmaSys_${new Date().toISOString().slice(0, 10)}.zip`;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);

        const nProd = res.headers.get('X-Backup-Productos') || '0';
        const nVentas = res.headers.get('X-Backup-Ventas-Hoy') || '0';
        if (typeof window.showToast === 'function') {
          window.showToast(`💾 Respaldo completo descargado (${nProd} productos, ${nVentas} ventas de hoy).`);
        }
        this.openModal();
      } catch (e) {
        alert(e.message || 'Error al descargar el respaldo.');
        if (btn) btn.textContent = '⬇️ Descargar Respaldo Completo Ahora (.zip)';
      } finally {
        this.isDownloading = false;
      }
    }

    async restoreSelectedFile() {
      if (this.isRestoring) return;
      const inp = document.getElementById('davalsi-restore-file-input');
      const statusEl = document.getElementById('davalsi-restore-status');
      const btn = document.getElementById('btn-davalsi-backup-restore');
      const file = inp && inp.files && inp.files[0];

      if (!file) {
        if (statusEl) {
          statusEl.className = 'text-xs font-bold rounded-xl p-2.5 bg-rose-950/60 border border-rose-500/50 text-rose-300';
          statusEl.textContent = '⚠️ Selecciona primero tu archivo de respaldo (.zip).';
        }
        return;
      }
      if (!file.name.toLowerCase().endsWith('.zip')) {
        if (statusEl) {
          statusEl.className = 'text-xs font-bold rounded-xl p-2.5 bg-rose-950/60 border border-rose-500/50 text-rose-300';
          statusEl.textContent = '⚠️ El archivo debe ser un respaldo en formato .zip.';
        }
        return;
      }

      if (!confirm(`¿Deseas restaurar el sistema completo desde "${file.name}"?\n\nEsto recuperará tus farmacias, usuarios, inventario, ventas, deudores y clientes de la App tal como estaban en ese respaldo.`)) {
        return;
      }

      this.isRestoring = true;
      if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ Restaurando…';
      }
      if (statusEl) {
        statusEl.className = 'text-xs font-bold rounded-xl p-2.5 bg-sky-950/60 border border-sky-500/50 text-sky-200';
        statusEl.textContent = '⏳ Subiendo y validando integridad de las bases de datos…';
      }

      try {
        const headers = { 'Content-Type': 'application/zip' };
        const token = this.getAuthToken();
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const res = await fetch('/api/backup/restore', {
          method: 'POST',
          headers,
          body: file,
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          throw new Error((data && data.error) || 'No se pudo restaurar el respaldo.');
        }

        if (statusEl) {
          statusEl.className = 'text-xs font-bold rounded-xl p-3 bg-emerald-950/70 border border-emerald-400/60 text-emerald-200';
          statusEl.textContent = `✅ ${data.message} Recargando sistema…`;
        }
        if (typeof window.showToast === 'function') {
          window.showToast(`✅ ${data.message}`, 'success');
        }
        // Limpiar sesión previa para que cargue el directorio de farmacias restaurado limpiamente
        try { sessionStorage.removeItem('davalsi_sys_auth'); } catch (e) {}
        setTimeout(() => {
          window.location.href = '/sistema';
        }, 1600);
      } catch (err) {
        if (statusEl) {
          statusEl.className = 'text-xs font-bold rounded-xl p-2.5 bg-rose-950/60 border border-rose-500/50 text-rose-300';
          statusEl.textContent = `❌ ${err.message || 'Error al restaurar el respaldo.'}`;
        }
      } finally {
        this.isRestoring = false;
        if (btn) {
          btn.disabled = false;
          btn.textContent = '🔄 Restaurar Ahora';
        }
      }
    }
  }

  window.farmaBackup = new FarmaBackupManager();
})();
