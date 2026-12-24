import {cast,lengths} from './expressions.js'

const key='ts.motionStyles.v1'
const table=fn=>Object.fromEntries(cast.map((m,i)=>[m,fn(i,m)]))
const limit=(x,a,b)=>Math.min(b,Math.max(a,x))
// Portable motion only. Vertex IDs, pixel positions and masks belong to the target.
export function portable(s){
 return {
  emotionMix:table((i,m)=>limit(s.emotionMix?.[m]??1,0,1.25)),
  emotionTime:table((i,m)=>limit(s.emotionTime?.[m]??lengths[i],1,9)),
  poseControls:table((i,m)=>Object.fromEntries(Object.entries(s.poseControls?.[m]||{}).filter(([,v])=>Number.isFinite(v))))
 }
}
export function analyse({points,fit,scan},canvas){
 const [l,r,m]=points,d=Math.hypot(r[0]-l[0],r[1]-l[1])
 const tilt=Math.atan2(r[1]-l[1],r[0]-l[0])
 const animal=fit.motion?.some(([part])=>/ ear$|^Tail$/.test(part))
 const full=d/canvas.height<.16
 const style=animal?'Koharu':full||fit.reader||fit.basket?'Architect':'Balanced'
 const uncertain=!!scan?.flags?.some(flag=>/eyes|lips|face/i.test(flag))||m[1]<=(l[1]+r[1])/2||d<24
 return {style,full,tilt,uncertain,estimated:scan?.shoulders===false,method:fit.anime?'AI landmarks':scan?.method||'Portrait fit'}
}
export function preset(style,analysis){
 if(style!=='Architect')return portable({emotionMix:table(()=>style==='Balanced'?.8:1)})
 const corrections=[{}, {jaw:-.29,heat:-.09},{jaw:-.21,roll:1.3,nod:-1.4},
  {wet:-.35,pout:-.26},{puff:-.55,pout:-.28,roll:3},{heat:-.18},
  {jaw:-.18},{heat:-.12},{},{wet:-.12}]
 const restrained=analysis.full||Math.abs(analysis.tilt)>.2
 return portable({emotionMix:table(i=>[.75,.78,.72,.79,.69,.73,.78,.72,.77,.8][i]),
  emotionTime:table(i=>+(lengths[i]*1.12).toFixed(2)),
  poseControls:table(i=>({ease:restrained?.76:.9,...corrections[i]}))})
}
function library(){
 try{const rows=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(rows)?rows:[]}catch{return []}
}
export function stylePanel(ui,{get,apply,current,tour}){
 const box=document.createElement('details')
 box.id='motionStyles';box.open=true
 box.innerHTML=`<summary>Character style</summary><p id="analysisNote"></p>
 <select aria-label="Animate like" id="like"><option value="Auto">Auto · recommended</option><option>Architect</option><option>Koharu</option><option>Balanced</option></select>
 <div class="poseRow"><button id="useStyle">Apply style</button><button id="keepStyle">Save style</button></div>
 <button id="tour">▶ Preview all 10</button><small role="status" id="styleNote"></small>`
 ui.insertBefore(box,ui.querySelector("#poseTools"))
 const el=id=>box.querySelector('#'+id),pick=el('like')
 function refresh(){
  while(pick.length>4)pick.remove(4)
  for(const row of library())pick.add(new Option('Like '+row.name,row.id))
 }
 refresh()
 let analysis
 function use(){
  const id=pick.value==='Auto'?analysis.style:pick.value
  const row=library().find(r=>r.id===id)
  if(!row&&!['Architect','Koharu','Balanced'].includes(id))return refresh()
  apply(row?portable(row):preset(id,analysis))
  el('styleNote').textContent=(row?.name||id)+' applied · Save draft to keep'
 }
 el('useStyle').onclick=use
 el('keepStyle').onclick=()=>{
  const name=prompt('Style name · saved in this browser',get().name)?.trim().slice(0,55)
  if(!name)return
  const id=crypto.randomUUID()
  try{
   localStorage.setItem(key,JSON.stringify([...library(),{id,name,...portable(current())}]))
   refresh();pick.value=id;el('styleNote').textContent='Saved locally · expression timing, intensity and controls'
  }catch{el('styleNote').textContent='Storage full or unavailable'}
 }
 el('tour').onclick=tour
 return {
  init(auto,requested){
   const {obj,src}=get()
   analysis=analyse(obj,src.canvas)
   refresh();pick.value=[...pick.options].some(o=>o.value===requested)?requested:'Auto'
   el('analysisNote').textContent=analysis.method+' · '+Math.round(analysis.tilt*180/Math.PI)+'° · Suggested '+analysis.style+(analysis.uncertain?' · Check eyes and lips':analysis.estimated?' · Check shoulders':'')
   el('styleNote').textContent=''
   if(auto){
    if(analysis.full&&obj.fit.anime&&!obj.fit.motion)obj.fit.guardProps=true
    use()
   }
  },
  tourLabel(on){el('tour').textContent=on?'■ Stop preview':'▶ Preview all 10'}
 }
}
