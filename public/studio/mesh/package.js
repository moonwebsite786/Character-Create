// The compact upload format uses stored entries in a fixed order. Never extract
// an untrusted filename or import scripts supplied by a character.
import {makeZip} from '../export.js'
export const format='tsukinagi.mesh.v1'
const fail=message=>{throw Error(message)}
export async function readCharacter(input){
 let blob=input
 if(typeof input==='string'||input instanceof URL){
  const res=await fetch(input,{credentials:'same-origin'})
  if(!res.ok)fail('Character download failed ('+res.status+')')
  if(+res.headers.get('Content-Length')>4000000)fail('ZIP exceeds 4 MB')
  blob=await res.blob()
 }
 if(!(blob instanceof Blob)||!blob.size||blob.size>4000000)fail('Choose a compact chatbot ZIP up to 4 MB.')
 const bin=new Uint8Array(await blob.arrayBuffer()),v=new DataView(bin.buffer)
 const text=new TextDecoder('utf-8',{fatal:true}),files=[]
 let pos=0
 function entry(name,max){
  if(pos+30>bin.length||v.getUint32(pos,true)!==0x04034b50||v.getUint16(pos+8,true)!==0)fail('Use Chatbot ZIP from Mesh Live. Standalone ZIPs are not supported.')
  const len=v.getUint32(pos+18,true),off=pos+30+v.getUint16(pos+26,true)
  if(text.decode(bin.subarray(pos+30,off))!==name||len>max||!len||off+len>bin.length)fail('Unexpected file or size. Expected '+name)
  const bytes=bin.subarray(off,off+len);files.push([name,bytes]);pos=off+len;return bytes
 }
 const manifest=JSON.parse(text.decode(entry('manifest.json',196608)))
 if(manifest?.format!==format)fail('Unsupported character format')
 const a=manifest.settings
 if(!a||typeof a.name!=='string'||a.name.length>160)fail('Invalid character metadata')
 const cfg={name:a.name,bundled:true,hasVoice:false}
 for(const name of ['softExpressions','referenceTake','eyesOnly','pinShoulders','accents','indicator','blink','lips','follow','interactive','tapLoop','autoplay','hasRoom','created','custom','pageFollow'])if(typeof a[name]==='boolean')cfg[name]=a[name]
 if(['calm','reduced','still'].includes(a.comfort))cfg.comfort=a.comfort
 for(const [key,min,max] of [['gazeLeft',0,100],['gazeRight',0,100],['gazeUp',0,100],['gazeDown',0,100],['deadZone',0,20],['gazeDrift',0,100],['rangeX',0,2],['rangeY',0,2],['response',.25,2],['sensitivity',.25,3],['returnAfter',0,8],['shoulderGuard',0,1],['tears',0,1],['flush',0,1],['zoom',.6,3.6],['x',-.8,.8],['y',-.8,.8],['physics',0,2],['breath',0,2],['energy',0,2],['gain',0,2],['wind',0,2],['light',0,1]])if(Number.isFinite(a[key]))cfg[key]=Math.min(max,Math.max(min,a[key]))
 for(const [key,list] of Object.entries({scene:['Morning','Sunset','Twilight','Midnight','Clear'],weather:['Stars','Rain','Snow','Off'],personality:['Friendly','Serious','Shy','Calm','Playful','Energetic']})){
  if(!list.includes(a[key]))fail('Invalid '+key)
  cfg[key]=a[key]
 }
 for(const key of ['emotionTime','emotionMix']){
  if(!a[key])continue
  cfg[key]={}
  for(const name of ['At Rest','Happy','Overjoyed','Sad','Sulking','Shy','Surprised','Seeking Affection','Thinking','Gentle Concern']){
   const v=a[key][name]
   if(Number.isFinite(v)&&v>=(key==='emotionTime'?1:0)&&v<=(key==='emotionTime'?9:1.25))cfg[key][name]=v
  }
 }
 if(a.meshEdits){
  cfg.meshEdits={}
  for(const name of ['At Rest','Happy','Overjoyed','Sad','Sulking','Shy','Surprised','Seeking Affection','Thinking','Gentle Concern']){
   const pins=a.meshEdits[name]
   if(!pins)continue
   if(!Array.isArray(pins)||pins.length>256||pins.some(p=>!Array.isArray(p)||p.length!==5||!p.every(Number.isFinite)||p[0]<0||p[0]>1||p[1]<0||p[1]>1||Math.abs(p[2])>.5||Math.abs(p[3])>.5||p[4]<=0||p[4]>.5))fail('Invalid mesh points')
   cfg.meshEdits[name]=pins
  }
 }
 if(a.poseControls){
  cfg.poseControls={}
  const bounds={open:[-.9,.45],lidL:[-1,.5],lidR:[-1,.5],blink:[0,1],ease:[.4,2],roll:[-20,20],nod:[-20,20],turn:[-20,20],left:[-2,2],right:[-2,2],LeftPulse:[0,1],RightPulse:[0,1],speed:[.2,3],swing:[0,2],wag:[0,1.5]}
  for(const k of ['x','y','lift','brow','jaw','form','pout','puff','heat','wet','offset','drop'])bounds[k]=[-1,1]
  for(const name of ['At Rest','Happy','Overjoyed','Sad','Sulking','Shy','Surprised','Seeking Affection','Thinking','Gentle Concern']){
   const pose=a.poseControls[name]
   if(!pose)continue
   const clean=cfg.poseControls[name]={}
   for(const [k,[lo,hi]] of Object.entries(bounds)){
    if(Number.isFinite(pose[k])&&pose[k]>=lo&&pose[k]<=hi)clean[k]=pose[k]
   }
  }
 }
 if(!cfg.hasRoom)cfg.scene='Clear'
 cfg.skip=Array.isArray(a.skip)?a.skip.filter(k=>typeof k==='string'&&k.length<30).slice(0,50):[]
 if(Array.isArray(a.zones)){
  if(a.zones.length>16)fail('Too many motion zones')
  cfg.zones=a.zones.map(z=>{
   if(typeof z.name!=='string'||z.name.length>64||!['cx','cy','rx','ry','dx','dy','power'].every(k=>Number.isFinite(z[k])&&Math.abs(z[k])<=16384)||z.rx<=0||z.ry<=0||Math.abs(z.power)>2)fail('Invalid motion zone')
   const controls={}
   for(const [key,min,max] of [['enabled',0,1],['placed',0,1],['tuned',0,1],['speed',.2,3],['smooth',.2,3],['left',0,2],['right',0,2],['frequency',0,3],['angle',0,22]]){
    if(z[key]===undefined)continue
    if(!Number.isFinite(z[key])||z[key]<min||z[key]>max)fail('Invalid part control')
    controls[key]=z[key]
   }
   return {...controls,name:z.name,cx:z.cx,cy:z.cy,rx:z.rx,ry:z.ry,dx:z.dx,dy:z.dy,power:z.power}
  })
 }
 const avatar=entry('avatar.mavatar',4000000)
 if(avatar[0]!==80||avatar[1]!==75)fail('Missing mesh archive')
 const room=cfg.hasRoom?entry('room.webp',4000000):null
 if(room&&(text.decode(room.slice(0,4))!=='RIFF'||text.decode(room.slice(8,12))!=='WEBP'))fail('Invalid room image')
 const canonical=new Uint8Array(await makeZip(files).arrayBuffer())
 if(bin.length!==canonical.length||!bin.every((b,i)=>b===canonical[i]))fail('Archive modified, corrupted or contains extra files')
 return {cfg,avatar:avatar.slice().buffer,room:room?new Blob([room],{type:'image/webp'}):null}
}
