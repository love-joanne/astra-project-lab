'use strict';
const AstraCore = (() => {
  const PHASES = {queued:'Not started', active:'Working on it', blocked:'Stuck', done:'Done'};
  const PRIORITY = {critical:'Critical',high:'High',medium:'Medium',low:'Low'};
  const COLUMNS = {name:'Item',owner:'Owner',phase:'Status',priority:'Priority',from:'Timeline',duration:'Duration',before:'Dependency'};
  const COLORS = ['#0073ea','#00a97d','#9253e6','#e2445c','#fd8833','#008fa9','#5057bd','#e452a0'];
  const TEAM = ['Maya Chen','James Lewis','Zoe Reed','Leo Taylor','Nadia Park','Eli Brooks'];
  const VIEWS = ['table','kanban','gantt'];
  const MS = 86400000;
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/MS; };
  const iso = day => new Date(day*MS).toISOString().slice(0,10);
  const day = date => Date.parse(date+'T00:00:00Z')/MS;
  const duration = t => day(t.to)-day(t.from)+1;
  const validDate = d => typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && d>='2000-01-01' && d<='2100-12-31' && Number.isInteger(day(d)) && iso(day(d))===d;
  const copy = x => JSON.parse(JSON.stringify(x));
  const nextID = list => {
    let n = Math.max(0,...list.map(t=>t.id))+1;
    if (n>999999999) { n=1; const ids=new Set(list.map(t=>t.id));while(ids.has(n))n++; }
    return n;
  };
  const expect = (ok,msg) => { if(!ok) throw new Error(msg); };
  const stringOK = (x,len) => typeof x==='string' && x.trim() && x.length<=len;
  const isID = x => Number.isSafeInteger(x)&&x>0&&x<1e9;
  function checkIDs(rows,what,max){
    expect(Array.isArray(rows)&&rows.length<=max,'Invalid '+what+' list (limit '+max+').');
    const set = new Set();
    for (const t of rows){
      expect(t&&isID(t.id)&&!set.has(t.id)&&stringOK(t.name,120),'Check '+what+' names and IDs.');
      set.add(t.id);
    }
    return set;
  }
  // Copy the draft first. Visit the entire dependency graph, including filtered rows.
  function schedule(input,allowShift=true) {
    const ids = checkIDs(input,'item',500);
    const tasks = input.map(t=>{
      expect(stringOK(t.owner,64)&&typeof t.phase==='string'&&Object.hasOwn(PHASES,t.phase),'Invalid owner or status on #'+t.id+'.');
      expect(validDate(t.from)&&validDate(t.to)&&t.to>=t.from,'Check the date range for #'+t.id+' (2000–2100).');
      expect(Array.isArray(t.before)&&t.before.length<=ids.size&&new Set(t.before).size===t.before.length&&t.before.every(n=>ids.has(n)),'Missing or duplicate dependency on #'+t.id+'.');
      return {...t,before:[...t.before]};
    });
    const lookup = new Map(tasks.map(t=>[t.id,t]));
    const order=[], shifts=[], visiting=new Set(), done=new Set();
    function visit(id){
      if(done.has(id))return;
      expect(!visiting.has(id),'Circular dependency at #'+id+'. Remove the link to continue.');
      visiting.add(id);
      const task=lookup.get(id);
      let earliest=day(task.from);
      for(const pre of task.before){
        visit(pre);
        earliest=Math.max(earliest,day(lookup.get(pre).to)+1);
      }
      const delta=earliest-day(task.from);
      if(delta>0){
        expect(allowShift,'Overlapping dependencies in the backup on #'+id+'.');
        const end=day(task.to)+delta;
        expect(end<=day('2100-12-31'),'The schedule extends beyond 2100.');
        const old={from:task.from,to:task.to};
        task.from=iso(earliest); task.to=iso(end);
        shifts.push({task,old,delta});
      }
      visiting.delete(id);done.add(id);order.push(task);
    }
    for(const t of tasks)visit(t.id);
    return {tasks,lookup,order,shifts};
  }
  function prefs(){
    return {defaultView:'table',query:'',person:'',phase:'',priority:'',group:0,sort:'',desc:false,by:'group',
      hidden:[],widths:{},collapsed:[],expanded:[],lanes:false,cardFields:['owner','from','priority'],scale:'fit',zoom:1,infoWidth:268};
  }
  function board(id,name){
    return {id,name,star:false,archived:false,groups:[{id:1,name:'New group',color:COLORS[0]}],tasks:[],settings:prefs()};
  }
  function item(id,group,name,owner=TEAM[0],phase='queued',from=iso(today()),to=from,before=[],priority='medium'){
    return {id,group,name,owner,phase,from,to,before,priority,parent:0,updates:[],log:[]};
  }
  function demo(){
    const base=today();
    function populate(id,name,groups,rows){
      const b=board(id,name);
      b.star=id===1;
      b.groups=groups.map((g,i)=>({id:i+1,name:g,color:COLORS[(i+id-1)%COLORS.length]}));
      b.tasks=rows.map(([g,title,who,status,rank,start,end,deps=[],parent=0],i)=>{
        const t=item(i+1,g,title,TEAM[who],status,iso(base+start),iso(base+end),deps,rank);
        t.parent=parent;return t;
      });
      return b;
    }
    const launch=populate(1,'Product launch',['Planning & design','Development','Launch & review'],[
      [1,'Define product requirements',0,'done','high',-10,-8],
      [1,'Customer interviews',1,'done','medium',-9,-6],
      [1,'Design high-fidelity prototype',2,'active','high',-5,0,[1,2]],
      [1,'Review brand guidelines',4,'blocked','medium',-4,1,[1]],
      [1,'Finalize launch messaging',0,'queued','low',2,4,[4]],
      [2,'Build product landing page',3,'active','critical',-3,2,[1]],
      [2,'Connect analytics events',5,'active','medium',-1,3,[1]],
      [2,'Implement checkout flow',1,'queued','high',1,4,[3]],
      [2,'Run end-to-end QA',4,'queued','high',5,7,[6,7,8]],
      [2,'Prepare release notes',0,'queued','low',6,8,[8]],
      [3,'Launch readiness review',2,'queued','critical',9,9,[5,9,10]],
      [3,'Publish the release',3,'queued','high',10,10,[11]],
      [3,'Review first-week metrics',0,'queued','medium',14,16,[12]],
      [1,'Map checkout states',2,'done','medium',-5,-3,[],3],
      [1,'Review mobile layouts',0,'active','high',-2,0,[],3]
    ]);
    const stamp = new Date(Date.now()-86400000).toISOString();
    launch.tasks[2].updates=[{who:TEAM[2],body:'The first pass is ready. Please check the mobile checkout states before our design review.',at:stamp},{who:TEAM[0],body:'I’ll review the small-screen layout this afternoon.',at:new Date(Date.now()-3600000).toISOString()}];
    launch.tasks[2].log=[{who:TEAM[2],body:'Changed status to Working on it',at:stamp}];
    launch.tasks[5].updates=[{who:TEAM[3],body:'The preview is ready for internal review.',at:stamp}];
    const engineering=populate(2,'Thermal module build',['Specification','Fabrication & testing'],[
      [1,'Confirm build specifications',0,'done','high',-6,-5],
      [1,'Freeze assembly drawings',1,'done','high',-4,-3,[1]],
      [2,'Machine the heat spreader',1,'active','critical',-2,1,[2]],
      [2,'Prepare test fixtures',2,'active','medium',-3,0,[1]],
      [2,'Review the bill of materials',3,'active','high',-1,0,[2]],
      [2,'Assemble thermal module',3,'queued','high',2,3,[3,5]],
      [2,'Validate thermal resistance',2,'queued','medium',4,5,[4,6]],
      [2,'Submit samples for review',0,'queued','high',6,6,[7]]
    ]);
    const delivery=populate(3,'Client delivery',['Preparation','Handover'],[
      [1,'Confirm delivery scope',4,'done','high',-5,-3],
      [1,'Complete acceptance review',0,'active','medium',-1,1,[1]],
      [1,'Prepare onboarding guide',2,'active','low',-2,1,[1]],
      [2,'Run product training',1,'queued','medium',2,3,[2,3]],
      [2,'Collect sign-off',0,'queued','critical',4,4,[4]]
    ]);
    return {format:'astra.workspace',version:3,boards:[launch,engineering,delivery],active:1,me:TEAM[0]};
  }

  // Whitelist imported values, including display preferences and user-written notes.
  function readBoard(raw,legacy=false){
    expect(raw&&isID(raw.id)&&stringOK(raw.name,120),'Invalid board.');
    const b=board(raw.id,raw.name);
    b.star=raw.star===true; b.archived=raw.archived===true;
    const groups=checkIDs(raw.groups,'group',500);
    expect(groups.size>0,'A board must have at least one group.');
    b.groups=raw.groups.map(g=>({id:g.id,name:g.name,color:COLORS.includes(g.color)?g.color:COLORS[0]}));
    const checked=schedule(raw.tasks,false);
    const messages=(notes=[])=>{
      expect(Array.isArray(notes)&&notes.length<=1000,'Invalid activity list.');
      return notes.map(n=>{
        expect(n&&stringOK(n.who,64)&&stringOK(n.body,4000)&&typeof n.at==='string'&&Number.isFinite(Date.parse(n.at)),'Invalid activity entry.');
        return {who:n.who,body:n.body,at:n.at};
      });
    };
    b.tasks=checked.tasks.map(t=>{
      const next = item(t.id,legacy?1:t.group,t.name,t.owner,t.phase,t.from,t.to,t.before,legacy?'medium':t.priority);
      expect(groups.has(next.group)&&typeof next.priority==='string'&&Object.hasOwn(PRIORITY,next.priority),'Invalid group or priority.');
      if(legacy)return next;
      if(t.parent!==0){
        const p=checked.lookup.get(t.parent);
        expect(p&&p.parent===0&&p.group===next.group,'Invalid subitem structure.');
        next.parent=t.parent;
      }
      next.log=messages(t.log);next.updates=messages(t.updates);
      return next;
    });
    const p=b.settings,s=raw.settings||{};
    const columns=Object.keys(COLUMNS);
    const subset=(x,values)=>Array.isArray(x)?[...new Set(x.filter(v=>values.includes(v)))]:[];
    const bounded=(v,min,max,fallback)=>Number.isFinite(v)&&v>=min&&v<=max?v:fallback;
    if(VIEWS.includes(s.defaultView))p.defaultView=s.defaultView;
    if(typeof s.query==='string')p.query=s.query.slice(0,120);
    if(b.tasks.some(t=>t.owner===s.person))p.person=s.person;
    if(typeof s.phase==='string'&&Object.hasOwn(PHASES,s.phase))p.phase=s.phase;
    if(typeof s.priority==='string'&&Object.hasOwn(PRIORITY,s.priority))p.priority=s.priority;
    if(groups.has(s.group))p.group=s.group;
    if(columns.includes(s.sort))p.sort=s.sort;
    p.desc=s.desc===true;p.lanes=s.lanes===true;
    if(['group','phase','owner','priority'].includes(s.by))p.by=s.by;
    p.hidden=subset(s.hidden,columns.slice(1));
    if(s.cardFields)p.cardFields=subset(s.cardFields,columns.slice(1));
    for(const k of columns)if(s.widths?.[k])p.widths[k]=bounded(s.widths[k],78,640,150);
    if(Array.isArray(s.collapsed))p.collapsed=s.collapsed.filter(n=>typeof n==='string'&&n.length<100).slice(0,2000);
    p.expanded=subset(s.expanded,[...checked.lookup.keys()]);
    if(['fit','day','week','month'].includes(s.scale))p.scale=s.scale;
    p.zoom=bounded(s.zoom,0.25,4,1);p.infoWidth=bounded(s.infoWidth,160,550,268);
    return b;
  }
  function decode(json){
    const src=JSON.parse(json);
    if(src?.format==='kedu.prototype'&&src.version===1){
      const b=board(1,'Imported project');
      b.groups[0].name='Imported items';b.tasks=src.tasks;
      return {single:readBoard(b,true)};
    }
    if(src?.format==='astra.project'&&src.version===3)return {single:readBoard(src.board)};
    expect(src?.format==='astra.workspace'&&src.version===3,'Choose an Astra backup or a Flexible v1 export.');
    checkIDs(src.boards,'board',100);
    const boards=src.boards.map(b=>readBoard(b));
    const active=boards.find(b=>b.id===src.active&&!b.archived)||boards.find(b=>!b.archived);
    return {format:'astra.workspace',version:3,boards,active:active?.id||0,me:stringOK(src.me,64)?src.me:TEAM[0]};
  }
  return {PHASES,PRIORITY,COLUMNS,COLORS,TEAM,VIEWS,today,iso,day,duration,validDate,copy,nextID,expect,schedule,prefs,board,item,demo,decode};
})();
if(typeof module!=='undefined')module.exports=AstraCore;
