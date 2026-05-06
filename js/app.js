/* ═══════════════════════════════════════════════════════════
   Student Hub – Application Logic
   ═══════════════════════════════════════════════════════════ */

// ─── TRACK DATA ───
const TRACKS = [
  { name:'Sakura Breeze', file:'assets/audio/florews-sakura-325896.mp3' },
  { name:'Meditate With Me', file:'assets/audio/siarhei_korbut-meditate-with-me-741-hz-short-pixabay-317512.mp3' },
  { name:'Mountain Study', file:'assets/audio/the_mountain-natural-study-141476.mp3' },
  { name:'Lo-Fi Aesthetic', file:'assets/audio/tunetank-aesthetic-lo-fi-beat-348346.mp3' },
];

const BG_INFO = {
  city:     { label:'Night City' },
  meadow:   { label:'Green Meadow' },
  sunset:   { label:'Sunset Valley' },
};

// ─── STATE ───
const state = {
  currentUser: null,
  tasks: [],
  timerMode: 'pomodoro',
  timerDurations: { pomodoro:25, short:5, long:15 },
  timerRunning: false,
  timerSeconds: 25*60,
  timerInterval: null,
  pomoCount: 0,
  useSequence: true,
  todaySessions: 0,
  currentBg: 'city',
  currentTrack: 0,
  musicPlaying: false,
  volume: 0.4,
  notifEnabled: false,
  taskFilter: 'all',
  focusActive: false,
  focusTimerRunning: false,
  focusTimerInterval: null,
  focusTimerSeconds: 25*60,
  focusMode: 'pomodoro',
};

// ─── HELPERS ───
const $ = id => document.getElementById(id);
const save = () => {
  const key = state.currentUser ? 'sh_' + state.currentUser.email : 'sh_guest';
  localStorage.setItem(key, JSON.stringify({
    tasks: state.tasks,
    timerDurations: state.timerDurations, currentBg: state.currentBg,
    currentTrack: state.currentTrack, volume: state.volume,
    useSequence: state.useSequence, todaySessions: state.todaySessions,
  }));
};
const load = () => {
  const key = state.currentUser ? 'sh_' + state.currentUser.email : 'sh_guest';
  const d = localStorage.getItem(key);
  if (d) {
    const p = JSON.parse(d);
    Object.assign(state, p);
  }
};
const uid = () => Math.random().toString(36).substr(2,9);
const fmt2 = n => String(n).padStart(2,'0');
const today = () => new Date().toISOString().split('T')[0];

// ─── AUTH ───
function openAuth() { $('authModal').classList.add('open'); }
function closeAuth() { $('authModal').classList.remove('open'); }
function switchAuthTab(tab) {
  document.querySelectorAll('.tab-btn').forEach((b,i) =>
    b.classList.toggle('active', (tab==='login'&&i===0)||(tab==='register'&&i===1)));
  $('login-form').style.display    = tab==='login'    ? 'block':'none';
  $('register-form').style.display = tab==='register' ? 'block':'none';
}
function getUsers() { return JSON.parse(localStorage.getItem('sh_users')||'[]'); }
function saveUsers(u) { localStorage.setItem('sh_users', JSON.stringify(u)); }

