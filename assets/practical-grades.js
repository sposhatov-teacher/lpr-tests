import {createRubricEditor} from './rubric-editor.js?v=5';
import {createPager} from './dashboard-ui.js?v=1';
function groupAttempts(records,visible,normalize){
  const key=r=>JSON.stringify([normalize(r.group),normalize(r.name),r.testId]);
  const wanted=new Set(visible.map(key)),groups=new Map();
  for(const r of records){const k=key(r);if(!wanted.has(k))continue;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
  for(const rows of groups.values())rows.sort((a,b)=>(b.completedAt?.seconds??0)-(a.completedAt?.seconds??0)||(b.completedAt?.nanoseconds??0)-(a.completedAt?.nanoseconds??0)||String(b.attemptId).localeCompare(String(a.attemptId)));
  return groups;
}

function totalScore(test,practical){return Number.isInteger(test)&&test>=0&&test<=30&&Number.isInteger(practical)&&practical>=0&&practical<=70?test+practical:null}

export function setupGradebook({api: getApi,normalize,titles,dateText,safe,onSummary=()=>{}}){
  const $=id=>document.getElementById(id);
  const keyId=key=>btoa(String.fromCharCode(...new TextEncoder().encode(key))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  let grades=new Map(),groups=new Map(),unsubscribe=null,ready=false,session=0,editing=null,writing=false,all=[],visible=[];
  const dialog=$('gradeDialog'),form=$('gradeForm');
  const pager=createPager('gradePager',()=>render(all,visible));
  const rubricEditor=createRubricEditor({onChange:preview});
  function status(s){$('gradeStatus').textContent=s;}
  function close(){editing=null;writing=false;if(dialog.open)dialog.close()}
  function stop(){pager.reset();session++;if(unsubscribe)unsubscribe();unsubscribe=null;grades.clear();groups.clear();all=[];visible=[];ready=false;close();render([],[]);status('Ожидание подключения к журналу оценок…')}
  function start(api){
    const token=session;
    status('Подключение к журналу практических оценок…');
    unsubscribe=api.db.onSnapshot(api.db.collection(api.d,'practicalGrades'),{includeMetadataChanges:true},snap=>{
      if(token!==session||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
      grades=new Map(snap.docs.map(d=>[d.id,d.data()]));
      ready=true;status('Практические оценки синхронизированы с сервером.');render(all,visible);
    },err=>{
      if(token!==session)return;
      ready=false;grades.clear();close();render(all,visible);
      status(err.code==='permission-denied'?'Сохранение практических баллов пока недоступно: добавьте правила доступа к practicalGrades в Firebase → Firestore → Rules, затем обновите страницу.':'Не удалось загрузить практические оценки. Обновите страницу и проверьте интернет.');
    });
  }
  const chosen=(rows,grade)=>grade?rows.find(r=>r.attemptId===grade.selectedAttemptId):rows[0];
  function render(records,filtered){
    all=records;visible=filtered;groups=groupAttempts(records,filtered,normalize);
    const tbody=$('gradeRows');tbody.replaceChildren();
    let count=0;
    for(const [key,rows] of groups){
      const grade=grades.get(keyId(key)),attempt=chosen(rows,grade);
      if(grade&&totalScore(attempt?.score,grade.practicalScore)!==null)count++;
    }
    for(const [key,rows] of pager.slice([...groups])){
      const latest=rows[0],grade=grades.get(keyId(key)),attempt=chosen(rows,grade),total=grade?totalScore(attempt?.score,grade.practicalScore):null;
      const tr=document.createElement('tr');
      const values=[latest.name,latest.group,titles.get(latest.testId)||latest.testId,rows.length,attempt?`${attempt.score} / 30`:'—',grade?`${grade.practicalScore} / 70`:'Не оценено',total===null?'—':`${total} / 100`];
      values.forEach((v,i)=>{const td=document.createElement('td');td.textContent=String(v);if(i>=4)td.className='num';if(i===6&&total!==null)td.classList.add('grade-total');tr.append(td)});
      const td=document.createElement('td'),btn=document.createElement('button');btn.type='button';btn.className='grade-action';btn.textContent=grade?'Действия':'Оценить';btn.disabled=!ready;btn.onclick=()=>open(key);td.append(btn);tr.append(td);tbody.append(tr);
    }
    $('gradeCount').textContent=`Оценено: ${count} из ${groups.size}`;
    $('gradeEmpty').hidden=groups.size>0;
    $('gradeExport').disabled=!ready||groups.size===0;
    onSummary(count,groups.size,ready);
  }
  function open(key){
    const rows=groups.get(key);if(!ready||!rows?.length)return;
    const grade=grades.get(keyId(key)),latest=rows[0];
    editing={key,rows,session,grade};writing=false;$('gradeAttempt').disabled=false;$('gradeComment').disabled=false;$('gradeRemove').hidden=!grade;$('gradeRemove').disabled=false;
    $('gradeStudent').textContent=`${latest.name} · ${latest.group}`;
    $('gradeTest').textContent=titles.get(latest.testId)||latest.testId;
    const select=$('gradeAttempt');select.replaceChildren();
    rows.forEach((r,i)=>{const opt=document.createElement('option');opt.value=r.attemptId;opt.textContent=`Попытка ${rows.length-i} из ${rows.length} — ${r.score}/30 · ${dateText(r)}`;select.append(opt)});
    select.value=chosen(rows,grade)?.attemptId||latest.attemptId;
    rubricEditor.load(latest.testId,grade);rubricEditor.lock(false);
    $('gradeComment').value=grade?.comment??'';
    $('gradeSave').disabled=false;$('gradeCancel').disabled=false;
    $('gradeMessage').textContent=grade&&!chosen(rows,grade)?'Ранее выбранная попытка отсутствует. Выберите результат теста заново.':'';
    preview();dialog.showModal();
  }
  function preview(){
    const attempt=editing?.rows.find(r=>r.attemptId===$('gradeAttempt').value);
    const score=rubricEditor.available()?rubricEditor.score():null;
    $('rubricTestScore').textContent=attempt?attempt.score+' / 30':'— / 30';
    const total=totalScore(attempt?.score,score);
    $('gradePreview').textContent=total===null?'— / 100':`${total} / 100`;
    $('gradeSave').disabled=writing||!ready||total===null;
  }
  $('gradeAttempt').addEventListener('change',preview);
  
  $('gradeCancel').onclick=()=>{if(!writing)close()};
  $('gradeRemove').onclick=async()=>{
    if(!editing?.grade||!ready||writing||!confirm('Удалить практическую оценку? Результаты всех тестов останутся. Итоговая оценка будет снята.'))return;
    const api=getApi(),current=editing;
    writing=true;rubricEditor.lock(true);$('gradeAttempt').disabled=true;$('gradeComment').disabled=true;$('gradeCancel').disabled=true;$('gradeRemove').disabled=true;preview();$('gradeMessage').textContent='Удаление на сервере…';
    try{
      await api.db.runTransaction(api.d,async tx=>{
        const ref=api.db.doc(api.d,'practicalGrades',keyId(current.key)),snap=await tx.get(ref);
        if(!snap.exists())throw Error('Оценка уже удалена. Откройте запись заново.');
        const actual=snap.data(),previous=current.grade;
        if(actual.updatedAt?.seconds!==previous.updatedAt?.seconds||actual.updatedAt?.nanoseconds!==previous.updatedAt?.nanoseconds)throw Error('Оценка уже изменена. Откройте запись заново.');
        tx.delete(ref);
      });
      if(current.session!==session||editing!==current)return;
      status('Практическая оценка удалена. Тесты сохранены.');close();
    }catch(err){
      if(current.session!==session||editing!==current)return;
      $('gradeMessage').textContent=err.code==='permission-denied'?'Нет разрешения на удаление. Обновите правила Firestore.':err.message||'Не удалось удалить оценку.';
    }finally{
      if(current.session===session){writing=false;rubricEditor.lock(false);$('gradeAttempt').disabled=false;$('gradeComment').disabled=false;$('gradeCancel').disabled=false;$('gradeRemove').disabled=false;if(editing===current)preview()}
    }
  };
  dialog.addEventListener('cancel',e=>{if(writing)e.preventDefault();else editing=null});
  form.onsubmit=async e=>{
    e.preventDefault();if(!editing||!ready||writing)return;
    const api=getApi(),current=editing,attempt=current.rows.find(r=>r.attemptId===$('gradeAttempt').value);
    const practicalScore=rubricEditor.available()?rubricEditor.score():null;
    if(totalScore(attempt?.score,practicalScore)===null){$('gradeMessage').textContent='Выберите попытку и проверьте наличие чек-листа.';return}
    if(rubricEditor.legacy()&&!confirm('Заменить прежнюю практическую оценку результатом по отмеченным критериям?'))return;
    if(practicalScore===0&&!confirm('Сохранить 0 баллов за практику? Ни один критерий не отмечен.'))return;
    const comment=$('gradeComment').value.trim();
    if(comment.length>500)return;
    const data={name:attempt.name,group:attempt.group,testId:attempt.testId,selectedAttemptId:attempt.attemptId,practicalScore,comment,...rubricEditor.selection(),updatedAt:api.db.serverTimestamp()};
    writing=true;rubricEditor.lock(true);$('gradeAttempt').disabled=true;$('gradeComment').disabled=true;$('gradeCancel').disabled=true;$('gradeRemove').disabled=true;preview();$('gradeMessage').textContent='Сохранение на сервере…';
    try{
      await api.db.setDoc(api.db.doc(api.d,'practicalGrades',keyId(current.key)),data);
      if(current.session!==session||editing!==current)return;
      status('Практическая оценка и отмеченные критерии сохранены на сервере.');close();
    }catch(err){
      if(current.session!==session||editing!==current)return;
      $('gradeMessage').textContent=err.code==='permission-denied'?'Нет разрешения на запись. Опубликуйте обновлённые правила Firebase для чек-листов.':'Не удалось сохранить. Проверьте подключение и повторите.';
    }finally{
      if(current.session===session){writing=false;rubricEditor.lock(false);$('gradeAttempt').disabled=false;$('gradeComment').disabled=false;$('gradeCancel').disabled=false;$('gradeRemove').disabled=false;if(editing===current)preview()}
    }
  };
  $('gradeExport').onclick=()=>{
    if(!ready)return;
    const lines=[['ФИО','Группа','Тест','Завершённых попыток','Выбранная попытка (ID)','Тест / 30','Практика / 70','Итог / 100','Комментарий','Версия критериев','Отмеченные критерии (ID)']];
    for(const [key,rows] of groups){
      const grade=grades.get(keyId(key)),attempt=chosen(rows,grade),r=rows[0];
      lines.push([r.name,r.group,titles.get(r.testId)||r.testId,rows.length,grade?.selectedAttemptId??'',attempt?.score??'',grade?.practicalScore??'',grade?totalScore(attempt?.score,grade.practicalScore)??'':'',grade?.comment??'',grade?.rubricVersion??'',Array.isArray(grade?.checkedCriteria)?grade.checkedCriteria.join(', '):'']);
    }
    const url=URL.createObjectURL(new Blob(['\uFEFF'+lines.map(a=>a.map(safe).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='practical-grades.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  return {start,stop,render,resetPage:()=>pager.reset()};
}
