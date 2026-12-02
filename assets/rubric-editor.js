import {rubrics} from './practical-rubrics.js?v=1';
export function createRubricEditor({onChange}){
 const $=id=>document.getElementById(id), root=$('rubricCriteria');
 let rubric=null,selected=new Set(),legacy=false;
 function items(){return rubric?.groups.flatMap(g=>g.items)||[]}
 function score(){return items().reduce((n,i)=>n+(selected.has(i.id)?i.points:0),0)}
 function refresh(){
  $('rubricScore').textContent=rubric?score()+' / 70':'— / 70';
  $('rubricProgress').style.width=(rubric?score()/70*100:0)+'%';
  $('rubricCount').textContent=rubric?'Отмечено '+selected.size+' из '+items().length:'';
  for(const group of root.querySelectorAll('[data-rubric-group]')){
   const inputs=[...group.querySelectorAll('input[type=checkbox]')];
   for(const input of inputs)input.checked=selected.has(input.value);
   const sum=inputs.reduce((n,x)=>n+(x.checked?Number(x.dataset.points):0),0),max=inputs.reduce((n,x)=>n+Number(x.dataset.points),0);
   group.querySelector('[data-group-score]').textContent=sum+' / '+max;
   group.querySelector('[data-group-toggle]').textContent=inputs.every(x=>x.checked)?'Снять все':'Отметить все';
  }
  onChange();
 }
 function load(testId,grade){
  rubric=rubrics[testId]||null;selected=new Set();legacy=!!grade&&(!Array.isArray(grade.checkedCriteria)||grade.rubricVersion!==rubric?.version);
  root.replaceChildren();
  $('rubricLegacy').hidden=!legacy;
  $('rubricLegacy').textContent=legacy?'Ранее сохранено '+grade.practicalScore+' / 70 по прежней схеме. Отметьте критерии заново; прежняя оценка сохранится до нажатия «Сохранить».':'';
  $('rubricUnavailable').hidden=!!rubric;
  if(!rubric){refresh();return;}
  if(grade?.rubricVersion===rubric.version&&Array.isArray(grade.checkedCriteria)){
   const allowed=new Set(items().map(i=>i.id));
   selected=new Set(grade.checkedCriteria.filter(id=>allowed.has(id)));
  }
  rubric.groups.forEach((group,index)=>{
   const details=document.createElement('details');details.className='rubric-group';details.dataset.rubricGroup='';details.open=index===0;
   const summary=document.createElement('summary'),title=document.createElement('span'),points=document.createElement('strong');
   title.textContent=group.title;points.dataset.groupScore='';summary.append(title,points);details.append(summary);
   const body=document.createElement('div');body.className='rubric-group-body';
   const toggle=document.createElement('button');toggle.type='button';toggle.className='secondary rubric-toggle';toggle.dataset.groupToggle='';toggle.onclick=()=>{const all=group.items.every(i=>selected.has(i.id));for(const item of group.items){if(all)selected.delete(item.id);else selected.add(item.id)}refresh()};body.append(toggle);
   for(const item of group.items){
    const label=document.createElement('label');label.className='rubric-item';
    const input=document.createElement('input');input.type='checkbox';input.value=item.id;input.dataset.points=item.points;
    const text=document.createElement('span');text.textContent=item.id.slice(1)+'. '+item.label;
    const weight=document.createElement('strong');weight.textContent='+'+item.points;
    input.onchange=()=>{if(input.checked)selected.add(item.id);else selected.delete(item.id);refresh()};label.append(input,text,weight);body.append(label);
   }
   details.append(body);root.append(details);
  });
  refresh();
 }
 $('rubricExpand').onclick=()=>{for(const e of root.querySelectorAll('details'))e.open=true};
 $('rubricCollapse').onclick=()=>{for(const e of root.querySelectorAll('details'))e.open=false};
 return {load,score,available:()=>!!rubric,legacy:()=>legacy,selection:()=>({rubricVersion:rubric.version,checkedCriteria:items().filter(i=>selected.has(i.id)).map(i=>i.id)}),lock(value){for(const el of root.querySelectorAll('input,button'))el.disabled=value}};
}
