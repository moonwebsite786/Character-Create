import {cast,lengths,perform} from './expressions.js'

export function creatorPoses({get,prepare,save,changed}){
 const $=id=>document.getElementById(id)
 const ui=document.createElement('div')
 ui.id='poseStudio'
 ui.innerHTML=`<strong>Expression mesh</strong>
 <select id="creatorPose" aria-label="Expression mesh"><option value="">Original · edit anchors</option></select>
 <div id="poseTools" hidden>
 <div class="poseRow"><button id="previewPose">▶ Play</button><button id="basePose">Edit anchors</button></div>
 <label>Pose time <output id="posePercent">42%</output><input type="range" min="5" max="95" value="42" id="poseTime"></label>
 <label>Brush radius <output id="brushPercent">5%</output><input type="range" min="1" max="20" value="5" id="poseBrush"></label>
 <label><input type="checkbox" id="poseWire" checked> Triangle mesh</label>
 <div class="poseRow"><button id="backPin">Undo</button><button id="nextPin">Redo</button><button id="resetPins">Reset pose</button></div>
 <p id="pinInfo" role="status"></p>
 <button id="savePins" class="primary">Save all poses</button>
 <p>Drag points on the left. Use Face zoom for fine edits. Changes appear in Live preview.</p>
 </div>`
 document.querySelector('aside').prepend(ui)
 const pick=$('creatorPose')
 cast.forEach((n,i)=>pick.add(new Option(String(i+1).padStart(2,'0')+'   '+n,n)))
 const overlay=document.createElement('canvas')
 overlay.id='poseOverlay';overlay.hidden=true;$('art').append(overlay)
 const ctx=overlay.getContext('2d')
 let edits={},prefs={},state={},playing=false,start=0,drag,dirty=false,history={},future={},target,verts=[],frame=0
 const name=()=>pick.value
 const pins=()=>edits[name()]||[]
 const stack=map=>map[name()]??=[]
 function update(){
  $('pinInfo').textContent=pins().length+' / 256 edits'+(dirty?' · Unsaved':'')
  $('previewPose').textContent=playing?'Ⅱ Pause':'▶ Play'
  $('backPin').disabled=!stack(history).length
  $('nextPin').disabled=!stack(future).length
  $('savePins').disabled=$('save').disabled
 }
 new MutationObserver(update).observe($('save'),{attributes:true,attributeFilter:['disabled']})
 function repaint(){
  if(frame)return
  frame=requestAnimationFrame(()=>{frame=0;paint()})
 }
 function paint(){
  const {player,pkg,transform,src}=get()
  if(!name()||!player||!transform)return
  const {rest,tris}=player.controlMesh(),{width:w,height:h}=pkg.rig.image
  const {s,x,y}=transform,W=overlay.clientWidth,H=overlay.clientHeight
  overlay.width=W;overlay.height=H
  const sx=s*src.canvas.width/w,sy=s*src.canvas.height/h
  const pts=new Float32Array(rest.length)
  const list=pins(),unit=Math.min(w,h)
  for(let j=0;j<rest.length;j+=2){
   let a=rest[j],b=rest[j+1]
   for(const [u,v,dx,dy,r] of list){
    const f=1-((rest[j]-u*w)**2+(rest[j+1]-v*h)**2)/(unit*r)**2
    if(f>0){a+=dx*w*f*f;b+=dy*h*f*f}
   }
   pts[j]=x+a*sx;pts[j+1]=y+b*sy
  }
  verts=pts
  ctx.strokeStyle='rgba(95,225,236,.22)';ctx.lineWidth=.6;ctx.beginPath()
  if($('poseWire').checked)for(let k=0;k<tris.length;k+=3){
   const a=tris[k]*2,b=tris[k+1]*2,c=tris[k+2]*2
   if(pts[a]<-32||pts[a]>W+32||pts[a+1]<-32||pts[a+1]>H+32)continue
   if(k%192===0){ctx.stroke();ctx.beginPath()}
   ctx.moveTo(pts[a],pts[a+1]);ctx.lineTo(pts[b],pts[b+1]);ctx.lineTo(pts[c],pts[c+1]);ctx.closePath()
  }
  ctx.stroke();ctx.fillStyle='#ccffffab'
  for(let j=0;j<pts.length;j+=2)ctx.fillRect(Math.round(pts[j]),Math.round(pts[j+1]),1.4,1.4)
  if(target!=null&&target<pts.length){
   const a=pts[target],b=pts[target+1]
   ctx.strokeStyle='#fff';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(a,b,unit*sx*+$('poseBrush').value/100,0,7);ctx.stroke()
   ctx.fillStyle='#ffb246';ctx.beginPath();ctx.arc(a,b,5,0,7);ctx.fill();ctx.stroke()
  }
 }
 function nearest(e){
  let id=null,best=18**2
  for(let j=0;j<verts.length;j+=2){
   const d=(verts[j]-e.offsetX)**2+(verts[j+1]-e.offsetY)**2
   if(d<best){id=j;best=d}
  }
  return id
 }
 function remember(){
  const past=stack(history);past.push(pins());if(past.length>50)past.shift()
  future[name()]=[];dirty=true
 }
 overlay.onpointerdown=e=>{
  const j=nearest(e)
  if(j==null)return
  if(pins().length>=256){$('pinInfo').textContent='Edit limit reached. Undo or reset this pose.';return}
  const {player,pkg,transform,src}=get()
  const {rest}=player.controlMesh(),{width:w,height:h}=pkg.rig.image
  const W=transform.s*src.canvas.width,H=transform.s*src.canvas.height
  target=j;playing=false
  drag={x:e.offsetX,y:e.offsetY,W,H,u:rest[j]/w,v:rest[j+1]/h,old:pins(),r:+$('poseBrush').value/100}
  overlay.setPointerCapture(e.pointerId);update();repaint()
 }
 overlay.onpointermove=e=>{
  if(!drag){const j=nearest(e);if(target!==j){target=j;repaint()}return}
  const {x,y,W,H,u,v,r,old}=drag,dx=e.offsetX-x,dy=e.offsetY-y
  const length=Math.hypot(dx,dy)
  if(!drag.moved){if(length<1)return;remember();drag.moved=true}
  const gain=Math.min(1,.53*r*Math.min(W,H)/length)
  edits[name()]=old.concat([[u,v,gain*dx/W,gain*dy/H,r].map(n=>+n.toFixed(6))])
  update();repaint()
 }
 overlay.onlostpointercapture=()=>{if(drag?.moved)changed();drag=null}
 function restore(from,to){
  if(!stack(from).length)return
  stack(to).push(pins());edits[name()]=stack(from).pop();dirty=true;update();repaint();changed()
 }
 $('backPin').onclick=()=>restore(history,future)
 $('nextPin').onclick=()=>restore(future,history)
 $('resetPins').onclick=()=>{remember();edits[name()]=[];update();repaint();changed()}
 $('savePins').onclick=()=>{if(!$('save').disabled)save()}
 $('previewPose').onclick=()=>{playing=!playing;start=performance.now();update()}
 $('poseTime').oninput=()=>{playing=false;$('posePercent').value=$('poseTime').value+'%';update()}
 $('poseWire').onchange=repaint
 $('poseBrush').oninput=()=>{$('brushPercent').value=$('poseBrush').value+'%';repaint()}
 function choose(n){
  pick.value=n;playing=false;drag=null;target=null;state={};verts=[]
  overlay.hidden=$('poseTools').hidden=!n
  $('art').classList.toggle('poseActive',!!n)
  if(n)prepare()
  update();repaint()
 }
 pick.onchange=()=>choose(name())
 const exit=()=>{if(name())choose('')}
 $('basePose').onclick=exit
 for(const id of ['parts','irisEdit','test','scrub','review','pairSteps','finishBox'])$(id)?.addEventListener('pointerdown',exit,true)
 function preview(t){
  if(!name())return false
  const {player,pkg}=get()
  const m=name(),seconds=prefs.emotionTime?.[m]||lengths[cast.indexOf(m)]
  const age=playing?((t-start)/1000)%seconds:seconds*$('poseTime').value/100
  if(playing){$('poseTime').value=Math.round(100*age/seconds);$('posePercent').value=$('poseTime').value+'%'}
  const out={}
  perform(out,{m,age,seconds,t,settings:prefs,rig:pkg.rig,state,energy:0,strength:prefs.comfort==='still'?0:prefs.comfort==='reduced'?.17:1,blink:()=>1,manualEyes:false,look:[0,0],testing:false})
  out.meshPins=pins()
  if(!playing)out.poseMix=1
  player.setParameters(out)
  return true
 }
 return {preview,repaint,exit,
  reset(draft){
   exit();history={};future={};dirty=false
   const key='ts.poses.v1.ts.mesh.project.'+draft?.id
   let saved={}
   if(draft?.id&&!(draft.live&&new URLSearchParams(location.search).has('fromLive')))try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch{}
   prefs={energy:1,lips:true,physics:1,tears:1,flush:1,...draft?.live,...saved}
   edits=structuredClone(prefs.meshEdits??draft?.settings?.meshEdits??{})
   pick.disabled=true
  },
  ready(pack,draft){
   const size=draft?.liveSize
   if(size&&prefs.zones){
    const sx=pack.rig.image.width/size.width,sy=pack.rig.image.height/size.height
    pack.rig.tsZones=prefs.zones.map(z=>({...z,cx:z.cx*sx,cy:z.cy*sy,rx:z.rx*sx,ry:z.ry*sy,dx:z.dx*sx,dy:z.dy*sy}))
   }else if(!pack.rig.tsZones)pack.rig.tsZones=(pack.manifest.motion||[]).map(([name,cx,cy,rx,ry,dx,dy])=>({name,cx,cy,rx,ry,dx,dy,power:1}))
   pick.disabled=false;target=null;repaint()
  },
  get edits(){return edits},
  get exportSettings(){
   const {emotionMix,emotionTime,poseControls}=prefs
   return {emotionMix,emotionTime,poseControls,meshEdits:edits,softExpressions:true}
  },
  get active(){return name()},
  get dirty(){return dirty},
  saved(){dirty=false;update()}
 }
}
