/* Student Hub – Application Logic (Flocus aesthetic, all modules) */
const TRACKS=[
  {name:'Sakura Breeze',file:'assets/audio/florews-sakura-325896.mp3'},
  {name:'Meditate With Me',file:'assets/audio/siarhei_korbut-meditate-with-me-741-hz-short-pixabay-317512.mp3'},
  {name:'Mountain Study',file:'assets/audio/the_mountain-natural-study-141476.mp3'},
  {name:'Lo-Fi Aesthetic',file:'assets/audio/tunetank-aesthetic-lo-fi-beat-348346.mp3'},
];
const BG_INFO={city:'City Twilight',meadow:'Green Meadow',sunset:'Sunset Valley'};

const state={
  currentUser:null,tasks:[],notes:[],birthdays:[],
  timerMode:'pomodoro',timerDurations:{pomodoro:25,short:5,long:15},
  timerRunning:false,timerSeconds:25*60,timerInterval:null,
  pomoCount:0,useSequence:true,todaySessions:0,
  currentBg:'city',currentTrack:0,musicPlaying:false,volume:0.4,
  notifEnabled:false,currentNoteId:null,taskFilter:'all',
  focusActive:false,focusRunning:false,focusInterval:null,focusSec:25*60,focusMode:'pomodoro'
};

const $=id=>document.getElementById(id);
const uid=()=>Math.random().toString(36).substr(2,9);
const fmt2=n=>String(n).padStart(2,'0');
const today=()=>new Date().toISOString().split('T')[0];
const save=()=>{const k=state.currentUser?'sh_'+state.currentUser.email:'sh_guest';localStorage.setItem(k,JSON.stringify({tasks:state.tasks,notes:state.notes,birthdays:state.birthdays,timerDurations:state.timerDurations,currentBg:state.currentBg,currentTrack:state.currentTrack,volume:state.volume,useSequence:state.useSequence,todaySessions:state.todaySessions}))};
const load=()=>{const k=state.currentUser?'sh_'+state.currentUser.email:'sh_guest';const d=localStorage.getItem(k);if(d)Object.assign(state,JSON.parse(d))};

/* AUTH */
function switchAuthTab(t){document.querySelectorAll('.tab-btn').forEach((b,i)=>b.classList.toggle('active',(t==='login'&&i===0)||(t==='register'&&i===1)));$('login-form').style.display=t==='login'?'block':'none';$('register-form').style.display=t==='register'?'block':'none'}
function getUsers(){return JSON.parse(localStorage.getItem('sh_users')||'[]')}
function saveUsers(u){localStorage.setItem('sh_users',JSON.stringify(u))}
function doLogin(){const e=$('login-email').value.trim(),p=$('login-pass').value;$('login-err').textContent='';if(!e||!p){$('login-err').textContent='Fill all fields.';return}const u=getUsers().find(u=>u.email===e&&u.pass===p);if(!u){$('login-err').textContent='Invalid credentials.';return}loginAs(u)}
function doRegister(){const n=$('reg-name').value.trim(),e=$('reg-email').value.trim(),p=$('reg-pass').value;$('reg-err').textContent='';if(!n||!e||!p){$('reg-err').textContent='Fill all fields.';return}if(p.length<6){$('reg-err').textContent='Password 6+ chars.';return}const users=getUsers();if(users.find(u=>u.email===e)){$('reg-err').textContent='Email taken.';return}const u={name:n,email:e,pass:p};users.push(u);saveUsers(users);loginAs(u)}
function loginAs(u){state.currentUser=u;load();$('login-screen').style.display='none';$('app').classList.add('visible');$('user-pill').textContent=u.name.split(' ')[0];$('account-name').textContent=u.name;$('account-email').textContent=u.email;initApp()}
function skipLogin(){$('login-screen').style.display='none';$('app').classList.add('visible');load();initApp()}
function doLogout(){save();state.currentUser=null;$('app').classList.remove('visible');$('login-screen').style.display='flex';clearInterval(state.timerInterval);closeSettings()}

