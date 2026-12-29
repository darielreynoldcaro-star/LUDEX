/* LUDEX 0.9.4 · Motor de sincronización bidireccional offline-first. */
(() => {
  'use strict';
  const BASE_PREFIX = 'ludex_sync_base_v1:';
  const OWNER_KEY = 'ludex_sync_owner_v1';
  const ENTITY_ARRAYS = new Set(['custom','routines','workouts','runs','prs','bodyLogs','suggestions','items','sets']);
  const MAX_BYTES = 4700000;
  let userId = null, busy = false, timer = null, needsSync = false, applying = false, retryDelay = 4000;
  const clone = value => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
  const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);
  function stable(value) {
    if (value === undefined) return 'undefined';
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
    return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + stable(value[k])).join(',') + '}';
  }
  const equal = (a,b) => stable(a) === stable(b);
  function snapshot(data) {
    const out = clone(data || {});
    delete out.active;
    delete out.run;
    delete out.lastSave;
    return out;
  }
  function mergeArrayUnion(local, remote) {
    const out = [], seen = new Set();
    for (const item of [...(local || []), ...(remote || [])]) {
      const k = stable(item);
      if (!seen.has(k)) { seen.add(k); out.push(clone(item)); }
    }
    return out;
  }
  function mergeSetArray(base, local, remote) {
    const b = Array.isArray(base) ? base : [];
    const l = Array.isArray(local) ? local : [];
    const r = Array.isArray(remote) ? remote : [];
    if (!Array.isArray(base)) return mergeArrayUnion(l,r);
    const key = value => stable(value);
    const bm = new Set(b.map(key)), lm = new Set(l.map(key)), rm = new Set(r.map(key));
    const order = [...new Map([...l,...r,...b].map(v => [key(v),v])).values()];
    return order.filter(value => {
      const k = key(value), inBase = bm.has(k), inLocal = lm.has(k), inRemote = rm.has(k);
      if (inLocal === inBase) return inRemote;
      if (inRemote === inBase) return inLocal;
      return inLocal;
    }).map(clone);
  }
  function mergeRecords(base, local, remote) {
    const keyOf = item => item && (item.id ?? item.key) != null ? String(item.id ?? item.key) : stable(item);
    const bm = new Map((Array.isArray(base)?base:[]).map(x => [keyOf(x),x]));
    const lm = new Map((Array.isArray(local)?local:[]).map(x => [keyOf(x),x]));
    const rm = new Map((Array.isArray(remote)?remote:[]).map(x => [keyOf(x),x]));
    const order = [...new Set([...lm.keys(),...rm.keys(),...bm.keys()])];
    const out = [];
    for (const id of order) {
      const value = mergeValue(bm.get(id),lm.get(id),rm.get(id),'');
      if (value !== undefined) out.push(value);
    }
    return out;
  }
  function mergeValue(base, local, remote, key) {
    if (equal(local,remote)) return clone(local);
    if (equal(local,base)) return clone(remote);
    if (equal(remote,base)) return clone(local);
    if (local === undefined) return clone(remote);
    if (remote === undefined) return clone(local);
    if (Array.isArray(local) && Array.isArray(remote)) {
      return ENTITY_ARRAYS.has(key) ? mergeRecords(Array.isArray(base)?base:[],local,remote) : mergeSetArray(base,local,remote);
    }
    if (isObject(local) && isObject(remote)) {
      const out = {};
      const keys = new Set([...Object.keys(isObject(base)?base:{}),...Object.keys(local),...Object.keys(remote)]);
      for (const k of keys) {
        const v = mergeValue(isObject(base)?base[k]:undefined,local[k],remote[k],k);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }
    // Ante un conflicto escalar simultáneo se conserva el valor local; no se descartan
    // registros completos y el siguiente ciclo vuelve a comparar contra la revisión remota.
    return clone(local);
  }
  const DEFAULTS = {
    theme: 'dark',
    accent: 'green',
    units: 'kg',
    analytics: 1,
    'goals.weekly': 4,
    'goals.targetWeight': 0,
    'goals.targetOneRM': 0,
    'goals.targetExercise': '',
    'motivation.notifications': true,
    'motivation.notifyTime': '08:00',
    'motivation.lastDate': '',
    'motivation.lastNotified': '',
    'homePrefs.order': ['today','motivation','weekly','goals','records','recent'],
    'homePrefs.hidden': []
  };
  function mergeInitial(local, remote, path='') {
    if (local === undefined) return clone(remote);
    if (remote === undefined) return clone(local);
    if (equal(local,remote)) return clone(local);
    if (Array.isArray(local) && Array.isArray(remote)) {
      if (ENTITY_ARRAYS.has(path.split('.').pop())) return mergeRecords([],local,remote);
      if (Object.prototype.hasOwnProperty.call(DEFAULTS,path) && equal(local,DEFAULTS[path])) return clone(remote);
      return mergeArrayUnion(local,remote);
    }
    if (isObject(local) && isObject(remote)) {
      const out = {};
      const keys = new Set([...Object.keys(local),...Object.keys(remote)]);
      for (const k of keys) {
        const v = mergeInitial(local[k],remote[k],path ? path+'.'+k : k);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }
    if (Object.prototype.hasOwnProperty.call(DEFAULTS,path) && equal(local,DEFAULTS[path])) return clone(remote);
    return clone(local);
  }
  function mergeData(base, local, remote) {
    if (!isObject(remote)) return clone(local);
    if (!isObject(local)) return clone(remote);
    if (!isObject(base)) return mergeInitial(local,remote);
    return mergeValue(base,local,remote,'');
  }
  let baseDbPromise = null;
  function openBaseDb() {
    if (!window.indexedDB) return Promise.reject(new Error('IndexedDB no está disponible.'));
    if (!baseDbPromise) baseDbPromise = new Promise((resolve,reject) => {
      const request = window.indexedDB.open('ludex_sync_v1',1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('state')) db.createObjectStore('state');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => { baseDbPromise = null; reject(request.error || new Error('No se pudo abrir el almacenamiento de sincronización.')); };
      request.onblocked = () => { baseDbPromise = null; reject(new Error('El almacenamiento de sincronización está ocupado.')); };
    });
    return baseDbPromise;
  }
  async function readBase(uid) {
    try {
      const db = await openBaseDb();
      const value = await new Promise((resolve,reject) => {
        const tx = db.transaction('state','readonly');
        const request = tx.objectStore('state').get(uid);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
      if (value && Number.isInteger(value.revision) && isObject(value.payload)) return value;
    } catch (_) {}
    try {
      const value = JSON.parse(localStorage.getItem(BASE_PREFIX + uid) || 'null');
      return value && Number.isInteger(value.revision) && isObject(value.payload) ? value : null;
    } catch (_) { return null; }
  }
  async function writeBase(uid, revision, payload) {
    const value = { revision, payload };
    try {
      const db = await openBaseDb();
      await new Promise((resolve,reject) => {
        const tx = db.transaction('state','readwrite');
        tx.objectStore('state').put(value,uid);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('No se pudo guardar la revisión local.'));
      });
      try { localStorage.removeItem(BASE_PREFIX + uid); } catch (_) {}
      return true;
    } catch (_) {
      try { localStorage.setItem(BASE_PREFIX + uid,JSON.stringify(value)); return true; }
      catch (_) { return false; }
    }
  }
  async function baseStorageReady(bytes) {
    try { await openBaseDb(); return true; }
    catch (_) { return bytes < 300000; }
  }
  function setStatus(message,bad=false) { window.LUDEX_ACCOUNT?.setSyncStatus(message,bad); }
  function schedule(delay=1400) {
    if (!userId || applying) return;
    clearTimeout(timer);
    timer = setTimeout(() => syncNow(false),delay);
  }
  function localData() {
    try {
      const value = window.LUDEX_APP_DATA?.();
      return isObject(value) ? snapshot(value) : null;
    } catch (_) { return null; }
  }
  function ownerAllowed(uid) {
    let owner = null;
    try { owner = localStorage.getItem(OWNER_KEY); } catch (_) {}
    if (owner && owner !== uid) {
      setStatus('Este dispositivo ya está asociado a otra cuenta. Tus datos locales están intactos; vuelve a iniciar sesión con la cuenta vinculada.',true);
      return false;
    }
    if (!owner) { try { localStorage.setItem(OWNER_KEY,uid); } catch (_) {} }
    return true;
  }
  async function syncNow(manual=false) {
    if (!userId) return;
    if (busy) { needsSync = true; return; }
    if (!navigator.onLine) { setStatus('Sin conexión. Tus cambios permanecen guardados y se sincronizarán al reconectarte.'); return; }
    if (!ownerAllowed(userId)) return;
    const account = window.LUDEX_ACCOUNT;
    if (!account?.syncRequest) return;
    let local = localData();
    if (!local) { setStatus('Preparando los datos locales…'); return; }
    const bytes = new TextEncoder().encode(JSON.stringify(local)).length;
    if (bytes > MAX_BYTES) { setStatus('Los datos superan el límite de sincronización de 5 MB. Siguen guardados en este dispositivo.',true); return; }
    if (!(await baseStorageReady(bytes))) { setStatus('Este navegador no permite guardar de forma segura la base de sincronización. Tus datos siguen guardados localmente.',true); return; }
    busy = true; needsSync = false;
    if (manual) setStatus('Sincronizando…');
    let base = await readBase(userId);
    let expected = base?.revision ?? 0;
    let merged = local;
    try {
      for (let attempt=0; attempt<5; attempt++) {
        const result = await account.syncRequest(merged,expected);
        if (result?.ok === true) {
          const latest = localData();
          if (latest && equal(latest,local) && !equal(latest,result.payload)) {
            applying = true;
            let applied = false;
            try { applied = typeof window.LUDEX_APPLY_SYNC === 'function' && window.LUDEX_APPLY_SYNC(result.payload) !== false; }
            finally { applying = false; }
            if (!applied) throw new Error('No se pudo guardar la copia sincronizada en este dispositivo. Comprueba el espacio disponible.');
          } else if (latest && !equal(latest,local)) {
            needsSync = true;
          }
          if (!(await writeBase(userId,result.revision,result.payload || merged))) throw new Error('No se pudo guardar el punto de control local. La sincronización se reintentará sin borrar tus datos.');
          retryDelay = 4000;
          try { localStorage.setItem(OWNER_KEY,userId); } catch (_) {}
          setStatus('Sincronización automática al día · revisión ' + result.revision);
          return;
        }
        if (result?.conflict === true) {
          const remote = isObject(result.payload) ? result.payload : {};
          merged = mergeData(base?.payload || null,merged,remote);
          expected = Number(result.revision) || 0;
          base = { revision: expected, payload: remote };
          if (equal(merged,remote)) {
            const latest = localData();
            if (latest && equal(latest,local) && !equal(latest,remote)) {
              applying = true;
              let applied = false;
              try { applied = typeof window.LUDEX_APPLY_SYNC === 'function' && window.LUDEX_APPLY_SYNC(remote) !== false; }
              finally { applying = false; }
              if (!applied) throw new Error('No se pudo guardar la copia sincronizada en este dispositivo. Comprueba el espacio disponible.');
            } else if (latest && !equal(latest,local)) needsSync = true;
            if (!(await writeBase(userId,expected,remote))) throw new Error('No se pudo guardar el punto de control local. La sincronización se reintentará sin borrar tus datos.');
            retryDelay = 4000;
            try { localStorage.setItem(OWNER_KEY,userId); } catch (_) {}
            setStatus('Sincronización automática al día · revisión ' + expected);
            return;
          }
          continue;
        }
        throw new Error('El servidor devolvió una respuesta de sincronización no válida.');
      }
      throw new Error('Hay cambios simultáneos en varios dispositivos. Se reintentará automáticamente.');
    } catch (e) {
      setStatus((navigator.onLine ? 'No se pudo sincronizar: ' : 'Sin conexión. ') + (e.message || 'Se reintentará automáticamente.'),true);
      if (navigator.onLine) { schedule(retryDelay); retryDelay = Math.min(retryDelay * 2, 60000); }
    } finally {
      busy = false;
      if (needsSync) schedule(250);
    }
  }
  function start(uid) {
    if (!uid) return stop();
    if (userId === uid) { schedule(300); return; }
    userId = uid;
    clearTimeout(timer);
    setStatus('Conectando con tu cuenta…');
    schedule(200);
  }
  function stop() {
    clearTimeout(timer); timer = null; userId = null; needsSync = false;
  }
  function onLocalSave(data) {
    if (!userId || applying) return;
    if (busy) needsSync = true;
    schedule();
  }
  async function acceptSnapshot(payload, revision) {
    if (!userId) throw new Error('Inicia sesión para restaurar la copia de tu cuenta.');
    if (busy) throw new Error('La sincronización está ocupada. Inténtalo de nuevo en unos segundos.');
    if (!isObject(payload) || !Number.isInteger(Number(revision))) throw new Error('La copia recibida no es válida.');
    busy = true;
    try {
      applying = true;
      let applied = false;
      try { applied = typeof window.LUDEX_APPLY_SYNC === 'function' && window.LUDEX_APPLY_SYNC(payload) !== false; }
      finally { applying = false; }
      if (!applied) throw new Error('No se pudo guardar la copia restaurada en este dispositivo. La copia de la nube permanece protegida.');
      if (!(await writeBase(userId,Number(revision),snapshot(payload)))) throw new Error('La copia se restauró, pero no se pudo actualizar el punto de control local. La sincronización lo corregirá al reconectarse.');
      needsSync = false;
      setStatus('Copia de la cuenta restaurada · revisión ' + revision);
      return true;
    } finally {
      busy = false;
      if (needsSync) schedule(250);
    }
  }
  window.LUDEX_SYNC = { start, stop, onLocalSave, syncNow, acceptSnapshot };
  window.addEventListener('online',() => schedule(100));
  window.addEventListener('focus',() => schedule(100));
  document.addEventListener('visibilitychange',() => { if (!document.hidden) schedule(100); });
})();
