export const defaults={feather:8,corner:9,expand:5,blend:90,texture:52,protect:85,iris:6,custom:false,color:'#f9d6cb',strokes:[]}
export const poses=['closed','eighth','quarter','three','half','five','wide','seven']
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
const smooth=t=>(t=clamp(t),t*t*(3-2*t))
const mix=(a,b,t)=>a+(b-a)*t
const median=a=>a.sort((a,b)=>a[1]-b[1])[a.length>>1]
// Reconstruct the local skin field independently for each eye. All distances scale with eye width.
export function paintLids({i,f,original,surface,sprites,add,only,d,rect,x0,x1,cy,sample,ai}){
 const cfg={...defaults,...f['finish'+i]},[u,v,W,H]=rect,w=x1-x0,h=Math.max(1,f[i?'rh':'lh']*d)
 const raw=original.getImageData(u,v,W,H),src=raw.data,plate=surface(W,H),im=plate.createImageData(W,H)
 const pixel=(x,y)=>4*(clamp(Math.round(y-v),0,H-1)*W+clamp(Math.round(x-u),0,W-1))
 const rgb=(x,y)=>{const k=pixel(x,y);return [src[k],src[k+1],src[k+2]]}
 const thick=clamp((f['lash'+i]??.074)*d,w*.055,w*.21),cover=f.cover??1
 const ref=[],tips=[],cols=[],scale=w/100
 for(let n=0;n<=30;n++){
  const x=x0+w*n/30,[t,b]=sample(x)
  if(n>4&&n<26)for(const y of [b+w*.09,b+w*.14,b+w*.19,b+w*.26,t-thick-w*.065]){
   const a=rgb(x,y)
   if(src[pixel(x,y)+3]>220&&a[0]>=a[2]-10&&a[1]>35)ref.push(a)
  }
  for(let dy=-thick;dy<=1;dy+=1)tips.push(rgb(x,t+dy))
 }
 const base=ref.length?ref.sort((a,b)=>a[1]-b[1])[Math.floor(ref.length*.68)]:rgb((x0+x1)/2,cy+h*.86)
 const picked=cfg.color.slice(1).match(/../g).map(a=>parseInt(a,16))
 const ink=tips.sort((a,b)=>a[1]-b[1])[Math.floor(tips.length*.12)]
 const extra=scale*cfg.expand,soft=Math.max(.65,scale*cfg.feather)
 for(let j=0;j<W;j++){
  const x=u+j,z=clamp((x-x0)/w),[t,b]=sample(x0+z*w)
  const skin=(top)=>{
   const list=[]
   for(let n=-3;n<=3;n++)for(const off of [.065,.11,.16]){
    const xx=clamp(x+n*w*.025,x0+.045*w,x1-.045*w),[a,c]=sample(xx)
    const col=rgb(xx,top?a-thick-off*w:c+off*w)
    if(Math.hypot(...col.map((m,q)=>m-base[q]))<64)list.push(col)
   }
   return list.length?median(list):base
  }
  cols.push({t,b,z,upper:skin(true),lower:skin(false)})
 }
 // Read each lash band from the fitted upper contour. Keep pigment and
 // highlights together, without copying the pupil or the whites of the eye.
 const light=c=>.28*c[0]+.57*c[1]+.15*c[2]
 const contrast=Math.max(24,light(base)-light(ink))
 const tone=(x,y)=>clamp((light(base)-light(rgb(x,y)))/contrast)
 const bands=cols.map(({t},j)=>{
  const x=u+j
  let score=0,center=t
  for(let y=Math.floor(t-thick*1.42);y<=t+thick*.24;y++){
   const strength=tone(x,y)*(1-.23*Math.abs(y-t+thick*.42)/thick)
   if(strength>score){score=strength;center=y}
  }
  let lo=center,hi=center
  const edge=Math.max(.34,score*.59)
  while(lo>center-thick*1.22&&tone(x,lo-1)>edge)lo--
  while(hi<t+thick*.27&&hi<center+thick*.84&&tone(x,hi+1)>edge)hi++
  return {lo,hi,score}
 })
 const span=Math.max(2,Math.round(w*.04))
 for(let j=0;j<W;j++){
  const a=bands.slice(Math.max(0,j-span),j+span+1)
  bands[j].width=a.reduce((sum,b)=>sum+b.hi-b.lo+1,0)/a.length
 }
 const reach=Math.max(3,Math.round(.14*w))
 for(let j=0;j<W;j++){
  const x=u+j,{t,b,z}=cols[j]
  const avg=key=>{
   const sum=[0,0,0];let weights=0
   for(let n=Math.max(0,j-reach);n<=Math.min(W-1,j+reach);n++){
    const weight=(1-((n-j)/reach)**2)**2
    for(let q=0;q<3;q++)sum[q]+=cols[n][key][q]*weight
    weights+=weight
   }
   return sum.map(a=>a/weights)
  }
  const upper=avg('upper'),lower=avg('lower')
  const pad=Math.min(x-x0,x1-x),corner=(1-smooth(pad/(.21*w))),fade=soft+corner*cfg.corner*scale
  const radius=extra+corner*thick*(.55*cover)+.75
  const reachX=Math.ceil(w*.085),near=cols.slice(Math.max(0,j-reachX),j+reachX+1)
  const topEdge=mix(t,Math.min(...near.map(n=>n.t)),.78)-thick*cover
  const lowEdge=mix(b,Math.max(...near.map(n=>n.b)),.65)+.042*w

  for(let k=0;k<H;k++){
   const y=v+k,idx=4*(k*W+j)
   const dist=Math.max(-pad, topEdge-y,y-lowEdge)
   if(dist>thick*1.45+extra+fade)continue
   const nearLash=smooth((thick*.84+extra+fade*.46-dist)/Math.max(1,thick*.79))
   const isolated=1-smooth((tone(x,y-w*.105)-.17)/.45)
   const cleanup=nearLash*isolated*smooth((pad+.17*w)/(.13*w))*smooth((tone(x,y)-.1)/.36)*smooth((lowEdge-y)/(.07*w))
   const mask=Math.max(cleanup,smooth((radius+fade-dist)/fade))
   if(!mask||!src[idx+3])continue
   const p=clamp((y-t+thick)/Math.max(1,b-t+thick+w*.06))
   const row=b+w*(.08+.14*(1-p)),grain=clamp(src[pixel(x,row)+1]-src[pixel(x+1,row+1)+1],-5,5)
   const dark=clamp((base[1]-src[idx+1])/58)
   const strand=smooth((.13*w-pad)/(.09*w))
   const hair=cfg.protect*.01*dark*Math.max(
    smooth((topEdge-y+thick*.18)/(.10*w))*smooth((base[1]-src[pixel(x,y-w*.12)+1])/46),
    strand*smooth((y-b)/(.08*w))*smooth((base[1]-src[pixel(x,y+w*.1)+1])/46),
    smooth((-pad-.02*w)/(.06*w))*smooth((base[1]-src[pixel(x+(z>.5?1:-1)*w*.1,y)+1])/60)
   )
   const core=smooth((pad+.09*w)/(.09*w))*smooth((y-topEdge+thick*.5)/(.08*w))*smooth((lowEdge-y+.08*w)/(.07*w))
   const inner=i?x-x0:x1-x
   const feather=smooth((inner+.12*w)/(.12*w))
   const alpha=Math.max(cleanup,mask*(1-hair))*(core+(1-core)*feather)
   for(let q=0;q<3;q++){
    const natural=mix(upper[q],lower[q],smooth(p))
    const shade=mix(base[q],natural,cfg.blend*.01)+grain*cfg.texture*.002
    im.data[idx+q]=(cfg.custom?picked[q]+(shade-base[q])*.48:shade)-(q===0?2:7)*Math.sin(p*Math.PI)
   }
   im.data[idx+3]=alpha*src[idx+3]
  }
 }
 plate.putImageData(im,0,0)
 const restore=surface(W,H)
 for(const stroke of cfg.strokes){
  const x=x0+stroke.x*w-u,y=cy+stroke.y*w-v,r=stroke.r*w
  for(const ctx of [plate,restore]){
   ctx.save()
   const erase=stroke.restore===(ctx===plate)
   ctx.globalCompositeOperation=erase?'destination-out':'source-over'
   const gr=ctx.createRadialGradient(x,y,0,x,y,r)
   const tone=cfg.custom?picked:base
   gr.addColorStop(0,'rgb('+tone+')');gr.addColorStop(.45,'rgb('+tone+')');gr.addColorStop(1,'rgba('+tone+',0)')
   ctx.fillStyle=gr;ctx.fillRect(x-r,y-r,2*r,2*r);ctx.restore()
  }
 }
 const rest=f['shut'+i]??.73
 for(const [name,open] of [...poses.map((p,j)=>[p,j/8]),['smile',0],['angry',.68],['sad',.63]]){
  if(only&&only!==name)continue
  const c=surface(W,H),key='eyes_'+name+'_'+i
  c.drawImage(plate.canvas,0,0)
  const point=(z,low=false)=>{
   const x=x0+w*z,[a,b]=sample(x),arc=4*z*(1-z)
   const end=mix(sample(x0)[0],sample(x1)[0],z)
   const goal=end+h*arc*(name==='smile'?-.29:rest-.46)
   const mood=(name==='angry'?1:name==='sad'?-1:0)*(i?1:-1)*(z-.5)*arc*h*.75
   return [x-u,mix(goal,low?b:a+mood,open)-v]
  }
  if(ai&&name==='closed'){
   c.save();c.globalCompositeOperation='source-atop';ai(c,u,v);c.restore()
  }else{
   if(open){
    c.save();c.beginPath()
    for(let j=0;j<=64;j++)c.lineTo(...point(j/64))
    for(let j=64;j>=0;j--)c.lineTo(...point(j/64,true))
    c.clip();c.drawImage(original.canvas,-u,-v);c.restore()
   }
   function ribbon(offset,size,color){
    c.fillStyle=color;c.beginPath()
    for(let j=0;j<=64;j++){
     const z=j/64,[x,y]=point(z),taper=Math.sin(Math.PI*z)**.62
     c.lineTo(x,y+(offset-size*(.72+.65*(i?z:1-z)))*taper)
    }
    for(let j=64;j>=0;j--){const [x,y]=point(j/64);c.lineTo(x,y+offset*Math.sin(Math.PI*j/64)**.62)}
    c.closePath();c.fill()
   }
   const weight=thick*(.37+.4*open)
   ribbon(-weight*.24,thick*.96,'rgba(142,56,50,.09)')
   ribbon(-weight-thick*.48,Math.max(.55,w*.008),'rgba(136,57,52,.19)')
   ribbon(.35,weight*.9,'rgb('+ink+')')
   const lash=c.getImageData(0,0,W,H)
   for(let j=0;j<W;j++){
    const {z}=cols[j],{lo,hi,score}=bands[j]
    if(z<=0||z>=1||score<.28)continue
    const outer=i?z:1-z,taper=Math.sin(Math.PI*z)**.35
    const bottom=point(z)[1]+weight*.11
    const size=Math.min(thick*1.12,mix(bands[j].width,hi-lo+1,.21))*(.51+.36*open)*taper*(.75+.56*outer)
    const start=bottom-size
    for(let y=Math.max(0,Math.floor(start-size*.29));y<=Math.min(H-1,Math.ceil(bottom));y++){
     const sy=hi-(bottom-y)*(hi-lo+1)/Math.max(1,size)
     const k=pixel(u+j,sy),out=4*(y*W+j)
     const alpha=smooth((tone(u+j,sy)-.23)/.49)*smooth((bottom-y+.5)/1.25)*
      smooth((y-start+size*.29)/Math.max(1,.46*size))*smooth(taper*2)
     for(let q=0;q<3;q++)lash.data[out+q]=mix(lash.data[out+q],mix(ink[q],src[k+q],.68),alpha*.78)
    }
   }
   const textured=surface(W,H)
   textured.putImageData(lash,0,0)
   c.save()
   c.beginPath()
   for(let j=0;j<=64;j++){const [x,y]=point(j/64);c.lineTo(x,y-thick*1.45)}
   for(let j=64;j>=0;j--){const [x,y]=point(j/64);c.lineTo(x,y+1)}
   c.closePath();c.clip()
   c.filter='blur('+Math.min(.9,w*.005)+'px)'
   c.drawImage(textured.canvas,0,0);c.restore()
   // Taper the outer lashes along the local eyelid tangent.
   const sign=i?1:-1
   for(let j=0;j<4;j++){
    const z=.044+j*.064,[x,y]=point(i?1-z:z),dx=sign*w*(.148-j*.025)
    const lift=weight*(1.49-j*.19)+w*.025
    const at=Math.round(x)
    const col=bands[at]?.score>.55?rgb(u+at,bands[at].hi-1):ink
    c.fillStyle='rgb('+col.map((v,k)=>mix(ink[k],v,.42))+')'
    c.beginPath();c.moveTo(x-sign*w*.036,y)
    c.quadraticCurveTo(x+dx*.7,y-weight*.05,x+dx,y-lift)
    c.quadraticCurveTo(x+dx*.38,y-weight*.56,x-sign*w*.035,y-weight*.78);c.fill()
   }
  }
  if(cfg.strokes.length){c.globalCompositeOperation='destination-out';c.drawImage(restore.canvas,0,0);c.globalCompositeOperation='source-over'}
  sprites.layers[key]=rect;add('sprites/'+key,c)
 }
}
