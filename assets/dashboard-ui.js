function pageBounds(total,page,size=15){
 const pages=Math.max(1,Math.ceil(total/size));
 const current=Math.min(pages,Math.max(1,page));
 return {pages,current,start:(current-1)*size,end:Math.min(current*size,total)};
}
export function createPager(id,rerender){
 const root=document.getElementById(id),prev=root.querySelector('[data-prev]'),next=root.querySelector('[data-next]'),label=root.querySelector('[data-label]'),pagesLabel=root.querySelector('[data-pages]');
 let page=1,pages=1;
 prev.onclick=()=>{if(page>1){page--;rerender()}};
 next.onclick=()=>{if(page<pages){page++;rerender()}};
 return {reset(){page=1},slice(items){
  const b=pageBounds(items.length,page);page=b.current;pages=b.pages;
  label.textContent=items.length?'Записи '+(b.start+1)+'–'+b.end+' из '+items.length:'Записей: 0';
  pagesLabel.textContent='Страница '+page+' из '+pages;
  prev.disabled=page<=1;next.disabled=page>=pages;
  return items.slice(b.start,b.end);
 }};
}
export function setupNavigation(){
 const $=id=>document.getElementById(id);
 const nav=[...document.querySelectorAll('[data-view]')];
 let view='overview';
 const sections={overview:['analyticsPanel','gradePanel','historyPanel'],grades:['gradePanel'],history:['historyPanel'],stats:['analyticsPanel'],exports:['exportPanel']};
 const titles={overview:'Обзор успеваемости',grades:'Оценивание ЛПР',history:'История попыток',stats:'Статистика тестирования',exports:'Экспорт данных'};
 function select(next,scroll=true){
  if(!sections[next])return;
  view=next;
  for(const id of ['analyticsPanel','gradePanel','historyPanel','exportPanel'])$(id).hidden=!sections[next].includes(id);
  $('viewTitle').textContent=titles[next];
  for(const btn of nav){const selected=btn.dataset.view===next;btn.classList.toggle('active',selected);if(selected)btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current')}
  if(scroll)window.scrollTo({top:0,behavior:'auto'});
 }
 nav.forEach(btn=>btn.onclick=()=>select(btn.dataset.view));
 $('exportHistoryLink').onclick=()=>$('export').click();
 $('exportGradesLink').onclick=()=>$('gradeExport').click();
 select(view,false);
 return {reset:()=>select('overview',false),syncExports(){ $('exportHistoryLink').disabled=$('export').disabled;$('exportGradesLink').disabled=$('gradeExport').disabled }};
}
export function renderAnalytics(rows,tests){
 const $=id=>document.getElementById(id),root=$('testBars');
 root.replaceChildren();
 const values=new Map();
 for(const r of rows){let x=values.get(r.testId)||{sum:0,count:0};x.sum+=r.score;x.count++;values.set(r.testId,x)}
 for(const t of tests){
  const val=values.get(t.id),avg=val?val.sum/val.count:0;
  const row=document.createElement('div');row.className='analytics-bar-row';
  const label=document.createElement('span');label.textContent=t.topic+' · '+(t.kind==='theory'?'Теория '+t.lesson:'ЛПР '+t.lpr);label.title=t.title;
  const track=document.createElement('div');track.className='analytics-track';
  const fill=document.createElement('div');fill.className='analytics-fill';fill.style.width=(Math.max(0,Math.min(t.maxScore??30,avg))/(t.maxScore??30)*100)+'%';track.append(fill);
  const value=document.createElement('strong');value.textContent=val?avg.toFixed(1).replace('.',',')+'/'+(t.maxScore??30):'—';
  row.append(label,track,value);root.append(row);
 }
 $('analyticsNote').textContent=rows.length?'Средний балл по завершённым попыткам · шкала каждого теста':'Нет данных по выбранным фильтрам';
}
export function renderGradeAnalytics(count,total){
 const $=id=>document.getElementById(id),pct=total?Math.round(count/total*100):0;
 $('gradeRing').style.setProperty('--percent',pct+'%');
 $('gradePercent').textContent=total?pct+'%':'—';
 $('gradeDone').textContent=count;
 $('gradeRemaining').textContent=Math.max(0,total-count);
}
