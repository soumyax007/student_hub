/* Student Hub – App Logic (final) */
const TRACKS=[
  {name:'Sakura Breeze',sub:'Lo-fi Study Music',file:'assets/audio/florews-sakura-325896.mp3'},
  {name:'Meditate 741Hz',sub:'Lo-fi Study Music',file:'assets/audio/siarhei_korbut-meditate-with-me-741-hz-short-pixabay-317512.mp3'},
  {name:'Mountain Study',sub:'Nature Ambient',file:'assets/audio/the_mountain-natural-study-141476.mp3'},
  {name:'Lo-Fi Aesthetic',sub:'Lo-fi Study Music',file:'assets/audio/tunetank-aesthetic-lo-fi-beat-348346.mp3'},
];

const state={
  currentUser:null,tasks:[],
  timerMode:'pomodoro',timerDurations:{pomodoro:25,short:5,long:15},
  timerRunning:false,timerSeconds:25*60,timerInterval:null,
  pomoCount:0,useSequence:true,todaySessions:0,
  currentBg:'city',currentTrack:0,musicPlaying:false,volume:0.4,
  notifEnabled:false,taskFilter:'all',currentPage:'timer'
};

const $=id=>document.getElementById(id);
const uid=()=>Math.random().toString(36).substr(2,9);
const fmt2=n=>String(n).padStart(2,'0');
const today=()=>new Date().toISOString().split('T')[0];
const save=()=>{const k=state.currentUser?'sh_'+state.currentUser.email:'sh_guest';localStorage.setItem(k,JSON.stringify({tasks:state.tasks,timerDurations:state.timerDurations,currentBg:state.currentBg,currentTrack:state.currentTrack,volume:state.volume,useSequence:state.useSequence,todaySessions:state.todaySessions}))};
const load=()=>{const k=state.currentUser?'sh_'+state.currentUser.email:'sh_guest';const d=localStorage.getItem(k);if(d)Object.assign(state,JSON.parse(d))};

/* AUTH */
function getUsers(){return JSON.parse(localStorage.getItem('sh_users')||'[]')}
function saveUsers(u){localStorage.setItem('sh_users',JSON.stringify(u))}
function switchAuthTab(t){
  document.querySelectorAll('.auth-tab').forEach(b=>b.classList.remove('active'));
  if(t==='login'){$('authTabLogin').classList.add('active');$('loginForm').style.display='block';$('registerForm').style.display='none'}
  else{$('authTabRegister').classList.add('active');$('loginForm').style.display='none';$('registerForm').style.display='block'}
}
function doLogin(){
  const e=$('login-email').value.trim(),p=$('login-pass').value;
  $('login-err').textContent='';
  if(!e||!p){$('login-err').textContent='Fill all fields.';return}
  const u=getUsers().find(u=>u.email===e&&u.pass===p);
  if(!u){$('login-err').textContent='Invalid email or password.';return}
  loginAs(u);
}
function doRegister(){
  const n=$('reg-name').value.trim(),e=$('reg-email').value.trim(),p=$('reg-pass').value;
  $('reg-err').textContent='';
  if(!n||!e||!p){$('reg-err').textContent='Fill all fields.';return}
  if(p.length<6){$('reg-err').textContent='Password 6+ chars.';return}
  const users=getUsers();
  if(users.find(u=>u.email===e)){$('reg-err').textContent='Email taken.';return}
  const u={name:n,email:e,pass:p};users.push(u);saveUsers(users);loginAs(u);
}
function loginAs(u){
  state.currentUser=u;load();
  $('loginForm').style.display='none';$('registerForm').style.display='none';
  $('loggedInSection').style.display='block';
  $('account-name').textContent=u.name;$('account-email').textContent=u.email;
  renderTasks();updateDashboard();initTimerDisplay();initMusicPlayer();
}
function doLogout(){
  save();state.currentUser=null;
  $('loggedInSection').style.display='none';$('loginForm').style.display='block';
  switchAuthTab('login');clearInterval(state.timerInterval);
}

/* PAGE NAV */
function showPage(name,btn){
  state.currentPage=name;
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t=>t.classList.remove('active'));
  $('page-'+name).classList.add('active');
  if(btn)btn.classList.add('active');
  if(name==='dashboard')updateDashboard();
}

