import {vault} from './vault.js'

// Source-less archives carry the open eye layers separately from the base.
async function recover(pkg,name,source){
 const {assets,rig}=pkg
 const meta=await (await fetch(assets['layers.json'])).json()
 const {width,height}=rig.image
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const ctx=canvas.getContext('2d')
 async function draw(key){
  const url=assets[key+'.png']
  if(!url)return
  const image=await createImageBitmap(await (await fetch(url)).blob())
  const [x,y]=meta.layers[key]||[0,0]
  ctx.drawImage(image,x,y);image.close()
 }
 let image=source
 if(!source){
 await draw('petalTail')
 await draw('base')
 await draw('hand')
 for(const i of [0,1])for(const layer of ['ball','low','crease','lash'])await draw('eye'+i+'_'+layer)
 image=await new Promise(resolve=>canvas.toBlob(resolve))
 }
 if(!image)throw Error('Could not recover portrait')
 const k=Math.min(source?Infinity:1,2048/Math.max(width,height))
 let factor=k
 if(source){const img=await createImageBitmap(source);factor=Math.min(img.width/width,2048/Math.max(width,height));img.close()}
 const eyes=meta.eyes
 const mid=e=>[(e.x0+e.x1)/2,(e.top[Math.floor(e.top.length/2)]+e.bot[Math.floor(e.bot.length/2)])/2]
 const points=eyes.map(mid)
 const d=points[1][0]-points[0][0],m=rig.mouth
 if(d<=0)throw Error('Invalid eye order')
 const angle=Math.atan2(points[1][1]-points[0][1],d)
 points.push([m.cx,m.cy],[Math.max(0,points[0][0]-d),Math.min(height,m.cy+d)],[Math.min(width,points[1][0]+d),Math.min(height,m.cy+d)])
 const fit={mw:2*m.halfLen/d,open:.2,curve:(m.bow||0)/d,tilt:(m.angle||0)-angle,sway:1,length:1}
 for(const [i,e] of eyes.entries()){
  const [cx,cy]=points[i],w=e.x1-e.x0,h=Math.max(1,...e.bot.map((v,j)=>v-e.top[j]))
  fit[i?'rw':'lw']=w/d;fit[i?'rh':'lh']=h/d
  if(e.iris){
   fit['irisX'+i]=(e.iris[0]-cx)/w;fit['irisY'+i]=(e.iris[1]-cy)/h;fit['irisR'+i]=e.iris[2]/w
  }
  const path=fit['path'+i]={}
  for(let j=0;j<=8;j++){
   const z=j/4-1,arc=Math.pow(1-z*z,.7),idx=Math.round(j*(e.top.length-1)/8)
   const offset=(cy+w*z*.5*Math.tan(angle))
   path[j]=[0,(e.top[idx]-offset)/h+arc*.5]
   if(j>0&&j<8)path[j+8]=[0,(e.bot[idx]-offset)/h-arc*.5]
  }
 }
 return {image:source||new File([image],name+'.png',{type:'image/png'}),settings:{fit,points:points.map(p=>p.map(v=>v*factor)),cut:false},recovered:!source}
}

export async function openCurrent({row,source,settings,pkg,bytes,room,tracking}){
 const name=settings.name
 let draft=row
 if(!draft?.image){
  if(source){
   const response=await fetch('../assets/'+source+'.png')
   if(response.ok)draft={image:new File([await response.blob()],name+'.png',{type:'image/png'}),settings:{},maple:source==='maple-open',momo:source==='momo'}
  }
  if(!draft?.image)draft=await recover(pkg,name)
 }
 if(!draft.settings?.points){
  const anchors=await recover(pkg,name,draft.image)
  draft.settings={...draft.settings,...anchors.settings}
 }
 const id=draft.id||crypto.randomUUID()
 if(pkg.rig.accessoryMask)draft.settings.fit={...draft.settings.fit,accessoryMask:pkg.rig.accessoryMask}
 const live=structuredClone({...settings,zones:pkg.rig.tsZones})
 const item={...draft,id,name,updated:Date.now(),blob:new Blob([bytes]),live,liveSize:pkg.rig.image,
  settings:{...draft.settings,tracking,room:settings.scene!=='Clear',background:room}}
 await vault('put',item,id)
 location.assign('create.html?project='+encodeURIComponent(id)+'&fromLive=1')
}
