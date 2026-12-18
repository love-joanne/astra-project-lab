'use strict';
const pop=$('#popup'),overlay=$('#overlay'),modal=$('#dialog'),toast=$('#toast');
let dialogSubmit=null, liveDraft=null, onPopClose=null, activeAnchor=null;
function closePop(){
  pop.hidden=true;pop.innerHTML='';activeAnchor=null;
  if(onPopClose){const fn=onPopClose;onPopClose=null;fn()}
}
function closeDialog(){
  overlay.hidden=true;modal.innerHTML='';dialogSubmit=null;liveDraft=null;
}
function place(anchor,body,width=238){
  closePop();
  activeAnchor=anchor;
  const r=anchor.getBoundingClientRect();
  pop.innerHTML=body;
  pop.style.width=Math.min(innerWidth-16,width)+'px';pop.hidden=false;
  const h=pop.offsetHeight,w=pop.offsetWidth;
  const y=innerHeight-r.bottom>h+12?r.bottom+5:r.top>h+10?r.top-h-5:Math.max(8,innerHeight-h-8);
  pop.style.left=Math.max(8,Math.min(innerWidth-w-10,r.left))+'px';
  pop.style.top=y+'px';
}
const option=(act,ico,label,chosen=false,cls='')=>btn(act,ico,`<span class="cut">${esc(label)}</span>${chosen?icon('check',15):''}`,'option '+cls);
const sep='<hr>';
const heading=t=>`<div class="menuHead">${esc(t)}</div>`;
function dialog(title,html,confirm='',fn=null,wide=false,danger=false){
  closePop();closeDialog();toast.hidden=true;
  modal.className=wide?'large':'';
  modal.innerHTML=`<div class="modalHead"><h2 id="dialogTitle">${esc(title)}</h2><span class="spacer"></span>${ib('cancel','close','Close')}</div>
    <div class="modalBody">${html}<div id="error" role="alert"></div></div>
    ${confirm?`<div class="modalFoot">${btn('cancel','','Cancel') }${btn('submit','',esc(confirm),danger?'red':'blue','id="submit"')}</div>`:''}`;
  overlay.hidden=false;dialogSubmit=fn;
  const input=$('input:not([type=checkbox]),textarea',modal);if(input){input.focus();if(input.type==='text')input.select()}
  else $('.modalHead button',modal).focus();
}
function submit(){
  if(!dialogSubmit||$('#submit')?.disabled)return;
  try{
    const fn=dialogSubmit;
    const result=fn();
    if(result!==false&&dialogSubmit===fn)closeDialog();
  }catch(e){$('#error').textContent=e.message}
}
function textDialog(title,label,value,button,fn,max=120){
  dialog(title,`<label class="inputLine">${esc(label)}<input type="text" id="textValue" maxlength="${max}" value="${esc(value)}"></label>`,button,()=>{
    const v=$('#textValue').value.trim();expect(v,'Enter a value.');return fn(v);
  });
}
function ask(title,desc,label,fn,danger=false){dialog(title,`<p>${esc(desc)}</p>`,label,fn,false,danger)}
const optionsFrom=(list,value)=>list.map(v=>opt(v,v,value)).join('');
function groupOptions(value,b=getBoard()){return b.groups.map(g=>opt(g.id,g.name,value)).join('')}
function openDetail(id,tab='Details'){
  ui.detail=id;ui.detailTab=tab;renderDrawer();
}
function searchDialog(){
  dialog('Search everything',`<input id="globalQuery" type="search" placeholder="Find boards or items" aria-label="Search everything"><div id="globalList"></div>`,'',null,true);
  findAll();
}
function findAll(){
  const q=$('#globalQuery').value.toLowerCase().trim();
  $('#globalList').innerHTML=db.boards.filter(b=>!b.archived).map(b=>{
    const rows=b.tasks.filter(t=>t.name.toLowerCase().includes(q)||t.owner.toLowerCase().includes(q));
    if(!rows.length&&!b.name.toLowerCase().includes(q))return '';
    return option('open:'+b.id,'board',b.name,false,'bold')+rows.map(t=>btn('jump:'+b.id+':'+t.id,'right',`<span class="cut">${esc(t.name)}</span>${avatar(t.owner,23)}`,'option')).join('');
  }).join('')||'<p class="dim">Nothing found.</p>';
}
function showBoardMenu(el,id){
  const b=db.boards.find(b=>b.id===id);
  if(!b)return;
  place(el,heading(b.name)+option('renameBoard:'+id,'edit','Rename board')+option('star:'+id,'star',b.star?'Remove from favorites':'Add to favorites')+
    option('copyBoard:'+id,'copy','Duplicate board')+option('exportBoard:'+id,'export','Export board (.json)')+
    sep+option('archiveBoard:'+id,'archive','Archive board',false,'danger'));
}
function boardOps(act,id){
  const b=db.boards.find(b=>b.id===id);
  if(act==='addBoard'||act==='copyBoard'){
    textDialog(act==='addBoard'?'New board':'Duplicate board','Board name',b?b.name+' copy':'','Create board',name=>{
      const n=nextID(db.boards);
      const fresh=b?{...copy(b),id:n,name,star:false}:board(n,name);
      return transaction(()=>{db.boards.push(fresh);db.active=n;ui.view=fresh.settings.defaultView;ui.page='board';ui.sidebar=false},'Board created',{reset:true,scroll:false});
    });
  }else if(act==='star')transaction(()=>{b.star=!b.star},b.star?'Removed from favorites':'Added to favorites');
  else if(act==='renameBoard')textDialog('Rename board','Board name',b.name,'Save',name=>transaction(()=>{b.name=name},'Board renamed'));
  else if(act==='archiveBoard'){
    ask('Archive board?','“'+b.name+'” will move to Archived boards. You can restore it at any time.','Archive',()=>{
      return transaction(()=>{
        b.archived=true;
        if(db.active===id){db.active=db.boards.find(n=>!n.archived)?.id||0;ui.page='home'}
      },'Board archived',{reset:true});
    });
  }else if(act==='restoreBoard')transaction(()=>{b.archived=false;db.active=id;ui.view=b.settings.defaultView;ui.page='board'},'Board restored',{reset:true});
}
function filterPanel(el){
  const s=settings();
  place(el,heading('Filter items')+
    `<div class="filterBox"><label>Status<select data-filter="phase">${opt('','All statuses','')+opts(PHASES,s.phase)}</select></label>
    <label>Priority<select data-filter="priority">${opt('','All priorities','')+opts(PRIORITY,s.priority)}</select></label>
    <label>Group<select data-filter="group">${opt(0,'All groups',0)+groupOptions(s.group)}</select></label>
    <label>Owner<select data-filter="person">${opt('','Everyone','')+optionsFrom(peopleUsed(getBoard()),s.person)}</select></label></div>`+
    sep+option('clear','close','Clear filters & sort'),265);
}
function prefMenu(el,act){
  const s=settings(),kan=ui.view==='kanban';
  if(act==='filter')filterPanel(el);
  if(act==='person')place(el,heading('Filter by owner')+option('who:-1','people','Everyone',!s.person)+peopleUsed(getBoard()).map((p,i)=>
    btn('who:'+i,'',avatar(p,24)+`<span class="cut">${esc(p)}</span>`+(s.person===p?icon('check'):''),'option')).join(''));
  if(act==='sort')place(el,heading('Sort by')+option('sortCol:none','close','Manual order',!s.sort)+Object.entries(COLUMNS).map(([k,label])=>option('sortCol:'+k,s.sort===k&&s.desc?'down':'up',label,s.sort===k)).join('')+sep+option('direction','sort',s.desc?'Switch to ascending':'Switch to descending'));
  if(act==='groupBy')place(el,kan?heading('Divide cards by')+option('lanes:off','kanban','No swimlanes',!s.lanes)+option('lanes:on','group','Board groups',s.lanes):
    heading('Group items by')+Object.entries({group:'Board groups',phase:'Status',owner:'Owner',priority:'Priority'}).map(([k,l])=>option('bucket:'+k,'group',l,s.by===k)).join(''));
  if(act==='columns')place(el,heading(kan?'Fields shown on cards':'Visible columns')+
    Object.entries(COLUMNS).slice(1).map(([k,l])=>`<label class="option"><input type="checkbox" data-visible="${k}" ${(kan?s.cardFields.includes(k):!s.hidden.includes(k))?'checked':''}>${l}</label>`).join('')+sep+option('resetColumns','refresh','Restore defaults'));
  if(act==='viewOptions')place(el,heading('Default view for this board')+VIEWS.map(k=>option('default:'+k,k,tabs[k],s.defaultView===k)).join(''));
}
function groupDialog(g){
  dialog(g?'Edit group':'New group',`<label class="inputLine">Group name<input type="text" id="groupName" maxlength="120" value="${esc(g?.name||'')}"></label>
    <div class="swatches">${COLORS.map((c,i)=>`<label style="--swatch:${c}"><input name="color" aria-label="Color ${i+1}" value="${c}" type="radio" ${(g?.color||COLORS[getBoard().groups.length%COLORS.length])===c?'checked':''}>${icon('check')}</label>`).join('')}</div>`,
    g?'Save':'Add group',()=>{
      const name=$('#groupName').value.trim(),color=$('input[name=color]:checked').value;
      expect(name,'Enter a group name.');
      const ok=changeBoard(b=>{
        if(g)Object.assign(group(g.id,b),{name,color});
        else{b.groups.push({id:nextID(b.groups),name,color});Object.assign(b.settings,clearPrefs,{by:'group'})}
      },g?'Group updated':'Group created');
      if(ok&&!g)$('#surface').scrollTop=$('#surface').scrollHeight;
      return ok;
    });
}
function requestedDefaults(id=0,k='',bucket=null){
  const b=getBoard(),s=b.settings;
  const defaults={group:id||s.group||b.groups[0].id,owner:s.person||db.me,priority:s.priority||'medium',phase:k||s.phase||'queued'};
  if(bucket)defaults[s.by]=bucket.key;
  return defaults;
}
function insertItem(name,values,parent=0){
  const id=nextID(getBoard().tasks),t=Object.assign(item(id,values.group,name),values,{parent});
  const ok=changeBoard(b=>{
    b.tasks.push(t);
    if(parent&&!b.settings.expanded.includes(parent))b.settings.expanded.push(parent);
    if(!matches(t,b.settings))Object.assign(b.settings,clearPrefs);
    b.settings.collapsed=b.settings.collapsed.filter(x=>x!==b.settings.by+'-'+t[b.settings.by]);
  },parent?'Subitem added':'Item added');
  if(ok&&ui.view==='table')$('[data-row="'+id+'"]')?.scrollIntoView({block:'nearest'});
  return ok;
}
function newItem(values,parent=0){
  const date=iso(today());
  dialog(parent?'New subitem':'New item',`<label class="inputLine">Item name<input type="text" maxlength="120" placeholder="What needs to be done?" id="newName"></label>
    <div class="formGrid">
    <label class="inputLine">Group<select id="newGroup" ${parent?'disabled':''}>${groupOptions(values.group)}</select></label>
    <label class="inputLine">Owner<select id="newOwner">${optionsFrom(members(),values.owner)}</select></label>
    <label class="inputLine">Status<select id="newPhase">${opts(PHASES,values.phase)}</select></label>
    <label class="inputLine">Priority<select id="newPriority">${opts(PRIORITY,values.priority)}</select></label>
    ${dateInputs(date,date)}</div>`,'Create item',()=>{
      const name=$('#newName').value.trim();expect(name,'Enter an item name.');
      const from=$('#from').value,to=$('#to').value;
      expect(validDate(from)&&validDate(to)&&to>=from,'Choose a valid date range.');
      return insertItem(name,{group:+$('#newGroup').value,owner:$('#newOwner').value,phase:$('#newPhase').value,priority:$('#newPriority').value,from,to},parent);
    });
}

