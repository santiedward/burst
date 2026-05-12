// LZR Focus - app.js
// Pomodoro con tareas, notas, estadísticas y rituales diarios
'use strict';

const STORAGE_KEY = 'lzr-focus-v1';
const VERSION = '1.0.0';

// =========== QUOTES (mezcla ES/EN, creativos del oficio) ===========
const QUOTES = [
  { t: "El gran arte es expulsar a la basura.", a: "Henri Matisse" },
  { t: "Stay hungry. Stay foolish.", a: "Steve Jobs" },
  { t: "Hacer un buen anuncio es como hacer un buen amigo: hace falta tiempo.", a: "David Ogilvy" },
  { t: "If you do good work for good clients, it will lead to other good work for other good clients.", a: "Michael Bierut" },
  { t: "El diseño es inteligencia hecha visible.", a: "Alina Wheeler" },
  { t: "It's through mistakes that you actually can grow.", a: "Paula Scher" },
  { t: "Lo simple es lo más difícil. Y lo más necesario.", a: "Massimo Vignelli" },
  { t: "Less, but better. Weniger, aber besser.", a: "Dieter Rams" },
  { t: "El estilo es una respuesta simple a un problema complejo.", a: "Charles Eames" },
  { t: "Design is not just what it looks like and feels like. Design is how it works.", a: "Steve Jobs" },
  { t: "La perfección se logra, no cuando no hay nada más que añadir, sino cuando ya nada queda por quitar.", a: "Saint-Exupéry" },
  { t: "Creativity is just connecting things.", a: "Steve Jobs" },
  { t: "El que no se aventura no cruza el mar.", a: "Refrán" },
  { t: "Good design is honest.", a: "Dieter Rams" },
  { t: "Diseñar es comunicar pensando.", a: "Norberto Chaves" },
  { t: "The details are not the details. They make the design.", a: "Charles Eames" },
  { t: "Procrastination is the thief of time.", a: "Edward Young" },
  { t: "El tiempo es lo único que no se puede recuperar. Úsalo bien.", a: "Séneca" },
  { t: "Have no fear of perfection — you'll never reach it.", a: "Salvador Dalí" },
  { t: "El secreto de salir adelante es empezar.", a: "Mark Twain" },
  { t: "Simplicity is the ultimate sophistication.", a: "Leonardo da Vinci" },
  { t: "Si quieres terminar el día, empieza el día.", a: "Anónimo" },
  { t: "Don't make me think.", a: "Steve Krug" },
  { t: "Good design is as little design as possible.", a: "Dieter Rams" },
  { t: "Inspiration exists, but it has to find you working.", a: "Pablo Picasso" },
  { t: "Trabaja duro en silencio. Que el éxito haga el ruido.", a: "Frank Ocean" },
  { t: "It's not about ideas. It's about making ideas happen.", a: "Scott Belsky" },
  { t: "El cliente no siempre tiene la razón. Pero siempre tiene un punto.", a: "Anónimo" },
  { t: "If you can design one thing, you can design everything.", a: "Massimo Vignelli" },
  { t: "Hazlo simple. Hazlo memorable. Hazlo invitador.", a: "Leo Burnett" }
];

// =========== STATE ===========
const defaultConfig = {
  focus: 25, short: 5, long: 20, interval: 4,
  align: true,
  lunchOn: true, lunchTime: '12:30', lunchDur: 120,
  satSchedule: true,
  soundOn: true, soundType: 'zen',
  notif: false,
  quote: true,
  theme: 'light'
};

let state = {
  config: { ...defaultConfig },
  phase: 'focus', // focus | short | long | lunch | waiting | idle
  running: false,
  remaining: 25 * 60,
  totalSeconds: 25 * 60,
  cycleIndex: 0,
  completedPomos: 0,
  startsAt: null,
  scheduledStartAt: null,
  paused: false,
  ultra: false,
  compact: false,
  currentTaskId: null,
  noteDraftColor: 'default',
  // data
  tasks: [], // {id, text, done, createdAt, completedAt?, day (YYYY-MM-DD)}
  notes: [], // {id, title, body, color, createdAt, updatedAt}
  history: { // by YYYY-MM-DD
    // 'YYYY-MM-DD': { pomos: 0, tasksDone: [...], goal: 0 }
  },
  todayDate: null,
  lastSeenDate: null,
  todayGoal: 8,
  yesterdayPomos: 0,
  streak: 0,
  lastWeekSummaryShown: null,
  panicNotes: []
};

// =========== STORAGE ===========
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: VERSION,
      config: state.config,
      tasks: state.tasks,
      notes: state.notes,
      history: state.history,
      lastSeenDate: state.lastSeenDate,
      todayGoal: state.todayGoal,
      streak: state.streak,
      lastWeekSummaryShown: state.lastWeekSummaryShown,
      panicNotes: state.panicNotes
    }));
  } catch(e) { console.warn('Save failed:', e); }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const d = JSON.parse(raw);
    if (d.config) state.config = { ...defaultConfig, ...d.config };
    if (d.tasks) state.tasks = d.tasks;
    if (d.notes) state.notes = d.notes;
    if (d.history) state.history = d.history;
    if (d.lastSeenDate) state.lastSeenDate = d.lastSeenDate;
    if (typeof d.todayGoal === 'number') state.todayGoal = d.todayGoal;
    if (typeof d.streak === 'number') state.streak = d.streak;
    if (d.lastWeekSummaryShown) state.lastWeekSummaryShown = d.lastWeekSummaryShown;
    if (d.panicNotes) state.panicNotes = d.panicNotes;
    return true;
  } catch(e) { console.warn('Load failed:', e); return false; }
}

// =========== UTILITY ===========
const $ = (id) => document.getElementById(id);
const $$ = (sel) => document.querySelectorAll(sel);

function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

function ymd(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function pad(n) { return String(n).padStart(2, '0'); }
function fmtTime(secs) {
  const m = Math.floor(Math.max(0, secs) / 60);
  const s = Math.max(0, secs) % 60;
  return { m: pad(m), s: pad(s) };
}
function fmtTimeStr(secs) {
  const { m, s } = fmtTime(secs);
  return `${m}:${s}`;
}
function fmtClock(d) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function dateLabel(d = new Date()) {
  const days = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  const months = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  return `${days[d.getDay()]} ${d.getDate()} de ${months[d.getMonth()]}`;
}

function toast(msg, dur = 2400) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), dur);
}

function alignedDelay() {
  // returns seconds until next :00 or :30
  const now = new Date();
  const m = now.getMinutes(), s = now.getSeconds();
  const targetMin = m < 30 ? 30 : 60;
  return ((targetMin - m) * 60) - s;
}

function isSaturday(d = new Date()) { return d.getDay() === 6; }
function isSunday(d = new Date()) { return d.getDay() === 0; }
function isMonday(d = new Date()) { return d.getDay() === 1; }

