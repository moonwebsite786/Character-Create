import {unpackAvatar} from './engine.js'
import {forge,png} from './forge.js'
import {irisGeometry} from './contours.js'
import {makeZip} from '../export.js'

const different=(a,b)=>JSON.stringify(a)!==JSON.stringify(b)
const json=(files,key)=>JSON.parse(new TextDecoder().decode(files[key]))
const layersKey='built/layers.json',spritesKey='built/sprites/sprites.json'

// Always edit the opening snapshot. Undoing a change restores its exact bytes.
export function baseline(obj){
 const {points,fit,cut,strokes,art,name}=obj
 return {...structuredClone({points,fit,cut,strokes,name}),art:{...art}}
}

export async function editRig(source,src,before,current,refresh=false){
 const {points,fit,art}=current
 const changed=k=>different(before.fit[k],fit[k])
 const moved=i=>different(points[i],before.points[i])
 const artChanged=k=>before.art[k]?.image!==art?.[k]?.image||different(before.art[k],art?.[k])
 const iris=[0,1].map(i=>['irisX','irisY','irisR','irisEdge','irisManual'].some(k=>changed(k+i)))
 const eyes=[0,1].map(i=>moved(i)||changed(i?'rw':'lw')||changed(i?'rh':'lh')||changed('angle'+i)||changed('path'+i))
 const lids=eyes.map((eye,i)=>eye||refresh||artChanged('eyes')||['cover','pair','lidSlope','lash'+i,'shut'+i,'finish'+i].some(changed))
 const mouth=moved(2)||artChanged('mouth')||['mw','open','curve','tilt','path2','keepOpen'].some(changed)
 const matte=before.cut!==current.cut||different(before.strokes,current.strokes)
 const hair=changed('length')||changed('sway')
 const rebuild=lids.some(Boolean)||mouth||matte||hair||changed('brow')||moved(3)||moved(4)
 if(!rebuild&&!changed('accessoryMask')&&!iris.some(Boolean)&&!changed('travel')&&before.name===current.name)return source
 const files=unpackAvatar(await source.arrayBuffer())
 const rig=json(files,'rig.json'),meta=json(files,layersKey)
 if(changed('accessoryMask')){
  if(fit.accessoryMask)rig.accessoryMask=fit.accessoryMask
  else delete rig.accessoryMask
 }
 const scale=rig.image.width/src.canvas.width
 if(current.name!==before.name)files['avatar.json']=JSON.stringify({...json(files,'avatar.json'),name:current.name})
 if(changed('travel'))rig.view.irisTravel=fit.travel*(points[1][0]-points[0][0])*scale
 if(rebuild){
  // Use generated assets as donors only. Never replace the archive, unrelated
  // sprites, custom overlays, head weights, physics or mesh topology.
  const donor=await forge(src,current,scale,true)
  const r=donor.rig,a=donor.assets,layout=a['layers.json'].previewData
  const sprites=files[spritesKey]?json(files,spritesKey):{build:'ts2',version:1,layers:{}}
  async function copy(key){
   const image=a[key+'.png']
   if(!image)throw Error('Missing edited layer '+key)
   files['built/'+key+'.png']=new Uint8Array(await (await png({canvas:image})).arrayBuffer())
  }
  for(const i of [0,1]){
   if(eyes[i]){
    rig.eyes[i]=r.eyes[i]
    const side=i?'eyeB':'eyeA'
    rig.face[side]=r.face[side]
    meta.eyes[i]={...meta.eyes[i],...layout.eyes[i]}
    for(const [key,rect] of Object.entries(layout.layers))if(key.startsWith('eye'+i+'_')){
     meta.layers[key]=rect;await copy(key)
    }
   }
   if(changed('finish'+i))meta.eyes[i].irisSoft=layout.eyes[i].irisSoft
   if(moved(i+3))rig.body.shoulders[i]=r.body.shoulders[i]
  }
  if(mouth){
   rig.mouth=r.mouth;rig.face.mouth=r.face.mouth;rig.face.jaw=r.face.jaw
  }
  if(matte||changed('keepOpen'))await copy('base')
  if(matte)await copy('hairmask')
  if(hair)rig.strands=r.strands
  if(changed('brow'))rig.face.brow=r.face.brow
  if(lids.some(Boolean)||mouth){
   for(const [key,rect] of Object.entries(a['sprites/sprites.json'].previewData.layers)){
    const match=/^eyes_\w+_([01])$/.exec(key)
    if(match?lids[+match[1]]:mouth&&key.startsWith('mouth_')){
     sprites.layers[key]=rect;await copy('sprites/'+key)
    }
   }
   files[spritesKey]=JSON.stringify(sprites)
  }
 }
 for(const i of [0,1])if(iris[i]){
  meta.eyes[i].iris=irisGeometry(points,fit,i,scale)
  meta.eyes[i].irisEdge=fit['irisEdge'+i]
 }
 if(iris.some(Boolean)||lids.some(Boolean))files[layersKey]=JSON.stringify(meta)
 if(different(rig,json(files,'rig.json')))files['rig.json']=JSON.stringify(rig)
 return makeZip(Object.entries(files))
}
