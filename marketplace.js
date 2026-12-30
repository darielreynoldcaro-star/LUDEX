/* LUDEX 0.9.5 · Mercado, cartera CUP y publicaciones de creadores. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = $('market-root');
  if (!root) return;
  const A = () => window.LUDEX_ACCOUNT;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const credits = value => Number(value || 0).toLocaleString('es') + ' créditos';
  const money = value => Number(value || 0).toLocaleString('es') + ' CUP';
  const api = (path, options = {}) => A().request(path, options);
  let listings = [], myData = {}, profile = null, filter = '', category = 'Todos', sort = 'newest';
  let message = '', loading = false;
  const user = () => A()?.currentUser?.() || null;
  const say = (text, bad = false) => {
    message = text;
    const el = $('market-message');
    if (el) { el.textContent = text; el.classList.toggle('bad', !!bad); }
  };
  async function loadData() {
    const [publicRows, accountData] = await Promise.all([
      api('/rest/v1/rpc/ludex_market_browse', { method: 'POST', body: JSON.stringify({ p_search: '', p_category: 'Todos', p_sort: 'newest' }) }),
      user() ? api('/rest/v1/rpc/ludex_my_marketplace_data', { method: 'POST', body: '{}' }) : Promise.resolve(null)
    ]);
    listings = Array.isArray(publicRows) ? publicRows : [];
    myData = accountData || {};
  }
  function marketHeader() {
    const u = user();
    const wallet = myData || {};
    return `
      <div class="market-head">
        <div><p class="eyebrow">LUDEX · ARENA DE CREADORES</p><h2>Mercado de rutinas</h2><p class="muted">Descubre programas de entrenamiento creados por la comunidad.</p></div>
        ${u ? `<div class="market-wallet"><small>MI CARTERA</small><strong>${money(wallet.balance_credits)}</strong><span>Saldo para compras</span><span>Ganancias disponibles: ${money(wallet.earnings_available)}</span></div>` : '<div class="market-wallet"><small>COMUNIDAD LUDEX</small><strong>Entrena y comparte</strong><span>Inicia sesión para comprar o publicar.</span></div>'}
      </div>
      <p id="market-message" class="muted" aria-live="polite">${esc(message)}</p>
      <div class="market-tools"><input id="market-search" type="search" maxlength="80" placeholder="Buscar rutinas o creadores…" value="${esc(filter)}" aria-label="Buscar en el Mercado"><select id="market-category" aria-label="Filtrar categoría"><option value="Todos">Todas las categorías</option>${['Fuerza','Hipertrofia','Pérdida de grasa','Resistencia','Principiantes','Movilidad','General'].map(x=>'<option value="'+esc(x)+'" '+(category===x?'selected':'')+'>'+esc(x)+'</option>').join('')}</select><select id="market-sort" aria-label="Ordenar"><option value="newest" ${sort==='newest'?'selected':''}>Más recientes</option><option value="popular" ${sort==='popular'?'selected':''}>Más vendidas</option><option value="price_asc" ${sort==='price_asc'?'selected':''}>Menor precio</option></select></div>
      <div id="market-listings" class="market-listings"></div>`;
  }
  function sellerPanel() {
    const routines = window.LUDEX_APP_DATA?.()?.routines || [];
    return `
      <article class="panel"><h3>Mis publicaciones</h3><p class="muted">Publica tus programas, controla su visibilidad y consulta las ventas.</p><div id="market-mine"></div>
        ${routines.length?'': '<p class="muted">Primero crea y guarda una rutina en «Mis rutinas» para poder publicarla.</p>'}
        <details class="market-publish"><summary>＋ Publicar una rutina</summary>
          <form id="market-publish-form" class="form">
            <label>Rutina de mi biblioteca<select name="routine_id" required><option value="">Selecciona una rutina</option>${routines.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.name)+'</option>').join('')}</select></label>
            <label>Título comercial<input name="title" maxlength="80" required placeholder="Ej. Fuerza e hipertrofia · 8 semanas"></label>
            <label>Descripción<textarea name="description" maxlength="1200" rows="3" placeholder="Explica para quién es el programa y qué objetivo persigue."></textarea></label>
            <div class="two-col"><label>Categoría<select name="category"><option>Fuerza</option><option>Hipertrofia</option><option>Pérdida de grasa</option><option>Resistencia</option><option>Principiantes</option><option>Movilidad</option><option>General</option></select></label>
            <label>Nivel<select name="difficulty"><option>Principiante</option><option selected>Intermedio</option><option>Avanzado</option></select></label>
            <label>Duración (semanas)<input name="duration_weeks" type="number" min="1" max="52" value="4" required></label>
            <label>Precio (CUP)<input name="price_credits" type="number" min="0" max="100000" value="0" required><small>0 = gratuita · 1 crédito = 1 CUP</small></label></div>
            <button class="primary" type="submit">Publicar en el Mercado</button>
          </form>
        </details>
      </article>`;
  }
  function walletPanel() {
    const wallet=myData||{};
    const topups=Array.isArray(wallet.topups)?wallet.topups:[];
    const withdrawals=Array.isArray(wallet.withdrawals)?wallet.withdrawals:[];
    return `
      <article class="panel market-wallet-panel"><div class="panel-heading"><h3>Mi cartera</h3><span class="tag">1 crédito = 1 CUP</span></div>
        <div class="market-money-grid"><div><small>Saldo para compras</small><b>${money(wallet.balance_credits)}</b></div><div><small>Ganancias disponibles</small><b>${money(wallet.earnings_available)}</b></div><div><small>Ganancias en retiro</small><b>${money(wallet.earnings_pending)}</b></div></div>
        <div class="market-forms">
          <form id="market-topup-form" class="form"><h4>Solicitar recarga</h4><p class="muted">En esta fase, las recargas se verifican manualmente. No transfieras dinero hasta recibir instrucciones oficiales de pago.</p><label>Importe (CUP)<input name="amount" type="number" min="1" max="100000" step="1" required></label><label>Canal<select name="method"><option value="enzona">EnZona</option><option value="transfermovil">Transfermóvil</option></select></label><label>Referencia de la operación<input name="reference" maxlength="120" required placeholder="Referencia o identificador"></label><button class="secondary" type="submit">Enviar solicitud</button></form>
          ${['creator','admin'].includes(profile?.role) ? `<form id="market-withdraw-form" class="form"><h4>Retirar ganancias</h4><p class="muted">Mínimo 50 CUP. El saldo queda reservado mientras administración procesa el retiro.</p><label>Importe (CUP)<input name="amount" type="number" min="50" max="100000" step="1" required></label><label>Banco<select name="bank"><option>BANDEC</option><option>BPA</option><option>BANMET</option><option>Otro</option></select></label><label>Titular de la cuenta<input name="account_name" maxlength="120" required></label><label>Número de cuenta<input name="account_number" maxlength="40" required></label><button class="secondary" type="submit">Solicitar retiro</button></form>` : '<div class="market-gate"><h4>¿Quieres vender tus rutinas?</h4><p class="muted">Solicita el perfil de creador para publicar programas y retirar tus ganancias.</p><button class="secondary" data-market="become-creator">Activar perfil de creador</button></div>'}
        </div>
        ${topups.length||withdrawals.length ? '<h4>Solicitudes recientes</h4>'+topups.slice(0,4).map(x=>'<div class="market-ledger-row"><span>Recarga · '+esc(x.method)+'</span><b>'+money(x.amount_credits)+'</b><small>'+esc(x.status)+' · '+new Date(x.created_at).toLocaleDateString('es')+'</small></div>').join('')+withdrawals.slice(0,4).map(x=>'<div class="market-ledger-row"><span>Retiro bancario</span><b>'+money(x.amount_credits)+'</b><small>'+esc(x.status)+' · '+new Date(x.created_at).toLocaleDateString('es')+'</small></div>').join('') : ''}
      </article>`;
  }
  function purchasesPanel() {
    const purchases=Array.isArray(myData.purchases)?myData.purchases:[];
    return `<article class="panel"><h3>Mis compras</h3><div id="market-purchases">${purchases.length?purchases.map(x=>'<div class="market-own-row"><div><b>'+esc(x.title)+'</b><small>'+esc(x.seller_name)+' · '+money(x.price_credits)+'</small></div><span class="tag">Adquirida</span><button class="secondary" data-market="restore-purchase" data-id="'+esc(x.listing_id)+'">Añadir rutina</button></div>').join(''):'<p class="muted">Todavía no has adquirido rutinas del Mercado.</p>'}</div></article>`;
  }
  function renderShell() {
    const isCreator=['creator','admin'].includes(profile?.role);
    root.innerHTML=marketHeader()+(
      user() ? walletPanel() : '<article class="panel market-gate"><h3>Únete a la comunidad</h3><p class="muted">Puedes explorar el Mercado sin iniciar sesión. Para comprar o publicar necesitas una cuenta LUDEX.</p><button class="secondary" data-market="login">Iniciar sesión o crear cuenta</button></article>'
    )+(isCreator?sellerPanel():'')+(user()?purchasesPanel():'')+(user()?'<article class="panel"><h3>Movimientos recientes</h3><div id="market-ledger"></div></article>':'');
    renderListings();
    if(isCreator)renderMine();
    if(user())renderLedger();
    bindForms();
  }
  function renderListings() {
    const host=$('market-listings'); if(!host)return;
    const q=filter.trim().toLocaleLowerCase('es');
    const ownIds=new Set((myData.listings||[]).map(x=>x.id));
    const boughtIds=new Set((myData.purchases||[]).map(x=>x.listing_id));
    const rows=listings.filter(x=>(category==='Todos'||x.category===category)&&(!q||(x.title+' '+x.description+' '+x.seller_name+' '+x.category).toLocaleLowerCase('es').includes(q)));
    host.innerHTML=rows.length?rows.map(x=>{
      const own=ownIds.has(x.id),owned=boughtIds.has(x.id);
      const preview=(x.preview_exercises||[]).slice(0,4).map(esc).join(' · ');
      const action=own?'<span class="muted">Tu publicación</span>':owned?'<span class="tag">Adquirida</span>':`<button class="primary" data-market="buy" data-id="${esc(x.id)}">${Number(x.price_credits)===0?'Obtener gratis':'Comprar'}</button>`;
      return `<article class="market-card">
        <div class="market-card-top"><span class="tag">${esc(x.category)}</span><span class="market-level">${esc(x.difficulty)} · ${x.duration_weeks} sem.</span></div>
        <h3>${esc(x.title)}</h3><p>${esc(x.description||'Programa de entrenamiento creado por la comunidad.')}</p>
        ${preview?'<p class="market-level">Incluye: '+preview+'</p>':''}
        <div class="market-meta"><span>Por <b>${esc(x.seller_name)}</b></span><span>${Number(x.sales_count||0)} ventas</span></div>
        <div class="market-card-bottom"><strong>${Number(x.price_credits)===0?'Gratis':money(x.price_credits)}</strong>${action}</div>
      </article>`;
    }).join(''):'<div class="empty">No encontramos rutinas con esos filtros. Prueba otra búsqueda o vuelve más tarde.</div>';
  }
  function renderMine() {
    const host=$('market-mine'); if(!host)return;
    const rows=myData.listings||[];
    host.innerHTML=rows.length?rows.map(x=>`<div class="market-own-row"><div><b>${esc(x.title)}</b><small>${esc(x.category)} · ${money(x.price_credits)} · ${x.sales_count||0} ventas</small></div><span class="tag">${esc(x.status)}</span>${x.status==='removed'?'<span class="muted">Retirada por administración</span>':`<button class="secondary" data-market="toggle-listing" data-id="${x.id}" data-status="${x.status==='published'?'paused':'published'}">${x.status==='published'?'Pausar':'Publicar'}</button>`}</div>`).join(''):'<div class="empty">Todavía no has publicado ninguna rutina.</div>';
  }
  function renderLedger() {
    const host=$('market-ledger'); if(!host)return;
    const rows=myData.ledger||[];
    host.innerHTML=rows.length?rows.map(x=>{
      const delta=Number(x.delta_balance||0),available=Number(x.delta_available||0),pending=Number(x.delta_pending||0);
      const amount=x.kind==='withdrawal_requested'?available:x.kind==='withdrawal_paid'?pending:delta+available+pending;
      return '<div class="market-ledger-row"><span>'+esc(x.note||x.kind)+'</span><b>'+((amount>0)?'+':'')+money(amount)+'</b><small>'+new Date(x.created_at).toLocaleDateString('es')+(pending&&x.kind!=='withdrawal_paid'?' · Pendiente '+money(pending):'')+'</small></div>';
    }).join(''):'<p class="muted">Aquí aparecerán tus recargas, compras, ventas y retiros.</p>';
  }
  function bindForms() {
    $('market-search')?.addEventListener('input',e=>{filter=e.target.value;renderListings();});
    $('market-category')?.addEventListener('change',e=>{category=e.target.value;renderListings();});
    $('market-sort')?.addEventListener('change',e=>{sort=e.target.value;refreshBrowse();});
    $('market-publish-form')?.addEventListener('submit',publish);
    $('market-topup-form')?.addEventListener('submit',requestTopup);
    $('market-withdraw-form')?.addEventListener('submit',requestWithdrawal);
  }
  async function refreshBrowse() {
    try {
      const rows=await api('/rest/v1/rpc/ludex_market_browse',{method:'POST',body:JSON.stringify({p_search:filter,p_category:category,p_sort:sort})});
      listings=Array.isArray(rows)?rows:[];renderListings();
    } catch(err){say(err.message||'No se pudo actualizar el catálogo.',true);}
  }
  async function publish(e) {
    e.preventDefault();
    const form=e.currentTarget;
    if(form.dataset.busy==='true')return;
    const data=new FormData(form),db=window.LUDEX_APP_DATA?.();
    if(!user())return say('Inicia sesión para publicar una rutina.',true);
    if(!['creator','admin'].includes(profile?.role)) {
      say('Tu cuenta todavía no tiene el perfil de creador. Actívalo en Mi cartera y vuelve a intentarlo.',true);
      return;
    }
    const title=String(data.get('title')||'').trim();
    if(title.length<3||title.length>80)return say('El título debe tener entre 3 y 80 caracteres.',true);
    const duration=Number(data.get('duration_weeks')),price=Number(data.get('price_credits'));
    if(!Number.isInteger(duration)||duration<1||duration>52)return say('La duración debe estar entre 1 y 52 semanas.',true);
    if(!Number.isInteger(price)||price<0||price>100000)return say('Introduce un precio válido entre 0 y 100 000 CUP.',true);
    const routine=db?.routines?.find(x=>String(x.id)===String(data.get('routine_id')));
    if(!routine)return say('Selecciona una rutina guardada en tu biblioteca.',true);
    if(!Array.isArray(routine.items)||routine.items.length<1||routine.items.length>80)return say('La rutina debe contener entre 1 y 80 ejercicios.',true);
    const all=window.LUDEX_EXERCISES?.()||[];
    const ids=new Set(routine.items.map(x=>String(x.ex)));
    const exerciseCatalog=all.filter(x=>ids.has(String(x.id)));
    if(!exerciseCatalog.length)return say('No se pudo identificar el catálogo de ejercicios de esta rutina. Abre la rutina, guárdala de nuevo e inténtalo otra vez.',true);
    const button=form.querySelector('button[type=submit]');
    form.dataset.busy='true';
    if(button)button.disabled=true;
    say('Publicando rutina…');
    let listingId=null;
    try{
      listingId=await api('/rest/v1/rpc/ludex_create_market_listing',{method:'POST',body:JSON.stringify({
        p_title:title,p_description:String(data.get('description')||'').trim(),
        p_category:String(data.get('category')||'General'),p_difficulty:String(data.get('difficulty')||'Intermedio'),
        p_duration_weeks:duration,p_price_credits:price,
        p_routine:routine,p_exercise_catalog:exerciseCatalog
      })});
    }catch(err){
      say(err.message||'El servidor no pudo publicar la rutina.',true);
      form.dataset.busy='false';
      if(button)button.disabled=false;
      return;
    }
    // La publicación ya fue confirmada por el servidor. Un fallo al refrescar
    // el catálogo no debe presentarse como si la creación hubiera fallado.
    form.reset();
    try{
      await loadData();
      renderShell();
      say('Rutina publicada correctamente. Ya aparece en el Mercado.');
    }catch(err){
      say('La rutina fue publicada, pero no se pudo actualizar el catálogo. Pulsa Reintentar para cargarlo.',true);
    }finally{
      form.dataset.busy='false';
      if(button)button.disabled=false;
    }
  }
  function importPurchasedRoutine(data,id) {
    const db=window.LUDEX_APP_DATA?.();
    if(!db)throw new Error('No se pudo acceder a tus rutinas locales.');
    const existing=db.routines.find(r=>r.marketPurchaseId===data.purchase_id||r.sourceListingId===id);
    if(existing)return false;
    const known=window.LUDEX_EXERCISES?.()||[];
    const catalog=Array.isArray(data.exercise_catalog)?data.exercise_catalog:[];
    const remap={};
    catalog.forEach(ex=>{
      if(!ex?.id)return;
      const same=known.find(x=>String(x.id)===String(ex.id));
      if(same&&same.name===ex.name){remap[ex.id]=same.id;return;}
      if(same){
        const nextId='c-market-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
        db.custom.push({...ex,id:nextId,custom:1});remap[ex.id]=nextId;
      }else{
        db.custom.push({...ex,custom:1});remap[ex.id]=ex.id;
      }
    });
    const routine=JSON.parse(JSON.stringify(data.routine));
    routine.items=(routine.items||[]).map(item=>({...item,ex:remap[item.ex]||item.ex}));
    routine.id='market-'+data.purchase_id;
    routine.name=String(routine.name||data.title||'Rutina del Mercado').slice(0,80);
    routine.notes=(routine.notes?routine.notes+' · ':'')+'Adquirida en el Mercado LUDEX';
    routine.marketPurchaseId=data.purchase_id;routine.sourceListingId=id;
    db.routines.push(routine);
    if(!window.LUDEX_SAVE?.())throw new Error('La compra quedó registrada en tu cuenta, pero no se pudo guardar la rutina localmente. Abre el Mercado de nuevo para recuperarla.');
    return true;
  }
  async function buy(id) {
    if(!user()){say('Inicia sesión para comprar o descargar rutinas.',true);return;}
    const listing=listings.find(x=>x.id===id);
    const alreadyOwned=(myData.purchases||[]).some(x=>x.listing_id===id);
    if(listing&&!alreadyOwned&&!confirm(Number(listing.price_credits)===0?'¿Añadir esta rutina gratuita a tu biblioteca?':'¿Comprar "'+listing.title+'" por '+money(listing.price_credits)+'? El 80% corresponde al creador y el 20% a LUDEX.'))return;
    try{
      say(alreadyOwned?'Recuperando la rutina adquirida…':'Procesando compra segura…');
      const data=await api('/rest/v1/rpc/ludex_purchase_routine',{method:'POST',body:JSON.stringify({p_listing_id:id})});
      if(!data?.routine)throw new Error('No se recibió el contenido de la rutina. Actualiza el Mercado y revisa Mis compras.');
      const added=importPurchasedRoutine(data,id);
      say(data.already_owned?'Ya tenías esta rutina. Se verificó tu acceso.':(added?'Compra completada. La rutina se añadió a Mis rutinas.':'La rutina ya estaba en tu biblioteca.'));
      await loadData();renderShell();
      if(added)window.LUDEX_SHOW_ROUTINE_TAB?.('mine');
    }catch(err){
      const msg=err.message||'No se pudo completar la compra.';
      say(msg.includes('SALDO_INSUFICIENTE')?'Saldo insuficiente. Solicita una recarga o pide créditos de prueba a administración.':msg,true);
    }
  }
  async function restorePurchase(listingId) {
    const purchase=(myData.purchases||[]).find(x=>x.listing_id===listingId);
    if(!purchase)return;
    await buy(listingId);
  }
  async function toggleListing(id,status) {
    try{await api('/rest/v1/rpc/ludex_set_market_listing_status',{method:'POST',body:JSON.stringify({p_listing_id:id,p_status:status})});await loadData();renderShell();say(status==='paused'?'Publicación pausada.':'Publicación visible en el Mercado.');}
    catch(err){say(err.message||'No se pudo actualizar la publicación.',true);}
  }
  async function becomeCreator() {
    try{
      say('Activando perfil de creador…');
      await api('/rest/v1/rpc/request_ludex_creator',{method:'POST',body:'{}'});
      profile=await A().getProfile();
      if(!['creator','admin'].includes(profile?.role)) throw new Error('El servidor no confirmó el perfil de creador. Vuelve a iniciar sesión o inténtalo de nuevo.');
      await render();
      say('Perfil de creador activado. Ya puedes publicar tus rutinas.');
    } catch(err){say(err.message||'No se pudo activar el perfil de creador.',true);}
  }
  async function requestTopup(e) {
    e.preventDefault();const form=e.currentTarget,d=new FormData(form);
    try{await api('/rest/v1/rpc/ludex_request_topup',{method:'POST',body:JSON.stringify({p_amount:Number(d.get('amount')),p_method:d.get('method'),p_reference:d.get('reference')})});say('Solicitud enviada. El saldo se acreditará cuando administración confirme la operación.');form.reset();await loadData();renderShell();}
    catch(err){say(err.message||'No se pudo enviar la solicitud.',true);}
  }
  async function requestWithdrawal(e) {
    e.preventDefault();const form=e.currentTarget,d=new FormData(form);
    try{await api('/rest/v1/rpc/ludex_request_withdrawal',{method:'POST',body:JSON.stringify({p_amount:Number(d.get('amount')),p_bank:d.get('bank'),p_account_name:d.get('account_name'),p_account_number:d.get('account_number')})});say('Solicitud de retiro enviada. El importe quedó reservado.');form.reset();await loadData();renderShell();}
    catch(err){say(err.message||'No se pudo solicitar el retiro.',true);}
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-market]');if(!b)return;
    const action=b.dataset.market;
    if(action==='login')document.querySelector('[data-view="settings"]')?.click();
    if(action==='become-creator')becomeCreator();
    if(action==='buy')buy(b.dataset.id);
    if(action==='toggle-listing')toggleListing(b.dataset.id,b.dataset.status);
    if(action==='restore-purchase')restorePurchase(b.dataset.id);
  });
  function renderMarketLoading() {
    root.setAttribute('aria-busy','true');
    root.innerHTML='<div class="market-skeleton" aria-label="Cargando Mercado"><div class="skeleton-block skeleton-title"></div><div class="skeleton-block skeleton-line"></div><div class="skeleton-block skeleton-wallet"></div><div class="skeleton-block skeleton-card"></div><div class="skeleton-block skeleton-card"></div></div>';
  }
  async function render() {
    if(loading)return;loading=true;renderMarketLoading();
    try{
      const u=user();
      profile=u?await A().getProfile():null;
      await loadData();
      renderShell();
    }catch(err){
      root.innerHTML='<article class="panel" role="alert"><h3>No se pudo cargar el Mercado</h3><p class="muted">'+esc(err.message||'Error de conexión')+'</p><button class="secondary" data-market="retry">Reintentar</button></article>';
    }finally{loading=false;root.setAttribute('aria-busy','false');}
  }
  root.addEventListener('click',e=>{if(e.target.closest('[data-market="retry"]'))render();});
  window.LUDEX_MARKET={render};
})();