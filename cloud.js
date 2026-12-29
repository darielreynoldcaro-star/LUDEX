/* LUDEX 0.9.2 · sincronización de sugerencias y diagnóstico interno.
   No registra actividad normal. Solo envía sugerencias escritas por el usuario y errores reales.
   Los informes se limitan, deduplican, saneen y quedan en cola si no hay conexión. */
(() => {
  'use strict';
  const C = window.LUDEX_CLOUD || {};
  const configured = () => !!(C.url && C.key);
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const getDevice = () => {
    try { let d = localStorage.getItem('ludex_device'); if (!d) { d = (crypto.randomUUID ? crypto.randomUUID() : 'd' + Date.now() + Math.random().toString(16).slice(2)); localStorage.setItem('ludex_device', d); } return d.slice(0, 100); } catch (_) { return 'dispositivo-no-disponible'; }
  };
  const device = getDevice();
  const version = () => (typeof VER !== 'undefined' ? String(VER) : '0.9.2').slice(0, 20);
  const headers = () => ({ 'Content-Type': 'application/json', apikey: C.key, ...(String(C.key).startsWith('eyJ') ? { Authorization: 'Bearer ' + C.key } : {}) });
  let pausedUntil = 0, busy = false;
  try { pausedUntil = Number(localStorage.getItem('ludex_cloud_pause') || 0); } catch (_) {}
  async function post(table, rows) {
    if (!configured()) return 'retry';
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(C.url.replace(/\/$/, '') + '/rest/v1/' + table, { method: 'POST', headers: { ...headers(), Prefer: 'return=minimal' }, body: JSON.stringify(rows), signal: ctrl.signal });
      if (res.ok) return 'ok';
      if ([401, 403, 404].includes(res.status)) { pausedUntil = Date.now() + 30 * 60 * 1000; try { localStorage.setItem('ludex_cloud_pause', String(pausedUntil)); } catch (_) {} return 'retry'; }
      return [400, 409, 422].includes(res.status) ? 'drop' : 'retry';
    } catch (_) { return 'retry'; } finally { clearTimeout(timer); }
  }
  async function flush() {
    if (!configured() || busy || !navigator.onLine || Date.now() < pausedUntil) return;
    busy = true;
    try {
      let suggestions = read('ludex_out_s');
      while (suggestions.length) {
        const result = await post('suggestions', [suggestions[0]]);
        if (result === 'retry') break;
        suggestions.shift(); write('ludex_out_s', suggestions);
      }
      let errors = read('ludex_out_errors');
      while (errors.length) {
        const batch = errors.slice(0, 10), payload = batch.map(({ _fingerprint, ...row }) => row), result = await post('errores', payload);
        if (result === 'retry') break;
        errors = errors.slice(batch.length); write('ludex_out_errors', errors);
      }
    } finally { busy = false; }
  }
  window.cloudOn = configured;
  window.cloudFlush = flush;
  window.cloudSuggestion = async (kind, message, contact) => {
    const text = String(message || '').trim().slice(0, 2000);
    if (!text) return 'local';
    const queue = read('ludex_out_s');
    queue.push({ device, kind: String(kind || 'idea').slice(0, 40), message: text, contact: contact ? String(contact).slice(0, 120) : null, app_version: version() });
    write('ludex_out_s', queue.slice(-30));
    await flush();
    return read('ludex_out_s').some(x => x.message === text) ? 'queued' : 'sent';
  };

  // Compatibilidad con llamadas antiguas: no se envía telemetría ni eventos normales.
  window.track = () => {};
  window.trackOpen = () => {};

  const scrub = (value, max = 1800) => String(value || '')
    .replace(/(?:Bearer\s+)[A-Za-z0-9._~+\/-]+=*/gi, 'Bearer [oculto]')
    .replace(/(access_token|refresh_token|password|apikey|api_key|authorization)(\s*[=:]\s*)[^\s&;,]+/gi, '$1$2[oculto]')
    .replace(/https?:\/\/[^\s)'"<>]+/gi, url => url.replace(/([?#]).*$/, '$1[parámetros ocultos]'))
    .slice(0, max);
  const fingerprint = (type, message, stack) => {
    const s = (type + '|' + message + '|' + stack).slice(0, 1500);
    let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16);
  };
  const recent = new Map();
  let sentInWindow = 0, windowStart = Date.now();
  function report(type, message, stack) {
    try {
      const now = Date.now();
      if (now - windowStart > 60 * 60 * 1000) { windowStart = now; sentInWindow = 0; }
      if (sentInWindow >= 20) return;
      const safeType = scrub(type, 80), safeMessage = scrub(message, 900), safeStack = scrub(stack, 3500);
      if (!safeMessage || /script error\.?$/i.test(safeMessage)) return;
      const fp = fingerprint(safeType, safeMessage, safeStack);
      if (recent.has(fp) && now - recent.get(fp) < 10 * 60 * 1000) return;
      recent.set(fp, now); sentInWindow++;
      for (const [key, ts] of recent) if (now - ts > 60 * 60 * 1000) recent.delete(key);
      const queue = read('ludex_out_errors');
      if (queue.some(x => x._fingerprint === fp)) return;
      queue.push({ _fingerprint: fp, dispositivo: device, version: version(), navegador: scrub(navigator.userAgent, 300), tipo: safeType || 'error', mensaje: safeMessage, stack: safeStack || null, pantalla: scrub(location.pathname, 180), estado: 'nuevo' });
      write('ludex_out_errors', queue.slice(-40));
      flush();
    } catch (_) { /* el diagnóstico nunca debe interrumpir LUDEX */ }
  }
  window.addEventListener('error', event => {
    if (event.target && event.target !== window) {
      const el = event.target, src = el.src || el.href || '';
      if (src) report('recurso_no_cargado', (el.tagName || 'recurso') + ': ' + src, '');
      return;
    }
    report('javascript', event.message || 'Error JavaScript', event.error && event.error.stack || (event.filename ? event.filename + ':' + event.lineno + ':' + event.colno : ''));
  }, true);
  window.addEventListener('unhandledrejection', event => {
    const reason = event.reason;
    report('promesa_no_controlada', reason && (reason.message || String(reason)) || 'Promesa rechazada', reason && reason.stack || '');
  });
  // Detecta fallos HTTP de servidor y fallos de red sin alterar el resultado de fetch.
  if (window.fetch) {
    const nativeFetch = window.fetch.bind(window);
    window.fetch = async (...args) => {
      const target = String(args[0] && (args[0].url || args[0]) || '');
      try {
        const response = await nativeFetch(...args);
        if (response.status >= 500 && !target.includes('/rest/v1/errores')) report('respuesta_servidor', 'HTTP ' + response.status + ' en ' + target, '');
        return response;
      } catch (error) {
        if (!target.includes('/rest/v1/errores')) {
          let endpoint = target;
          try { const parsed = new URL(target, location.href); endpoint = parsed.host + parsed.pathname; } catch (_) { endpoint = target.split('?')[0].split('#')[0]; }
          const method = String(args[1]?.method || 'GET').toUpperCase().slice(0,10);
          const detail = (error && error.message || 'Fallo de red en solicitud') + ' · ' + method + ' ' + endpoint;
          report('fallo_red', detail, error && error.stack || '');
        }
        throw error;
      }
    };
  }
  addEventListener('online', flush);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) flush(); });
  setTimeout(flush, 1500);
})();
