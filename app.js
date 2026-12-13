import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';


(function(){
'use strict';

/* ---------- config ---------- */
var TYPES={
  hard:{label:'Hard',code:'HARD',pts:10,blurb:'Intervals and tests, at or faster than 2k pace.'},
  scull:{label:'Scull',code:'SCULL',pts:3,blurb:'On the water in a single scull, steady or easy.'},
  ut1:{label:'UT1',code:'UT1',pts:6,blurb:'Steady and strong, rate 20 to 24.'},
  str:{label:'Strength',code:'STR',pts:4,blurb:'Weights, circuits and core.'},
  ut2:{label:'UT2',code:'UT2',pts:3,blurb:'Long and easy. You can chat.'}
};
var ORDER=['hard','scull','ut1','str','ut2'];
var MINUTE_TYPES=['ut2','scull'];
var COLORS={
  berry:{fill:'#C0273B',ink:'#FFFFFF',name:'Cranberry'},
  pine:{fill:'#1E6A52',ink:'#FFFFFF',name:'Pine'},
  gold:{fill:'#E3A112',ink:'#2A1E00',name:'Gold'},
  ice:{fill:'#86C5E6',ink:'#0B2A3A',name:'Ice'},
  plum:{fill:'#7A3E86',ink:'#FFFFFF',name:'Plum'},
  tangerine:{fill:'#D9622B',ink:'#FFFFFF',name:'Tangerine'}
};
var BONUS_N=3, BONUS_PTS=5;
var MILES=[[25,'Candy cane'],[50,'Gingerbread'],[100,'Hot cocoa'],[150,'Reindeer'],[200,'Sleigh bells'],[300,'North Pole']];
var SUGGEST=['Tara','Eliza'];
var MENUS=[
  [['ut2','60 min steady','Rate 18 to 20. Same split the whole way, chatty effort.'],['hard','8 × 500 m','1:30 rest. Same split every piece, at or under your 2k pace.'],['ut1','3 × 15 min','Rate 20 to 22, 2 min rest. Strong and rhythmic.']],
  [['ut2','75 min steady','Rate 18 to 20. Settle in and keep it smooth.'],['hard','4 × 1000 m','3:00 rest. Aim for the same split on all four.'],['ut1','40 min continuous','Rate 20 to 22. Hold one split from start to finish.']],
  [['ut2','2 × 40 min steady','Rate 18 to 20, 3 min rest between.'],['hard','500 / 1000 / 1500 / 1000 / 500 m','Pyramid with about 2 min rest. Go as hard as you can hold.'],['ut1','5 × 8 min','Rate 22 to 24, 2 min rest. Work hard, do not race.']],
  [['ut2','60 min steady','Rate 18 to 20, with 10 power strokes at the end of every 10 minutes.'],['hard','3 × 2000 m','5:00 rest. Settle into a pace you can repeat.'],['ut1','4 × 10 min','Rate 20 to 22, 2 min rest.']],
  [['ut2','90 min steady','Rate 18 to 20. Eat beforehand and keep the effort easy.'],['hard','6 × 3 min','3 min rest. Same split on all six, a touch faster than 5k pace.'],['ut1','3 × 20 min','Rate 20 to 22, 3 min rest. Stay relaxed in the shoulders.']],
  [['ut2','5 × 12 min','Rate 18 to 20, 1 min rest between pieces.'],['hard','10 × 1 min on / 1 min off','Rate 28 to 32 on the minute. Hold the same split every time.'],['ut1','50 min continuous','Rate 20 to 22. One split from start to finish.']]
];
var PLAN_ANCHOR='2026-12-07';
var IDEAS={
  hard:[
    ['2k test','2000 m flat out. Warm up 10 min with a few firm strokes, pace it evenly and empty the tank in the last 500 m.'],
    ['6 × 3 min / 3 min rest','A touch faster than 5k pace. Same split on all six pieces.'],
    ['10 × 1 min on / 1 min off','Rate 28 to 32 on the minute, easy paddling off. Hold the split.'],
    ['4 × 750 m / 3 min rest','At or under 2k pace. Hardest part is the third one.'],
    ['Broken 2k: 4 × 500 m / 20 sec rest','Race feel with tiny breaks. Go out at 2k pace and hang on.'],
    ['Minute ladder: 1-2-3-4-3-2-1 min','Rest equal to the piece you just did. Rate up as the pieces get shorter.'],
    ['5k time trial','5000 m with even splits. Settle in for the first 1000 m, then build.'],
    ['30 sec sprints × 12 / 90 sec easy','Power strokes from a standing start on the flywheel. Rate 34 or more, full recovery.']
  ],
  ut1:[
    ['3 × 20 min / 3 min rest','Rate 20 to 22. Strong, rhythmic, same split each piece.'],
    ['50 min continuous','Rate 20 to 22. One steady split, no drifting.'],
    ['5-10-15-10-5 min / 2 min rest','Steady pyramid at rate 20 to 22. Keep the split constant as pieces change length.'],
    ['6 × 6 min / 2 min rest','Rate 22. Work hard, do not race.'],
    ['Rate ladder: 3 × 10 min at 20, 22, 24','Same split throughout, only the rate climbs. Find the easiest way to hold it.'],
    ['4 × 12 min / 2 min rest','Rate 20 to 22. Count the last 3 min of each piece down in strokes.'],
    ['10k steady','Rate 20 to 22. Note your time and try to beat it in two weeks.']
  ],
  ut2:[
    ['60 min steady','Rate 18 to 20. Chatty effort, same split the whole way.'],
    ['90 min steady','Rate 18 to 20. Fuel up first and keep it easy.'],
    ['Technique blocks, 60 min','10 min each: legs only, legs and body, full stroke, pause at the finish, then repeat the first two.'],
    ['5 × 12 min / 1 min rest','Rate 18 to 20. Good for staying fresh over a long block.'],
    ['Rate pyramid 16-18-20-18-16','10 min at each rate with the same split. The slow rates feel odd, stay patient.'],
    ['Steady 10k','Rate 18 to 20. Record the time and compare it later in the winter.'],
    ['Podcast piece, 75 min','Rate 18 to 20 with something good in your ears.']
  ],
  scull:[
    ['Steady paddle, 60 min','Rate 18 to 20 on calm water. Quiet recovery, level blades, same effort all the way.'],
    ['Technique session','Pause drills, square-blade rowing and half-slide work in a calm stretch. Keep it relaxed and tidy.'],
    ['5 × 3 min firm pressure','Rate 22 to 24 for each piece, easy paddling in between. Keep the boat balanced.'],
    ['Distance row, 10 to 14 km','Steady all the way. Note your time and the wind so you can compare later.'],
    ['Starts and short bursts','Ten racing starts with an easy paddle back each time. Only in a safe, clear stretch of water.'],
    ['Balance and steering','Turns, stopping, steering around obstacles and one-handed paddling, then a few easy minutes to finish.']
  ],
  str:[
    ['Leg and core circuit','3 rounds: squats ×10, Romanian deadlifts ×10, plank 45 sec, rest 90 sec.'],
    ['Pull day','Pull-ups or lat pulldown, bent-over row, face pulls, hanging knee raises.'],
    ['Kettlebell 30','Swings, goblet squats and single-arm rows for 30 min, easy on the back.'],
    ['Single-leg day','Split squats, step-ups, glute bridges, calf raises. Slow and controlled.'],
    ['Home bodyweight','Squats, push-ups, glute bridges, planks and dead bugs. No kit needed.'],
    ['Core and mobility','Hip, thoracic spine and hamstring stretching plus planks, side planks and bird dogs.']
  ]
};

/* ---------- helpers ---------- */
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var has=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function pad(n){return String(n).padStart(2,'0')}
function fmtISO(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function parseISO(s){var p=s.split('-').map(Number);return new Date(p[0],p[1]-1,p[2],12)}
function todayISO(){return fmtISO(new Date())}
function mondayOf(s){var d=parseISO(s);d.setDate(d.getDate()-((d.getDay()+6)%7));return fmtISO(d)}
function addDays(s,n){var d=parseISO(s);d.setDate(d.getDate()+n);return fmtISO(d)}
function fmt(s,o){return parseISO(s).toLocaleDateString('en-GB',o)}
function rel(s){
  if(s===todayISO())return 'Today';
  if(s===addDays(todayISO(),-1))return 'Yesterday';
  return fmt(s,{weekday:'short',day:'numeric',month:'short'});
}
function fmtMin(n){n=Math.round(n);if(n<60)return n+' min';var h=Math.floor(n/60),m=n%60;return h+'h'+(m?' '+pad(m)+'m':'')}
function logPts(l){return (l.mins&&MINUTE_TYPES.indexOf(l.type)>=0)?Math.max(1,Math.round(l.mins/20)):TYPES[l.type].pts}
function ptsText(t){return MINUTE_TYPES.indexOf(t)>=0?'1 pt per 20 min':'+'+TYPES[t].pts+' pts'}
function parseMins(title,t){
  if(MINUTE_TYPES.indexOf(t)<0)return 0;
  var m=title.match(/^(\d+) × (\d+) min steady/);if(m)return Number(m[1])*Number(m[2]);
  m=title.match(/(\d+) min( steady)?$/);return m?Number(m[1]):0;
}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function tv(t){return '--tc:var(--t-'+t+');--tc-ink:var(--t-'+t+'-ink)'}
function chip(t){return '<span class="chip" style="'+tv(t)+'">'+TYPES[t].code+'</span>'}
function firstChar(n){var a=Array.from(String(n||'?').trim());return (a[0]||'?').toUpperCase()}

function avatar(ck,name,size){
  var c=COLORS[has(COLORS,ck)?ck:'berry'];
  return '<svg class="av" width="'+size+'" height="'+size+'" viewBox="0 0 40 40" aria-hidden="true">'+
    '<rect x="15.5" y="1" width="9" height="7" rx="2" fill="#C99A2E"/>'+
    '<circle cx="20" cy="25" r="14.5" fill="'+c.fill+'"/>'+
    '<ellipse cx="14.5" cy="18.5" rx="4.2" ry="2.3" fill="#fff" opacity=".38" transform="rotate(-35 14.5 18.5)"/>'+
    '<text x="20" y="30.5" text-anchor="middle" font-family="Nunito,system-ui,sans-serif" font-weight="800" font-size="16" fill="'+c.ink+'">'+esc(firstChar(name))+'</text></svg>';
}
var GIFT='<svg class="gift" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><rect x="3" y="10" width="20" height="14" rx="2" fill="#C0273B"/><rect x="2" y="7" width="22" height="5" rx="1.5" fill="#E3A112"/><rect x="11.5" y="7" width="3" height="17" fill="#FFF3C9"/><path d="M13 7c-4-6-9-3-6 0zM13 7c4-6 9-3 6 0z" fill="none" stroke="#E3A112" stroke-width="2"/></svg>';

/* ---------- state ---------- */
var CONFIGURED=!/PASTE_/.test(String(firebaseConfig.apiKey)+String(firebaseConfig.projectId));
var app=null,auth=null,db=null;
var S={uid:null,email:'',invite:'',users:new Map(),logs:[],members:new Map(),usersReady:false,logsReady:false,cache:false,status:'connecting',
  tab:'board',cal:{y:new Date().getFullYear(),m:new Date().getMonth()},filter:'all',
  pickColor:'berry',dayDate:null,confirmRm:null,logType:'hard',lastFocus:null,authMode:'login',signingUp:false,unsubs:[],shown:{},pending:{},settleT:null};

function cmpLog(a,b){return a.date<b.date?-1:a.date>b.date?1:(a.at<b.at?-1:a.at>b.at?1:0)}
function cleanLog(d){
  if(!d||typeof d.id!=='string'||typeof d.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d.date)||!has(TYPES,d.type))return null;
  return {id:d.id.slice(0,60),date:d.date,type:d.type,note:typeof d.note==='string'?d.note.slice(0,140):'',at:typeof d.at==='string'?d.at:'',mins:(typeof d.mins==='number'&&d.mins>=1&&d.mins<=600&&has({ut2:1,scull:1},d.type))?Math.round(d.mins):0};
}
function cleanUser(id,d){
  d=d||{};
  var nm=typeof d.name==='string'&&d.name.trim()?d.name.trim().slice(0,24):'Elf';
  return {id:id,name:nm,color:has(COLORS,d.color)?d.color:'berry'};
}
function stats(m){
  var weeks={},pts=0,bonus=0;
  m.logs.forEach(function(l){pts+=logPts(l);var w=mondayOf(l.date);(weeks[w]=weeks[w]||[]).push(l)});
  Object.keys(weeks).forEach(function(w){if(weeks[w].length>=BONUS_N)bonus+=BONUS_PTS});
  return {pts:pts+bonus,bonus:bonus,weeks:weeks};
}
function sorted(){
  return Array.from(S.members.entries()).map(function(e){return {id:e[0],m:e[1],st:stats(e[1])}})
    .sort(function(a,b){return b.st.pts-a.st.pts||a.m.name.localeCompare(b.m.name)});
}
function me(){return S.members.get(S.uid)||null}

/* ---------- Firestore ---------- */
function rebuild(){
  var by={};
  S.logs.forEach(function(l){(by[l.uid]=by[l.uid]||[]).push(l)});
  var map=new Map();
  S.users.forEach(function(u,id){
    var logs=(by[id]||[]).map(cleanLog).filter(Boolean).sort(cmpLog);
    map.set(id,{id:id,name:u.name,color:u.color,logs:logs});
  });
  S.members=map;
  S.status=(S.usersReady&&S.logsReady)?(S.cache?'slow':'live'):'connecting';
  render();
}
function unsub(){S.unsubs.forEach(function(f){try{f()}catch(e){}});S.unsubs=[]}
function subscribe(){
  unsub();S.usersReady=false;S.logsReady=false;S.cache=false;
  var cu=false,cl=false;
  function onErr(e){
    if(e&&e.code==='permission-denied'){doSignOut('You are not on the team yet. Join with the team code.')}
    else{S.status='slow';render()}
  }
  S.unsubs.push(onSnapshot(collection(db,'users'),{includeMetadataChanges:true},function(snap){
    var m=new Map();snap.forEach(function(d){m.set(d.id,cleanUser(d.id,d.data()))});
    S.users=m;S.usersReady=true;cu=!!snap.metadata.fromCache;S.cache=cu||cl;rebuild();
  },onErr));
  S.unsubs.push(onSnapshot(collection(db,'logs'),{includeMetadataChanges:true},function(snap){
    S.logs=snap.docs.map(function(d){return Object.assign({},d.data(),{id:d.id})});
    S.logsReady=true;cl=!!snap.metadata.fromCache;S.cache=cu||cl;rebuild();
  },onErr));
}
function saveMsg(e){
  var c=(e&&e.code)||'';
  if(c==='permission-denied')return 'Firebase refused that. The security rules may need updating. See SETUP.md.';
  return fbMsg(e);
}
function fbMsg(e){
  var c=(e&&e.code)||'';
  if(c==='permission-denied')return 'That team code is not right.';
  if(c==='auth/email-already-in-use')return 'That email already has a login. Try logging in instead.';
  if(c==='auth/invalid-email')return 'That email address does not look right.';
  if(c==='auth/weak-password')return 'Passwords need at least 8 characters.';
  if(c==='auth/invalid-credential'||c==='auth/wrong-password'||c==='auth/user-not-found'||c==='auth/invalid-login-credentials')return 'Wrong email or password.';
  if(c==='auth/too-many-requests')return 'Too many tries. Wait a few minutes and try again.';
  if(c==='auth/network-request-failed'||c==='unavailable')return 'Cannot reach Firebase. Check your connection.';
  if(c==='auth/operation-not-allowed')return 'Email and password sign-in is not switched on in Firebase yet. See SETUP.md.';
  return 'Something went wrong. Try again.';
}

/* ---------- views ---------- */
function note(t){return '<div class="note">'+esc(t)+'</div>'}

var STK_POS=[[46,48],[72,60],[48,82],[74,100],[46,116],[70,142],[96,158],[118,160]];
function stockingSvg(logs,full){
  var g='';
  if(full){
    g+='<path d="M12 44l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#E3A112"/><path d="M128 20l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z" fill="#E3A112"/><path d="M134 92l2 4.6 4.6 2-4.6 2-2 4.6-2-4.6-4.6-2 4.6-2z" fill="#E3A112"/>';
  }
  var body='<path d="M22 24H94V122Q94 138 110 143Q140 150 140 163Q140 178 122 178H64Q22 178 22 140Z" style="fill:var(--soft);stroke:var(--btn)" stroke-width="3.5" stroke-linejoin="round"/>'+
    '<rect x="14" y="8" width="88" height="26" rx="13" style="fill:var(--card);stroke:var(--btn)" stroke-width="3.5"/>'+
    '<path d="M30 21H86" style="stroke:var(--btn)" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9" opacity=".55"/>';
  var dots='';
  for(var k=0;k<BONUS_N;k++){
    if(k>=logs.length)dots+='<circle cx="'+STK_POS[k][0]+'" cy="'+STK_POS[k][1]+'" r="10" fill="none" style="stroke:var(--muted)" stroke-width="2" stroke-dasharray="4 4" opacity=".7"/>';
  }
  logs.slice(0,STK_POS.length).forEach(function(l,k){
    var x=STK_POS[k][0],y=STK_POS[k][1],r=Math.max(6,Math.min(13,5+0.8*logPts(l)));
    dots+='<circle cx="'+x+'" cy="'+y+'" r="'+r.toFixed(1)+'" style="fill:var(--t-'+l.type+')"/><circle cx="'+(x-r*0.32).toFixed(1)+'" cy="'+(y-r*0.34).toFixed(1)+'" r="'+(r*0.27).toFixed(1)+'" fill="#fff" opacity=".5"/>';
  });
  return '<svg viewBox="0 0 150 190" aria-hidden="true">'+g+body+dots+'</svg>';
}
function weekCard(m){
  var today=todayISO(),mon=mondayOf(today),logs=(stats(m).weeks[mon]||[]).slice().sort(cmpLog);
  var n=logs.length,full=n>=BONUS_N,left=BONUS_N-n;
  var base=logs.reduce(function(a,l){return a+logPts(l)},0);
  var msg=full?'Stocking full! You earned the extra '+BONUS_PTS+' bonus points this week.':'Log '+left+' more session'+(left===1?'':'s')+' this week to fill your stocking and earn '+BONUS_PTS+' extra bonus points.';
  var ptsLine=full?'<b>'+base+'</b> from sessions <span class="plus">+ '+BONUS_PTS+' bonus</span> = <b>'+(base+BONUS_PTS)+'</b> points this week':'<b>'+base+'</b> point'+(base===1?'':'s')+' from sessions so far this week';
  var label=n+' of '+BONUS_N+' sessions this week'+(full?', stocking full, '+BONUS_PTS+' bonus points earned':'');
  return '<section class="card week"><div class="week-top"><div><h2>Your stocking</h2><p class="muted small">'+fmt(mon,{day:'numeric',month:'short'})+' to '+fmt(addDays(mon,6),{day:'numeric',month:'short'})+'</p></div></div>'+
    '<div class="stk-row"><div class="stk'+(full?' full':'')+'" role="img" aria-label="'+esc(label)+'">'+stockingSvg(logs,full)+'</div>'+
    '<div class="stk-info"><div class="stk-count"><strong>'+n+'</strong><span>'+(full?(n===1?' session':' sessions'):' of '+BONUS_N+' sessions')+'</span></div>'+
    '<div class="bonus'+(full?' on':'')+'"><b>+'+BONUS_PTS+' BONUS POINTS</b><span>'+esc(msg)+'</span></div>'+
    '<p class="small stk-pts">'+ptsLine+'</p>'+
    '<p class="small muted">Each dot is a session, and bigger dots score more. One bonus a week, Monday to Sunday.</p></div></div>'+
    '<button type="button" class="btn primary" data-act="log">Log a workout</button></section>';
}
function sleigh(ck){
  var c=COLORS[has(COLORS,ck)?ck:'berry'],tun=ck==='pine'?'#C0273B':'#2A7D5B',col=c.fill;
  return '<svg class="sleigh" width="62" height="47" viewBox="0 -4 66 50" aria-hidden="true">'+
    '<path d="M9 28Q6 15 16 13Q26 15 23 28Z" fill="#B9824A"/>'+
    '<path d="M12 15Q16 19 20 15" fill="none" stroke="#E3A112" stroke-width="2" stroke-linecap="round"/>'+
    '<rect x="14" y="8" width="7" height="6" rx="1" fill="#E3A112"/><path d="M17.5 8v6" stroke="#C0273B" stroke-width="1.6"/>'+
    '<rect x="31" y="19" width="14" height="11" rx="4" fill="'+tun+'"/>'+
    '<path d="M43 23Q48 24 50.5 20" fill="none" stroke="'+tun+'" stroke-width="3" stroke-linecap="round"/>'+
    '<circle cx="38" cy="14" r="5.6" fill="#F2C9A0"/>'+
    '<path d="M32.8 13.5L28 10.5L33.2 17.5Z" fill="#F2C9A0"/>'+
    '<circle cx="40.4" cy="13.4" r="0.9" fill="#3A2A20"/>'+
    '<path d="M38.8 16.4Q40.6 18 42.2 16" fill="none" stroke="#3A2A20" stroke-width="0.9" stroke-linecap="round"/>'+
    '<path d="M32.6 12.5L43.4 11.2L27 -1Z" fill="'+col+'"/>'+
    '<rect x="32" y="10.4" width="12" height="3" rx="1.5" fill="#fff" transform="rotate(-5 38 12)"/>'+
    '<circle cx="27" cy="-1" r="2.4" fill="#fff"/>'+
    '<path d="M7 27H59Q59 38 49 38H17Q7 38 7 27Z" fill="'+col+'"/>'+
    '<path d="M59 27Q65 25 64 19" fill="none" stroke="'+col+'" stroke-width="3.2" stroke-linecap="round"/>'+
    '<path d="M7 27Q3 26 4 20" fill="none" stroke="'+col+'" stroke-width="3.2" stroke-linecap="round"/>'+
    '<path d="M11 31.5H55" stroke="#fff" stroke-width="1.8" stroke-linecap="round" opacity=".75"/>'+
    '<path d="M19 38V42M47 38V42" stroke="#C99A2E" stroke-width="2.4" stroke-linecap="round"/>'+
    '<path d="M4 43H57Q65 43 64 35" fill="none" stroke="#C99A2E" stroke-width="3" stroke-linecap="round"/></svg>';
}
function racer(r,max,leadId){
  var m=r.m,c=COLORS[m.color],pct=Math.max(0,Math.min(100,r.st.pts/max*100));
  var mine=r.id===S.uid;
  var ticks=MILES.filter(function(x){return x[0]<max}).map(function(x){return '<i class="tick" style="left:'+(x[0]/max*100)+'%"></i>'}).join('');
  var counts={},mt={};m.logs.forEach(function(l){counts[l.type]=(counts[l.type]||0)+1;if(l.mins)mt[l.type]=(mt[l.type]||0)+l.mins});
  var mix=m.logs.length?ORDER.filter(function(t){return counts[t]}).map(function(t){return '<span class="mixi">'+chip(t)+'<b>×'+counts[t]+'</b>'+(mt[t]?'<span>'+fmtMin(mt[t])+'</span>':'')+'</span>'}).join(''):'<span class="muted small">No sessions yet. The sleigh is waiting at the start.</span>';
  var next=null;for(var i=0;i<MILES.length;i++){if(MILES[i][0]>r.st.pts){next=MILES[i];break}}
  var nextTxt=next?'<b>'+(next[0]-r.st.pts)+'</b> to '+esc(next[1]):'<b>North Pole reached</b>';
  var wk=(r.st.weeks[mondayOf(todayISO())]||[]).length;
  var from=has(S.shown,r.id)?S.shown[r.id]:0,go=Math.abs(from-pct)>0.05;
  if(go)S.pending[r.id]=pct;
  return '<article class="card racer" style="--c:'+c.fill+'">'+
    '<div class="rhead">'+avatar(m.color,m.name,44)+
    '<div class="rname"><b>'+esc(m.name)+(leadId===r.id?'<span class="lead">IN THE LEAD</span>':'')+'</b><span>'+m.logs.length+' session'+(m.logs.length===1?'':'s')+(mine?' · <button type="button" class="link" data-act="profile">Edit</button>':'')+'</span></div>'+
    '<div class="rpts"><strong>'+r.st.pts+'</strong><span>POINTS</span></div></div>'+
    '<div class="lane'+(go?' go':'')+'"'+(go?' style="--from:'+from.toFixed(2)+'%"':'')+'><div class="rail"><div class="fill" style="width:'+pct+'%"></div>'+ticks+'<div class="rider" style="left:'+pct+'%">'+sleigh(m.color)+'</div></div>'+GIFT+'</div>'+
    '<div class="mix">'+mix+'</div>'+
    '<div class="rfoot"><span>Next stop: '+nextTxt+'</span><span>This week: <b>'+wk+'</b> of '+BONUS_N+'</span></div></article>';
}

function board(){
  var h='',m=me(),list=sorted();
  if(S.status==='slow')h+=note("Can't reach Firebase right now. You are seeing the copy saved on this phone, and it will catch up when the connection is back.");
  if(m)h+=weekCard(m);
  h+='<section class="sect"><h2>The race to the North Pole</h2>';
  if(!list.length){
    h+='<div class="card"><p class="muted">'+(S.status==='connecting'?'Connecting to the board…':'Nobody is on the track yet. Be the first elf.')+'</p></div>';
  }else{
    var top=list[0].st.pts,max=Math.max(300,Math.ceil((top+30)/50)*50);
    var leadId=list.length>1&&top>list[1].st.pts&&top>0?list[0].id:null;
    h+='<div class="racers">'+list.map(function(r){return racer(r,max,leadId)}).join('')+'</div>';
    h+='<div class="scale" aria-hidden="true">'+MILES.filter(function(x){return x[0]<=max}).map(function(x){return '<span style="left:'+(x[0]/max*100)+'%">'+x[0]+'</span>'}).join('')+'</div>';
    h+='<p class="small muted">Stops along the way: '+MILES.map(function(x){return x[0]+' '+esc(x[1])}).join(', ')+'.</p>';
  }
  h+='</section>';
  var feed=[];
  S.members.forEach(function(mem,id){mem.logs.forEach(function(l){feed.push({id:id,mem:mem,l:l})})});
  feed.sort(function(a,b){return a.l.date<b.l.date?1:a.l.date>b.l.date?-1:(a.l.at<b.l.at?1:a.l.at>b.l.at?-1:0)});
  if(feed.length){
    h+='<section class="sect"><h2>Latest sessions</h2><div class="card feed">'+feed.slice(0,8).map(function(f){
      return '<div class="fi">'+avatar(f.mem.color,f.mem.name,34)+'<div class="fi-main"><b>'+esc(f.mem.name)+'</b> '+chip(f.l.type)+'<div>'+esc(rel(f.l.date))+(f.l.mins?' · '+fmtMin(f.l.mins):'')+(f.l.note?' · '+esc(f.l.note):'')+'</div></div><span class="fi-pts">+'+logPts(f.l)+'</span></div>';
    }).join('')+'</div></section>';
  }
  h+='<section class="card sect"><h3>Room for more elves</h3><p class="small muted">To add a friend, send them this page\'s web address and the team code. They tap <b>New here? Join the team</b>, sign up with their email, pick a name and colour, and they are on the track.</p><div class="row"><code class="code">'+esc(S.invite)+'</code><button type="button" class="pill" data-act="copycode">Copy code</button></div></section>';
  return h;
}

function calendar(){
  var y=S.cal.y,mo=S.cal.m,first=new Date(y,mo,1,12),lead=(first.getDay()+6)%7,dim=new Date(y,mo+1,0).getDate();
  var prefix=y+'-'+pad(mo+1),by={},today=todayISO();
  S.members.forEach(function(mem,id){
    if(S.filter!=='all'&&S.filter!==id)return;
    mem.logs.forEach(function(l){if(l.date.slice(0,7)===prefix)(by[l.date]=by[l.date]||[]).push(l)});
  });
  var title=first.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  var h='<section class="sect"><div class="calhead"><button type="button" class="nb" data-act="cal-prev" aria-label="Previous month">&lsaquo;</button><h2>'+title+'</h2><button type="button" class="nb" data-act="cal-next" aria-label="Next month">&rsaquo;</button></div>';
  h+='<div class="filters" role="group" aria-label="Show">'+'<button type="button" class="pill" data-act="filter" data-f="all" aria-pressed="'+(S.filter==='all')+'">Everyone</button>'+
    sorted().map(function(r){return '<button type="button" class="pill" data-act="filter" data-f="'+esc(r.id)+'" aria-pressed="'+(S.filter===r.id)+'">'+avatar(r.m.color,r.m.name,18)+esc(r.m.name)+'</button>'}).join('')+'</div>';
  h+='<div class="cal">'+['M','T','W','T','F','S','S'].map(function(d){return '<div class="dow" aria-hidden="true">'+d+'</div>'}).join('');
  for(var i=0;i<lead;i++)h+='<div class="day blank" aria-hidden="true"></div>';
  for(var d=1;d<=dim;d++){
    var iso=prefix+'-'+pad(d),ls=(by[iso]||[]).slice().sort(function(a,b){return ORDER.indexOf(a.type)-ORDER.indexOf(b.type)});
    var cls='day'+(ls.length?' has':'')+(iso===today?' today':'')+(iso>today?' future':'')+(mo===11&&d===25?' xmas':'');
    var label=fmt(iso,{weekday:'long',day:'numeric',month:'long'})+(mo===11&&d===25?', Christmas Day':'')+', '+ls.length+(ls.length===1?' workout':' workouts');
    h+='<button type="button" class="'+cls+'" data-act="day" data-date="'+iso+'" aria-label="'+esc(label)+'"><span>'+d+'</span><span class="dots">'+ls.slice(0,6).map(function(l){return '<i class="dot" style="'+tv(l.type)+'"></i>'}).join('')+'</span></button>';
  }
  h+='</div><div class="legend">'+ORDER.map(function(t){return '<span><i class="dot" style="'+tv(t)+'"></i>'+TYPES[t].label+'</span>'}).join('')+'</div>';
  h+='<p class="small muted">Tap a day to see who trained and to add a session.</p></section>';
  return h;
}

function plan(){
  var mon=mondayOf(todayISO());
  var wk=Math.round((parseISO(mon)-parseISO(PLAN_ANCHOR))/(7*864e5)),idx=((wk%MENUS.length)+MENUS.length)%MENUS.length;
  var h='<section class="sect"><h2>This week\'s menu</h2><p class="muted">Week of '+fmt(mon,{weekday:'short',day:'numeric',month:'short'})+'. Two ergs is the minimum. Three plus a bit of strength is a full stocking.</p>';
  MENUS[idx].forEach(function(s){
    h+='<article class="card sess"><div class="sess-top">'+chip(s[0])+'<span class="fi-pts">'+ptsText(s[0])+'</span></div><h3>'+esc(s[1])+'</h3><p class="muted">'+esc(s[2])+'</p><div><button type="button" class="btn ghost" data-act="log" data-type="'+s[0]+'" data-note="'+esc(s[1])+'" data-mins="'+parseMins(s[1],s[0])+'">Log this one</button></div></article>';
  });
  h+='<article class="card sess"><div class="sess-top">'+chip('str')+'<span class="fi-pts">+'+TYPES.str.pts+' pts</span></div><h3>Strength, 30 to 40 min</h3><p class="muted">A squat or deadlift pattern, rows, a pull, and some core. Any day that is not your hard erg.</p><div><button type="button" class="btn ghost" data-act="log" data-type="str" data-note="Strength">Log this one</button></div></article>';
  h+='<article class="card sess"><div class="sess-top">'+chip('scull')+'<span class="fi-pts">'+ptsText('scull')+'</span></div><h3>Single scull outing</h3><p class="muted">Any time you get out on the water. Check the water temperature and conditions first, wear warm layers, follow your club\'s winter rules and tell someone where you are going.</p><div><button type="button" class="btn ghost" data-act="log" data-type="scull" data-note="Single scull outing">Log this one</button></div></article></section>';
  h+='<section class="sect"><h2>Idea bank</h2><p class="muted">Swap any of these in for the menu above. Tap Log once you have done one.</p>';
  ORDER.forEach(function(t){
    h+='<details class="card ideas"><summary><span>'+chip(t)+' <span class="muted small">'+IDEAS[t].length+' ideas</span></span></summary><div class="list">'+
      IDEAS[t].map(function(x){return '<div class="fi"><div class="fi-main"><b>'+esc(x[0])+'</b><div>'+esc(x[1])+'</div></div><button type="button" class="pill" data-act="log" data-type="'+t+'" data-note="'+esc(x[0])+'" data-mins="'+parseMins(x[0],t)+'">Log</button></div>'}).join('')+'</div></details>';
  });
  h+='</section>';
  h+='<section class="card sect pace"><h2>Pace guide</h2><p><b>UT2</b> is about your 2k split plus 18 to 22 seconds. You could hold a conversation.</p><p><b>UT1</b> is about your 2k split plus 10 to 14 seconds. Breathing is steady and you are working.</p><p><b>Hard</b> is at or faster than 2k pace, with full rests between pieces.</p><p class="small muted">Rules of thumb only. Go by feel and heart rate if you have one.</p></section>';
  h+='<section class="card sect"><h2>How points work</h2>'+ORDER.map(function(t){return '<div class="prow"><span class="lbl">'+chip(t)+'</span><span class="bar"><i style="width:'+(TYPES[t].pts/10*100)+'%;'+tv(t)+'"></i></span><span class="v">'+(MINUTE_TYPES.indexOf(t)>=0?'1 per 20 min':TYPES[t].pts)+'</span></div>'}).join('')+
    '<p class="small muted">Full stocking: log '+BONUS_N+' sessions in one week, Monday to Sunday, and you earn an extra +'+BONUS_PTS+' bonus points on top of what the sessions score. Any mix counts. UT2 and Scull sessions score 1 point for every 20 minutes you log, rounded to the nearest, with a minimum of 1. With no minutes logged they count as 60 minutes, which is 3 points.</p></section>';
  return h;
}

/* ---------- render ---------- */
var lastHtml='';
function renderHero(){
  var s=$('#sleeps'),now=new Date(),xm=new Date(now.getFullYear(),11,25,12),t=parseISO(todayISO());
  var diff=Math.round((xm-t)/864e5);
  if(diff>0){s.hidden=false;s.textContent=diff+(diff===1?' sleep':' sleeps')+' until Christmas'}
  else if(diff===0){s.hidden=false;s.textContent='Merry Christmas'}
  else s.hidden=true;
  var n=S.members.size,txt,live=false;
  if(S.status==='live'){live=true;txt='Live · '+n+(n===1?' elf':' elves')}
  else if(S.status==='slow')txt='Offline, will catch up';
  else txt='Connecting';
  $('#sync').className='hchip'+(live?' live':'');
  $('#syncTxt').textContent=txt;
}
function render(){
  renderHero();
  if(!S.uid)return;
  var html=S.tab==='board'?board():S.tab==='cal'?calendar():plan();
  if(html!==lastHtml){$('#view').innerHTML=html;lastHtml=html}
  if(S.tab==='board'&&Object.keys(S.pending).length&&!S.settleT){
    S.settleT=setTimeout(function(){Object.assign(S.shown,S.pending);S.pending={};S.settleT=null;lastHtml='';render()},1700);
  }
  $$('.nav [data-tab]').forEach(function(b){b.setAttribute('aria-current',b.dataset.tab===S.tab?'page':'false')});
  if(!$('#daySheet').hidden)renderDay();
}
function renderDay(){
  var d=S.dayDate;if(!d)return;
  $('#dayTitle').textContent=fmt(d,{weekday:'long',day:'numeric',month:'long'});
  var items=[];
  S.members.forEach(function(mem,id){mem.logs.forEach(function(l){if(l.date===d)items.push({id:id,mem:mem,l:l})})});
  items.sort(function(a,b){return ORDER.indexOf(a.l.type)-ORDER.indexOf(b.l.type)});
  var h=items.length?'<div class="feed">'+items.map(function(it){
    var mine=it.id===S.uid,sure=S.confirmRm===it.l.id;
    return '<div class="fi">'+avatar(it.mem.color,it.mem.name,34)+'<div class="fi-main"><b>'+esc(it.mem.name)+'</b> '+chip(it.l.type)+((it.l.mins||it.l.note)?'<div>'+esc([it.l.mins?fmtMin(it.l.mins):'',it.l.note].filter(Boolean).join(' · '))+'</div>':'')+(mine?'<div><button type="button" class="rm'+(sure?' sure':'')+'" data-act="rm" data-id="'+esc(it.l.id)+'">'+(sure?'Tap again to remove':'Remove')+'</button></div>':'')+'</div><span class="fi-pts">+'+logPts(it.l)+'</span></div>';
  }).join('')+'</div>':'<p class="muted">'+(d>todayISO()?'Nothing here yet. This day has not happened.':'No sessions logged on this day.')+'</p>';
  $('#dayBody').innerHTML=h;
  $('#dayLog').hidden=!(d<=todayISO());
}

/* ---------- sheets ---------- */
function show(id){S.lastFocus=document.activeElement;var el=$(id);el.hidden=false;var f=el.querySelector('input[type=text],input:checked,button.x');if(f)setTimeout(function(){f.focus()},30)}
function closeSheetsQuiet(){$$('.scrim').forEach(function(s){s.hidden=true})}
function closeSheets(){
  closeSheetsQuiet();
  S.confirmRm=null;
  if(S.lastFocus&&S.lastFocus.focus){try{S.lastFocus.focus()}catch(e){}}
}
function toast(msg){
  var t=$('#toast');t.textContent=msg;t.classList.add('on');
  clearTimeout(toast.t);toast.t=setTimeout(function(){t.classList.remove('on')},3600);
}
function burst(type){
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var b=$('#burst'),h='';
  for(var i=0;i<16;i++){
    var a=(i/16)*Math.PI*2,r=60+Math.random()*70,tp=i%3===0?type:ORDER[i%4];
    h+='<i style="'+tv(tp)+';--dx:'+Math.round(Math.cos(a)*r)+'px;--dy:'+Math.round(Math.sin(a)*r-40)+'px"></i>';
  }
  b.innerHTML=h;setTimeout(function(){b.innerHTML=''},1000);
}
function curPts(){
  var t=S.logType,raw=$('#logMin').value.trim(),n=Number(raw);
  if(MINUTE_TYPES.indexOf(t)>=0&&raw!==''&&isFinite(n)&&n>=1&&n<=600&&Math.floor(n)===n)return Math.max(1,Math.round(n/20));
  return TYPES[t].pts;
}
function updateSaveLabel(){$('#logSave').textContent='Off you go · +'+curPts()}
function setType(t){
  S.logType=t;
  $$('#logTypes input').forEach(function(i){i.checked=i.value===t});
  var mf=$('#minField');mf.hidden=MINUTE_TYPES.indexOf(t)<0;if(mf.hidden)$('#logMin').value='';
  updateSaveLabel();
}
function openLog(pre){
  pre=pre||{};
  if(!me())return;
  setType(pre.type&&has(TYPES,pre.type)?pre.type:S.logType);
  $('#logDate').max=todayISO();
  $('#logDate').value=pre.date&&pre.date<=todayISO()?pre.date:todayISO();
  $('#logNote').value=pre.note||'';
  $('#logMin').value=(MINUTE_TYPES.indexOf(S.logType)>=0&&pre.mins)?pre.mins:'';
  updateSaveLabel();
  closeSheetsQuiet();show('#logSheet');
}
function drawSw(sel,nameSel){
  var box=$(sel);if(!box)return;
  box.innerHTML=Object.keys(COLORS).map(function(k){
    return '<button type="button" class="sw" role="radio" aria-checked="'+(S.pickColor===k)+'" aria-label="'+COLORS[k].name+'" data-act="pickcolor" data-c="'+k+'">'+avatar(k,$(nameSel).value||'A',38)+'</button>';
  }).join('');
}
function redrawSwatches(){drawSw('#swatches','#profName');drawSw('#aSwatches','#aName')}
function openProfile(){
  var m=me();if(!m)return;
  S.pickColor=m.color;
  $('#profName').value=m.name;
  $('#acctUser').textContent='Signed in as '+S.email+'.';
  $('#pwCur').value='';$('#pwNew').value='';
  redrawSwatches();closeSheetsQuiet();show('#profSheet');
}
function openDay(d){S.dayDate=d;S.confirmRm=null;renderDay();closeSheetsQuiet();show('#daySheet')}

/* ---------- login and join ---------- */
function setAuthMode(mode){
  S.authMode=mode;var su=mode==='signup';
  $$('#authForm .su').forEach(function(el){el.hidden=!su});
  $('#aForgot').hidden=su;
  $('#authTitle').textContent=su?'Join the team':'Welcome back';
  $('#authLead').textContent=su?'Sign up with your email, pick a name and a bauble colour. You need the team code from whoever set this up.':'Log in to see the race.';
  $('#aGo').textContent=su?'Join the race':'Log in';
  $('#aSwitch').textContent=su?'Already have a login? Log in':'New here? Join the team';
  $('#aPass').autocomplete=su?'new-password':'current-password';
  $('#aSugg').innerHTML=su?SUGGEST.map(function(n){return '<button type="button" class="pill" data-act="sugg" data-n="'+esc(n)+'">I am '+esc(n)+'</button>'}).join(''):'';
  $('#aErr').hidden=true;
  if(su)drawSw('#aSwatches','#aName');
}
function showAuth(mode,msg){
  unsub();
  S.shown={};S.pending={};clearTimeout(S.settleT);S.settleT=null;S.uid=null;S.email='';S.members=new Map();S.users=new Map();S.logs=[];S.status='connecting';lastHtml='';
  $('#view').hidden=true;$('.nav').hidden=true;$('#sync').hidden=true;$('#auth').hidden=false;
  closeSheetsQuiet();setAuthMode(mode||'login');
  if(msg){var e=$('#aErr');e.textContent=msg;e.hidden=false}
  renderHero();
}
function enter(u,fresh,name){
  S.uid=u.uid;S.email=u.email||'';S.invite='';S.status='connecting';
  $('#auth').hidden=true;$('#view').hidden=false;$('.nav').hidden=false;$('#sync').hidden=false;
  lastHtml='';render();subscribe();
  getDoc(doc(db,'config','team')).then(function(s){if(s.exists()){S.invite=String((s.data()||{}).code||'');lastHtml='';render()}},function(){});
  if(fresh)toast('Welcome to the track, '+(name||'elf')+'!');
}
function doSignOut(msg){
  signOut(auth).then(function(){showAuth('login',msg)},function(){showAuth('login',msg)});
}

/* ---------- events ---------- */
function act(a,t){
  switch(a){
    case 'tab':S.tab=t.dataset.tab;lastHtml='';render();window.scrollTo(0,0);break;
    case 'log':openLog({type:t.dataset.type,note:t.dataset.note,mins:Number(t.dataset.mins)||0});break;
    case 'log-day':openLog({date:S.dayDate});break;
    case 'profile':openProfile();break;
    case 'close':closeSheets();break;
    case 'cal-prev':S.cal.m--;if(S.cal.m<0){S.cal.m=11;S.cal.y--}render();break;
    case 'cal-next':S.cal.m++;if(S.cal.m>11){S.cal.m=0;S.cal.y++}render();break;
    case 'filter':S.filter=t.dataset.f;render();break;
    case 'day':openDay(t.dataset.date);break;
    case 'date-today':$('#logDate').value=todayISO();break;
    case 'date-yest':$('#logDate').value=addDays(todayISO(),-1);break;
    case 'sugg':$('#aName').value=t.dataset.n;redrawSwatches();break;
    case 'pickcolor':S.pickColor=t.dataset.c;redrawSwatches();break;
    case 'auth-switch':setAuthMode(S.authMode==='login'?'signup':'login');break;
    case 'forgot':{
      var em=$('#aEmail').value.trim();
      if(!em){var e=$('#aErr');e.textContent='Type your email above first, then tap Forgot password.';e.hidden=false;$('#aEmail').focus();break}
      sendPasswordResetEmail(auth,em).then(function(){toast('If that email has a login, a reset link is on its way.')},function(x){
        if(x&&x.code==='auth/user-not-found'){toast('If that email has a login, a reset link is on its way.')}else{toast(fbMsg(x))}
      });
      break;
    }
    case 'copycode':{
      var fallback=function(){toast('Team code: '+S.invite)};
      try{navigator.clipboard.writeText(S.invite).then(function(){toast('Team code copied.')},fallback)}catch(e){fallback()}
      break;
    }
    case 'backup':{
      var data={exported:new Date().toISOString(),members:Array.from(S.members.values()).map(function(m){return {name:m.name,color:m.color,logs:m.logs}})};
      var url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      var a2=document.createElement('a');a2.href=url;a2.download='erg-elves-backup.json';document.body.appendChild(a2);a2.click();a2.remove();
      setTimeout(function(){URL.revokeObjectURL(url)},2000);
      break;
    }
    case 'logout':doSignOut('');break;
    case 'rm':{
      var id=t.dataset.id;
      if(S.confirmRm!==id){S.confirmRm=id;renderDay();break}
      S.confirmRm=null;
      deleteDoc(doc(db,'logs',id)).catch(function(x){toast(saveMsg(x))});
      toast('Session removed.');
      renderDay();
      break;
    }
  }
}
document.addEventListener('click',function(e){
  var t=e.target.closest('[data-act]');
  if(t){act(t.dataset.act,t);return}
  if(e.target.classList&&e.target.classList.contains('scrim'))closeSheets();
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&$$('.scrim').some(function(s){return !s.hidden}))closeSheets()});
$('#profName').addEventListener('input',redrawSwatches);
$('#aName').addEventListener('input',redrawSwatches);
$('#logMin').addEventListener('input',updateSaveLabel);
$('#logTypes').addEventListener('change',function(e){if(e.target.name==='ltype')setType(e.target.value)});

$('#logForm').addEventListener('submit',function(e){
  e.preventDefault();
  var m=me();if(!m)return;
  var date=$('#logDate').value,type=S.logType,note=$('#logNote').value.trim().slice(0,120);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>todayISO()){toast('Pick today or an earlier day.');return}
  var mins=0,raw=$('#logMin').value.trim();
  if(MINUTE_TYPES.indexOf(type)>=0&&raw!==''){
    mins=Number(raw);
    if(!isFinite(mins)||mins<1||mins>600||Math.floor(mins)!==mins){toast('Minutes should be a whole number from 1 to 600.');$('#logMin').focus();return}
  }
  var before=stats(m).pts;
  var entry={id:'tmp',date:date,type:type,note:note,at:new Date().toISOString(),mins:mins};
  var gained=stats({logs:m.logs.concat([entry])}).pts-before;
  closeSheets();burst(type);
  addDoc(collection(db,'logs'),Object.assign({uid:S.uid,date:date,type:type,note:note,at:entry.at},mins?{mins:mins}:{})).catch(function(x){toast(saveMsg(x))});
  toast('+'+gained+' for '+m.name+(gained>logPts(entry)?'. Full stocking! +'+BONUS_PTS+' bonus points.':'. Off you go!'));
});
$('#profForm').addEventListener('submit',function(e){
  e.preventDefault();
  var m=me();if(!m)return;
  var name=$('#profName').value.trim().slice(0,20);
  if(!name){toast('Add a name first.');$('#profName').focus();return}
  var color=S.pickColor;
  closeSheets();
  updateDoc(doc(db,'users',S.uid),{name:name,color:color}).catch(function(x){toast(saveMsg(x))});
  toast('Saved.');
});
$('#pwBtn').addEventListener('click',function(){
  var cur=$('#pwCur').value,nw=$('#pwNew').value,u=auth.currentUser;
  if(!u){return}
  if(nw.length<8){toast('New passwords need 8 or more characters.');return}
  reauthenticateWithCredential(u,EmailAuthProvider.credential(S.email,cur)).then(function(){return updatePassword(u,nw)}).then(function(){
    $('#pwCur').value='';$('#pwNew').value='';toast('Password changed.');
  },function(x){toast(x&&x.code==='auth/requires-recent-login'?'Log out and back in, then try again.':fbMsg(x))});
});
$('#authForm').addEventListener('submit',function(e){
  e.preventDefault();
  if(!CONFIGURED)return;
  var su=S.authMode==='signup',email=$('#aEmail').value.trim(),pass=$('#aPass').value;
  var btn=$('#aGo'),err=$('#aErr');btn.disabled=true;err.hidden=true;
  function fail(x){err.textContent=fbMsg(x);err.hidden=false}
  function done(){btn.disabled=false}
  if(!su){
    signInWithEmailAndPassword(auth,email,pass).then(function(){$('#aPass').value=''},fail).then(done);
    return;
  }
  var name=$('#aName').value.trim().slice(0,20),code=$('#aCode').value.trim().toUpperCase();
  if(!name){err.textContent='Add the name you want shown on the track.';err.hidden=false;btn.disabled=false;return}
  if(pass.length<8){err.textContent='Passwords need at least 8 characters.';err.hidden=false;btn.disabled=false;return}
  if(!code){err.textContent='Enter the team code.';err.hidden=false;btn.disabled=false;return}
  S.signingUp=true;
  createUserWithEmailAndPassword(auth,email,pass).then(function(cred){
    return setDoc(doc(db,'users',cred.user.uid),{name:name,color:S.pickColor,created:serverTimestamp(),joinCode:code}).then(function(){return cred.user},function(x){
      return cred.user.delete().catch(function(){}).then(function(){throw x});
    });
  }).then(function(u){
    S.signingUp=false;$('#aPass').value='';enter(u,true,name);
  },function(x){S.signingUp=false;fail(x)}).then(done);
});