function doLogin() {
  const email = $('login-email').value.trim();
  const pass  = $('login-pass').value;
  $('login-err').textContent='';
  if (!email||!pass) { $('login-err').textContent='Please fill all fields.'; return; }
  const users = getUsers();
  const user  = users.find(u=>u.email===email && u.pass===pass);
  if (!user) { $('login-err').textContent='Invalid email or password.'; return; }
  loginAs(user);
}
function doRegister() {
  const name  = $('reg-name').value.trim();
  const email = $('reg-email').value.trim();
  const pass  = $('reg-pass').value;
  $('reg-err').textContent='';
  if (!name||!email||!pass) { $('reg-err').textContent='Please fill all fields.'; return; }
  if (pass.length<6) { $('reg-err').textContent='Password must be 6+ chars.'; return; }
  const users = getUsers();
  if (users.find(u=>u.email===email)) { $('reg-err').textContent='Email already registered.'; return; }
  const user = { name, email, pass };
  users.push(user); saveUsers(users);
  loginAs(user);
}
function loginAs(user) {
  state.currentUser = user;
  load();
  closeAuth();
  $('user-greeting').textContent = 'Hi, ' + user.name.split(' ')[0];
  $('account-name').textContent  = user.name;
  $('account-email').textContent = user.email;
  $('login-btn-header').style.display = 'none';
  $('logout-btn-header').style.display = 'flex';
  initApp();
}
function doLogout() {
  save();
  state.currentUser = null;
  $('user-greeting').textContent = '';
  $('login-btn-header').style.display = 'flex';
  $('logout-btn-header').style.display = 'none';
  $('account-name').textContent  = 'Guest';
  $('account-email').textContent = 'Not signed in';
  clearInterval(state.timerInterval);
  closeSettings();
}

// ─── INIT ───
function initApp() {
  load();
  updateClock();
  setInterval(updateClock, 1000);
  setBg(state.currentBg, false);
  renderTasks();
  initTimerDisplay();
  initMusicPlayer();
  buildTrackList();
  applyTimerSettings();
  updateBgThumbs();
  const t = today();
  if ($('task-due')) $('task-due').value = t;
}
function updateClock() {
  const d = new Date();
  $('clock').textContent = fmt2(d.getHours())+':'+fmt2(d.getMinutes());
}

// ─── MODULE NAVIGATION ───
function showModule(name, el) {
  document.querySelectorAll('.module').forEach(m=>m.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t=>t.classList.remove('active'));
  $('mod-'+name).classList.add('active');
  if (el) el.classList.add('active');
}

// ─── BACKGROUNDS ───
function setBg(name, doSave=true) {
  ['city','meadow','sunset'].forEach(b => {
    const el = document.querySelector('.bg-'+b);
    if (el) el.classList.toggle('hidden', b!==name);
  });
  state.currentBg = name;
  $('bg-label').textContent = BG_INFO[name]?.label || '';
  updateBgThumbs();
  if (doSave) save();
}
function updateBgThumbs() {
  ['city','meadow','sunset'].forEach(b => {
    const el = $('thumb-'+b);
    if (el) el.classList.toggle('selected', b===state.currentBg);
  });
}

// ─── TIMER ───
function initTimerDisplay() {
  state.timerSeconds = state.timerDurations[state.timerMode] * 60;
  renderTimerDisplay();
  renderPomoDots();
}
function setTimerMode(mode) {
  if (state.timerRunning) resetTimer();
  state.timerMode = mode;
  state.timerSeconds = state.timerDurations[mode] * 60;
  document.querySelectorAll('.timer-tab').forEach((t,i) =>
    t.classList.toggle('active', ['pomodoro','short','long'][i]===mode));
  renderTimerDisplay();
}
function toggleTimer() {
  if (state.timerRunning) pauseTimer(); else startTimer();
}
function startTimer() {
  state.timerRunning = true;
  $('timer-start-btn').textContent = 'Pause';
  state.timerInterval = setInterval(() => {
    state.timerSeconds--;
    renderTimerDisplay();
    if (state.timerSeconds <= 0) timerDone();
  }, 1000);
}
function pauseTimer() {
  state.timerRunning = false;
  $('timer-start-btn').textContent = 'Start';
  clearInterval(state.timerInterval);
}
function resetTimer() {
  pauseTimer();
  state.timerSeconds = state.timerDurations[state.timerMode]*60;
  renderTimerDisplay();
}
function timerDone() {
  pauseTimer();
  if (state.timerMode==='pomodoro') {
    state.pomoCount = (state.pomoCount+1) % 4;
    state.todaySessions++;
    save();
    renderPomoDots();
    if (state.useSequence) {
      if (state.pomoCount===0) setTimerMode('long');
      else setTimerMode('short');
    } else {
      state.timerSeconds = state.timerDurations.pomodoro*60;
      renderTimerDisplay();
    }
  } else {
    setTimerMode('pomodoro');
  }
  if (state.notifEnabled && Notification.permission==='granted') {
    new Notification('Student Hub', {body:'Timer complete! Take a break or keep going.'});
  }
}
function renderTimerDisplay() {
  const m = Math.floor(state.timerSeconds/60);
  const s = state.timerSeconds%60;
  $('timer-display').textContent = fmt2(m)+':'+fmt2(s);
}
function renderPomoDots() {
  const dots = $('pomo-dots');
  if (!dots) return;
  dots.querySelectorAll('.pomo-dot').forEach((d,i) =>
    d.classList.toggle('filled', i<state.pomoCount));
}
function applyTimerSettings() {
  if ($('set-pomodoro')) $('set-pomodoro').value = state.timerDurations.pomodoro;
  if ($('set-short'))    $('set-short').value    = state.timerDurations.short;
  if ($('set-long'))     $('set-long').value     = state.timerDurations.long;
  if ($('seq-toggle'))   $('seq-toggle').classList.toggle('on', state.useSequence);
}

