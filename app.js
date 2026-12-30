const $ = (id) => document.getElementById(id),
  KEY = "ludex_v020_data",
  VER = "0.9.12",
  LB = 2.20462;
const G = [
  "Pecho",
  "Espalda",
  "Hombros",
  "Bíceps",
  "Tríceps",
  "Antebrazos",
  "Abdomen",
  "Cuádriceps",
  "Isquiotibiales",
  "Glúteos",
  "Gemelos",
  "Cuerpo completo",
  "Cardio",
  "Movilidad",
];
const EQ = [
  "Barra",
  "Mancuernas",
  "Máquina",
  "Polea",
  "Banda",
  "Peso corporal",
  "Kettlebell",
  "Barra hexagonal",
  "Landmine",
  "Anillas",
  "Paralelas",
  "Barra dominadas",
  "Cajón",
  "Comba",
  "Cuerdas",
  "Trineo",
  "Saco",
  "Balón medicinal",
  "Remo ergómetro",
  "SkiErg",
  "Bicicleta de aire",
  "Cinta",
  "Bicicleta",
  "Exterior",
  "Piscina",
  "Banco",
  "Yoke",
  "Log",
  "Piedra",
  "Neumático",
  "Pared",
  "Escaleras",
  "Espacio abierto",
  "Cuesta",
  "Otro",
];
const MIG = { Piernas: "Cuádriceps", Brazos: "Bíceps" };
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const blank = () => ({
  v: 3,
  custom: [],
  routines: [],
  workouts: [],
  runs: [],
  profile: {},
  theme: "dark",
  accent: "green",
  units: "kg",
  active: null,
  run: null,
  plan: {},
  prs: [],
  suggestions: [],
  homePrefs: { order: ["today", "motivation", "weekly", "goals", "records", "recent"], hidden: [] },
  motivation: { favorites: [], lastDate: "", notifications: true, notifyTime: "08:00", lastNotified: "" },
  goals: { weekly: 4, targetWeight: 0, targetOneRM: 0, targetExercise: "" },
  bodyLogs: [],
});
function migrate(o) {
  const n = blank(),
    id = (x) => OLDID[x] || x;
  n.custom = (o.exercises || [])
    .filter((x) => x.custom)
    .map((x) => ({
      id: x.id,
      name: x.name,
      muscle: MIG[x.muscle] || x.muscle,
      equip: x.equipment || "Otro",
      type: "w",
      how: x.how,
      mistakes: x.mistakes,
      custom: 1,
    }));
  n.routines = (o.routines || []).map((r) => ({
    id: r.id,
    name: r.name,
    notes: r.notes || "",
    items: (r.exerciseIds || []).map((e) => ({
      ex: id(e),
      sets: 3,
      reps: 10,
      w: 0,
      rest: 90,
      note: "",
    })),
  }));
  n.workouts = (o.workouts || []).map((w) => ({
    ...w,
    sets: (w.sets || []).map((s) => ({ ...s, exerciseId: id(s.exerciseId) })),
  }));
  n.profile = o.profile || {};
  n.theme = o.theme || "dark";
  return n;
}
// Sanea datos dañados o incompletos (copias editadas a mano, importaciones antiguas): una pantalla nunca debe romperse por un campo mal formado.
function sanitize(d) {
  const obj = (x) => x && typeof x === "object" && !Array.isArray(x);
  const arr = (x) => (Array.isArray(x) ? x.filter(obj) : []);
  const num = (x) => (Number.isFinite(+x) ? +x : 0);
  const day = (x) => (isNaN(new Date(x)) ? new Date(0).toISOString() : x);
  const sid = (x) => String(x ?? "").replace(/[^\w:. \-]/g, "_").slice(0, 80);
  d.custom = arr(d.custom).filter((x) => x.id && x.name).map((x) => ({ ...x, id: sid(x.id) }));
  d.suggestions = arr(d.suggestions).map((x) => ({ ...x, id: sid(x.id) }));
  d.workouts = arr(d.workouts).map((w) => ({ ...w, id: sid(w.id), date: day(w.date), duration: num(w.duration), name: String(w.name ?? "Entrenamiento").slice(0, 120), sets: arr(w.sets).map((s) => ({ ...s, exerciseId: sid(s.exerciseId), weight: num(s.weight), reps: num(s.reps) })) }));
  d.routines = arr(d.routines).filter((r) => r.id).map((r) => ({ ...r, id: sid(r.id), name: String(r.name ?? "Rutina").slice(0, 120), items: arr(r.items).filter((i) => i.ex).map((i) => ({ ...i, ex: sid(i.ex), sets: num(i.sets) || 1, reps: num(i.reps), w: num(i.w), rest: num(i.rest) })) }));
  d.runs = arr(d.runs).map((x) => ({ ...x, id: sid(x.id), date: day(x.date), km: num(x.km), duration: num(x.duration) }));
  d.prs = arr(d.prs).filter((x) => x.name && num(x.w) > 0).map((x) => ({ ...x, id: sid(x.id), key: sid(x.key), w: num(x.w), r: num(x.r) || 1, date: day(x.date) }));
  d.bodyLogs = arr(d.bodyLogs).map((x) => ({ ...x, id: sid(x.id), date: day(x.date), weight: num(x.weight), fat: num(x.fat), waist: num(x.waist), chest: num(x.chest), arm: num(x.arm), leg: num(x.leg) }));
  d.analytics = d.analytics === 0 ? 0 : 1;
  d.units = d.units === "lb" ? "lb" : "kg";
  if (typeof d.theme !== "string" || !/^[a-z]{1,12}$/.test(d.theme)) d.theme = "dark";
  d.accent = ["green", "bronze", "crimson", "steel"].includes(d.accent) ? d.accent : "green";
  if (!obj(d.profile)) d.profile = {};
  if (!obj(d.plan)) d.plan = {};
  d.plan = Object.fromEntries(Object.entries(d.plan).filter(([k]) => /^[0-6]$/.test(k)).map(([k, v]) => [k, sid(v)]));
  if (d.active && !(obj(d.active) && Array.isArray(d.active.items))) d.active = null;
  else if (d.active) d.active.items = arr(d.active.items).filter((i) => i.ex).map((i) => ({ ...i, ex: sid(i.ex), rows: arr(i.rows) }));
  if (d.run && !obj(d.run)) d.run = null;
  return d;
}
const norm = (d) => sanitize(Object.assign(blank(), d.v === 3 ? d : migrate(d)));
function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return blank();
  let d;
  try {
    d = JSON.parse(raw);
  } catch (e) {
    try {
      localStorage.setItem(KEY + "_corrupt", raw);
    } catch (_) {}
    return blank();
  }
  if (!d || typeof d !== "object") return blank();
  if (d.v !== 3)
    try {
      localStorage.setItem("ludex_v020_backup", raw);
    } catch (_) {}
  return norm(d);
}
let db = load(),
  filter = "Todos",
  eqf = "Todos",
  draft = null,
  restEnd = 0,
  restTotal = 0,
  wl = null,
  snd = null,
  unl = 0;
window.LUDEX_APP_DATA = () => db;
window.LUDEX_SAVE = () => save();
window.LUDEX_EXERCISES = () => all();
window.LUDEX_SHOW_ROUTINE_TAB = (tab) => showRt(tab);
function ensureSyncIds(target = db) {
  let changed = false;
  const makeId = (prefix) => prefix + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  const each = (value, callback) => { if (Array.isArray(value)) value.forEach(callback); };
  const addId = (item, prefix) => {
    if (item && typeof item === "object" && !Array.isArray(item) && !item.id) {
      item.id = makeId(prefix);
      changed = true;
    }
  };
  each(target.custom, (item) => addId(item, "c"));
  each(target.routines, (routine) => {
    addId(routine, "r");
    each(routine.items, (item) => addId(item, "ri"));
  });
  each(target.workouts, (workout) => {
    addId(workout, "w");
    each(workout.sets, (set) => addId(set, "ws"));
  });
  each(target.runs, (run) => addId(run, "run"));
  each(target.prs, (record) => addId(record, "pr"));
  each(target.bodyLogs, (entry) => addId(entry, "body"));
  each(target.suggestions, (entry) => addId(entry, "sug"));
  return changed;
}
window.LUDEX_APPLY_SYNC = (incoming) => {
  if (!incoming || typeof incoming !== "object" || Array.isArray(incoming)) return false;
  const currentView = document.querySelector(".view.active")?.id;
  const activeSession = db.active;
  const activeRun = db.run;
  const nextDb = norm({ ...incoming, active: activeSession, run: activeRun });
  ensureSyncIds(nextDb);
  nextDb.lastSave = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(nextDb)); } catch (_) { return false; }
  db = nextDb;
  applyAccent(db.accent, false);
  if (currentView) go(currentView, true);
  return true;
};
if (ensureSyncIds()) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (_) {} }
function save() {
  try {
    ensureSyncIds();
    db.lastSave = Date.now();
    localStorage.setItem(KEY, JSON.stringify(db));
    try { window.LUDEX_SYNC?.onLocalSave(db); } catch (_) {}
    return 1;
  } catch (e) {
    toast("No se pudo guardar en este navegador. Mira el aviso rojo de arriba.");
    try { healthBanner(); } catch (_) {}
    return 0;
  }
}
const all = () => [...LIB, ...db.custom],
  ex = (id) => all().find((x) => x.id === id),
  U = () => db.units,
  show = (kg) => +((U() === "lb" ? kg * LB : kg) || 0).toFixed(1),
  tokg = (v) => (U() === "lb" ? v / LB : v);
function toast(s) {
  $("toast").textContent = s;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2400);
}
const fmt = (s) => {
  s = Math.max(0, Math.floor(s));
  const h = Math.floor(s / 3600),
    m = Math.floor((s % 3600) / 60);
  return (
    (h ? h + ":" + String(m).padStart(2, "0") : String(m).padStart(2, "0")) +
    ":" +
    String(s % 60).padStart(2, "0")
  );
};
const vol = (sets) =>
  sets.reduce((a, s) => a + (+s.weight || 0) * (+s.reps || 0), 0);
const totals = () => ({
  count: db.workouts.length,
  time: db.workouts.reduce((a, x) => a + (x.duration || 0), 0),
  volume: db.workouts.reduce((a, x) => a + vol(x.sets), 0),
});
const last = (id) => {
  for (let i = db.workouts.length - 1; i >= 0; i--) {
    const s = db.workouts[i].sets.filter((x) => x.exerciseId === id);
    if (s.length) return s[s.length - 1];
  }
};
const dl = (t) => (t === "t" ? "seg" : t === "d" ? "km" : "reps");
function go(v, keep) {
  // Repetir la selección de la vista actual no debe reiniciar el scroll.
  const previousView = document.body.dataset.view || document.querySelector(".view.active")?.id;
  const sameView = previousView === v;
  document.querySelectorAll(".view").forEach((x) => {
    const active = x.id === v;
    x.classList.toggle("active", active);
    x.setAttribute("aria-hidden", String(!active));
    x.inert = !active;
  });
  document.querySelectorAll(".nav-item").forEach((x) => {
    const active = x.dataset.view === v;
    x.classList.toggle("active", active);
    if (active) x.setAttribute("aria-current", "page");
    else x.removeAttribute("aria-current");
  });
  document.body.dataset.view = v;
  ({
    home: renderHome,
    routines: renderRoutines,
    library: renderLibrary,
    train: renderTrain,
    run: renderRun,
    progress: renderProgress,
    records: renderPR,
    profile: fillProfile,
    settings: fillSettings,
  })[v]?.();
  if (!keep && !sameView) scrollTo({ top: 0, behavior: "instant" });
  paintUnits();
}
$("home-edit")?.addEventListener("click",openHomeEditor);
$("top-avatar")?.addEventListener("click",()=>go("profile"));
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-view]");
  if (b) {
    e.preventDefault();
    go(b.dataset.view);
  }
});
const timer = (o) =>
  o ? Math.floor((o.base + (o.paused ? 0 : Date.now() - o.start)) / 1000) : 0;
