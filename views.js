'use strict';
const widths={name:306,owner:100,phase:134,priority:119,from:158,duration:100,before:160};
const labelChip=(key,value)=>`<span class="chip ${value}">${esc((key==='phase'?PHASES:PRIORITY)[value])}</span>`;
function compactSpan(from,to){
  if(from.slice(0,4)!==to.slice(0,4))return shortDate(from)+' – '+shortDate(to);
  return span(from,to);
}
function timelineLabel(t,b=getBoard()){
  const c=group(t.group,b).color;
  const pct=Math.min(100,Math.max(0,100*(today()-day(t.from)+1)/duration(t)));
  return `<span class="timelinePill" style="--accent:${c};--pct:${pct}%">${compactSpan(t.from,t.to)}</span>`;
}
function field(t,k,where='table'){
  let html='',title='';
  switch(k){
    case 'owner':html=avatar(t.owner,where==='table'?26:24)+(where==='table'?'':`<span class="cut">${esc(t.owner)}</span>`);title=t.owner;break;
    case 'phase':case 'priority':html=labelChip(k,t[k]);break;
    case 'from':html=timelineLabel(t);title=t.from+' to '+t.to;break;
    case 'duration':html=duration(t)+(duration(t)===1?' day':' days');break;
    case 'before':{
      const deps=t.before.map(id=>task(id).name);
      title=deps.join(', ')||'Add dependency';
      html=deps.length?`<span class="depChip">${icon('link',13)}<span class="cut">${esc(deps[0])}</span></span>${deps.length>1?'<small>+'+(deps.length-1)+'</small>':''}`:`<span class="dim emptyDep">${icon('plus',14)} Add</span>`;
      break;
    }
  }
  return btn('field:'+t.id+':'+k,'',html,'cellValue '+k,`aria-label="${esc(COLUMNS[k]+' · '+t.name)}" title="${esc(title||COLUMNS[k])}"`);
}
function bucketList(b,list){
  const s=b.settings,by=s.by;
  const keys=by==='group'?b.groups.map(g=>g.id):by==='owner'?peopleUsed(b):Object.keys(by==='phase'?PHASES:PRIORITY);
  return keys.map((key,i)=>{
    const g=by==='group'?group(key,b):null;
    const rows=list.filter(t=>t[by]===key);
    const name=g?g.name:by==='owner'?key:(by==='phase'?PHASES:PRIORITY)[key];
    const color=g?g.color:by==='owner'?COLORS[i%COLORS.length]:'var(--'+key+')';
    const token=by+'-'+key;
    return {id:g?.id,key,name,color,rows,token,closed:s.collapsed.includes(token)};
  }).filter(d=>d.rows.length||(by==='group'&&!hasFilters(s)));
}
function tableRows(d,b,showAll=false){
  if(b.settings.by!=='group')return d.rows;
  const set=new Set(d.rows.map(t=>t.id));
  return d.rows.filter(t=>!t.parent||!set.has(t.parent)).flatMap(t=>{
    const expanded=showAll||b.settings.expanded.includes(t.id)||hasFilters();
    return expanded?[t,...d.rows.filter(x=>x.parent===t.id)]:[t];
  });
}
function selectBox(id,label,checked){
  return `<label class="selector"><input type="checkbox" data-select="${id}" aria-label="${esc(label)}" ${checked?'checked':''}></label>`;
}
function taskRow(t,cols,d,b){
  const subs=children(t.id,b),expanded=b.settings.expanded.includes(t.id)||hasFilters();
  const count=t.updates.length;
  return `<div class="trow dataRow ${ui.selected.has(t.id)?'picked':''} ${t.parent?'sub':''}" data-row="${t.id}" draggable="true" role="row">
    <div class="leading">
      ${ib('itemMenu:'+t.id,'more','Item actions','hoverMenu tiny')}
      ${selectBox(t.id,'Select '+t.name,ui.selected.has(t.id))}
      ${t.parent?icon('branch',15):subs.length&&b.settings.by==='group'?btn('expand:'+t.id,expanded?'down':'right',subs.length,'subToggle','aria-label="Toggle subitems"'):'<span class="indent"></span>'}
      ${btn('renameItem:'+t.id,'',esc(t.name),'itemTitle cut',`title="${esc(t.name)}"`)}
      ${ib('detail:'+t.id,'open','Open item','tiny rowOpen')}
      ${btn('updates:'+t.id,count?'chat':'comment',count?`<small>${count}</small>`:'','conversation '+(count?'hasUpdates':''),`aria-label="Updates for ${esc(t.name)}"`)}
    </div>
    ${cols.slice(1).map(k=>`<div class="td">${field(t,k)}</div>`).join('')}
    <div class="td endCell">${ib('itemMenu:'+t.id,'more','More actions','tiny rowOpen')}</div></div>`;
}
function stats(rows,k,d){
  if(!rows.length)return '';
  if(k==='phase'||k==='priority'){
    const dict=k==='phase'?PHASES:PRIORITY;
    return `<span class="battery">${Object.keys(dict).map(phase=>{
      const n=rows.filter(t=>t[k]===phase).length;
      return n?`<span style="flex:${n};background:var(--${phase})" title="${dict[phase]} · ${n} of ${rows.length}"></span>`:'';
    }).join('')}</span>`;
  }
  if(k==='from'){
    const a=iso(Math.min(...rows.map(t=>day(t.from)))),b=iso(Math.max(...rows.map(t=>day(t.to))));
    return `<span class="timelinePill summaryDate" title="${a} to ${b}">${compactSpan(a,b)}</span>`;
  }
  if(k==='duration')return `<span class="sum">${rows.reduce((n,t)=>n+duration(t),0)} days<small>sum</small></span>`;
  return '';
}
function tableView(b,list){
  const s=b.settings,cols=Object.keys(COLUMNS).filter(k=>!s.hidden.includes(k));
  const defaults=$('#surface').clientWidth<1180?{...widths,owner:85,phase:124,priority:109,from:146,duration:92}:widths;
  const dims=cols.map(k=>Math.max(k==='name'?218:78,s.widths[k]||defaults[k]));
  const grid=dims.map((n,i)=>i?n+'px':`minmax(${n}px,1fr)`).join(' ')+' 43px';
  const min=dims.reduce((n,m)=>n+m,43);
  const sections=bucketList(b,list);
  return `<div class="sheets" style="--grid:${grid};min-width:${min}px">
    ${sections.map((d,i)=>{
      const rows=tableRows(d,b),ids=rows.map(t=>t.id);
      return `<section class="sheet ${d.closed?'collapsed':''}" role="table" aria-label="${esc(d.name)}" data-section="${i}" data-group="${d.id||0}" style="--accent:${d.color}">
        <div class="groupLine" ${d.id?`draggable="true" data-group-drag="${d.id}"`:''}>
          ${d.id?ib('groupMenu:'+d.id,'more','Group actions','hoverMenu tiny'):''}
          ${ib('collapse:'+i,d.closed?'right':'down','Toggle group','tiny')}
          ${btn(d.id?'renameGroup:'+d.id:'collapse:'+i,'',esc(d.name),'gName cut')}
          <small>${d.rows.length} ${d.rows.length===1?'item':'items'}</small>
          ${d.id?ib('groupMenu:'+d.id,'more','Group options','tiny faded'):''}
        </div>
        ${d.closed?'':`<div class="gridBlock">
          <div class="trow columnHeads" role="row">
          ${cols.map((k,j)=>`<div class="th ${j?'':'leading'}" role="columnheader">
            ${j?'':selectBox('group-'+i,'Select '+d.name,ids.length&&ids.every(id=>ui.selected.has(id)))}
            ${btn('sortCol:'+k,'',COLUMNS[k]+(s.sort===k?icon(s.desc?'down':'up',13):''),'columnSort')}
            <i class="resize" data-resize="${k}" aria-label="Resize ${COLUMNS[k]}"></i>
          </div>`).join('')}
          <div class="th">${ib('columns','settings','Visible columns','tiny')}</div>
          </div>
          ${rows.map(t=>taskRow(t,cols,d,b)).join('')}
          <div class="quickRow" data-drop-group="${d.id||0}"><div class="quickCell"><span></span><input maxlength="120" aria-label="New item in ${esc(d.name)}" placeholder="+ Add item" data-quick="${i}"></div></div>
        </div>`}
        ${rows.length?`<div class="trow summaryRow"><div></div>${cols.slice(1).map(k=>`<div>${stats(d.rows,k,d)}</div>`).join('')}<span></span></div>`:''}
      </section>`;
    }).join('')}
    ${btn('newGroup','plus','Add new group','outline addGroup')}
  </div>`;
}
function renderBatch(){
  const el=$('#batch');el.hidden=!ui.selected.size||ui.page!=='board'||ui.view!=='table';
  if(!el.hidden)el.innerHTML=`<b>${ui.selected.size}</b> selected
    ${btn('batch:owner','person','Owner') }${btn('batch:phase','check','Status') }${btn('batch:priority','sort','Priority')}
    ${btn('batch:move','move','Move') }${btn('batch:duplicate','copy','Duplicate') }${btn('batch:delete','trash','Delete','danger')}
    ${ib('deselect','close','Clear selection')}`;
}
function kanban(b,list){
  const s=b.settings;
  const sections=s.lanes?b.groups:[null];
  return `<div class="lanes">${sections.map(g=>{
    const rows=g?list.filter(t=>t.group===g.id):list;
    return `<section class="lane">${g?`<h3 style="color:${g.color}">${esc(g.name)} <small>${rows.length}</small></h3>`:''}
    <div class="columns">${Object.entries(PHASES).map(([k,label])=>{
      const pile=rows.filter(t=>t.phase===k);
      return `<div class="stack" data-lane="${g?.id||0}" data-phase="${k}" style="--accent:var(--${k})">
        <div class="stackHeader"><b>${label}</b><span>${pile.length}</span><span class="spacer"></span>${ib('addCard:'+k+':'+(g?.id||0),'plus','Add item to '+label,'tiny')}</div>
        ${pile.map(t=>`<article class="card" draggable="true" data-card="${t.id}" data-do="detail:${t.id}" tabindex="0" aria-label="${esc(t.name)}">
          <div class="cardHead"><b>${t.parent?icon('branch',14):''}${esc(t.name)}</b>${ib('itemMenu:'+t.id,'more','Item actions','tiny')}</div>
          <div class="gTag"><i style="background:${group(t.group).color}"></i>${esc(group(t.group).name)}</div>
          ${s.cardFields.map(key=>`<div class="cardLine"><small>${COLUMNS[key]}</small>${field(t,key,'card')}</div>`).join('')}
          <div class="cardFoot">${btn('updates:'+t.id,t.updates.length?'chat':'comment',String(t.updates.length||''),'tiny')}<span class="spacer"></span>${t.before.length?icon('link',14)+' '+t.before.length:''}${ib('detail:'+t.id,'open','Item details','tiny')}</div>
        </article>`).join('')}
        ${btn('addCard:'+k+':'+(g?.id||0),'plus','Add item','addCard')}
      </div>`;
    }).join('')}</div></section>`;
  }).join('')}</div>`;
}