/* ---------- init ---------- */
(function(){
  $('#logTypes').innerHTML=ORDER.map(function(t){
    return '<label class="tp"><input type="radio" name="ltype" value="'+t+'"><span><b>'+TYPES[t].label+' <span class="chip" style="'+tv(t)+'">'+(MINUTE_TYPES.indexOf(t)>=0?'1 per 20 min':'+'+TYPES[t].pts)+'</span></b><small>'+TYPES[t].blurb+'</small></span></label>';
  }).join('');
  var sn='';
  for(var i=0;i<22;i++){
    var sz=2+Math.random()*3;
    sn+='<i style="left:'+Math.round(Math.random()*100)+'%;width:'+sz.toFixed(1)+'px;height:'+sz.toFixed(1)+'px;animation-duration:'+(7+Math.random()*7).toFixed(1)+'s;animation-delay:-'+(Math.random()*10).toFixed(1)+'s"></i>';
  }
  $('#snow').innerHTML=sn;
  renderHero();
})();

if(!CONFIGURED){
  showAuth('login','Firebase is not set up yet. Paste your Firebase config into public/firebase-config.js. SETUP.md has the steps.');
  $('#aGo').disabled=true;
}else{
  app=initializeApp(firebaseConfig);
  auth=initializeAuth(app,{persistence:[indexedDBLocalPersistence,browserLocalPersistence]});
  try{db=initializeFirestore(app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})})}
  catch(e){db=initializeFirestore(app,{})}
  onAuthStateChanged(auth,function(u){
    if(S.signingUp)return;
    if(!u){showAuth('login');return}
    getDoc(doc(db,'users',u.uid)).then(function(s){
      if(!s.exists()){doSignOut('This login is not on the team yet. Tap New here, then join with the team code.');return}
      enter(u,false);
    },function(){showAuth('login','Cannot reach Firebase. Check your connection and reload.')});
  });
}
})();
