/* LUDEX 0.9.4 · cuentas y migración local segura. */
(() => {
  'use strict';
  const C = window.LUDEX_CLOUD || {};
  const base = String(C.url || '').replace(/\/$/, '');
  const key = C.key || '';
  const SESSION_KEY = 'ludex_account_session_v1';
  let session = null;
  const $ = id => document.getElementById(id);
  const configured = () => !!(base && key);
  const readSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (_) { return null; } };
  const storeSession = value => { session = value; try { if (value) localStorage.setItem(SESSION_KEY, JSON.stringify(value)); else localStorage.removeItem(SESSION_KEY); } catch (_) {} };
  const headers = (auth = true) => ({ 'Content-Type': 'application/json', apikey: key, ...(auth && session?.access_token ? { Authorization: 'Bearer ' + session.access_token } : {}) });
  async function request(path, options = {}, auth = true) {
    if (!configured()) throw new Error('La conexión con LUDEX no está configurada.');
    const res = await fetch(base + path, { ...options, headers: { ...headers(auth), ...(options.headers || {}) } });
    let data = {}; try { data = await res.json(); } catch (_) {}
    if (!res.ok) {
      const error = new Error(data.msg || data.message || data.error_description || data.error || 'No se pudo completar la operación (' + res.status + ').');
      error.status = res.status;
      throw error;
    }
    return data;
  }
  let refreshPromise = null;
  async function refresh() {
    if (!session?.refresh_token) return null;
    if (refreshPromise) return refreshPromise;
    const run = async () => {
      const latest = readSession();
      if (!latest?.refresh_token) { storeSession(null); return null; }
      // Otra pestaña puede haber renovado ya el token mientras esperábamos el bloqueo.
      if (session?.refresh_token && latest.refresh_token !== session.refresh_token) {
        storeSession(latest);
        return latest;
      }
      try {
        const next = await request('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: latest.refresh_token }) }, false);
        storeSession(next);
        return next;
      } catch (error) {
        // Solo una credencial rechazada invalida la sesión. Los 5xx y fallos de red
        // son transitorios: conservar el token para poder reintentar sin expulsar al usuario.
        if (error.status === 400 || error.status === 401) storeSession(null);
        return null;
      }
    };
    const work = () => navigator.locks?.request
      ? navigator.locks.request('ludex-auth-refresh', run)
      : run();
    refreshPromise = work().finally(() => { refreshPromise = null; });
    return refreshPromise;
  }
  async function authed(path, options = {}) {
    try { return await request(path, options, true); }
    catch (error) {
      // No renovar la sesión ante un error de red, 403 o un fallo temporal del servidor.
      if (error.status !== 401 || !session?.refresh_token) throw error;
      const next = await refresh();
      if (!next?.access_token) throw error;
      return request(path, options, true);
    }
  }
  const needsRefresh = value => {
    const expiresAt = Number(value?.expires_at || 0) * 1000;
    return !expiresAt || expiresAt <= Date.now() + 60000;
  };
  const user = () => session?.user || null;
  function status(message, bad = false) { const el = $('account-feedback'); if (el) { el.textContent = message; el.classList.toggle('bad', bad); } }
  function paint() {
    const u = user();
    const box = $('account-state'); if (!box) return;
    if (!configured()) { box.innerHTML = '<p class="muted">Las cuentas estarán disponibles cuando se complete la configuración segura del servidor.</p>'; return; }
    if (!u) {
      box.innerHTML = `<p class="muted">Inicia sesión para sincronizar tus entrenamientos y acceder a las funciones conectadas. Puedes seguir entrenando sin cuenta.</p><form id="account-form" class="form"><label for="account-email">Correo electrónico</label><input id="account-email" type="email" autocomplete="email" required placeholder="tucorreo@ejemplo.com"><label for="account-password">Contraseña</label><input id="account-password" type="password" autocomplete="current-password" minlength="8" required placeholder="Mínimo 8 caracteres"><div class="row"><button class="primary" type="submit" id="account-login">Iniciar sesión</button><button class="secondary" type="button" id="account-register">Crear cuenta</button></div></form>`;
      $('account-form').onsubmit = async e => { e.preventDefault(); await signIn($('account-email').value, $('account-password').value); };
      $('account-register').onclick = () => signUp($('account-email').value, $('account-password').value);
    } else {
      box.innerHTML = `<div class="account-summary"><b>${escapeHtml(u.email || 'Cuenta LUDEX')}</b><span class="muted" id="account-role">Consultando perfil…</span></div><div class="row"><button class="primary" id="account-import" type="button">Guardar mis datos en mi cuenta</button><button class="secondary" id="account-logout" type="button">Cerrar sesión</button></div><button class="secondary" id="account-creator" type="button">Quiero ser creador</button><p class="muted">Tus datos originales permanecen guardados en este dispositivo. La copia en la cuenta no los elimina.</p>`;
      $('account-import').onclick = importLocal;
      $('account-logout').onclick = signOut;
      $('account-creator').onclick = requestCreator;
      loadProfile();
    }
  }
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function startSync() {
    const uid = user()?.id;
    if (uid) window.LUDEX_SYNC?.start(uid);
    else window.LUDEX_SYNC?.stop();
  }
  async function signIn(email, password) {
    try { status('Iniciando sesión…'); const s = await request('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email: email.trim(), password }) }, false); storeSession(s); paint(); startSync(); status('Sesión iniciada.'); }
    catch (e) { status(e.message, true); }
  }
  async function signUp(email, password) {
    if (!email || password.length < 8) return status('Introduce un correo válido y una contraseña de al menos 8 caracteres.', true);
    try { status('Creando cuenta…'); const s = await request('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email: email.trim(), password }) }, false); if (s.access_token) storeSession(s); paint(); if (s.access_token) startSync(); status(s.access_token ? 'Cuenta creada e iniciada.' : 'Cuenta creada. Revisa tu correo para confirmar el registro y luego inicia sesión.'); }
    catch (e) { status(e.message, true); }
  }
  async function signOut() { try { if (session?.access_token) await authed('/auth/v1/logout', { method: 'POST' }); } catch (_) {} window.LUDEX_SYNC?.stop(); storeSession(null); paint(); status('Sesión cerrada.'); }
  async function loadProfile() {
    try {
      const p = await authed('/rest/v1/profiles?select=display_name,role&id=eq.' + encodeURIComponent(user().id));
      const row = p[0] || null;
      const el = $('account-role');
      if (el) el.textContent = row ? 'Rol: ' + row.role : 'Perfil pendiente de crear';
      return row;
    } catch (e) {
      const el = $('account-role'); if (el) el.textContent = 'No se pudo cargar el perfil: ' + e.message;
      return null;
    }
  }
  async function importLocal() {
    const btn = $('account-import'); if (!btn || !user()) return;
    if (!confirm('Se enviará una copia de los datos actuales de este dispositivo a tu cuenta. Los datos locales no se borrarán ni se reemplazarán. ¿Continuar?')) return;
    try {
      btn.disabled = true; status('Preparando copia local…');
      const raw = localStorage.getItem('ludex_v020_data');
      if (!raw) throw new Error('No se encontraron datos locales para copiar.');
      const data = JSON.parse(raw);
      const bytes = new TextEncoder().encode(raw);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const hash = [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, '0')).join('');
      const result = await authed('/rest/v1/rpc/import_ludex_local_data', { method: 'POST', body: JSON.stringify({ p_payload: data, p_content_hash: hash }) });
      status(result?.already_imported ? 'Esta copia ya estaba guardada. No se duplicó.' : 'Copia guardada correctamente en tu cuenta. Los datos del dispositivo siguen intactos.');
    } catch (e) { status(e.message, true); }
    finally { btn.disabled = false; }
  }
  async function requestCreator() {
    try { await authed('/rest/v1/rpc/request_ludex_creator', { method: 'POST', body: '{}' }); status('Tu perfil ya tiene acceso de creador.'); await loadProfile(); }
    catch (e) { status(e.message, true); }
  }
  function setSyncStatus(message, bad = false) {
    const el = $('account-feedback');
    if (el) { el.textContent = message || ''; el.classList.toggle('bad', !!bad); }
  }
  async function syncRequest(payload, revision) {
    return authed('/rest/v1/rpc/ludex_sync_data', {
      method: 'POST',
      body: JSON.stringify({ p_payload: payload, p_expected_revision: revision })
    });
  }
  async function getProfile() {
    if (!user()) return null;
    const rows = await authed('/rest/v1/profiles?select=display_name,role&id=eq.' + encodeURIComponent(user().id));
    return rows[0] || null;
  }
  async function uploadExerciseMedia(file) {
    if (!user()?.id || !session?.access_token) throw new Error('Inicia sesión para subir imágenes.');
    const profile = await getProfile();
    if (!['creator','admin'].includes(profile?.role)) throw new Error('Necesitas una cuenta de creador para subir demostraciones.');
    if (!file || !['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)) throw new Error('Formato no compatible. Usa JPG, PNG, WebP o GIF.');
    if (file.size > 8 * 1024 * 1024) throw new Error('La imagen supera el límite de 8 MB.');
    const safeName = String(file.name || 'exercise-image').normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().replace(/[^a-z0-9._-]+/g,'-').slice(-90);
    const path = user().id + '/' + Date.now() + '-' + safeName;
    const response = await fetch(base + '/storage/v1/object/ludex-exercise-media/' + path, {
      method: 'POST',
      headers: { apikey: key, Authorization: 'Bearer ' + session.access_token, 'Content-Type': file.type, 'x-upsert': 'false' },
      body: file
    });
    if (!response.ok) {
      let detail = {}; try { detail = await response.json(); } catch (_) {}
      throw new Error(detail.message || detail.error || 'No se pudo subir la imagen.');
    }
    return base + '/storage/v1/object/public/ludex-exercise-media/' + path;
  }
  window.LUDEX_ACCOUNT = { currentUser: user, refresh, paint, request: authed, getProfile, syncRequest, setSyncStatus, uploadExerciseMedia };
  async function init() { session = readSession(); if (session?.refresh_token && needsRefresh(session)) await refresh(); paint(); startSync(); }
  window.addEventListener('storage', event => {
    if (event.key === SESSION_KEY) {
      session = readSession();
      paint();
      startSync();
    }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
})();