/* INIT */
function initApp(){updateClock();setInterval(updateClock,1000);setBg(state.currentBg,false);renderTasks();renderNotes();renderBirthdays();updateDashboard();initTimerDisplay();initMusicPlayer();applyTimerSettings();updateBgThumbs();if($('task-due'))$('task-due').value=today()}
function updateClock(){const d=new Date();$('clock').textContent=fmt2(d.getHours())+':'+fmt2(d.getMinutes())}

/* MODULES (slide-up panels) */
let openPanel=null;
function showModule(name,btn){
  if(openPanel===name){closeModule();return}
  document.querySelectorAll('.module-panel').forEach(p=>p.classList.remove('open'));
  document.querySelectorAll('.nav-tab').forEach(t=>t.classList.remove('active'));
  const panel=$('mod-'+name);
  if(panel){panel.style.display='block';setTimeout(()=>panel.classList.add('open'),10);openPanel=name}
  if(btn)btn.classList.add('active');
  if(name==='dashboard')updateDashboard();
}
function closeModule(){document.querySelectorAll('.module-panel').forEach(p=>{p.classList.remove('open');setTimeout(()=>{if(!p.classList.contains('open'))p.style.display='none'},400)});document.querySelectorAll('.nav-tab').forEach(t=>t.classList.remove('active'));openPanel=null}

/* BACKGROUNDS */
function setBg(name,doSave=true){['city','meadow','sunset'].forEach(b=>{const el=document.querySelector('.bg-'+b);if(el)el.classList.toggle('hidden',b!==name)});state.currentBg=name;updateBgThumbs();if(doSave)save()}
function updateBgThumbs(){['city','meadow','sunset'].forEach(b=>{const el=$('thumb-'+b);if(el)el.classList.toggle('selected',b===state.currentBg)})}

/* TIMER */
function initTimerDisplay(){state.timerSeconds=state.timerDurations[state.timerMode]*60;renderTimer();renderPomoDots()}
function setTimerMode(m){if(state.timerRunning)resetTimer();state.timerMode=m;state.timerSeconds=state.timerDurations[m]*60;document.querySelectorAll('.timer-tab').forEach((t,i)=>t.classList.toggle('active',['pomodoro','short','long'][i]===m));renderTimer()}
function toggleTimer(){if(state.timerRunning)pauseTimer();else startTimer()}
function startTimer(){state.timerRunning=true;$('timer-start-btn').textContent='pause';state.timerInterval=setInterval(()=>{state.timerSeconds--;renderTimer();if(state.timerSeconds<=0)timerDone()},1000)}
function pauseTimer(){state.timerRunning=false;$('timer-start-btn').textContent='start';clearInterval(state.timerInterval)}
function resetTimer(){pauseTimer();state.timerSeconds=state.timerDurations[state.timerMode]*60;renderTimer()}
function timerDone(){pauseTimer();if(state.timerMode==='pomodoro'){state.pomoCount=(state.pomoCount+1)%4;state.todaySessions++;save();renderPomoDots();if(state.useSequence){state.pomoCount===0?setTimerMode('long'):setTimerMode('short')}else{state.timerSeconds=state.timerDurations.pomodoro*60;renderTimer()}}else setTimerMode('pomodoro');if(state.notifEnabled&&Notification.permission==='granted')new Notification('Student Hub',{body:'Timer complete!'})}
function renderTimer(){const m=Math.floor(state.timerSeconds/60),s=state.timerSeconds%60;$('timer-display').textContent=fmt2(m)+':'+fmt2(s)}
function renderPomoDots(){const d=$('pomo-dots');if(!d)return;d.querySelectorAll('.pomo-dot').forEach((dot,i)=>dot.classList.toggle('filled',i<state.pomoCount))}