let chartSpec;
const barMetrics=document.createElement('canvas').getContext('2d');
barMetrics.font='12px "Segoe UI", Arial, sans-serif';
function barCaption(t,len){
  if(len<25)return '';
  return barMetrics.measureText(t.name).width+20<len?esc(t.name):duration(t)+'d';
}
function ganttView(b,list){
  const s=b.settings, start=list.length?Math.min(...list.map(t=>day(t.from))):today();
  const end=list.length?Math.max(...list.map(t=>day(t.to))):start+14;
  const pad=s.scale==='fit'?2:s.scale==='day'?8:s.scale==='week'?21:45;
  let first=start-pad,last=end+pad;
  if(ui.followToday){
    first=Math.min(first,today()-pad);
    last=Math.max(last,today()+pad);
  }
  const count=last-first+1;
  const left=Math.min(s.infoWidth,Math.max(155,Math.floor($('#surface').clientWidth*.48)));
  const available=Math.max(250,$('#surface').clientWidth-left-66);
  const unit=Math.min(90,270000/count,({fit:available/count,day:44,week:16,month:5})[s.scale]*s.zoom);
  const extra=Math.max(0,Math.floor(available/unit-count+1e-5));
  first-=Math.floor(extra/2);last+=Math.ceil(extra/2);
  const width=Math.max(available,Math.round(unit*(last-first+1)));
  const axis=unit>=24?'day':unit>=8?'week':unit>=2?'month':'year';
  const sections=bucketList(b,list);
  const rows=[];
  sections.forEach((d,i)=>{
    rows.push({d,i});
    if(!d.closed)tableRows(d,b,true).forEach(t=>rows.push({d,t}));
  });
  const y=new Map(),rowH=41;
  rows.forEach((r,i)=>{if(r.t)y.set(r.t.id,i*rowH+rowH/2)});
  chartSpec={first,last,unit,left,width,rows,y,rowH,axis};
  const ticks=[],months=[],weekends=[];
  function label(a,z,str,cls=''){
    return `<span class="${cls}" style="left:${(a-first)*unit}px;width:${(z-a)*unit}px">${esc(str)}</span>`;
  }
  for(let n=first;n<=last;){
    const dt=new Date(n*86400000),m=dt.getUTCMonth(),yr=dt.getUTCFullYear(),wd=dt.getUTCDay();
    const monthEnd=Date.UTC(yr,m+1,1)/86400000, yearEnd=Date.UTC(yr+1,0,1)/86400000;
    const z=Math.min(last+1,axis==='day'?n+1:axis==='week'?n+(wd===0?1:8-wd):axis==='month'?monthEnd:yearEnd);
    const str=axis==='day'?dt.getUTCDate():axis==='week'?shortDate(iso(n)):axis==='month'?dt.toLocaleDateString('en-US',{month:'short',timeZone:'UTC'}):yr;
    ticks.push(label(n,z,(z-n)*unit>(axis==='day'?18:axis==='week'?42:32)?str:'',n<=today()&&today()<z?'todayNum':''));
    if(axis==='day'&&(wd===0||wd===6))weekends.push(label(n,z,'','weekend'));
    n=z;
  }
  for(let n=first;n<=last;){
    const dt=new Date(n*86400000), yr=dt.getUTCFullYear();
    const yearAxis=axis==='month'||axis==='year';
    const z=Math.min(last+1,Date.UTC(yr+(yearAxis?1:0),yearAxis?0:dt.getUTCMonth()+1,1)/86400000);
    months.push(label(n,z,(z-n)*unit<(yearAxis?35:62)?'':yearAxis?yr:dt.toLocaleDateString('en-US',{month:(z-n)*unit>148?'long':'short',year:'numeric',timeZone:'UTC'})));
    n=z;
  }
  const gridHeight=rows.length*rowH;
  return `<div class="gTools">
    ${btn('today','pointer','Today','outline')}
    <div class="switcher">${['fit','day','week','month'].map((k,i)=>btn('scale:'+k,'',['Auto fit','Day','Week','Month'][i],s.scale===k?'chosen':'')).join('')}</div>
    ${ib('zoomOut','minus','Zoom out','tiny') }${ib('zoomIn','plus','Zoom in','tiny')}
    <span class="spacer"></span>${btn('schedule','link','Flexible','dim') }${ib('toggleAll','group','Collapse or expand all groups')}
    </div>
    <div id="chart"><div class="chartGrid" style="--left:${left}px;--track:${width}px;--rh:${rowH}px">
      <div class="axes"><div class="axisSide">Item <span class="spacer"></span>Owner<i class="resize" data-resize="gantt"></i></div>
        <div class="axisTrack"><div>${months.join('')}</div><div>${ticks.join('')}</div></div>
      </div>
      <div class="chartRows" style="height:${gridHeight}px">
        <div class="labels">${rows.map(({d,t,i})=>t?`<div class="gLabel${t.parent?' gSubitem':''}" data-gid="${t.id}">${btn('detail:'+t.id,'',(t.parent?'↳ ':'')+esc(t.name),'cut',`title="${esc(t.name)}"`)}${avatar(t.owner,23)}</div>`:`<button data-do="collapse:${i}" class="gLabel gBreak" style="color:${d.color}">${icon(d.closed?'right':'down',16)}<b class="cut">${esc(d.name)}</b><small>${d.rows.length}</small></button>`).join('')}</div>
        <div class="tracks">
          <div class="guides">${ticks.join('')}${weekends.join('')}</div>
          ${today()>=first&&today()<=last?`<span class="todayLine" style="left:${(today()-first+.5)*unit}px"></span>`:''}
          <div id="bars">${chartBars(b)}</div>
        </div>
      </div>
      ${list.length?'':btn('new','plus','Add an item','addGroup outline')}
    </div></div>`;
}
function chartBars(b,changed=[]){
  const {first,unit,width,rows,y,rowH}=chartSpec;
  const lookup=new Map(b.tasks.map(t=>[t.id,t]));
  const x1=t=>(day(t.from)-first)*unit,x2=t=>(day(t.to)+1-first)*unit;
  let connectors='',html='';
  for(const [index,{d,t:old}] of rows.entries()){
    if(!old){
      const ds=d.rows.map(row=>lookup.get(row.id));
      if(ds.length){
        const min=Math.min(...ds.map(x1)),max=Math.max(...ds.map(x2));
        html+=`<div class="groupBar" style="top:${index*rowH+17}px;left:${min}px;width:${max-min}px;background:${d.color}"></div>`;
      }
      continue;
    }
    const t=lookup.get(old.id),start=x1(t),end=x2(t),mid=y.get(t.id),len=end-start;
    const title=t.name+' · '+t.from+' → '+t.to;
    html+=`<button data-bar="${t.id}" data-do="detail:${t.id}" class="bar ${changed.includes(t.id)?'moving':''}" aria-label="${esc(title)}" title="${esc(title)}"
        style="--accent:${d.color};top:${mid-11}px;left:${start+1}px;width:${Math.max(5,len-2)}px">
        <i data-edge="start"></i><span>${barCaption(t,len)}</span><i data-edge="end"></i></button>`;
    for(const p of t.before){
      if(!y.has(p)) continue;
      const a=x2(lookup.get(p))-2,top=y.get(p),x=start+1,sign=mid>top?1:-1;
      const bend=a+7,via=mid-sign*rowH/2;
      const route=(x-a)>20?`M${a} ${top} H${bend} V${mid} H${x-2}`:
        `M${a} ${top} H${bend} V${via} H${x-8} V${mid} H${x-2}`;
      connectors+=`<path data-source="${p}" data-target="${t.id}" d="${route}" marker-end="url(#headArrow)"/>`;
    }
  }
  return `<svg class="arrows" width="${width}" height="${rows.length*rowH}" aria-hidden="true"><defs><marker id="headArrow" markerWidth="5" markerHeight="6" refX="4" refY="3" orient="auto"><path fill="#8793a6" d="M0 0L5 3 0 6Z"/></marker></defs>${connectors}</svg>`+html;
}
function overview(){
  const archived=ui.page==='archive',mine=ui.page==='mine';
  const boards=db.boards.filter(b=>b.archived===archived);
  const title=mine?'My Work':archived?'Archived boards':'Home';
  return `<div class="overviewInner"><div class="titleRow"><h1>${title}</h1><span class="spacer"></span>${!mine?btn('addBoard','plus','New board','blue'):btn('profile','',avatar(db.me)+esc(db.me),'outline')}</div>
    <p class="dim">${mine?'Assigned to '+esc(db.me)+' across your active boards':archived?'Restore a board to return it to your workspace.':'Main workspace · '+boards.length+' active boards'}</p>
    ${mine?boards.map(b=>{
      const rows=b.tasks.filter(t=>t.owner===db.me).sort((a,z)=>a.from.localeCompare(z.from));
      if(!rows.length)return '';
      return `<section class="mine"><h3>${btn('open:'+b.id,'board',esc(b.name))}</h3>
        ${rows.map(t=>`<button class="workLine" data-do="jump:${b.id}:${t.id}"><span class="cut">${esc(t.name)}</span>${labelChip('phase',t.phase)}${timelineLabel(t,b)}${icon('right')}</button>`).join('')}</section>`;
    }).join('')||'<p>No items assigned to you yet.</p>':`<div class="overviewGrid">${boards.map(b=>{
      const complete=b.tasks.filter(t=>t.phase==='done').length;
      return `<article><div class="flex">${icon('board',22)}<span class="spacer"></span>${archived?'':ib('star:'+b.id,'star','Favorite',b.star?'starred':'')}</div>
        ${btn((archived?'restoreBoard:':'open:')+b.id,'',esc(b.name),'boardLink')}
        <p>${complete} of ${b.tasks.length} items done</p>${stats(b.tasks,'phase')}
        <div class="flex">${archived?btn('restoreBoard:'+b.id,'undo','Restore board','outline'):btn('open:'+b.id,'open','Open board','outline')}<span class="spacer"></span>${!archived?ib('boardMenu:'+b.id,'more','Board options'):''}</div>
        </article>`;
    }).join('')||'<p>No archived boards.</p>'}</div>`}
    </div>`;
}