function itemMenu(el,t){
  place(el,heading(t.name)+option('detail:'+t.id,'open','Open item')+option('renameItem:'+t.id,'edit','Rename')+
    (!t.parent?option('sub:'+t.id,'branch','Add subitem'):'')+option('manual:'+t.id,'eye','Preview reschedule')+
    sep+option('moveItem:'+t.id,'move','Move to group')+option('duplicate:'+t.id,'copy','Duplicate')+option('delete:'+t.id,'trash','Delete',false,'danger'));
}
function editValue(ids,key,value){
  const ok=changeBoard(b=>{for(const id of ids)task(id,b)[key]=value},COLUMNS[key]+' updated');
  if(ok){ui.selected.clear();renderBody()}
  return ok;
}
function valueMenu(el,ids,key){
  const current=ids.length===1?task(ids[0])[key]:null;
  const choices=key==='owner'?members():Object.keys(key==='phase'?PHASES:PRIORITY);
  const base=ids.length===1?String(ids[0]):'batch';
  place(el,heading('Set '+COLUMNS[key].toLowerCase())+choices.map((v,i)=>btn('choose:'+base+':'+key+':'+i,'',
    (key==='owner'?avatar(v,24)+`<span class="cut">${esc(v)}</span>`:labelChip(key,v))+(current===v?icon('check'):''),'option')).join('')+
    (key==='owner'?sep+option('newOwner:'+base,'plus','Add local person'):''),key==='owner'?236:200);
}
function bulk(act,ids){
  const b=getBoard(),targets=new Set(ids);
  for(const t of b.tasks)if(targets.has(t.parent))targets.add(t.id);
  const n=targets.size;
  function apply(fn,msg){
    const ok=changeBoard(fn,msg);
    if(ok){ui.selected.clear();renderBody()}return ok;
  }
  if(act==='move'){
    dialog('Move '+n+' '+(n===1?'item':'items'),`<label class="inputLine">Destination group<select id="destination">${groupOptions(task(ids[0]).group)}</select></label>
      <p class="dim">Subitems move with their parent. Moving a subitem alone to another group makes it a top-level item.</p>`,'Move',()=>{
      const dest=+$('#destination').value;
      return apply(next=>{for(const t of next.tasks)if(targets.has(t.id)){
        if(t.parent&&!targets.has(t.parent)&&dest!==t.group)t.parent=0;
        t.group=dest;
      }},'Moved to '+group(dest).name);
    });
  }else if(act==='delete')ask('Delete '+n+' '+(n===1?'item?':'items?'),'Included subitems will also be deleted. Links to these items will be removed.','Delete',()=>{
    return apply(next=>{
      next.tasks=next.tasks.filter(t=>!targets.has(t.id));
      for(const t of next.tasks)t.before=t.before.filter(id=>!targets.has(id));
    },'Deleted '+n+' items');
  },true);
  else if(act==='duplicate')apply(next=>{
    const additions=next.tasks.filter(t=>targets.has(t.id)).map(copy),map=new Map();
    for(const t of additions){
      const id=nextID(next.tasks);map.set(t.id,id);t.id=id;t.name=t.name.slice(0,113)+' (copy)';
      t.log=[];t.updates=[];next.tasks.push(t);
    }
    for(const t of additions){
      if(map.has(t.parent))t.parent=map.get(t.parent);
      t.before=t.before.map(n=>map.get(n)||n);
    }
  },'Duplicated '+n+' items');
}
function dateInputs(from,to){
  return `<label class="inputLine">Start date<input id="from" type="date" min="2000-01-01" max="2100-12-31" value="${from}"></label>
    <label class="inputLine">End date<input id="to" type="date" min="2000-01-01" max="2100-12-31" value="${to}"></label>`;
}
function movedPlan(id,delta,edge=''){
  return stage(b=>{
    const t=task(id,b);
    if(edge!=='end')t.from=iso(day(t.from)+delta);
    if(edge!=='start')t.to=iso(day(t.to)+delta);
  });
}
function scheduleDialog(t,mode){
  const deps=mode==='before';
  const choices=getBoard().tasks.filter(x=>x.id!==t.id);
  dialog(deps?'Dependencies':mode==='manual'?'Preview reschedule':'Edit timeline',
    `<div class="focusName">${esc(t.name)}</div>
    ${deps?`<div class="dependencyList">${choices.map(x=>`<label><input type="checkbox" name="pre" value="${x.id}" ${t.before.includes(x.id)?'checked':''}><span class="cut">${esc(x.name)}</span><small>${shortDate(x.to)}</small></label>`).join('')||'Add more items to create a dependency.'}</div>`:
    `<div class="formGrid">${dateInputs(t.from,t.to)}</div>
      <div class="nudges">${btn('nudge:-1','left','1 day','outline') }${btn('nudge:1','right','1 day','outline') }${btn('nudge:2','right','2 days','outline')}
        <span class="spacer"></span><label>Duration <input type="number" id="days" min="1" max="36890" value="${duration(t)}"> days</label></div>`}
    <div id="impact"></div>`,deps?'Apply dependencies':'Apply dates',()=>{
      if(liveDraft?.plan)return commitStage(liveDraft.plan,deps?'Dependencies updated':'Timeline updated',t.id);
      return false;
    },true);
  liveDraft={id:t.id,deps,plan:null};refreshImpact();
}
function refreshImpact(){
  if(!liveDraft)return;
  const {id,deps}=liveDraft;
  try{
    const plan=stage(b=>{
      const target=task(id,b);
      if(deps)target.before=$$('input[name=pre]:checked',modal).map(el=>+el.value);
      else{target.from=$('#from').value;target.to=$('#to').value}
    });
    liveDraft.plan=plan;
    const selfShift=plan.shifts.find(s=>s.task.id===id);
    $('#impact').innerHTML=(selfShift?`<p class="warn">The latest predecessor sets the earliest start to ${selfShift.task.from}.</p>`:'')+impactHTML(plan,id);
    $('#error').textContent='';$('#submit').disabled=false;
    if(!deps&&document.activeElement!==$('#days'))$('#days').value=duration(task(id,plan.b));
  }catch(e){
    liveDraft.plan=null;$('#impact').innerHTML='';$('#error').textContent=e.message;$('#submit').disabled=true;
  }
}
function nudge(delta){
  const f=$('#from'),t=$('#to');
  if(!validDate(f.value)||!validDate(t.value))return;
  const a=iso(day(f.value)+delta),z=iso(day(t.value)+delta);
  if(!validDate(a)||!validDate(z)){
    liveDraft.plan=null;$('#impact').innerHTML='';$('#submit').disabled=true;
    $('#error').textContent='This change exceeds the supported date range.';return;
  }
  f.value=a;t.value=z;refreshImpact();
}
function backupMenu(el){
  const b=getBoard();
  place(el,heading('Backups')+option('exportAll','export','Export workspace')+
    (b?option('exportBoard:'+b.id,'board','Export current board'):'')+option('import','import','Import JSON…')+
    sep+option('storage','archive','Storage information'),262);
}
function download(data,name){
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='Astra-'+name.replace(/[^\p{L}\p{N}_-]+/gu,'-')+'-'+iso(today())+'.json';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
$('#file').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    expect(file.size<=20*1024*1024,'The maximum backup size is 20 MB.');
    const doc=decode((await file.text()).replace(/^\uFEFF/,''));
    if(doc.single){
      const b=doc.single;
      ask('Import a board?',b.name+' · '+b.tasks.length+' items. A separate board will be added. Existing boards will not change.','Import board',()=>{
        return transaction(()=>{b.id=nextID(db.boards);b.archived=false;db.boards.push(b);db.active=b.id;ui.page='board';ui.view=b.settings.defaultView},'Board imported',{reset:true,scroll:false});
      });
    }else{
      ask('Restore workspace?',doc.boards.length+' boards. This replaces the entire current workspace, including archived boards. Export your current workspace first if needed.','Restore workspace',()=>{
        return transaction(()=>{db=doc;ui.page=getBoard()?'board':'home';ui.view=getBoard()?.settings.defaultView||'table'},'Workspace restored',{reset:true,scroll:false,restore:true});
      },true);
    }
  }catch(e){dialog('Could not import',`<p>${esc(e instanceof SyntaxError?'Invalid JSON file.':e.message)}</p><p>Your current workspace is unchanged.</p>`)}
};