/* TASKS */
function addTask(){const t=$('task-text').value.trim();if(!t)return;state.tasks.unshift({id:uid(),text:t,due:$('task-due').value,done:false,created:Date.now()});$('task-text').value='';save();renderTasks();updateDashboard()}
function toggleTask(id){const t=state.tasks.find(x=>x.id===id);if(t){t.done=!t.done;save();renderTasks();updateDashboard()}}
function deleteTask(id){state.tasks=state.tasks.filter(x=>x.id!==id);save();renderTasks();updateDashboard()}
function filterTasks(f,btn){state.taskFilter=f;document.querySelectorAll('.filter-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active');renderTasks()}
function renderTasks(){const list=$('task-list');if(!list)return;list.innerHTML='';let tasks=state.tasks;if(state.taskFilter==='pending')tasks=tasks.filter(t=>!t.done);if(state.taskFilter==='done')tasks=tasks.filter(t=>t.done);if(!tasks.length){list.innerHTML='<div class="empty-state">No tasks yet</div>';return}tasks.forEach(t=>{const el=document.createElement('div');el.className='task-item'+(t.done?' done':'');el.innerHTML=`<div class="task-check ${t.done?'checked':''}" onclick="toggleTask('${t.id}')">${t.done?'&#10003;':''}</div><span class="task-text">${t.text}</span>${t.due?`<span class="task-date">${t.due}</span>`:''}<span class="task-del" onclick="deleteTask('${t.id}')">&#10005;</span>`;list.appendChild(el)})}

/* NOTES */
function openNoteEditor(id){state.currentNoteId=id||null;const n=id?state.notes.find(x=>x.id===id):null;$('note-title-input').value=n?.title||'';$('note-body-input').value=n?.body||'';$('noteEditorOverlay').classList.add('open');setTimeout(()=>$('note-title-input').focus(),100)}
function closeNoteEditor(){$('noteEditorOverlay').classList.remove('open')}
function saveNote(){const t=$('note-title-input').value.trim(),b=$('note-body-input').value.trim();if(!t&&!b){closeNoteEditor();return}if(state.currentNoteId){const n=state.notes.find(x=>x.id===state.currentNoteId);if(n){n.title=t;n.body=b;n.updated=Date.now()}}else state.notes.unshift({id:uid(),title:t,body:b,created:Date.now(),updated:Date.now()});save();renderNotes();closeNoteEditor();updateDashboard()}
function deleteNote(id){state.notes=state.notes.filter(x=>x.id!==id);save();renderNotes();updateDashboard()}
function renderNotes(){const grid=$('notes-grid');if(!grid)return;grid.innerHTML='';const q=($('note-search')?.value||'').toLowerCase();let notes=state.notes.filter(n=>(n.title+n.body).toLowerCase().includes(q));if(!notes.length){grid.innerHTML='<div class="empty-state" style="grid-column:1/-1">No notes yet</div>';return}notes.forEach(n=>{const el=document.createElement('div');el.className='note-card';const d=new Date(n.updated||n.created).toLocaleDateString();el.innerHTML=`<button class="note-del" onclick="event.stopPropagation();deleteNote('${n.id}')">&#10005;</button><h4>${n.title||'Untitled'}</h4><p>${n.body}</p><div class="note-date">${d}</div>`;el.onclick=()=>openNoteEditor(n.id);grid.appendChild(el)})}

/* BIRTHDAYS */
function addBirthday(){const n=$('bday-name').value.trim(),d=$('bday-date').value;if(!n||!d)return;state.birthdays.push({id:uid(),name:n,date:d});state.birthdays.sort((a,b)=>daysUntil(a.date)-daysUntil(b.date));$('bday-name').value='';$('bday-date').value='';save();renderBirthdays();updateDashboard()}
function deleteBday(id){state.birthdays=state.birthdays.filter(x=>x.id!==id);save();renderBirthdays();updateDashboard()}
function daysUntil(ds){const t=new Date();t.setHours(0,0,0,0);const d=new Date(ds);let n=new Date(t.getFullYear(),d.getMonth(),d.getDate());if(n<t)n.setFullYear(t.getFullYear()+1);return Math.round((n-t)/(864e5))}
function renderBirthdays(){const list=$('bday-list');if(!list)return;list.innerHTML='';if(!state.birthdays.length){list.innerHTML='<div class="empty-state">No birthdays added</div>';return}state.birthdays.forEach(b=>{const days=daysUntil(b.date);const ds=new Date(b.date).toLocaleDateString('en-US',{month:'long',day:'numeric'});let bc='',bt=`In ${days} days`;if(days===0){bc='today';bt='Today!'}else if(days<=7){bc='soon';bt=`${days}d away`}const el=document.createElement('div');el.className='bday-item';el.innerHTML=`<div class="bday-avatar">${b.name[0].toUpperCase()}</div><div class="bday-info"><div class="bday-name">${b.name}</div><div class="bday-date">${ds}</div></div><div class="bday-badge ${bc}">${bt}</div><span class="task-del" onclick="deleteBday('${b.id}')">&#10005;</span>`;list.appendChild(el)})}