// ─── TASKS ───
function addTask() {
  const text = $('task-text').value.trim();
  if (!text) return;
  state.tasks.unshift({ id:uid(), text, due:$('task-due').value, done:false, created:Date.now() });
  $('task-text').value='';
  save(); renderTasks();
}
function toggleTask(id) {
  const t = state.tasks.find(t=>t.id===id);
  if (t) { t.done=!t.done; save(); renderTasks(); }
}
function deleteTask(id) {
  state.tasks = state.tasks.filter(t=>t.id!==id);
  save(); renderTasks();
}
function filterTasks(f, btn) {
  state.taskFilter = f;
  document.querySelectorAll('.filter-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  renderTasks();
}
function renderTasks() {
  const list = $('task-list');
  if (!list) return;
  list.innerHTML = '';
  let tasks = state.tasks;
  if (state.taskFilter==='pending') tasks = tasks.filter(t=>!t.done);
  if (state.taskFilter==='done') tasks = tasks.filter(t=>t.done);
  if (!tasks.length) {
    list.innerHTML = '<div class="empty-state"><div class="empty-icon">--</div><p>No tasks here</p></div>';
    return;
  }
  tasks.forEach(t => {
    const el = document.createElement('div');
    el.className = 'task-item'+(t.done?' done':'');
    const due = t.due ? `<span class="task-date">${t.due}</span>` : '';
    el.innerHTML = `
      <div class="task-check ${t.done?'checked':''}" onclick="toggleTask('${t.id}')">
        ${t.done?'&#10003;':''}
      </div>
      <span class="task-text">${t.text}</span>
      ${due}
      <span class="task-del" onclick="deleteTask('${t.id}')">&#10005;</span>
    `;
    list.appendChild(el);
  });
}

// ─── CONTACT ───
function submitContact() {
  const name=$('c-name').value.trim(), email=$('c-email').value.trim(), msg=$('c-msg').value.trim();
  if (!name||!email||!msg) { alert('Please fill Name, Email and Message.'); return; }
  $('contact-form-wrap').style.display = 'none';
  $('contact-success').classList.add('show');
}
function resetContact() {
  ['c-name','c-email','c-subject','c-msg'].forEach(id => { if ($(id)) $(id).value=''; });
  $('contact-form-wrap').style.display = 'block';
  $('contact-success').classList.remove('show');
}

// ─── MUSIC PLAYER ───
function initMusicPlayer() {
  const audio = $('audioPlayer');
  if (!audio) return;
  audio.volume = state.volume;
  loadTrack(state.currentTrack);
  updatePlayBtn();
}
function loadTrack(idx) {
  state.currentTrack = idx;
  const t = TRACKS[idx];
  $('music-track-name').textContent = t.name;
  const audio = $('audioPlayer');
  audio.src = t.file;
  if (state.musicPlaying) audio.play().catch(()=>{});
  buildTrackList();
  save();
}
function toggleMusic() {
  const audio = $('audioPlayer');
  if (state.musicPlaying) { audio.pause(); state.musicPlaying=false; }
  else { audio.play().catch(e=>console.log('Autoplay blocked')); state.musicPlaying=true; }
  updatePlayBtn();
}
function updatePlayBtn() {
  const btn = $('play-btn');
  if (btn) btn.innerHTML = state.musicPlaying ? '&#9646;&#9646;' : '&#9654;';
}
function prevTrack() { loadTrack((state.currentTrack-1+TRACKS.length)%TRACKS.length); }
function nextTrack() { loadTrack((state.currentTrack+1)%TRACKS.length); }
function setVolume(v) { state.volume=parseFloat(v); $('audioPlayer').volume=v; save(); }
function buildTrackList() {
  const list = $('track-list');
  if (!list) return;
  list.innerHTML = '';
  TRACKS.forEach((t,i) => {
    const el = document.createElement('div');
    el.style.cssText = 'display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.07);cursor:pointer;';
    const active = i===state.currentTrack;
    el.innerHTML = `<span style="font-size:14px;color:${active?'var(--accent)':'var(--text-muted)'}">${active?'&#9835;':'&#9834;'}</span>
      <span style="flex:1;font-size:0.88rem;font-weight:${active?700:400};color:${active?'var(--accent)':'var(--text-muted)'}">${t.name}</span>`;
    el.onclick = () => { loadTrack(i); if(!state.musicPlaying) toggleMusic(); };
    list.appendChild(el);
  });
}
function toggleMusicSetting() {
  const tog = $('music-toggle');
  const on = tog.classList.contains('on');
  tog.classList.toggle('on',!on);
  if (on) { $('audioPlayer').pause(); state.musicPlaying=false; updatePlayBtn(); }
  else { $('audioPlayer').play().catch(()=>{}); state.musicPlaying=true; updatePlayBtn(); }
}

// ─── SETTINGS ───
function openSettings() {
  $('settingsModal').classList.add('open');
  applyTimerSettings();
  buildTrackList();
  if ($('notif-toggle')) $('notif-toggle').classList.toggle('on', state.notifEnabled);
}
function closeSettings() { $('settingsModal').classList.remove('open'); }
function switchSettingsTab(tab, el) {
  document.querySelectorAll('.settings-nav-item').forEach(i=>i.classList.remove('active'));
  document.querySelectorAll('.settings-section').forEach(s=>s.classList.remove('active'));
  el.classList.add('active');
  $('set-'+tab).classList.add('active');
}
function saveSettings() {
  state.timerDurations.pomodoro = parseInt($('set-pomodoro').value)||25;
  state.timerDurations.short    = parseInt($('set-short').value)||5;
  state.timerDurations.long     = parseInt($('set-long').value)||15;
  state.useSequence             = $('seq-toggle').classList.contains('on');
  resetTimer();
  save();
  closeSettings();
}
function toggleSeq() { $('seq-toggle').classList.toggle('on'); }
function toggleNotif() {
  if (!state.notifEnabled) {
    Notification.requestPermission().then(p => {
      state.notifEnabled = p==='granted';
      $('notif-toggle').classList.toggle('on', state.notifEnabled);
    });
  } else {
    state.notifEnabled = false;
    $('notif-toggle').classList.remove('on');
  }
}
function resetAll() {
  const key = state.currentUser ? 'sh_'+state.currentUser.email : 'sh_guest';
  localStorage.removeItem(key);
  Object.assign(state, { tasks:[], timerDurations:{pomodoro:25,short:5,long:15}, pomoCount:0, todaySessions:0, currentBg:'city', currentTrack:0 });
  renderTasks();
  setBg('city'); loadTrack(0); initTimerDisplay();
  closeSettings();
}

// ─── FOCUS MODE ───
function openFocusMode() {
  state.focusActive = true;
  $('focusOverlay').classList.add('active');
  state.focusTimerSeconds = state.timerDurations[state.focusMode] * 60;
  renderFocusTimer();
  renderFocusDots();
  updateFocusModeTabs();
  // Try fullscreen
  if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(()=>{});
  }
}
function closeFocusMode() {
  state.focusActive = false;
  $('focusOverlay').classList.remove('active');
  clearInterval(state.focusTimerInterval);
  state.focusTimerRunning = false;
  if (document.exitFullscreen && document.fullscreenElement) {
    document.exitFullscreen().catch(()=>{});
  }
}
function setFocusMode(mode) {
  if (state.focusTimerRunning) {
    clearInterval(state.focusTimerInterval);
    state.focusTimerRunning = false;
    $('focus-start-btn').textContent = 'Start';
  }
  state.focusMode = mode;
  state.focusTimerSeconds = state.timerDurations[mode] * 60;
  renderFocusTimer();
  updateFocusModeTabs();
}
function updateFocusModeTabs() {
  document.querySelectorAll('.focus-mode-tab').forEach((t,i) =>
    t.classList.toggle('active', ['pomodoro','short','long'][i]===state.focusMode));
}
function toggleFocusTimer() {
  if (state.focusTimerRunning) pauseFocusTimer(); else startFocusTimer();
}
function startFocusTimer() {
  state.focusTimerRunning = true;
  $('focus-start-btn').textContent = 'Pause';
  state.focusTimerInterval = setInterval(() => {
    state.focusTimerSeconds--;
    renderFocusTimer();
    if (state.focusTimerSeconds <= 0) focusTimerDone();
  }, 1000);
}
function pauseFocusTimer() {
  state.focusTimerRunning = false;
  $('focus-start-btn').textContent = 'Start';
  clearInterval(state.focusTimerInterval);
}
function resetFocusTimer() {
  pauseFocusTimer();
  state.focusTimerSeconds = state.timerDurations[state.focusMode] * 60;
  renderFocusTimer();
}
function focusTimerDone() {
  pauseFocusTimer();
  if (state.focusMode==='pomodoro') {
    state.pomoCount = (state.pomoCount+1) % 4;
    state.todaySessions++;
    save();
    renderFocusDots();
    if (state.useSequence) {
      if (state.pomoCount===0) setFocusMode('long');
      else setFocusMode('short');
    } else {
      state.focusTimerSeconds = state.timerDurations.pomodoro*60;
      renderFocusTimer();
    }
  } else {
    setFocusMode('pomodoro');
  }
  if (state.notifEnabled && Notification.permission==='granted') {
    new Notification('Student Hub', {body:'Focus session complete!'});
  }
}
function renderFocusTimer() {
  const m = Math.floor(state.focusTimerSeconds/60);
  const s = state.focusTimerSeconds%60;
  $('focus-timer-display').textContent = fmt2(m)+':'+fmt2(s);
}
function renderFocusDots() {
  const dots = $('focus-pomo-dots');
  if (!dots) return;
  dots.querySelectorAll('.focus-pomo-dot').forEach((d,i) =>
    d.classList.toggle('filled', i<state.pomoCount));
}
function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(()=>{});
  } else {
    document.exitFullscreen().catch(()=>{});
  }
}

// ─── KEYBOARD SHORTCUTS ───
document.addEventListener('keydown', e => {
  if (e.key==='Escape') {
    closeSettings();
    closeAuth();
    if (state.focusActive) closeFocusMode();
  }
  if (e.key===' ' && e.target.tagName!=='INPUT' && e.target.tagName!=='TEXTAREA') {
    e.preventDefault();
    if (state.focusActive) toggleFocusTimer();
    else if ($('mod-timer').classList.contains('active')) toggleTimer();
  }
});

// ─── BOOT (no login required) ───
document.addEventListener('DOMContentLoaded', () => {
  initApp();
});
