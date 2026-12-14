import {rubrics} from './practical-rubrics.js?v=2';
export function createRubricEditor({onChange}){
 const $=id=>document.getElementById(id), root=$('rubricCriteria');
 let rubric=null,selected=new Set(),legacy=false,locked=false;
 function items(){return rubric?.groups.flatMap(g=>g.items)||[]}
 function score(){return items().reduce((n,i)=>n+(selected.has(i.id)?i.points:0),0)}
 function refresh(){
  $('rubricScore').textContent=rubric?score()+' / 70':'— / 70';
  $('rubricProgress').style.width=(rubric?score()/70*100:0)+'%';
  $('rubricCount').textContent=rubric?'Отмечено '+selected.size+' из '+items().length:'';
  for(const input of root.querySelectorAll('input[type=checkbox]'))input.checked=selected.has(input.value);
  const master=$('rubricMaster'),total=items().length;
  master.checked=!!rubric&&total>0&&selected.size===total;
  master.indeterminate=!!rubric&&selected.size>0&&selected.size<total;
  master.disabled=locked||!rubric||total===0;
  $('rubricAll').disabled=locked||!rubric||selected.size===total;
  $('rubricNone').disabled=locked||!rubric||selected.size===0;
  onChange();
 }
 function load(testId,grade){
  rubric=rubrics[testId]||null;selected=new Set();locked=false;
  legacy=!!grade&&(!Array.isArray(grade.checkedCriteria)||grade.rubricVersion!==rubric?.version);
  root.replaceChildren();
  $('rubricLegacy').hidden=!legacy;
  $('rubricLegacy').textContent=legacy?'Ранее сохранено '+grade.practicalScore+' / 70 по прежней схеме. Отметьте критерии заново; прежняя оценка сохранится до подтверждения нового сохранения.':'';
  $('rubricUnavailable').hidden=!!rubric;
  if(!rubric){refresh();return}
  if(grade?.rubricVersion===rubric.version&&Array.isArray(grade.checkedCriteria)){
   const allowed=new Set(items().map(i=>i.id));
   selected=new Set(grade.checkedCriteria.filter(id=>allowed.has(id)));
  }
  for(const item of items()){
   const label=document.createElement('label');label.className='rubric-item';
   const input=document.createElement('input');input.type='checkbox';input.value=item.id;
   const text=document.createElement('span');text.textContent=item.id.slice(1)+'. '+item.label;
   const weight=document.createElement('strong');weight.textContent='+'+item.points;
   input.onchange=()=>{if(locked)return;if(input.checked)selected.add(item.id);else selected.delete(item.id);refresh()};
   label.append(input,text,weight);root.append(label);
  }
  refresh();
 }
 function setAll(value){if(locked||!rubric)return;selected=value?new Set(items().map(i=>i.id)):new Set();refresh()}
 $('rubricAll').onclick=()=>setAll(true);
 $('rubricNone').onclick=()=>setAll(false);
 $('rubricMaster').onchange=()=>setAll($('rubricMaster').checked);
 return {load,score,available:()=>!!rubric,legacy:()=>legacy,selection:()=>({rubricVersion:rubric.version,checkedCriteria:items().filter(i=>selected.has(i.id)).map(i=>i.id)}),lock(value){locked=value;for(const el of root.querySelectorAll('input'))el.disabled=value;refresh()}};
}
