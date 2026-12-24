// Keep the live WebGL scene mounted while the Creator owns the edit controls.
export function startSculpt({session,cast,select,canvas,mesh,image,view,settings,camera,finish}){
 const panel=document.createElement('iframe')
 panel.id='meshPanel';panel.title='Mesh Creator'
 const surface=document.createElement('canvas'),ctx=surface.getContext('2d',{willReadFrequently:true})
 surface.id='meshSurface'
 const {width:w,height:h}=image,unit=Math.min(w,h)
 let raf,drag,points=[],hover=-1,pan
 const undo=[],redo=[],locks=new Set(),selection=new Set()
 const pins=()=>session.draft[session.name]||[]
 function close(save){
  if(!finish(save))return false
  cancelAnimationFrame(raf);panel.remove();surface.remove()
  document.body.classList.remove('sculpting');camera()
  return true
 }
 panel.mountMesh=()=>{
  const doc=panel.contentDocument
  doc.body.innerHTML=`<style>
  *{box-sizing:border-box}body{margin:0;padding:22px;background:#1b1823;color:#f8f3ff;font:14px system-ui;color-scheme:dark}
  small{color:#d2b5ff;letter-spacing:2px;font-size:11px}h2{font:26px Georgia;margin:8px 0 18px}
  button,select{padding:11px 8px;border-radius:10px;border:1px solid #50465f;background:#2e283b;color:inherit;font:600 13px system-ui;cursor:pointer}
  button:hover{border-color:#d5bcff}button:disabled{opacity:.45}select,#save{width:100%;font-size:15px}
  div{display:flex;gap:7px;margin:11px 0}button{flex:1}label{display:block;margin-top:14px}output{float:right;color:#d4b6ff}
  input{accent-color:#c59cff}input[type=range]{width:100%;margin:10px 0}p{font-size:13px;line-height:1.5;color:#bdb6cd}
  #save{background:#d8bdff;color:#281b38;margin-top:12px}#status{color:#93e3cc}hr{border:0;border-top:1px solid #40384c;margin:16px 0}
  </style><small>MESH CREATOR</small><h2>Expression mesh</h2>
  <select aria-label="Expression" id="pose"></select>
  <div><button id="play">▶ Preview</button><button id="compare">Hold original</button></div>
  <label>Pose time <output id="at">42%</output><input type="range" id="phase" min="5" max="95" value="42"></label>
  <hr><label>Brush radius <output id="size">5%</output><input type="range" id="radius" min="1" max="20" value="5"></label>
  <div><button id="minus">− Zoom</button><button id="fit">Fit</button><button id="plus">+ Zoom</button></div>
  <label><input id="wire" type="checkbox" checked> Triangle mesh</label>
  <label><input id="multi" type="checkbox"> Select multiple points</label>
  <div><button id="lock">Lock selected</button><button id="clear">Clear selection</button></div>
  <div><button id="undo">Undo</button><button id="redo">Redo</button><button id="reset">Reset pose</button></div>
  <p id="status" role="status"></p>
  <button id="save">Save changes & return</button><div><button id="cancel">Cancel</button></div>
  <p>Drag a vertex to shape this pose. Scroll to zoom. Right-drag or Alt-drag to pan. Shift-click to select a group. Locks protect points during this session.</p>`
  const $=id=>doc.getElementById(id)
  for(const n of cast)$('pose').add(new Option(n,n))
  $('pose').value=session.name
  function update(){
   $('status').textContent=pins().length+(pins().length===1?' edit · ':' edits · ')+selection.size+' selected · '+locks.size+' locked'
   $('undo').disabled=!undo.length;$('redo').disabled=!redo.length
   $('lock').textContent=selection.size&&[...selection].every(j=>locks.has(j))?'Unlock selected':'Lock selected'
   $('play').textContent=session.hold?'▶ Preview':'Ⅱ Edit'
  }
  function hold(){session.hold=true;update()}
  function change(n){selection.clear();$('pose').value=n;select(n);hold()}
  $('pose').onchange=()=>change($('pose').value)
  $('phase').oninput=()=>{session.phase=+$('phase').value/100;$('at').value=$('phase').value+'%';hold()}
  $('radius').oninput=()=>$('size').value=$('radius').value+'%'
  $('play').onclick=()=>{session.hold=!session.hold;if(!session.hold)select(session.name);update()}
  $('save').onclick=()=>{if(!close(true))$('status').textContent='Storage full. Edits are still open.'}
  $('cancel').onclick=()=>close(false)
  $('compare').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);session.compare=true}
  $('compare').onlostpointercapture=()=>session.compare=false
  function push(){undo.push([session.name,pins()]);if(undo.length>80)undo.shift();redo.length=0}
  function restore(from,to){
   if(!from.length)return
   const [n,data]=from.pop();to.push([n,session.draft[n]||[]]);session.draft[n]=data;change(n)
  }
  $('undo').onclick=()=>restore(undo,redo);$('redo').onclick=()=>restore(redo,undo)
  $('reset').onclick=()=>{push();session.draft[session.name]=[];hold()}
  $('lock').onclick=()=>{
   const unlock=[...selection].every(j=>locks.has(j))
   for(const j of selection)unlock?locks.delete(j):locks.add(j)
   selection.clear();update()
  }
  $('clear').onclick=()=>{selection.clear();update()}
  const zoom=(factor,x=surface.width/2,y=surface.height/2)=>{
   const old=settings.zoom
   settings.zoom=Math.max(.6,Math.min(7,old*factor))
   const delta=1-settings.zoom/old
   settings.x+=delta*((x-surface.width/2)/surface.width-settings.x)
   settings.y+=delta*((y-surface.height/2)/surface.height-settings.y)
   camera()
  }
  $('minus').onclick=()=>zoom(.8);$('plus').onclick=()=>zoom(1.25)
  $('fit').onclick=()=>{Object.assign(settings,{zoom:1,x:0,y:0});camera()}
  surface.onwheel=e=>{e.preventDefault();e.stopPropagation();zoom(Math.exp(-e.deltaY*.001),e.offsetX,e.offsetY)}
  function nearest(e){
   let near=-1,d=18**2
   for(let j=0;j<points.length;j+=2){
    const dist=(points[j]-e.offsetX)**2+(points[j+1]-e.offsetY)**2
    if(dist<d){d=dist;near=j}
   }
   return near
  }
  surface.oncontextmenu=e=>e.preventDefault()
  surface.onpointerdown=e=>{
   surface.setPointerCapture(e.pointerId)
   if(e.button===2||e.altKey){pan=[e.offsetX,e.offsetY,settings.x,settings.y];return}
   if(!session.hold){hold();return}
   const j=nearest(e)
   if(j<0)return
   if(e.shiftKey||$('multi').checked&&!selection.has(j)){
    selection.has(j)?selection.delete(j):selection.add(j);update();return
   }
   if(!selection.has(j)){selection.clear();selection.add(j)}
   if(locks.has(j)){update();return}
   const ids=[...selection].filter(k=>!locks.has(k))
   if(ids.length+pins().length>256){$('status').textContent='256 edits per pose. Undo or reset first.';return}
   drag={x:e.offsetX,y:e.offsetY,ids,base:pins(),moved:false}
   update()
  }
  surface.onpointermove=e=>{
   if(pan){
    settings.x=pan[2]+(e.offsetX-pan[0])/surface.width
    settings.y=pan[3]+(e.offsetY-pan[1])/surface.height;camera();return
   }
   if(!drag){hover=nearest(e);return}
   const {rest}=mesh(),{scale}=view()
   const dx=(e.offsetX-drag.x)/scale,dy=(e.offsetY-drag.y)/scale
   if(!drag.moved){if(Math.hypot(dx,dy)*scale<1)return;push();drag.moved=true}
   const changes=[]
   for(const j of drag.ids){
    let radius=unit*$('radius').value/100
    for(const k of locks)radius=Math.min(radius,Math.hypot(rest[j]-rest[k],rest[j+1]-rest[k]))
    if(!radius)continue
    let sum=0
    for(const k of drag.ids)sum+=Math.max(0,1-((rest[j]-rest[k])**2+(rest[j+1]-rest[k+1])**2)/radius**2)**2
    const f=Math.min(1,radius*.53/Math.hypot(dx,dy))/sum
    changes.push([rest[j]/w,rest[j+1]/h,dx*f/w,dy*f/h,radius/unit].map(v=>+v.toFixed(6)))
   }
   session.draft[session.name]=drag.base.concat(changes);update()
  }
  surface.onlostpointercapture=()=>{drag=pan=null}
  let lastDraw=0,lastKey
  function draw(now=0){
   raf=requestAnimationFrame(draw)
   if(now-lastDraw<75)return
   lastDraw=now
   const key=[session.revision,session.compare,hover,...selection,'locks',...locks,$('radius').value,$('wire').checked,canvas.clientWidth,canvas.clientHeight].join(':')
   if(lastKey===key)return
   lastKey=key
   if(surface.width!==canvas.clientWidth||surface.height!==canvas.clientHeight){
    surface.width=canvas.clientWidth;surface.height=canvas.clientHeight
   }
   ctx.clearRect(0,0,surface.width,surface.height)
   if(!session.hold||session.compare)return
   const {pos,tris}=mesh(),{scale,ox,oy}=view()
   if(points.length!==pos.length)points=new Float32Array(pos.length)
   for(let j=0;j<pos.length;j+=2){points[j]=pos[j]*scale+ox;points[j+1]=pos[j+1]*scale+oy}
   if($('wire').checked){
    ctx.strokeStyle='rgba(115,247,247,.14)';ctx.lineWidth=.65;ctx.beginPath()
    for(let k=0;k<tris.length;k+=3){
     const a=2*tris[k],b=2*tris[k+1],c=2*tris[k+2]
     if(points[a]<-30||points[a]>surface.width+30||points[a+1]<-30||points[a+1]>surface.height+30)continue
     if(k%192===0){ctx.stroke();ctx.beginPath()}
     ctx.moveTo(points[a],points[a+1]);ctx.lineTo(points[b],points[b+1]);ctx.lineTo(points[c],points[c+1]);ctx.closePath()
    }
    ctx.stroke()
   }
   ctx.fillStyle='#c7ffff77'
   for(let j=0;j<points.length;j+=2)ctx.fillRect(Math.round(points[j]),Math.round(points[j+1]),1,1)
   for(const j of new Set([...locks,...selection,hover])){
    if(j<0)continue
    ctx.fillStyle=locks.has(j)?'#ff7980':'#ffcf68';ctx.beginPath();ctx.arc(points[j],points[j+1],5,0,7);ctx.fill()
    if(j===hover){ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(points[j],points[j+1],unit*scale*$('radius').value/100,0,7);ctx.stroke()}
   }
  }
  update();camera();draw()
 }
 panel.src='create.html?currentMesh'
 document.body.classList.add('sculpting')
 document.querySelector('main').append(panel);canvas.parentElement.append(surface)
}
