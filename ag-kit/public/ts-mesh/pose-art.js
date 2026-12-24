import {unpackRig,openAvatar} from './engine.js'
import {zipSync} from './zip.js'
function surface(w,h){
 const c=document.createElement('canvas')
 c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})
}
// Match nearby hair and face contours. Exclude the areas being replaced.
function offset(base,next,rig){
 const {width:w,height:h}=rig.image
 const a=base.getImageData(0,0,w,h).data,b=next.getImageData(0,0,w,h).data
 const eyes=[rig.face.eyeA,rig.face.eyeB],d=Math.abs(eyes[0].cx-eyes[1].cx)
 const cx=(eyes[0].cx+eyes[1].cx)/2,cy=(eyes[0].cy+eyes[1].cy)/2
 const r=Math.min(48,Math.ceil(.125*d)),stride=Math.max(2,Math.round(d/42)),points=[]
 for(let y=Math.max(r,Math.floor(cy-d));y<Math.min(h-r,cy+d);y+=stride)
 for(let x=Math.max(r,Math.floor(cx-d*1.44));x<Math.min(w-r,cx+d*1.44);x+=stride){
  if(eyes.some(e=>Math.hypot((e.cx-x)/e.rx,(e.cy-y)/e.ry)<1.2)||Math.hypot(x-rig.mouth.cx,y-rig.mouth.cy)<.4*d)continue
  const p=4*(y*w+x)
  if(a[p+3]>200&&Math.abs(a[p+1]-a[p+5])>4)points.push(p)
 }
 let dx=0,dy=0,min=Infinity
 function scan(x,y,n,step){
  for(let j=y-n;j<=y+n;j+=step)for(let i=x-n;i<=x+n;i+=step){
   if(Math.abs(i)>r||Math.abs(j)>r)continue
   const delta=4*(w*j+i);let loss=0
   for(const p of points)loss+=Math.min(70,Math.abs(a[p+1]-b[p+delta+1]))
   if(loss<min){min=loss;dx=i;dy=j}
  }
 }
 if(points.length<24)return [0,0]
 scan(0,0,Math.floor(r/3)*3,3);scan(dx,dy,3,1)
 if(min/points.length>38)throw Error('Artwork differs too much. Match the original crop, head angle and scale.')
 return [dx,dy]
}
export async function patchPose(data,id,file,part){
 const files=unpackRig(data),key='built/sprites/sprites.json',decode=k=>JSON.parse(new TextDecoder().decode(files[k]))
 if(!files[key])throw Error('This rig has no expression sprites.')
 const sprites=decode(key),rig=decode('rig.json'),{width:w,height:h}=rig.image
 const names=['pose'+id+'L','pose'+id+'R','pose'+id+'M']
 for(const name of names){delete sprites.layers[name];delete files['built/sprites/'+name+'.png']}
 if(file){
  if(file.size>32*1024*1024||w*h>18000000)throw Error('Use a smaller portrait.')
  const img=await createImageBitmap(file)
  if(Math.abs(img.width/img.height/(w/h)-1)>.035){img.close();throw Error('Use the same portrait aspect ratio.')}
  const source=surface(w,h),base=surface(w,h)
  source.drawImage(img,0,0,w,h);img.close()
  const original=await createImageBitmap(new Blob([files['built/base.png']]))
  base.drawImage(original,0,0,w,h);original.close()
  const [dx,dy]=offset(base,source,rig)
  for(let n=0;n<3;n++){
   if(part==='eyes'&&n===2||part==='mouth'&&n<2)continue
   const e=[rig.face.eyeA,rig.face.eyeB,rig.mouth.area][n]
   const rx=e.rx*1.12,ry=e.ry*(n===2?.94:1.12)
   const x=Math.max(0,Math.floor(e.cx-rx)),y=Math.max(0,Math.floor(e.cy-ry))
   const width=Math.min(w-x,Math.ceil(rx*2)),height=Math.min(h-y,Math.ceil(ry*2))
   const ctx=surface(width,height);ctx.drawImage(source.canvas,-x-dx,-y-dy)
   ctx.globalCompositeOperation='destination-in';ctx.translate(e.cx-x,e.cy-y);ctx.scale(rx,ry)
   const mask=ctx.createRadialGradient(0,0,0,0,0,1)
   mask.addColorStop(.73,'white');mask.addColorStop(1,'transparent');ctx.fillStyle=mask;ctx.fillRect(-2,-2,4,4)
   sprites.layers[names[n]]=[x,y,width,height]
   const blob=await new Promise(resolve=>ctx.canvas.toBlob(resolve,'image/png'))
   files['built/sprites/'+names[n]+'.png']=new Uint8Array(await blob.arrayBuffer())
  }
 }
 files[key]=new TextEncoder().encode(JSON.stringify(sprites))
 const result=zipSync(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,[v,{level:0}]]))).buffer
 const test=await openAvatar(result);test.release()
 return result
}
