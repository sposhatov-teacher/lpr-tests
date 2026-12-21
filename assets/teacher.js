import {connect} from './firebase.js';
import {tests,testLabel,maxScoreFor,isTheory} from './catalog.js?v=4';
import {setupGradebook} from './practical-grades.js?v=8';
import {createPager,setupNavigation,renderAnalytics,renderGradeAnalytics} from './dashboard-ui.js?v=2';
import {setupAttemptActions} from './attempt-actions.js?v=3';
const $=id=>document.getElementById(id), msg=s=>$('notice').textContent=s;
let api, stop, records=[], filtered=[], attemptsByRecord=new Map();
const titles=new Map(tests.map(x=>[x.id,testLabel(x)]));
for(const [id,title] of titles){let opt=document.createElement('option');opt.value=id;opt.textContent=title;$('test').append(opt)}
const fmt=new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty',dateStyle:'short',timeStyle:'medium'});
const dayfmt=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Almaty',year:'numeric',month:'2-digit',day:'2-digit'});
const asDate=r=>r.completedAt?.toDate?.()||null;
const dateText=r=>asDate(r)?fmt.format(asDate(r)):'—';
const dateKey=r=>{let d=asDate(r); if(!d)return '';let p=Object.fromEntries(dayfmt.formatToParts(d).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`};
const normalize=s=>String(s??'').normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase('ru-RU');
function attemptStats(rows){
  const groups=new Map(), stats=new Map();
  for(const r of rows){
    const key=JSON.stringify([normalize(r.group),normalize(r.name),r.testId]);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(r);
  }
  for(const attempts of groups.values()){
    attempts.sort((a,b)=>(a.completedAt?.seconds??0)-(b.completedAt?.seconds??0)||(a.completedAt?.nanoseconds??0)-(b.completedAt?.nanoseconds??0)||String(a.attemptId).localeCompare(String(b.attemptId)));
    attempts.forEach((r,i)=>stats.set(r,{number:i+1,total:attempts.length}));
  }
  return stats;
}
const navigation=setupNavigation();
const historyPager=createPager('historyPager',()=>render());
const gradebook=setupGradebook({api:()=>api,normalize,titles,dateText,safe,onSummary:(count,total,ready)=>{
 renderGradeAnalytics(count,total);
 if(!ready){$('gradePercent').textContent='—';$('gradeDone').textContent='—';$('gradeRemaining').textContent='—'}
 $('gradeAnalyticsNote').textContent=ready?'По выбранным фильтрам · студент / ЛПР':'Ожидание данных практического оценивания';
 navigation.syncExports();
}});
const actions=setupAttemptActions({api:()=>api,normalize,titles,dateText,onNotice:msg});
function render(){const active=['test','group','search','day','modeFilter'].filter(id=>$(id).value.trim()!=='').length;$('activeFilters').textContent=active?'Активных фильтров: '+active:'Все записи';attemptsByRecord=attemptStats(records);filtered=records.filter(r=>(!$('test').value||r.testId===$('test').value)&&normalize(r.group).includes(normalize($('group').value))&&normalize(r.name).includes(normalize($('search').value))&&(!$('day').value||dateKey(r)===$('day').value)&&(!$('modeFilter').value||(r.mode||'Не указано')===$('modeFilter').value));$('count').textContent=filtered.length;$('students').textContent=new Set(filtered.map(x=>normalize(x.group)+'|'+normalize(x.name))).size;$('average').textContent=filtered.length?(filtered.reduce((a,b)=>a+100*b.score/maxScoreFor(b.testId),0)/filtered.length).toFixed(1):'—';$('best').textContent=filtered.length?filtered.reduce((m,r)=>Math.max(m,100*r.score/maxScoreFor(r.testId)),0).toFixed(1):'—';const seconds=filtered.length?Math.round(filtered.reduce((sum,r)=>sum+r.durationSec,0)/filtered.length):0;$('meanTime').textContent=filtered.length?Math.floor(seconds/60)+' м '+seconds%60+' с':'—';$('repeats').textContent=filtered.filter(r=>attemptsByRecord.get(r).number>1).length;$('noAway').textContent=filtered.filter(r=>r.away===0).length;$('rows').replaceChildren(); for(const r of historyPager.slice(filtered)){let row=document.createElement('tr');[r.name,r.group,(titles.get(r.testId)||r.testId)+' · '+(r.mode||'Не указано'),`${r.score} / ${maxScoreFor(r.testId)}`,dateText(r),`${Math.floor(r.durationSec/60)} мин ${r.durationSec%60} с`,r.away,`${attemptsByRecord.get(r).number} / ${attemptsByRecord.get(r).total}`].forEach((v,i)=>{let cell=document.createElement('td');cell.textContent=String(v);if(i===3||i===7)cell.className='num';row.append(cell)});const td=document.createElement('td'),button=document.createElement('button');button.type='button';button.className='attempt-action';button.textContent='Действия';button.onclick=()=>actions.open(r,attemptsByRecord.get(r));td.append(button);row.append(td);$('rows').append(row)}$('empty').hidden=filtered.length>0;$('export').disabled=!filtered.length;renderAnalytics(filtered,tests);gradebook.render(records.filter(r=>!isTheory(r.testId)),filtered.filter(r=>!isTheory(r.testId)));navigation.syncExports()}
function resetView(){$('statsToggle').dispatchEvent(new Event('fold-close'));$('filtersToggle').dispatchEvent(new Event('fold-close'));actions.reset();$('headerUser').hidden=true;$('sidebar').hidden=true;document.body.classList.remove('authenticated');$('logout').disabled=false;gradebook.stop();if(stop){stop();stop=null}historyPager.reset();records=[];render();$('journal').hidden=true;$('login').hidden=false;navigation.reset();$('viewTitle').textContent='Журнал проверочных тестов'}
function filterChanged(){historyPager.reset();gradebook.resetPage();render()}
for(const id of ['test','group','search','day','modeFilter'])$(id).addEventListener('input',filterChanged);
$('clear').onclick=()=>{for(const id of ['test','group','search','day','modeFilter'])$(id).value='';filterChanged()};
function safe(v){let s=String(v??'');if(/^[\s]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
$('export').onclick=()=>{let lines=[['ФИО','Группа','Тест','Вид работы','Баллы','Максимум','Дата отправки (UTC+5)','Длительность, с','Потери фокуса / скрытия окна','Номер попытки (по отправке)','Всего завершённых попыток','ID попытки'],...filtered.map(r=>[r.name,r.group,titles.get(r.testId)||r.testId,r.mode||'Не указано',r.score,maxScoreFor(r.testId),dateText(r),r.durationSec,r.away,attemptsByRecord.get(r).number,attemptsByRecord.get(r).total,r.attemptId])].map(a=>a.map(safe).join(';'));let url=URL.createObjectURL(new Blob(['\uFEFF'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));let a=document.createElement('a');a.href=url;a.download='test-results.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('loginForm').onsubmit=async e=>{e.preventDefault();if(!api){msg('Сначала настройте Firebase.');return} $('enter').disabled=true;try{await api.auth.signInWithEmailAndPassword(api.a,$('email').value.trim(),$('pass').value);$('pass').value=''}catch(err){msg('Не удалось войти. Проверьте адрес и пароль.')}finally{$('enter').disabled=false}};
$('logout').onclick=async()=>{if(!api)return;$('logout').disabled=true;try{await api.auth.signOut(api.a)}catch(e){msg('Не удалось выйти. Повторите попытку.');$('logout').disabled=false}};
try{api=await connect('teacher');api.auth.onAuthStateChanged(api.a,user=>{resetView();if(!user){msg('Войдите для просмотра журнала.');return}$('headerUser').hidden=false;$('logout').disabled=false;msg('Проверяем права доступа…');gradebook.start(api);stop=api.db.onSnapshot(api.db.query(api.db.collection(api.d,'results'),api.db.orderBy('completedAt','desc')),{includeMetadataChanges:true},snap=>{if(snap.metadata.fromCache||snap.metadata.hasPendingWrites){msg('Ожидаем подтверждение доступа сервером…');return;}records=snap.docs.map(x=>x.data());$('login').hidden=true;if($('journal').hidden){navigation.reset();$('sidebar').hidden=false;document.body.classList.add('authenticated')}$('journal').hidden=false;$('headerUser').hidden=false;msg(snap.metadata.fromCache?'Показаны данные из кэша; проверьте соединение.':'Журнал синхронизирован с сервером.');render()},()=>{resetView();msg('Доступ запрещён или не настроен. Проверьте UID преподавателя и правила Firestore.');api.auth.signOut(api.a).catch(()=>{})})})}catch(e){msg(e.message);$('enter').disabled=true}
