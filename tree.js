'use strict';
(() => {
const main=document.querySelector('main'), nav=document.querySelector('#branches'), catalogue=document.querySelector('#catalogue'), directory=document.querySelector('#directory'), search=document.querySelector('#search');
const people=new Map(data.people.map(person=>[person.id,person]));
const gordon=['william-ephram-gordon-1943','wallace-gordon','lavina-mceldowney','margaret-e-gordon-1943','roy-r-gordon','olive-n-toomire','william-gordon-roy-father','margaret-dennis'];
const branches={
 gordon:{title:'Gordon',long:'Gordon line',description:'Browse the central Gordon records. Possible matches are kept separate until the evidence connects them.'},
 dad:{title:'Paternal',long:'Paternal branches',description:'Gordon, Toomire, Downey, and Parker historical profiles.'},
 mom:{title:'Maternal',long:'Maternal branches',description:'Nielsen, Kruckeberg, Bradley, and Doyle records. Candidate connections are labeled separately.'},
 research:{title:'Research',long:'Chester County research',description:'A separate historical cluster. Similar names and documented dealings do not establish family relationships.'},
 all:{title:'All people',long:'All historical profiles',description:'Browse every person by branch. Select a name to see their family connections and evidence.'}
};
const anchors={gordon:gordon[0],dad:'roy-r-gordon',mom:'diane-bradley',research:'magdalena-wampole-gordon'};
const labels={dad:'Paternal',mom:'Maternal',research:'Chester County research'};
const byGroup={
 dad:[['Gordon & Toomire',p=>!p.id.includes('parker')],['Parker',p=>p.id.includes('parker')]],
 mom:[['Doyle research',p=>p.id.includes('doyle')||p.id==='maternal-grandfather'],['Nielsen, Bradley & Kruckeberg',p=>!p.id.includes('doyle')&&p.id!=='maternal-grandfather']],
 research:[['Chester County research',()=>true]]
};
const el=(tag,text,cls)=>{
 const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;
};
const route=(branch,id,view)=>'?branch='+encodeURIComponent(branch)+(view==='directory'?'&view=directory':'')+(id?'#'+encodeURIComponent(id):'');
function link(text,branch,id,cls,view){
 const a=el('a',text,cls);a.href=route(branch,id,view);a.dataset.route='true';return a;
}
function view(){
 const params=new URLSearchParams(location.search), raw=params.get('branch');
 let id;
 try{id=decodeURIComponent(location.hash.slice(1));}catch{id='';}
 if(!people.has(id))id=null;
 if(!raw&&!location.hash)id=gordon[0];
 if(!id&&params.get('view')!=='directory'&&Object.hasOwn(anchors,raw))id=anchors[raw];
 const requested=Object.hasOwn(branches,raw)?raw:null;
 const inferred=id?(gordon.includes(id)?'gordon':people.get(id).branch):'gordon';
 return {branch:requested&&(!id||includes(requested,people.get(id)))?requested:inferred,id};
}
let state;
function includes(branch,p){return branch==='all'||(branch==='gordon'?gordon.includes(p.id):p.branch===branch);}
function date(p){
 if(!p.year||/^(?:Birth year|Dates) unknown$/.test(p.year))return 'Dates unknown';
 return p.year;
}
const sortNames=(a,b)=>a.name.localeCompare(b.name,undefined,{sensitivity:'base'});
const matches=(p,q)=>q.every(w=>(p.name+' '+p.id+' '+p.role).toLowerCase().includes(w));
function groups(branch,query=[]){
 const pool=data.people.filter(p=>includes(branch,p)&&matches(p,query));
 if(branch==='gordon')return [
  ['1943 West Virginia record','dad',gordon.slice(0,4).map(id=>people.get(id)).filter(p=>pool.includes(p))],
  ['1916 Ohio marriage index','dad',gordon.slice(4).map(id=>people.get(id)).filter(p=>pool.includes(p))]
 ];
 if(branch==='all')return Object.keys(labels).map(b=>[labels[b],b,pool.filter(p=>p.branch===b).sort(sortNames)]);
 return byGroup[branch].map(([label,condition])=>[label,branch,pool.filter(condition).sort(sortNames)]);
}
function list(into,branch,query=[]){
 const groupList=groups(branch,query).filter(([, ,ps])=>ps.length);
 for(const [title,tone,ps] of groupList){
  const sec=el('section',undefined,'group branch-'+tone);sec.append(el('h3',title));
  const ul=el('ul');
  for(const p of ps){
   const a=link(p.name,branch,p.id,'list-person');
   if(state.id===p.id)a.setAttribute('aria-current','page');
   a.append(el('span',date(p)));
   const li=el('li');li.append(a);ul.append(li);
  }
  sec.append(ul);into.append(sec);
 }
 if(!groupList.length)into.append(el('p','No people match that search.'));
}
function renderSidebar(){
 const q=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
 catalogue.classList.toggle('searching',q.length>0);
 directory.replaceChildren();
 if(q.length)directory.append(el('p','Results across all branches'));
 list(directory,q.length?'all':state.branch,q);
}
function renderNav(){
 nav.replaceChildren();
 for(const [key,branch] of Object.entries(branches)){
  const a=link(branch.title,key);
  if(key===state.branch)a.setAttribute('aria-current','page');
  nav.append(a);
 }
}
function relation(edge,id){
 if(edge.kind==='association')return 'Documented associations';
 if(/^Possible same person/i.test(edge.label))return 'Possible identity matches';
 if(/sibling|^Brothers$/i.test(edge.label))return 'Siblings';
 if(/^Spouses/i.test(edge.label))return 'Spouse';
 if(/^(Father|Mother|Likely mother|Possible parent|Parent in)/i.test(edge.label))return edge.b===id?'Parents':'Children';
 return 'Other connections';
}
const relationshipOrder=['Parents','Spouse','Children','Siblings','Other connections','Possible identity matches','Documented associations'];
function edgeNote(edge,id,section){
 if(section==='Children'){
  if(edge.kind==='candidate')return 'Possible child';
  const source=edge.label.split(' · ')[1];return source?'Child · '+source:'Child';
 }
 if(section==='Possible identity matches')return 'Unproved identity match';
 if(section==='Documented associations')return 'Association, not kinship';
 if(edge.kind==='candidate'&&!/possible|likely|provisional/i.test(edge.label))return edge.label+' · unproved';
 return edge.label;
}
function citationList(arr){
 const ul=el('ul');
 for(const [name,href] of arr||[]){
  const u=new URL(href);if(u.protocol!=='https:')continue;
  const li=el('li'),a=el('a',name);a.href=u.href;a.rel='noopener noreferrer';a.target='_blank';li.append(a);ul.append(li);
 }
 return ul;
}
function evidence(p){
 const sec=el('section',undefined,'sources');sec.append(el('h2','Evidence'));
 const entries=evidenceRecords.filter(r=>r.people.includes(p.id));
 if(p.evidence)sec.append(el('p',p.evidence,'intro'));
 for(const r of entries){
  const card=el('details');
  card.append(el('summary',r.title),el('p',r.status,'intro'));
  const dl=el('dl');for(const [term,definition] of r.fields)dl.append(el('dt',term),el('dd',definition));
  card.append(dl);
  if(r.caveat)card.append(el('p',r.caveat,'intro'));
  card.append(citationList(r.sources));sec.append(card);
 }
 const existing=new Set(entries.flatMap(r=>r.sources.map(s=>s[1])));
 sec.append(citationList(p.sources.filter(s=>!existing.has(s[1]))));
 return sec;
}
function relationshipCard(edge,section,p){
 const other=people.get(edge.a===p.id?edge.b:edge.a);
 const branch=includes(state.branch,other)?state.branch:other.branch;
 const a=link(undefined,branch,other.id,'card branch-'+other.branch+' '+edge.kind);
 a.append(el('strong',other.name),el('span',date(other)),el('span',edgeNote(edge,p.id,section),'edge-note'));
 return a;
}
function treeView(p,pairs){
 const section=el('section',undefined,'connected-tree branch-'+p.branch);
 const title=el('h2','Family tree');section.append(title);
 const mother=el('p','Tap any person to follow their branch. Dashed lines are unproved.','intro');section.append(mother);
 const parents=pairs.filter(e=>relation(e,p.id)==='Parents');
 const children=pairs.filter(e=>relation(e,p.id)==='Children');
 function lane(entries,label,direction){
  const div=el('div',undefined,'tree-generation '+direction);
  div.append(el('h3',label));
  const ul=el('ul',undefined,'tree-nodes');
  for(const edge of entries){
   const li=el('li',undefined,edge.kind==='candidate'?'unproved':'');
   li.append(relationshipCard(edge,label,p));ul.append(li);
  }
  div.append(ul);return div;
 }
 if(parents.length)section.append(lane(parents,'Parents','tree-parents'));
 const row=el('div',undefined,'tree-focus');
 const subject=el('div',undefined,'tree-subject');
 subject.append(el('span','Selected person'),el('strong',p.name),el('span',date(p)));row.append(subject);
 section.append(row);
 if(children.length)section.append(lane(children,'Children','tree-children'));
 if(!parents.length&&!children.length)section.append(el('p','No parent or child is linked for this person in the public records shown here.','intro'));
 return section;
}
function profile(p){
 const header=el('header',undefined,'hero branch-'+p.branch);
 header.append(el('p',labels[p.branch],'eyebrow'),el('h1',p.name),el('p',date(p),'fact'),el('p',p.role,'profile-role'));
 main.append(header);
 const pairs=data.edges.filter(e=>e.a===p.id||e.b===p.id);
 main.append(treeView(p,pairs));
 const sections=relationshipOrder.filter(label=>!['Parents','Children'].includes(label));
 const sec=el('section',undefined,'relationships');sec.append(el('h2','Other connections'));
 const extras=pairs.filter(e=>sections.includes(relation(e,p.id)));
 if(extras.length){
  const key=el('ul',undefined,'key');
  for(const [type,label] of [['confirmed','Recorded'],['candidate','Unproved'],['association','Not kinship']]){
   const li=el('li',undefined,type);li.append(el('i'),label);key.append(li);
  }
  sec.append(key);
 }
 for(const section of sections){
  const relevant=extras.filter(e=>relation(e,p.id)===section);if(!relevant.length)continue;
  const tier=el('section',undefined,'tier'), cards=el('ul',undefined,'cards');
  tier.append(el('h3',section));
  for(const edge of relevant){
   const li=el('li');li.append(relationshipCard(edge,section,p));cards.append(li);
  }
  tier.append(cards);sec.append(tier);
 }
 if(extras.length)main.append(sec);
 main.append(evidence(p),link('Browse '+branches[state.branch].long,state.branch,null,'back','directory'));
}
function branchHome(){
 const branch=branches[state.branch], header=el('header',undefined,'hero');
 header.append(el('p','People directory','eyebrow'),el('h1',branch.long),el('p',branch.description,'intro'));
 const listing=el('div',undefined,'main-directory');list(listing,state.branch);
 main.append(header,listing);
 if(Object.hasOwn(anchors,state.branch))header.append(link('Open visual tree',state.branch,anchors[state.branch],'back'));
}
function render({move=false}={}){
 state=view();main.replaceChildren();
 if(state.id)profile(people.get(state.id));else branchHome();
 document.title=state.id?people.get(state.id).name+' | Gordon family tree':'Gordon family tree | '+branches[state.branch].long;
 renderNav();renderSidebar();
 if(move){main.focus({preventScroll:true});window.scrollTo(0,0);}
}
document.addEventListener('click',event=>{
 const a=event.target.closest('a[data-route]');
 if(!a||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();history.pushState(null,'',a.href);search.value='';render({move:true});
});
search.addEventListener('input',renderSidebar);
search.addEventListener('keydown',e=>{
 if(e.key==='Enter'){const first=directory.querySelector('a');if(first){e.preventDefault();first.click();}}
 if(e.key==='Escape'){search.value='';renderSidebar();}
});
window.addEventListener('popstate',()=>{search.value='';render();});
render();
})();
