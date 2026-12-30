/* LUDEX Coach Studio · programas multisemana, invitaciones, asignaciones y seguimiento. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const root = $('rt-coach');
  if (!root) return;
  const A = () => window.LUDEX_ACCOUNT;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const api = (path, options = {}) => A().request(path, options);
  const uid = () => A()?.currentUser?.()?.id || null;
  let programs = [], clients = [], invites = [], coachAssignments = [], myAssignments = [], coachProgress = [], busy = false;
  const feedback = (message, bad = false) => {
    const el = $('coach-feedback');
    if (el) { el.textContent = message || ''; el.classList.toggle('bad', !!bad); }
  };
  const localRoutines = () => {
    try { return JSON.parse(localStorage.getItem('ludex_v020_data') || '{}').routines || []; }
    catch (_) { return []; }
  };
  const selectedRoutines = () => {
    const ids = [...$('coach-program-routines').querySelectorAll('input:checked')].map(o => o.value);
    return localRoutines().filter(r => ids.includes(String(r.id)));
  };
  const post = (path, body) => api(path, { method:'POST', headers:{ Prefer:'return=representation' }, body:JSON.stringify(body) });
  function fillRoutineOptions() {
    const list = localRoutines();
    $('coach-program-routines').innerHTML = list.map(r => '<label class="coach-routine-choice"><input type="checkbox" value="'+esc(r.id)+'"><span><b>'+esc(r.name)+'</b><small>'+(r.items?.length || 0)+' ejercicios</small></span></label>').join('') || '<p class="muted">No tienes rutinas guardadas todavía.</p>';
  }
  function paintPrograms() {
    $('coach-program-list')?.remove();
    const host = $('coach-program-panel');
    const node = document.createElement('div'); node.id = 'coach-program-list'; node.className = 'stack';
    node.innerHTML = programs.map(p => '<article class="item"><div class="ihead"><h3>'+esc(p.title)+'</h3><span class="tag">'+esc(p.status)+'</span></div><p>'+esc(p.discipline)+' · '+esc(p.difficulty)+' · '+p.duration_weeks+' semanas · v'+p.version+'</p><p class="muted">'+esc(p.description || '')+'</p><small class="muted">'+((p.program_data?.weeks || []).reduce((n,w)=>n+(w.sessions?.length||0),0))+' sesiones planificadas</small></article>').join('') || '<p class="muted">Todavía no has creado programas.</p>';
    host.appendChild(node);
  }
  function paintClients() {
    $('coach-clients').innerHTML = clients.map(c => '<article class="item"><div class="ihead"><b>Cliente · '+esc(c.client_id.slice(0,8))+'…</b><span class="tag">'+esc(c.status)+'</span></div><small class="muted">Vinculado '+new Date(c.created_at).toLocaleDateString('es')+'</small></article>').join('') || '<p class="muted">Aún no tienes clientes vinculados. Crea una invitación y comparte el código.</p>';
    $('coach-invites').innerHTML = invites.filter(i => !i.redeemed_by).map(i => '<article class="item"><b>Código de invitación</b><p class="coach-code">'+esc(i.code)+'</p><small class="muted">Expira: '+new Date(i.expires_at).toLocaleString('es')+'</small><button class="secondary" data-copy-invite="'+esc(i.code)+'">Copiar código</button></article>').join('') || '<p class="muted">No tienes invitaciones pendientes.</p>';
    $('coach-assign-client').innerHTML = clients.filter(c=>c.status==='active').map(c=>'<option value="'+esc(c.client_id)+'">'+esc(c.client_id.slice(0,8))+'…</option>').join('') || '<option value="">Primero vincula un cliente</option>';
  }
  function paintAssignments() {
    $('coach-assign-program').innerHTML = programs.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.title)+'</option>').join('') || '<option value="">Primero crea un programa</option>';
    $('coach-assignments').innerHTML = coachAssignments.map(a=>'<article class="item"><b>'+esc(a.program_snapshot?.title || 'Programa asignado')+'</b><p class="muted">Cliente '+esc(a.client_id.slice(0,8))+'… · '+esc(a.status)+' · desde '+esc(a.start_date)+'</p></article>').join('') || '<p class="muted">Todavía no has asignado programas.</p>';
    $('coach-my-assignments').innerHTML = myAssignments.map(a=>'<article class="item"><h3>'+esc(a.program_snapshot?.title || 'Programa de entrenador')+'</h3><p>'+esc(a.program_snapshot?.description || '')+'</p><p class="muted">'+esc(a.start_date)+' · '+esc(a.status)+'</p><button class="primary" data-complete="'+esc(a.id)+'">Registrar sesión completada</button></article>').join('') || '<p class="muted">No tienes programas asignados por un entrenador.</p>';
  }
  function paintProgress() {
    $('coach-progress').innerHTML = coachProgress.map(p=>'<article class="item"><b>Sesión completada · '+esc(p.session_date)+'</b><p class="muted">Cliente '+esc(p.client_id.slice(0,8))+'… · '+esc(p.status)+'</p></article>').join('') || (coachAssignments.length ? '<p class="muted">Aún no hay sesiones registradas por tus clientes.</p>' : '<p class="muted">Vincula clientes y asígnales programas para empezar a recibir su progreso.</p>');
  }
  async function render() {
    if (!A() || !uid()) { feedback('Inicia sesión en tu cuenta LUDEX para utilizar el Estudio.'); $('coach-program-panel').hidden = true; $('coach-assignment-panel').hidden = true; return; }
    try {
      const profile = await A().getProfile();
      const isCoach = ['creator','admin'].includes(profile?.role);
      $('coach-program-panel').hidden = !isCoach;
      $('coach-assignment-panel').hidden = !isCoach;
      $('coach-invite-create').hidden = !isCoach;
      $('coach-invites').hidden = !isCoach;
      $('coach-clients').hidden = !isCoach;
      fillRoutineOptions();
      if (isCoach) {
        const id = encodeURIComponent(uid());
        [programs,clients,invites,coachAssignments] = await Promise.all([
          api('/rest/v1/ludex_coach_programs?select=*&coach_id=eq.'+id+'&order=created_at.desc'),
          api('/rest/v1/ludex_coach_clients?select=id,client_id,status,created_at&coach_id=eq.'+id+'&order=created_at.desc'),
          api('/rest/v1/ludex_coach_invites?select=id,code,expires_at,redeemed_by&coach_id=eq.'+id+'&order=created_at.desc'),
          api('/rest/v1/ludex_coach_assignments?select=id,client_id,program_snapshot,start_date,status&coach_id=eq.'+id+'&order=created_at.desc'),
          api('/rest/v1/ludex_coach_progress?select=id,client_id,session_date,status&coach_id=eq.'+id+'&order=created_at.desc')
        ]).then(rows=>{ coachProgress = rows[4] || []; return rows.slice(0,4); });
      } else { programs=[]; clients=[]; invites=[]; coachAssignments=[]; coachProgress=[]; }
      myAssignments = await api('/rest/v1/ludex_coach_assignments?select=id,coach_id,program_snapshot,start_date,status&client_id=eq.'+encodeURIComponent(uid())+'&order=created_at.desc');
      paintPrograms(); paintClients(); paintAssignments(); paintProgress();
      feedback(isCoach ? 'Estudio activo · tus programas y clientes se guardan en tu cuenta.' : 'Puedes aceptar una invitación de entrenador y consultar tus programas asignados.');
    } catch (error) { feedback(error.message || 'No se pudo cargar el Estudio.', true); }
  }
  $('coach-program-create').onclick = async () => {
    if (busy) return;
    const title = $('coach-program-title').value.trim(), selected = selectedRoutines();
    if (title.length < 3) return feedback('El programa necesita un nombre de al menos 3 caracteres.', true);
    if (!selected.length) return feedback('Selecciona al menos una rutina para construir el programa.', true);
    const weeks = Math.max(1,Math.min(52,+$('coach-program-weeks').value||4));
    const program_data = { schema_version:1, weeks:Array.from({length:weeks},(_,i)=>({week:i+1,sessions:selected.map((routine,j)=>({day_index:j%7,routine:JSON.parse(JSON.stringify(routine))}))})) };
    busy=true;
    try {
      await post('/rest/v1/ludex_coach_programs',{coach_id:uid(),title,description:$('coach-program-description').value.trim(),discipline:$('coach-program-discipline').value.trim()||'Fuerza',difficulty:$('coach-program-level').value,duration_weeks:weeks,program_data,status:'draft'});
      $('coach-program-title').value=''; $('coach-program-description').value='';
      feedback('Programa guardado. Se creó una planificación semanal repetible y editable.');
      await render();
    } catch(error) { feedback(error.message || 'No se pudo guardar el programa.',true); }
    finally { busy=false; }
  };
  $('coach-invite-create').onclick = async () => {
    try {
      const rows = await post('/rest/v1/ludex_coach_invites',{coach_id:uid()});
      feedback('Invitación creada. Comparte el código con tu cliente.');
      await render();
      const code = rows?.[0]?.code;
      if (code) { try { await navigator.clipboard.writeText(code); feedback('Invitación creada y código copiado.'); } catch (_) {} }
    } catch(error) { feedback(error.message || 'No se pudo crear la invitación.',true); }
  };
  $('coach-redeem-form').onsubmit = async e => {
    e.preventDefault();
    const code=$('coach-redeem-code').value.trim();
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(code)) return feedback('Introduce un código de invitación válido.',true);
    try {
      await api('/rest/v1/rpc/redeem_ludex_coach_invite',{method:'POST',body:JSON.stringify({p_code:code})});
      $('coach-redeem-code').value='';
      feedback('Cuenta vinculada correctamente con el entrenador.');
      await render();
    } catch(error) { feedback(error.message || 'No se pudo aceptar la invitación.',true); }
  };
  $('coach-assign-create').onclick = async () => {
    const client=$('coach-assign-client').value, program=programs.find(p=>p.id===$('coach-assign-program').value);
    if(!client || !program) return feedback('Selecciona un cliente y un programa.',true);
    try {
      await post('/rest/v1/ludex_coach_assignments',{coach_id:uid(),client_id:client,program_id:program.id,program_snapshot:JSON.parse(JSON.stringify(program)),start_date:new Date().toISOString().slice(0,10),status:'active'});
      feedback('Programa asignado. El cliente recibirá una copia independiente de la versión actual.');
      await render();
    } catch(error) { feedback(error.message || 'No se pudo asignar el programa.',true); }
  };
  root.addEventListener('click',async e=>{
    const copy=e.target.closest('[data-copy-invite]');
    if(copy){try{await navigator.clipboard.writeText(copy.dataset.copyInvite);feedback('Código copiado.');}catch(_){prompt('Copia este código:',copy.dataset.copyInvite);}return;}
    const done=e.target.closest('[data-complete]');
    if(done){
      const assignment=myAssignments.find(a=>a.id===done.dataset.complete);
      if(!assignment)return;
      try{
        await post('/rest/v1/ludex_coach_progress',{assignment_id:assignment.id,coach_id:assignment.coach_id,client_id:uid(),session_date:new Date().toISOString().slice(0,10),status:'completed',result_data:{source:'ludex_coach_studio'},client_note:''});
        feedback('Sesión registrada.'); await render();
      }catch(error){feedback(error.message||'No se pudo registrar la sesión.',true);}
    }
  });
  window.LUDEX_COACH={render};
})();