// Saturday closes at 12:30
function pastSaturdayClose(d = new Date()) {
  if (!isSaturday(d) || !state.config.satSchedule) return false;
  return (d.getHours() === 12 && d.getMinutes() >= 30) || d.getHours() > 12;
}

function lunchSecondsFromNow() {
  if (!state.config.lunchOn) return Infinity;
  if (isSunday()) return Infinity;
  if (isSaturday() && state.config.satSchedule) return Infinity; // Saturday closes, no lunch
  const [hh, mm] = state.config.lunchTime.split(':').map(Number);
  const now = new Date();
  const target = new Date(now);
  target.setHours(hh, mm, 0, 0);
  const diff = (target - now) / 1000;
  return diff;
}

// =========== AUDIO ===========
let audioCtx = null;
function playSound() {
  if (!state.config.soundOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const type = state.config.soundType;
    if (type === 'zen') playZen();
    else if (type === 'beep') playBeep();
    else playSoft();
  } catch(e) { console.warn('Audio failed:', e); }
}
function playZen() {
  const ctx = audioCtx;
  const freqs = [528, 660, 792];
  const now = ctx.currentTime;
  freqs.forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.value = 0;
    o.connect(g); g.connect(ctx.destination);
    const start = now + i * 0.05;
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(0.18, start + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, start + 2.4);
    o.start(start); o.stop(start + 2.5);
  });
}
function playBeep() {
  const ctx = audioCtx;
  const now = ctx.currentTime;
  for (let i = 0; i < 2; i++) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square'; o.frequency.value = 880;
    g.gain.value = 0;
    o.connect(g); g.connect(ctx.destination);
    const t0 = now + i * 0.22;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.12, t0 + 0.02);
    g.gain.setValueAtTime(0.12, t0 + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
    o.start(t0); o.stop(t0 + 0.22);
  }
}
function playSoft() {
  const ctx = audioCtx;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = 440;
  g.gain.value = 0;
  o.connect(g); g.connect(ctx.destination);
  const now = ctx.currentTime;
  g.gain.linearRampToValueAtTime(0.1, now + 0.08);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
  o.start(now); o.stop(now + 0.85);
}

// =========== NOTIFICATIONS ===========
function notify(title, body) {
  if (!state.config.notif) return;
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    try { new Notification(title, { body, icon: 'icon.svg' }); } catch(e) {}
  }
}
function requestNotifPermission() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') {
    Notification.requestPermission().then(p => {
      state.config.notif = (p === 'granted');
      save();
    });
  }
}

// =========== TIMER ENGINE ===========
let tickHandle = null;

function getPhaseDuration(phase) {
  if (phase === 'focus') return state.config.focus * 60;
  if (phase === 'short') return state.config.short * 60;
  if (phase === 'long') return state.config.long * 60;
  if (phase === 'lunch') return state.config.lunchDur * 60;
  return state.config.focus * 60;
}

function startTick() {
  if (tickHandle) clearInterval(tickHandle);
  tickHandle = setInterval(tick, 250);
}
function stopTick() {
  if (tickHandle) { clearInterval(tickHandle); tickHandle = null; }
}

function tick() {
  const now = Date.now();

  // Waiting (scheduled start)
  if (state.phase === 'waiting') {
    if (now >= state.scheduledStartAt) {
      startPhase('focus', true);
    } else {
      renderTimer();
    }
    return;
  }

  // Running phase
  if (state.running && state.startsAt) {
    const elapsed = Math.floor((now - state.startsAt) / 1000);
    state.remaining = state.totalSeconds - elapsed;
    if (state.remaining <= 0) {
      finishPhase();
    } else {
      // Check lunch trigger if we're in focus or break
      if ((state.phase === 'focus' || state.phase === 'short' || state.phase === 'long') && state.config.lunchOn) {
        const lunch = lunchSecondsFromNow();
        if (lunch <= 0 && lunch > -60) {
          // Lunch time arrived
          triggerLunch();
          return;
        }
      }
      // Check saturday close
      if (pastSaturdayClose() && (state.phase === 'focus' || state.phase === 'short' || state.phase === 'long')) {
        finishSatClose();
        return;
      }
      renderTimer();
    }
  }
}

function startPhase(phase, autoStart = false) {
  state.phase = phase;
  state.totalSeconds = getPhaseDuration(phase);
  state.remaining = state.totalSeconds;
  state.running = true;
  state.paused = false;
  state.startsAt = Date.now();
  state.scheduledStartAt = null;
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  renderAll();
}

function startFromIdle() {
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  if (isSunday() && !pastSaturdayClose()) {
    toast('Domingo está apagado. Descansa.');
    return;
  }
  if (pastSaturdayClose()) {
    toast('Trabajo terminado por la semana. ¡Hasta el lunes!');
    return;
  }
  // Check alignment
  if (state.config.align) {
    const wait = alignedDelay();
    if (wait > 5 && wait < 1800) {
      // Schedule waiting
      state.phase = 'waiting';
      state.scheduledStartAt = Date.now() + wait * 1000;
      state.running = false;
      renderAll();
      return;
    }
  }
  startPhase('focus');
}

function pauseTimer() {
  if (!state.running) return;
  state.running = false;
  state.paused = true;
  // Persist remaining
  const elapsed = Math.floor((Date.now() - state.startsAt) / 1000);
  state.remaining = state.totalSeconds - elapsed;
  state.startsAt = null;
  renderAll();
}

function resumeTimer() {
  if (state.running) return;
  state.running = true;
  state.paused = false;
  state.startsAt = Date.now() - (state.totalSeconds - state.remaining) * 1000;
  renderAll();
}

function resetCycle() {
  state.phase = 'idle';
  state.running = false;
  state.paused = false;
  state.startsAt = null;
  state.scheduledStartAt = null;
  state.totalSeconds = state.config.focus * 60;
  state.remaining = state.totalSeconds;
  renderAll();
}

function skipPhase() {
  // immediately move to next phase
  if (state.phase === 'focus') {
    completePomo();
  } else {
    state.cycleIndex = state.cycleIndex; // no change
  }
  proceedNext();
}

function completePomo() {
  state.completedPomos++;
  const today = ymd();
  if (!state.history[today]) state.history[today] = { pomos: 0, tasksDone: [], goal: state.todayGoal };
  state.history[today].pomos++;
  state.history[today].goal = state.todayGoal;
  updateStreak();
  save();
}

function updateStreak() {
  // streak = consecutive days from today backwards with at least 1 pomo
  let streak = 0;
  const d = new Date();
  while (true) {
    const key = ymd(d);
    if (state.history[key] && state.history[key].pomos > 0) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else break;
  }
  state.streak = streak;
}

