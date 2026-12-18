'use strict';
const {PHASES,PRIORITY,COLUMNS,COLORS,TEAM,VIEWS,today,iso,day,duration,validDate,copy,nextID,expect,schedule,prefs,board,item,demo,decode}=AstraCore;
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  home:'M3 10l9-7 9 7v11h-6v-7H9v7H3Z',work:'M3 7h18v13H3zM8 7V4h8v3M3 11q9 4 18 0M12 12v3',
  star:'M12 2l3.1 6.5 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3L7 14.5l-5-5 7-1Z',
  table:'M3 4h18v16H3zM3 9h18M9 9v11M3 14h18',board:'M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2ZM8 3v18M8 10h13',
  kanban:'M3 4h4v13H3zM10 4h4v9h-4zM17 4h4v16h-4z',gantt:'M3 3v18h18M7 5h8v2H7zM11 11h10v2H11zM6 17h6v1H6z',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',right:'M9 6l6 6-6 6',left:'M15 6l-6 6 6 6',close:'M6 6l12 12M6 18L18 6',
  more:'M4 12h.1m7.9 0h.1m7.9 0h.1',search:'M17 10a7 7 0 11-14 0 7 7 0 1114 0Zm-2 5 6 6',
  person:'M16 7a4 4 0 11-8 0 4 4 0 118 0ZM4 21a8 7 0 0116 0Z',
  people:'M12 7a3.5 3.5 0 11-7 0 3.5 3.5 0 117 0ZM2 20a6.5 6.5 0 0113 0ZM16 4a3.5 3.5 0 010 7m1 3q5 0 5 6h-4',
  filter:'M3 4h18l-7 9v5l-4 2v-7Z',sort:'M7 20V4L3 8m4-4 4 4M17 4v16l-4-4m4 4 4-4',hide:'M3 3l18 18M9 5c5-2 11 3 13 7l-3 4M6 7l-4 5c3 5 9 8 15 5M10 10a3 3 0 004 4',
  group:'M2 4h7v6H2zM2 14h7v6H2zM13 5h8m-8 4h5m-5 6h8m-8 4h5',
  check:'M5 12l4 4L19 6',undo:'M9 5l-6 6 6 6M3 11h11q7 0 7 8',refresh:'M4 10a8 8 0 0114-4l2 3m0-6v6h-6M20 14a8 8 0 01-14 4l-2-3m0 6v-6h6',
  archive:'M3 4h18v5H3zM5 9v11h14V9M10 13h4',fold:'M3 4h18v16H3zM9 4v16M16 9l-3 3 3 3',
  comment:'M21 11a9 8 0 01-9 8l-8 2 1-5a9 8 0 1116-5ZM8 11h8m-4-4v8',chat:'M21 11a9 8 0 01-9 8l-8 2 1-5a9 8 0 1116-5ZM8 10h8m-8 3h5',
  link:'M9 8l3-3a5 5 0 117 7l-3 3M15 16l-3 3a5 5 0 11-7-7l3-3M8 16l8-8',
  edit:'M4 16L17 3l4 4L8 20l-5 1ZM14 6l4 4',copy:'M8 8h13v13H8zM16 5V3H3v13h2',
  trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',move:'M4 12h16m-6-6 6 6-6 6',
  expand:'M4 10V4h6M14 4h6v6M4 14v6h6m4 0h6v-6',open:'M14 4h6v6M20 4L13 11M10 4H4v16h16v-6',
  export:'M12 3v12l5-5m-5 5-5-5M4 16v5h16v-5',import:'M12 15V3l5 5m-5-5-5 5M4 16v5h16v-5',
  calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',clock:'M21 12a9 9 0 11-18 0 9 9 0 1118 0ZM12 7v5l4 2',
  help:'M21 12a9 9 0 11-18 0 9 9 0 1118 0ZM9 9a3 3 0 115 2l-2 2v1m0 3h.1',
  settings:'M3 6h6m4 0h8M3 18h9m4 0h5M3 12h2m4 0h12M9 4h4v4H9zM5 10h4v4H5zM12 16h4v4h-4z',
  branch:'M6 4v12q0 2 2 2h12m-4-4 4 4-4 4M6 9h13',grip:'M9 5h.1M15 5h.1M9 12h.1M15 12h.1M9 19h.1M15 19h.1',
  tray:'M3 13l3-9h12l3 9v7H3zM3 13h5l2 3h4l2-3h5',eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 11-6 0 3 3 0 116 0Z',
  pointer:'M12 3v4m0 10v4M3 12h4m10 0h4M19 12a7 7 0 11-14 0 7 7 0 1114 0Z'
};
function icon(k,n=17){
  return `<svg class="ico i-${k}" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${['more','grip'].includes(k)?3.6:1.65}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
}
const btn=(act,k,title,cls='',extra='')=>`<button type="button" data-do="${esc(act)}" class="${cls}" ${extra}>${k?icon(k):''}${title}</button>`;
const ib=(act,k,label,cls='',extra='')=>btn(act,k,'','square '+cls,`aria-label="${esc(label)}" title="${esc(label)}" ${extra}`);
const opt=(value,label,selected)=>`<option value="${esc(value)}" ${value===selected?'selected':''}>${esc(label)}</option>`;
const opts=(dict,selected)=>Object.entries(dict).map(([k,v])=>opt(k,v,selected)).join('');
const oneOf=(set,v)=>set.includes(v);
const toggle=(arr,x)=>arr.includes(x)?arr.filter(n=>n!==x):[...arr,x];
const shortDate=(s,year=false)=>new Date(s+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:year?'numeric':undefined,timeZone:'UTC'});
function span(a,b){
  if(a===b)return shortDate(a);
  const years=a.slice(0,4)!==b.slice(0,4);
  return shortDate(a,years)+' – '+(a.slice(0,7)===b.slice(0,7)?Number(b.slice(-2)):shortDate(b,years));
}
const stamp=s=>new Date(s).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const keyName='astra.workspace.v3.local';
let db, stored=null, conflict=false, unavailable=false, corrupt=false;
const getBoard=()=>db.boards.find(b=>b.id===db.active);
const task=(id,b=getBoard())=>b?.tasks.find(t=>t.id===Number(id));
const group=(id,b=getBoard())=>b?.groups.find(g=>g.id===Number(id));
const members=(b=getBoard())=>[...new Set([db.me,...TEAM,...(b?.tasks.map(t=>t.owner)||[])])];
const settings=()=>getBoard().settings;
const peopleUsed=b=>[...new Set(b.tasks.map(t=>t.owner))];
const historyStack=[];
const ui={page:'board',view:'table',drafts:new Map(),followToday:false,narrow:false,sidebar:false,hiddenSections:[],detail:0,detailTab:'Details',selected:new Set(),wide:false,preview:null};
function init(){
  try{stored=localStorage.getItem(keyName)}catch{unavailable=true}
  try{db=stored!==null?decode(stored):demo();expect(!db.single,'Invalid workspace')}catch{db=demo();corrupt=true}
  if(!getBoard())ui.page='home';else ui.view=settings().defaultView;
}
function persist(){
  if(corrupt||conflict)return;
  try {
    if(localStorage.getItem(keyName)!==stored){conflict=true;return}
    const data=JSON.stringify(db);localStorage.setItem(keyName,data);stored=data;unavailable=false;
  }catch{unavailable=true}
}
window.addEventListener('storage',e=>{if((e.key===keyName||e.key===null)&&e.newValue!==stored){conflict=true;renderTop();renderSide()}});
let toastTimer;
function notify(message,undo=false,action='',label=''){
  const el=$('#toast');clearTimeout(toastTimer);
  el.hidden=false;el.innerHTML=`<span>${esc(message)}</span>${undo?btn('undo','undo','Undo'):''}${action?btn(action,'',esc(label)):''}${ib('dismiss','close','Dismiss')}`;
  toastTimer=setTimeout(()=>el.hidden=true,6500);
}
function resetFocus(){
  ui.selected.clear();ui.detail=0;ui.preview=null;ui.wide=false;ui.followToday=false;ui.detailTab='Details';
  $('#toast').hidden=true;closePop();closeDialog();
}
function selectBoard(id,view){
  const b=db.boards.find(b=>b.id===id&&!b.archived);
  if(!b)return;
  resetFocus();ui.page='board';ui.sidebar=false;db.active=id;ui.view=view||b.settings.defaultView;
  persist();render(false);
}
function updatePrefs(change,redraw=true){
  const s=settings(); Object.assign(s,change);persist();if(redraw)render();else renderTop();
}
const entry=body=>({who:db.me,body,at:new Date().toISOString()});
function log(t,body){t.log=[entry(body),...t.log].slice(0,250)}
function transaction(fn,description,{reset=false,preview=null,scroll=true,restore=false,refresh=null}={}){
  const before=copy(db),page=ui.page,view=ui.view;
  try{fn();expect(db.boards.length<=100,'A workspace supports up to 100 boards.')}
  catch(e){db=before;notify(e.message);return false}
  const afterSettings=restore?null:new Map(db.boards.map(b=>[b.id,copy(b.settings)]));
  historyStack.push({before,page,view,afterSettings});
  if(restore)ui.drafts.clear();
  else pruneDrafts();
  if(historyStack.length>25)historyStack.shift();
  if(reset)resetFocus();
  ui.preview=preview;
  persist();if(refresh)refresh();else render(scroll);
  notify(description,true,preview?'lastImpact':'','View impact');return true;
}
function pruneDrafts(){
  for(const key of ui.drafts.keys()){
    const [bid,id]=key.split('/').map(Number),board=db.boards.find(b=>b.id===bid);
    if(!board||!task(id,board))ui.drafts.delete(key);
  }
}
function undo(){
  const h=historyStack.pop();if(!h)return;
  const view=ui.view, active=db.active, same=active===h.before.active&&ui.page==='board';
  // Keep view preferences chosen after the edit. Restoring a backup is an explicit exception.
  if(h.afterSettings){
    h.before.me=db.me;
    for(const board of h.before.boards){
      const after=h.afterSettings.get(board.id),now=db.boards.find(b=>b.id===board.id)?.settings;
      if(!after||!now)continue;
      const s=board.settings;
      for(const key of Object.keys(s)){
        if(JSON.stringify(after[key])!==JSON.stringify(now[key]))s[key]=copy(now[key]);
      }
      if(s.person&&!peopleUsed(board).includes(s.person))s.person='';
      if(s.group&&!group(s.group,board))s.group=0;
      s.expanded=s.expanded.filter(id=>task(id,board));
    }
  }else ui.drafts.clear();
  resetFocus();db=h.before;pruneDrafts();ui.page=h.page;ui.view=same?view:h.view;
  if(!getBoard())ui.page='home';
  persist();render();notify('Change undone');
}
function stage(mutator){
  const from=getBoard(),b=copy(from);
  mutator(b);
  checkGroups(b);
  const calc=schedule(b.tasks);
  b.tasks=calc.tasks;
  const old=new Map(from.tasks.map(t=>[t.id,t]));
  const dates=b.tasks.filter(t=>old.has(t.id)&&(old.get(t.id).from!==t.from||old.get(t.id).to!==t.to));
  return {b,old,dates,shifts:calc.shifts};
}
function checkGroups(b){
  expect(b.groups.length<=500,'A board supports up to 500 groups.');
  const gs=new Set(b.groups.map(g=>g.id)), ids=new Map(b.tasks.map(t=>[t.id,t]));
  for(const t of b.tasks){
    const parent=ids.get(t.parent);
    expect(gs.has(t.group)&&(!t.parent||(parent&&!parent.parent&&t.group===parent.group)),'Invalid group or subitem.');
  }
}
function commitStage(plan,msg,focus=0){
  const {b,old,dates}=plan;
  const impact=dates.length?{b,old,dates,focus}:null;
  for(const t of b.tasks){
    const was=old.get(t.id);
    if(!was){log(t,'Created item');continue}
    const fields=[];
    if(was.name!==t.name)fields.push('name to '+t.name);
    if(was.phase!==t.phase)fields.push('status to '+PHASES[t.phase]);
    if(was.priority!==t.priority)fields.push('priority to '+PRIORITY[t.priority]);
    if(was.owner!==t.owner)fields.push('owner to '+t.owner);
    if(was.group!==t.group)fields.push('group to '+group(t.group,b).name);
    if(was.from!==t.from||was.to!==t.to)fields.push('timeline to '+span(t.from,t.to));
    if(was.before.join()!==t.before.join())fields.push('dependencies');
    if(fields.length)log(t,'Changed '+fields.join(', '));
  }
  const count=dates.filter(t=>t.id!==focus).length;
  b.settings.expanded=b.settings.expanded.filter(id=>task(id,b));
  b.settings.collapsed=b.settings.collapsed.filter(k=>!k.startsWith('group-')||group(+k.slice(6),b));
  if(b.settings.person&&!peopleUsed(b).includes(b.settings.person))b.settings.person='';
  if(b.settings.group&&!group(b.settings.group,b))b.settings.group=0;
  return transaction(()=>{db.boards[db.boards.findIndex(x=>x.id===b.id)]=b;},msg+(focus&&count?' · '+count+' dependent '+(count===1?'item':'items')+' moved':''),{preview:impact});
}
function changeBoard(fn,msg,focus=0){
  try{return commitStage(stage(fn),msg,focus)}catch(e){notify(e.message);return false}
}
function matches(t,s){
  const q=s.query.trim().toLowerCase();
  return (!q||[t.name,t.owner,'#'+t.id,PHASES[t.phase],PRIORITY[t.priority]].some(x=>x.toLowerCase().includes(q)))&&
    (!s.person||t.owner===s.person)&&(!s.phase||t.phase===s.phase)&&(!s.priority||t.priority===s.priority)&&(!s.group||s.group===t.group);
}
function sorted(list,s){
  if(!s.sort)return list;
  const value=t=>({phase:Object.keys(PHASES).indexOf(t.phase),priority:Object.keys(PRIORITY).indexOf(t.priority),duration:duration(t),before:t.before.length})[s.sort]??t[s.sort];
  return [...list].sort((a,b)=>(s.desc?-1:1)*String(value(a)).localeCompare(String(value(b)),'en',{numeric:true}));
}
function visible(b=getBoard()){return sorted(b.tasks.filter(t=>matches(t,b.settings)),b.settings)}
function children(id,b=getBoard()){return b.tasks.filter(t=>t.parent===id)}
function hasFilters(s=settings()){return !!(s.phase||s.priority||s.group||s.person||s.query)}
const clearPrefs={query:'',person:'',group:0,priority:'',phase:''};
function blankFiltered(){return `<div class="empty">${icon('search',28)}<b>No matching items</b>${btn('clear','','Clear filters','outline')}</div>`}

// All avatar illustrations are drawn from local vector shapes.
const portraits=[
 ['#b0cbef','#f7bc91','#32203a','#ed6d54'],['#ffd490','#885137','#281f28','#4e58b6'],
 ['#efb8cc','#ffd0a3','#793526','#2b6372'],['#bce5e9','#f4b88a','#603c26','#5296db'],
 ['#d8c7ff','#ac6948','#202236','#e0a338'],['#a1d6bf','#f3ba83','#57354a','#ce4669']
];
function avatar(name,size=26){
  const i=TEAM.indexOf(name),label=esc(name);
  const attr=`class="avatar" title="${label}" aria-label="${label}" style="width:${size}px;height:${size}px"`;
  if(i<0)return `<span ${attr}>${esc(name.trim().split(/\s+/).map(x=>Array.from(x)[0]).join('').slice(0,2).toUpperCase())}</span>`;
  const [bg,skin,hair,shirt]=portraits[i],long=[0,2,4].includes(i);
  const styles=['M8 20Q4 4 18 3Q33 2 30 22L24 12Q19 17 8 18','M7 15Q4 6 10 7Q12 1 17 4Q25 0 27 7Q33 8 29 17L26 13 10 13Z','M8 17Q6 2 18 3Q31 2 29 18Q23 15 19 9Q14 16 8 17','M8 17L6 8 9 9 9 4Q17 1 24 5L30 4 28 18 24 11Q15 14 10 12Z','M7 16Q3 9 10 7Q15 0 21 4Q29 2 30 13L28 18 23 10 19 13 13 10Z','M8 18Q4 8 10 7Q15 0 24 4Q32 3 28 17L24 12 9 13Z'];
  return `<span ${attr}><svg viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" fill="${bg}"/>${long?`<path fill="${hair}" d="M6 29Q3 0 18 4Q32 2 31 29Z"/>`:''}
    <path d="M2 38Q4 27 18 26Q32 27 34 38" fill="${shirt}"/><rect x="15" y="21" width="6" height="9" rx="3" fill="${skin}"/>
    <ellipse cx="18" cy="17" rx="9.4" ry="10" fill="${skin}"/><path d="${styles[i]}" fill="${hair}"/>
    <g fill="#302534"><circle cx="14.5" cy="17.5" r="1"/><circle cx="21.5" cy="17.5" r="1"/></g>
    <path d="M15.7 21Q18 23.4 20.3 21" stroke="#794338" stroke-linecap="round" fill="none"/>
    ${i===3||i===4?'<path d="M10 15h7v4h-7zM19 15h7v4h-7zM17 16h2" fill="none" stroke="#3b3451" stroke-width=".9"/>':''}</svg></span>`;
}
const tabs={table:'Main Table',kanban:'Kanban',gantt:'Gantt'};
const mark=`<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><path fill="#5055e3" d="M1 26 12.5 4a4 4 0 0 1 7 0L31 26a3 3 0 0 1-5.5 2.5L16 10 6.5 28.5A3 3 0 0 1 1 26Z"/><path fill="#00ae99" d="M11 24.5 16 15l5 9.5z"/><circle cx="16" cy="28" r="2.5" fill="#ff9b44"/></svg>`;
function renderTop(){
  const warning=conflict?'Newer copy in another tab':corrupt?'Unreadable local data':unavailable?'Session only':'';
  $('#top').innerHTML=`${ib('sidebar','fold','Toggle navigation','navToggle')}
    <button class="brand" data-do="home">${mark}<b>astra</b><span>work management</span></button>
    <span class="spacer"></span>
    ${warning?btn('storage','archive',warning,'warning'):''}
    ${ib('undo','undo','Undo (Ctrl+Z)','',historyStack.length?'':'disabled')}
    ${ib('global','search','Search everything (Ctrl+K)')}
    ${ib('backup','archive','Import and export')}
    ${ib('help','help','Help & keyboard shortcuts')}
    <i class="divider"></i>${btn('profile','',avatar(db.me,32),'profile','aria-label="Profile"')}`;
}
function sideBoard(b){
  return `<div class="sideRow ${ui.page==='board'&&db.active===b.id?'current':''}">
    ${btn('open:'+b.id,'board',`<span class="cut">${esc(b.name)}</span>`,'sideItem')}
    ${ib('boardMenu:'+b.id,'more','Board options','reveal')}</div>`;
}
function renderSide(){
  const list=db.boards.filter(b=>!b.archived);
  const fold=k=>ui.hiddenSections.includes(k);
  const heading=(k,title)=>btn('fold:'+k,fold(k)?'right':'down',title,'sideHeading');
  const dest=(k,ico,t)=>btn(k,ico,t,'sideItem '+(ui.page===k?'current':''));
  $('#side').innerHTML=`<div class="navGroup">${dest('home','home','Home') }${dest('mine','work','My Work')}</div>
    <div class="navGroup">${heading('favorites','Favorites')}
    ${fold('favorites')?'':list.filter(b=>b.star).map(sideBoard).join('')||'<small class="navNote">Star a board to pin it here.</small>'}</div>
    <div class="navGroup grow"><div class="flex">${heading('spaces','Workspaces')}<span class="spacer"></span>${ib('global','search','Find a board or item','tiny')}</div>
    ${fold('spaces')?'':`<div class="workspaceRow">${btn('fold:main','',`<span class="workspaceIcon">M</span><span class="cut">Main workspace</span>${icon(fold('main')?'right':'down',14)}`,'workspaceName') }${ib('addBoard','plus','New board','blue tiny')}</div>
    ${fold('main')?'':list.map(sideBoard).join('')+btn('addBoard','plus','Add board','sideItem dim')}`}</div>
    <div class="navFoot">${dest('archive','archive','Archived boards')}<div class="local"><span class="dot"></span>${unavailable||conflict||corrupt?'Local save paused':'Saved on this device'}</div></div>`;
}
function renderHead(){
  const b=getBoard(),s=b.settings,users=peopleUsed(b);
  document.title=b.name+' · '+tabs[ui.view]+' · Astra';
  $('#head').innerHTML=`<div class="titleRow">
    <h1>${btn('boardMenu:'+b.id,'',`<span class="cut">${esc(b.name)}</span>${icon('down',20)}`,'boardName')}</h1>
    ${ib('star:'+b.id,'star',b.star?'Remove from favorites':'Add to favorites',b.star?'starred':'dim')}
    <span class="spacer"></span>
    ${btn('people','',users.slice(0,4).map(n=>avatar(n,28)).join('')+(users.length>4?`<span class="avatar rest">+${users.length-4}</span>`:''),'facepile','aria-label="Board members"')}
    ${btn('schedule','link','Dependencies','outline dependencyButton')}
    ${ib('boardMenu:'+b.id,'more','Board menu')}
    </div><nav class="tabs" aria-label="Board views">
    ${VIEWS.map(k=>btn('view:'+k,k,tabs[k],ui.view===k?'chosen':'',`aria-pressed="${ui.view===k}"`)).join('')}
    ${ib('viewOptions','settings','Set default view','tiny')}
    </nav>
    <div class="tools">
    <div class="split">${btn('new','', 'New item','blue') }${ib('addOptions','down','Add options','blue')}</div>
    <label class="search ${s.query?'on':''}">${icon('search')}<input id="query" placeholder="Search" maxlength="120" autocomplete="off" aria-label="Search board" value="${esc(s.query)}">${ib('clearSearch','close','Clear search','tiny')}</label>
    ${btn('person','person',s.person?esc(s.person.split(' ')[0]):'Person',s.person?'on':'')}
    ${btn('filter','filter','Filter'+(s.phase||s.group||s.priority?' •':'')+icon('down',12),s.phase||s.group||s.priority?'on':'')}
    ${btn('sort','sort','Sort',s.sort?'on':'')}
    ${ui.view!=='gantt'?btn('columns','hide',ui.view==='kanban'?'Card fields':'Hide',ui.view==='table'&&s.hidden.length?'on':''):''}
    ${btn('groupBy','group',ui.view==='kanban'?'Divide by':'Group by',(ui.view==='kanban'?s.lanes:s.by!=='group')?'on':'')}
    ${hasFilters(s)||s.sort?btn('clear','close','Clear','dim'):''}
    <span class="spacer"></span>${ib('wide','expand',ui.wide?'Exit full screen':'Full screen',ui.wide?'on':'')}
    </div>`;
}
function render(keep=true){
  if(ui.page==='board'&&!getBoard())ui.page='home';
  const app=$('#app');app.className=[ui.wide?'wide':'',ui.narrow?'narrow':'',ui.sidebar?'sideOpen':''].join(' ');
  renderTop();renderSide();
  $('#head').hidden=ui.page!=='board';
  if(ui.page==='board')renderHead();
  else document.title=({home:'Home',mine:'My Work',archive:'Archived boards'}[ui.page])+' · Astra';
  renderBody(keep);
  renderDrawer();
}
function renderBody(keep=true){
  const el=$('#surface'),pos=keep?[el.scrollLeft,el.scrollTop]:[0,0];
  const gantt=$('#chart'), offset=keep&&gantt?[gantt.scrollLeft,gantt.scrollTop]:[0,0];
  const b=getBoard();
  el.className=ui.page==='board'?ui.view:'overview';
  if(ui.page!=='board')el.innerHTML=overview();
  else{
    const list=visible(b),ids=new Set(list.map(t=>t.id));
    ui.selected=new Set([...ui.selected].filter(id=>ids.has(id)));
    if(!list.length&&hasFilters())el.innerHTML=blankFiltered();
    else if(ui.view==='table')el.innerHTML=tableView(b,list);
    else if(ui.view==='kanban')el.innerHTML=kanban(b,list);
    else{el.innerHTML=ganttView(b,list);$('#chart').scrollTo(...offset)}
  }
  el.scrollTo(...pos);renderBatch();
}