function preferredPreview(b){
  const linked=new Set(b.tasks.flatMap(t=>t.before));
  return (b.tasks.find(t=>t.phase!=='done'&&linked.has(t.id))||b.tasks.find(t=>linked.has(t.id))||b.tasks[0])?.id;
}
function dispatch(el){
  const [act,x,y,z]=el.dataset.do.split(':'),id=Number(x),b=getBoard(),s=b?.settings;
  const ids=x==='batch'?[...ui.selected]:[id];
  const sections=()=>bucketList(b,visible(b));
  if(el===activeAnchor&&!pop.hidden){closePop();return}
  closePop();
  switch(act){
    case 'dismiss':toast.hidden=true;break;
    case 'undo':undo();break;
    case 'sidebar':if(innerWidth<950)ui.sidebar=!ui.sidebar;else ui.narrow=!ui.narrow;render();break;
    case 'fold':ui.hiddenSections=toggle(ui.hiddenSections,x);renderSide();break;
    case 'home':case 'mine':case 'archive':resetFocus();ui.sidebar=false;ui.page=act;render(false);break;
    case 'open':selectBoard(id);break;
    case 'jump':selectBoard(id);openDetail(+y);break;
    case 'global':searchDialog();break;
    case 'profile':place(el,heading('Local profile')+members().map((p,i)=>btn('as:'+i,'',avatar(p)+`<span class="cut">${esc(p)}</span>`+(p===db.me?icon('check'):''),'option')).join('')+sep+option('mine','work','My Work'));break;
    case 'as':db.me=members()[id];persist();render();break;
    case 'backup':backupMenu(el);break;
    case 'exportAll':download(db,'Workspace');break;
    case 'exportBoard':{
      const board=db.boards.find(v=>v.id===id);
      download({format:'astra.project',version:3,board},board.name);break;
    }
    case 'import':$('#file').click();break;
    case 'storage':dialog('Local storage',`<p>${conflict?'Another tab updated this workspace. Saving is paused to protect the other changes. Export this copy before reloading.':corrupt?'The existing save could not be read. Saving is paused. Your original data has not been overwritten.':unavailable?'Storage is unavailable or full. Changes are in memory only. Export before closing this page.':'Saved in this browser on this device. Moving this folder or clearing browser data can remove access to your saved workspace.'}</p>
      <div class="flex">${btn('exportAll','export','Export workspace','blue') }${conflict?btn('reload','refresh','Reload saved version','outline'):''}</div>`);break;
    case 'reload':ask('Reload saved version?','Unsaved changes in this tab will be lost.','Reload',()=>location.reload(),true);break;
    case 'help':dialog('Astra · Quick guide',`<div class="help"><p><b>⌘ / Ctrl + K</b> &nbsp; Search across boards</p><p><b>⌘ / Ctrl + Z</b> &nbsp; Undo the last change</p><p><b>Esc</b> &nbsp; Close menus or cancel a drag</p><hr>
      <p>Click an item name to edit it. Select the speech bubble for updates, or double-click a row to open details.</p>
      <p>Drag rows and groups in manual order. In Kanban, drop a card in another column to change status. In Gantt, drag a bar or either edge to reschedule.</p>
      <p>All people and projects are local examples. Switch profiles using the avatar. Export backups from the archive icon in the top bar.</p></div>`);break;
    case 'people':place(el,heading('Board members')+peopleUsed(b).map(p=>`<div class="option">${avatar(p)}<span class="cut">${esc(p)}</span><small>${b.tasks.filter(t=>t.owner===p).length}</small></div>`).join('')+(b.tasks.length?'':'<p class="dim">No owners yet</p>'));break;
    case 'boardMenu':showBoardMenu(el,id);break;
    case 'star':case 'addBoard':case 'copyBoard':case 'archiveBoard':case 'restoreBoard':case 'renameBoard':boardOps(act,id);break;
    case 'view':ui.followToday=false;ui.view=x;ui.selected.clear();ui.detail=0;render(false);break;
    case 'wide':ui.wide=!ui.wide;render(false);break;
    case 'person':case 'filter':case 'sort':case 'groupBy':case 'columns':case 'viewOptions':prefMenu(el,act);break;
    case 'who':updatePrefs({person:peopleUsed(b)[id]||''});break;
    case 'sortCol':updatePrefs({sort:x==='none'?'':x,desc:s.sort===x?!s.desc:false});break;
    case 'direction':updatePrefs({sort:s.sort||'name',desc:!s.desc});break;
    case 'lanes':updatePrefs({lanes:x==='on'});break;
    case 'bucket':updatePrefs({by:x});break;
    case 'default':updatePrefs({defaultView:x});notify(tabs[x]+' is now the default view');break;
    case 'clearSearch':updatePrefs({query:''});break;
    case 'clear':updatePrefs({...clearPrefs,sort:'',desc:false});break;
    case 'resetColumns':updatePrefs(ui.view==='kanban'?{cardFields:prefs().cardFields}:{hidden:[],widths:{}});break;
    case 'new':newItem(requestedDefaults());break;
    case 'addCard':newItem(requestedDefaults(+y,x));break;
    case 'sub':newItem(requestedDefaults(task(id).group),id);break;
    case 'addOptions':place(el,option('new','plus','New item')+option('newGroup','group','New group')+option('import','import','Import JSON'));break;
    case 'newGroup':groupDialog();break;
    case 'renameGroup':groupDialog(group(id));break;
    case 'groupMenu':place(el,option('renameGroup:'+id,'edit','Name & color')+option('addIn:'+id,'plus','Add item')+
      option('reorder:'+id+':-1','up','Move up')+option('reorder:'+id+':1','down','Move down')+
      (b.groups.length>1&&!b.tasks.some(t=>t.group===id)?sep+option('removeGroup:'+id,'trash','Delete empty group',false,'danger'):''));break;
    case 'reorder':{
      const i=b.groups.findIndex(g=>g.id===id),j=i+Number(y);
      if(!b.groups[j])return notify('Already at the edge of the board');
      changeBoard(d=>d.groups.splice(j,0,...d.groups.splice(i,1)),'Group moved');break;
    }
    case 'removeGroup':changeBoard(d=>{d.groups=d.groups.filter(g=>g.id!==id)},'Group deleted');break;
    case 'addIn':newItem(requestedDefaults(id));break;
    case 'collapse':updatePrefs({collapsed:toggle(s.collapsed,sections()[id].token)});break;
    case 'expand':if(hasFilters())return notify('Subitems stay visible while filtering');updatePrefs({expanded:toggle(s.expanded,id)});break;
    case 'itemMenu':itemMenu(el,task(id));break;
    case 'detail':case 'updates':openDetail(id,act==='updates'?'Updates':'Details');break;
    case 'closeDetail':ui.detail=0;renderDrawer();break;
    case 'detailTab':ui.detailTab=x;renderDrawer();break;
    case 'post':{
      const area=$('#updateText'),text=area.value.trim();
      if(!text)return notify('Write an update first');
      const posted=changeBoard(d=>{const t=task(id,d);expect(t.updates.length<1000,'Update limit reached.');t.updates.unshift(entry(text));log(t,'Posted an update')},'Update posted');
      if(posted){ui.drafts.delete(db.active+'/'+id);renderDrawer()}
      break;
    }
    case 'renameItem':
      if(el.isConnected)startRename(el,id);
      else textDialog('Rename item','Item name',task(id).name,'Save',name=>changeBoard(d=>{task(id,d).name=name},'Item renamed'));
      break;
    case 'moveItem':bulk('move',[id]);break;
    case 'duplicate':case 'delete':bulk(act,[id]);break;
    case 'deselect':ui.selected.clear();renderBody();break;
    case 'batch':if(['phase','priority','owner'].includes(x))valueMenu(el,[...ui.selected],x);else bulk(x,[...ui.selected]);break;
    case 'field':if(['phase','priority','owner'].includes(y))valueMenu(el,[id],y);else scheduleDialog(task(id),y);break;
    case 'choose':editValue(ids,y,(y==='owner'?members():Object.keys(y==='phase'?PHASES:PRIORITY))[+z]);break;
    case 'newOwner':textDialog('Add a local person','Display name','','Assign',name=>editValue(ids,'owner',name),64);break;
    case 'manual':scheduleDialog(task(id),'manual');break;
    case 'shift':commitStage(movedPlan(id,2),'Timeline updated',id);break;
    case 'nudge':nudge(id);break;
    case 'lastImpact':if(ui.preview)dialog('Reschedule details',impactHTML(ui.preview,ui.preview.focus),'Undo change',()=>undo(),true);break;
    case 'schedule':{
      const initial=preferredPreview(b);
      dialog('Dependencies',`<span class="modeTag">Flexible · Finish to start</span>
      <p>The earliest start is one calendar day after the last predecessor finishes. Existing gaps absorb delays. Overlapping items move forward and keep their duration. Moving an item earlier won’t pull later items back.</p>
      <p>Drag a bar to see the effect before releasing it. You can undo the entire change.</p>
      ${b.tasks.length?`<label class="inputLine">Preview an item<select id="previewTask">${b.tasks.map(t=>opt(t.id,t.name,initial)).join('')}</select></label>`:''}`,b.tasks.length?'Open preview':'',()=>scheduleDialog(task(+$('#previewTask').value),'manual'));break;
    }
    case 'scale':ui.followToday=false;updatePrefs({scale:x,zoom:1});$('#chart').scrollLeft=0;break;
    case 'zoomIn':case 'zoomOut':{
      const factor=act==='zoomIn'?1.35:1/1.35;
      const base={day:44,week:16,month:5};
      const target=chartSpec.unit*factor;
      const scale=target<8?'month':target<24?'week':'day';
      const g=$('#chart'),center=chartSpec.first+(g.scrollLeft+(g.clientWidth-chartSpec.left)/2)/chartSpec.unit;
      updatePrefs({scale,zoom:Math.max(.25,Math.min(4,target/base[scale]))});
      const updated=$('#chart');
      updated.scrollLeft=(center-chartSpec.first)*chartSpec.unit-(updated.clientWidth-chartSpec.left)/2;
      break;
    }
    case 'today':{
      if(today()<chartSpec.first||today()>chartSpec.last){ui.followToday=true;renderBody()}
      const g=$('#chart');
      g.scrollLeft=(today()-chartSpec.first+.5)*chartSpec.unit-(g.clientWidth-chartSpec.left)/2;break;
    }
    case 'toggleAll':updatePrefs({collapsed:sections().every(q=>q.closed)?[]:sections().map(q=>q.token)});break;
    case 'cancel':closeDialog();break;
    case 'submit':submit();break;
  }
}
// Replacing a focused button between pointerdown and click swallows the click.
function refreshAfterRename(id,next){
  const t=task(id);
  if(!$('#top').contains(next))renderTop();
  if(!$('#drawer').contains(next))renderDrawer();
  else if(ui.detail===id)$('.drawerTitle').textContent=t.name;
  if(!$('#surface').contains(next)&&!$('#batch').contains(next)){renderBody();return}
  const row=$('[data-row="'+id+'"]');
  if(row){
    const title=$('.itemTitle',row);
    title.textContent=title.title=t.name;
    $('[data-select]',row).setAttribute('aria-label','Select '+t.name);
    $('.conversation',row).setAttribute('aria-label','Updates for '+t.name);
    for(const el of $$('.cellValue',row)){
      const key=el.dataset.do.split(':')[2];
      el.setAttribute('aria-label',COLUMNS[key]+' · '+t.name);
    }
  }
  for(const el of $$('#surface .cellValue.before')){
    const links=task(+el.dataset.do.split(':')[1]).before;
    if(links.includes(id)){
      el.title=links.map(n=>task(n).name).join(', ');
      if(links[0]===id)$('.depChip .cut',el).textContent=t.name;
    }
  }
  const card=$('[data-card="'+id+'"]');
  if(card){
    card.setAttribute('aria-label',t.name);
    $('.cardHead b',card).innerHTML=(t.parent?icon('branch',14):'')+esc(t.name);
  }
  const label=$('[data-gid="'+id+'"] button');
  if(label){
    label.title=t.name;label.textContent=(t.parent?'↳ ':'')+t.name;
    $('#bars').innerHTML=chartBars(getBoard());
  }
}
function startRename(el,id){
  const original=task(id).name;
  const input=document.createElement('input');
  input.className='inlineName';input.maxLength=120;input.value=original;
  const finish=(save,next)=>{
    if(!input.isConnected)return;
    input.onblur=null;input.replaceWith(el);
    const val=input.value.trim();
    if(!save||!val||val===original)return;
    if(!next)changeBoard(b=>{task(id,b).name=val},'Item renamed');
    else transaction(()=>{
      const t=task(id);t.name=val;log(t,'Changed name to '+val);
    },'Item renamed',{refresh:()=>refreshAfterRename(id,next)});
  };
  input.onkeydown=e=>{if(e.key==='Enter'||e.key==='Escape'){e.stopPropagation();e.preventDefault();finish(e.key==='Enter')}};
  input.onblur=e=>finish(true,e.relatedTarget);
  el.replaceWith(input);input.focus();input.select();
}