function finishPhase() {
  // Sound + notif
  playSound();
  if (state.phase === 'focus') {
    completePomo();
    notify('LZR Focus', '¡Disparo completado! Hora de un descanso.');
  } else if (state.phase === 'lunch') {
    notify('LZR Focus', 'Almuerzo terminado. ¿Listo para volver?');
  } else {
    notify('LZR Focus', 'Descanso terminado. Hora de volver a enfocarse.');
  }
  proceedNext();
}

function triggerLunch() {
  state.phase = 'idle';
  state.running = false;
  state.startsAt = null;
  startPhase('lunch');
  toast('Hora del almuerzo.');
}

function finishSatClose() {
  state.phase = 'idle';
  state.running = false;
  state.startsAt = null;
  state.totalSeconds = state.config.focus * 60;
  state.remaining = state.totalSeconds;
  if (state.ultra) exitUltra();
  renderAll();
  setTimeout(() => {
    toast('¡Terminaste la semana! Disfruta el fin de semana.', 4000);
  }, 300);
}

function proceedNext() {
  if (state.phase === 'focus') {
    state.cycleIndex++;
    const isLong = (state.cycleIndex % state.config.interval) === 0;
    startPhase(isLong ? 'long' : 'short');
  } else if (state.phase === 'short' || state.phase === 'long' || state.phase === 'lunch') {
    if (state.config.align) {
      const wait = alignedDelay();
      if (wait > 5) {
        state.phase = 'waiting';
        state.scheduledStartAt = Date.now() + wait * 1000;
        state.running = false;
        state.totalSeconds = state.config.focus * 60;
        state.remaining = state.totalSeconds;
        renderAll();
        return;
      }
    }
    startPhase('focus');
  }
}

// =========== RENDER ===========
function renderAll() {
  renderTimer();
  renderHeader();
  renderTasks();
  renderNotes();
  renderStats();
  renderActions();
  renderQuote();
  updateCompact();
  updateUltra();
}

function renderHeader() {
  const tag = $('modeTag');
  const dot = $('liveDot');
  const phaseLabel = $('phaseLabel');
  const phaseCycle = $('phaseCycle');
  const banner = $('startBanner');

  let modeText = 'Listo para empezar';
  let phaseText = 'Enfoque';
  let cycleText = `DISPARO ${(state.cycleIndex % state.config.interval) + 1} / ${state.config.interval}`;

  if (state.phase === 'focus' && state.running) { modeText = 'En foco'; phaseText = 'Enfoque'; }
  else if (state.phase === 'focus' && state.paused) { modeText = 'Pausado'; phaseText = 'Enfoque (pausado)'; }
  else if (state.phase === 'short') { modeText = 'Descanso corto'; phaseText = 'Respira'; cycleText = `DESCANSO ${state.config.short} MIN`; }
  else if (state.phase === 'long') { modeText = 'Descanso largo'; phaseText = 'Recarga'; cycleText = `DESCANSO LARGO ${state.config.long} MIN`; }
  else if (state.phase === 'lunch') { modeText = 'Almuerzo'; phaseText = 'Hora de comer'; cycleText = `PAUSA ${state.config.lunchDur} MIN`; }
  else if (state.phase === 'waiting') { modeText = 'Esperando alineación'; phaseText = 'Sincronizando'; cycleText = `INICIO PROGRAMADO`; }

  tag.textContent = modeText;
  phaseLabel.textContent = phaseText;
  phaseCycle.textContent = cycleText;
  dot.className = 'dot' + (state.running || state.phase === 'waiting' ? ' live' : '');

  // Banner
  if (state.phase === 'waiting' && state.scheduledStartAt) {
    banner.classList.add('visible');
    const remaining = Math.max(0, Math.floor((state.scheduledStartAt - Date.now()) / 1000));
    $('waitCountdown').textContent = fmtTimeStr(remaining);
    const d = new Date(state.scheduledStartAt);
    $('startAtTime').textContent = fmtClock(d);
  } else {
    banner.classList.remove('visible');
  }

  // Current task
  const ct = $('currentTaskWrap');
  if (state.currentTaskId && state.phase === 'focus') {
    const t = state.tasks.find(x => x.id === state.currentTaskId);
    if (t) {
      ct.style.display = 'flex';
      $('currentTaskText').textContent = t.text;
    } else { ct.style.display = 'none'; }
  } else {
    ct.style.display = 'none';
  }
}

function renderTimer() {
  let display = state.remaining;
  if (state.phase === 'waiting' && state.scheduledStartAt) {
    display = state.totalSeconds; // show focus duration during wait
  }
  const { m, s } = fmtTime(display);
  $('mins').textContent = m;
  $('secs').textContent = s;
  document.title = state.running ? `${m}:${s} · LZR Focus` : 'LZR Focus';
  // Progress
  const pct = state.totalSeconds > 0
    ? Math.max(0, Math.min(100, ((state.totalSeconds - state.remaining) / state.totalSeconds) * 100))
    : 0;
  $('progressBar').style.width = pct + '%';
  // Paused class for blink
  $('timeDisplay').className = 'time' + (state.running ? '' : ' paused');
}

function renderActions() {
  const btn = $('startBtn');
  const txt = $('startBtnText');
  if (state.running) {
    txt.textContent = 'Pausar';
    btn.querySelector('svg').innerHTML = '<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>';
  } else if (state.paused) {
    txt.textContent = 'Continuar';
    btn.querySelector('svg').innerHTML = '<polygon points="5 3 19 12 5 21 5 3"/>';
  } else if (state.phase === 'waiting') {
    txt.textContent = 'Cancelar';
    btn.querySelector('svg').innerHTML = '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>';
  } else {
    txt.textContent = 'Iniciar';
    btn.querySelector('svg').innerHTML = '<polygon points="5 3 19 12 5 21 5 3"/>';
  }
}

function renderQuote() {
  if (!state.config.quote) {
    $('quoteBox').style.display = 'none';
    return;
  }
  $('quoteBox').style.display = '';
  // Choose deterministic quote per day
  const today = ymd();
  const seed = [...today].reduce((a, c) => a + c.charCodeAt(0), 0);
  const q = QUOTES[seed % QUOTES.length];
  $('quoteText').textContent = q.t;
  $('quoteAuthor').textContent = q.a;
}

function renderTasks() {
  const today = ymd();
  // Carry-over: tasks from previous days not done -> mark as overdue
  // We don't mutate state automatically here — it's done at start-of-day
  const todayTasks = state.tasks.filter(t => t.day === today && !t.done);
  const overdueTasks = state.tasks.filter(t => t.day !== today && !t.done && !t.archived);
  const doneToday = state.tasks.filter(t => t.day === today && t.done);

  // Today panel (side card)
  renderTaskList($('todayTaskList'), [...overdueTasks, ...todayTasks], 'No hay tareas. Añade una arriba.');
  $('taskMeta').textContent = `${todayTasks.length + overdueTasks.length} pendientes`;

  // Tasks tab
  const search = $('taskSearch').value.toLowerCase().trim();
  const filter = (arr) => search ? arr.filter(t => t.text.toLowerCase().includes(search)) : arr;

  if (overdueTasks.length > 0) {
    $('overdueGroup').style.display = '';
    $('overdueCount').textContent = overdueTasks.length;
    renderTaskList($('overdueList'), filter(overdueTasks), 'Nada pendiente. Bien hecho.');
  } else {
    $('overdueGroup').style.display = 'none';
  }
  $('todayCount').textContent = todayTasks.length;
  renderTaskList($('tasksTodayList'), filter(todayTasks), 'Sin tareas para hoy.');

  if (doneToday.length > 0) {
    $('doneGroup').style.display = '';
    $('doneTodayCount').textContent = doneToday.length;
    renderTaskList($('tasksDoneList'), filter(doneToday), '');
  } else {
    $('doneGroup').style.display = 'none';
  }
}