/* INIT */
function initApp(){
  load();setInterval(()=>{},60000);
  setBg(state.currentBg,false);renderTasks();updateDashboard();
  initTimerDisplay();initMusicPlayer();applyTimerSettings();updateBgThumbs();
  if($('task-due'))$('task-due').value=today();
  $('dash-date').textContent=new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'});
}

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
function renderTasks(){const list=$('task-list');if(!list)return;list.innerHTML='';let tasks=state.tasks;if(state.taskFilter==='pending')tasks=tasks.filter(t=>!t.done);if(state.taskFilter==='done')tasks=tasks.filter(t=>t.done);if(!tasks.length){list.innerHTML='<div class="empty-state"><div class="empty-icon">&#9745;</div>No tasks here!</div>';return}tasks.forEach(t=>{const el=document.createElement('div');el.className='task-item'+(t.done?' done':'');el.innerHTML=`<div class="task-check ${t.done?'checked':''}" onclick="toggleTask('${t.id}')">${t.done?'&#10003;':''}</div><span class="task-text">${t.text}</span>${t.due?`<span class="task-date">${t.due}</span>`:''}<span class="task-del" onclick="deleteTask('${t.id}')">&#10005;</span>`;list.appendChild(el)})}

/* DASHBOARD */
function updateDashboard(){
  const done=state.tasks.filter(t=>t.done).length,total=state.tasks.length;
  if($('stat-sessions'))$('stat-sessions').textContent=state.todaySessions;
  if($('stat-tasks'))$('stat-tasks').textContent=done;
  if($('stat-total'))$('stat-total').textContent=total;
  if($('stat-pending'))$('stat-pending').textContent=total-done;
  if($('prog-label'))$('prog-label').textContent=`${done} / ${total}`;
  if($('prog-fill'))$('prog-fill').style.width=total?(done/total*100)+'%':'0%';
  const up=$('upcoming-tasks');if(!up)return;up.innerHTML='';
  const pending=state.tasks.filter(t=>!t.done).slice(0,5);
  if(!pending.length){up.innerHTML='<div style="color:rgba(255,255,255,0.4);font-size:.82rem;padding:6px 0">No pending tasks</div>';return}
  pending.forEach(t=>{const el=document.createElement('div');el.className='task-item';el.innerHTML=`<div class="task-check" onclick="toggleTask('${t.id}');updateDashboard()"></div><span class="task-text">${t.text}</span>${t.due?`<span class="task-date">${t.due}</span>`:''}`;up.appendChild(el)})
}

/* CONTACT */
function submitContact(){const n=$('c-name').value.trim(),e=$('c-email').value.trim(),m=$('c-msg').value.trim();if(!n||!e||!m){alert('Please fill Name, Email and Message.');return}$('contact-form-wrap').style.display='none';$('contact-success').classList.add('show')}
function resetContact(){['c-name','c-email','c-subject','c-msg'].forEach(id=>{if($(id))$(id).value=''});$('contact-form-wrap').style.display='block';$('contact-success').classList.remove('show')}

/* MUSIC */
function initMusicPlayer(){const a=$('audioPlayer');if(!a)return;a.volume=state.volume;if($('vol-range'))$('vol-range').value=state.volume;loadTrack(state.currentTrack);updatePlayBtn()}
function loadTrack(i){state.currentTrack=i;const t=TRACKS[i];$('widget-track').textContent=t.name;$('widget-sub').textContent=t.sub;$('audioPlayer').src=t.file;if(state.musicPlaying)$('audioPlayer').play().catch(()=>{});save()}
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
function resetAll(){const k=state.currentUser?'sh_'+state.currentUser.email:'sh_guest';localStorage.removeItem(k);Object.assign(state,{tasks:[],timerDurations:{pomodoro:25,short:5,long:15},pomoCount:0,todaySessions:0,currentBg:'city',currentTrack:0});renderTasks();updateDashboard();setBg('city');loadTrack(0);initTimerDisplay();closeSettings()}

/* FOCUS = FULLSCREEN */
function goFlocus(){if(!document.fullscreenElement){document.documentElement.requestFullscreen().catch(()=>{})}else{document.exitFullscreen().catch(()=>{})}}

/* KEYBOARD */
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSettings();if(e.key===' '&&e.target.tagName!=='INPUT'&&e.target.tagName!=='TEXTAREA'&&state.currentPage==='timer'){e.preventDefault();toggleTimer()}});

/* BOOT */
document.addEventListener('DOMContentLoaded',()=>{initApp()});
