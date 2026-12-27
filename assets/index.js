'use strict';
const controls=document.querySelector('#filterbar');
const filters=[...document.querySelectorAll('[data-filter]')];
const cards=[...document.querySelectorAll('.project[data-categories]')];
const supported=filters.map(f=>f.dataset.filter);
function setFilter(category) {
  if (!supported.includes(category)) throw new Error('Unknown category');
  let visible=0;
  for (const card of cards) {
    card.hidden=category!=='All'&&!card.dataset.categories.split('|').includes(category);
    if (!card.hidden) visible++;
  }
  for (const f of filters) f.setAttribute('aria-pressed',String(f.dataset.filter===category));
  document.querySelector('#result-count').textContent=visible+' '+(visible===1?'project':'projects');
  return {category,visible,projectIds:cards.filter(c=>!c.hidden).map(c=>c.id)};
}
controls.style.display='';
for (const f of filters) f.addEventListener('click',()=>setFilter(f.dataset.filter));
const registry=document.modelContext;
if (typeof registry?.registerTool==='function') {
  const controller=new AbortController();
  const readPortfolio=async()=>{
    const r=await fetch('/portfolio.json');
    if (!r.ok) throw new Error('Portfolio unavailable');
    return r.json();
  };
  const register=(tool)=>{
    try {Promise.resolve(registry.registerTool(tool,{signal:controller.signal})).catch(()=>{});}
    catch {}
  };
  register({name:'list_engineering_projects',title:'List engineering projects',description:'Read the portfolio project index, including role, delivery status and evidence level.',annotations:{readOnlyHint:true},inputSchema:{type:'object',properties:{},additionalProperties:false},async execute(input){
    if (!input || typeof input!=='object'||Array.isArray(input)||Object.keys(input).length) throw new Error('Expected an empty object');
    const d=await readPortfolio();
    return {lastReviewed:d.lastReviewed,projects:d.projects.map(({id,name,status,role,evidenceLevel,url})=>({id,name,status,role,evidenceLevel,url}))};
  }});
  register({name:'read_project_evidence',title:'Read project evidence',description:'Return the complete portfolio record for one listed project, with evidence links and limits.',annotations:{readOnlyHint:true},inputSchema:{type:'object',properties:{id:{type:'string',enum:cards.map(c=>c.id)}},required:['id'],additionalProperties:false},async execute(input){
    if (!input || typeof input!=='object'||Object.keys(input).length!==1||!cards.some(c=>c.id===input.id)) throw new Error('Unknown project ID');
    const d=await readPortfolio();return d.projects.find(p=>p.id===input.id);
  }});
  register({name:'filter_visible_projects',title:'Filter portfolio',description:'Change the visible project cards in the current page by engineering category. No data is modified.',inputSchema:{type:'object',properties:{category:{type:'string',enum:supported}},required:['category'],additionalProperties:false},execute(input){
    if (!input||typeof input!=='object'||Object.keys(input).length!==1) throw new Error('Expected a category');
    return setFilter(input.category);
  }});
  window.addEventListener('pagehide',()=>controller.abort(),{once:true});
}
