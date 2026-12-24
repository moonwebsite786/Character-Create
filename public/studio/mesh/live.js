import {cast,lengths,role,perform} from './expressions.js'
import {preferences} from './preferences.js'
import {roomBytes,backgroundPicker} from './backdrop.js'
import {gazePanel,gazeLimits,gazeParameters,gazeResponse,gazeAxis} from './engine.js'
import {openAvatar,loadMeshAvatar} from './engine.js'
import {resolveMood} from '../audio-bridge.js'
import {createVoiceMeter} from '../motion.js'
import {speechReader,timedSpeech} from '../speech.js'
import {makeZip} from '../export.js'
const $=id=>document.getElementById(id),canvas=$('actor'),audio=$('audio'),guide=$('guide'),embed=parent!==window||location.search.includes('embed')
if(embed)document.body.classList.add('embed')
const shared=parent!==window&&new URLSearchParams(location.search).has('shared')
const report=(type,details={})=>{if(shared)parent.postMessage({channel:'tsukinagi-koharu-v1',type,...details},location.origin)}
if(shared)window.tsMeshStatus=()=>({blink:settings.blink,lips:settings.lips,...gazeParameters(settings),iris:player?.getIrisState(),deadZone:settings.deadZone,gazeDrift:settings.gazeDrift,disabledMoves:settings.disabledMoves,gaze:[...look],target:[...aim],zoom:settings.zoom,mood:nowMood,playing:!!loop,follow:settings.follow,eyesOnly:settings.eyesOnly,scene:settings.scene,weather:settings.weather,level:voice,mouthOpen:player?.getParameters().mouthOpen??0,comfort:comfort(),head:[state.angleX,state.angleY,state.angleZ],body:state.bodyAngleZ,guard:player?.getParameters().shoulderGuard,eyeTarget:[state.gazeX,state.gazeY],indicator:!$('thought').hidden,wet:state.wet,heat:state.heat})
const params=new URLSearchParams(location.search)
const mapleEdit=!embed&&params.get('example')==='maple'
const packet=mapleEdit?await (await import('./package.js')).readCharacter(await(await fetch('./Maple-Chatbot.zip')).blob()):shared?await new Promise(resolve=>{
 const recv=e=>{
  if(e.source!==parent||e.origin!==location.origin||e.data?.channel!=='tsukinagi-koharu-v1'||e.data.type!=='character')return
  window.removeEventListener('message',recv);resolve(e.data.pack)
 }
 window.addEventListener('message',recv);report('requestCharacter')
}):null
const cfg=packet?.cfg??await fetch('settings.json').then(r=>r.json())
if(mapleEdit){cfg.bundled=false;$('creator').href='create.html?example=maple';$('creator').textContent='Edit face'}
if(cfg.hasRoom!==false){
 const room=packet?.room?URL.createObjectURL(packet.room):'room.webp'
 $('room').style.setProperty('--room','url("'+room+'")')
 if(packet?.room)window.addEventListener('pagehide',()=>URL.revokeObjectURL(room),{once:true})
}
const defaults={softExpressions:true,comfort:"calm",shoulderGuard:.88,eyesOnly:true,pinShoulders:false,accents:true,indicator:true,tears:1,flush:1,follow:true,blink:true,lips:true,interactive:true,physics:1,breath:1,wind:.5,gain:1.15,energy:1,light:0,scene:'Twilight',weather:'Stars',personality:'Friendly',disabledMoves:[],skip:[],bond:0,zoom:1,x:0,y:0}
const settings={...defaults,...cfg},zones=[['Left ear',436,112,133,144,-22,12],['Right ear',977,110,128,145,22,12],['Tail',118,543,160,198,19,-30],['Bell',780,750,34,40,7,0],['Left hand',693,701,58,68,-5,-10],['Right hand',868,675,52,56,5,-10],['Left bow',345,413,99,122,-8,7],['Right bow',1069,441,95,107,9,8]]
let honeyScene=false,isPetal=false
let reviewLids=null,reviewPaused=false
if(shared)window.tsReviewPause=value=>{reviewPaused=!!value;player?.filmMode(reviewPaused)}
if(shared)window.tsReviewLids=value=>{reviewLids=Number.isFinite(value)?Math.min(1,Math.max(0,value)):null}
const local=!embed&&!cfg.bundled
const petal=local&&new URLSearchParams(location.search).get('example')==='petal'
if(petal){
 const {petalTuning}=await import('./petal.js')
 Object.assign(cfg,{custom:false,created:true})
 Object.assign(settings,petalTuning,{created:true,custom:false,name:'Petal',weather:'Off',scene:'Twilight'})
 $('creator').href='create.html?example=petal';$('creator').textContent='Edit Petal'
}
const mirei=local&&new URLSearchParams(location.search).get('example')==='mirei'
if(mirei){
 const {mireiTuning}=await import('./mirei.js')
 Object.assign(cfg,{custom:false,created:true})
 Object.assign(settings,mireiTuning,{created:true,custom:false,name:'Mirei',weather:'Off',scene:'Twilight'})
 $('creator').href='create.html?example=mirei';$('creator').textContent='Edit Mirei'
}
if(!local&&$('meetMirei'))$('meetMirei').hidden=true
const roselle=local&&new URLSearchParams(location.search).get('example')==='roselle'
if(roselle){
 Object.assign(cfg,{custom:false,created:true})
 $('creator').href='create.html?example=roselle';$('creator').textContent='Edit Roselle'
}
const yuzu=local&&new URLSearchParams(location.search).get('example')==='yuzu'
if(yuzu){
 Object.assign(cfg,{custom:false,created:true})
 $('creator').href='create.html?example=yuzu';$('creator').textContent='Edit Yuzu'
}
const amber=local&&new URLSearchParams(location.search).get('example')==='amber'
if(amber){
 Object.assign(cfg,{custom:false,created:true})
 $('creator').href='create.html?example=amber';$('creator').textContent='Edit Amber'
}
const momo=local&&new URLSearchParams(location.search).get('example')==='momo'
if(momo){
 Object.assign(cfg,{custom:false,created:true})
 Object.assign(settings,{custom:false,created:true,name:'Momo',weather:'Off',scene:'Morning',personality:'Playful',energy:.85})
 $('creator').href='create.html?example=momo';$('creator').textContent='Edit Momo'
}
const project=local&&new URLSearchParams(location.search).get('project')
const tuningKey=mapleEdit?'ts.mesh.maple.soft.v3':project?'ts.mesh.project.'+project:petal?'ts.mesh.petal.v1':mirei?'ts.mesh.mirei.v1':roselle?'ts.mesh.roselle.v1':yuzu?'ts.mesh.yuzu.v1':amber?'ts.mesh.amber.v1':momo?'ts.mesh.momo.v1':'ts.mesh.koharu.v1'
const draftRow=project?await (await import('./vault.js')).vault('get',project).catch(()=>null):null
const reader=roselle||!!draftRow?.settings?.fit?.reader||cfg.zones?.some(z=>['Book','Teacup'].includes(z.name))
if(draftRow?.settings?.fit?.petal){
 Object.assign(settings,(await import('./petal.js')).petalTuning,{created:true,custom:false,name:draftRow.name,weather:'Off',scene:'Twilight'})
}else if(roselle||draftRow?.settings?.fit?.reader){
 Object.assign(settings,{created:true,custom:false,name:draftRow?.settings?.fit?.tea?'Roselle · Starlight':'Roselle',weather:'Off',scene:'Twilight',personality:'Friendly',energy:.78,wind:.32,physics:1.08,breath:.55,gain:1.06,pinShoulders:true,eyesOnly:true,tears:.68,flush:.64,zoom:1.01})
}else if(yuzu||draftRow?.settings?.fit?.basket){
 Object.assign(settings,{created:true,custom:false,name:'Yuzu',weather:'Off',scene:'Sunset',personality:'Shy',energy:.88,wind:.36,physics:1.14,breath:.58,gain:1.08,pinShoulders:true,eyesOnly:true,tears:.81,flush:.71,zoom:1.015})
}else if(amber||draftRow?.settings?.fit?.motion?.some(z=>z[0]==='Left ear')){
 Object.assign(settings,{created:true,custom:false,name:'Amber',weather:'Off',scene:'Twilight',personality:'Friendly',energy:.79,wind:.34,physics:1.06,breath:.65,gain:1.04,pinShoulders:true,eyesOnly:true,tears:.78,flush:.72})
}
if(local)try{Object.assign(settings,JSON.parse(localStorage.getItem(tuningKey)||'{}'))}catch{}
if(draftRow?.settings?.fit){
 const fit=draftRow.settings.fit
 settings.comfort=fit.comfort||settings.comfort
 settings.personality=fit.style||settings.personality
 settings.pinShoulders=true
 settings.shoulderGuard=1
}
let customBackground=draftRow?.settings?.background||packet?.room||null,backgroundUrl='room.webp'
if(draftRow?.settings?.meshEdits)settings.meshEdits=draftRow.settings.meshEdits
if(draftRow?.live){
 Object.assign(settings,draftRow.live)
 try{Object.assign(settings,JSON.parse(localStorage.getItem(tuningKey)||'{}'))}catch{}
}
if(draftRow?.settings?.tracking)Object.assign(settings,draftRow.settings.tracking)
if(draftRow?.settings?.room===false)settings.scene='Clear'
else if(draftRow?.settings?.room&&settings.scene==='Clear')settings.scene='Twilight'
if(local&&$('backdrop')){
 const host=$('backdrop')
 host.hidden=false
 const paint=url=>{backgroundUrl=url;$('room').style.setProperty('--room','url("'+url+'")')}
 const restore=backgroundPicker(host,(blob,url)=>{
  customBackground=blob;paint(url);scene('Twilight');effect('Off')
  notify('Background updated · Export ZIP or save tuning')
 },pending=>{$('export').disabled=$('keep').disabled=pending})
 if(!project)try{customBackground=await (await import('./vault.js')).savedRoom(tuningKey)||packet?.room||null}catch{}
 if(mirei&&!customBackground)customBackground=await (await fetch('../assets/mirei-bay.webp')).blob()
 paint(restore(customBackground))
}
const eyes=gazePanel($('tune'),settings,()=>$('follow').setAttribute('aria-pressed',settings.follow))
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
function comfort(){
 return settings.comfort==='still'?'still':settings.comfort==='reduced'||motionPreference.matches?'reduced':'calm'
}
function motionUI(){
 $('comfort').value=comfort()
 $('eyesOnly').checked=settings.eyesOnly
 $('pinShoulders').checked=settings.pinShoulders
 $('stability').querySelector('input').disabled=settings.pinShoulders
 $('weather').style.display=comfort()==='calm'?'':'none'
}
let eyeInspection=false,player,pkg,bytes,scale,ox,oy,drag,loop,step=0,last=0,nowMood='Neutral',until=0,began=0,lastTouch=0,noticeTimer,voice=0,lastVoice=0,form=0,blinkTime=-500,nextBlink=1800,focus=-Infinity,deadline,oldUrl,zoneDrag
const modes=['Neutral','At Rest','Overjoyed','Sulking','Seeking Affection','Gentle Concern','Happy','Shy','Laughing','Thinking','Curious','Confused','Relieved','Excited','Angry','Sad','Surprised','Wink','Listening','Sleepy','Sleeping']
const tideKeeper=mirei||[cfg.zones,draftRow?.settings?.fit?.motion].some(zones=>zones?.some(z=>(z.name??z[0])==='Moon charm'))
const acts=['Head tilt','Greeting','Nod','Shake','Sway','Reading','Hop',...(tideKeeper?['Look up','Window','Stretch']:reader?['Ponytail','Look up','Window','Stretch',cfg.zones?.some(z=>z.name==='Teacup')||draftRow?.settings?.fit?.tea?'Tea':'Writing']:['Ear flick','Tail wag']),'Chime','Blink','Lips']
const sequence=['Blink','Lips','Shy',...modes.slice(1).filter(n=>n!=='Shy'),...acts.slice(0,-2)]
let replayUntil=0
if(shared)window.tsRestartMaple=()=>{
 replayUntil=clock()+23900
 if(!pkg?.rig.mapleBreath)return
 run(false);react('Neutral');state.takeStart=null;state.takeMix=1
}
const state={},aim=[0,0],look=[0,0],springs=[],fixed={}
const limit=(x,a,b)=>Math.max(a,Math.min(b,x))
function notify(s){$('notice').textContent=s;$('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice').hidden=true,3800)}
function btn(id,name,fn){
 const b=document.createElement('button');b.textContent=name;b.onclick=fn;$(id).append(b);return b
}
function range(id,title,object,key,min,max,step,fn){
 const l=document.createElement('label'),o=document.createElement('output'),i=document.createElement('input')
 Object.assign(i,{type:'range',min,max,step,value:object[key]??(key.includes('Open')&&key.startsWith('eye')?1:0)})
 o.value=object[key]??'Auto';l.append(title,o,i);$(id).append(l)
 i.oninput=()=>{o.value=object[key]=+i.value;fn?.()}
}
function mark(id,v){for(const b of $(id).children)b.setAttribute('aria-pressed',b.textContent===v)}
let reviewOffset=0
if(shared)window.tsReviewFace=(on,offset=0)=>{
 reviewOffset=Number.isFinite(offset)?limit(offset,-.23,0):0
 if(!player)return
 settings.zoom=on?2.18:1
 settings.x=settings.y=0;camera()
 if(on){
  const [gx,gy]=pkg.rig.view.gazeCenter
  settings.x=limit((pkg.rig.image.width/2-gx)*scale/canvas.clientWidth,-.8,.8)
  settings.y=limit((pkg.rig.image.height/2-gy)*scale/canvas.clientHeight,-.8,.8)
  camera()
 }
}
function camera(){
 if(!player)return
 const {width:w,height:h}=pkg.rig.image,W=canvas.clientWidth,H=canvas.clientHeight
 scale=Math.min(W/w,H/h)*(embed?.98:.90)*settings.zoom
 ox=(W-w*scale)/2+(settings.x+reviewOffset)*W;oy=(H-h*scale)/2+settings.y*H
 player.setViewport({scale,x:-ox/scale,y:-oy/scale})
 $('fit').textContent=Math.round(settings.zoom*100)+'%'
 drawRig()
}
function source(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left-ox)/scale,(e.clientY-r.top-oy)/scale]}
const partNames=['Left ear','Right ear','Tail']
const partDefaults={enabled:1,speed:1,smooth:1,angle:7,frequency:1,left:1,right:1}
let importRoom=null,selectedPart=0,dragPart=null,importedRig=false
function partUI(){
 if(!$('parts')){const el=document.createElement('div');el.id='parts';$('tune').prepend(el)}
 const host=$('parts'),list=pkg.rig.tsZones
 host.innerHTML='<h2>Ears & tail</h2><div id="partTabs"></div><div id="partEdit"></div>'
 if(pkg.rig.mapleBreath&&pkg.rig.image.width>pkg.rig.image.height){
  const label=document.createElement('label'),check=document.createElement('input')
  check.type='checkbox';check.checked=!!settings.referenceTake
  check.onchange=()=>{settings.referenceTake=check.checked;state.takeStart=null}
  label.append(check,' Reference performance · 23.9 s');host.insertBefore(label,$('partTabs'))
 }
 const name=partNames[selectedPart],tail=selectedPart===2
 partNames.forEach((n,i)=>btn('partTabs',n,()=>{selectedPart=i;partUI();drawRig()}).setAttribute('aria-pressed',i===selectedPart))
 const box=$('partEdit'),z=list.find(p=>p.name===name)
 if(!z){
  box.innerHTML='<p>No area marked. Add it only if visible in your artwork.</p>'
  btn('partEdit','＋ Add '+name,async()=>{
   if(list.length>=16)return notify('Remove an unused zone first.')
   const [x,y]=pkg.rig.view.gazeCenter,d=pkg.rig.head.rx/1.55,{width:w,height:h}=pkg.rig.image
   list.push({name,cx:tail?w*.18:limit(x+(selectedPart?1:-1)*d,0,w),cy:tail?h*.56:limit(y-1.55*d,0,h),rx:tail?w*.13:d*.6,ry:tail?h*.18:d*.73,dx:0,dy:0,power:1,placed:1,...partDefaults})
   settings.zones=list;settings.created=true
   zoneControls();await rebuild();showParts(true)
  })
  return
 }
 
 for(const [k,v] of Object.entries(partDefaults))z[k]??=v
 box.innerHTML='<div class="partActions"><button id="partOn"></button><button id="partPins">Edit points</button><button id="partTest">Test</button></div><p>Drag gold to move the area. Mint adjusts width and height. Left and right follow the screen.</p><div id="partRanges"></div>'
 const sync=()=>{$('partOn').textContent=z.enabled?'On':'Off';$('partOn').setAttribute('aria-pressed',!!z.enabled);$('partPins').setAttribute('aria-pressed',!guide.hasAttribute('hidden'))}
 sync()
 $('partOn').onclick=()=>{z.enabled=1-z.enabled;sync();drawRig()}
 $('partPins').onclick=()=>showParts(guide.hasAttribute('hidden'))
 $('partTest').onclick=()=>{if(!z.enabled||!z.power)return notify('Enable this part and raise intensity first.');manual(tail?'Tail wag':'Ear flick')}
 for(const [label,k,min,max,step] of [
  ['Intensity','power',0,2,.05],['Speed ×','speed',.2,3,.05],
  ...(tail?[['Left swing ×','left',0,2,.05],['Right swing ×','right',0,2,.05]]:[['Rotation scale (°)','angle',0,22,.5],['Twitch frequency ×','frequency',0,3,.1]]),
  ['Smoothness','smooth',.2,3,.05]]){
  range('partRanges',label,z,k,min,max,step,()=>{z.tuned=1})
  $('partRanges').lastChild.querySelector('input').dataset.control=k
 }
 btn('partEdit','Reset part',()=>{Object.assign(z,partDefaults,{power:1,tuned:0});const old=originalParts.get(name);if(old){Object.assign(z,old);z.placed=old.placed||0}partUI();drawRig()})
 if(local)btn('partEdit',importedRig?'Export ZIP':'Save tuning',()=>$(importedRig?'export':'keep').click())
 if(!originalParts.has(name))btn('partEdit','Remove area',async()=>{list.splice(list.indexOf(z),1);settings.zones=list;springs.length=0;zoneControls();await rebuild()})
}
const originalParts=new Map()
function showParts(on){
 guide.toggleAttribute('hidden',!on);$('guideBtn').setAttribute('aria-pressed',on)
 $('partPins')?.setAttribute('aria-pressed',on);drawRig()
}
function partPins(add,pos,z){
 const [cx,cy]=pos([z.cx,z.cy]),rx=z.rx*scale,ry=z.ry*scale
 add('ellipse',{cx,cy,rx,ry,fill:'#9affea18',stroke:'#91ffed','stroke-width':2,'stroke-dasharray':'5 4'})
 for(const [key,x,y] of [['center',cx,cy],['rx',cx+(cx+rx>canvas.clientWidth-12?-rx:rx),cy],['ry',cx,cy+(cy+ry>canvas.clientHeight-12?-ry:ry)]]){
  const dot=add('circle',{cx:x,cy:y,r:10,fill:key==='center'?'#ffcb69':'#77ffe1',stroke:'#291224','stroke-width':2,'data-pin':key})
  dot.onpointerdown=e=>{e.preventDefault();dragPart={z,key,id:e.pointerId};guide.setPointerCapture(e.pointerId)}
 }
}
guide.addEventListener('pointermove',e=>{
 if(!dragPart||e.pointerId!==dragPart.id)return
 const {z,key}=dragPart,[x,y]=source(e),{width:w,height:h}=pkg.rig.image
 if(key==='center'){z.cx=limit(x,0,w);z.cy=limit(y,0,h)}
 else if(key==='rx')z.rx=limit(Math.abs(x-z.cx),w*.015,w*.5)
 else z.ry=limit(Math.abs(y-z.cy),h*.015,h*.5)
 z.placed=1;drawRig()
})
guide.addEventListener('lostpointercapture',()=>dragPart=null)
// Maple performance sampled every third frame of the 30 fps reference.
const mapleTake=[[0,0,0,0,0,0,0,0],[-11,0,0,-6,8,19,34,-50],[-17,7,3,-3,22,48,119,-142],[-16,17,5,7,35,64,224,-232],[-18,26,6,15,46,80,317,-299],[-19,33,6,20,54,100,368,-325],[-17,38,6,24,60,117,399,-331],[-16,41,7,27,61,128,418,-330],[-14,47,7,32,59,133,423,-321],[-9,54,8,40,58,136,422,-306],[-4,59,11,53,62,136,412,-284],[-2,61,19,67,64,133,384,-250],[-2,61,32,80,64,130,351,-214],[-2,60,41,88,63,131,321,-178],[-3,56,41,83,59,122,280,-135],[-7,46,33,62,52,106,238,-85],[-11,34,22,33,42,88,190,-35],[-17,23,13,8,26,56,148,13],[-22,9,7,-12,8,22,102,62],[-25,-7,5,-26,-11,-14,57,111],[-25,-25,4,-38,-32,-54,19,152],[-22,-44,3,-55,-52,-88,-25,191],[-17,-60,3,-73,-67,-118,-68,231],[-10,-74,3,-86,-79,-148,-107,255],[-5,-84,2,-96,-93,-178,-144,272],[-5,-92,2,-106,-103,-203,-174,286],[-6,-100,2,-114,-110,-218,-206,289],[-5,-103,2,-118,-116,-225,-238,287],[-1,-103,3,-122,-121,-228,-264,282],[5,-102,2,-125,-126,-229,-293,270],[9,-101,2,-126,-129,-228,-316,248],[10,-101,2,-125,-126,-224,-333,221],[10,-101,3,-124,-118,-212,-343,185],[8,-97,3,-118,-111,-196,-347,144],[5,-91,4,-107,-103,-180,-348,107],[2,-81,4,-99,-92,-159,-349,65],[-3,-72,3,-95,-82,-142,-297,-40],[-16,-56,-6,-91,-74,-122,-157,-172],[-42,-33,-29,-84,-64,-96,-102,-125],[-81,-7,-52,-77,-47,-70,-99,-106],[-118,18,-65,-70,-22,-46,102,-572],[-142,35,-74,-57,2,-21,571,-1060],[-151,45,-80,-46,15,3,653,-1630],[-154,54,-85,-41,24,26,638,-1784],[-158,65,-89,-33,39,46,593,-1732],[-162,74,-90,-23,52,64,422,-1342],[-161,78,-90,-15,56,81,353,-729],[-157,81,-86,-6,58,97,445,-410],[-154,88,-78,14,60,112,400,-332],[-154,96,-65,44,63,125,282,-532],[-155,102,-56,65,65,135,355,-953],[-152,104,-57,64,65,141,734,-1456],[-142,105,-63,47,64,143,803,-1691],[-137,106,-71,28,64,143,428,-1278],[-145,105,-77,17,63,143,211,-742],[-158,103,-78,15,64,144,355,-218],[-163,103,-78,15,64,145,368,-106],[-159,104,-80,14,62,144,324,-136],[-148,102,-85,12,58,140,118,-500],[-132,96,-87,4,51,127,-155,-584],[-121,86,-86,-6,42,107,-354,-578],[-115,75,-85,-19,28,84,-275,-589],[-112,65,-85,-30,13,61,-98,-589],[-109,54,-84,-40,-5,36,-53,-569],[-105,41,-83,-52,-24,1,-115,-511],[-98,27,-79,-66,-42,-34,-204,-421],[-90,13,-75,-78,-55,-61,-285,-306],[-84,-1,-73,-87,-66,-87,-360,-165],[-81,-15,-69,-96,-76,-114,-426,-20],[-80,-27,-66,-106,-84,-139,-462,97],[-80,-36,-64,-112,-89,-157,-477,181],[-81,-40,-60,-115,-92,-168,-469,208],[-82,-43,-55,-116,-93,-175,-440,193],[-84,-45,-51,-114,-91,-181,-389,157],[-87,-48,-47,-109,-84,-181,-324,104],[-92,-50,-42,-101,-73,-179,-256,59],[-96,-51,-36,-94,-63,-175,-179,5],[-96,-50,-31,-90,-57,-168,-104,-43],[-95,-48,-27,-89,-56,-159,-28,-93],[-94,-46,-27,-87,-55,-149,46,-137],[-94,-40,-29,-84,-53,-136,116,-178],[-91,-32,-32,-81,-51,-120,182,-221],[-89,-26,-34,-79,-49,-103,235,-249],[-89,-18,-36,-76,-49,-85,277,-272],[-89,-9,-37,-65,-47,-69,316,-290],[-87,1,-35,-42,-41,-54,342,-298],[-84,14,-27,-15,-32,-34,353,-298],[-83,25,-21,3,-25,-11,361,-294],[-83,34,-21,8,-18,11,362,-288],[-85,43,-30,7,-9,34,359,-276],[-87,55,-43,5,2,53,350,-257],[-90,66,-50,3,11,68,336,-233],[-92,74,-52,3,22,83,311,-201],[-92,76,-51,6,33,100,287,-173],[-78,72,-42,12,45,117,279,-152],[-42,61,-17,24,58,129,370,-145],[13,47,16,43,69,134,538,-88],[75,33,16,24,79,137,529,27],[111,24,-13,-28,87,138,204,181],[120,19,-21,-50,93,139,-250,359],[126,15,-9,-46,98,138,-463,433],[135,9,-5,-51,99,132,-445,429],[139,1,-6,-61,93,116,-328,417],[139,-12,-5,-66,81,95,-255,417],[142,-26,-4,-74,67,69,-251,426],[146,-38,-3,-89,56,40,-268,435],[146,-50,-3,-103,43,9,-291,440],[143,-65,-2,-114,25,-24,-313,442],[141,-79,0,-127,6,-58,-332,442],[135,-90,7,-133,-13,-91,-348,441],[131,-102,20,-130,-32,-122,-355,437],[132,-116,28,-131,-47,-148,-362,430],[139,-129,26,-148,-57,-171,-368,427],[145,-137,17,-174,-63,-192,-371,424],[149,-139,7,-195,-67,-206,-371,421],[151,-139,1,-203,-69,-214,-364,411],[154,-138,-2,-204,-73,-218,-352,397],[155,-138,-4,-204,-75,-219,-331,374],[155,-138,-5,-204,-75,-218,-307,361],[155,-138,-5,-203,-75,-212,-277,352],[155,-135,-5,-200,-72,-202,-240,335],[154,-132,-5,-195,-67,-188,-202,319],[152,-131,-5,-187,-62,-173,-166,310],[148,-127,-4,-180,-56,-156,-135,303],[145,-119,-5,-174,-47,-139,-97,296],[143,-109,-5,-166,-34,-119,-61,287],[140,-98,-7,-153,-20,-98,-27,276],[135,-90,-7,-139,-8,-76,-1,269],[130,-80,-7,-129,7,-53,21,262],[106,-63,-2,-108,28,-29,63,241],[44,-38,23,-44,50,-7,130,211],[-29,-10,66,58,65,13,196,193],[-83,15,95,132,78,33,202,226],[-125,39,98,164,93,52,131,357],[-159,59,95,186,107,70,-17,560],[-186,76,91,201,121,86,-185,793],[-208,93,86,212,133,99,-320,1001],[-225,105,81,220,142,111,-421,1161],[-239,112,78,226,150,122,-477,1257],[-253,116,77,232,155,130,-500,1296],[-263,119,76,241,155,135,-513,1313],[-268,124,77,250,154,138,-518,1318],[-272,128,81,267,155,138,-524,1316],[-275,131,86,286,157,139,-530,1318],[-277,131,87,293,160,140,-538,1323],[-279,132,87,297,163,140,-546,1327],[-280,133,86,299,164,135,-551,1331],[-281,130,85,295,162,122,-552,1331],[-283,122,82,273,157,103,-552,1331],[-285,109,78,248,147,81,-552,1331],[-284,95,77,236,130,57,-548,1329],[-283,79,77,226,110,28,-546,1327],[-280,65,76,213,91,-5,-542,1327],[-278,53,75,202,73,-37,-536,1330],[-279,37,71,181,57,-68,-535,1332],[-279,22,67,156,42,-98,-530,1334],[-277,10,64,140,26,-126,-527,1334],[-274,-1,64,133,8,-148,-523,1332],[-270,-8,65,126,-5,-169,-512,1328],[-269,-12,65,123,-14,-190,-506,1327],[-266,-15,65,121,-21,-204,-503,1328],[-264,-17,65,120,-26,-209,-501,1328],[-264,-18,66,118,-27,-210,-501,1328],[-264,-18,66,118,-28,-209,-501,1328],[-264,-18,66,119,-27,-206,-497,1327],[-265,-18,66,121,-24,-196,-490,1325],[-267,-16,66,122,-18,-180,-488,1324],[-270,-10,66,125,-8,-163,-487,1323],[-272,-1,67,130,5,-147,-487,1323],[-275,8,66,135,19,-128,-487,1323],[-277,16,64,143,32,-107,-485,1322],[-279,25,66,166,44,-83,-484,1321],[-279,35,70,193,54,-59,-484,1320],[-275,49,70,204,64,-36,-483,1318],[-270,62,68,205,72,-9,-484,1313],[-257,68,58,180,78,23,-484,1300],[-230,72,40,141,86,52,-466,1228],[-191,72,19,115,97,73,-342,1010],[-150,69,-3,90,105,93,-251,849],[-118,66,-18,66,111,112,-311,743],[-95,65,-26,52,116,128,-348,637],[-81,66,-29,48,120,141,-185,244],[-71,67,-29,48,122,150,70,-448],[-63,66,-29,50,124,154,279,-832],[-57,66,-29,55,126,153,513,-1374],[-55,65,-28,59,128,152,616,-1470],[-53,64,-27,60,130,152,687,-1535],[-49,64,-27,56,130,153,645,-1293],[-44,63,-27,49,127,152,521,-880],[-43,58,-26,38,117,143,605,-819],[-44,49,-26,26,103,124,713,-672],[-43,37,-26,13,87,99,499,-565],[-41,25,-25,3,73,72,204,-478],[-38,16,-24,-7,61,45,235,-705],[-36,2,-20,-18,48,14,556,-1181],[-34,-15,-14,-27,32,-20,586,-1202],[-30,-29,-3,-30,14,-49,93,-674],[-28,-40,9,-30,-1,-76,-151,-343],[-28,-50,17,-33,-15,-101,-44,-271],[-28,-59,19,-45,-34,-126,34,-183],[-33,-69,24,-57,-53,-149,93,-93],[-41,-78,33,-63,-72,-167,160,-19],[-39,-86,27,-86,-89,-182,227,45],[-24,-89,4,-119,-100,-190,296,84],[-14,-90,-6,-130,-104,-192,368,90],[-12,-90,0,-118,-105,-192,438,74],[-11,-90,7,-109,-105,-192,501,43],[-8,-89,8,-107,-105,-187,540,22],[-5,-88,9,-107,-105,-176,557,-3],[-2,-87,10,-105,-101,-165,570,-44],[1,-84,13,-100,-93,-156,562,-75],[5,-78,16,-90,-82,-144,539,-110],[8,-68,17,-81,-72,-126,492,-138],[11,-60,18,-71,-64,-104,433,-163],[11,-55,19,-62,-58,-82,362,-189],[12,-46,21,-55,-49,-63,279,-206],[13,-36,24,-48,-38,-47,186,-220],[11,-27,25,-36,-25,-28,96,-233],[10,-17,25,-25,-13,-5,5,-241],[11,-8,26,-18,-1,19,-82,-243],[12,0,27,-9,12,40,-167,-236],[14,9,29,2,25,56,-241,-228],[16,19,32,9,35,71,-300,-218],[18,26,33,13,41,88,-347,-200],[17,31,34,17,45,105,-391,-173],[14,38,33,25,49,118,-415,-155],[15,42,33,32,52,131,-425,-134],[18,45,33,34,53,140,-425,-102],[18,45,34,35,53,144,-422,-60],[17,44,35,36,54,146,-399,-25],[16,44,36,40,56,148,-364,10],[16,44,40,46,59,149,-328,40],[16,47,46,57,60,151,-274,64],[17,48,55,74,61,148,-201,75],[19,48,65,87,61,138,-120,72],[17,36,60,76,49,101,-47,47],[13,20,42,48,31,60,-13,18],[8,9,23,18,15,28,-1,1],[4,3,8,2,4,8,1,-2]]
function referencePose(out,t,m,strength,energy){
 const time=((t-(state.takeStart??=t))/1000%23.9+23.9)%23.9
 const q=time*10,j=Math.floor(q),u=q-j
 const a=mapleTake[j],b=mapleTake[(j+1)%mapleTake.length]
 const at=k=>(a[k]+u*(b[k]-a[k]))*.01
 const smooth=x=>{const f=limit(x,0,1);return f*f*(3-2*f)}
 const span=(lo,hi,r)=>smooth((time-lo)/r)*smooth((hi-time)/r)
 const idle=m==='Neutral'&&!energy
 const mix=state.takeMix=(state.takeMix??1)+(Number(idle)-(state.takeMix??1))*(1-Math.exp(-Math.max(0,t-(state.takeLast??t))*.009))
 state.takeLast=t
 const motion=mix*strength*settings.physics/.91
 out.take=mix
 out.takeHead=-at(4)*3.0
 out.takeChest=-at(5)*3.0
 for(const [id,z] of pkg.rig.tsZones.entries()){
  if(z.tuned||z.placed||!z.enabled&&z.enabled!==undefined||!z.power)continue
  const k=partNames.indexOf(z.name)
  if(k<0)continue
  const gain=motion*z.power
  out['zone'+id]*=1-mix
  if(k<2){
   out['pinX'+k]=at(k*2)*gain
   out['pinY'+k]=at(k*2+1)*gain
  }else{
   out.tipLag*=1-mix;out.plumeLift*=1-mix
   out.sweepX=limit(at(6),-14,14)*gain
   out.sweepY=limit(at(7),-16,16)*gain
  }
 }
 if(!idle)return
 const happy=span(3.42,7.76,.45),cross=span(9.15,13.28,.41),low=span(12.95,18.18,.52)
 const closed=Math.max(...[[3.09,3.38,.095],[3.61,6.64,.29],[6.66,7.58,.28],[11.59,11.87,.115],[14.74,15.14,.14],[19.44,19.76,.12]].map(v=>span(...v)))
 if(settings.blink&&reviewLids===null){
  out.eyeLOpen=out.eyeROpen=(1-closed)*(1-.14*cross-.085*low)
  out.eyeSmile=out.eyeSmileL=happy*closed
 }
 out.browAngle=.39*cross-.49*low
 out.browY=.13*happy-.48*cross-.18*low
 out.takeFrown=(.73*cross+.87*low)*mix;out.puff=.7*cross;out.tearAge=.3;out.wet=.26*low;out.gazeX-=.46*cross
 if(!eyes.test&&t-focus>900)out.gazeY-=.24*low
}
function animateParts(output,dt,strength,angry,sad){
 for(const [idx,z] of pkg.rig.tsZones.entries()){
  const side=partNames.indexOf(z.name)
  if(side<0)continue
  const tail=side===2,key='zone'+idx,layer=tail&&pkg.assets?.['petalTail.png']
  if(z.enabled===0||!z.power){
   output[key]=0
   if(tail){output.tipLag=output.plumeLift=output.tailWave=output.tailRest=0}
   continue
  }
  if(!z.tuned&&!z.placed)continue
  const s=springs[idx],speed=z.speed??1,sm=z.smooth??1
  const active=nowMood===(tail?'Tail wag':'Ear flick')
  const t=dt*speed
  s.phase=(s.phase??(side===1?.7:0))+t*(tail?(active?5.7:1.57):1.65)
  s.clock=(s.clock??(side?.13:0))+dt*(z.frequency??1)
  if(active&&!s.active)s.age=side===1?-.1:0
  s.active=active;s.age=(s.age??10)+t
  const pulse=(a,w)=>Math.exp(-((a/w)**2))
  const f=s.clock%4.7
  const twitch=z.frequency===0?0:.62*pulse(f-1.15,.14)-.18*pulse(f-1.43,.16)+.3*pulse(f-3.7,.12)
  const goal=tail?(.56+(active?.62:0)-.22*sad+.18*angry)*Math.sin(s.phase)+.085*Math.sin(2*s.phase):
    .13*Math.sin(s.phase)+twitch+.78*sad-.48*angry+(active?1.2*pulse(s.age-.21,.14)-.38*pulse(s.age-.5,.16)+.55*pulse(s.age-.79,.16):0)
  const k=1-Math.exp(-dt*15*Math.sqrt(speed)/sm)
  s.drive=(s.drive||0)+k*(goal-(s.drive||0))
  s.follow=(s.follow||0)+k*(s.drive-(s.follow||0))
  const v=s.follow*z.power*settings.physics*strength
  if(tail){
   const amount=limit(v*(v<0?(z.left??1):(z.right??1)),-1.65,1.65)
   output[key]=amount;output.tipLag=output.plumeLift=0
   if(layer){const unit=1230/pkg.rig.image.width
   Object.assign(output,{layerTail:1,customTail:z.placed||0,tailX:z.cx*unit,tailY:z.cy*unit,tailW:z.rx*unit,tailH:z.ry*unit})
   output.tailRest=amount*.32;output.tailWave=0;output.tailPhase=s.phase}
  }else output[key]=limit(v*(z.angle??7)/7,-3.14,3.14)
 }
}