/* DASHBOARD */
function updateDashboard(){const done=state.tasks.filter(t=>t.done).length,total=state.tasks.length;if($('stat-sessions'))$('stat-sessions').textContent=state.todaySessions;if($('stat-tasks'))$('stat-tasks').textContent=done;if($('stat-notes'))$('stat-notes').textContent=state.notes.length;if($('stat-bdays'))$('stat-bdays').textContent=state.birthdays.length;if($('prog-label'))$('prog-label').textContent=`${done} / ${total}`;if($('prog-fill'))$('prog-fill').style.width=total?(done/total*100)+'%':'0%';const up=$('upcoming-tasks');if(!up)return;up.innerHTML='';const pending=state.tasks.filter(t=>!t.done).slice(0,4);if(!pending.length){up.innerHTML='<div style="color:var(--text-muted);font-size:.82rem;padding:8px 0">All clear</div>';return}pending.forEach(t=>{const el=document.createElement('div');el.className='task-item';el.innerHTML=`<div class="task-check" onclick="toggleTask('${t.id}');updateDashboard()"></div><span class="task-text">${t.text}</span>${t.due?`<span class="task-date">${t.due}</span>`:''}`;up.appendChild(el)})}

/* CONTACT */
function submitContact(){const n=$('c-name').value.trim(),e=$('c-email').value.trim(),m=$('c-msg').value.trim();if(!n||!e||!m){alert('Please fill Name, Email and Message.');return}$('contact-form-wrap').style.display='none';$('contact-success').classList.add('show')}
function resetContact(){['c-name','c-email','c-subject','c-msg'].forEach(id=>{if($(id))$(id).value=''});$('contact-form-wrap').style.display='block';$('contact-success').classList.remove('show')}

/* MUSIC */
function initMusicPlayer(){const a=$('audioPlayer');if(!a)return;a.volume=state.volume;loadTrack(state.currentTrack);updatePlayBtn()}
function loadTrack(i){state.currentTrack=i;const t=TRACKS[i];$('widget-track').textContent=t.name;$('audioPlayer').src=t.file;if(state.musicPlaying)$('audioPlayer').play().catch(()=>{});save()}
function toggleMusic(){const a=$('audioPlayer');if(state.musicPlaying){a.pause();state.musicPlaying=false}else{a.play().catch(()=>{});state.musicPlaying=true}updatePlayBtn()}
function updatePlayBtn(){const b=$('widget-play');if(b)b.innerHTML=state.musicPlaying?'&#9646;&#9646;':'&#9654;'}
function prevTrack(){loadTrack((state.currentTrack-1+TRACKS.length)%TRACKS.length)}
function nextTrack(){loadTrack((state.currentTrack+1)%TRACKS.length)}
function setVolume(v){state.volume=parseFloat(v);$('audioPlayer').volume=v;save()}

