/* LUDEX 0.9.4 · Cuentas y sincronización segura. */
(() => {
  'use strict';
  const C = window.LUDEX_CLOUD || {};
  const base = String(C.url || '').replace(/\/$/, '');
  const key = C.key || '';
  const SESSION_KEY = 'ludex_account_session_v1';
  let session = null, refreshPromise = null;
  const $ = id => document.getElementById(id);
  const configured = () => !!(base && key);
  const readSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (_) { return null; } };
  const storeSession = value => { session = value; try { if (value) localStorage.setItem(SESSION_KEY, JSON.stringify(value)); else localStorage.removeItem(SESSION_KEY); } catch (_) {} };
  const headers = (auth = true) => ({ 'Content-Type': 'application/json', apikey: key, ...(auth && session?.access_token ? { Authorization: 'Bearer ' + session.access_token } : {}) });
  async function request(path, options = {}, auth = true) {
    if (!configured()) throw new Error('La conexión con LUDEX no está configurada.');
    const res = await fetch(base + path, { ...options, headers: { ...headers(auth), ...(options.headers || {}) } });
    let data = {}; try { data = await res.json(); } catch (_) {}
    if (!res.ok) { const error = new Error(data.msg || data.message || data.error_description || data.error || 'No se pudo completar la operación (' + res.status + ').'); error.status = res.status; throw error; }
    return data;
  }
  async function refresh() {
    if (!session?.refresh_token) return null;
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      try {
        const next = await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: session.refresh_token }) }, false);
        storeSession(next);
        return next;
      } catch (e) {
        // No cerrar la sesión por un corte de internet: la app debe seguir siendo usable offline.
        if ([400,401,403].includes(e?.status)) {
          storeSession(null);
          window.LUDEX_SYNC?.stop();
          paint();
          status('La sesión expiró. Inicia sesión de nuevo para reanudar la sincronización.',true);
        }
        return null;
      }
    })();
    try { return await refreshPromise; }
    finally { refreshPromise = null; }
  }
  async function authed(path, options = {}) {
    try { return await request(path, options, true); }
    catch (e) { if (session?.refresh_token) { await refresh(); return request(path, options, true); } throw e; }
  }
  const user = () => session?.user || null;
  function status(message, bad = false) { const el = $('account-feedback'); if (el) { el.textContent = message; el.classList.toggle('bad', bad); } }
  function syncStatus(message, bad = false) { const el = $('account-sync-status'); if (el) { el.textContent = message; el.classList.toggle('bad', bad); } }
  function paint() {
    const u = user();
    const box = $('account-state'); if (!box) return;
    if (!configured()) { box.innerHTML = '<p class="muted">Las cuentas estarán disponibles cuando se complete la configuración segura del servidor.</p>'; return; }
    if (!u) {
      window.LUDEX_SYNC?.stop();
      box.innerHTML = '<p class="muted">Puedes entrenar sin cuenta. Inicia sesión para sincronizar automáticamente tus rutinas, entrenamientos y progreso entre dispositivos.</p><form id="account-form" class="form"><label for="account-email">Correo electrónico</label><input id="account-email" type="email" autocomplete="email" required placeholder="tucorreo@ejemplo.com"><label for="account-password">Contraseña</label><input id="account-password" type="password" autocomplete="current-password" minlength="8" required placeholder="Mínimo 8 caracteres"><div class="row"><button class="primary" type="submit" id="account-login">Iniciar sesión</button><button class="secondary" type="button" id="account-register">Crear cuenta</button></div></form>';
      $('account-form').onsubmit = async e => { e.preventDefault(); await signIn($('account-email').value, $('account-password').value); };
      $('account-register').onclick = () => signUp($('account-email').value, $('account-password').value);
    } else {
      box.innerHTML = '<div class="account-summary"><b>' + escapeHtml(u.email || 'Cuenta LUDEX') + '</b><span class="muted" id="account-role">Consultando perfil…</span></div><p class="muted" id="account-sync-status" aria-live="polite">Preparando sincronización automática…</p><div class="row"><button class="primary" id="account-sync-now" type="button">Sincronizar ahora</button><button class="secondary" id="account-import" type="button">Guardar copia manual</button></div><div class="row"><button class="secondary" id="account-logout" type="button">Cerrar sesión</button><button class="secondary" id="account-creator" type="button">Activar perfil de creador</button></div><div class="account-history"><h3>Historial de copias en la nube</h3><p class="muted">LUDEX conserva hasta 10 versiones anteriores. Puedes restaurar una versión sin borrar las demás copias guardadas.</p><button class="secondary" id="account-history-refresh" type="button">Ver versiones guardadas</button><div id="account-history-list" aria-live="polite"></div></div><p class="muted">Los cambios se sincronizan cuando hay conexión. Sin internet, LUDEX sigue guardando tus datos en este dispositivo y los envía al reconectarse.</p>';
      $('account-sync-now').onclick = () => window.LUDEX_SYNC?.syncNow(true);
      $('account-import').onclick = importLocal;
      $('account-logout').onclick = signOut;
      $('account-creator').onclick = requestCreator;
      $('account-history-refresh').onclick = loadHistory;
      loadProfile();
      loadHistory();
      window.LUDEX_SYNC?.start(u.id);
    }
  }
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  async function signIn(email, password) {
    try { status('Iniciando sesión…'); const s = await request('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: email.trim(), password }) }, false); storeSession(s); paint(); status('Sesión iniciada.'); }
    catch (e) { status(e.message, true); }
  }
  async function signUp(email, password) {
    if (!email || password.length < 8) return status('Introduce un correo válido y una contraseña de al menos 8 caracteres.', true);
    try { status('Creando cuenta…'); const s = await request('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email: email.trim(), password }) }, false); if (s.access_token) storeSession(s); paint(); status(s.access_token ? 'Cuenta creada e iniciada.' : 'Cuenta creada. Revisa tu correo para confirmar el registro y luego inicia sesión.'); }
    catch (e) { status(e.message, true); }
  }
  async function signOut() { try { if (session?.access_token) await authed('/auth/v1/logout', { method: 'POST' }); } catch (_) {} window.LUDEX_SYNC?.stop(); storeSession(null); paint(); status('Sesión cerrada.'); }
  async function loadProfile() {
    try { const p = await authed('/rest/v1/profiles?select=display_name,role&id=eq.' + encodeURIComponent(user().id)); const row = p[0]; const el = $('account-role'); if (el) el.textContent = row ? 'Rol: ' + row.role : 'Perfil pendiente de crear'; }
    catch (e) { const el = $('account-role'); if (el) el.textContent = 'No se pudo cargar el perfil: ' + e.message; }
  }
  async function importLocal() {
    const btn = $('account-import'); if (!btn || !user()) return;
    if (!confirm('Se guardará una copia adicional de los datos actuales de este dispositivo. No se borrará ni reemplazará ningún dato. ¿Continuar?')) return;
    try {
      btn.disabled = true; status('Preparando copia local…');
      const raw = localStorage.getItem('ludex_v020_data');
      if (!raw) throw new Error('No se encontraron datos locales para copiar.');
      const data = JSON.parse(raw);
      const bytes = new TextEncoder().encode(raw);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const hash = [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, '0')).join('');
      const result = await authed('/rest/v1/rpc/import_ludex_local_data', { method: 'POST', body: JSON.stringify({ p_payload: data, p_content_hash: hash }) });
      status(result?.already_imported ? 'Esta copia ya estaba guardada. No se duplicó.' : 'Copia manual guardada. La sincronización automática continúa activa.');
    } catch (e) { status(e.message, true); }
    finally { btn.disabled = false; }
  }
  async function loadHistory() {
    const root = $('account-history-list');
    if (!root || !user()) return;
    root.textContent = 'Cargando versiones guardadas…';
    try {
      const rows = await authed('/rest/v1/rpc/ludex_list_sync_history', { method: 'POST', body: '{}' });
      root.textContent = '';
      if (!Array.isArray(rows) || !rows.length) {
        root.textContent = 'Todavía no hay versiones anteriores. Se crearán automáticamente cuando cambien tus datos sincronizados.';
        return;
      }
      rows.forEach(row => {
        const item = document.createElement('div');
        item.className = 'history-version';
        const info = document.createElement('span');
        const date = row.created_at ? new Date(row.created_at).toLocaleString() : 'Fecha no disponible';
        info.textContent = 'Revisión ' + row.revision + ' · ' + date + ' · ' + (row.routines || 0) + ' rutinas · ' + (row.workouts || 0) + ' entrenamientos';
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'secondary';
        button.textContent = 'Restaurar';
        button.onclick = () => restoreHistory(Number(row.revision), button);
        item.append(info, button);
        root.append(item);
      });
    } catch (e) {
      root.textContent = 'No se pudo cargar el historial: ' + (e.message || 'Error de conexión.');
    }
  }
  async function restoreHistory(revision, button) {
    if (!Number.isInteger(revision) || !confirm('¿Restaurar la revisión ' + revision + '? Los datos actuales se guardarán también como una versión anterior antes de restaurar.')) return;
    try {
      button.disabled = true;
      status('Restaurando copia de la nube…');
      const result = await authed('/rest/v1/rpc/ludex_restore_sync_revision', {
        method: 'POST',
        body: JSON.stringify({ p_revision: revision })
      });
      if (!result?.ok || !window.LUDEX_SYNC?.acceptSnapshot) throw new Error('El servidor no devolvió una copia restaurable.');
      await window.LUDEX_SYNC.acceptSnapshot(result.payload, result.revision);
      status('Copia restaurada correctamente. Tus datos actuales también quedaron conservados en el historial.');
      await loadHistory();
    } catch (e) {
      status(e.message || 'No se pudo restaurar la copia.', true);
    } finally {
      button.disabled = false;
    }
  }
  async function requestCreator() {
    try { await authed('/rest/v1/rpc/request_ludex_creator', { method: 'POST', body: '{}' }); status('Perfil de creador activado correctamente.'); await loadProfile(); }
    catch (e) { status(e.message, true); }
  }
  window.LUDEX_ACCOUNT = {
    currentUser: user,
    refresh,
    paint,
    setSyncStatus: syncStatus,
    syncRequest: (payload, revision) => authed('/rest/v1/rpc/ludex_sync_data', {
      method: 'POST',
      body: JSON.stringify({ p_payload: payload, p_expected_revision: revision })
    })
  };
  async function init() { session = readSession(); if (session?.refresh_token) await refresh(); paint(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