function renderTaskList(ul, items, emptyMsg) {
  ul.innerHTML = '';
  if (items.length === 0) {
    if (emptyMsg) ul.innerHTML = `<li class="empty-state">${emptyMsg}</li>`;
    return;
  }
  items.forEach(t => {
    const li = document.createElement('li');
    li.className = 'task-item' + (t.done ? ' done' : '') + (t.day !== ymd() && !t.done ? ' overdue' : '');
    const check = document.createElement('div');
    check.className = 'task-check' + (t.done ? ' done' : '');
    check.addEventListener('click', () => toggleTask(t.id));
    const txt = document.createElement('div');
    txt.className = 'task-text';
    txt.textContent = t.text;
    li.appendChild(check);
    if (t.day !== ymd() && !t.done) {
      const tag = document.createElement('span');
      tag.className = 'task-overdue-tag';
      tag.textContent = 'Pendiente';
      li.appendChild(tag);
    }
    li.appendChild(txt);
    const acts = document.createElement('div');
    acts.className = 'task-actions';
    if (!t.done) {
      const focusBtn = document.createElement('button');
      focusBtn.className = 'task-action';
      focusBtn.title = 'Enfocar en esta tarea';
      focusBtn.textContent = '◎';
      focusBtn.addEventListener('click', () => {
        state.currentTaskId = t.id;
        renderHeader();
        toast('Tarea seleccionada para el próximo disparo');
      });
      acts.appendChild(focusBtn);
    }
    const delBtn = document.createElement('button');
    delBtn.className = 'task-action';
    delBtn.title = 'Eliminar';
    delBtn.textContent = '×';
    delBtn.addEventListener('click', () => deleteTask(t.id));
    acts.appendChild(delBtn);
    li.appendChild(acts);
    ul.appendChild(li);
  });
}

function renderNotes() {
  const grid = $('notesGrid');
  grid.innerHTML = '';
  const search = $('noteSearch').value.toLowerCase().trim();
  let list = [...state.notes].sort((a,b) => b.updatedAt - a.updatedAt);
  if (search) {
    list = list.filter(n =>
      (n.title || '').toLowerCase().includes(search) ||
      (n.body || '').toLowerCase().includes(search)
    );
  }
  if (list.length === 0) {
    grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1">Sin notas todavía.</div>';
    return;
  }
  list.forEach(n => {
    const card = document.createElement('div');
    card.className = 'note-card';
    card.dataset.color = n.color || 'default';
    const t = document.createElement('div');
    t.className = 'note-title';
    t.textContent = n.title || 'Sin título';
    const b = document.createElement('div');
    b.className = 'note-body';
    b.textContent = n.body || '';
    const meta = document.createElement('div');
    meta.className = 'note-meta';
    const date = new Date(n.updatedAt);
    const dateStr = `${pad(date.getDate())}/${pad(date.getMonth()+1)}`;
    meta.innerHTML = `<span>${dateStr}</span>`;
    const actions = document.createElement('div');
    actions.className = 'note-actions';
    const toTaskBtn = document.createElement('button');
    toTaskBtn.className = 'note-action';
    toTaskBtn.textContent = 'a tarea';
    toTaskBtn.addEventListener('click', () => convertNoteToTask(n.id));
    const delBtn = document.createElement('button');
    delBtn.className = 'note-action';
    delBtn.textContent = 'eliminar';
    delBtn.addEventListener('click', () => deleteNote(n.id));
    actions.appendChild(toTaskBtn);
    actions.appendChild(delBtn);
    meta.appendChild(actions);
    if (n.title) card.appendChild(t);
    if (n.body) card.appendChild(b);
    card.appendChild(meta);
    grid.appendChild(card);
  });
}

function renderStats() {
  const today = ymd();
  const h = state.history[today] || { pomos: 0, goal: state.todayGoal };
  $('statPomos').textContent = h.pomos || 0;
  $('statGoal').textContent = `/ ${state.todayGoal}`;
  $('bigStreak').textContent = state.streak;
  $('bigToday').textContent = h.pomos || 0;
  $('bigTodayGoal').textContent = `de ${state.todayGoal} meta`;

  // Goal bar
  const pct = state.todayGoal > 0 ? Math.min(100, ((h.pomos || 0) / state.todayGoal) * 100) : 0;
  $('goalFill').style.width = pct + '%';

  // Streak
  $('statStreak').innerHTML = `${state.streak}<span class="value-of"> días</span>`;

  // Cycle dots
  const dots = $('cycleDots');
  dots.innerHTML = '';
  const inCycle = state.cycleIndex % state.config.interval;
  for (let i = 0; i < state.config.interval; i++) {
    const d = document.createElement('span');
    if (i < inCycle) d.className = 'filled';
    dots.appendChild(d);
  }

  // Week stats
  const week = getWeekData();
  let total = 0, best = 0, bestDay = '—';
  week.forEach(w => {
    total += w.pomos;
    if (w.pomos > best) { best = w.pomos; bestDay = w.label; }
  });
  $('bigWeek').textContent = total;
  $('bigBest').textContent = best;
  $('bigBestDay').textContent = bestDay;
  $('weekRange').textContent = `${week[0].dateLabel} — ${week[6].dateLabel}`;
  renderWeekChart($('weekChart'), week);

  // History list
  renderHistory();
}

function getWeekData() {
  // Returns 7 days: Mon to Sun of current week
  const now = new Date();
  const dow = now.getDay(); // 0 sun
  const monOffset = dow === 0 ? -6 : 1 - dow;
  const monday = new Date(now);
  monday.setDate(now.getDate() + monOffset);
  monday.setHours(0,0,0,0);
  const labels = ['L','M','M','J','V','S','D'];
  const result = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = ymd(d);
    const h = state.history[key] || { pomos: 0 };
    result.push({
      date: d,
      key,
      label: labels[i],
      dateLabel: `${pad(d.getDate())}/${pad(d.getMonth()+1)}`,
      pomos: h.pomos || 0,
      isToday: key === ymd()
    });
  }
  return result;
}

