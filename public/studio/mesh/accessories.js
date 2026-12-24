// Two bits per cell, independent of export scale. 1 = fixed, 2 = follows head.
const N=256
export function packMask(values){
 const bytes=new Uint8Array(N*N/4)
 for(let i=0;i<values.length;i++)bytes[i>>2]|=values[i]<<((i%4)*2)
 return bytes.some(Boolean)?btoa(String.fromCharCode(...bytes)):undefined
}
export function unpackMask(str){
 const a=new Uint8Array(N*N)
 if(str?.length===21848){
  const raw=atob(str)
  for(let i=0;i<a.length;i++)a[i]=(raw.charCodeAt(i>>2)>>((i%4)*2))&3
 }
 return a
}
let model
async function select(canvas,x,y,scope){
 const lib=await import('../vision/vision_bundle.mjs')
 model??=await lib.InteractiveSegmenter.createFromOptions(await lib.FilesetResolver.forVisionTasks('../vision/wasm'),{
  baseOptions:{modelAssetPath:'../vision/magic_touch.tflite'},outputCategoryMask:false,outputConfidenceMasks:true
 })
 const {width:w,height:h}=canvas
 const size=scope.w?Math.max(scope.w,scope.h):scope
 const W=Math.round(w*size),H=Math.round(h*size)
 const X=Math.max(0,Math.min(w-W,Math.round(x*w-W/2))),Y=Math.max(0,Math.min(h-H,Math.round(y*h-H/2)))
 const crop=document.createElement('canvas')
 crop.width=W;crop.height=H
 crop.getContext('2d').drawImage(canvas,-X,-Y)
 const result=model.segment(crop,{keypoint:{x:(x*w-X)/W,y:(y*h-Y)/H}})
 try{
  const scores=result.confidenceMasks[0].getAsFloat32Array(),mask=new Uint8Array(N*N)
  for(let i=0;i<mask.length;i++){
   const u=Math.floor((i%N+.5)*w/N)-X,v=Math.floor(((i>>8)+.5)*h/N)-Y
   if(scope.w&&(Math.abs((i%N+.5)/N-x)>scope.w/2||Math.abs(((i>>8)+.5)/N-y)>scope.h/2))continue
   if(u>=0&&v>=0&&u<W&&v<H&&scores[v*W+u]>.65)mask[i]=1
  }
  return mask
 }finally{result.close()}
}
export function accessories(get,commit){
 const button=document.createElement('button')
 button.textContent='AI accessories';button.id='accessories';button.disabled=true
 document.querySelector('#irisEdit').before(button)
 const dlg=document.createElement('dialog')
 dlg.id='accessoryPanel'
 dlg.innerHTML=`<button id="cancelMasks">Cancel</button><strong>Accessory masks</strong>
 <p>Tap one object at a time. Choose Detail for small jewellery. Brush to correct the mask.</p>
 <div><select id="action"><option value="1">Mint · Lock prop</option><option value="2">Gold · Follow head</option></select>
 <select id="tool"><option value="1">AI · Whole portrait</option><option value=".38">AI · Object</option><option value=".16">AI · Detail</option><option value="box">AI · Drag box</option><option value="paint">Brush</option><option value="erase">Erase</option></select>
 <button id="suggest">Suggest accessories</button><button id="back">Undo</button><button id="clear">Clear</button></div>
 <canvas></canvas><footer><span role="status"></span><button class="primary" id="apply">Apply masks</button></footer>`
 document.body.append(dlg)
 const q=s=>dlg.querySelector(s),cv=q('canvas'),ctx=cv.getContext('2d'),msg=q('span')
 const layer=document.createElement('canvas');layer.width=layer.height=N
 const overlay=layer.getContext('2d'),pixels=overlay.createImageData(N,N)
 let values,history,source,auto,busy=false,drag=null,box=null
 function draw(){
  const data=new Uint32Array(pixels.data.buffer)
  for(let i=0;i<values.length;i++)data[i]=[0,0xb4c8ff22,0xc424bcff][values[i]]
  overlay.putImageData(pixels,0,0)
  ctx.clearRect(0,0,cv.width,cv.height);ctx.drawImage(source,0,0)
  ctx.drawImage(layer,0,0,cv.width,cv.height)
  q('#back').disabled=!history.length
  msg.textContent=(100*values.filter(Boolean).length/values.length).toFixed(1)+'% masked · Review before applying'
 }
 function remember(){if(history.length>=20)history.shift();history.push(values.slice())}
 function merge(mask){
  if(!mask.some(Boolean)){msg.textContent='No confident selection. Try a smaller crop or brush.';return}
  remember()
  for(let i=0;i<mask.length;i++)if(mask[i])values[i]=+q('#action').value
  draw()
 }
 button.onclick=()=>{
  const {obj,src}=get()
  if(!src||!obj?.fit)return
  source=src.canvas;auto=obj.accessorySuggestion
  q('#suggest').hidden=!auto
  cv.width=source.width;cv.height=source.height
  values=unpackMask(obj.fit.accessoryMask);history=[];draw();dlg.showModal()
 }
 q('#suggest').onclick=()=>merge(auto)
 q('#clear').onclick=()=>{remember();values.fill(0);draw()}
 q('#back').onclick=()=>{if(history.length)values=history.pop();draw()}
 q('#cancelMasks').onclick=()=>dlg.close()
 dlg.oncancel=e=>{if(busy)e.preventDefault()}
 q('#apply').onclick=()=>{dlg.close();commit(packMask(values))}
 function point(e){
  const r=cv.getBoundingClientRect()
  return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]
 }
 function paint(x,y){
  const [a,b]=drag,steps=Math.ceil(Math.hypot(x-a,y-b)*N)+1
  for(let s=1;s<=steps;s++){
   const u=Math.floor(N*(a+(x-a)*s/steps)),v=Math.floor(N*(b+(y-b)*s/steps))
   for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++)
    if(j*j+k*k<=9&&u+j>=0&&u+j<N)values[(v+k)*N+u+j]=q('#tool').value==='erase'?0:+q('#action').value
  }
  drag=[x,y];draw()
 }
 cv.onpointerdown=async e=>{
  if(busy||!e.isPrimary)return
  const [x,y]=point(e),scope=+q('#tool').value
  if(q('#tool').value==='box'){box=[x,y];cv.setPointerCapture(e.pointerId);return}
  if(!scope){remember();cv.setPointerCapture(e.pointerId);drag=[x,y];paint(x,y);return}
  segment(x,y,scope)
 }
 async function segment(x,y,scope){
  busy=true;msg.textContent='Segmenting on this device…'
  const controls=[...dlg.querySelectorAll('button,select')]
  controls.forEach(b=>b.disabled=true)
  try{merge(await select(source,x,y,scope))}
  catch(err){msg.textContent='AI unavailable. Use Brush or retry.';console.warn(err)}
  finally{busy=false;controls.forEach(b=>b.disabled=false);q('#back').disabled=!history.length}
 }
 cv.onpointermove=e=>{
  if(!e.isPrimary)return
  if(drag)paint(...point(e))
  if(box){
   const [x,y]=point(e)
   draw();ctx.strokeStyle='#acffec';ctx.lineWidth=cv.width/180
   ctx.strokeRect(box[0]*cv.width,box[1]*cv.height,(x-box[0])*cv.width,(y-box[1])*cv.height)
  }
 }
 cv.onpointerup=e=>{
  if(!box||!e.isPrimary)return
  const [a,b]=box,[x,y]=point(e).map(v=>Math.min(1,Math.max(0,v)))
  box=null;draw()
  const w=Math.abs(x-a),h=Math.abs(y-b)
  if(w<.02||h<.02){msg.textContent='Drag a box around the whole object.';return}
  segment((a+x)/2,(b+y)/2,{w,h})
 }
 cv.onlostpointercapture=()=>{drag=null;if(box){box=null;draw()}}
}