function drawRig(){
 if(guide.hasAttribute("hidden")||!pkg)return
 guide.replaceChildren()
 function add(type,attrs){
  const n=document.createElementNS(guide.namespaceURI,type)
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v)
  guide.append(n);return n
 }
 const pos=([x,y])=>[x*scale+ox,y*scale+oy]
 if(!$('tune').hidden){
  const z=pkg.rig.tsZones.find(z=>z.name===partNames[selectedPart])
  if(z){partPins(add,pos,z);return}
 }
 for(const path of [...pkg.rig.eyes.map(e=>e.opening),...(pkg.rig.strands||[]).map(s=>s.nodes)]){
  add('polyline',{points:path.map(pos).join(' '),fill:'none',stroke:'#70fff0','stroke-width':1.7})
  for(const pt of path){const [cx,cy]=pos(pt);add('circle',{cx,cy,r:2,fill:'#fff',style:'pointer-events:none'})}
 }
 for(const z of pkg.rig.tsZones){
  const [cx,cy]=pos([z.cx,z.cy])
  add('ellipse',{cx,cy,rx:z.rx*scale,ry:z.ry*scale,fill:'#ffc46c18',stroke:'#ffd38e','stroke-dasharray':'4 3'})
  const point=add('circle',{cx,cy,r:7,fill:'#ffbf60',stroke:'#291224'})
  point.onpointerdown=e=>{if(partNames.includes(z.name)){selectedPart=partNames.indexOf(z.name);document.querySelector('[data-page="tune"]').click();partUI();drawRig();dragPart={z,key:'center',id:e.pointerId};guide.setPointerCapture(e.pointerId);return}zoneDrag=z;e.preventDefault()}
 }
}
window.addEventListener('pointermove',e=>{
 if(!zoneDrag)return
 const [x,y]=source(e);zoneDrag.cx=limit(x,0,pkg.rig.image.width);zoneDrag.cy=limit(y,0,pkg.rig.image.height);drawRig()
})
window.addEventListener('pointerup',async()=>{if(zoneDrag){zoneDrag=null;settings.zones=pkg.rig.tsZones;await rebuild()}})
async function rebuild(){
 player?.destroy();player=null
 player=await loadMeshAvatar(canvas,pkg,{preserveMouthForm:true})
 player.setAutoMotion(false);player.setAutoIdle(false)
 camera();lighting();react('Neutral')
}
function zoneControls(){
 partUI();const box=$('zones'),list=pkg.rig.tsZones
 box.replaceChildren()
 if(settings.created&&local){
  const add=(kind)=>{
   const [x,y]=pkg.rig.view.gazeCenter,d=pkg.rig.head.rx/1.55
   const parts=kind==='Bell'?[[kind,0,1.55,.28,.32,.055,.01]]:[-1,1].map(i=>[(i<0?'Left ':'Right ')+kind,i*(kind==='ear' ?1.16:1.52),kind==='ear'?-1.64:kind==='bow'?0:1.6,kind==='ear'?.65:.42,.68,i*.065,.028])
   if(list.length+parts.length>16)return notify('Up to 16 motion zones. Remove another pair first.')
   for(const [name,X,Y,W,H,A,B] of parts)list.push({name,cx:limit(x+d*X,0,pkg.rig.image.width),cy:limit(y+d*Y,0,pkg.rig.image.height),rx:d*W,ry:d*H,dx:d*A,dy:d*B,power:1})
   if(guide.hasAttribute('hidden'))$('guideBtn').click()
   refresh()
  }
  for(const kind of ['bow','curl','Bell'])btn('zones','＋ '+(kind==='Bell'?kind:kind+'s'),()=>add(kind))
 }
 async function refresh(){settings.zones=list;springs.length=0;zoneControls();await rebuild()}
 for(const z of list){
  if(partNames.includes(z.name))continue
  range('zones',z.name,z,'power',0,1.6,.05)
  if(!settings.created||!local)continue
  const more=document.createElement('details'),title=document.createElement('summary')
  more.id='area'+list.indexOf(z);title.textContent='Adjust '+z.name;title.style.cssText='cursor:pointer;color:#dfcaff;font-size:13px'
  more.append(title);box.append(more)
  for(const [label,key] of [['Horizontal radius','rx'],['Vertical radius','ry']]){
   range(more.id,label,z,key,2,Math.ceil(Math.max(pkg.rig.image.width,pkg.rig.image.height)/2),1,drawRig)
   more.lastElementChild.querySelector('input').onchange=()=>{settings.zones=list;rebuild()}
  }
  btn(more.id,'Remove',()=>{list.splice(list.indexOf(z),1);refresh()})
 }
}
let profileId='',meshSession=null
if(local){
 const edit=document.createElement('button')
 edit.id='editCurrentMesh';edit.textContent='Edit Current Mesh'
 $('creator').before(edit)
 edit.onclick=async()=>{
  if(!player||meshSession||filmTime!==null||edit.disabled)return
  edit.disabled=true;edit.textContent='Opening Creator…'
  try{
   const source=importedRig||project?null:mapleEdit?'maple-open':petal?'petal':mirei?'mirei':roselle?'roselle':yuzu?'yuzu':amber?'amber':momo?'momo':'chibi'
   const tracking=Object.fromEntries([...Object.keys(gazeLimits),'follow','pageFollow'].map(k=>[k,settings[k]]))
   await (await import('./roundtrip.js')).openCurrent({row:importedRig?null:draftRow,source,settings:{...settings,...eyeInspection},pkg,bytes,room:customBackground,tracking})
  }catch(e){notify('Could not open Mesh Creator. '+e.message)}
  finally{edit.disabled=false;edit.textContent='Edit Current Mesh'}
 }
 const sculpt=document.createElement('button')
 sculpt.textContent='Edit expression points';sculpt.id='editPoints'
 $('perform').prepend(sculpt)
 sculpt.onclick=async()=>{
  if(!player||meshSession||filmTime!==null)return
  const {startSculpt}=await import('./sculpt.js')
  const original={zoom:settings.zoom,x:settings.x,y:settings.y,follow:settings.follow,interactive:settings.interactive,softExpressions:settings.softExpressions}
  const name=cast.includes(nowMood)?nowMood:$('scoreName').value
  run(false);$('clear').click()
  Object.assign(settings,{follow:false,interactive:false,softExpressions:true})
  const draft=structuredClone(settings.meshEdits||{})
  meshSession={draft,name,hold:true,phase:.42}
  const select=n=>{
   meshSession.name=n
   react(n,settings.emotionTime[n]*1000)
  }
  select(name)
  player.filmMode(true)
  startSculpt({session:meshSession,cast,select,canvas,mesh:()=>player.controlMesh(),image:pkg.rig.image,
   view:()=>({scale,ox,oy}),settings,camera,
   finish(save){
    const n=meshSession.name
    if(save){
     const data={...settings,...original,softExpressions:true,meshEdits:draft,zones:pkg.rig.tsZones}
     try{
      localStorage.setItem('ts.poses.v1.'+profileId,JSON.stringify({emotionMix:data.emotionMix,emotionTime:data.emotionTime,poseControls:data.poseControls,softExpressions:true,meshEdits:draft}))
     }catch{return false}
     settings.meshEdits=draft
    }
    meshSession=null;player.filmMode(false)
    Object.assign(settings,original)
    camera()
    if(save){
     settings.softExpressions=true
     $('scoreName').value=n;$('scoreName').onchange();$('storePoses').click()
     notify('Mesh saved · '+n)
    }else react('Neutral')
    return true
   }})
 }
}
async function load(data,custom,created=false,source=null){

 const next=await openAvatar(data)
 if(local){
  if(source){
   for(const field of ['emotionMix','emotionTime','poseControls','meshEdits'])settings[field]=structuredClone(source[field]??{})
   settings.softExpressions=source.softExpressions??true
  }
  if(!importedRig)profileId=tuningKey
  else if(source)profileId=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('')
 }
 if(!created&&!custom&&next.manifest.motion){created=true;delete settings.zones}
 pkg?.release();pkg=next;bytes=data
 honeyScene=pkg.manifest.name==="Honey"&&pkg.manifest.motion?.[2]?.[0]==="Tail"
 isPetal=!!pkg.assets?.['petalTail.png']||!!pkg.manifest.motion?.some(z=>z[0]==='Tail'&&z[5]===0&&z[6]===0)
 settings.custom=custom
 settings.created=created
 const [x,y]=pkg.rig.view.gazeCenter,d=pkg.rig.head.rx/1.55
 const accessory=(name,cx,cy,rx,ry,dx,dy,power)=>({name,cx,cy,rx:d*rx,ry:d*ry,dx:d*dx,dy:d*dy,power})
 const extras=pkg.manifest.name==='Leo'&&pkg.rig.image.width===1024&&pkg.rig.image.height===1536
 const optional=[accessory('Left earring',extras?405:x-d,extras?389:y+d*.6,.14,.25,-.048,.012,extras?1:0),accessory('Right earring',extras?621:x+d,extras?351:y+d*.6,.14,.25,.048,.012,extras?1:0),accessory('Pendant',extras?526:x,extras?705:y+2.5*d,.29,.5,.04,.02,extras?.8:0)]
 pkg.rig.tsZones=custom?(settings.zones||zones.map(([name,cx,cy,rx,ry,dx,dy])=>({name,cx,cy,rx,ry,dx,dy,power:1}))):created?(settings.zones||pkg.manifest.motion?.map(([name,cx,cy,rx,ry,dx,dy])=>({name,cx,cy,rx,ry,dx,dy,power:1}))||optional):[]
 springs.length=0;dragPart=null;originalParts.clear()
 for(const z of pkg.rig.tsZones)if(partNames.includes(z.name))originalParts.set(z.name,{...z})
 settings.name=(!importedRig&&draftRow?.name)||pkg.manifest.name||settings.name||'Avatar'
 if(custom&&!importedRig&&!project)settings.name=cfg.name||settings.name
 $('name').textContent=settings.name
 if(!$('parts')){const parts=document.createElement('div');parts.id='parts';$('tune').prepend(parts)}
 const panel=$('expressionEditor')||document.createElement('details')
 panel.id='expressionEditor'
 panel.innerHTML=`<summary>Expression studio</summary>
 <div id="scoreBar"><select aria-label="Expression" id="scoreName"></select>
 <div class="row"><button id="tryPose">Play</button><button id="allPoses">Play 10</button><button class="primary" id="storePoses">Save all</button></div>
 <small role="status" id="scoreStatus"></small></div>
 <div id="scoreSliders"></div><div class="row"><button id="restorePose">Reset pose</button><button id="undoScore">Undo edits</button></div>
 <p>Sliders adjust the original animation. Save all keeps these ten poses in this browser. Export character to take them with you.</p>`
 $('tune').insertBefore(panel,$('parts'))
 const use=document.createElement('input');use.type='checkbox';use.checked=!!(settings.softExpressions||pkg.rig.mapleBreath);use.disabled=!!pkg.rig.mapleBreath
 const label=document.createElement('label');label.append(use,' Soft expressions');panel.append(label)
 const pick=$('scoreName'),status=$('scoreStatus')
 const snapshot=()=>structuredClone({emotionMix:settings.emotionMix,emotionTime:settings.emotionTime,poseControls:settings.poseControls,meshEdits:settings.meshEdits,softExpressions:settings.softExpressions})
 const key='ts.poses.v1.'+profileId
 if(local&&profileId)try{
  const saved=JSON.parse(localStorage.getItem(key))
  if(saved)Object.assign(settings,saved)
 }catch{}
 settings.emotionMix??={};settings.emotionTime??={};settings.poseControls??={}
 for(const [i,name] of cast.entries()){
  pick.add(new Option((i+1).toString().padStart(2,'0')+'   '+name,name))
  settings.emotionMix[name]??=1;settings.emotionTime[name]??=lengths[i]
  settings.poseControls[name]??={}
 }
 use.checked=!!(settings.softExpressions||pkg.rig.mapleBreath)
 let checkpoint=snapshot()
 const reportScore=text=>status.textContent=(pkg.manifest.name||settings.name)+' · '+text
 reportScore('10 expressions')
 use.onchange=()=>{settings.softExpressions=use.checked;reportScore('Unsaved changes')}
 const playScore=()=>{
  if(!use.checked){use.checked=true;use.onchange()}
  if(!allowed(pick.value))return reportScore('Enable this move in Perform')
  manual(pick.value,settings.emotionTime[pick.value]*1000)
 }
 $('tryPose').onclick=playScore
 $('allPoses').onclick=()=>{
  if(loop){run(false);return}
  if(!use.checked){use.checked=true;use.onchange()}
  let index=0
  function next(){
   if(index===cast.length){run(false);return}
   pick.value=cast[index++];scoreUI();playScore()
   loop=setTimeout(next,settings.emotionTime[pick.value]*1000+80)
   $('allPoses').textContent='Stop'
  }
  next()
 }
 $('storePoses').onclick=()=>{
  if(!profileId||!local)return reportScore('Use Export character to save')
  try{
   const copy=snapshot()
   localStorage.setItem(key,JSON.stringify(copy));checkpoint=copy;reportScore('All 10 saved on this device')
  }catch{reportScore('Storage unavailable. Export character instead.')}
 }
 $('restorePose').onclick=()=>{
  const n=pick.value
  settings.emotionMix[n]=1;settings.emotionTime[n]=lengths[cast.indexOf(n)];settings.poseControls[n]={}
  scoreUI();playScore();reportScore('Pose reset · Save to keep')
 }
 $('undoScore').onclick=()=>{
  Object.assign(settings,structuredClone(checkpoint));use.checked=!!settings.softExpressions
  scoreUI();manual(pick.value,settings.emotionTime[pick.value]*1000);reportScore('Edits reverted')
 }
 const has=name=>pkg.rig.tsZones.some(z=>z.name===name&&z.enabled!==0&&z.power)
 const groups=()=>[
  ['Playback',['Intensity','mix',0,1.25],['Seconds','time',1,9],['Transition speed','ease',.4,2,1]],
  ['Eyes & brows',['Openness','open',-.9,.45],['Left lid','lidL',-1,.5],['Right lid','lidR',-1,.5],['Gaze horizontal','x'],['Gaze vertical','y'],['Blink depth','blink',0,1,1],['Brow height','lift'],['Brow angle','brow']],
  ['Mouth & cheeks',['Mouth opening','jaw'],['Mouth shape','form'],['Pout','pout'],['Puffed cheeks','puff'],['Blush','heat'],['Tears','wet']],
  ['Head',['Tilt','roll',-20,20],['Nod','nod',-20,20],['Turn','turn',-20,20]],
  ['Ears',...['Left','Right'].flatMap(side=>has(side+' ear')?[[side+' fold',side.toLowerCase(),-2,2],[side+' twitch',side+'Pulse',0,1]]:[])],
  ['Tail',...(has('Tail')?[['Swing','swing',0,2,1],['Wag','wag',0,1.5],['Speed','speed',.2,3,1],['Direction','offset'],['Lower tail','drop']]:[])]
 ]
 function scoreUI(){
  const name=pick.value,box=$('scoreSliders'),pose=settings.poseControls[name]
  const opened=[...box.querySelectorAll('details[open]')].map(d=>d.id)
  box.replaceChildren()
  for(const [title,...fields] of groups()){
   const section=document.createElement('details')
   section.id='score'+title.split(' ')[0];section.open=opened.length?opened.includes(section.id):title==='Playback'||title==='Eyes & brows'
   const summary=document.createElement('summary');summary.textContent=title;section.append(summary);box.append(section)
   if(!fields.length){section.append('No active motion zone. Check Parts.');continue}
   for(const [caption,k,min=-1,max=1,initial=0] of fields){
    const target=k==='mix'?settings.emotionMix:k==='time'?settings.emotionTime:pose
    const field=target===pose?k:name
    target[field]??=initial
    range(section.id,caption,target,field,min,max,max>9?.5:k==='time'?.1:.05,()=>{
     if(nowMood!==name||loop||until-clock()<250)playScore()
     reportScore('Unsaved changes')
    })
    const slider=section.lastChild.querySelector('input')
    slider.setAttribute('aria-label',caption);slider.onchange=playScore
   }
  }
 }
 if(local&&pkg.assets?.['sprites/sprites.json']){
  const art=document.createElement('details')
  art.innerHTML='<summary>Optional pose artwork</summary><p>Choose a pose above. Use a PNG of the same portrait with that expression. Keep the same crop and head angle. Blinking and speech take priority.</p><select aria-label="Artwork region"><option value="both">Eyes and mouth</option><option value="mouth">Mouth only</option><option value="eyes">Eyes only</option></select><input type="file" accept="image/png" aria-label="Pose PNG" style="max-width:100%"><button>Remove artwork</button><p>Use Export character to save artwork. Save tuning keeps sliders only.</p>'
  panel.append(art)
  const swap=async file=>{
   const id=cast.indexOf($('scoreName').value),previous=pkg
   art.inert=true
   try{
    const {patchPose}=await import('./pose-art.js')
    const changed=await patchPose(bytes,id,file,art.querySelector('select').value)
    if(pkg!==previous)return
    settings.zones=pkg.rig.tsZones
    await load(changed,settings.custom,settings.created)
    $('scoreName').value=cast[id];$('scoreName').onchange()
    $('expressionEditor').open=true
    notify(file?'Pose artwork aligned · Export to keep':'Pose artwork removed')
   }catch(err){notify(err.message)}finally{art.inert=false}
  }
  art.querySelector('input').onchange=e=>{if(e.target.files[0])swap(e.target.files[0])}
  art.querySelector('button').onclick=()=>swap(null)
 }
 panel.ontoggle=()=>{if(panel.open)scoreUI()}
 $('scoreName').onchange=()=>{scoreUI();playScore()};scoreUI()
 zoneControls()
 if(!custom&&!created)$('zones').textContent='Custom motion zones are specific to Koharu.'
 await rebuild()
}
// Vector accents share the timeline of the face, including offline export.
const fx=document.createElement('canvas')
fx.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
canvas.after(fx)
const fxCtx=fx.getContext('2d')
function accents(c,w,h,name,age,remaining,dots){
 const min=Math.min(w,h),x=w*.845,y=h*.246
 c.save();c.translate(x,y);c.scale(min/720,min/720)
 c.globalAlpha=limit(age*5,0,1)*limit(remaining*4,0,1)
 const fill=(color)=>{c.fillStyle=color;c.fill()}
 const disk=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);fill(color)}
 function sparkle(x,y,size,col){
  c.save();c.translate(x,y)

  c.beginPath();c.moveTo(0,-size)
  for(let j=0;j<4;j++){c.quadraticCurveTo(size*.12,-size*.12,size,0);c.rotate(Math.PI/2)}
  fill(col);c.restore()
 }
 c.shadowColor='#63225055';c.shadowBlur=min*.008;c.shadowOffsetY=2
 if(name==='Thinking'&&dots){
  c.beginPath();c.roundRect(-52,-26,104,52,26);fill('#fffbfff4')
  disk(-32,35,7,'#fffbfff4');disk(-43,46,3.5,'#fffbfff4')
  for(let i=0;i<3;i++){const b=Math.max(0,Math.sin(age*5.1-i*.78));disk((i-1)*19,-6*b,5.5,b>.35?'#904574':'#c9a4ba')}
 }
 if(name==='Confused'||name==='Curious'){
  c.translate(0,4*Math.sin(age*3));c.rotate(.13*Math.sin(age*3))
  c.textAlign='center';c.font='bold '+(name==='Curious'?52:76)+'px Georgia';c.lineWidth=6;c.strokeStyle='#704267aa'
  c.strokeText('?',0,16);c.fillStyle='#fff8eb';c.fillText('?',0,16)
  if(name==='Confused'&&age>.86){c.translate(-w*.69*720/min,16);c.rotate(-.34);c.font='bold 48px Georgia';c.strokeText('?',0,0);c.fillText('?',0,0)}
 }
 if(['Excited','Happy','Greeting','Wink','Chime'].includes(name)){
  const count=name==='Excited'?8:name==='Happy'?4:2
  for(let i=0;i<count;i++){
   const phase=(age-i*.135)/1.08
   if(phase<0||phase>1)continue
   const left=i%2
   const xx=(left?-w*.69*720/min:0)+27*Math.sin(i*4+phase)
   const yy=30+(i%4)*42-66*phase
   const r=(i%3===0?25:14)*Math.sin(phase*Math.PI)
   sparkle(xx,yy,r+1,'#ffbb58');sparkle(xx,yy,r*.78,'#fffde0')
  }
 }
 if(name==='Shy'){
  for(let i=0;i<2;i++){
   const t=(age-.38-i*.48)/1.55;if(t<0||t>1)continue
   c.save();c.translate(i*22-9,80-105*t);c.rotate(i?.2:-.21)
   const s=Math.sin(Math.PI*t)*(i?.7:1);c.scale(s,s)
   c.beginPath();c.moveTo(0,18);c.bezierCurveTo(-38,-8,-10,-28,0,-11);c.bezierCurveTo(11,-28,38,-8,0,18);fill('#ff86a5');disk(-9,-10,2.8,'white');c.restore()
  }
 }
 if(name==='Sleeping'||name==='Sleepy'){
  for(let i=0;i<3;i++){
   const t=(age*.45+i/3)%1;c.save();c.globalAlpha*=Math.sin(Math.PI*t);c.fillStyle='#f9f4ff'
   c.font='italic bold '+(22+t*24)+'px Georgia';c.fillText('z',t*38-15,75-122*t);c.restore()
  }
 }
 if(name==='Surprised'||name==='Laughing'){
  for(const d of [-1,1]){
   c.save();if(d<0)c.translate(-w*.69*720/min,0);c.scale(d,1)
   const k=name==='Surprised'?Math.max(0,1-age/1.12):.5+.24*Math.sin(age*14)
   c.strokeStyle=name==='Surprised'?'#ffecad':'#fff7ef';c.lineCap='round';c.lineWidth=5
   for(let j=-1;j<=1;j++){c.beginPath();c.moveTo(11,60+j*13);c.lineTo(11+29*k,60+j*(13+18*k));c.stroke()}c.restore()
  }
 }
 c.restore()
}
let filmTime=null
function clock(){return filmTime??performance.now()}

