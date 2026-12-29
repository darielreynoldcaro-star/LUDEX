/* LUDEX Marketplace · catálogo, publicaciones, compras y cartera CUP. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = $('market-root');
  if (!root) return;
  const A = () => window.LUDEX_ACCOUNT;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = value => Number(value || 0).toLocaleString('es') + ' créditos';
  let listings = [], mine = [], wallet = null, ledger = [], purchases = [], profile = null;
  let filter = '', category = 'Todas', loading = false, message = '';
  const say = (text, bad = false) => {
    message = text;
    const el = $('market-message');
    if (el) { el.textContent = text; el.classList.toggle('bad', !!bad); }
  };
  const api = (path, options) => A().request(path, options || {});
  const login = () => document.querySelector('[data-view="settings"]')?.click();
  async function loadData() {
    const user = A()?.currentUser?.();
    if (!user) throw new Error('Inicia sesión para acceder al Mercado.');
    const q = encodeURIComponent;
    const [publicRows, ownRows, wallets, ledgerRows, bought] = await Promise.all([
      api('/rest/v1/ludex_market_listings?select=id,seller_id,seller_name,title,description,category,difficulty,duration_weeks,exercise_count,price_credits,sales_count,created_at&status=eq.published&order=sales_count.desc,created_at.desc&limit=100'),
      api('/rest/v1/ludex_market_listings?select=id,title,category,difficulty,duration_weeks,price_credits,status,sales_count,created_at&seller_id=eq.' + q(user.id) + '&order=created_at.desc&limit=100'),
      api('/rest/v1/ludex_wallets?select=balance_credits,earnings_available,earnings_pending&user_id=eq.' + q(user.id)),
      api('/rest/v1/ludex_wallet_ledger?select=id,kind,delta_balance,delta_available,delta_pending,note,created_at&order=created_at.desc&limit=8'),
      api('/rest/v1/ludex_market_purchases?select=id,listing_id,price_credits,created_at&order=created_at.desc&limit=100')
    ]);
    listings = Array.isArray(publicRows) ? publicRows : [];
    mine = Array.isArray(ownRows) ? ownRows : [];
    wallet = wallets?.[0] || { balance_credits: 0, earnings_available: 0, earnings_pending: 0 };
    ledger = Array.isArray(ledgerRows) ? ledgerRows : [];
    purchases = Array.isArray(bought) ? bought : [];
  }
  function showSignIn() {
    root.innerHTML = '<article class="panel market-gate"><h2>Entra en la arena</h2><p class="muted">El Mercado requiere una cuenta LUDEX. Tus entrenamientos locales siguen funcionando sin registrarte.</p><button class="primary" data-market="login">Iniciar sesión o crear cuenta</button></article>';
  }
  function showCreatorGate() {
    root.innerHTML = '<article class="panel market-gate"><h2>Conviértete en creador</h2><p class="muted">Publica tus programas, comparte tu método y recibe el 80% de cada venta. LUDEX retiene el 20% de comisión.</p><ul><li>Publica rutinas gratuitas o de pago.</li><li>Conserva tus rutinas originales.</li><li>Consulta ventas, saldo y solicitudes de retiro.</li></ul><button class="primary" data-market="become-creator">Activar perfil de creador</button><p id="market-message" class="muted" aria-live="polite"></p></article>';
  }
  function shell() {
    const cats = ['Todas',...new Set(listings.map(x => x.category).filter(Boolean))].sort((a,b) => a === 'Todas' ? -1 : a.localeCompare(b,'es'));
    const creatorTools = ['creator','admin'].includes(profile?.role)
      ? `<article class="panel"><h3>Mis publicaciones</h3><p class="muted">Administra la visibilidad de tus rutinas y consulta las ventas.</p><div id="market-mine"></div>
        <details class="market-publish"><summary>＋ Publicar una rutina</summary><form id="market-publish-form" class="form"><label>Rutina de mi biblioteca<select name="routine_id" required><option value="">Selecciona una rutina</option>${(window.LUDEX_APP_DATA?.()?.routines||[]).map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>').join('')}</select></label><label>Título comercial<input name="title" maxlength="80" required placeholder="Ej. Fuerza e hipertrofia · 8 semanas"></label><label>Descripción<textarea name="description" maxlength="1200" rows="3" placeholder="Explica para quién es el programa y qué resultados busca."></textarea></label><div class="two-col"><label>Categoría<select name="category"><option>Fuerza</option><option>Hipertrofia</option><option>Pérdida de grasa</option><option>Resistencia</option><option>Principiantes</option><option>Movilidad</option><option>General</option></select></label><label>Nivel<select name="difficulty"><option>Principiante</option><option selected>Intermedio</option><option>Avanzado</option></select></label><label>Duración (semanas)<input name="duration_weeks" type="number" min="1" max="52" value="4" required></label><label>Precio (CUP)<input name="price_credits" type="number" min="0" max="100000" value="0" required><small>0 = gratuita</small></label></div><button class="primary" type="submit">Publicar en el Mercado</button></form></details>
      </article>`
      : `<article class="panel market-gate"><h3>¿Quieres compartir tus rutinas?</h3><p class="muted">Activa el perfil de creador para publicar programas gratuitos o de pago y recibir el 80% de cada venta.</p><button class="secondary" data-market="become-creator">Activar perfil de creador</button></article>`;
    root.innerHTML = `
      <div class="market-head"><div><p class="eyebrow">LUDEX · ARENA DE CREADORES</p><h2>Mercado de rutinas</h2><p class="muted">Descubre programas creados por la comunidad.</p></div><div class="market-wallet"><small>MI SALDO</small><strong>${money(wallet?.balance_credits)}</strong><span>Ganancias disponibles: ${money(wallet?.earnings_available)}</span><span>En retiro: ${money(wallet?.earnings_pending)}</span></div></div>
      <p id="market-message" class="muted" aria-live="polite">${esc(message)}</p>
      <div class="market-tools"><input id="market-search" type="search" maxlength="80" placeholder="Buscar rutinas o creadores…" value="${esc(filter)}" aria-label="Buscar en el Mercado"><select id="market-category" aria-label="Filtrar categoría">${cats.map(x=>'<option '+(x===category?'selected':'')+' value="'+esc(x)+'">'+esc(x)+'</option>').join('')}</select></div>
      <div id="market-listings" class="market-listings"></div>
      <article class="panel market-wallet-panel"><div class="panel-heading"><h3>Mi cartera</h3><span class="tag">1 crédito = 1 CUP</span></div>
        <div class="market-money-grid"><div><small>Saldo para compras</small><b>${money(wallet?.balance_credits)}</b></div><div><small>Ganancias retirables</small><b>${money(wallet?.earnings_available)}</b></div><div><small>Retiros pendientes</small><b>${money(wallet?.earnings_pending)}</b></div></div>
        <div class="market-forms">
          <form id="market-topup-form" class="form"><h4>Solicitar recarga</h4><p class="muted">En esta prueba, las recargas se verifican manualmente. No envíes dinero hasta recibir instrucciones oficiales de pago.</p><label>Importe (CUP)<input name="amount" type="number" min="1" max="100000" step="1" required></label><label>Canal<select name="method"><option value="enzona">EnZona</option><option value="transfermovil">Transfermóvil</option></select></label><label>Referencia de la operación<input name="reference" maxlength="120" required placeholder="Referencia o identificador"></label><button class="secondary" type="submit">Enviar solicitud de recarga</button></form>
          <form id="market-withdraw-form" class="form"><h4>Retirar ganancias</h4><p class="muted">Mínimo 50 CUP. El saldo se reserva mientras administración procesa la transferencia.</p><label>Importe (CUP)<input name="amount" type="number" min="50" max="100000" step="1" required></label><label>Banco<select name="bank"><option>BANDEC</option><option>BPA</option><option>BANMET</option><option>Otro</option></select></label><label>Titular de la cuenta<input name="account_name" maxlength="120" required></label><label>Número de cuenta<input name="account_number" maxlength="40" required></label><button class="secondary" type="submit">Solicitar retiro</button></form>
        </div>
      </article>
      ${creatorTools}
      <article class="panel"><h3>Movimientos recientes</h3><div id="market-ledger"></div></article>`;
    renderListings();
    renderMine();
    renderLedger();
    bindForms();
  }
  function renderListings() {
    const host = $('market-listings'); if (!host) return;
    const q = filter.trim().toLocaleLowerCase('es');
    const rows = listings.filter(x => (category === 'Todas' || x.category === category) &&
      (!q || (x.title+' '+x.description+' '+x.seller_name+' '+x.category).toLocaleLowerCase('es').includes(q)));
    host.innerHTML = rows.length ? rows.map(x => `
      <article class="market-card">
        <div class="market-card-top"><span class="tag">${esc(x.category)}</span><span class="market-level">${esc(x.difficulty)} · ${x.duration_weeks} sem.</span></div>
        <h3>${esc(x.title)}</h3><p>${esc(x.description || 'Programa de entrenamiento creado por la comunidad.')}</p>
        <div class="market-meta"><span>Por <b>${esc(x.seller_name)}</b></span><span>${Number(x.exercise_count||0)} ejercicios · ${Number(x.sales_count||0)} ventas</span></div>
        <div class="market-card-bottom"><strong>${Number(x.price_credits)===0?'Gratis':money(x.price_credits)}</strong>${x.seller_id===A().currentUser()?.id?'<span class="muted">Tu publicación</span>':'<button class="primary" data-market="buy" data-id="${x.id}">${Number(x.price_credits)===0?'Obtener gratis':'Comprar'}</button>'}</div>
      </article>`).join('') : '<div class="empty">No encontramos rutinas con esos filtros. Prueba otra búsqueda o vuelve más tarde.</div>';
  }
  function renderMine() {
    const host = $('market-mine'); if (!host) return;
    host.innerHTML = mine.length ? mine.map(x => `
      <div class="market-own-row"><div><b>${esc(x.title)}</b><small>${esc(x.category)} · ${money(x.price_credits)} · ${x.sales_count||0} ventas</small></div><span class="tag">${esc(x.status)}</span><button class="secondary" data-market="toggle-listing" data-id="${x.id}" data-status="${x.status==='published'?'paused':'published'}">${x.status==='published'?'Pausar':'Publicar'}</button></div>`).join('') : '<div class="empty">Todavía no has publicado ninguna rutina.</div>';
  }
  function renderLedger() {
    const host = $('market-ledger'); if (!host) return;
    host.innerHTML = ledger.length ? ledger.map(x => {
      const delta = Number(x.delta_balance||0)+Number(x.delta_available||0)+Number(x.delta_pending||0);
      return '<div class="market-ledger-row"><span>'+esc(x.note||x.kind)+'</span><b>'+ (delta>0?'+':'') + money(delta)+'</b><small>'+new Date(x.created_at).toLocaleDateString('es')+'</small></div>';
    }).join('') : '<p class="muted">Aquí aparecerán tus recargas, compras, ventas y retiros.</p>';
  }
  function bindForms() {
    $('market-search')?.addEventListener('input',e=>{filter=e.target.value;renderListings();});
    $('market-category')?.addEventListener('change',e=>{category=e.target.value;renderListings();});
    $('market-publish-form')?.addEventListener('submit',publish);
    $('market-topup-form')?.addEventListener('submit',requestTopup);
    $('market-withdraw-form')?.addEventListener('submit',requestWithdrawal);
  }
  async function publish(e) {
    e.preventDefault();
    const form = e.currentTarget, data = new FormData(form);
    const db = window.LUDEX_APP_DATA?.();
    const routine = db?.routines?.find(x=>String(x.id)===String(data.get('routine_id')));
    if (!routine) return say('Selecciona una rutina guardada en tu biblioteca.',true);
    if (!routine.items?.length) return say('La rutina debe contener al menos un ejercicio.',true);
    const all = window.LUDEX_EXERCISES?.() || [];
    const ids = new Set(routine.items.map(x=>String(x.ex)));
    const exerciseCatalog = all.filter(x=>ids.has(String(x.id)));
    try {
      const button=form.querySelector('button[type=submit]'); button.disabled=true; say('Publicando rutina…');
      const result=await api('/rest/v1/rpc/ludex_create_market_listing',{method:'POST',body:JSON.stringify({
        p_title:String(data.get('title')||'').trim(),p_description:String(data.get('description')||'').trim(),
        p_category:String(data.get('category')||'General'),p_difficulty:String(data.get('difficulty')||'Intermedio'),
        p_duration_weeks:Number(data.get('duration_weeks')),p_price_credits:Number(data.get('price_credits')),
        p_routine:routine,p_exercise_catalog:exerciseCatalog
      })});
      say('Rutina publicada correctamente. Ya aparece en el Mercado.');
      form.reset(); await loadData(); shell();
    } catch(err) { say(err.message||'No se pudo publicar la rutina.',true); }
    finally { const b=form.querySelector('button[type=submit]'); if(b)b.disabled=false; }
  }
  async function buy(id) {
    try {
      say('Procesando compra segura…');
      const result=await api('/rest/v1/rpc/ludex_purchase_routine',{method:'POST',body:JSON.stringify({p_listing_id:id})});
      const data=typeof result==='string'?JSON.parse(result):result;
      if (!data?.routine) throw new Error('La compra se registró, pero no se recibió el contenido. Actualiza el Mercado y consulta Mis compras.');
      const db=window.LUDEX_APP_DATA?.();
      if (!db) throw new Error('No se pudo acceder a tus rutinas locales.');
      const known=new Set((window.LUDEX_EXERCISES?.()||[]).map(x=>String(x.id)));
      (data.exercise_catalog||[]).forEach(ex=>{if(ex?.id&&!known.has(String(ex.id))){db.custom.push(ex);known.add(String(ex.id));}});
      const existing=db.routines.find(r=>r.marketPurchaseId===data.purchase_id||r.sourceListingId===id);
      if (!existing) {
        const routine=JSON.parse(JSON.stringify(data.routine));
        routine.id='market-'+data.purchase_id;
        routine.name=String(routine.name||data.title||'Rutina del Mercado').slice(0,80);
        routine.notes=(routine.notes?routine.notes+' · ':'')+'Adquirida en el Mercado LUDEX';
        routine.marketPurchaseId=data.purchase_id;
        routine.sourceListingId=id;
        db.routines.push(routine);
        if (!window.LUDEX_SAVE?.()) throw new Error('La compra se completó, pero no se pudo guardar la rutina en este dispositivo. La compra permanece en tu cuenta.');
      }
      say(data.already_owned?'Ya tenías esta rutina. Se verificó tu acceso.':'Compra completada. La rutina se añadió a Mis rutinas.');
      await loadData(); shell();
      if (!existing) window.LUDEX_SHOW_ROUTINE_TAB?.('mine');
    } catch(err) { say(err.message||'No se pudo completar la compra.',true); }
  }
  async function toggleListing(id,status) {
    try { await api('/rest/v1/rpc/ludex_set_market_listing_status',{method:'POST',body:JSON.stringify({p_listing_id:id,p_status:status})}); await loadData(); shell(); say(status==='paused'?'Publicación pausada.':'Publicación visible en el Mercado.'); }
    catch(err) { say(err.message||'No se pudo actualizar la publicación.',true); }
  }
  async function becomeCreator() {
    try { say('Activando perfil de creador…'); await api('/rest/v1/rpc/request_ludex_creator',{method:'POST',body:'{}'}); profile=await A().getProfile(); await render(); }
    catch(err) { say(err.message||'No se pudo activar el perfil de creador.',true); }
  }
  async function requestTopup(e) {
    e.preventDefault(); const form=e.currentTarget,d=new FormData(form);
    try { await api('/rest/v1/rpc/ludex_request_topup',{method:'POST',body:JSON.stringify({p_amount:Number(d.get('amount')),p_method:d.get('method'),p_reference:d.get('reference')})}); say('Solicitud enviada. La recarga se acreditará cuando administración confirme el pago.'); form.reset(); await loadData(); shell(); }
    catch(err) { say(err.message||'No se pudo enviar la solicitud.',true); }
  }
  async function requestWithdrawal(e) {
    e.preventDefault(); const form=e.currentTarget,d=new FormData(form);
    try { await api('/rest/v1/rpc/ludex_request_withdrawal',{method:'POST',body:JSON.stringify({p_amount:Number(d.get('amount')),p_bank:d.get('bank'),p_account_name:d.get('account_name'),p_account_number:d.get('account_number')})}); say('Solicitud de retiro enviada. El importe quedó reservado mientras se procesa.'); form.reset(); await loadData(); shell(); }
    catch(err) { say(err.message||'No se pudo solicitar el retiro.',true); }
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-market]'); if(!b)return;
    const action=b.dataset.market;
    if(action==='login')login();
    if(action==='become-creator')becomeCreator();
    if(action==='buy')buy(b.dataset.id);
    if(action==='toggle-listing')toggleListing(b.dataset.id,b.dataset.status);
  });
  async function render() {
    if (loading) return;
    loading=true;
    try {
      const user=A()?.currentUser?.();
      if(!user){showSignIn();return;}
      profile=await A().getProfile();
      if(!profile){root.innerHTML='<div class="empty">Tu perfil todavía se está creando. Espera unos segundos y vuelve a abrir el Mercado.</div>';return;}
      await loadData(); shell();
    } catch(err) {
      root.innerHTML='<article class="panel"><h3>No se pudo cargar el Mercado</h3><p class="muted">'+esc(err.message||'Error de conexión')+'</p><button class="secondary" data-market="retry">Reintentar</button></article>';
    } finally { loading=false; }
  }
  root.addEventListener('click',e=>{const b=e.target.closest('[data-market="retry"]');if(b)render();});
  window.LUDEX_MARKET={render};
})();