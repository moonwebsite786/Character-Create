import {poses} from './lid-studio.js'
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
export async function alignPair(src,file,obj,reset=true){
 if(file.size>25000000)throw Error('Choose a closed portrait under 25 MB.')
 const image=await createImageBitmap(file),{width:w,height:h}=src.canvas
 if(Math.abs(Math.log(image.width*h/image.height/w))>.12||Math.min(image.width,image.height)<150){image.close();throw Error('Use the same pose and crop as the open portrait.')}
 const can=document.createElement('canvas');can.width=w;can.height=h
 const ctx=can.getContext('2d');ctx.drawImage(image,0,0,w,h);image.close()
 const {fit:f,points:p}=obj
 if(reset||!f.pair){
 const a=src.getImageData(0,0,w,h).data,b=ctx.getImageData(0,0,w,h).data
 const eyes=[0,1].map(i=>{
  const [cx,cy]=p[i],s=Math.max(15,(p[1][0]-p[0][0])*f[i?'rw':'lw'])
  const ring=[]
  for(let j=-16;j<=16;j++)for(let k=-19;k<=19;k++){
   if(Math.abs(j)<9&&Math.abs(k)<14)continue
   const x=Math.round(cx+k*s/21),y=Math.round(cy+j*s/21)
   if(x>s*.24&&x<w-s*.24&&y>s*.24&&y<h-s*.24)ring.push((x+y*w)*4)
  }
  let best=Infinity,dx=0,dy=0
  for(let step=Math.max(1,Math.round(s*.04));;step=Math.max(1,Math.floor(step/2))){
   const X=dx,Y=dy
   for(let x=X-step*4;x<=X+step*4;x+=step)for(let y=Y-step*4;y<=Y+step*4;y+=step){
    if(Math.hypot(x,y)>s*.22)continue
    let err=(Math.abs(x)+Math.abs(y))*.08
    for(const n of ring)err+=Math.min(65,Math.abs(a[n+1]-b[n+1-4*(x+y*w)]))/ring.length
    if(err<best){best=err;dx=x;dy=y}
   }
   if(step===1)break
  }
  return {x:dx,y:dy,size:100,error:Math.round(best)}
 })
 f.pair={eyes,soft:8,pad:12,enabled:true}
 }
 src.pairCanvas=can;src.pairFile=file
}
export function pairedLids({i,f,original,surface,sprites,add,only,rect,x0,x1,cy,sample,scale}){
 const [u,v,W,H]=rect,w=x1-x0,p=f.pair,e=p.eyes[i],z=e.size/100
 const c=surface(W,H),cx=(x0+x1)/2
 c.translate(cx-u+e.x*scale,cy-v+e.y*scale);c.scale(z,z)
 c.drawImage(original.pairCanvas,-cx,-cy,original.canvas.width,original.canvas.height)
 const shut=c.getImageData(0,0,W,H).data
 const cols=[]
 for(let j=0;j<W;j++){
  const x=j+u,t=clamp((x-x0)/w),[a,b]=sample(x0+t*w),arc=4*t*(1-t)
  let y0=(a+b)*.5-v,score=-1,seam=y0
  for(let y=Math.max(0,Math.floor(a-v-.12*w));y<Math.min(H,b-v+.12*w);y++){
   const ink=185-shut[(y*W+j)*4+1]-Math.abs(y-y0)*130/w
   if(ink>score){score=ink;seam=y}
  }
  cols.push({a:a-v,b:b-v,t,arc,seam:seam+.04*w})
 }
 // Fit a smooth quadratic to the ink, ignoring isolated highlights and hair.
 const anchors=[.18,.5,.82].map(t=>{
  const slice=cols.filter(c=>Math.abs(c.t-t)<.11).map(c=>c.seam).sort((a,b)=>a-b)
  return slice[Math.floor(slice.length/2)]??cy-v
 })
 const soft=Math.max(1,w*p.soft/100),pad=w*p.pad/100
 for(const [name,op] of [...poses.map((k,j)=>[k,j/8]),['smile',0],['sad',.62],['angry',.67]]){
  if(only&&only!==name)continue
  const frame=surface(W,H),im=frame.createImageData(W,H)
  for(let j=0;j<W;j++){
   const {a,b,t,arc}=cols[j],edge=Math.min(j+u-x0,x1-j-u)
   if(edge<=-pad)continue
   const r=(t-.5)/.32
   let seam=anchors[1]+r*(anchors[2]-anchors[0])/2+r*r*clamp((anchors[0]+anchors[2])/2-anchors[1],-w*.08,w*.08)
   if(f.mapleNew){
    const q=clamp((t-.5-e.x*scale/w)/z+.5)
    const line=i?378-215*q+175*q*q:508-205*q+109*q*q
    seam=(1060+line)*original.canvas.height/3239+e.y*scale-v
   }else if(f.maple){
    const q=clamp((j+u-(i?854:621)*scale-e.x*scale)/(w*z)+.5+(i?-2:-10)/(i?112:116))
    const m=i?523-76*q+54*q*q:584-90*q+49*q*q
    seam=(m+e.y-(i?17:16))*scale-v
   }
   const roof=Math.min(a-.19*w,cols[Math.floor(W/2)].a+(i?-.29:-.32)*w+(t-.5)*(i?-.23:-.32)*w)
   const floor=Math.max(b,cy-v+w*(.31-(t-.5)*.22))
   const side=Math.max(0,-edge)/w
   const mood=(name==='angry'?1:name==='sad'?-1:0)*(i?-1:1)*(t-.5)*arc*w*.53
   const top=seam+(a+mood-seam)*op,low=Math.max(top,seam+(b-seam)*op)
   for(let y=0;y<H;y++){
    const margin=Math.min(edge+pad+.063*w,y-roof+pad-2*side*side*w,floor-y+pad-side*w*.5)
    if(margin<=0)continue
    const gap=op?smooth((y-top+1)/2)*smooth((low-y+1)/2)*smooth(edge/3):0
    const delta=seam-top
    const below=seam+.094*w-low,offset=y<=top?delta*smooth((y-roof+pad)/Math.max(1,top-roof+pad-.12*w)):below*(1-smooth((y-low)/(Math.abs(below)+.15*w)))
    const fade=f.mapleNew?smooth((edge+.16*w)/(.21*w))*smooth((floor-y+pad)/(.19*w)):1
    const yy=clamp(y+(op?offset*fade:0),0,H-1.001)
    const n=4*(Math.floor(yy)*W+j),m=4*(y*W+j)
    for(let k=0;k<3;k++)im.data[m+k]=shut[n+k]+(shut[n+k+4*W]-shut[n+k])*(yy%1)
    im.data[m+3]=shut[n+3]*smooth(margin/soft)*(1-gap)
   }
  }
  frame.putImageData(im,0,0)
  const key='eyes_'+name+'_'+i;sprites.layers[key]=rect;add('sprites/'+key,frame)
 }
}