function renderDrawer(){
  const el=$('#drawer'),t=task(ui.detail);
  if(!t){ui.detail=0;el.hidden=true;return}
  const draft=ui.drafts.get(db.active+'/'+t.id)||'';
  el.hidden=false;
  const tab=ui.detailTab;
  const notes=tab==='Updates'?t.updates:t.log;
  const g=group(t.group);
  el.innerHTML=`<div class="drawerHead">
    <div class="flex">${ib('closeDetail','close','Close details')}<span class="cut">${esc(getBoard().name)}</span>${icon('right',14)}<span class="cut" style="color:${g.color}">${esc(g.name)}</span><span class="spacer"></span>${ib('itemMenu:'+t.id,'more','Item menu')}</div>
    ${btn('renameItem:'+t.id,'',esc(t.name),'drawerTitle')}
    <div class="tabs">${['Details','Updates','Activity Log'].map(k=>btn('detailTab:'+k,'',k+(k==='Updates'&&t.updates.length?' ('+t.updates.length+')':''),tab===k?'chosen':'')).join('')}</div>
    </div><div class="drawerBody">
    ${tab==='Details'?`<div class="props">
      ${Object.entries(COLUMNS).slice(1).map(([k,name],i)=>`<div class="prop"><span>${icon(['person','check','sort','calendar','clock','link'][i])}${name}</span>${field(t,k,'detail')}</div>`).join('')}
      <div class="prop"><span>${icon('group')}Group</span>${btn('moveItem:'+t.id,'',esc(g.name)+icon('down',14),'cut')}</div>
      </div>
      <div class="detailTools">${btn('manual:'+t.id,'eye','Preview reschedule','outline') }${btn('shift:'+t.id,'move','Move +2 days','outline')}</div>
      ${!t.parent?`<h3>Subitems</h3>${children(t.id).map(c=>btn('detail:'+c.id,'branch',`<span class="cut">${esc(c.name)}</span>${labelChip('phase',c.phase)}`,'subLink')).join('')}
        ${btn('sub:'+t.id,'plus','Add subitem','dim')}`:btn('detail:'+t.parent,'branch',esc(task(t.parent).name),'outline')}
      <h3>Related items</h3>${getBoard().tasks.filter(x=>x.before.includes(t.id)||t.before.includes(x.id)).map(x=>btn('detail:'+x.id,'link',`<span class="cut">${esc(x.name)}</span><small>${x.before.includes(t.id)?'Dependent':'Predecessor'}</small>`,'subLink')).join('')||'<p class="dim">No linked items yet.</p>'}
    `:`${tab==='Updates'?`<div class="composer"><textarea id="updateText" data-task="${t.id}" maxlength="4000" placeholder="Write an update…" aria-label="Write an update">${esc(draft)}</textarea>
      <div class="flex"><span class="dim">Only on this device</span><span class="spacer"></span>${btn('post:'+t.id,'','Update','blue')}</div></div>`:''}
      ${notes.length?notes.map(n=>`<div class="note"><div class="flex">${avatar(n.who,31)}<b>${esc(n.who)}</b><span class="spacer"></span><small>${stamp(n.at)}</small></div><p>${esc(n.body)}</p></div>`).join(''):'<p class="dim">No entries yet.</p>'}`}</div>`;
}
function impactHTML(plan,focus){
  const {b,dates,old}=plan;
  const main=task(focus,b), moved=dates.filter(t=>t.id!==focus),kept=b.tasks.filter(t=>t.id!==focus&&!dates.includes(t));
  const end=rows=>iso(Math.max(...rows.map(t=>day(t.to))));
  const oldEnd=end([...old.values()]),newEnd=end(b.tasks);
  const dateRow=t=>{
    const prior=old.get(t.id);
    const diff=day(t.from)-day(prior.from),changed=dates.includes(t);
    return `<div class="impactRow ${changed?'affected':''}"><div><b>${esc(t.name)}</b><small>${t.id===focus?'Selected item':changed?'Moved '+(diff>0?'+':'')+diff+'d':'Unchanged'} · ${duration(t)}d</small></div><span>${changed?span(prior.from,prior.to)+' → ':''}${span(t.from,t.to)}</span></div>`;
  };
  return `<div class="impact"><div class="flex"><b>Schedule impact</b><span class="spacer"></span><span class="modeTag">Flexible</span></div>
    <p>${moved.length} dependent ${moved.length===1?'item moves':'items move'} · ${kept.length} unchanged</p>
    ${main?dateRow(main):''}${moved.map(dateRow).join('')}
    <div class="impactRow"><b>Project end</b><span>${oldEnd===newEnd?newEnd+' (unchanged)':oldEnd+' → '+newEnd}</span></div>
    ${kept.length?`<details ${kept.length<=6?'open':''}><summary>Unchanged items (${kept.length})</summary>${kept.map(dateRow).join('')}</details>`:''}</div>`;
}