const durations={...Object.fromEntries(cast.map((n,i)=>[n,lengths[i]*1000])),'Look up':2900,Ponytail:2400,Sad:6000,Angry:4200,Thinking:4700,Curious:3400,Confused:3500,Happy:3400,Excited:3100,Shy:3900,Laughing:2900,Relieved:3800,Surprised:2200,Sleepy:4100,Wink:1150,Listening:3200,Reading:3300}
function indicate(){$('thought').hidden=!(settings.indicator&&nowMood==='Thinking')}
$('accents').checked=settings.accents;$('accents').onchange=()=>settings.accents=$('accents').checked
$('dots').checked=settings.indicator
$('dots').onchange=()=>{settings.indicator=$('dots').checked;indicate()}
let side=1
function allowed(name){return name==='Neutral'||(!settings.disabledMoves.includes(name)&&(name!=='Lips'||settings.lips))}
function react(name,ms=(settings.emotionTime?.[name]*1000||durations[name]||2400)){
 if(!player)return
 if(!meshSession&&!allowed(name))return
 if(name!=='Neutral')replayUntil=0
 if(name==='Blink'){blinkTime=clock();return}
 if(name==='Listening'&&nowMood===name){until=clock()+ms;return}
 nowMood=name;began=clock();until=began+ms;indicate()
 if(name==='Thinking'||name==='Curious'||name==='Confused')side=Math.random()<.5?-1:1
 if(['Thinking','Shy','Relieved','Wink','Surprised'].includes(name))nextBlink=began+Math.min(ms,3100)+200
 player.setExpression((pkg.rig.mapleBreath||settings.softExpressions)&&role(name)>=0?'neutral':({Happy:'happyTalk',Excited:'happyTalk',Shy:'shy',Angry:'angry',Sad:'sad',Laughing:'smile'})[name]||'neutral')
 $('state').textContent=name==='Neutral'?'Live':name
 mark('moods',name);mark('gestures',name)
 if(filmTime===null&&name==='Chime')chime()
}
function run(on){
 if($('allPoses'))$('allPoses').textContent='Play 10'
 clearTimeout(loop);loop=0
 $('loop').setAttribute('aria-pressed',on);$('loop').textContent=on?'Ⅱ Stop moves':'▷ All moves'
 if(on&&(held||Object.keys(fixed).length))$('clear').click()
 if(!on){react('Neutral');return}
 function cycle(){
  const list=sequence.filter(n=>allowed(n)&&!settings.skip.includes(n)&&(settings.custom||n==='Tail wag'&&pkg.rig.tsZones.some(z=>z.name==='Tail'&&z.power)||n==='Ear flick'&&pkg.rig.tsZones.some(z=>z.name.endsWith(' ear')&&z.power)||!['Ear flick','Tail wag'].includes(n)))
  if(!list.length)return run(false)
  const name=list[step++%list.length]
  const length=settings.emotionTime?.[name]*1000||durations[name]||1900;react(name,length);loop=setTimeout(cycle,length+270)
 }
 step=0;cycle()
}
function manual(n,ms){if(!allowed(n))return;if(held||Object.keys(fixed).length)$('clear').click();if(loop)run(false);react(n,ms)}
function response(text,emotion){manual(resolveMood(text,emotion))}
function onLevel(v,r=0,s=0){
 voice=limit(v,0,1);form=limit(r-s,-1,1);lastVoice=performance.now()
 if(v>.02&&loop)run(false)
 if(v>.02&&nowMood==='Thinking')react('Neutral')
 if(v>.02&&(held||'mouthOpen' in fixed)){held=false;delete fixed.mouthOpen;player?.stopLipSync();poseUI()}
}
function frame(t,offline=false){
 if(!offline){requestAnimationFrame(frame);if(filmTime!==null||reviewPaused)return}
 if(!player)return
 const elapsedFrame=limit((t-last)/1000,0,.4),dt=Math.min(.05,elapsedFrame);last=t
 if(meshSession){
  const edit=meshSession
  const poseKey=[edit.name,edit.phase,edit.hold].join(':')
  if(edit.poseKey!==poseKey){edit.poseKey=poseKey;edit.settle=t+550}
  const pins=edit.draft[edit.name]
  const viewport=[scale,ox,oy,edit.compare].join(':')
  if(edit.hold&&t>edit.settle&&edit.pins===pins&&edit.view===viewport)return
  edit.pins=pins;edit.view=viewport;edit.revision=(edit.revision||0)+1
  const duration=settings.emotionTime[meshSession.name]*1000
  if(meshSession.hold){began=t-duration*meshSession.phase;until=began+duration}
  else if(t>until)react(meshSession.name,duration)
 }
 if(t>until&&nowMood!=='Neutral')react('Neutral')
 const age=Math.max(0,(t-began)/1000),a=t*.001,m=nowMood
 const A=settings.energy*({Energetic:1.24,Calm:.62,Shy:.8,Serious:.7,Playful:1.16}[settings.personality]||1)
 const ease=(v,to,rate)=>v+(to-v)*(1-Math.exp(-elapsedFrame*rate))
 const sad=state.sad=ease(state.sad||0,+(m==='Sad'),m==='Sad'?3.3:5)
 const angry=state.angry=ease(state.angry||0,+(m==='Angry'),m==='Angry'?8:4)
 const profile=comfort(),strength=profile==='still'?0:profile==='reduced'?.17:1
 const k=1-Math.exp(-elapsedFrame*17*settings.response)
 const tracking=settings.follow&&Number.isFinite(focus)&&(!settings.returnAfter||t-focus<settings.returnAfter*1000)
 for(let i=0;i<2;i++)look[i]+=((tracking?gazeResponse(aim[i],settings):0)-look[i])*k
 if(t>nextBlink){
  if(settings.blink)blinkTime=t
  const tempo=({Calm:1.24,Shy:.8,Energetic:.85,Serious:1.16})[settings.personality]||1
  nextBlink=t+(Math.random()<.105?380+Math.random()*140:(2200+Math.random()*3900)*tempo)
 }
 const lid=delay=>{
  const elapsed=(t-blinkTime-delay)/(m==='Sleepy'?1.55:1+sad*.39-angry*.15)
  const k=limit(Math.min(elapsed/112,(316-elapsed)/160),0,1)
  return 1-k*k*(3-2*k)
 }
 const output={},is=n=>m===n?1:0
 const energy=voice>0&&t-lastVoice<320?voice:0
 // Pose cues are measured from the start of the current reaction.
 const smooth=(lo,hi,x=age)=>{const v=limit((x-lo)/(hi-lo),0,1);return v*v*(3-2*v)}
 const beat=(center,width)=>Math.exp(-(((age-center)/width)**2))
 const pulse=(start,peak,end)=>smooth(start,peak)*(1-smooth(peak,end))
 const sigh=beat(1.65,.6)
 const focusWeight=1-.78*sad-.46*angry
 const followHead=v=>settings.eyesOnly?0:Math.sign(v)*Math.max(0,Math.abs(v)-.28)**1.45
 const target={angleX:followHead(look[0])*10,angleY:-followHead(look[1])*7,angleZ:0,
  bodyAngleZ:0,gazeX:look[0]*focusWeight-sad*.25,gazeY:-look[1]*(1-.84*sad-.65*angry)-sad*.54+angry*.18,
  browY:0,browAngle:0,blush:.63*angry+settings.bond*.0015}
 let lids=1,smiling=0,ear=0,breathDelta=0,opening=0,rounded=0
 const attend=(x,y)=>{target.gazeX=x;target.gazeY=y}
 const lean=(turn,pitch,roll)=>{target.angleX=turn;target.angleY=pitch;target.angleZ=roll}
 const chuckle=beat(.29,.14)+.84*beat(.68,.14)+.59*beat(1.14,.16)+.41*beat(1.77,.21)
 switch(m){
 case 'Thinking':{
  const phase=age%5.4,shift=smooth(1.84,2.05,phase)-smooth(3.31,3.56,phase)
  const lift=smooth(.09,.48),release=Number.isFinite(until)?smooth(0,.43,(until-t)/1000):1
  attend(side*(.54-.88*shift)*release,(1-.19*shift)*release)
  lean(side*(8-11*shift)*lift,13*lift+Math.sin(age*2),side*(11-6*shift)*lift)
  target.browY=.59+.24*shift;target.browAngle=-.24;ear=.25*beat(.75,.18)
  if(settings.blink)lids=1-pulse(1.74,1.83,2.02)
  break}
 case 'Curious':
  lean(side*7,3,side*(13+3*beat(.58,.22)));target.browY=.68
  attend(.27*look[0]+side*.26,.23-.24*look[1]);ear=-.57*beat(.41,.26);opening=.22*beat(.62,.4);rounded=.7;break
 case 'Confused':{
  const shift=smooth(1.08,1.5);attend(side*(.56-1.05*shift),.24);lean(side*(7-13*shift),-3,side*(12-22*shift))
  target.browAngle=-.48;target.browY=.28;ear=.6*beat(1.4,.26);lids=1-.26*beat(1.22,.23);break}
 case 'Relieved':
  lids=1-pulse(.24,.49,1.57);smiling=.86;breathDelta=.25*beat(.45,.32)-.29*beat(1.4,.48)
  lean(0,5-14*beat(1.23,.59),4);target.blush+=.29;ear=.48*beat(1.22,.54);break
 case 'Happy':
  target.blush+=.37;target.angleZ+=6*beat(1.22,.89);target.angleY+=5*beat(.48,.23)-3*beat(.9,.27)
  smiling=1;lids=1-.99*pulse(.54,.72,1.16);ear=-.36*beat(.45,.21);break
 case 'Excited':
  lean(0,5+7*beat(.28,.18),5*Math.sin(6*age)*Math.exp(-age*.9));target.blush+=.5
  target.browY=.55;ear=-.89*beat(.34,.27);opening=.54*beat(.48,.46)+.32*beat(1.27,.28);rounded=-.29;smiling=1;break
 case 'Laughing':
  lean(3,4-12*chuckle,5+3*chuckle);target.bodyAngleZ+=2.7*chuckle
  opening=.16+.68*chuckle;rounded=-.12;ear=.45*chuckle;breathDelta=.22*chuckle;break
 case 'Shy':{
  const peek=pulse(1.33,1.76,2.64)
  attend(-.96+.54*peek,-.94+.67*peek);lean(-9+6*peek,-13+7*peek,-12+4*peek)
  target.blush+=.8;target.bodyAngleZ-=3;ear=.83-.58*peek;lids=1-pulse(.27,.39,.71);break}
 case 'Surprised':
  lean(0,4+11*beat(.22,.19),-2);attend(0,.12);target.browY=.95;ear=-1.24*beat(.26,.3)
  opening=.67*pulse(0,.21,1.86);rounded=.65;lids=1-.98*pulse(1.21,1.31,1.52);break
 case 'Wink':target.angleZ+=10*beat(.42,.31);target.blush+=.43;ear=-.4*beat(.4,.25);break
 case 'Sleepy':
  lids=.57-.56*pulse(.7,1.25,2.01)-.41*beat(3.23,.42);lean(1,-6-8*beat(1.52,.58),8);ear=.72;break
 case 'Sleeping':lean(0,-13,9);ear=1;break
 case 'Listening':target.angleZ+=6;target.angleY-=6*beat(.72,.22);target.browY=.29;ear=-.25;break
 case 'Ponytail':
  lean(6*beat(.46,.31)-3*beat(1.05,.3),2,6*beat(.62,.4));break
 case 'Look up':{
  const raise=smooth(.48,.98)
  attend(.33*(1-raise),-.97+raise*1.12)
  lean(1,-9+14*smooth(.59,1.38),-3*raise)
  target.browY=.42*beat(1.09,.41);target.blush+=.19*raise
  if(settings.blink)lids=1-pulse(.42,.51,.69)
  break}
 case 'Window':{
  const turn=pulse(.05,.66,4.5)
  attend(.82*turn,.54*turn);lean(8*turn,4*turn,-3*turn)
  target.browY=.22*turn
  if(settings.blink)lids=1-pulse(.32,.44,.59)
  break}
 case 'Stretch':{
  const relax=pulse(.1,1.52,3.55)
  lean(-2*relax,8*relax,5*relax);breathDelta=.37*relax
  lids=1-.95*pulse(.23,.87,2.19);smiling=.5*relax;break}
 case 'Tea':{
  const lift=pulse(.12,1.48,3.41)
  attend(.04,-.8*lift);lean(0,-8*lift,-2*lift)
  target.blush+=.21*lift;lids=1-.85*pulse(.77,1.19,2.2);break}
 case 'Writing':{
  const ink=pulse(.04,.33,3.62)
  attend((-.48+.74*smooth(.14,2.8))*ink,-.89*ink)
  lean(-3*ink,-8*ink,-5*ink);target.browY=-.14*ink;break}
 case 'Reading':{
  if(reader){
   const scan=Math.max(0,age-.19)%1.32
   const track=.33*smooth(0,.12,scan)+.38*smooth(.43,.55,scan)+.29*smooth(.87,1,scan)-smooth(1.16,1.31,scan)
   const weight=smooth(.02,.31)*smooth(0,.48,(until-t)/1000)
   attend((-.36+track*1.06)*weight+look[0]*(1-weight),-.96*weight-look[1]*(1-weight))
   lean(target.gazeX*4,-10*weight,2*weight)
   if(settings.blink)lids=1-pulse(1.33,1.43,1.59)
   break
  }
  const line=age%1.56;attend(-.59+1.13*(smooth(0,1.39,line)-smooth(1.39,1.56,line)),-.66);lean(target.gazeX*6,-8,1);break}
 case 'Greeting':case 'Nod':target.angleY+=-14*beat(.37,.19)+5*beat(.71,.24)-5*beat(1.07,.19);if(m==='Greeting'){target.blush+=.25;target.angleZ+=7}break
 case 'Shake':target.angleX+=23*Math.sin(age*9)*Math.exp(-age*1.5);break
 case 'Head tilt':target.angleZ+=16;break
 case 'Sway':target.angleZ+=14*Math.sin(age*3);target.bodyAngleZ+=5*Math.sin(age*3-.44);break
 }
 if(reader){
  const ink=is('Writing')*pulse(.12,.66,3.5)
  output.penStroke=state.pen=ease(state.pen||0,ink*(.6*Math.sin(age*7)+.32*Math.sin(age*13.2)),17)*strength
  output.teaLift=state.cup=ease(state.cup||0,is('Tea')*pulse(.12,1.48,3.41),8)*strength
 }
 if(isPetal){
  output.plumeRig=1
  const talk=state.talk=ease(state.talk||0,energy>.03||m==='Lips'?1:0,energy>.03?5:2.6)
  if(m==='Happy'){
   const grin=pulse(.15,.58,1.35)
   lids=1-.17*beat(1.44,.7)-grin
   target.blush+=.24*beat(.93,.78);target.browY=.19
   opening=.47*beat(.78,.37);rounded=-.55
  }
  if(m==='Laughing'){
   smiling=1;lids=1-pulse(.095,.27,1.33)-.28*beat(1.76,.28)
   target.blush+=.49;target.browY=.22;rounded=-.6
  }
  const quiet=1-.8*talk
  target.angleY*=quiet*.53;target.angleX*=quiet*.65;target.angleZ*=quiet*.66
  target.bodyAngleZ*=quiet*.34
  target.browY+=.12*talk
  breathDelta*=quiet*.55
  const wag=state.wag=ease(state.wag||0,is('Tail wag')*pulse(0,.35,2.38)+.72*is('Excited')+.46*is('Happy')+.51*is('Laughing'),4)
  state.tailPhase=(state.tailPhase||0)+dt*(1.55+wag*4.85+.28*talk)
  output.tailPhase=state.tailPhase
  const power=pkg.rig.tsZones.find(z=>z.name==='Tail')?.power??0
  const weight=limit(power*settings.physics*strength,0,1.3)
  output.tailWave=weight*(.142+.032*talk+.23*wag)*(1-.66*sad)
  output.tailRest=weight*(-.036-.11*sad+.02*wag)
 }
 if((m==='Neutral'||m==='Listening')&&!tracking&&strength&&settings.gazeDrift){
   if(t>(state.glanceAt||0)){
    state.glanceAt=t+1000+Math.random()*2700
    state.fixX=(Math.random()-.5)*.23; state.fixY=(Math.random()-.5)*.15
   }
   target.gazeX+=state.fixX*strength*settings.gazeDrift*.01;target.gazeY+=state.fixY*strength*settings.gazeDrift*.01
 }
 if(reader){
  if(energy&&['Neutral','Listening','Greeting','Reading'].includes(m)){
   target.browY+=Math.min(.18,energy*.25)
   target.angleY+=Math.min(1.5,energy*2.2)
  }
 }
 output.eyeLift=m==='Thinking'?1.24:reader&&['Reading','Look up'].includes(m)?1.15:.8
 target.angleY+=-sad*(9+3*sigh)+angry*(-7+3*Math.exp(-age*2)*Math.sin(age*12))
 target.angleX*=1-.58*sad-.38*angry
 target.angleZ=target.angleZ*(1-.6*sad-.7*angry)+sad*6-angry*4
 target.bodyAngleZ+=sad*3-angry*1.8
 target.blush+=angry*.17
 output.wet=state.wet=ease(state.wet||0,m==='Sad'?limit((age-.18)*1.6,0,1)*settings.tears:0,4)
 output.heat=state.heat=ease(state.heat||0,m==='Angry'?settings.flush*(1.14+.06*Math.sin(age*5)):0,3)
 if(m==='Sad')state.tearAge=Math.max(0,age)
 output.tearAge=state.tearAge||0
 if(!settings.follow)focus=-Infinity
 if(eyes.test){[target.gazeX,target.gazeY]=eyes.test}
 Object.assign(output,gazeParameters(settings))
 for(const [key,v] of Object.entries(target)){
  const eye=key.startsWith('gaze')
  const axis=key.startsWith('angle')||key==='bodyAngleZ'
  if(axis){
   const roll=key==='angleZ',body=key==='bodyAngleZ'
   const cap=body?1.5:roll?4.5:7
   const goal=limit(v*A*(body?.24:roll?.32:.48),-cap,cap)*strength*(settings.pinShoulders?(body?.22:.83):1)
   const prior=state[key]||0,velocity=(roll?10:body?5:18)*dt
   const next=ease(prior,goal,m==='Neutral'?3.2:4.7)
   state[key]=prior+limit(next-prior,-velocity,velocity)
  }else state[key]=ease(state[key]||0,v*(eye?1:A),eye?16*settings.response:8)
  output[key]=state[key]
 }
 output.motionScale=strength*(isPetal?.10:.30)
 output.shoulderGuard=settings.pinShoulders||profile!=='calm'?1:settings.shoulderGuard
 output.breath=limit(.5+breathDelta+.36*Math.sin(a*1.4)*(1-.66*sad-.55*angry)+sad*(.22*Math.sin(age*2)-.27*sigh)+angry*.23*Math.sin(age*3.9),0,1)*settings.breath*(isPetal?.20:.42)*strength
 state.rest=(state.rest??1)+((m==='Sleeping'?0:1)-(state.rest??1))*(1-Math.exp(-dt*19))
 state.lids=ease(state.lids??1,lids,26)
 output.eyeLOpen=state.rest*lid(8)*state.lids;output.eyeROpen=state.rest*lid(0)*state.lids
 output.eyeSmile=output.eyeSmileL=smiling
 if(m==='Wink'){output.eyeLOpen*=1-pulse(.04,.19,.65);output.eyeSmileL=1}
 if(reviewLids!==null){output.eyeLOpen=output.eyeROpen=reviewLids;output.eyeSmile=output.eyeSmileL=0}
 output.mouthOpen=settings.lips?Math.max(energy*settings.gain,is('Lips')*(.36+.34*Math.sin(age*13)),energy||t-lastVoice<230?0:opening):0

 state.jaw=(state.jaw||0)+(limit(output.mouthOpen,0,1)-(state.jaw||0))*(1-Math.exp(-dt*(output.mouthOpen>state.jaw?33:21)))
 output.mouthOpen=settings.lips?state.jaw:0
 output.mouthForm=energy?form:is('Lips')?Math.sin(age*5):rounded
 const pose=output.angleX+.65*output.angleZ
 state.hairRest=ease(state.hairRest??pose,pose,5)
 const lag=limit((state.hairRest-pose)*.26,-.85,.85)
 const maple=pkg.rig.mapleBreath&&pkg.rig.image.width>pkg.rig.image.height
 if(maple){
  state.wag=ease(state.wag||0,is('Tail wag')*pulse(0,.24,2.58)+.55*is('Happy')+.85*is('Excited')+.67*is('Laughing'),5)
  state.wagPhase=(state.wagPhase||0)+dt*(1.57+.10*Math.sin(a*.95)+state.wag*4.1)
 }
 const flick=age<.6?Math.sin(age*17)*Math.exp(-age*3):0
 for(const [i,z] of pkg.rig.tsZones.entries()){
  const spring=springs[i]??={x:0,v:0}
  let goal=i<2?(is('Ear flick')*(i===1?.6:1)*flick*2+.6*is('Sad')-.55*is('Surprised')+.45*Math.pow(Math.max(0,Math.sin(a*1.7+i)),16)):i===2?Math.sin(a*1.35)*.5+is('Tail wag')*Math.sin(age*7):i===3?Math.sin(age*12)*is('Chime')+lag*.4:i<6?.55*is('Shy')+Math.sin(age*9)*(is('Greeting')+is('Laughing')):.5*Math.sin(a*2+i)*settings.wind
  if(reader&&(z.name==='Ponytail'||z.name==='Right curl'||z.name==='Ribbon curl')){
   const offset=z.name==='Ponytail'?0:z.name==='Right curl'?.13:.21
   const swing=Math.max(0,age-offset)
   goal=.24*settings.wind*Math.sin(a*1.43-offset*4)+lag*.7+is('Ponytail')*2.4*Math.sin(swing*5.9)*Math.exp(-swing*1.6)+is('Sway')*.67*Math.sin(age*3-offset)
  }else if(settings.created&&z.name==='Tail'){
   const wag=is('Tail wag')*pulse(0,.26,2.1)+is('Happy')*.42+is('Excited')*.65
   goal=.18*Math.sin(a*1.27)+wag*Math.sin(age*5.9)+.4*sad-.3*angry
  }else if(settings.created&&(z.name.endsWith(' charm')||z.name==='Pendant')){
   const offset=z.name==='Pendant'?.12:z.name.startsWith('Left')?.03:.08
   goal=lag*.82+Math.sin((age-offset)*10)*Math.exp(-age*1.5)*(is('Nod')*.7+is('Chime')*1.45+is('Greeting')*.6)+.11*settings.wind*Math.sin(a*1.8+i)
  }else if(settings.created&&z.name.endsWith(' hand')){
   goal=.65*is('Shy')+.43*is('Laughing')*chuckle+is('Greeting')*.9*beat(.48,.26)+.35*is('Excited')*beat(.42,.33)
  }else if(settings.created&&/bow|curl/.test(z.name))goal=.22*Math.sin(1.45*a+i*.36)*settings.wind+lag*.7+.7*is('Sway')*Math.sin(age*4)+is('Laughing')*.3*Math.sin(age*12)
  else if(settings.created&&!z.name.endsWith(' ear'))goal=Math.sin(a*1.75+i*.3)*.32*settings.wind+lag*.75+is('Chime')*Math.sin(age*11)+is('Nod')*Math.sin(age*7)
  if(z.name.endsWith(' ear')){
   const delay=z.name.startsWith('Left')?0:.095, tick=Math.max(0,age-delay)
   goal=ear*(delay?.78:1)+goal*(1-Math.max(sad,angry))+sad*(1.86+.26*sigh)+angry*(-.88+2.6*Math.sin(tick*19)*Math.exp(-tick*3.4)+.55*Math.exp(-((tick-1.52)**2)/.017))
  }
  if((maple||isPetal||honeyScene)&&z.name.endsWith(' ear')){
   const right=z.name.startsWith('Right'),delay=right?.115:0,sec=age-delay
   const peak=(at,w)=>Math.exp(-(((sec-at)/w)**2))
   const flick=peak(.17,.105)-.31*peak(.39,.105)+.42*peak(.68,.11)
   const idle=Math.pow(Math.max(0,Math.cos(a*(right?1.09:.87)+(right?2:0))),46)
   goal=.39*idle+.12*Math.sin(a*1.6+delay*9)+.11*(state.talk||0)+.1*lag
    +is('Ear flick')*flick*(right?1.35:1.69)+.93*sad-.54*angry
    +.57*is('Shy')+.75*is('Sleeping')-.49*is('Surprised')
    +(.69*is('Happy')+.9*is('Excited')+.6*is('Laughing'))*(peak(.25,.18)-.48*peak(.58,.18)+.52*peak(.94,.2))
  }
  if(maple&&z.name==='Tail'){
   const wave=state.wagPhase
   goal=(.59+.86*state.wag-.27*sad)*Math.sin(wave)+.095*Math.sin(2*wave+.65)-.31*sad+.14*angry
  }
  if(maple&&z.name.endsWith(' ear')){
   const phase=(a+(i?.12:0)+.18*Math.sin(.78*a))%5.8
   const twitch=(at,w)=>Math.exp(-(((phase-at)/w)**2))
   goal+=.09*Math.sin(state.wagPhase+(i?.28:0))+.51*twitch(1.6,.115)-.21*twitch(1.87,.145)+(i?.48:.17)*twitch(4.29,.13)
  }
  for(let step=0,n=Math.ceil(dt*120);step<n;step++){spring.v+=((goal-spring.x)*130-spring.v*17)*dt/n;spring.x+=spring.v*dt/n}
  output['zone'+i]=spring.x*z.power*A*settings.physics*strength*(z.name.endsWith(' ear')?.8:maple&&i===2?.86:.44)
 }
 if(maple){
  state.tip=ease(state.tip||0,output.zone2||0,9)
  output.tipLag=strength?state.tip-(output.zone2||0):0
  // Slow drift under the faster tip sweep. Leave the tail root anchored.
  output.plumeLift=52*Math.sin(a*.29)*settings.physics*strength*A
 }
 if(honeyScene){
  Object.assign(output,{angleX:0,angleY:0,angleZ:0,bodyAngleX:0,bodyAngleZ:0,breath:0,motionScale:0,shoulderGuard:1})
  const wag=state.honeyWag=ease(state.honeyWag||0,is('Tail wag')*pulse(0,.3,2.7)+.48*is('Happy')+.7*is('Excited')+.5*is('Laughing'),4)
  state.honeyPhase=(state.honeyPhase||0)+dt*(1.5+wag*3.9)
  output.zone2=(.19*Math.sin(state.honeyPhase)+wag*.68*Math.sin(state.honeyPhase)-.28*sad+.15*angry)*strength*settings.physics*(pkg.rig.tsZones[2]?.power??0)
 }
 canvas.style.transform=!honeyScene&&m==='Hop'&&profile==='calm'?'translateY('+(-pulse(.06,.34,.81)*6)+'px)':''
 player.setSwayGain(strength*.52*settings.physics*(1+settings.wind*.28)*(1-.48*sad-.28*angry))
 if(!offline){
  if(fx.width!==canvas.width||fx.height!==canvas.height){fx.width=canvas.width;fx.height=canvas.height}
  fxCtx.clearRect(0,0,fx.width,fx.height)
  if(profile==="calm"&&settings.accents!==false)accents(fxCtx,fx.width,fx.height,m,age,(until-t)/1000,false)
 }
 if(maple||settings.softExpressions){output.tearAge=.35;output.wet=0}
 if(pkg.rig.mapleBreath)output.mapleGain=limit(settings.breath/.78,0,1.3)*strength
 animateParts(output,dt,strength,angry,sad)
 if(maple&&(settings.referenceTake||t<replayUntil)&&m==='Neutral')referencePose(output,t,m,strength,energy)
 else if(maple||settings.softExpressions)perform(output,{m,age,seconds:(until-began)/1000,t,settings,rig:pkg.rig,state,energy,strength,blink:lid,manualEyes:reviewLids!==null,look,testing:!!eyes.test})
 const pins=(meshSession?.draft??settings.meshEdits)?.[cast[role(m)]]
 if(pins?.length&&!meshSession?.compare)output.meshPins=pins
 if(meshSession?.hold)output.poseMix=1
 player.setParameters({...output,...fixed})
 if(meshSession)player.advance(dt,1/Math.max(.001,dt))
}
function zoom(f){eyeInspection=false;settings.zoom=limit(settings.zoom*f,.6,3.6);camera()}
canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001))}
function gazeAt(clientX,clientY){
 if(!pkg||!scale||!settings.follow)return
 const r=canvas.getBoundingClientRect(),[gx,gy]=pkg.rig.view.gazeCenter
 const x=r.left+ox+gx*scale,y=r.top+oy+gy*scale
 const frame=settings.pageFollow!==false?window.frameElement?.getBoundingClientRect():null
 if(frame){
  gaze(gazeAxis(frame.left+clientX,frame.left+x,parent.innerWidth),gazeAxis(frame.top+clientY,frame.top+y,parent.innerHeight))
 }else gaze(gazeAxis(clientX-r.left,x-r.left,r.width),gazeAxis(clientY-r.top,y-r.top,r.height))
}
function gaze(x,y){
 focus=performance.now();aim[0]=limit(x,-1,1);aim[1]=limit(y,-1,1)
}
if(parent!==window){
 const outside=e=>{
  if(!settings.follow||settings.pageFollow===false)return
  const rect=window.frameElement?.getBoundingClientRect()
  if(!rect)return
  gazeAt(e.clientX-rect.left,e.clientY-rect.top)
 }
 try{
  parent.addEventListener('pointermove',outside,{capture:true,passive:true})
  window.addEventListener('pagehide',()=>parent.removeEventListener('pointermove',outside,true),{once:true})
 }catch{ /* Cross-origin hosts require a separate trusted integration. */ }
}
const fingers=new Map()
let pinch=0
function gap(){const [a,b]=fingers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY])
 if(fingers.size>=2){drag=null;pinch=gap();return}
 drag=[e.clientX,e.clientY,settings.x,settings.y]
}
document.querySelector('.badge')?.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();gazeAt(e.clientX,e.clientY)})
canvas.onpointermove=e=>{
 if(fingers.has(e.pointerId))fingers.set(e.pointerId,[e.clientX,e.clientY])
 if(fingers.size>=2){const next=gap();if(next&&pinch)zoom(next/pinch);pinch=next;return}
 const r=canvas.getBoundingClientRect()
 gazeAt(e.clientX,e.clientY)
 if(drag){eyeInspection=false;settings.x=limit(drag[2]+(e.clientX-drag[0])/r.width,-.8,.8);settings.y=limit(drag[3]+(e.clientY-drag[1])/r.height,-.8,.8);camera()}
}
canvas.onpointercancel=e=>{fingers.delete(e.pointerId);drag=null;pinch=0}
canvas.onpointerup=e=>{
 fingers.delete(e.pointerId);pinch=0
 if(!drag||!player)return
 const distance=Math.hypot(e.clientX-drag[0],e.clientY-drag[1]);drag=null
 if(distance>6||!settings.interactive)return
 if(settings.tapLoop)return run(!loop)
 const [x,y]=source(e)
 const z=pkg.rig.tsZones.find(z=>((x-z.cx)/z.rx)**2+((y-z.cy)/z.ry)**2<1)
 const action=z&&settings.created&&z.power?(z.name==='Teacup'?'Tea':z.name==='Book'?'Reading':z.name==='Pen'?'Thinking':z.name==='Ponytail'?'Ponytail':z.name==='Tail'?'Tail wag':z.name.endsWith(' hand')?'Greeting':z.name.endsWith(' ear')?'Ear flick':/bow|curl/.test(z.name)?'Sway':'Chime'):z&&!settings.created?(/ear/.test(z.name)?'Ear flick':/bow/.test(z.name)?'Sway':/hand/.test(z.name)?'Greeting':z.name==='Bell'?'Chime':'Tail wag'):y<pkg.rig.image.height*.3?'Happy':settings.personality==='Playful'?'Wink':'Shy'
 if(!allowed(action))return
 if(performance.now()-lastTouch>1600)settings.bond=Math.min(100,settings.bond+1)
 lastTouch=performance.now();manual(action)
 report('touch',{zone:z?.name||'',action,x:x/pkg.rig.image.width,y:y/pkg.rig.image.height})
 if(!shared)notify(action+'  ·  ♡ '+settings.bond)
}
let context,music,mic,listenFrame
function note(f,d=.8){
 context??=new AudioContext();context.resume()
 const osc=context.createOscillator(),g=context.createGain(),t=context.currentTime
 osc.frequency.value=f;osc.connect(g);g.connect(context.destination)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.045,t+.05);g.gain.exponentialRampToValueAtTime(.0001,t+d)
 osc.start();osc.stop(t+d)
}
function chime(){note(1319);setTimeout(()=>note(1976),110)}
$('music').onclick=()=>{
 if(music){clearInterval(music);music=null}
 else{let i=0;music=setInterval(()=>note([220,329.63,440,493.88,261.63,392,329.63,293.66][i++%8],3.8),930)}
 $('music').textContent=music?'Stop music':'Play ambient music'
}
function stopMic(){
 cancelAnimationFrame(listenFrame);mic?.getTracks().forEach(t=>t.stop());mic=null;$('mic').textContent='Microphone';onLevel(0)
}
window.addEventListener('pagehide',stopMic)
$('mic').onclick=async()=>{
 if(mic)return stopMic()
 try{
  audio.pause();run(false);context??=new AudioContext();await context.resume()
  mic=await navigator.mediaDevices.getUserMedia({audio:true})
  const node=context.createAnalyser();context.createMediaStreamSource(mic).connect(node)
  const read=speechReader(node);$('mic').textContent='Stop mic'
  function poll(){onLevel(...read());listenFrame=requestAnimationFrame(poll)}
  poll()
 }catch(e){stopMic();notify(e.message)}
}
const meter=createVoiceMeter(audio,onLevel)
$('voice').onclick=()=>$('sound').click()
$('sound').onchange=()=>{
 const f=$('sound').files[0];if(!f)return
 if(oldUrl)URL.revokeObjectURL(oldUrl)
 audio.src=oldUrl=URL.createObjectURL(f);$('play').textContent='▶ Play audio'
}
$('play').onclick=async()=>{
 if(!audio.paused)return audio.pause()
 stopMic();response($('text').value)
 try{await meter.play()}catch(e){notify(e.message)}
}
audio.onplay=()=>$('play').textContent='Ⅱ Pause'
audio.onpause=()=>$('play').textContent='▶ Play audio'
$('reply').onclick=()=>response($('text').value)
$('in').onclick=()=>zoom(1.2);$('out').onclick=()=>zoom(1/1.2)
$('fit').onclick=()=>{eyeInspection=false;settings.zoom=1;settings.x=settings.y=0;camera()}
$('loop').onclick=()=>run(!loop);$('blink').onclick=()=>react('Blink')
$('follow').onclick=()=>{$('follow').setAttribute('aria-pressed',settings.pageFollow=settings.follow=!settings.follow);eyes.clear();eyes.sync()}
$('guideBtn').onclick=()=>{$('guideBtn').setAttribute('aria-pressed',!guide.toggleAttribute('hidden'));showParts(!guide.hasAttribute('hidden'))}
range('stability','Shoulder stabilization',settings,'shoulderGuard',0,1,.01)
$('comfort').onchange=e=>{settings.comfort=e.target.value;motionUI()}
$('eyesOnly').onchange=e=>{settings.eyesOnly=e.target.checked}
$('pinShoulders').onchange=e=>{settings.pinShoulders=e.target.checked;motionUI()}
motionPreference.addEventListener('change',motionUI);motionUI()
$('personality').value=settings.personality
$('personality').onchange=e=>settings.personality=e.target.value
for(const tab of document.querySelectorAll('nav button'))tab.onclick=()=>{
 for(const el of document.querySelectorAll('nav button')){el.setAttribute('aria-pressed',el===tab);$(el.dataset.page).hidden=el!==tab}
 drawRig()
}
for(const n of modes)btn('moods',n,()=>manual(n))
for(const n of acts)btn('gestures',n,()=>manual(n))
for(const n of sequence){
 const label=document.createElement('label'),input=document.createElement('input')
 input.type='checkbox';input.checked=!settings.skip.includes(n)
 input.onchange=()=>settings.skip=input.checked?settings.skip.filter(x=>x!==n):[...settings.skip,n]
 label.append(input,n);$('playlist').append(label)
}
for(const [name,key] of [['Expression intensity','energy'],['Hair & accessory physics','physics'],['Breathing','breath'],['Breeze','wind'],['Voice gain','gain']])range('motion',name,settings,key,0,2,.05)
for(const [label,key] of [['Sad · eye moisture','tears'],['Angry · ear warmth','flush']])range('motion',label,settings,key,0,1,.05)
function poseUI(){
 $('pose').replaceChildren()
 for(const [title,key,min,max] of [['Head left / right','angleX',-30,30],['Head up / down','angleY',-30,30],['Head tilt','angleZ',-30,30],['Left eye','eyeLOpen',0,1],['Right eye','eyeROpen',0,1],['Brows','browY',-1,1],['Blush','blush',0,1],['Mouth','mouthOpen',0,1],['Body tilt','bodyAngleZ',-10,10]])range('pose',title,fixed,key,min,max,max>1?1:.01)
}
poseUI()
let held=false
for(const v of ['A','I','U','E','O','N'])btn('vowels',v,()=>{manual('Neutral');held=true;player.holdMouth(v.toLowerCase())})
$('clear').onclick=()=>{for(const k in fixed)delete fixed[k];held=false;player?.stopLipSync();poseUI()}
$('keep').hidden=!local
$('keep').onclick=async()=>{
 try{
  const storage=await import('./vault.js')
  if(project){
   const row=await storage.vault('get',project)
   if(!row)throw Error('Draft missing')
   Object.assign(row.settings,{background:customBackground,room:settings.scene!=='Clear',tracking:Object.fromEntries([...Object.keys(gazeLimits),'follow','pageFollow','eyesOnly'].map(k=>[k,settings[k]]))})
   await storage.vault('put',row,project)
  }else await storage.savedRoom(tuningKey,customBackground)
 }catch{return notify('Could not save this background on this device. Export ZIP to keep it.')}
 if(!settings.custom&&!settings.created&&!project&&!mirei&&!roselle&&!yuzu&&!amber&&!momo){localStorage.setItem(tuningKey,JSON.stringify(Object.fromEntries([...Object.keys(gazeLimits),'follow','eyesOnly'].map(k=>[k,settings[k]]))));return notify('Eye settings saved')}
 try{localStorage.setItem(tuningKey,JSON.stringify({...settings,...eyeInspection,bond:0,zones:pkg.rig.tsZones}));notify('Saved on this device')}catch{notify('Storage unavailable')}
}
$('reset').onclick=()=>{if(local)try{localStorage.removeItem(tuningKey);localStorage.removeItem('ts.poses.v1.'+profileId)}catch{}location.reload()}
function lighting(){player?.setLighting({enabled:settings.light>0,x:-.5,y:-.6,strength:settings.light,color:settings.scene==='Midnight'?0x9abaff:0xffd7aa})}
function scene(n){
 settings.scene=n;$('weather').hidden=n==='Clear';mark('scenes',n)
 $('room').hidden=n==='Clear';$('stage').style.background=n==='Clear'?'transparent':''
 $('room').style.filter=({Morning:'brightness(1.45) saturate(.8)',Sunset:'sepia(.45) saturate(1.45)',Midnight:'brightness(.6) hue-rotate(-42deg)',Twilight:'none'})[n]||'none'
 lighting()
}
function effect(n){
 settings.weather=n;mark('effects',n);$('weather').replaceChildren()
 if(n==='Off')return
 for(let i=0;i<65;i++){
  const dot=document.createElement('span'),r=Math.random(),speed=n==='Rain'?.7+r:7+r*12
  dot.style.cssText='left:'+Math.random()*100+'%;animation-delay:-'+speed*r+'s;animation-duration:'+speed+'s;opacity:'+r
  if(n==='Rain')Object.assign(dot.style,{width:'1px',height:'21px'})
  if(n==='Stars')Object.assign(dot.style,{background:'#ffdfab',boxShadow:'0 0 8px #ffe183',animationDirection:'reverse'})
  $('weather').append(dot)
 }
}
for(const n of ['Morning','Sunset','Twilight','Midnight','Clear'])btn('scenes',n,()=>scene(n))
for(const n of ['Stars','Rain','Snow','Off'])btn('effects',n,()=>effect(n))
range('lighting','Directional light',settings,'light',0,1,.05,lighting)
scene(settings.scene);effect(settings.weather)
new ResizeObserver(camera).observe(canvas)
function save(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('save').onclick=()=>save(new Blob([bytes]),'avatar.mavatar')
$('import').onclick=()=>$('file').click()
$('file').onchange=async()=>{
 const f=$('file').files[0];if(!f)return
 try{
  importedRig=true;$('keep').hidden=true;$('reset').hidden=true
 if(f.size>128*1024*1024)throw Error('Use a file under 128 MB.')
  run(false);$('fit').click()
  if(/\.zip$/i.test(f.name)){
   const pack=await (await import('./package.js')).readCharacter(f)
   delete settings.zones;Object.assign(settings,defaults,pack.cfg);motionUI()
   customBackground=pack.room;settings.bundled=false
   if(importRoom)URL.revokeObjectURL(importRoom);importRoom=pack.room?URL.createObjectURL(pack.room):null
   $('room').style.setProperty('--room',importRoom?'url("'+importRoom+'")':'none')
   scene(settings.scene);await load(pack.avatar,!!settings.custom,!!settings.created,pack.cfg)
  }else{delete settings.zones;await load(await f.arrayBuffer(),false,true,{})}
 }catch(e){notify(e.message)}
}
const dialog=document.querySelector('dialog')
let prepared,version=0
async function build(){
 const id=++version
 prepared=null;$('download').disabled=true;$('result').textContent='Packing…'
 try{
  const slug='ts-mesh',base='public/characters/'+slug+'/',bg=$('bg').checked,voice=$('sample').checked
  const compact=$('format').value==='data'
 $('sampleLabel').hidden=compact;$('size').disabled=compact
 if(compact)$('size').value='4000000'
 $('hint').textContent=compact?'Upload this data-only ZIP after installing the Tsukinagi shared player once. Chat audio comes from your app.':'Includes a player, integration demo and audio bridge. Deploy this trusted package separately.'
 const config={...settings,...eyeInspection,bond:0,zones:pkg.rig.tsZones,scene:bg?(settings.scene==='Clear'?'Twilight':settings.scene):'Clear',weather:bg?settings.weather:'Off',bundled:true,hasRoom:bg,hasVoice:!compact&&voice,
 follow:$('track').checked,pageFollow:$('track').checked,autoplay:$('autoMoves').checked,tapLoop:$('tap').checked,
 blink:$('blinkOpt').checked,lips:$('lipsOpt').checked,physics:$('hairOpt').checked?(settings.physics||1):0}
 if(compact){
  const files=[['manifest.json',JSON.stringify({format:'tsukinagi.mesh.v1',settings:config})],['avatar.mavatar',new Uint8Array(bytes)]]
  if(bg)files.push(['room.webp',await roomBytes(customBackground,4000000-makeZip(files).size-94)])
  if(id!==version)return
  const archive=makeZip(files)
  if(archive.size>4000000)throw Error('Over 4 MB. Omit the room or rebuild with a smaller image.')
  await (await import('./package.js')).readCharacter(archive)
  if(id!==version)return
  prepared=archive;$('download').disabled=false;$('result').textContent=(archive.size/1e6).toFixed(3)+' MB · Chatbot ZIP ready'
  return
 }
  const files=[[base+'koharu.mavatar',new Uint8Array(bytes)],[base+'settings.json',JSON.stringify(config)],['vercel.json',JSON.stringify({outputDirectory:'public',redirects:[{source:'/',destination:'/characters/ts-mesh/index.html',permanent:false}]})]]
  const paths=['index.html','engine.js','LICENSE.txt','live.js','live.css','../motion.js','../speech.js','../audio-bridge.js','chat-demo.html','../export.js','README.md']
  paths.push('pose-art.js','expressions.js','backdrop.js','preferences.js','package.js','zip.js')
  if(bg)files.push([base+'room.webp',await roomBytes(customBackground)])
  if(voice)paths.push('../assets/voice.mp3')
  for(const path of paths){
   const res=await fetch(path);if(!res.ok)throw Error(path+' unavailable')
   const content=path==='live.js'||path==='package.js'||path==='index.html'||path==='chat-demo.html'?(await res.text()).replaceAll('../assets/voice.mp3','./voice.mp3').replaceAll("from '../","from './"):new Uint8Array(await res.arrayBuffer())
   files.push([path==='README.md'?path:base+path.split('/').pop(),content])
  }
  if(id!==version)return
  const {zipSync}=await import('./zip.js')
  if(id!==version)return
  const inputs=Object.fromEntries(files.map(([name,data])=>[name,[typeof data==='string'?new TextEncoder().encode(data):data,{level:/\.(mavatar|mp3|webp)$/.test(name)?0:6}]]))
  const zip=new Blob([zipSync(inputs)],{type:'application/zip'}),over=+$('size').value&&zip.size>4000000
  $('result').textContent=(zip.size/1e6).toFixed(3)+' MB · '+(over?'Over limit. Remove room or voice, or select HD.':'Full resolution · ready')
  if(!over){prepared=zip;$('download').disabled=false}
 }catch(e){if(id===version)$('result').textContent=e.message}
}
$('export').onclick=()=>{
 if(!player)return notify('Wait for the mesh to load.')
 for(const [key,val] of Object.entries({track:settings.follow,tap:!!settings.tapLoop,blinkOpt:settings.blink,lipsOpt:settings.lips,hairOpt:settings.physics>0,bg:settings.scene!=='Clear'}))$(key).checked=val
 dialog.showModal();build()
}
dialog.onchange=build
$('download').onclick=()=>{if(prepared)save(prepared,$('format').value==='data'?'ts-mesh-chatbot.zip':'ts-mesh-vercel.zip')}
if(cfg.bundled){$('creator').hidden=true;$('extra').hidden=true;$('back').removeAttribute('href');$('export').hidden=true;if(!cfg.hasRoom)$('scenes').hidden=true;if(!cfg.hasVoice){audio.removeAttribute('src');$('play').textContent='Open audio first'}}
function receive({source,origin,data:d}){
 if(source!==parent||origin!==location.origin||d?.channel!=='tsukinagi-koharu-v1')return
 if(!player){queue.push(d);return}
 if(filmTime!==null)return
 if(d.type==='preferences'){
  const patch=preferences(d.values)
  if(cfg.hasRoom===false&&patch.scene)patch.scene='Clear'
  Object.assign(settings,patch)
  eyes.sync();motionUI();indicate();camera()
  $('follow').setAttribute('aria-pressed',settings.follow)
  if('scene' in patch||'light' in patch)scene(settings.scene)
  if('weather' in patch)effect(settings.weather)
  if(!allowed(nowMood))react('Neutral')
  if(!settings.blink)blinkTime=-500
  if('autoplay' in patch)run(settings.autoplay)
  else if(loop&&(patch.disabledMoves||patch.skip))run(true)
 }
 if(d.type==='voice'&&Number.isFinite(d.level)){onLevel(d.level,Number(d.round)||0,Number(d.spread)||0);clearTimeout(deadline);deadline=setTimeout(()=>onLevel(0),300)}
 if(d.type==='pending'){if(d.enabled)manual('Thinking',Infinity);else if(nowMood==='Thinking')react('Neutral')}
 if(d.type==='react'&&[...modes,...acts].includes(d.expression))manual(d.expression,limit(+d.duration||2400,100,30000))
 if(d.type==='scene'&&['Morning','Sunset','Twilight','Midnight','Clear'].includes(d.scene)&&(d.scene==='Clear'||cfg.hasRoom!==false))scene(d.scene)
 if(d.type==='weather'&&['Stars','Rain','Snow','Off'].includes(d.weather))effect(d.weather)
 if(d.type==='zoom'&&Number.isFinite(d.zoom)){settings.zoom=limit(d.zoom,.6,3.6);camera()}
 if(d.type==='tune'){
  for(const [key,[min,max]] of Object.entries(gazeLimits))if(Number.isFinite(d.values?.[key]))settings[key]=limit(d.values[key],min,max)
  eyes.sync()
  if(['calm','reduced','still'].includes(d.values?.comfort))settings.comfort=d.values.comfort
  if(typeof d.values?.pinShoulders==='boolean')settings.pinShoulders=d.values.pinShoulders
  if(Number.isFinite(d.values?.shoulderGuard))settings.shoulderGuard=limit(d.values.shoulderGuard,0,1)
  motionUI()
 }
 if(d.type==='tune')for(const k of ['physics','wind','energy','gain','breath','light','tears','flush'])if(Number.isFinite(d.values?.[k])){settings[k]=limit(d.values[k],0,['light','tears','flush'].includes(k)?1:2);if(k==='light')lighting()}
 if(d.type==='moves')run(!!d.enabled)
 if(d.type==='blink')react('Blink')
 if(d.type==='options')for(const k of ['eyesOnly','blink','follow','lips','interactive','tapLoop','indicator','accents'])if(typeof d[k]==='boolean'){settings[k]=d[k];if(k==='follow'){settings.pageFollow=d[k];eyes.sync()};if(k==='eyesOnly')motionUI();if(k==='indicator')indicate()}
}
const queue=[]
if(embed)window.addEventListener('message',receive)
try{
 const id=local&&new URLSearchParams(location.search).get('project')
 if(id){
  const row=draftRow
  if(!row)throw Error('Draft unavailable. Open Create on the device where you saved it.')
  await load(await row.blob.arrayBuffer(),!!row.live?.custom,true)
  $('creator').textContent='+ Create'
  $('creator').href='create.html'
 }else{
  const mesh=packet?.avatar??await (await fetch(petal?'./petal.mavatar':mirei?'./mirei.mavatar':roselle?'./roselle.mavatar':yuzu?'./yuzu.mavatar':amber?'./amber.mavatar':momo?'./momo.mavatar':'./koharu.mavatar')).arrayBuffer()
  await load(mesh,cfg.custom,!!cfg.created)
 }
 $('follow').setAttribute('aria-pressed',settings.follow)
 requestAnimationFrame(frame)
 if(local&&params.has('expressions')){document.querySelector('[data-page="tune"]').click();$('expressionEditor').open=true}
 if(local&&params.has('parts')){document.querySelector('[data-page="tune"]').click();showParts(true)}
 if(local&&new URLSearchParams(location.search).has('eyes')){
  document.querySelector('nav [data-page="tune"]').click();eyes.box.open=true
  const [gx,gy]=pkg.rig.view.gazeCenter
  eyeInspection={zoom:settings.zoom,x:settings.x,y:settings.y};settings.zoom=1.9;camera()
  settings.x=limit((pkg.rig.image.width/2-gx)*scale/canvas.clientWidth,-.8,.8)
  settings.y=limit((pkg.rig.image.height/2-gy)*scale/canvas.clientHeight,-.8,.8)
  camera()
 }
 if(local&&params.has('editMesh'))$('editCurrentMesh').click()
 else if(local&&params.has('expressions')){
  if(cast.includes(params.get('pose'))){$('scoreName').value=params.get('pose');$('scoreName').onchange()}
  else $('tryPose').click()
 }else if(settings.autoplay)run(true)
 report('ready',{available:availableMoves()})
 for(const data of queue)receive({source:parent,origin:location.origin,data})
}catch(e){report('error',{message:e.message});$('state').textContent='Load error';notify(e.message);console.error(e)}

function availableMoves(){return sequence.filter(n=>settings.custom||n==='Tail wag'&&pkg.rig.tsZones.some(z=>z.name==='Tail'&&z.power)||n==='Ear flick'&&pkg.rig.tsZones.some(z=>z.name.endsWith(' ear')&&z.power)||!['Ear flick','Tail wag'].includes(n))}
window.tsFilm={
 get timings(){return settings.emotionTime},
 get moves(){return availableMoves()},
 get playlist(){return this.moves.filter(n=>!settings.skip.includes(n))},
 get name(){return settings.name},
 get effects(){return settings.accents},
 get hasRoom(){return cfg.hasRoom!==false},
 async render(opts,progress,abort){
  if(filmTime!==null||!player)throw Error('Wait until the portrait is ready.')
  const {encode}=await import('./film.js')
  if(filmTime!==null)throw Error('Another export is running.')
  if(abort.aborted)throw Error('Cancelled')
  const previous={...settings},oldTouch=lastTouch
  const soundtrack=opts.cues?.length?timedSpeech(opts.cues):null
  run(false);audio.pause();stopMic();$('clear').click()
  settings.follow=false;settings.interactive=false;voice=0;focus=-9999;lastTouch=Infinity
  player.filmMode(true)
  filmTime=10000;last=filmTime-1000/opts.fps;blinkTime=-500;nextBlink=11700
  canvas.filmSize=opts.size
  for(const key of Object.keys(state))delete state[key]
  springs.length=0;look.fill(0)
  try{
   return await encode({...opts,timings:settings.emotionTime,backgroundUrl,quiet:comfort()!=='calm'},progress,abort,(time,name,duration,change,c)=>{
    filmTime=10000+time
    if(change){
     react('Neutral')
     if(name!=='Neutral')react(name,duration)
     nextBlink=filmTime+(name==='Blink'?3000:['Thinking','Wink','Shy','Relieved','Surprised','Sleeping','Sleepy'].includes(name)?duration+200:1650+Math.random()*1200)
    }
    if(soundtrack){
     const [v,round,spread]=soundtrack(time/1000)
     voice=v;form=round-spread;lastVoice=filmTime
    }
    frame(filmTime,true)
    const s=opts.size,{width,height}=pkg.rig.image
    const zoom=opts.zoom??settings.zoom
    const scale=s/Math.max(width,height)*zoom*.98
    const x=(s-width*scale)*.5+(opts.zoom?0:settings.x*s),y=(s-height*scale)*.5+(opts.zoom?0:settings.y*s)
    const age=(filmTime-began)/1000
    const hop=name==='Hop'&&comfort()==='calm'&&age<.8?-s*.011*Math.sin(Math.PI*age/.8)**2:0
    // Explicit pixel-space placement for arbitrary portrait aspect ratios.
    canvas.filmView={scale,x,y:y+hop}
    player.advance(1/opts.fps,opts.fps)
    c.drawImage(canvas,0,0,s,s)
    opts.overlay?.(c,s,time/1000)
    if(comfort()==='calm'&&opts.effects)accents(c,s,s,name,age,(until-filmTime)/1000,settings.indicator)
   })
  }finally{
   delete canvas.filmSize;delete canvas.filmView;filmTime=null;voice=0;lastVoice=0;Object.assign(settings,previous)
   lastTouch=oldTouch;last=performance.now();nextBlink=last+2000;blinkTime=-500;react('Neutral');camera();player.filmMode(false)
  }
 }
}
if(local){
 const {installMovie}=await import('./movie-ui.js')
 $('makeFilm').hidden=false
 installMovie($('makeFilm'),()=>window.tsFilm,()=>run(false))
}
