import {maxScoreFor,isTheory} from './catalog.js?v=3';
export function setupAttemptActions({api:getApi,normalize,titles,dateText,onNotice}){
 const $=id=>document.getElementById(id), dialog=$('attemptDialog'),form=$('attemptEditForm');
 const keyId=r=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([normalize(r.group),normalize(r.name),r.testId])))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 let current=null,busy=false,session=0;
 const message=s=>{$('attemptMessage').textContent=s};
 function controls(disabled){for(const id of ['attemptEdit','attemptDelete','attemptSave','attemptClose','attemptName','attemptGroup','attemptScore'])$(id).disabled=disabled}
 function reset(){session++;current=null;busy=false;if(dialog.open)dialog.close();controls(false)}
 function open(r,stats){
  current=r;busy=false;controls(false);
  $('attemptTitle').textContent=r.name+' · '+r.group;
  $('attemptDetails').textContent=(titles.get(r.testId)||r.testId)+' · '+dateText(r)+' · Попытка '+stats.number+' из '+stats.total;
  $('attemptReadout').textContent='Баллы: '+r.score+'/'+maxScoreFor(r.testId)+' · '+Math.floor(r.durationSec/60)+' мин '+r.durationSec%60+' с · Потерь фокуса: '+r.away;
  $('attemptName').value=r.name;$('attemptGroup').value=r.group;$('attemptScore').value=r.score;$('attemptScore').max=String(maxScoreFor(r.testId));$('attemptScoreLabel').textContent='Балл за тест (0–'+maxScoreFor(r.testId)+')';
  form.hidden=true;message('');dialog.showModal();
 }
 $('attemptEdit').onclick=()=>{form.hidden=!form.hidden;message('')};
 $('attemptClose').onclick=()=>{if(!busy)dialog.close()};
 dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 function errorText(e){return e.code==='permission-denied'?'Нет разрешения. Проверьте обновлённые правила Firestore.':e.message||'Не удалось выполнить действие.'}
 async function change(kind,next){
  if(!current||busy)return;
  const api=getApi(),r=current,token=session;
  busy=true;controls(true);message('Сохранение на сервере…');
  try{
   await api.db.runTransaction(api.d,async tx=>{
    const ref=api.db.doc(api.d,'results',r.attemptId),snap=await tx.get(ref);
    if(!snap.exists())throw Error('Запись уже удалена. Закройте окно.');
    const old=snap.data();
    if(old.name!==r.name||old.group!==r.group||old.score!==r.score)throw Error('Запись уже изменена. Закройте окно и откройте её снова.');
    if(isTheory(old.testId)){if(kind==='delete')tx.delete(ref);else tx.update(ref,next);return}
    const oldKey=keyId(old),gradeRef=api.db.doc(api.d,'practicalGrades',oldKey),gradeSnap=await tx.get(gradeRef);
    const selected=gradeSnap.exists()&&gradeSnap.data().selectedAttemptId===old.attemptId;
    if(kind==='delete'){
      if(selected)throw Error('Эта попытка засчитана в итоговую оценку. Сначала выберите другую попытку или удалите практическую оценку.');
      tx.delete(ref);return;
    }
    const identityChanged=next.name!==old.name||next.group!==old.group;
    if(identityChanged&&gradeSnap.exists())throw Error('Для этой ЛПР уже есть практическая оценка. Сначала снимите её, чтобы не потерять связь с результатом.');
    if(identityChanged&&keyId({...old,...next})!==oldKey){
      const dest=await tx.get(api.db.doc(api.d,'practicalGrades',keyId({...old,...next})));
      if(dest.exists())throw Error('У студента с указанными ФИО и группой уже есть оценка этой ЛПР. Исправление заблокировано, чтобы не объединить чужие результаты.');
    }
    tx.update(ref,next);
   });
   if(token!==session)return;
   dialog.close();onNotice(kind==='delete'?'Попытка удалена.':'Запись исправлена. Итоговые оценки пересчитаны.');
  }catch(e){if(token===session)message(errorText(e))}
  finally{if(token===session){busy=false;controls(false)}}
 }
 $('attemptDelete').onclick=()=>{if(current&&!busy&&confirm('Удалить эту попытку навсегда? Восстановить её из журнала нельзя.'))change('delete')};
 form.onsubmit=e=>{
  e.preventDefault();if(!current||busy)return;
  const name=$('attemptName').value.trim(),group=$('attemptGroup').value.trim(),raw=$('attemptScore').value,score=Number(raw);
  if(name.length<2||name.length>100||!group||group.length>40||raw.trim()===''||!Number.isInteger(score)||score<0||score>maxScoreFor(current.testId)){message('Проверьте ФИО, группу и целый балл от 0 до '+maxScoreFor(current.testId)+'.');return}
  if(name===current.name&&group===current.group&&score===current.score){message('Нет изменений.');return}
  if(score!==current.score&&!confirm('Изменить балл теста? Если эта попытка засчитана, итоговая оценка также изменится.'))return;
  change('update',{name,group,score});
 };
 return {open,reset};
}