let drag=null, blockedClick=false, gesture=null;
document.addEventListener('click',e=>{
  if(blockedClick&&e.target.closest('.tracks,.th,.axisSide')){blockedClick=false;return}
  const el=e.target.closest('[data-do]');
  if(!el&&!pop.contains(e.target))closePop();
  if(e.target===overlay){closeDialog();return}
  if(!$('#drawer').hidden&&!$('#drawer').contains(e.target)&&!pop.contains(e.target)&&overlay.hidden&&!toast.contains(e.target)&&!e.target.closest('[data-do="detail"]')){
    ui.detail=0;renderDrawer();
  }
  if(el)try{dispatch(el)}catch(error){notify(error.message)}
});
document.addEventListener('dblclick',e=>{
  const row=e.target.closest('[data-row]');
  if(row&&!e.target.closest('button,input,label'))openDetail(+row.dataset.row);
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.id==='query'){
    settings().query=el.value;el.closest('.search').classList.toggle('on',!!el.value);
    persist();renderBody(false);renderTop();
  }else if(el.id==='updateText'){
    const key=db.active+'/'+el.dataset.task;
    if(el.value)ui.drafts.set(key,el.value);else ui.drafts.delete(key);
  }else if(el.id==='globalQuery')findAll();
  else if(liveDraft&&modal.contains(el)){
    if(el.id==='days'){
      const count=el.valueAsNumber;
      if(!validDate($('#from').value)||!Number.isInteger(count)||count<1||count>36890){
        liveDraft.plan=null;$('#impact').innerHTML='';$('#error').textContent='Enter a whole number of days above zero.';$('#submit').disabled=true;return;
      }
      $('#to').value=iso(day($('#from').value)+count-1);
    }
    refreshImpact();
  }
});
document.addEventListener('change',e=>{
  const el=e.target,d=el.dataset;
  if(d.filter){
    updatePrefs({[d.filter]:d.filter==='group'?+el.value:el.value});
  }else if(d.visible){
    const k=ui.view==='kanban'?'cardFields':'hidden';
    updatePrefs({[k]:toggle(settings()[k],d.visible)});
  }else if(d.select){
    const b=getBoard(),ids=d.select.startsWith('group-')?
      tableRows(bucketList(b,visible(b))[+d.select.slice(6)],b).map(t=>t.id):[+d.select];
    for(const id of ids)el.checked?ui.selected.add(id):ui.selected.delete(id);
    renderBody();
  }
});
document.addEventListener('keydown',e=>{
  const el=e.target,typing=el.matches('input,textarea,select');
  if(e.isComposing)return;
  if(e.key==='Escape'){
    if(gesture)finishGesture(true);
    else if(!pop.hidden)closePop();
    else if(!overlay.hidden)closeDialog();
    else if(ui.detail){ui.detail=0;renderDrawer()}
    else if(ui.selected.size){ui.selected.clear();renderBody()}
    else if(ui.wide||ui.sidebar){ui.wide=ui.sidebar=false;render()}
    return;
  }
  if(!overlay.hidden){
    if(e.key==='Tab'){
      const nodes=$$('button:not([disabled]),input:not([disabled]),select,textarea,summary',modal);
      if(e.shiftKey&&el===nodes[0]){e.preventDefault();nodes.at(-1).focus()}
      if(!e.shiftKey&&el===nodes.at(-1)){e.preventDefault();nodes[0].focus()}
    }
    if(e.key==='Enter'&&el.matches('input[type=text],input[type=number]')){e.preventDefault();submit()}
    return;
  }
  if(e.key==='Enter'&&el.dataset.quick!==undefined){
    const i=+el.dataset.quick,d=bucketList(getBoard(),visible())[i];
    if(!el.value.trim())return;
    e.preventDefault();
    if(insertItem(el.value.trim(),requestedDefaults(0,'',d)))$('[data-quick="'+i+'"]')?.focus();
    return;
  }
  if(e.key==='Enter'&&el.matches('article.card')){e.preventDefault();el.click()}
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchDialog()}
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'&&!typing){e.preventDefault();closePop();undo()}
});
document.addEventListener('dragstart',e=>{
  const el=e.target.closest('[data-row],[data-card],[data-group-drag]');
  if(!el||gesture||e.target.closest('input,textarea')){e.preventDefault();return}
  closePop();
  drag={kind:el.dataset.row?'row':el.dataset.card?'card':'group',id:+(el.dataset.row||el.dataset.card||el.dataset.groupDrag)};
  e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(drag.id));
  el.classList.add('dragging');
});
function dropTarget(el){
  if(!drag)return null;
  return el.closest(drag.kind==='card'?'[data-card],[data-phase]':drag.kind==='group'?'[data-group-drag]':'[data-row],[data-section]');
}
function clearDrop(){for(const n of $$('.dropTarget,.dropAfter'))n.classList.remove('dropTarget','dropAfter')}
function endDrag(){clearDrop();drag=null;$$('.dragging').forEach(n=>n.classList.remove('dragging'))}
document.addEventListener('dragover',e=>{
  const target=dropTarget(e.target);
  if(!target)return;
  e.preventDefault();e.dataTransfer.dropEffect='move';clearDrop();
  const rect=target.getBoundingClientRect();
  target.classList.add('dropTarget');
  if((target.dataset.row||target.dataset.card||target.dataset.groupDrag)&&e.clientY>rect.top+rect.height/2)target.classList.add('dropAfter');
});
document.addEventListener('drop',e=>{
  const target=dropTarget(e.target);if(!target)return;
  e.preventDefault();
  const {kind,id}=drag,after=target.classList.contains('dropAfter');endDrag();
  const data=target.dataset;
  if(kind==='group'){
    if(+data.groupDrag===id)return;
    changeBoard(b=>{
      const [g]=b.groups.splice(b.groups.findIndex(v=>v.id===id),1);
      b.groups.splice(b.groups.findIndex(v=>v.id===+data.groupDrag)+Number(after),0,g);
    },'Group moved');return;
  }
  const dest=+(data.row||data.card||0);if(id===dest)return;
  const stack=target.closest('[data-phase]'),section=target.closest('[data-section]');
  const bucket=section&&bucketList(getBoard(),visible())[+section.dataset.section];
  changeBoard(b=>{
    const t=task(id,b);
    if(kind==='card')t.phase=stack.dataset.phase;
    const groupId=kind==='card'?+stack.dataset.lane:b.settings.by==='group'?bucket.id:0;
    if(groupId&&groupId!==t.group){
      if(t.parent)throw new Error('Move this subitem with its parent, or use Move to group.');
      t.group=groupId;children(id,b).forEach(c=>c.group=groupId);
    }
    if(kind==='row'&&b.settings.by!=='group')t[b.settings.by]=bucket.key;
    if(b.settings.sort)b.settings.sort='';
    b.tasks.splice(b.tasks.indexOf(t),1);
    const idx=dest?b.tasks.findIndex(v=>v.id===dest)+Number(after):b.tasks.length;
    b.tasks.splice(idx,0,t);
  },'Item moved');
});
document.addEventListener('dragend',endDrag);
function highlight(id){
  const set=new Set([id]);
  for(const link of $$('.arrows [data-source]')){
    const a=+link.dataset.source,b=+link.dataset.target;
    const hit=id&&(a===id||b===id);
    link.classList.toggle('emphasis',!!hit);
    if(hit){set.add(a);set.add(b)}
  }
  for(const node of $$('[data-bar],[data-gid]')){
    node.classList.toggle('related',!!id&&set.has(+(node.dataset.bar||node.dataset.gid)));
  }
}
document.addEventListener('mouseover',e=>{
  const bar=e.target.closest('[data-bar],[data-gid]');
  if(bar&&!gesture)highlight(+(bar.dataset.bar||bar.dataset.gid));
});
document.addEventListener('mouseout',e=>{
  const bar=e.target.closest('[data-bar],[data-gid]');
  if(bar&&!gesture&&!bar.contains(e.relatedTarget))highlight(0);
});
document.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const bar=e.target.closest('[data-bar]'),r=e.target.closest('[data-resize]');
  if(!bar&&!r)return;
  closePop();e.preventDefault();
  if(r){
    const key=r.dataset.resize;
    gesture={key,x:e.clientX,base:r.parentElement.getBoundingClientRect().width,old:key==='gantt'?settings().infoWidth:settings().widths[key]};
  }else{
    const id=+bar.dataset.bar;
    gesture={id,x:e.clientX,edge:e.target.dataset.edge||'',delta:0};
  }
});
document.addEventListener('pointermove',e=>{
  if(!gesture)return;
  const g=gesture,dx=e.clientX-g.x;
  if(Math.abs(dx)>3)g.moved=true;
  if(!g.moved)return;
  if(g.key){
    const s=settings(),gantt=g.key==='gantt';
    const w=Math.min(gantt?550:640,Math.max(gantt?160:g.key==='name'?218:78,Math.round(g.base+dx)));
    if(gantt)s.infoWidth=w;else s.widths[g.key]=w;
    renderBody();return;
  }
  const delta=Math.round(dx/chartSpec.unit);
  if(delta===g.delta&&g.plan)return;
  g.delta=delta;
  const hint=$('#hint');hint.hidden=false;
  hint.style.left=Math.max(5,Math.min(innerWidth-280,e.clientX+12))+'px';hint.style.top=Math.max(10,e.clientY-76)+'px';
  try{
    g.plan=movedPlan(g.id,delta,g.edge);
    const t=task(g.id,g.plan.b),changed=g.plan.dates.map(t=>t.id);
    $('#bars').innerHTML=chartBars(g.plan.b,changed);
    const n=changed.filter(id=>id!==g.id).length;
    hint.innerHTML=`<b>${span(t.from,t.to)} · ${duration(t)}d</b><br>${n} dependent ${n===1?'item':'items'} moving · Esc to cancel`;
  }catch(error){g.plan=null;hint.textContent=error.message;$('#bars').innerHTML=chartBars(getBoard())}
});
function finishGesture(cancel){
  const g=gesture;if(!g)return;
  gesture=null;$('#hint').hidden=true;
  if(!g.moved){if(g.id&&!cancel){openDetail(g.id);blockedClick=true;setTimeout(()=>blockedClick=false,0)}return}
  blockedClick=true;setTimeout(()=>blockedClick=false,0);
  if(g.key){
    if(cancel){
      const s=settings();
      if(g.key==='gantt')s.infoWidth=g.old;
      else if(g.old===undefined)delete s.widths[g.key];else s.widths[g.key]=g.old;
      renderBody();
    }
    else persist();
    return;
  }
  if(!cancel&&g.plan?.dates.length)commitStage(g.plan,'Timeline updated',g.id);
  else{
    renderBody();
    if(!cancel&&g.delta)notify(g.plan?'Predecessors keep this item in place':'Invalid dates. Nothing changed.');
  }
}
document.addEventListener('pointerup',()=>finishGesture(false));
document.addEventListener('pointercancel',()=>finishGesture(true));
window.addEventListener('blur',()=>finishGesture(true));
window.addEventListener('resize',()=>{
  closePop();
  if(ui.page==='board'&&(ui.view==='gantt'||(ui.view==='table'&&!$('#surface input:focus'))))renderBody();
});
init();render(false);