function renderWeekChart(container, data) {
  container.innerHTML = '';
  const max = Math.max(1, ...data.map(d => d.pomos));
  data.forEach(d => {
    const bar = document.createElement('div');
    bar.className = 'week-bar' + (d.isToday ? ' today' : '');
    const graph = document.createElement('div');
    graph.className = 'week-bar-graph';
    const fill = document.createElement('div');
    fill.className = 'week-bar-fill';
    fill.style.height = (d.pomos / max * 100) + '%';
    graph.appendChild(fill);
    const day = document.createElement('div');
    day.className = 'week-bar-day';
    day.textContent = d.label;
    const val = document.createElement('div');
    val.className = 'week-bar-value';
    val.textContent = d.pomos;
    bar.appendChild(val);
    bar.appendChild(graph);
    bar.appendChild(day);
    container.appendChild(bar);
  });
}

function renderHistory() {
  // Get last 30 days of completed tasks
  const all = state.tasks
    .filter(t => t.done && t.completedAt)
    .sort((a,b) => b.completedAt - a.completedAt)
    .slice(0, 200);
  $('historyCount').textContent = `${all.length} tareas`;
  const ul = $('historyList');
  ul.innerHTML = '';
  if (all.length === 0) {
    ul.innerHTML = '<li class="empty-state">Aún no hay tareas completadas.</li>';
    return;
  }
  all.forEach(t => {
    const li = document.createElement('li');
    li.className = 'history-item';
    const text = document.createElement('div');
    text.className = 'history-text';
    text.textContent = t.text;
    const date = document.createElement('div');
    date.className = 'history-date';
    const d = new Date(t.completedAt);
    date.textContent = `${pad(d.getDate())}/${pad(d.getMonth()+1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    li.appendChild(text);
    li.appendChild(date);
    ul.appendChild(li);
  });
}

// =========== TASKS ===========
function addTask(text, day = null) {
  text = (text || '').trim();
  if (!text) return null;
  const t = {
    id: uid(),
    text,
    done: false,
    createdAt: Date.now(),
    day: day || ymd()
  };
  state.tasks.push(t);
  save();
  renderTasks();
  renderStats();
  return t;
}

function toggleTask(id) {
  const t = state.tasks.find(x => x.id === id);
  if (!t) return;
  t.done = !t.done;
  t.completedAt = t.done ? Date.now() : null;
  if (t.done) {
    // Add to history of completed
    const day = ymd();
    if (!state.history[day]) state.history[day] = { pomos: 0, tasksDone: [], goal: state.todayGoal };
    if (!state.history[day].tasksDone) state.history[day].tasksDone = [];
    state.history[day].tasksDone.push(t.id);
  }
  save();
  renderTasks();
  renderStats();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  if (state.currentTaskId === id) state.currentTaskId = null;
  save();
  renderTasks();
  renderStats();
  renderHeader();
}

function archiveAllOverdue() {
  const today = ymd();
  state.tasks.forEach(t => {
    if (t.day !== today && !t.done) t.archived = true;
  });
  save();
  renderTasks();
  renderMorningOverdue();
}

// =========== NOTES ===========
function addNote(title, body, color) {
  title = (title || '').trim();
  body = (body || '').trim();
  if (!title && !body) return null;
  const n = {
    id: uid(),
    title, body,
    color: color || 'default',
    createdAt: Date.now(),
    updatedAt: Date.now()
  };
  state.notes.unshift(n);
  save();
  renderNotes();
  return n;
}

function deleteNote(id) {
  state.notes = state.notes.filter(n => n.id !== id);
  save();
  renderNotes();
}

function convertNoteToTask(id) {
  const n = state.notes.find(x => x.id === id);
  if (!n) return;
  const text = (n.title || n.body || '').slice(0, 200);
  addTask(text);
  state.notes = state.notes.filter(x => x.id !== id);
  save();
  renderNotes();
  toast('Nota convertida a tarea');
}

// =========== ULTRA FOCUS ===========
function enterUltra() {
  state.ultra = true;
  $('ultraOverlay').classList.add('visible');
  updateUltra();
  window.addEventListener('beforeunload', ultraBeforeUnload);
}
function exitUltra() {
  state.ultra = false;
  $('ultraOverlay').classList.remove('visible');
  window.removeEventListener('beforeunload', ultraBeforeUnload);
}
function ultraBeforeUnload(e) {
  e.preventDefault();
  e.returnValue = 'Estás en Ultra Focus. ¿Cerrar?';
  return 'Estás en Ultra Focus. ¿Cerrar?';
}
function updateUltra() {
  if (!state.ultra) return;
  let display = state.remaining;
  if (state.phase === 'waiting' && state.scheduledStartAt) {
    display = Math.max(0, Math.floor((state.scheduledStartAt - Date.now()) / 1000));
  }
  $('ultraTime').textContent = fmtTimeStr(display);
  let taskText = '—';
  if (state.currentTaskId) {
    const t = state.tasks.find(x => x.id === state.currentTaskId);
    if (t) taskText = t.text;
  }
  if (taskText === '—' && state.phase !== 'focus') {
    if (state.phase === 'short') taskText = 'Descanso corto';
    else if (state.phase === 'long') taskText = 'Descanso largo';
    else if (state.phase === 'lunch') taskText = 'Hora de almuerzo';
    else if (state.phase === 'waiting') taskText = 'Esperando inicio...';
  }
  $('ultraTask').textContent = taskText;
}

// =========== COMPACT MODE ===========
function enterCompact() {
  state.compact = true;
  document.body.classList.add('compact-active');
  $('compactMode').classList.add('visible');
  updateCompact();
}
function exitCompact() {
  state.compact = false;
  document.body.classList.remove('compact-active');
  $('compactMode').classList.remove('visible');
}
function updateCompact() {
  if (!state.compact) return;
  let phase = 'Listo';
  if (state.phase === 'focus' && state.running) phase = 'Foco';
  else if (state.phase === 'focus' && state.paused) phase = 'Pausa';
  else if (state.phase === 'short') phase = 'Descanso';
  else if (state.phase === 'long') phase = 'Descanso largo';
  else if (state.phase === 'lunch') phase = 'Almuerzo';
  else if (state.phase === 'waiting') phase = 'Esperando';
  $('compactPhase').textContent = phase;
  let display = state.remaining;
  if (state.phase === 'waiting' && state.scheduledStartAt) {
    display = Math.max(0, Math.floor((state.scheduledStartAt - Date.now()) / 1000));
  }
  $('compactTime').textContent = fmtTimeStr(display);
  const pct = state.totalSeconds > 0
    ? Math.max(0, Math.min(100, ((state.totalSeconds - state.remaining) / state.totalSeconds) * 100))
    : 0;
  $('compactBar').style.width = pct + '%';
  $('compactPlay').textContent = state.running ? '⏸' : '▶';
}

// =========== CONFIRM MODAL ===========
let confirmHandler = null;
function confirmDialog(title, text, onOk) {
  $('confirmTitle').textContent = title;
  $('confirmText').textContent = text;
  confirmHandler = onOk;
  $('confirmModal').classList.add('visible');
}
function closeConfirm() {
  $('confirmModal').classList.remove('visible');
  confirmHandler = null;
}

// =========== PANIC MODAL ===========
function openPanic() {
  pauseTimer();
  $('panicNote').value = '';
  $('panicModal').classList.add('visible');
}
function closePanic(saveNote = false) {
  if (saveNote) {
    const note = $('panicNote').value.trim();
    if (note) {
      state.panicNotes.push({ note, ts: Date.now() });
    }
    save();
  }
  $('panicModal').classList.remove('visible');
  resumeTimer();
}

// =========== SETTINGS MODAL ===========
function openSettings() {
  $('cfgFocus').value = state.config.focus;
  $('cfgShort').value = state.config.short;
  $('cfgLong').value = state.config.long;
  $('cfgInterval').value = state.config.interval;
  $('cfgLunchTime').value = state.config.lunchTime;
  $('cfgLunchDur').value = state.config.lunchDur;
  $('cfgSoundType').value = state.config.soundType;
  $('cfgTheme').value = state.config.theme;
  setSwitch('cfgAlignSw', state.config.align);
  setSwitch('cfgLunchSw', state.config.lunchOn);
  setSwitch('cfgSatSw', state.config.satSchedule);
  setSwitch('cfgSoundSw', state.config.soundOn);
  setSwitch('cfgNotifSw', state.config.notif);
  setSwitch('cfgQuoteSw', state.config.quote);
  $('lunchFields').style.display = state.config.lunchOn ? '' : 'none';
  $('modal').classList.add('visible');
}
function closeSettings() { $('modal').classList.remove('visible'); }
function saveSettings() {
  state.config.focus = clamp(parseInt($('cfgFocus').value), 5, 90);
  state.config.short = clamp(parseInt($('cfgShort').value), 1, 30);
  state.config.long = clamp(parseInt($('cfgLong').value), 5, 60);
  state.config.interval = clamp(parseInt($('cfgInterval').value), 2, 8);
  state.config.lunchTime = $('cfgLunchTime').value || '12:30';
  state.config.lunchDur = clamp(parseInt($('cfgLunchDur').value), 30, 180);
  state.config.soundType = $('cfgSoundType').value;
  state.config.align = isSwitchOn('cfgAlignSw');
  state.config.lunchOn = isSwitchOn('cfgLunchSw');
  state.config.satSchedule = isSwitchOn('cfgSatSw');
  state.config.soundOn = isSwitchOn('cfgSoundSw');
  state.config.notif = isSwitchOn('cfgNotifSw');
  state.config.quote = isSwitchOn('cfgQuoteSw');
  const oldTheme = state.config.theme;
  state.config.theme = $('cfgTheme').value;
  if (state.config.notif) requestNotifPermission();
  if (state.config.theme !== oldTheme) applyTheme();
  if (!state.running) {
    state.totalSeconds = state.config.focus * 60;
    state.remaining = state.totalSeconds;
  }
  save();
  closeSettings();
  renderAll();
  toast('Configuración guardada');
}
function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, isNaN(n) ? lo : n)); }
function setSwitch(id, v) {
  const el = $(id);
  if (v) el.classList.add('on'); else el.classList.remove('on');
}
function isSwitchOn(id) { return $(id).classList.contains('on'); }

// =========== THEME ===========
function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.config.theme);
  const meta = document.querySelector('meta[name=theme-color]');
  if (meta) {
    const colors = { light: '#f4f1ea', dark: '#0a0a0a', sepia: '#f1e8d8' };
    meta.setAttribute('content', colors[state.config.theme] || '#0a0a0a');
  }
}
function cycleTheme() {
  const order = ['light', 'dark', 'sepia'];
  const i = order.indexOf(state.config.theme);
  state.config.theme = order[(i + 1) % order.length];
  applyTheme();
  save();
  toast(`Tema: ${state.config.theme === 'light' ? 'Claro' : state.config.theme === 'dark' ? 'Oscuro' : 'Sepia'}`);
}

// =========== MORNING MODAL ===========
function showMorningModal() {
  const today = ymd();
  const now = new Date();
  $('morningDate').textContent = dateLabel(now);
  // Yesterday yesterday
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const yk = ymd(yest);
  const yp = (state.history[yk] && state.history[yk].pomos) || 0;
  state.yesterdayPomos = yp;
  if (yp > 0) {
    $('morningYesterday').style.display = 'flex';
    $('morningYesterday').innerHTML = `Ayer cerraste <strong>${yp} disparo${yp === 1 ? '' : 's'}</strong>. ${yp >= 6 ? '¡Buen ritmo!' : 'Hoy es otro día.'}`;
  } else {
    $('morningYesterday').style.display = 'none';
  }
  // Overdue
  renderMorningOverdue();
  // Clear new task list
  $('morningNewList').innerHTML = '';
  // Goal
  $('goalValue').textContent = state.todayGoal;
  updateGoalHours();
  // Greeting
  const h = now.getHours();
  let eyebrow = 'Buen día';
  if (h < 12) eyebrow = 'Buenos días';
  else if (h < 19) eyebrow = 'Buenas tardes';
  else eyebrow = 'Buenas noches';
  $('morningEyebrow').textContent = eyebrow;
  $('morningTitle').textContent = '¿Empezamos?';
  $('morningModal').classList.add('visible');
}
function renderMorningOverdue() {
  const today = ymd();
  const overdue = state.tasks.filter(t => t.day !== today && !t.done && !t.archived);
  if (overdue.length === 0) {
    $('morningOverdueSection').style.display = 'none';
    return;
  }
  $('morningOverdueSection').style.display = '';
  const ul = $('morningOverdueList');
  ul.innerHTML = '';
  overdue.forEach(t => {
    const li = document.createElement('li');
    li.className = 'task-item';
    const ch = document.createElement('div');
    ch.className = 'task-check';
    ch.addEventListener('click', () => {
      toggleTask(t.id);
      renderMorningOverdue();
    });
    const txt = document.createElement('div');
    txt.className = 'task-text';
    txt.textContent = t.text;
    li.appendChild(ch);
    li.appendChild(txt);
    const del = document.createElement('button');
    del.className = 'task-action';
    del.style.opacity = '1';
    del.textContent = '×';
    del.addEventListener('click', () => {
      deleteTask(t.id);
      renderMorningOverdue();
    });
    li.appendChild(del);
    ul.appendChild(li);
  });
}
function updateGoalHours() {
  const minutes = state.todayGoal * state.config.focus;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  $('goalHours').textContent = `${h}h ${m}m`;
}
function adjustGoal(delta) {
  state.todayGoal = clamp(state.todayGoal + delta, 1, 24);
  $('goalValue').textContent = state.todayGoal;
  updateGoalHours();
}
function startDay() {
  $('morningModal').classList.remove('visible');
  // Persist
  const today = ymd();
  if (!state.history[today]) state.history[today] = { pomos: 0, tasksDone: [], goal: state.todayGoal };
  state.history[today].goal = state.todayGoal;
  state.lastSeenDate = today;
  save();
  renderAll();
  // Check if Monday for week summary
  const now = new Date();
  if (isMonday(now)) {
    const week = lastWeekKey();
    if (state.lastWeekSummaryShown !== week) {
      setTimeout(() => showWeekSummary(), 400);
    }
  }
}

// =========== WEEK SUMMARY MODAL ===========
function lastWeekKey() {
  // ISO week of last week (the Monday of last week)
  const now = new Date();
  const dow = now.getDay();
  const monOffset = dow === 0 ? -6 : 1 - dow;
  const thisMon = new Date(now);
  thisMon.setDate(now.getDate() + monOffset);
  thisMon.setDate(thisMon.getDate() - 7);
  return ymd(thisMon);
}
function showWeekSummary() {
  const lastMon = new Date();
  const dow = lastMon.getDay();
  const monOffset = dow === 0 ? -6 : 1 - dow;
  lastMon.setDate(lastMon.getDate() + monOffset - 7);
  lastMon.setHours(0,0,0,0);
  const labels = ['L','M','M','J','V','S','D'];
  const data = [];
  let total = 0, tasksDone = 0, best = 0, bestDay = '—', activeDays = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(lastMon);
    d.setDate(lastMon.getDate() + i);
    const k = ymd(d);
    const h = state.history[k] || { pomos: 0, tasksDone: [] };
    total += h.pomos || 0;
    tasksDone += (h.tasksDone || []).length;
    if (h.pomos > best) { best = h.pomos; bestDay = ['lunes','martes','miércoles','jueves','viernes','sábado','domingo'][i]; }
    if (h.pomos > 0) activeDays++;
    data.push({ label: labels[i], pomos: h.pomos || 0, dateLabel: `${pad(d.getDate())}/${pad(d.getMonth()+1)}`, isToday: false, date: d, key: k });
  }
  const endDate = new Date(lastMon);
  endDate.setDate(lastMon.getDate() + 6);
  $('weekModalRange').textContent = `${pad(lastMon.getDate())}/${pad(lastMon.getMonth()+1)} — ${pad(endDate.getDate())}/${pad(endDate.getMonth()+1)}`;
  const stats = $('weekSummaryStats');
  stats.innerHTML = `
    <div class="week-summary-stat"><div class="v">${total}</div><div class="l">Disparos</div></div>
    <div class="week-summary-stat"><div class="v">${tasksDone}</div><div class="l">Tareas</div></div>
    <div class="week-summary-stat"><div class="v">${best}</div><div class="l">Mejor día</div></div>
    <div class="week-summary-stat"><div class="v">${activeDays}</div><div class="l">Días activos</div></div>
  `;
  renderWeekChart($('weekModalChart'), data);
  let msg = '';
  if (total === 0) msg = 'Una semana en silencio. Hoy es un buen día para arrancar de nuevo.';
  else if (total < 15) msg = `Una semana corta. Tu mejor día fue ${bestDay} con ${best} disparos. Esta semana puede ser distinta.`;
  else if (total < 30) msg = `Buen ritmo. ${total} disparos en ${activeDays} días, con tu mejor jornada el ${bestDay}. Sigue construyendo.`;
  else msg = `Semana intensa: ${total} disparos. El ${bestDay} brillaste con ${best}. Reconócelo y mantén el paso.`;
  $('weekSummaryText').textContent = msg;
  state.lastWeekSummaryShown = lastWeekKey();
  save();
  $('weekModal').classList.add('visible');
}

// =========== EXPORT / IMPORT ===========
function exportData() {
  const data = {
    version: VERSION,
    exportedAt: new Date().toISOString(),
    config: state.config,
    tasks: state.tasks,
    notes: state.notes,
    history: state.history,
    todayGoal: state.todayGoal,
    streak: state.streak,
    panicNotes: state.panicNotes
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `lzr-focus-${ymd()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast('Datos exportados');
}
function importData(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const d = JSON.parse(e.target.result);
      confirmDialog('¿Importar datos?', 'Esto reemplazará tus tareas, notas e historial actuales. No se puede deshacer.', () => {
        if (d.config) state.config = { ...defaultConfig, ...d.config };
        if (d.tasks) state.tasks = d.tasks;
        if (d.notes) state.notes = d.notes;
        if (d.history) state.history = d.history;
        if (typeof d.todayGoal === 'number') state.todayGoal = d.todayGoal;
        if (typeof d.streak === 'number') state.streak = d.streak;
        if (d.panicNotes) state.panicNotes = d.panicNotes;
        save();
        applyTheme();
        renderAll();
        toast('Datos importados');
      });
    } catch(err) {
      toast('Archivo inválido');
    }
  };
  reader.readAsText(file);
}

// =========== TAB SWITCHING ===========
function switchTab(name) {
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  $$('.tab-content').forEach(s => s.classList.remove('active'));
  const target = $('tab-' + name);
  if (target) target.classList.add('active');
}

// =========== STARTUP / DAY CHECK ===========
function checkDayChange() {
  const today = ymd();
  if (state.lastSeenDate !== today) {
    // New day - reset cycle, but don't auto-archive overdue (user does it from morning modal)
    state.cycleIndex = 0;
    state.completedPomos = 0;
    state.currentTaskId = null;
    updateStreak();
    showMorningModal();
  } else {
    // Same day - just check Monday week summary if not yet shown
    const now = new Date();
    if (isMonday(now)) {
      const wk = lastWeekKey();
      if (state.lastWeekSummaryShown !== wk) {
        setTimeout(() => showWeekSummary(), 800);
      }
    }
  }
}

// =========== EVENT WIRING ===========
function wireEvents() {
  // Tabs
  $('tabs').addEventListener('click', e => {
    const t = e.target.closest('.tab');
    if (t) switchTab(t.dataset.tab);
  });

  // Theme
  $('themeBtn').addEventListener('click', cycleTheme);

  // Settings
  $('settingsBtn').addEventListener('click', openSettings);
  $('cancelSettings').addEventListener('click', closeSettings);
  $('saveSettings').addEventListener('click', saveSettings);
  // Switches
  ['cfgAlignSw','cfgLunchSw','cfgSatSw','cfgSoundSw','cfgNotifSw','cfgQuoteSw'].forEach(id => {
    $(id).addEventListener('click', () => {
      $(id).classList.toggle('on');
      if (id === 'cfgLunchSw') {
        $('lunchFields').style.display = isSwitchOn(id) ? '' : 'none';
      }
    });
  });
  // Click on backdrop closes modal
  ['modal','confirmModal','panicModal','weekModal'].forEach(id => {
    $(id).addEventListener('click', (e) => {
      if (e.target.id === id) e.target.classList.remove('visible');
    });
  });

  // Compact mode
  $('compactBtn').addEventListener('click', enterCompact);
  $('compactExit').addEventListener('click', exitCompact);
  $('compactPlay').addEventListener('click', () => handleStartBtn());

  // Confirm modal
  $('confirmCancel').addEventListener('click', closeConfirm);
  $('confirmOk').addEventListener('click', () => {
    if (confirmHandler) confirmHandler();
    closeConfirm();
  });

  // Start button
  $('startBtn').addEventListener('click', handleStartBtn);

  // Reset button
  $('resetBtn').addEventListener('click', () => {
    if (state.running && state.phase === 'focus') {
      const elapsed = state.totalSeconds - state.remaining;
      if (elapsed > state.totalSeconds * 0.5) {
        confirmDialog('¿Reiniciar?', `Ya llevas más de la mitad de este disparo. ¿Seguro quieres reiniciar?`, () => resetCycle());
        return;
      }
    }
    resetCycle();
  });

  // Skip button
  $('skipBtn').addEventListener('click', () => {
    if (state.running && state.phase === 'focus') {
      const elapsed = state.totalSeconds - state.remaining;
      if (elapsed > state.totalSeconds * 0.5) {
        confirmDialog('¿Saltar?', `Ya llevas más de la mitad. Si saltas ahora, este disparo no contará. ¿Seguro?`, () => skipPhase());
        return;
      }
    }
    skipPhase();
  });

  // Ultra Focus
  $('ultraBtn').addEventListener('click', () => {
    if (!state.running && state.phase !== 'waiting') {
      startFromIdle();
    }
    enterUltra();
  });
  $('ultraExit').addEventListener('click', exitUltra);

  // Panic
  $('panicBtn').addEventListener('click', openPanic);
  $('panicCancel').addEventListener('click', () => closePanic(false));
  $('panicResume').addEventListener('click', () => closePanic(true));

  // Tasks
  $('addTaskBtn').addEventListener('click', () => {
    addTask($('taskInput').value);
    $('taskInput').value = '';
    $('taskInput').focus();
  });
  $('taskInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') { addTask($('taskInput').value); $('taskInput').value = ''; }
  });
  $('addTaskBtnFull').addEventListener('click', () => {
    addTask($('taskInputFull').value);
    $('taskInputFull').value = '';
    $('taskInputFull').focus();
  });
  $('taskInputFull').addEventListener('keydown', e => {
    if (e.key === 'Enter') { addTask($('taskInputFull').value); $('taskInputFull').value = ''; }
  });
  $('taskSearch').addEventListener('input', renderTasks);

  // Notes
  $('addNoteBtn').addEventListener('click', () => {
    const t = $('noteTitle').value;
    const b = $('noteBody').value;
    addNote(t, b, state.noteDraftColor);
    $('noteTitle').value = '';
    $('noteBody').value = '';
    state.noteDraftColor = 'default';
    $$('#colorPicker .color-dot').forEach(d => d.classList.toggle('active', d.dataset.color === 'default'));
  });
  $('colorPicker').addEventListener('click', e => {
    const dot = e.target.closest('.color-dot');
    if (!dot) return;
    state.noteDraftColor = dot.dataset.color;
    $$('#colorPicker .color-dot').forEach(d => d.classList.toggle('active', d === dot));
  });
  $('noteSearch').addEventListener('input', renderNotes);

  // Stats
  $('exportBtn').addEventListener('click', exportData);
  $('importBtn').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', e => {
    if (e.target.files[0]) importData(e.target.files[0]);
    e.target.value = '';
  });

  // Morning modal
  $('morningStartBtn').addEventListener('click', startDay);
  $('morningAddBtn').addEventListener('click', () => {
    const v = $('morningTaskInput').value.trim();
    if (!v) return;
    const t = addTask(v);
    $('morningTaskInput').value = '';
    // Show in morning list
    if (t) {
      const li = document.createElement('li');
      li.className = 'task-item';
      const ch = document.createElement('div');
      ch.className = 'task-check';
      const txt = document.createElement('div');
      txt.className = 'task-text';
      txt.textContent = t.text;
      li.appendChild(ch);
      li.appendChild(txt);
      $('morningNewList').appendChild(li);
    }
    $('morningTaskInput').focus();
  });
  $('morningTaskInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') $('morningAddBtn').click();
  });
  $('archiveOverdueBtn').addEventListener('click', () => {
    archiveAllOverdue();
    toast('Pendientes archivados');
  });
  document.querySelectorAll('.goal-btn').forEach(b => {
    b.addEventListener('click', () => adjustGoal(parseInt(b.dataset.delta)));
  });

  // Week modal
  $('weekModalClose').addEventListener('click', () => $('weekModal').classList.remove('visible'));

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.target.matches('input,textarea,select')) return;
    if (e.key === 'Escape') {
      if (state.ultra) { exitUltra(); return; }
      // Close any visible modal
      const open = document.querySelector('.modal-backdrop.visible');
      if (open && open.id !== 'morningModal') open.classList.remove('visible');
      return;
    }
    if (e.code === 'Space') { e.preventDefault(); handleStartBtn(); return; }
    const k = e.key.toLowerCase();
    if (k === 'r') { $('resetBtn').click(); }
    else if (k === 's') { $('skipBtn').click(); }
    else if (k === 't') {
      switchTab('tasks');
      setTimeout(() => $('taskInputFull').focus(), 50);
    }
    else if (k === 'c') {
      if (state.compact) exitCompact(); else enterCompact();
    }
    else if (k === 'u') {
      if (state.ultra) exitUltra(); else $('ultraBtn').click();
    }
  });

  // Visibility: don't pause, but sync remaining when coming back
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') renderAll();
  });
}

function handleStartBtn() {
  if (state.phase === 'waiting') {
    // Cancel scheduled
    state.scheduledStartAt = null;
    state.phase = 'idle';
    state.running = false;
    renderAll();
    return;
  }
  if (state.running) { pauseTimer(); }
  else if (state.paused) { resumeTimer(); }
  else { startFromIdle(); }
}

// =========== INIT ===========
function init() {
  load();
  applyTheme();
  updateStreak();
  // If no day data, init
  state.phase = 'idle';
  state.running = false;
  state.totalSeconds = state.config.focus * 60;
  state.remaining = state.totalSeconds;
  state.cycleIndex = 0;
  wireEvents();
  startTick();
  // Render
  renderAll();
  // Check day change
  checkDayChange();
  // Service worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(()=>{});
  }
  // Update countdowns each second
  setInterval(() => {
    if (state.phase === 'waiting') { renderHeader(); renderTimer(); updateCompact(); updateUltra(); }
    if (state.compact) updateCompact();
    if (state.ultra) updateUltra();
  }, 1000);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