const pause = (o) => {
  if (o.paused) {
    o.start = Date.now();
    o.paused = 0;
  } else {
    o.base += Date.now() - o.start;
    o.paused = 1;
  }
  save();
};
async function wake() {
  try {
    wl = await navigator.wakeLock.request("screen");
  } catch (e) {}
}
function unwake() {
  if (!db.active && !db.run) {
    try {
      wl?.release();
    } catch (e) {}
    wl = null;
  }
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && (db.active || db.run)) wake();
});
function wav() {
  const sr = 22050,
    seg = [
      [0, 0.18],
      [0.28, 0.18],
      [0.56, 0.4],
    ],
    n = sr,
    d = new DataView(new ArrayBuffer(44 + n * 2)),
    w = (o, t) => [...t].forEach((c, i) => d.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  d.setUint32(4, 36 + n * 2, true);
  w(8, "WAVEfmt ");
  d.setUint32(16, 16, true);
  d.setUint16(20, 1, true);
  d.setUint16(22, 1, true);
  d.setUint32(24, sr, true);
  d.setUint32(28, sr * 2, true);
  d.setUint16(32, 2, true);
  d.setUint16(34, 16, true);
  w(36, "data");
  d.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const t = i / sr,
      g = seg.find((x) => t >= x[0] && t < x[0] + x[1]);
    d.setInt16(
      44 + i * 2,
      g
        ? Math.sin(2 * Math.PI * (g[0] > 0.5 ? 1400 : 1000) * t) *
            (1 - ((t - g[0]) / g[1]) * 0.3) *
            26000
        : 0,
      true,
    );
  }
  return URL.createObjectURL(new Blob([d.buffer], { type: "audio/wav" }));
}
function unlock() {
  try {
    if (!snd) {
      snd = new Audio(wav());
      snd.preload = "auto";
    }
    if (unl) return Promise.resolve();
    snd.muted = true;
    const p = snd.play();
    if (p && p.then)
      return p
        .then(() => {
          snd.pause();
          snd.currentTime = 0;
          snd.muted = false;
          unl = 1;
        })
        .catch(() => {});
  } catch (e) {}
  return Promise.resolve();
}
function beep() {
  try {
    snd.muted = false;
    snd.volume = 1;
    snd.currentTime = 0;
    snd.play();
  } catch (e) {}
  navigator.vibrate?.([200, 100, 200]);
}
function startRest(n) {
  if (!n) return;
  unlock();
  restTotal = n;
  restEnd = Date.now() + n * 1000;
  $("rest-panel").hidden = false;
  const bar = $("rest-progress");
  if (bar) bar.style.width = "100%";
  tickAll();
}
$("skip-rest").onclick = () => {
  restEnd = 0;
  restTotal = 0;
  $("rest-panel").hidden = true;
};
$("more-rest").onclick = () => {
  restEnd += 30000;
  restTotal += 30;
  tickAll();
};
function tickAll() {
  if (window.ludexPendingReload && !db.active && !db.run) location.reload();
  if (db.active) $("elapsed").textContent = fmt(timer(db.active));
  if (db.run) $("run-time").textContent = fmt(timer(db.run));
  if (restEnd) {
    const left = Math.ceil((restEnd - Date.now()) / 1000);
    if (left <= 0) {
      restEnd = 0;
      restTotal = 0;
      $("rest-panel").hidden = true;
      beep();
      toast("¡Descanso terminado!");
    } else {
      $("rest-countdown").textContent = fmt(left);
      const bar = $("rest-progress");
      if (bar && restTotal > 0) {
        const pct = Math.max(0, Math.min(100, (left / restTotal) * 100));
        bar.style.width = pct + "%";
      }
    }
  }
}
setInterval(tickAll, 250);
/* Inicio */
const DN = [
    "Lunes",
    "Martes",
    "Miércoles",
    "Jueves",
    "Viernes",
    "Sábado",
    "Domingo",
  ],
  tdi = () => (new Date().getDay() + 6) % 7,
  monday = () => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  },
  rp = (i) => {
    const dayName = DN[i];
    const raw = db.plan?.[i] ?? db.plan?.[String(i)] ?? db.plan?.[i + 1] ?? db.plan?.[String(i + 1)] ?? db.plan?.[dayName] ?? db.plan?.[dayName.toLowerCase()];
    const plannedId = raw && typeof raw === "object" ? (raw.id ?? raw.routineId ?? raw.routine_id) : raw;
    return db.routines.find((r) => String(r.id) === String(plannedId) || (typeof plannedId === "string" && r.name.trim().toLowerCase() === plannedId.trim().toLowerCase()));
  },
  doneOn = (i) =>
    db.workouts.some((w) => {
      const d = new Date(w.date);
      return d >= monday() && (d.getDay() + 6) % 7 === i;
    });
/** Current training streak (consecutive days with at least one workout, ending today or yesterday) */
function streak() {
  if (!db.workouts.length) return 0;
  const days = new Set(
    db.workouts.map((w) => {
      const d = new Date(w.date);
      d.setHours(0, 0, 0, 0);
      return d.getTime();
    }),
  );
  let s = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let cursor = today.getTime();
  // Allow streak to continue if trained yesterday and not yet today
  if (!days.has(cursor)) {
    cursor -= 86400000;
    if (!days.has(cursor)) return 0;
  }
  while (days.has(cursor)) {
    s++;
    cursor -= 86400000;
  }
  return s;
}
function renderWeek() {
  $("week-plan").innerHTML = DN.map(
    (n, i) =>
      `<div class="wrow ${i === tdi() ? "today" : ""}"><span>${n}${doneOn(i) ? '<small class="ok">Hecho</small>' : ""}</span><select data-d="${i}" aria-label="Rutina del ${n}"><option value="">Descanso</option>${db.routines.map((r) => `<option value="${r.id}" ${rp(i)?.id === r.id ? "selected" : ""}>${esc(r.name)}</option>`).join("")}</select></div>`,
  ).join("");
}
$("week-plan").onchange = (e) => {
  const d = e.target.dataset.d;
  if (d == null) return;
  if (e.target.value) db.plan[d] = e.target.value;
  else delete db.plan[d];
  save();
  track("plan_saved"); toast("Semana actualizada");
};
$("today-training").onclick = (e) => {
  if (e.target.closest('[data-a="planned-start"]')) {
    const r = rp(tdi());
    if (r) startSession(r.name, r.items, r);
  }
};
$("today-card").onclick = (e) => {
  if (e.target.closest("[data-a=today]")) {
    const r = rp(tdi());
    if (r) startSession(r.name, r.items, r);
  }
};
const GLADIATOR_QUOTES = [
  "La arena no premia las excusas: premia a quien vuelve a levantarse.",
  "Tu mayor rival no está frente a ti: está en tus propios límites.",
  "Cada repetición es una batalla ganada contra tu antigua versión.",
  "El dolor del esfuerzo es temporal; el orgullo de superarte permanece.",
  "No entrenes para demostrar tu fuerza a otros. Entrena para descubrir de qué eres capaz.",
  "Un gladiador no nace en la arena: se forja en cada entrenamiento.",
  "La disciplina te lleva cuando la motivación decide descansar.",
  "No necesitas vencer hoy al mundo. Solo ser más fuerte que ayer."
];
function localDayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}
function dayQuote() { const day = Math.floor(new Date().setHours(0,0,0,0) / 86400000); return GLADIATOR_QUOTES[(day * 7 + 3) % GLADIATOR_QUOTES.length]; }
function notifyDailyMotivation() {
  const m = db.motivation || (db.motivation = {}), today = localDayKey();
  if (!m.notifications || m.lastNotified === today || !("Notification" in window) || Notification.permission !== "granted") return;
  try { new Notification("El espíritu del gladiador", { body: dayQuote(), icon: "./icons/icon-192-v2.png", tag: "ludex-daily-motivation" }); m.lastNotified = today; save(); } catch (_) {}
}
function renderMotivation() {
  const q = dayQuote(), fav = (db.motivation?.favorites || []).includes(q);
  const el = $("motivation-card"); if (!el) return;
  el.innerHTML = `<div class="motivation-top"><span class="eyebrow">EL ESPÍRITU DEL GLADIADOR</span><button class="icon-button quote-fav" data-quote-fav="1" aria-label="${fav ? "Quitar de favoritos" : "Guardar favorito"}">${fav ? "★" : "☆"}</button></div><blockquote>${esc(q)}</blockquote><div class="motivation-foot"><span>DISCIPLINA · FUERZA · SUPERACIÓN</span><button class="text-btn" data-view="settings">Preferencias</button></div>`;
}
function renderHomeLayout() {
  const prefs = db.homePrefs || (db.homePrefs = {order:["today","motivation","weekly","goals","records","recent"],hidden:[]});
  const map = {today:"today-card",weekly:"home-week-card",goals:"home-goals-card",records:"home-records-card",recent:"home-recent-card"};
  const parent = $("home-modules");
  if (!parent) return;
  const order = [...new Set([...(prefs.order || []), ...Object.keys(map)])].filter(k => map[k]);
  // The daily gladiator message is a core feature: it cannot be hidden by dashboard customization.
  prefs.hidden = (prefs.hidden || []).filter(k => k !== "motivation");
  order.forEach(k => { const el=$(map[k]); if(el) { el.hidden=(prefs.hidden||[]).includes(k); parent.appendChild(el); } });

}
function renderHomeGoals() {
  const g=db.goals||{}, weekly=+(g.weekly||db.profile.target||4), count=db.workouts.filter(w=>Date.now()-new Date(w.date)<604800000).length;
  const pct=Math.min(100,Math.round(count/Math.max(1,weekly)*100));
  const bodyGoal=g.targetBodyWeight?`<p class="muted">Peso objetivo: ${show(g.targetBodyWeight)} ${U()}</p>`:"";
  $("home-goals-card").innerHTML=`<div class="panel-heading"><h2>Objetivo semanal</h2><button class="text-btn" data-view="progress">Editar</button></div><div class="goal-line"><strong>${count} / ${weekly}</strong><span>entrenamientos</span></div><div class="goal-track"><i style="width:${pct}%"></i></div><small class="muted">${pct>=100?"Objetivo cumplido. ¡Excelente trabajo!":`Te faltan ${Math.max(0,weekly-count)} entrenamientos para completar tu meta.`}</small>${bodyGoal}`;
  const prs=Object.values(prMap()).sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,2);
  $("home-records-card").innerHTML=`<div class="panel-heading"><h2>Récords recientes</h2><button class="text-btn" data-view="records">Ver todos</button></div>${prs.length?prs.map(x=>`<div class="home-pr-line"><b>${esc(x.n)}</b><strong>${show(x.w)} ${U()} × ${x.r}</strong></div>`).join(""):'<p class="muted">Tus nuevas marcas aparecerán aquí.</p>'}`;
}
function openHomeEditor() {
 const keys=["today","motivation","weekly","goals","records","recent"], names={today:"Entrenamiento de hoy",motivation:"El espíritu del gladiador",weekly:"Semana de combate",goals:"Objetivo semanal",records:"Récords recientes",recent:"Actividad reciente"};
 const prefs=db.homePrefs||(db.homePrefs={order:keys.filter(k=>k!=="motivation"),hidden:[]});
 prefs.order=[...new Set([...(prefs.order||[]).filter(k=>k!=="motivation"),...keys.filter(k=>k!=="motivation")])];
 prefs.hidden=Array.isArray(prefs.hidden)?prefs.hidden:[];
 $("home-customize").innerHTML=`<div class="panel-heading"><h2>Personalizar Inicio</h2><button class="text-btn" id="home-custom-close">Cerrar</button></div><p class="muted">Oculta tarjetas o cambia su orden con las flechas.</p>${["motivation",...prefs.order].map((k,i)=>`<div class="home-pref-row"><label><input type="checkbox" data-home-visible="${k}" ${prefs.hidden.includes(k)?"":"checked"} ${k==="motivation"?"disabled":""}> ${names[k]}${k==="motivation"?" · siempre visible y fijado arriba":""}</label><span>${k==="motivation"?"<small>FIJO</small>":`<button class="mini-x" data-home-up="${i-1}" ${i===1?"disabled":""}>↑</button><button class="mini-x" data-home-down="${i-1}" ${i===prefs.order.length?"disabled":""}>↓</button>`}</span></div>`).join("")}<button class="primary wide2" id="home-custom-save">Guardar diseño</button>`;
 $("home-customize").hidden=false;
}
document.addEventListener("click",e=>{
 if(e.target.closest("#home-customize")){
  if(e.target.closest("#home-custom-close")){ $("home-customize").hidden=true; return; }
  const up=e.target.closest("[data-home-up]"), down=e.target.closest("[data-home-down]");
  if(up||down){const i=+(up||down).dataset[up?"homeUp":"homeDown"]; const a=db.homePrefs.order; const j=up?i-1:i+1; if(i>=0&&j>=0&&i<a.length&&j<a.length){[a[i],a[j]]=[a[j],a[i]];save();} openHomeEditor(); return;}
  if(e.target.closest("#home-custom-save")){const prefs=db.homePrefs; prefs.hidden=[...$("home-customize").querySelectorAll("[data-home-visible]:not(:checked)")].map(x=>x.dataset.homeVisible); save(); $("home-customize").hidden=true; renderHomeLayout(); toast("Inicio personalizado"); return;}
 }
 const fav=e.target.closest("[data-quote-fav]"); if(fav){db.motivation=db.motivation||{favorites:[]};const q=dayQuote(),a=Array.isArray(db.motivation.favorites)?db.motivation.favorites:(db.motivation.favorites=[]);const i=a.indexOf(q);if(i>=0)a.splice(i,1);else a.push(q);if(save()){renderMotivation();toast(i>=0?"Frase quitada de favoritos":"Frase guardada en favoritos");}}
});