/* SETTINGS */
function openSettings(){$('settingsOverlay').classList.add('open');applyTimerSettings();updateBgThumbs();if($('notif-toggle'))$('notif-toggle').classList.toggle('on',state.notifEnabled)}
function closeSettings(){$('settingsOverlay').classList.remove('open')}
function switchSettingsTab(tab,el){document.querySelectorAll('.settings-nav-item').forEach(i=>i.classList.remove('active'));document.querySelectorAll('.settings-section').forEach(s=>s.classList.remove('active'));el.classList.add('active');$('set-'+tab).classList.add('active')}
function saveSettings(){state.timerDurations.pomodoro=parseInt($('set-pomodoro').value)||25;state.timerDurations.short=parseInt($('set-short').value)||5;state.timerDurations.long=parseInt($('set-long').value)||15;state.useSequence=$('seq-toggle').classList.contains('on');resetTimer();save();closeSettings()}
function applyTimerSettings(){if($('set-pomodoro'))$('set-pomodoro').value=state.timerDurations.pomodoro;if($('set-short'))$('set-short').value=state.timerDurations.short;if($('set-long'))$('set-long').value=state.timerDurations.long;if($('seq-toggle'))$('seq-toggle').classList.toggle('on',state.useSequence)}
function toggleSeq(){$('seq-toggle').classList.toggle('on')}
function toggleNotif(){if(!state.notifEnabled){Notification.requestPermission().then(p=>{state.notifEnabled=p==='granted';$('notif-toggle').classList.toggle('on',state.notifEnabled)})}else{state.notifEnabled=false;$('notif-toggle').classList.remove('on')}}
function resetAll(){const k=state.currentUser?'sh_'+state.currentUser.email:'sh_guest';localStorage.removeItem(k);Object.assign(state,{tasks:[],notes:[],birthdays:[],timerDurations:{pomodoro:25,short:5,long:15},pomoCount:0,todaySessions:0,currentBg:'city',currentTrack:0});renderTasks();renderNotes();renderBirthdays();updateDashboard();setBg('city');loadTrack(0);initTimerDisplay();closeSettings()}

/* FOCUS MODE */
function openFocus(){state.focusActive=true;$('focusOverlay').classList.add('active');state.focusSec=state.timerDurations[state.focusMode]*60;renderFocus();if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{})}
function closeFocus(){state.focusActive=false;$('focusOverlay').classList.remove('active');clearInterval(state.focusInterval);state.focusRunning=false;if(document.exitFullscreen&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
function setFocusMode(m){if(state.focusRunning){clearInterval(state.focusInterval);state.focusRunning=false;$('focus-start').textContent='start'}state.focusMode=m;state.focusSec=state.timerDurations[m]*60;renderFocus();document.querySelectorAll('.focus-tab').forEach((t,i)=>t.classList.toggle('active',['pomodoro','short','long'][i]===m))}
function toggleFocus(){if(state.focusRunning){state.focusRunning=false;$('focus-start').textContent='start';clearInterval(state.focusInterval)}else{state.focusRunning=true;$('focus-start').textContent='pause';state.focusInterval=setInterval(()=>{state.focusSec--;renderFocus();if(state.focusSec<=0)focusDone()},1000)}}
function resetFocus(){clearInterval(state.focusInterval);state.focusRunning=false;$('focus-start').textContent='start';state.focusSec=state.timerDurations[state.focusMode]*60;renderFocus()}
function focusDone(){clearInterval(state.focusInterval);state.focusRunning=false;$('focus-start').textContent='start';if(state.focusMode==='pomodoro'){state.pomoCount=(state.pomoCount+1)%4;state.todaySessions++;save();renderPomoDots()}setFocusMode(state.focusMode==='pomodoro'?(state.pomoCount===0?'long':'short'):'pomodoro')}
function renderFocus(){const m=Math.floor(state.focusSec/60),s=state.focusSec%60;$('focus-display').textContent=fmt2(m)+':'+fmt2(s)}

/* KEYBOARD */
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeSettings();closeNoteEditor();closeModule();if(state.focusActive)closeFocus()}if(e.key===' '&&e.target.tagName!=='INPUT'&&e.target.tagName!=='TEXTAREA'){e.preventDefault();if(state.focusActive)toggleFocus();else toggleTimer()}});

/* BOOT */
document.addEventListener('DOMContentLoaded',()=>{/* login screen shown by default */});
