import {connect} from './firebase.js';
import {tests} from './catalog.js';
const $=id=>document.getElementById(id), msg=s=>$('notice').textContent=s;
let api, stop, records=[], filtered=[];
const titles=new Map(tests.map(x=>[x.id,`${x.topic} · ЛПР №${x.lpr} — ${x.title}`]));
for(const [id,title] of titles){let opt=document.createElement('option');opt.value=id;opt.textContent=title;$('test').append(opt)}
const fmt=new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty',dateStyle:'short',timeStyle:'medium'});
const dayfmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Almaty',year:'numeric',month:'2-digit',day:'2-digit'});
const asDate=r=>r.completedAt?.toDate?.()||null;
const dateText=r=>asDate(r)?fmt.format(asDate(r)):'—';
const dateKey=r=>{let d=asDate(r); if(!d)return '';let p=Object.fromEntries(dayfmt.formatToParts(d).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`};
const normalize=s=>String(s??'').trim().toLocaleLowerCase('ru-RU');
function render(){filtered=records.filter(r=>(!$('test').value||r.testId===$('test').value)&&normalize(r.group).includes(normalize($('group').value))&&normalize(r.name).includes(normalize($('search').value))&&(!$('day').value||dateKey(r)===$('day').value));$('count').textContent=filtered.length;$('students').textContent=new Set(filtered.map(x=>normalize(x.group)+'|'+normalize(x.name))).size;$('average').textContent=filtered.length?(filtered.reduce((a,b)=>a+b.score,0)/filtered.length).toFixed(1):'—';$('rows').replaceChildren(); for(const r of filtered){let row=document.createElement('tr');[r.name,r.group,titles.get(r.testId)||r.testId,`${r.score} / 30`,dateText(r),`${Math.floor(r.durationSec/60)} мин ${r.durationSec%60} с`,r.away].forEach((v,i)=>{let cell=document.createElement('td');cell.textContent=String(v);if(i===3)cell.className='num';row.append(cell)});$('rows').append(row)}$('empty').hidden=filtered.length>0;$('export').disabled=!filtered.length}
function resetView(){if(stop){stop();stop=null}records=[];render();$('journal').hidden=true;$('login').hidden=false;$('account').textContent=''}
for(const id of ['test','group','search','day'])$(id).addEventListener('input',render);
$('clear').onclick=()=>{for(const id of ['test','group','search','day'])$(id).value='';render()};
function safe(v){let s=String(v??'');if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
$('export').onclick=()=>{let lines=[['ФИО','Группа','Тест','Баллы','Максимум','Дата отправки (UTC+5)','Длительность, с','Потери фокуса / скрытия окна','ID попытки'],...filtered.map(r=>[r.name,r.group,titles.get(r.testId)||r.testId,r.score,30,dateText(r),r.durationSec,r.away,r.attemptId])].map(a=>a.map(safe).join(';'));let url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='test-results.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('loginForm').onsubmit=async e=>{e.preventDefault();if(!api){msg('Сначала настройте Firebase.');return} $('enter').disabled=true;try{await api.auth.signInWithEmailAndPassword(api.a,$('email').value.trim(),$('pass').value);$('pass').value=''}catch(err){msg('Не удалось войти. Проверьте адрес и пароль.')}finally{$('enter').disabled=false}};
$('logout').onclick=()=>api?.auth.signOut(api.a);
try{api=await connect('teacher');api.auth.onAuthStateChanged(api.a,user=>{resetView();if(!user){msg('Войдите для просмотра журнала.');return}msg('Проверяем права доступа…');stop=api.db.onSnapshot(api.db.query(api.db.collection(api.d,'results'),api.db.orderBy('completedAt','desc')),{includeMetadataChanges:true},snap=>{if(snap.metadata.fromCache){msg('Ожидаем подтверждение доступа сервером…');return;}records=snap.docs.map(x=>x.data());$('account').textContent=user.email||'Преподаватель';$('login').hidden=true;$('journal').hidden=false;msg(snap.metadata.fromCache?'Показаны данные из кэша; проверьте соединение.':'Журнал синхронизирован с сервером.');render()},()=>{resetView();msg('Доступ запрещён или не настроен. Проверьте UID преподавателя и правила Firestore.');api.auth.signOut(api.a).catch(()=>{})})})}catch(e){msg(e.message);$('enter').disabled=true}