function routineMeta(r){const minutes=Math.max(1,Math.round(r.items.reduce((sum,it)=>sum+(it.sets||3)*45+Math.max(0,(it.sets||3)-1)*(it.rest||90),0)/60));const muscles=[...new Set(r.items.map(it=>ex(it.ex)?.muscle).filter(Boolean))];return {minutes,muscles};}
function renderAvatar() {
  const photo = db.profile?.photo;
  const fallback = '<img class="avatar-default" src="./assets/logo/helmet-mark.png" alt="Avatar de gladiador LUDEX">';
  const markup = photo ? `<img src="${photo}" alt="Foto de perfil">` : fallback;
  const top = $("top-avatar"); if (top) top.innerHTML = markup;
  const profile = $("avatar"); if (profile) profile.innerHTML = markup;
}
function renderHome() {
  renderAvatar();
  const p = db.profile,
    r = rp(tdi());
  $("greet").textContent = p.name ? "Hola, " + p.name.split(" ")[0] : "Hola";
  $("today-date").textContent = new Date().toLocaleDateString("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  $("today-card").innerHTML = db.active
    ? `<small class="muted">En curso</small><h2>${esc(db.active.name)}</h2><button class="primary" data-view="train">Continuar entrenamiento</button>`
    : r
      ? `<small class="muted">${doneOn(tdi()) ? "Hoy ya entrenaste · toca" : "Hoy toca"}</small><h2>${esc(r.name)}</h2><p class="muted">${r.items.length} ejercicios · aprox. ${routineMeta(r).minutes} min · ${routineMeta(r).muscles.slice(0,3).map(esc).join(", ")}</p><button class="primary" data-a="today">Empezar</button><button class="secondary" data-view="train">Otro entrenamiento</button>`
      : `<small class="muted">Hoy</small><h2>${doneOn(tdi()) ? "Entrenamiento completado" : "Sin entrenamiento planificado"}</h2><p class="muted">Planifica tu semana en Rutinas o entrena libre.</p><button class="primary" data-view="train">Entrenar ahora</button>`;
  const weekStart=monday(),weekCount=db.workouts.filter(w=>new Date(w.date)>=weekStart).length,weekMinutes=db.workouts.filter(w=>new Date(w.date)>=weekStart).reduce((a,w)=>a+(w.duration||0),0),weekTarget=db.goals?.weekly||db.profile.target||4;
  const weekKey=new Date().getFullYear()+"-"+Math.floor((Date.now()-new Date(new Date().getFullYear(),0,1).getTime())/604800000);
  if(weekCount>=weekTarget&&db.motivation?.notifications&&db.motivation.lastGoalWeek!==weekKey){db.motivation.lastGoalWeek=weekKey;save();if("Notification" in window&&Notification.permission==="granted"){try{new Notification("¡Objetivo conquistado!",{body:"Has cumplido tu meta semanal. La disciplina está dando frutos.",icon:"./icons/icon-192-v2.png"});}catch(_){}}}
  const weekCard=$("home-week-card");if(weekCard)weekCard.innerHTML=`<div class="panel-heading"><h2>Tu semana de combate</h2><span class="tag">${Math.min(100,Math.round(weekCount/weekTarget*100))}%</span></div><div class="week-summary"><b>${weekCount}/${weekTarget}</b><span>entrenamientos · ${Math.round(weekMinutes/60*10)/10} h entrenando</span></div><div class="goal-track"><i style="width:${Math.min(100,weekCount/weekTarget*100)}%"></i></div><div id="week-strip" class="wstrip"></div>`;
  $("week-strip").innerHTML = DN.map((n, i) => `<div class="wd ${i === tdi() ? "today" : ""} ${doneOn(i) ? "done" : ""}"><small>${n[0]}</small><b>${doneOn(i) ? "✓" : rp(i) ? "•" : ""}</b></div>`).join("");
  const t = totals();
  const st = streak();
  $("hero-streak").textContent = st;
  $("hero-volume").textContent = Math.round(t.volume).toLocaleString("es");
  $("hero-km").textContent = db.runs.reduce((a, x) => a + (+x.km || 0), 0).toFixed(1);
  const days = Array.from({length: 7}, (_, i) => {
    const d = new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate() - (6-i));
    const next = new Date(d); next.setDate(next.getDate()+1);
    const n = db.workouts.filter(w => { const x = new Date(w.date); return x >= d && x < next; }).length + db.runs.filter(r => { const x = new Date(r.date); return x >= d && x < next; }).length;
    return {label: d.toLocaleDateString("es", {weekday:"narrow"}), value:n};
  });
  const maxDay = Math.max(1, ...days.map(x => x.value));
  $("home-activity-chart").innerHTML = days.map(x => `<div class="home-bar-col"><div class="home-bar-value">${x.value || ""}</div><div class="home-bar-track"><i style="height:${Math.max(5, x.value/maxDay*100)}%"></i></div><small>${x.label}</small></div>`).join("");
  $("workout-count").textContent = t.count;
  $("total-time").textContent = Math.round(t.time / 60) + " min";
  $("total-sets").textContent = db.workouts.reduce(
    (a, w) => a + w.sets.length,
    0,
  );
  // Streak badge
  const streakEl = $("streak-badge");
  if (streakEl) {
    streakEl.hidden = st < 1;
    streakEl.innerHTML = st
      ? `<span class="fire">🔥</span> <strong>${st}</strong> día${st === 1 ? "" : "s"} de racha`
      : "";
  }
  // Historial siempre visible en inicio (últimas 8 sesiones + carreras recientes)
  const recentWorkouts = [...db.workouts].reverse().slice(0, 6).map((w) => ({
    type: "w",
    date: w.date,
    title: w.name,
    meta: `${w.sets.length} series · ${Math.round((w.duration || 0) / 60)} min`,
  }));
  const recentRuns = [...db.runs].reverse().slice(0, 4).map((r) => ({
    type: "r",
    date: r.date,
    title: `${r.km} km`,
    meta: `${fmt(r.duration)} · ritmo ${pace(r.duration, r.km)}`,
  }));
  const feed = [...recentWorkouts, ...recentRuns]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8);
  $("recent-list").innerHTML = feed.length
    ? feed
        .map(
          (x) =>
            `<div class="item feed-item"><div class="feed-icon">${x.type === "r" ? "🏃" : "💪"}</div><div><h3>${esc(x.title)}</h3><p>${new Date(x.date).toLocaleDateString("es", { weekday: "short", day: "numeric", month: "short" })} · ${esc(x.meta)}</p></div></div>`,
        )
        .join("")
    : '<div class="empty">Aún no hay actividad. Tu historial aparecerá aquí automáticamente.</div>';
  renderMotivation();
  renderHomeGoals();
  renderHomeLayout();
  notifyDailyMotivation();
}
/* Rutinas */
function renderRoutines() {
  if (!db.routines.length && !window.rtChosen && $("rt-tpl").hidden) { showRt("tpl"); return; }
  renderWeek();
  $("routine-list").innerHTML = db.routines.length
    ? db.routines
        .map(
          (r) =>
            `<article class="item"><h3>${esc(r.name)}</h3><p>${r.items.length} ejercicios · ${esc(({standard:"Series tradicionales",superset:"Superserie",triset:"Triserie",giant:"Serie gigante",circuit:"Circuito",amrap:"AMRAP",emom:"EMOM",e2mom:"E2MOM",tabata:"Tabata",for_time:"For Time",hiit:"HIIT",ladder:"Ladder",hybrid:"Híbrido"})[r.format || "standard"])}${r.rounds > 1 ? " · " + r.rounds + " rondas" : ""}${r.notes ? " · " + esc(r.notes) : ""}</p><p>${esc(
              r.items
                .slice(0, 4)
                .map((i) => ex(i.ex)?.name || "?")
                .join(", "),
            )}${r.items.length > 4 ? "…" : ""}</p><div class="item-actions"><button class="primary" data-a="start" data-id="${r.id}">Entrenar</button><button class="secondary" data-a="edit" data-id="${r.id}">Editar</button><button class="secondary" data-a="dup" data-id="${r.id}">Duplicar</button><button class="secondary" data-a="del" data-id="${r.id}">Eliminar</button></div></article>`,
        )
        .join("")
    : '<div class="empty">Crea tu primera rutina: elige ejercicios y define series, repeticiones, peso y descanso.</div>';
}
function openBuilder(r) {
  draft = r
    ? JSON.parse(JSON.stringify(r))
    : { id: "", name: "", notes: "", format: "standard", rounds: 3, workSeconds: 40, restSeconds: 20, items: [] };
  draft.format ||= "standard"; draft.rounds ||= 3; draft.workSeconds ||= 40; draft.restSeconds ??= 20;
  $("routine-format").value = draft.format; $("routine-rounds").value = draft.rounds; $("routine-work").value = draft.workSeconds; $("routine-rest").value = draft.restSeconds;
  $("r-name").value = draft.name;
  $("r-notes").value = draft.notes;
  $("pick-q").value = "";
  renderBuilder();
  renderPick();
  $("builder").scrollIntoView({ behavior: "smooth" });
}
function renderBuilder() {
  $("builder").hidden = !draft;
  $("new-routine").hidden = !!draft;
  if (!draft) return;
  $("r-items").innerHTML =
    draft.items
      .map((it, i) => {
        const e = ex(it.ex) || { name: "Ejercicio eliminado", type: "w" };
        return `<article class="item coach-exercise-row" data-i="${i}">${e.image && /^https:\/\//i.test(e.image) ? `<img class="coach-exercise-thumb" src="${esc(e.image)}" alt="" loading="lazy">` : ""}<div class="ihead"><h3>${esc(e.name)}</h3><div class="mini"><button data-act="up" aria-label="Subir">↑</button><button data-act="down" aria-label="Bajar">↓</button><button data-act="del" aria-label="Quitar">✕</button></div></div><div class="grid4"><label>Series<input data-f="sets" type="number" inputmode="numeric" min="1" value="${it.sets}"></label><label>${dl(e.type)}<input data-f="reps" type="number" inputmode="decimal" min="0" value="${it.reps}"></label><label>Peso (${U()})<input data-f="w" type="number" inputmode="decimal" min="0" step="0.5" value="${show(it.w)}"></label><label>Descanso (s)<input data-f="rest" type="number" inputmode="numeric" min="0" value="${it.rest}"></label></div><input data-f="note" placeholder="Nota personal" value="${esc(it.note)}"></article>`;
      })
      .join("") ||
    '<div class="empty">Añade ejercicios desde el buscador de abajo.</div>';
}
$("r-items").addEventListener("input", (e) => {
  const a = e.target.closest("[data-i]"),
    f = e.target.dataset.f;
  if (!a || !f) return;
  const it = draft.items[+a.dataset.i];
  it[f] =
    f === "note"
      ? e.target.value
      : f === "w"
        ? tokg(+e.target.value || 0)
        : Math.max(0, +e.target.value || 0);
});
$("r-items").addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"),
    a = e.target.closest("[data-i]");
  if (!b) return;
  const i = +a.dataset.i,
    L = draft.items;
  if (b.dataset.act === "del") L.splice(i, 1);
  else {
    const j = i + (b.dataset.act === "up" ? -1 : 1);
    if (j < 0 || j >= L.length) return;
    [L[i], L[j]] = [L[j], L[i]];
  }
  renderBuilder();
});
function renderPick() {
  const q = $("pick-q").value.toLowerCase(),
    g = $("pick-g").value, category = $("pick-category").value;
  $("pick-list").innerHTML =
    all()
      .filter(
        (x) =>
          (g === "Todos" || x.muscle === g) && (category === "Todos" || x.category === category) && x.name.toLowerCase().includes(q),
      )
      .slice(0, 40)
      .map(
        (x) =>
          `<button class="pick" data-id="${x.id}">${x.image && /^https:\/\//i.test(x.image) ? `<img src="${esc(x.image)}" alt="" loading="lazy">` : ""}<span>${esc(x.name)}</span><small>${esc(x.category || x.muscle)} · ${esc(x.equip)}</small><b>＋</b></button>`,
      )
      .join("") || '<div class="empty">Sin resultados.</div>';
  addCreateRow();
}
$("pick-q").oninput = renderPick;
$("pick-g").onchange = renderPick;
$("pick-list").onclick = (e) => {
  const b = e.target.closest("[data-id]");
  if (!b || !draft) return;
  const x = ex(b.dataset.id);
  draft.items.push({
    ex: x.id,
    sets: 3,
    reps: x.type === "t" ? 30 : 10,
    w: 0,
    rest: 90,
    note: "",
  });
  renderBuilder();
  toast(x.name + " añadido");
};
$("save-routine").onclick = () => {
  draft.name = $("r-name").value.trim();
  draft.notes = $("r-notes").value.trim();
  if (!draft.name) return toast("Ponle un nombre a la rutina");
  if (!draft.items.length) return toast("Añade al menos un ejercicio");
  draft.format = $("routine-format").value; draft.rounds = Math.max(1, Math.min(50, +$("routine-rounds").value || 3)); draft.workSeconds = Math.max(5, +$("routine-work").value || 40); draft.restSeconds = Math.max(0, +$("routine-rest").value || 0);
  if (draft.id) {
    const i = db.routines.findIndex((r) => r.id === draft.id);
    db.routines[i] = draft;
  } else {
    draft.id = "r" + Date.now();
    db.routines.push(draft);
  }
  if (save()) {
    draft = null;
    renderBuilder();
    renderRoutines();
    track("routine_saved"); toast("Rutina guardada");
  }
};
$("cancel-routine").onclick = () => {
  draft = null;
  renderBuilder();
};
$("new-routine").onclick = () => openBuilder();
$("routine-list").onclick = (e) => {
  const b = e.target.closest("[data-a]");
  if (!b) return;
  const r = db.routines.find((x) => x.id === b.dataset.id),
    a = b.dataset.a;
  if (a === "edit") openBuilder(r);
  if (a === "del" && confirm("¿Eliminar esta rutina?")) {
    db.routines = db.routines.filter((x) => x !== r);
    Object.keys(db.plan).forEach((k) => {
      if (db.plan[k] === r.id) delete db.plan[k];
    });
    save();
    renderRoutines();
  }
  if (a === "dup") {
    db.routines.push({
      ...JSON.parse(JSON.stringify(r)),
      id: "r" + Date.now(),
      name: r.name + " (copia)",
    });
    save();
    renderRoutines();
    toast("Rutina duplicada");
  }
  if (a === "start") startSession(r.name, r.items, r);
};
/* Biblioteca */
function renderLibrary() {
  $("muscle-filters").innerHTML = ["Todos", ...G]
    .map(
      (m) =>
        `<button class="chip ${m === filter ? "selected" : ""}" data-filter="${m}">${m}</button>`,
    )
    .join("");
  $("eq-filter").value = eqf;
  const q = $("exercise-search").value.toLowerCase();
  const cat = $("exercise-category-filter").value;
  const l = all().filter(
    (x) =>
      (filter === "Todos" || x.muscle === filter) &&
      (eqf === "Todos" || x.equip === eqf) &&
      (cat === "Todos" || x.category === cat) &&
      x.name.toLowerCase().includes(q),
  );
  const total = all().length;
  let countEl = $("lib-count");
  if (!countEl) {
    countEl = document.createElement("p");
    countEl.id = "lib-count";
    countEl.className = "lib-count";
    const lib = $("library");
    const h1 = lib && lib.querySelector("h1");
    if (h1) h1.insertAdjacentElement("afterend", countEl);
  }
  if (countEl) countEl.textContent = l.length === total ? `${total} ejercicios` : `${l.length} de ${total} ejercicios`;
  $("library-list").innerHTML =
    l
      .map(
        (x) =>
          `<article class="item exercise-card">${x.image && /^https:\/\//i.test(x.image) ? `<img class="exercise-card-image" src="${esc(x.image)}" alt="Demostración de ${esc(x.name)}" loading="lazy">` : ""}<div class="ihead"><h3>${esc(x.name)}</h3></div><p>${esc(x.category || x.muscle)} · ${esc(x.equip)}${x.custom ? " · propio" : ""}</p><details><summary>Ver técnica</summary><p><b>Cómo hacerlo:</b> ${esc(x.how)}</p><p><b>Evita:</b> ${esc(x.mistakes)}</p>${x.custom ? `<div class="item-actions"><button class="secondary" data-del="${x.id}">Eliminar ejercicio</button></div>` : ""}</details></article>`,
      )
      .join("") || '<div class="empty">No hay ejercicios con ese filtro.</div>';
}
$("muscle-filters").onclick = (e) => {
  const b = e.target.closest("[data-filter]");
  if (b) {
    filter = b.dataset.filter;
    renderLibrary();
  }
};
$("eq-filter").onchange = (e) => {
  eqf = e.target.value;
  renderLibrary();
};
$("exercise-search").oninput = renderLibrary;
$("exercise-category-filter").onchange = renderLibrary;
$("pick-category").onchange = renderPick;
$("library-list").onclick = (e) => {
  const b = e.target.closest("[data-del]");
  if (
    b &&
    confirm(
      "¿Eliminar este ejercicio? Las rutinas que lo usen lo mostrarán como eliminado.",
    )
  ) {
    db.custom = db.custom.filter((x) => x.id !== b.dataset.del);
    save();
    renderLibrary();
  }
};
$("save-custom-exercise").onclick = async () => {
  const name = $("custom-exercise-name").value.trim();
  if (!name) return toast("Escribe el nombre del ejercicio");
  let imageRaw = $("custom-image-url").value.trim();
  const imageFile = $("custom-image-file").files?.[0];
  if (imageRaw && !/^https:\/\//i.test(imageRaw)) return toast("La imagen debe usar una dirección HTTPS");
  if (imageFile) {
    try { imageRaw = await window.LUDEX_ACCOUNT?.uploadExerciseMedia(imageFile); }
    catch (error) { return toast(error.message || "No se pudo subir la imagen"); }
    if (!imageRaw) return toast("Inicia sesión con una cuenta de creador para subir imágenes.");
  }
  db.custom.push({
    id: "c" + Date.now(),
    name,
    muscle: $("custom-muscle").value,
    equip: $("custom-equipment").value,
    type: $("custom-type").value,
    image: imageRaw,
    category: $("custom-type").value === "h" ? "Híbrido" : "Personalizado",
    how:
      $("custom-how").value.trim() ||
      "Realiza el movimiento con control y un rango cómodo.",
    mistakes: "Evita el impulso y cualquier dolor.",
    custom: 1,
  });
  save();
  $("custom-exercise-name").value = "";
  $("custom-how").value = "";
  $("custom-image-url").value = "";
  $("custom-image-file").value = "";
  renderLibrary();
  toast("Ejercicio añadido");
};
/* Entrenamiento activo */
const exOptions = () =>
  G.map((g) => {
    const l = all().filter((x) => x.muscle === g);
    return l.length
      ? `<optgroup label="${g}">${l.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</optgroup>`
      : "";
  }).join("");
function mkItem(it) {
  const l = last(it.ex);
  return {
    ex: it.ex,
    rest: it.rest ?? 90,
    note: it.note || "",
    rows: Array.from({ length: it.sets || 3 }, () => ({
      w: it.w || l?.weight || 0,
      r: it.reps || l?.reps || 10,
      done: 0,
    })),
  };
}
function startSession(name = "Entrenamiento libre", items = [], meta = {}) {
  if (
    db.active &&
    !confirm("Ya tienes un entrenamiento en curso. ¿Reemplazarlo?")
  )
    return go("train");
  db.active = {
    name,
    start: 0,
    base: 0,
    paused: 1,
    go: 0,
    notes: "",
    format: meta.format || "standard", rounds: meta.rounds || 1, workSeconds: meta.workSeconds || 40, restSeconds: meta.restSeconds ?? 20,
    items: items.map(mkItem),
  };
  save();
  go("train");
}
const started = (a) => a.go !== 0,
  sd = () =>
    db.active.items.reduce(
      (t, it) => t + it.rows.filter((r) => r.done).length,
      0,
    ),
  st = () => db.active.items.reduce((t, it) => t + it.rows.length, 0);
function stats() {
  if (!db.active) return;
  $("s-sets").textContent = sd() + "/" + st();
  $("s-vol").textContent = db.active.items.filter(it => it.rows.length && it.rows.every(r => r.done)).length + "/" + db.active.items.length;
  const totalVol=db.active.items.reduce((sum,it)=>sum+it.rows.reduce((a,r)=>a+(+r.w||0)*(+r.r||0),0),0);
  const volEl=$("s-live-volume"); if(volEl) volEl.textContent=Math.round(show(totalVol))+" "+U();
}
function prevSets(id) {
  for (let i = db.workouts.length - 1; i >= 0; i--) {
    const s = db.workouts[i].sets.filter((x) => x.exerciseId === id);
    if (s.length) return s;
  }
  return [];
}
function renderTrain() {
  const a = db.active;
  $("train-idle").hidden = !!a;
  $("train-live").hidden = !a;
  if (!a) {
    const planned = rp(tdi());
    const alreadyDone = doneOn(tdi());
    $("today-training").innerHTML = planned
      ? `<article class="today-workout"><div class="today-workout-top"><span class="eyebrow">PLAN DE HOY · ${DN[tdi()].toUpperCase()}</span><span class="tag">${alreadyDone ? "Completado" : "Planificado"}</span></div><h2>${esc(planned.name)}</h2><p class="muted">${planned.items.length} ejercicios · aprox. ${routineMeta(planned).minutes} min · ${routineMeta(planned).muscles.slice(0,4).map(esc).join(", ")}${planned.notes ? " · " + esc(planned.notes) : ""}</p><div class="today-exercises">${planned.items.slice(0, 5).map((it) => `<div><span>${esc(ex(it.ex)?.name || "Ejercicio")}</span><small>${it.sets} × ${it.reps}${it.w ? ` · ${show(it.w)} ${U()}` : ""}</small></div>`).join("")}${planned.items.length > 5 ? `<small class="muted">+${planned.items.length - 5} ejercicios más</small>` : ""}</div><button class="primary wide" data-a="planned-start">${alreadyDone ? "Repetir entrenamiento" : "Comenzar entrenamiento de hoy"}</button></article>`
      : `<article class="today-workout today-rest"><span class="eyebrow">PLAN DE HOY · ${DN[tdi()].toUpperCase()}</span><h2>Día de descanso</h2><p class="muted">No tienes ningún entrenamiento asignado para hoy. Puedes elegir otra rutina o hacer un entrenamiento libre.</p><button class="secondary wide" data-view="routines">Organizar mi semana</button></article>`;
    $("idle-routines").innerHTML = db.routines
      .filter((r) => !planned || r.id !== planned.id)
      .map((r) => `<button class="secondary wide" data-id="${r.id}">${esc(r.name)} <small>${r.items.length} ejercicios</small></button>`)
      .join("") || '<p class="muted">Todavía no tienes otras rutinas. Créalas en la pestaña Rutinas.</p>';
    return;
  }
  const on = started(a);
  $("begin").hidden = on;
  $("pause-session").hidden = !on;
  $("pause-session").textContent = a.paused ? "Reanudar" : "Pausar";
  $("s-name").value = a.name;
  $("session-format").textContent = ({standard:"Series tradicionales",superset:"Superserie",triset:"Triserie",giant:"Serie gigante",circuit:"Circuito",amrap:"AMRAP",emom:"EMOM",e2mom:"E2MOM",tabata:"Tabata",for_time:"For Time",hiit:"HIIT",ladder:"Ladder",hybrid:"Híbrido"})[a.format || "standard"] + (a.rounds > 1 ? " · " + a.rounds + " rondas" : "");
  $("s-notes").value = a.notes;
  $("add-ex").innerHTML = exOptions();
  $("live-items").innerHTML = a.items
    .map((it, i) => {
      const e = ex(it.ex) || { name: "Ejercicio eliminado", type: "w" },
        pv = prevSets(it.ex),
        cur = it.rows.findIndex((r) => !r.done);
      const step = U() === "lb" ? 5 : 2.5;
      const suggestion = pv.length ? (pv.every(x=>x.reps>=8) ? Math.max(...pv.map(x=>x.weight))+ (U()==="lb"?2.5:1.25) : Math.max(...pv.map(x=>x.weight))) : 0;
      const pstats=prStats(it.ex);
      return `<article class="item" data-i="${i}"><div class="ihead"><h3>${esc(e.name)}</h3><button class="mini-x" data-act="rm" aria-label="Quitar ejercicio">✕</button></div>${it.note ? `<p class="muted">${esc(it.note)}</p>` : ""}${pv.length ? `<p class="prev-hint">Última vez: ${pv.map(s => show(s.weight)+"×"+s.reps).slice(0,3).join(" · ")}${pv.length>3?"…":""} · Sugerencia: ${show(suggestion)} ${U()}</p><p class="muted">Mejor 1RM estimado: ${show(pstats.oneRM)} ${U()}</p>` : ""}${e.how?`<details class="exercise-tech"><summary>Técnica del ejercicio</summary><p>${esc(e.how)}</p>${e.mistakes?`<small>Evita: ${esc(e.mistakes)}</small>`:""}</details>`:""}<div class="sets"><div class="srow head"><span>#</span><span>Ant.</span><span>Peso</span><span>${dl(e.type)}</span><span></span></div>${it.rows.map((r, j) => `<div class="srow ${r.done ? "done" : j === cur && on ? "cur" : ""}"><b>${j + 1}</b><em>${pv[j] ? show(pv[j].weight) + "×" + pv[j].reps : "–"}</em><div class="wctrl"><button type="button" class="wbtn" data-j="${j}" data-act="w-" aria-label="Bajar peso">−</button><input data-j="${j}" data-f="w" type="number" inputmode="decimal" step="${step}" value="${show(r.w)}" aria-label="Peso"><button type="button" class="wbtn" data-j="${j}" data-act="w+" aria-label="Subir peso">+</button></div><input data-j="${j}" data-f="r" type="number" inputmode="decimal" value="${r.r}" aria-label="Repeticiones"><button class="ck ${r.done ? "on" : ""}" data-j="${j}" data-act="ck" aria-label="Serie completada">✓</button></div>`).join("")}</div><div class="item-actions"><button class="secondary" data-act="add">+ Serie</button></div></article>`;
    })
    .join("");
  stats();
  tickAll();
}
$("idle-routines").onclick = (e) => {
  const b = e.target.closest("[data-id]");
  if (b) {
    const r = db.routines.find((x) => x.id === b.dataset.id);
    startSession(r.name, r.items);
  }
};
$("start-free").onclick = () => startSession();
$("live-items").addEventListener("input", (e) => {
  const a = e.target.closest("[data-i]"),
    f = e.target.dataset.f;
  if (!a || !f) return;
  const r = db.active.items[+a.dataset.i].rows[+e.target.dataset.j];
  if (f === "w") r.w = tokg(+e.target.value || 0);
  else r.r = +e.target.value || 0;
  save();
  stats();
});
$("live-items").addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"),
    a = e.target.closest("[data-i]");
  if (!b) return;
  const it = db.active.items[+a.dataset.i],
    act = b.dataset.act;
  if (act === "ck") {
    if (!started(db.active)) {
      if (!confirm("Aún no has iniciado el entrenamiento. ¿Iniciarlo ahora y marcar esta serie?")) return;
      $("begin").onclick();
    }
    const r = it.rows[+b.dataset.j];
    r.done = r.done ? 0 : 1;
    if (r.done) startRest(it.rest);
  }
  if (act === "w+" || act === "w-") {
    const r = it.rows[+b.dataset.j];
    const stepKg = 2.5;
    const delta = act === "w+" ? stepKg : -stepKg;
    r.w = Math.max(0, +(r.w + delta).toFixed(2));
  }
  if (act === "add") {
    const l = it.rows[it.rows.length - 1] || { w: 0, r: 10 };
    it.rows.push({ w: l.w, r: l.r, done: 0 });
  }
  if (act === "rm") {
    if (!confirm("¿Quitar este ejercicio de la sesión?")) return;
    db.active.items.splice(+a.dataset.i, 1);
  }
  save();
  renderTrain();
});
$("add-ex-btn").onclick = () => {
  const x = ex($("add-ex").value);
  db.active.items.push(mkItem({ ex: x.id, reps: x.type === "t" ? 30 : 10 }));
  save();
  renderTrain();
};
$("s-name").oninput = (e) => {
  db.active.name = e.target.value;
  save();
};
$("s-notes").oninput = (e) => {
  db.active.notes = e.target.value;
  save();
};
$("begin").onclick = () => {
  const a = db.active;
  a.go = 1;
  a.paused = 0;
  a.start = Date.now();
  save();
  unlock();
  wake();
  renderTrain();
};
$("pause-session").onclick = () => {
  pause(db.active);
  renderTrain();
};
$("finish-session").onclick = () => {
  const a = db.active;
  const collect = (all) => {
    const out = [];
    a.items.forEach((it) => {
      const e = ex(it.ex) || { name: "?" };
      it.rows.filter((r) => all || r.done).forEach((r, k) => out.push({ exerciseId: it.ex, exercise: e.name, weight: r.w, reps: r.r, number: k + 1 }));
    });
    return out;
  };
  let sets = collect(false);
  if (!sets.length) {
    if (!confirm("No marcaste ninguna serie con ✓. ¿Quieres guardar todas las series con los valores que ves?")) return;
    sets = collect(true);
    if (!sets.length) return alert("Añade al menos una serie para guardar el entrenamiento.");
  }
  const prNew = newPRs(sets);
  const w = { id: "w" + Date.now(), name: a.name.trim() || "Entrenamiento", date: new Date().toISOString(), duration: timer(a), prs: prNew, sets, notes: a.notes.trim() };
  db.workouts.push(w);
  db.active = null;
  if (!save()) {
    db.workouts.pop();
    db.active = a;
    renderTrain();
    alert("No se pudo guardar el entrenamiento en este navegador, así que NO se ha perdido: tu sesión sigue abierta.\n\nPrueba esto: abre LUDEX en Safari o Chrome (no dentro de WhatsApp ni en modo privado) y vuelve a pulsar Finalizar.\nSi sigue igual: Ajustes → Estado de guardado → Copiar informe.");
    return;
  }
  try { const snap = JSON.stringify({ t: Date.now(), v: VER, db: { ...db, active: null, run: null } }); if (snap.length < 1200000) localStorage.setItem("ludex_bak", snap); } catch (_) {}
  restEnd = 0;
  $("rest-panel").hidden = true;
  if (prNew.length && "Notification" in window && Notification.permission === "granted") { try { new Notification("¡Nuevo récord en LUDEX!", { body: prNew.join(" · "), icon: "./icons/icon-192-v2.png" }); } catch (_) {} }
  unwake();
  track("workout_done");
  toast(prNew.length ? (prNew.length === 1 ? "Nuevo récord: " + prNew[0] : "Nuevos récords: " + prNew.length) : "Entrenamiento guardado · " + sets.length + " series");
  go("progress");
};
$("discard-session").onclick = () => {
  if (!confirm("¿Descartar esta sesión? Se perderán las series registradas."))
    return;
  db.active = null;
  restEnd = 0;
  $("rest-panel").hidden = true;
  save();
  unwake();
  go("home");
};
/* Runners + GPS */
function pace(s, km) {
  if (!km) return "--";
  const p = Math.round(s / km);
  return Math.floor(p / 60) + ":" + String(p % 60).padStart(2, "0") + " /km";
}
let gpsWatch = null;
const haversine = (a, b) => {
  const R = 6371e3,
    toR = (d) => (d * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat),
    dLon = toR(b.lon - a.lon);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
};
function stopGps() {
  if (gpsWatch != null && navigator.geolocation) {
    try {
      navigator.geolocation.clearWatch(gpsWatch);
    } catch (e) {}
  }
  gpsWatch = null;
}
function startGps() {
  stopGps();
  if (!navigator.geolocation) {
    const el = $("gps-status");
    if (el) el.textContent = "GPS no disponible en este dispositivo. Puedes anotar la distancia al terminar.";
    return;
  }
  const el = $("gps-status");
  if (el) el.textContent = "Buscando señal GPS…";
  gpsWatch = navigator.geolocation.watchPosition(
    (pos) => {
      if (!db.run || db.run.fin || db.run.paused) return;
      const { latitude: lat, longitude: lon, accuracy } = pos.coords;
      if (!db.run.track) db.run.track = [];
      const pt = { lat, lon, t: Date.now(), acc: accuracy };
      const prev = db.run.track[db.run.track.length - 1];
      // Filter noisy points
      if (prev) {
        const d = haversine(prev, pt);
        if (d < 3 && accuracy > 30) return; // ignore tiny/noisy jumps
        if (d > 80 && accuracy > 25) return; // likely GPS jump
        db.run.gpsKm = (db.run.gpsKm || 0) + d / 1000;
      }
      db.run.track.push(pt);
      const distEl = $("run-dist");
      const paceEl = $("run-pace");
      if (distEl) distEl.innerHTML = (db.run.gpsKm || 0).toFixed(2) + " <span>km</span>";
      const sec = timer(db.run);
      if (paceEl) paceEl.innerHTML = pace(sec, db.run.gpsKm || 0).replace(" /km", "") + " <span>/km</span>";
      if (el) el.textContent = accuracy <= 20 ? "GPS activo · precisión ±" + Math.round(accuracy) + " m" : "GPS activo · mejorando precisión (±" + Math.round(accuracy) + " m)";
      save();
    },
    (err) => {
      if (el) el.textContent = "Sin permiso de ubicación o GPS no disponible. Puedes anotar km al terminar.";
    },
    { enableHighAccuracy: true, maximumAge: 2000, timeout: 15000 }
  );
}
function renderRun() {
  const r = db.run,
    fin = r && r.fin;
  $("run-idle").hidden = !!r;
  $("run-live").hidden = !r || !!fin;
  $("run-form").hidden = !fin;
  $("pause-run").textContent = r?.paused ? "Reanudar" : "Pausar";
  const wk = db.runs
      .filter((x) => Date.now() - new Date(x.date) < 6048e5)
      .reduce((a, x) => a + x.km, 0),
    tk = db.runs.reduce((a, x) => a + x.km, 0);
  $("run-week").textContent = wk.toFixed(1);
  $("run-total").textContent = tk.toFixed(1);
  $("run-count").textContent = db.runs.length;
  if (r && !fin) {
    const distEl = $("run-dist");
    const paceEl = $("run-pace");
    if (distEl) distEl.innerHTML = (r.gpsKm || 0).toFixed(2) + " <span>km</span>";
    if (paceEl) paceEl.innerHTML = pace(timer(r), r.gpsKm || 0).replace(" /km", "") + " <span>/km</span>";
  }
  $("run-list").innerHTML = db.runs.length
    ? [...db.runs]
        .reverse()
        .map(
          (x) =>
            `<article class="item"><h3>${x.km} km · ${fmt(x.duration)}</h3><p>${new Date(x.date).toLocaleDateString("es")} · ritmo ${pace(x.duration, x.km)}${x.gps ? " · GPS" : ""}${x.notes ? " · " + esc(x.notes) : ""}</p><div class="item-actions"><button class="secondary" data-gpx="${x.id}">GPX</button><button class="secondary" data-del="${x.id}">Eliminar</button></div></article>`
        )
        .join("")
    : '<div class="empty">Empieza una salida con GPS o importa un archivo GPX de tu reloj o app.</div>';
  tickAll();
}
function toGpx(run) {
  const pts = run.track || [];
  const trk = pts
    .map(
      (p) =>
        `<trkpt lat="${p.lat}" lon="${p.lon}"><time>${new Date(p.t).toISOString()}</time></trkpt>`
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="LUDEX" xmlns="http://www.topografix.com/GPX/1/1">
<trk><name>LUDEX run</name><trkseg>${trk}</trkseg></trk></gpx>`;
}
$("start-run").onclick = () => {
  db.run = { start: Date.now(), base: 0, paused: 0, gpsKm: 0, track: [] };
  save();
  wake();
  startGps();
  renderRun();
};
$("pause-run").onclick = () => {
  pause(db.run);
  if (db.run.paused) stopGps();
  else startGps();
  renderRun();
};
$("end-run").onclick = () => {
  stopGps();
  const d = timer(db.run);
  const km = +(db.run.gpsKm || 0).toFixed(2);
  db.run = {
    start: Date.now(),
    base: d * 1000,
    paused: 1,
    fin: 1,
    gpsKm: km,
    track: db.run.track || [],
  };
  save();
  renderRun();
  $("run-sum").textContent = "Tiempo: " + fmt(d) + (km ? " · GPS: " + km + " km" : "");
  if (km > 0) $("run-km").value = km;
  const exp = $("export-gpx");
  if (exp) exp.hidden = !(db.run.track && db.run.track.length > 2);
};
$("save-run").onclick = () => {
  const km = +$("run-km").value;
  if (!(km > 0)) return toast("Escribe la distancia en km");
  const d = timer(db.run);
  db.runs.push({
    id: "k" + Date.now(),
    date: new Date().toISOString(),
    duration: d,
    km: +km.toFixed(2),
    notes: $("run-notes").value.trim(),
    gps: !!(db.run.track && db.run.track.length),
    track: db.run.track || [],
  });
  db.run = null;
  stopGps();
  save();
  unwake();
  $("run-km").value = "";
  $("run-notes").value = "";
  renderRun();
  track("run_done"); toast("Carrera guardada · " + pace(d, km));
};
$("discard-run").onclick = () => {
  if (!confirm("¿Descartar esta carrera?")) return;
  db.run = null;
  stopGps();
  save();
  unwake();
  renderRun();
};
const exportGpxBtn = $("export-gpx");
if (exportGpxBtn)
  exportGpxBtn.onclick = () => {
    if (!db.run || !db.run.track) return;
    const blob = new Blob([toGpx(db.run)], { type: "application/gpx+xml" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ludex-run-" + new Date().toISOString().slice(0, 10) + ".gpx";
    a.click();
    URL.revokeObjectURL(a.href);
    toast("GPX listo para compartir");
  };
$("run-list").onclick = (e) => {
  const del = e.target.closest("[data-del]");
  const gpx = e.target.closest("[data-gpx]");
  if (del && confirm("¿Eliminar esta carrera?")) {
    db.runs = db.runs.filter((x) => x.id !== del.dataset.del);
    save();
    renderRun();
  }
  if (gpx) {
    const run = db.runs.find((x) => x.id === gpx.dataset.gpx);
    if (!run || !run.track || run.track.length < 2)
      return toast("Esta salida no tiene track GPS");
    const blob = new Blob([toGpx(run)], { type: "application/gpx+xml" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ludex-run-" + (run.date || "").slice(0, 10) + ".gpx";
    a.click();
    URL.revokeObjectURL(a.href);
    toast("GPX exportado");
  }
};
// Import GPX (basic lat/lon/time parser)
const gpxInput = $("import-gpx");
if (gpxInput)
  gpxInput.onchange = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    f.text().then((txt) => {
      try {
        const pts = [];
        const re = /<trkpt[^>]*lat="([^"]+)"[^>]*lon="([^"]+)"[^>]*>[\s\S]*?(?:<time>([^<]+)<\/time>)?/gi;
        let m;
        while ((m = re.exec(txt))) {
          pts.push({ lat: +m[1], lon: +m[2], t: m[3] ? Date.parse(m[3]) : Date.now() });
        }
        if (pts.length < 2) throw 0;
        let km = 0;
        for (let i = 1; i < pts.length; i++) km += haversine(pts[i - 1], pts[i]) / 1000;
        const duration = Math.max(1, Math.round((pts[pts.length - 1].t - pts[0].t) / 1000));
        db.runs.push({
          id: "k" + Date.now(),
          date: new Date(pts[0].t || Date.now()).toISOString(),
          duration,
          km: +km.toFixed(2),
          notes: "Importado GPX",
          gps: true,
          track: pts,
        });
        save();
        renderRun();
        toast("GPX importado · " + km.toFixed(2) + " km");
      } catch (err) {
        toast("No se pudo leer el GPX");
      }
      e.target.value = "";
    });
  };

/* Progreso */
const nk = (t) => String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function prKey(name, id) {
  if (id) return id;
  const e = all().find((x) => nk(x.name) === nk(name));
  return e ? e.id : "m:" + nk(name);
}
const better = (w, r, o) => !o || w > o.w || (w === o.w && r > o.r);
function recordKey(set) {
  return prKey(set.exercise || ex(set.exerciseId)?.name || "Ejercicio", set.exerciseId);
}
function prMap() {
  const m = {};
  const put = (key, n, w, r, date, src) => {
    if (w > 0 && better(w, r, m[key])) m[key] = { key, n, w, r, date, src };
  };
  db.workouts.forEach((wk) => wk.sets.forEach((set) => put(recordKey(set), set.exercise || ex(set.exerciseId)?.name || "Ejercicio", +set.weight || 0, +set.reps || 0, wk.date, "auto")));
  db.prs.forEach((p) => put(p.key || prKey(p.name), p.name, +p.w || 0, +p.r || 0, p.date, "manual"));
  return m;
}
function prHist(key) {
  const entries=[];
  db.workouts.forEach(wk=>wk.sets.forEach(set=>{if(recordKey(set)===key&&+set.weight>0)entries.push({w:+set.weight,r:+set.reps||0,date:wk.date,src:"auto"});}));
  db.prs.forEach(p=>{if((p.key || prKey(p.name))===key)entries.push({w:+p.w||0,r:+p.r||0,date:p.date,src:"manual",id:p.id});});
  return entries.sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,12);
}

function newPRs(sets) {
  const changed={};
  sets.forEach(s=>{
    const k=prKey(s.exercise,s.exerciseId), w=+s.weight||0, r=+s.reps||0, before=prStats(k), one=epley(w,r), volume=w*r;
    if(w<=0||r<=0)return;
    const flags=[];
    if(!before.entries||w>before.maxWeight)flags.push("peso máximo");
    if(!before.entries||r>before.maxReps)flags.push("repeticiones");
    if(!before.entries||volume>before.volume)flags.push("volumen por serie");
    if(one && (!before.entries||one>before.oneRM))flags.push("1RM estimado");
    if(flags.length){changed[k]=changed[k]||{name:s.exercise,flags:new Set()};flags.forEach(x=>changed[k].flags.add(x));}
  });
  return Object.values(changed).map(x=>x.name+" · nuevo récord de "+[...x.flags].join(", "));
}

function epley(w, r) { return r >= 1 && r <= 12 && w > 0 ? w * (1 + r / 30) : 0; }
function prStats(key) {
  const targetNames = new Set();
  const targetExercise = ex(key);
  if (targetExercise?.name) targetNames.add(nk(targetExercise.name));
  db.prs.forEach(p => { if ((p.key || prKey(p.name)) === key) targetNames.add(nk(p.name)); });
  db.workouts.forEach(wk => wk.sets.forEach(set => { if (recordKey(set) === key) { const name = set.exercise || ex(set.exerciseId)?.name; if (name) targetNames.add(nk(name)); } }));
  const matches = set => recordKey(set) === key || (!!(set.exercise || ex(set.exerciseId)?.name) && targetNames.has(nk(set.exercise || ex(set.exerciseId)?.name)));
  const entries=[];
  db.workouts.forEach(wk=>wk.sets.forEach(set=>{if(matches(set))entries.push({w:+set.weight||0,r:+set.reps||0});}));
  db.prs.forEach(p=>{if((p.key || prKey(p.name))===key || targetNames.has(nk(p.name)))entries.push({w:+p.w||0,r:+p.r||0});});
  const valid = entries.filter(x => x.w > 0 && x.r >= 1 && x.r <= 12);
  return {entries:entries.length,maxWeight:Math.max(0,...entries.map(x=>x.w)),maxReps:Math.max(0,...entries.filter(x=>x.w>0).map(x=>x.r)),oneRM:Math.max(0,...valid.map(x=>epley(x.w,x.r))),volume:Math.max(0,...entries.map(x=>x.w*x.r))};
}

function renderPR() {
  const L = Object.values(prMap()).sort((a, b) => new Date(b.date) - new Date(a.date));
  $("pr-list").innerHTML = L.length ? L.map((p) => {
    const hist = prHist(p.key), stats = prStats(p.key);
    const best1 = stats.oneRM, volume = stats.volume;
    return `<article class="pr-card"><div class="pr-card-head"><div><h3>${esc(p.n)}${p.src === "manual" ? ' <span class="tag">Manual</span>' : ""}</h3><small>${new Date(p.date).toLocaleDateString("es")}</small></div><b class="pr-best">${show(p.w)} ${U()} × ${p.r}</b></div><div class="pr-metrics"><span><small>Récord real</small><b>${show(p.w)} ${U()} × ${p.r}</b></span><span class="pr-one-rm"><small>1RM estimado</small><b>${best1 > 0 ? `${show(best1)} ${U()}` : "Sin datos"}</b></span><span><small>Volumen máximo/serie</small><b>${Math.round(show(volume))} ${U()}</b></span><span><small>Más repeticiones con peso</small><b>${stats.maxReps} reps</b></span></div><p class="muted pr-note">${best1 > 0 ? "El 1RM es una estimación, no un levantamiento real. Se estima con Epley para series de 1 a 12 repeticiones." : "Para calcular el 1RM estimado, registra una serie con peso y entre 1 y 12 repeticiones."}</p><details class="pr-history"><summary>Ver historial de marcas (${hist.length})</summary>${hist.map((h) => `<div class="hrow"><span>${new Date(h.date).toLocaleDateString("es")}${h.src === "manual" ? " · manual" : ""}</span><span>${show(h.w)} ${U()} × ${h.r}</span>${h.id ? `<button class="mini-x" data-prdel="${h.id}" aria-label="Eliminar récord">✕</button>` : "<i></i>"}</div>`).join("")}</details></article>`;
  }).join("") : '<div class="empty">Aún no hay récords. Registra series con peso o añade uno manualmente.</div>';
}


function paintUnits() {
  document.querySelectorAll(".unit-toggle [data-u]").forEach((b) => b.classList.toggle("on", b.dataset.u === U()));
  const l = $("pr-wl");
  if (l) l.textContent = "Peso (" + U() + ")";
  const ao = $("an-opt");
  if (ao) ao.checked = db.analytics !== 0;
  if ($("health") && document.querySelector("#settings.active")) renderHealth();
}
function setUnits(u) {
  db.units = u;
  save();
  const v = document.querySelector(".view.active");
  if (v) go(v.id, 1);
  if (typeof draft !== "undefined" && draft) renderBuilder();
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-u]");
  if (b) setUnits(b.dataset.u);
  const d = e.target.closest("[data-prdel]");
  if (d && confirm("¿Eliminar este récord manual?")) { db.prs = db.prs.filter((x) => x.id !== d.dataset.prdel); save(); renderPR(); }
});
$("pr-add").onclick = () => {
  $("pr-names").innerHTML = all().map((x) => `<option value="${esc(x.name)}">`).join("");
  $("pr-d").value = new Date().toISOString().slice(0, 10);
  $("pr-form").hidden = false; $("pr-add").hidden = true; paintUnits(); $("pr-name").focus();
};
$("pr-cancel").onclick = () => { $("pr-form").hidden = true; $("pr-add").hidden = false; };
$("pr-save").onclick = () => {
  const name = $("pr-name").value.trim(), w = +$("pr-w").value, r = Math.max(1, Math.round(+$("pr-r").value || 1));
  if (!name) return toast("Escribe el nombre del ejercicio");
  if (!(w > 0)) return toast("Escribe el peso del récord");
  const key = prKey(name);
  db.prs.push({ id: "p" + Date.now(), name: (ex(key) || {}).name || name, key, w: tokg(w), r, date: $("pr-d").value || new Date().toISOString().slice(0, 10) });
  save(); $("pr-name").value = ""; $("pr-w").value = ""; $("pr-r").value = 1; $("pr-cancel").onclick(); renderPR(); toast("Récord guardado");
};
const DAY3 = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
const tplItems = (t) => t.x.split(",").map((q) => { const [i, sr, r] = q.split(":"), [a, b] = sr.split("x"); return { ex: i, sets: +a, reps: +b, w: 0, rest: +r, note: "" }; });
function addTpl(t) {
  let r = db.routines.find((x) => x.tpl === t.id);
  if (!r) { r = { id: "r" + Date.now() + Math.floor(Math.random() * 999), name: t.n, notes: t.d, tpl: t.id, items: tplItems(t) }; db.routines.push(r); }
  return r;
}
function showRt(t) {
  window.rtChosen = 1;
  $("rt-mine").hidden = t !== "mine";
  $("rt-tpl").hidden = t !== "tpl";
  $("rt-market").hidden = t !== "market";
  $("rt-coach").hidden = t !== "coach";
  document.querySelectorAll("#rt-tabs [data-rt]").forEach((b) => b.classList.toggle("on", b.dataset.rt === t));
  if (t === "tpl") renderTpl();
  else if (t === "market") window.LUDEX_MARKET?.render();
  else if (t === "coach") window.LUDEX_COACH?.render();
  else renderRoutines();
}
function renderTpl() {
  const T = (id) => TPL.find((t) => t.id === id);
  $("prog-list").innerHTML = PROG.map((p, i) => `<article class="item"><h3>${esc(p.n)}</h3><p>${esc(p.d)}</p><p>${Object.keys(p.days).map((k) => DAY3[k] + " " + T(p.days[k]).n).join(" · ")}</p><div class="item-actions"><button class="primary" data-p="${i}">Aplicar a mi semana</button></div></article>`).join("");
  $("tpl-list").innerHTML = TPL.map((t) => `<article class="item"><div class="ihead"><h3>${esc(t.n)}</h3><span class="tag">${t.lv}</span></div><p>${esc(t.d)}</p><details><summary>${tplItems(t).length} ejercicios</summary>${tplItems(t).map((i) => `<div class="hrow"><span>${esc((ex(i.ex) || {}).name || i.ex)}</span><span>${i.sets} × ${i.reps}</span><i></i></div>`).join("")}</details><div class="item-actions"><button class="primary" data-t="${t.id}" data-a="go">Entrenar ahora</button><button class="secondary" data-t="${t.id}" data-a="add">Añadir a mis rutinas</button></div></article>`).join("");
}
$("rt-tabs").onclick = (e) => { const b = e.target.closest("[data-rt]"); if (b) showRt(b.dataset.rt); };
$("rt-tpl").onclick = (e) => {
  const b = e.target.closest("[data-t],[data-p]"); if (!b) return;
  if (b.dataset.p != null) {
    const p = PROG[+b.dataset.p];
    if (Object.keys(db.plan).length && !confirm("Esto reemplaza tu semana actual. ¿Continuar?")) return;
    db.plan = {}; Object.keys(p.days).forEach((k) => { db.plan[k] = addTpl(TPL.find((t) => t.id === p.days[k])).id; });
    save(); toast("Semana lista"); showRt("mine"); return;
  }
  const t = TPL.find((x) => x.id === b.dataset.t);
  if (b.dataset.a === "go") startSession(t.n, tplItems(t)); else { addTpl(t); save(); toast("Añadida a Mis rutinas"); }
};
function addCreateRow() {
  const q = $("pick-q").value.trim();
  $("pick-list").insertAdjacentHTML("beforeend", `<button type="button" class="pick create" data-new="1"><span>${q ? "Crear «" + esc(q) + "»" : "Crear ejercicio propio"}</span><small>¿No lo encuentras? Añádelo a tu biblioteca</small><b>＋</b></button>`);
}
$("pick-list").addEventListener("click", (e) => { if (e.target.closest("[data-new]")) { $("pick-new").hidden = false; $("pn-name").value = $("pick-q").value.trim(); $("pn-name").focus(); } });
$("pn-muscle").innerHTML = G.map((g) => `<option>${g}</option>`).join("");
$("pn-equip").innerHTML = EQ.map((g) => `<option>${g}</option>`).join("");
$("pn-cancel").onclick = () => { $("pick-new").hidden = true; };
$("pn-save").onclick = () => {
  const name = $("pn-name").value.trim(); if (!name) return toast("Escribe el nombre del ejercicio");
  const e = { id: "c" + Date.now(), name, muscle: $("pn-muscle").value, equip: $("pn-equip").value, type: "w", how: "Realiza el movimiento con control y un rango cómodo.", mistakes: "Evita el impulso y cualquier dolor.", custom: 1 };
  db.custom.push(e); draft.items.push({ ex: e.id, sets: 3, reps: 10, w: 0, rest: 90, note: "" });
  save(); $("pick-new").hidden = true; $("pick-q").value = ""; renderBuilder(); renderPick(); toast("Ejercicio creado y añadido");
};
$("lib-add").onclick = () => { $("custom-exercise-name").scrollIntoView({ behavior: "smooth" }); $("custom-exercise-name").focus(); };
$("sess-new").onclick = () => { go("library"); setTimeout(() => { $("custom-exercise-name").scrollIntoView({ behavior: "smooth" }); $("custom-exercise-name").focus(); }, 60); };
function drawStrength(){const sel=$("strength-exercise"),out=$("strength-chart");if(!sel||!out)return;const id=sel.value;const rows=[];db.workouts.forEach(w=>w.sets.forEach(s=>{if(s.exerciseId===id){const one=epley(+s.weight||0,+s.reps||0);if(one)rows.push({date:w.date,one});}}));const byDate={};rows.forEach(x=>{const d=new Date(x.date).toLocaleDateString("es",{day:"numeric",month:"short"});byDate[d]=Math.max(byDate[d]||0,x.one);});const vals=Object.entries(byDate).slice(-10);const max=Math.max(1,...vals.map(x=>x[1]));const recent=vals.slice(-3).map(x=>x[1]);const trend=recent.length>=3?(recent[2]>recent[0]*1.01?"Tu fuerza estimada está progresando.":recent[2]<recent[0]*.99?"Tu última tendencia está bajando; revisa recuperación y técnica.":"Posible estancamiento: tus últimas marcas están muy parecidas."):"Necesitas al menos tres registros para detectar una tendencia.";out.innerHTML=vals.length?vals.map(([d,v])=>`<div class="bar-wrap"><small>${show(v)} ${U()}</small><div class="bar" style="height:${Math.max(5,v/max*90)}px"></div><small>${d}</small></div>`).join("")+`<p class="muted strength-trend">${trend}</p>`:'<p class="muted">Registra entrenamientos para ver tu evolución del 1RM estimado.</p>';}
function renderProgress() {
  const range=$("progress-range")?.value||"30", cutoff=range==="all"?0:Date.now()-Number(range)*86400000;
  const filtered=db.workouts.filter(w=>new Date(w.date).getTime()>=cutoff);
  const t={count:filtered.length,time:filtered.reduce((a,w)=>a+(w.duration||0),0),volume:filtered.reduce((a,w)=>a+vol(w.sets),0)};
  $("p-count").textContent = t.count;
  $("p-sets").textContent = filtered.reduce((a, w) => a + w.sets.length, 0);
  $("p-volume").textContent = Math.round(t.time / 60);
  $("p-unit").textContent = "min";
  // Optional streak display if element exists
  const stEl = $("p-streak");
  if (stEl) stEl.textContent = streak();
  const mon = monday(),
    wk = Array.from({ length: 8 }, (_, i) => {
      const a = new Date(mon);
      a.setDate(a.getDate() - 7 * (7 - i));
      const b = new Date(a);
      b.setDate(b.getDate() + 7);
      return {
        a,
        n: db.workouts.filter((w) => {
          const d = new Date(w.date);
          return d >= a && d < b;
        }).length,
      };
    }),
    max = Math.max(1, ...wk.map((x) => x.n));
  $("volume-chart").innerHTML = db.workouts.length
    ? wk
        .map(
          (x) =>
            `<div class="bar-wrap"><small>${x.n}</small><div class="bar" style="height:${Math.max(4, (x.n / max) * 90)}px"></div><small>${x.a.getDate()}/${x.a.getMonth() + 1}</small></div>`,
        )
        .join("")
    : '<span class="muted">Aún no hay datos para mostrar.</span>';
  const lastW=db.workouts[db.workouts.length-1], prevW=db.workouts[db.workouts.length-2];
  if($("latest-workout-summary")) $("latest-workout-summary").innerHTML=lastW?`<h3>${esc(lastW.name)}</h3><p class="muted">${new Date(lastW.date).toLocaleDateString("es")} · ${fmt(lastW.duration||0)}</p><div class="summary-grid"><div><b>${lastW.sets.length}</b><small>series</small></div><div><b>${Math.round(show(vol(lastW.sets)))} ${U()}</b><small>volumen</small></div><div><b>${lastW.prs?.length||0}</b><small>récords nuevos</small></div></div><p class="muted">${prevW?`Comparación con la sesión anterior: ${vol(lastW.sets)>=vol(prevW.sets)?"más":"menos"} volumen (${Math.round(show(vol(lastW.sets)-vol(prevW.sets)))} ${U()} de diferencia).`:"Esta es tu primera sesión registrada."}</p>`:'<p class="muted">Tu resumen aparecerá después de entrenar.</p>';
  const allVol=filtered.reduce((a,w)=>a+vol(w.sets),0);
  if($("p-total-volume")) $("p-total-volume").textContent=Math.round(show(allVol)).toLocaleString("es")+" "+U();
  if($("p-average")) $("p-average").textContent=(db.workouts.length? (filtered.length/(range==="all"?Math.max(1,db.workouts.length/4.3):Math.max(1,Number(range)/7))):0).toFixed(1);
  if($("p-streak-detail")) $("p-streak-detail").textContent=streak()+" días";
  if($("p-muscles")){const counts={};filtered.forEach(w=>w.sets.forEach(s=>{const e=ex(s.exerciseId);if(e)counts[e.muscle]=(counts[e.muscle]||0)+s.weight*s.reps;}));$("p-muscles").innerHTML=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([m,v])=>`<div class="muscle-line"><span>${esc(m)}</span><b>${Math.round(show(v))} ${U()}</b></div>`).join("")||'<p class="muted">Aún no hay datos musculares.</p>';}
  if($("groups-undertrained")){const freq={};G.filter(x=>!['Cardio','Movilidad'].includes(x)).forEach(x=>freq[x]=0);filtered.forEach(w=>w.sets.forEach(s=>{const e=ex(s.exerciseId);if(e&&freq[e.muscle]!=null)freq[e.muscle]++;}));$("groups-undertrained").innerHTML=Object.entries(freq).sort((a,b)=>a[1]-b[1]).slice(0,4).map(([m,n])=>`<div class="muscle-line"><span>${esc(m)}</span><b>${n} series</b></div>`).join("");}
  if($("activity-calendar")){const trained=new Set(db.workouts.map(w=>{const d=new Date(w.date);d.setHours(0,0,0,0);return d.getTime();}));const today=new Date();today.setHours(0,0,0,0);$("activity-calendar").innerHTML=Array.from({length:28},(_,i)=>{const d=new Date(today);d.setDate(today.getDate()-(27-i));const ok=trained.has(d.getTime());return `<div class="calendar-day ${ok?"trained":"rest"}" title="${d.toLocaleDateString("es")}: ${ok?"Entrenamiento":"Descanso"}"><small>${d.getDate()}</small><i>${ok?"✓":"·"}</i></div>`;}).join("");}
  const target=$("goal-weekly");if(target)target.value=db.goals?.weekly||db.profile.target||4;
  const exerciseOptions=all().map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("");
  if($("strength-exercise")){const cur=$("strength-exercise").value;$("strength-exercise").innerHTML=exerciseOptions; if(cur)$("strength-exercise").value=cur; drawStrength();}
  if($("goal-exercise")){const cur=db.goals?.targetExercise||$("goal-exercise").value;$("goal-exercise").innerHTML='<option value="">Selecciona un ejercicio</option>'+exerciseOptions;$("goal-exercise").value=cur||"";}
  if($("goal-1rm"))$("goal-1rm").value=db.goals?.targetOneRM?show(db.goals.targetOneRM):"";
  if($("goal-progress")){const key=db.goals?.targetExercise,target=db.goals?.targetOneRM||0,cur=key?prStats(key).oneRM:0;$("goal-progress").innerHTML=target&&key?`<p class="muted">Objetivo de fuerza: ${esc(ex(key)?.name||"Ejercicio")} · ${show(cur)} / ${show(target)} ${U()}</p><div class="goal-track"><i style="width:${Math.min(100,cur/target*100)}%"></i></div>`:'<p class="muted">Añade un objetivo de 1RM para seguir tu evolución de fuerza.</p>'; }
  if($("goal-body-weight"))$("goal-body-weight").value=db.goals?.targetBodyWeight?show(db.goals.targetBodyWeight):"";
  const latest=db.bodyLogs?.slice(-1)[0];if($("body-latest"))$("body-latest").textContent=latest?`${latest.weight?show(latest.weight)+" "+U():""}${latest.fat?" · "+latest.fat+"% grasa":""} · ${new Date(latest.date).toLocaleDateString("es")}`:"Sin registros corporales";
  if($("body-history"))$("body-history").innerHTML=(db.bodyLogs||[]).slice().reverse().map(x=>`<div class="hrow"><span>${new Date(x.date).toLocaleDateString("es")}</span><span>${x.weight?show(x.weight)+" "+U():"—"}${x.fat?" · "+x.fat+"%":""}${x.waist?" · Cintura "+x.waist+" cm":""}${x.chest?" · Pecho "+x.chest+" cm":""}${x.arm?" · Brazo "+x.arm+" cm":""}${x.leg?" · Pierna "+x.leg+" cm":""}</span><i></i></div>`).join("")||'<p class="muted">Puedes registrar tu peso y medidas cuando quieras.</p>';
  if($("body-gallery"))$("body-gallery").innerHTML=(db.bodyLogs||[]).filter(x=>x.photo).slice().reverse().map(x=>`<figure><img src="${x.photo}" alt="Foto de evolución"><figcaption>${new Date(x.date).toLocaleDateString("es")}</figcaption></figure>`).join("");
  renderPR();
  $("history-list").innerHTML = filtered.length
    ? [...filtered]
        .reverse()
        .map(
          (w) =>
            `<article class="item"><h3>${esc(w.name)}${w.prs && w.prs.length ? ' <span class="tag">PR · ' + w.prs.length + "</span>" : ""}</h3><p>${new Date(w.date).toLocaleString("es")} · ${fmt(w.duration || 0)} · ${w.sets.length} series</p>${w.notes ? `<p>${esc(w.notes)}</p>` : ""}<div class="item-actions"><button class="secondary" data-del="${w.id}">Eliminar</button></div></article>`,
        )
        .join("")
    : '<div class="empty">Tu historial aparecerá aquí después de tu primer entrenamiento.</div>';
  $("p-km").textContent = db.runs.reduce((a, x) => a + x.km, 0).toFixed(1);
}
if($("progress-range")) $("progress-range").onchange=renderProgress;
if($("strength-exercise")) $("strength-exercise").onchange=drawStrength;
if($("save-goals")) $("save-goals").onclick=()=>{db.goals=db.goals||{};db.goals.weekly=Math.max(1,Math.min(14,+$("goal-weekly").value||4));db.goals.targetExercise=$("goal-exercise").value;db.goals.targetOneRM=tokg(+$("goal-1rm").value||0);db.goals.targetBodyWeight=tokg(+$("goal-body-weight").value||0);db.profile.target=db.goals.weekly;save();renderProgress();toast("Objetivos guardados");};
let bodyPhotoData="";
if($("body-photo")) $("body-photo").onchange=e=>{const f=e.target.files?.[0];if(!f)return;const im=new Image(),url=URL.createObjectURL(f);im.onload=()=>{const c=document.createElement("canvas"),scale=Math.min(1,640/Math.max(im.width,im.height));c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext("2d").drawImage(im,0,0,c.width,c.height);bodyPhotoData=c.toDataURL("image/jpeg",.68);URL.revokeObjectURL(url);};im.src=url;};
if($("body-save")) $("body-save").onclick=()=>{const w=+$("body-weight").value,f=+$("body-fat").value;if(!w&&!f)return toast("Introduce al menos un dato");db.bodyLogs=db.bodyLogs||[];db.bodyLogs.push({date:new Date().toISOString(),weight:w?tokg(w):0,fat:f||0,waist:+$("body-waist").value||0,chest:+$("body-chest").value||0,arm:+$("body-arm").value||0,leg:+$("body-leg").value||0,photo:bodyPhotoData});bodyPhotoData="";save();["body-weight","body-fat","body-waist","body-chest","body-arm","body-leg"].forEach(id=>$(id).value="");renderProgress();toast("Medición guardada");};
$("history-list").onclick = (e) => {
  const b = e.target.closest("[data-del]");
  if (b && confirm("¿Eliminar este entrenamiento del historial?")) {
    db.workouts = db.workouts.filter((x) => x.id !== b.dataset.del);
    save();
    renderProgress();
  }
};
/* Perfil */
const DAYS = ["L", "M", "X", "J", "V", "S", "D"],
  age = (b) => {
    if (!b) return "";
    const d = new Date(b),
      n = new Date();
    let a = n.getFullYear() - d.getFullYear();
    if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--;
    return a >= 0 && a < 120 ? a : "";
  },
  bmi = (w, h) => (w && h ? w / (h / 100) ** 2 : 0);
function fillProfile() {
  const p = db.profile,
    v = (i, x) => ($(i).value = x ?? ""),
    chips = (l, sel, f) =>
      l
        .map(
          (d, i) =>
            `<label class="chip2"><input type="checkbox" value="${f(d, i)}" ${sel.includes(f(d, i)) ? "checked" : ""}><span>${d}</span></label>`,
        )
        .join("");
  v("pf-name", p.name);
  v("pf-email", p.email);
  v("pf-phone", p.phone);
  v("pf-birth", p.birth);
  v("pf-sex", p.sex || "");
  v("pf-height", p.height || "");
  v("pf-weight", p.bodyweight ? show(p.bodyweight) : "");
  v("pf-goal", p.goal || "Ganar músculo");
  v("pf-level", p.level || "Principiante");
  v("profile-units", U());
  if ($("settings-units")) v("settings-units", U());
  v("pf-target", p.target || 4);
  v("pf-notes", p.notes);
  $("bw-label").textContent = `Peso corporal (${U()})`;
  $("pf-days").innerHTML = chips(DAYS, p.days || [], (d, i) => i);
  $("pf-equip").innerHTML = chips(EQ, p.equip || [], (d) => d);
  $("app-ver").textContent = VER;
  if ($("app-changelog")) $("app-changelog").textContent = "Catálogo ampliado, formatos CrossFit e híbridos, imágenes de ejercicios y Estudio para entrenadores con programas multisemana, clientes y seguimiento.";
  drawCard();
}
function fillSettings() {
  if ($("settings-units")) $("settings-units").value = U();
  if ($("app-ver")) $("app-ver").textContent = VER;
  if ($("app-changelog")) $("app-changelog").textContent = "Catálogo ampliado, formatos CrossFit e híbridos, imágenes de ejercicios y Estudio para entrenadores con programas multisemana, clientes y seguimiento.";
  if ($("settings-theme-toggle")) $("settings-theme-toggle").textContent = db.theme === "light" ? "Cambiar a tema oscuro" : "Cambiar a tema claro";
  if ($("settings-accent")) $("settings-accent").value = db.accent || "green";
  const m=db.motivation||(db.motivation={favorites:[],notifications:true,lastNotified:""});
  if($("motivation-notifications")) $("motivation-notifications").checked=m.notifications!==false;
  if($("motivation-permission")) $("motivation-permission").textContent=("Notification" in window)?(Notification.permission==="granted"?"Permiso de notificaciones concedido":Notification.permission==="denied"?"Notificaciones bloqueadas en el navegador":"Permiso aún no solicitado"):"Este navegador no admite notificaciones";
  if($("motivation-favorites")) $("motivation-favorites").innerHTML=(m.favorites||[]).map(q=>`<div class="hrow"><span>${esc(q)}</span><button class="mini-x" data-remove-quote="${esc(q)}">✕</button></div>`).join("")||'<p class="muted">Todavía no tienes frases guardadas.</p>';
  status();
}
if($("motivation-notifications")) $("motivation-notifications").onchange=e=>{db.motivation.notifications=e.target.checked;save();};
if($("motivation-enable")) $("motivation-enable").onclick=async()=>{if(!("Notification" in window))return toast("Notificaciones no disponibles en este navegador");const p=await Notification.requestPermission();$("motivation-permission").textContent=p==="granted"?"Permiso de notificaciones concedido":p==="denied"?"Permiso bloqueado; actívalo desde el navegador":"Permiso no concedido";if(p==="granted"){db.motivation.notifications=true;save();notifyDailyMotivation();toast("Notificaciones activadas");}};
if($("motivation-favorites")) $("motivation-favorites").onclick=e=>{const b=e.target.closest("[data-remove-quote]");if(!b)return;db.motivation.favorites=db.motivation.favorites.filter(x=>x!==b.dataset.removeQuote);save();fillSettings();};
$("settings-units").onchange = (e) => setUnits(e.target.value);
function drawCard() {
  const p = db.profile,
    a = age(p.birth),
    b = bmi(p.bodyweight, p.height),
    t = totals();
  renderAvatar();
  $("pc-name").textContent = p.name || "Tu nombre";
  $("pc-goal").textContent = p.goal || "Define tu objetivo";
  $("pc-stats").innerHTML = [
    ["Edad", a || "–"],
    ["Estatura", p.height ? p.height + " cm" : "–"],
    ["Peso", p.bodyweight ? show(p.bodyweight) + " " + U() : "–"],
    ["IMC", b ? b.toFixed(1) : "–"],
    ["Sesiones", t.count],
    ["Km", db.runs.reduce((x, r) => x + r.km, 0).toFixed(1)],
  ]
    .map((x) => `<div><b>${x[1]}</b><small>${x[0]}</small></div>`)
    .join("");
}
$("profile-form").onsubmit = (e) => {
  e.preventDefault();
  const g = (i) => $(i).value.trim(),
    c = (i) => [...$(i).querySelectorAll("input:checked")].map((x) => x.value),
    bw = +$("pf-weight").value;
  db.units = $("profile-units").value;
  db.profile = {
    photo: db.profile.photo,
    name: g("pf-name"),
    email: g("pf-email"),
    phone: g("pf-phone"),
    birth: $("pf-birth").value,
    sex: $("pf-sex").value,
    height: +$("pf-height").value || 0,
    bodyweight: bw ? tokg(bw) : 0,
    goal: $("pf-goal").value,
    level: $("pf-level").value,
    target: +$("pf-target").value || 4,
    days: c("pf-days").map(Number),
    equip: c("pf-equip"),
    notes: g("pf-notes"),
  };
  save();
  fillProfile();
  toast("Perfil guardado");
};
$("pf-photo").onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const im = new Image();
  im.onload = () => {
    const c = document.createElement("canvas"),
      m = Math.min(im.width, im.height);
    c.width = c.height = 160;
    c.getContext("2d").drawImage(
      im,
      (im.width - m) / 2,
      (im.height - m) / 2,
      m,
      m,
      0,
      0,
      160,
      160,
    );
    db.profile.photo = c.toDataURL("image/jpeg", 0.8);
    save();
    drawCard();
    URL.revokeObjectURL(im.src);
  };
  im.src = URL.createObjectURL(f);
  e.target.value = "";
};
$("suggestion-form").onsubmit = async (e) => {
  e.preventDefault();
  const text = $("suggestion-text").value.trim();
  if (!text) return;
  const label = $("suggestion-type").value, contact = ($("suggestion-contact").value || "").trim();
  const kind = /error/i.test(label) ? "error" : /integraci/i.test(label) ? "otro" : "idea";
  db.suggestions = db.suggestions || [];
  db.suggestions.push({ type: label, message: text, contact, version: VER, date: new Date().toISOString() });
  save();
  $("suggestion-text").value = "";
  const fb = $("suggestion-feedback");
  fb.textContent = "Guardando…";
  const r = await cloudSuggestion(kind, "[" + label + "] " + text, contact);
  fb.textContent = r === "sent" ? "Enviada. ¡Gracias por ayudar a mejorar LUDEX!" : r === "queued" ? "Guardada. Se enviará sola cuando haya conexión." : "Sugerencia guardada en este dispositivo.";
  toast("¡Gracias por ayudar a mejorar LUDEX!");
};
$("test-sound").onclick = () => unlock().then(beep);
$("export-data").onclick = () => {
  const u = URL.createObjectURL(
      new Blob([JSON.stringify(db, null, 2)], { type: "application/json" }),
    ),
    a = document.createElement("a");
  a.href = u;
  a.download =
    "LUDEX-respaldo-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  URL.revokeObjectURL(u);
  toast("Copia de seguridad preparada");
};
$("import-data").onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  f.text()
    .then((t) => {
      const d = JSON.parse(t);
      if (
        !d ||
        !Array.isArray(d.workouts) ||
        !Array.isArray(d.routines || d.routines)
      )
        throw 0;
      if (
        !confirm(
          "Esto reemplazará los datos actuales por los de la copia. ¿Continuar?",
        )
      )
        return;
      try {
        localStorage.setItem("ludex_v020_backup", JSON.stringify(db));
      } catch (_) {}
      db = norm(d);
      save();
      toast("Copia restaurada");
      go("home");
    })
    .catch(() => toast("El archivo no es una copia válida de LUDEX"))
    .finally(() => (e.target.value = ""));
};
function applyTheme(theme) {
  document.body.classList.toggle("light", theme === "light");
  db.theme = theme === "light" ? "light" : "dark";
  const control = $("settings-theme-toggle");
  if (control) control.textContent = db.theme === "light" ? "Cambiar a tema oscuro" : "Cambiar a tema claro";
  save();
}
function applyAccent(accent, persist = true) {
  const value = ["green", "bronze", "crimson", "steel"].includes(accent) ? accent : "green";
  document.body.classList.remove("accent-bronze", "accent-crimson", "accent-steel");
  if (value !== "green") document.body.classList.add("accent-" + value);
  db.accent = value;
  if ($("settings-accent")) $("settings-accent").value = value;
  if (persist) save();
}
$("settings-theme-toggle").onclick = () => applyTheme(db.theme === "light" ? "dark" : "light");
if ($("settings-accent")) $("settings-accent").onchange = (e) => applyAccent(e.target.value);
function status() {
  const el = $("connection-detail");
  if (el) el.textContent = navigator.onLine ? "Con conexión" : "Sin conexión · modo local disponible";
  paintOffline();
}
addEventListener("online", status);
addEventListener("offline", status);
let ip;
$("install-button").onclick = () => {
  if (ip) {
    ip.prompt();
    ip = null;
  }
};
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  ip = e;
  $("install-button").hidden = false;
});
$("pick-g").innerHTML =
  "<option>Todos</option>" + G.map((g) => `<option>${g}</option>`).join("");
const coachCategories = [...new Set(all().map(x => x.category).filter(Boolean))].sort();
$("pick-category").innerHTML = "<option value=\"Todos\">Todas las categorías</option>" + coachCategories.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join("");
$("exercise-category-filter").innerHTML = "<option value=\"Todos\">Todas las categorías</option>" + coachCategories.map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join("");
$("eq-filter").innerHTML =
  "<option>Todos</option>" + EQ.map((g) => `<option>${g}</option>`).join("");
$("custom-muscle").innerHTML = G.map((g) => `<option>${g}</option>`).join("");
$("custom-equipment").innerHTML = EQ.map((g) => `<option>${g}</option>`).join(
  "",
);
if (db.theme === "light") document.body.classList.add("light");
applyAccent(db.accent, false);
if ($("settings-theme-toggle")) $("settings-theme-toggle").textContent = db.theme === "light" ? "Cambiar a tema oscuro" : "Cambiar a tema claro";
status();
renderHome();
if (db.active || db.run) wake();
try {
  navigator.storage?.persist?.();
} catch (e) {}
let ludexRegistration = null;
let reloadingForUpdate = false;
let manualUpdateCheck = false;
async function paintOffline() {
  const el = $("connection-detail");
  if (!el) return;
  let ok = false;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const keys = (await caches.keys()).filter((k) => k.startsWith("ludex-shell-"));
    ok = !!(reg && reg.active) && keys.length > 0;
  } catch (e) {}
  let n = $("offline-ready");
  if (!n) { n = document.createElement("small"); n.id = "offline-ready"; n.style.display = "block"; el.parentElement.appendChild(n); }
  n.textContent = ok ? "Lista para usarse sin conexión" : "Ábrela una vez con Internet para poder usarla sin conexión";
}
if ("serviceWorker" in navigator) navigator.serviceWorker.ready.then(paintOffline).catch(() => {});
async function checkForLudexUpdate(manual = false) {
  const feedback = $("update-feedback");
  if (manual && feedback) feedback.textContent = navigator.onLine ? "Comprobando actualizaciones…" : "Sin conexión. Conéctate a Internet para buscar actualizaciones.";
  if (!navigator.onLine) { if (manual) toast("Sin conexión a Internet"); return; }
  try {
    if (!("serviceWorker" in navigator)) { if (manual && feedback) feedback.textContent = "Este navegador no permite actualizaciones automáticas."; return; }
    if (!ludexRegistration) ludexRegistration = await navigator.serviceWorker.register("./service-worker.js", { updateViaCache: "none" });
    const before = ludexRegistration.waiting || null;
    await Promise.race([ludexRegistration.update(), new Promise((_, no) => setTimeout(() => no(new Error("tiempo agotado")), 15000))]);
    const waiting = ludexRegistration.waiting;
    if (waiting) {
      if (manual && feedback) feedback.textContent = "Actualización encontrada. Aplicándola…";
      waiting.postMessage("skip");
    } else if (manual && feedback) {
      feedback.textContent = before ? "Actualización aplicada." : "LUDEX ya está actualizada.";
      toast(before ? "Actualización aplicada" : "LUDEX está al día");
    }
  } catch (error) {
    if (manual && feedback) feedback.textContent = "No se pudo comprobar. Revisa tu conexión e inténtalo de nuevo.";
    if (manual) toast("No se pudo buscar actualizaciones");
  }
}
$("check-updates").onclick = () => checkForLudexUpdate(true);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && document.querySelector("#home.view.active")) renderHome();
});

if ("serviceWorker" in navigator) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloadingForUpdate) return;
    if (db.active || db.run) { window.ludexPendingReload = true; return; }
    reloadingForUpdate = true;
    location.reload();
  });
  addEventListener("load", () => checkForLudexUpdate(false), { once: true });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkForLudexUpdate(false); });
  addEventListener("online", () => checkForLudexUpdate(false));
}

["r-name", "pn-name", "custom-exercise-name", "pf-name", "s-name", "pr-name"].forEach((i) => { const e = $(i); if (e) e.setAttribute("maxlength", "80"); });

// Si otra pestaña o ventana (p. ej. la app instalada y Safari) guarda datos, tomamos siempre lo más reciente para no pisarlos.
addEventListener("storage", (e) => {
  if (e.key !== KEY || !e.newValue) return;
  const a = db.active, r = db.run;
  try { db = norm(JSON.parse(e.newValue)); } catch (_) { return; }
  if (a) db.active = a;
  if (r) db.run = r;
  const v = document.querySelector(".view.active");
  if (v && !(typeof draft !== "undefined" && draft)) go(v.id, 1);
});

/* Estado de guardado: avisa si el navegador no puede conservar los datos y genera un informe para soporte */
const UA = navigator.userAgent || "";
const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|TikTok|Telegram|WhatsApp/i.test(UA);
const IS_IOS = /iPad|iPhone|iPod/.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const IS_STANDALONE = !!(navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches));
function storageTest() {
  try { const k = "ludex_probe"; localStorage.setItem(k, String(Date.now())); const ok = localStorage.getItem(k) !== null; localStorage.removeItem(k); return ok; } catch (_) { return false; }
}
function healthBanner() {
  const b = $("health-banner"), t = $("hb-t");
  if (!b) return;
  let msg = "", bad = false;
  if (!storageTest()) { msg = "Este navegador no deja guardar datos (¿modo privado o almacenamiento lleno?). Ábrelo en Safari o Chrome normal; mientras tanto, tus entrenamientos NO se conservarán."; bad = true; }
  else if (IN_APP) { msg = "Estás en el navegador de otra app (WhatsApp, Facebook…). Tus datos pueden no conservarse: abre este enlace en Safari o Chrome."; bad = true; }
  else if (IS_IOS && !IS_STANDALONE && db.workouts && db.workouts.length) {
    let d = 0; try { d = +localStorage.getItem("ludex_tip") || 0; } catch (_) {}
    if (Date.now() - d > 12096e5) msg = "Para que iOS no borre tus datos, instala LUDEX: toca Compartir y luego «Añadir a pantalla de inicio».";
  }
  b.hidden = !msg; b.classList.toggle("bad", bad); t.textContent = msg;
}
async function healthInfo() {
  const bak = (() => { try { const x = JSON.parse(localStorage.getItem("ludex_bak") || "null"); return x && x.db ? { n: (x.db.workouts || []).length, t: x.t } : null; } catch (_) { return null; } })();
  const o = {
    Versión: VER, Guardado: storageTest() ? "funciona" : "NO FUNCIONA", Instalada: IS_STANDALONE ? "sí" : "no",
    "Navegador de otra app": IN_APP ? "sí" : "no", Sistema: IS_IOS ? "iOS" : /Android/.test(UA) ? "Android" : "otro",
    Entrenamientos: db.workouts.length, "Último guardado": db.lastSave ? new Date(db.lastSave).toLocaleString("es") : "nunca",
    "Tamaño de los datos": Math.round(JSON.stringify(db).length / 1024) + " KB", "Copia automática": bak ? bak.n + " entrenamientos (" + new Date(bak.t).toLocaleDateString("es") + ")" : "ninguna",
  };
  try { o["Almacenamiento persistente"] = navigator.storage && navigator.storage.persisted ? (await navigator.storage.persisted() ? "sí" : "no") : "no disponible"; } catch (_) {}
  try { const e = await navigator.storage.estimate(); o["Espacio usado"] = Math.round(e.usage / 1024) + " KB de " + Math.round(e.quota / 1048576) + " MB"; } catch (_) {}
  try { const r = await navigator.serviceWorker.getRegistration(); o["Uso sin conexión"] = r && r.active ? "lista" : "no"; } catch (_) {}
  o["Navegador"] = UA.slice(0, 120);
  return { o, bak };
}
async function renderHealth() {
  const { o, bak } = await healthInfo();
  $("health-sum").textContent = (o.Guardado === "funciona" ? "El guardado funciona. " : "El guardado NO funciona en este navegador. ") + o.Entrenamientos + " entrenamientos guardados · último guardado: " + o["Último guardado"] + ".";
  $("health-bak").hidden = !(bak && bak.n > db.workouts.length);
  if (bak) $("health-bak-t").textContent = "Hay una copia automática con " + bak.n + " entrenamientos (tienes " + db.workouts.length + ").";
}
$("health-test").onclick = () => { const ok = storageTest(); toast(ok ? "El guardado funciona correctamente" : "Este navegador NO permite guardar datos"); renderHealth(); healthBanner(); };
$("health-copy").onclick = async () => {
  const { o } = await healthInfo();
  const txt = "Informe de guardado LUDEX\n" + Object.entries(o).map(([k, v]) => k + ": " + v).join("\n");
  try { await navigator.clipboard.writeText(txt); toast("Informe copiado: pégalo en el chat"); } catch (_) { const t = document.createElement("textarea"); t.value = txt; document.body.append(t); t.select(); try { document.execCommand("copy"); toast("Informe copiado: pégalo en el chat"); } catch (__) { alert(txt); } t.remove(); }
};
$("health-restore").onclick = () => {
  try { const x = JSON.parse(localStorage.getItem("ludex_bak")); if (!confirm("Esto reemplaza tus datos actuales por la copia automática (" + (x.db.workouts || []).length + " entrenamientos). ¿Continuar?")) return; db = norm(x.db); save(); toast("Copia restaurada"); go("home"); } catch (_) { toast("No se pudo restaurar la copia"); }
};
$("hb-x").onclick = () => { try { localStorage.setItem("ludex_tip", String(Date.now())); } catch (_) {} $("health-banner").hidden = true; };
healthBanner();

$("an-opt").onchange = (e) => {
  db.analytics = e.target.checked ? 1 : 0;
  if (!e.target.checked) { try { localStorage.removeItem("ludex_out_e"); } catch (_) {} }
  save();
};
if (typeof trackOpen === "function") trackOpen();
