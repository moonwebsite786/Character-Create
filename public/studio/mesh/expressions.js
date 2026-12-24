// Durations in seconds. The same cues drive the player, editor and guided tour.
export const cast=['At Rest','Happy','Overjoyed','Sad','Sulking','Shy','Surprised','Seeking Affection','Thinking','Gentle Concern']
export const lengths=[3.6,3.4,3.6,4.4,3.6,4.2,2.8,3.6,4.2,3.8]
export const role=name=>cast.indexOf(({Neutral:'At Rest',Angry:'Sulking',Laughing:'Overjoyed',Excited:'Overjoyed'})[name]||name)
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
export function cue(i,t,clock){
 const ramp=(a,b)=>smooth((t-a)/(b-a))
 const bell=(a,w)=>Math.exp(-(((t-a)/w)**2))
 const bounce=(a,w)=>bell(a,w)-.32*bell(a+w*1.8,w)
 const wave=Math.sin,rest=.31*wave(clock*1.59)+.042*wave(clock*3.18+.7)
 let heat=0,x=0,y=0,roll=0,nod=0,brow=0,lift=0,open=1,shut=0,jaw=0,form=0,pout=0,puff=0,wet=0,left=0,right=0,tail=rest,drop=0
 switch(i){
 case 0:
  left=.53*bounce(1.04,.115)+.23*bounce(1.33,.09)
  nod=.65*wave(t*1.8);open=.98;heat=.08
  tail=.32*wave(clock*1.75)
  shut=ramp(1.94,2.13)*(1-ramp(2.19,2.48));break
 case 1:
  open=.79;lift=.24;heat=.24;jaw=.71+.07*wave(t*4);form=-.38
  left=-.62-.3*bounce(.39,.15);right=-.57-.25*bounce(.47,.15)
  tail=1.02*wave(t*7.2)*(.78+.22*wave(t*3.6));nod=1.3*bounce(.48,.21);roll=1.2;break
 case 2:{
  const laugh=.5+.5*wave(t*10)
  shut=ramp(.14,.39)*(1-ramp(2.72,3.22));lift=.38
  jaw=.74+.26*laugh;form=-.34;heat=.44
  left=-.12-1.32*laugh;right=-.78-.66*wave(t*10-.36)
  nod=3+3.2*wave(t*10-.35);roll=-2.6+1.1*wave(t*5);tail=1.65*wave(t*4.8);break}
 case 3:{
  const down=1-ramp(2.65,3.82)
  y=-1*down;x=-.11*down;nod=-7*down;roll=6*down
  open=1-.23*down;shut=bell(2.58,.115)
  brow=-.65*down;lift=.21*down;pout=.75*down;wet=.68*ramp(.5,1.45)*down
  left=1.48*ramp(.1,1.06)*down;right=1.4*ramp(.22,1.17)*down
  tail=.09*wave(t*1.9);drop=1.05*ramp(.16,1.2)*down
  jaw=.26*bell(3.68,.42);form=-.5;break}
 case 4:
  x=-ramp(.12,.52)*(1-ramp(2.46,3.23));y=-.06;roll=-6.5;nod=-1.3
  brow=.25;lift=-.08;pout=.95;heat=.42;open=.77
  puff=ramp(.21,.73)*(1-.28*ramp(2.26,2.86))
  left=1.31;right=1.16;tail=1.4*bounce(.57,.155)-.58*bell(.91,.15);drop=.23;break
 case 5:{
  const away=1-ramp(1.66,2.58)
  heat=.18+.54*ramp(1.85,2.88)
  x=1*away;y=-.42*away;roll=7-4*(1-away);nod=-1.8*away
  shut=bell(1.82,.13);open=.83+.13*(1-away);lift=.12
  left=.91-.62*bounce(.83,.14);right=.85-.61*bounce(1.1,.14)
  tail=.46*wave(t*3.4);form=-.48;jaw=.29*(1-away);break}
 case 6:
  open=1.15+.09*bell(.32,.16);lift=.92;nod=2.8+1.6*bounce(.32,.16)
  form=1;jaw=.79-.31*ramp(1.12,2.22)
  left=-1.44-.34*bounce(.19,.09);right=-1.42-.34*bounce(.22,.1)
  tail=0;break
 case 7:{
  const lean=ramp(.12,.96)
  roll=10.6*lean;nod=4.8*lean;y=.92;x=.09;lift=.34;open=1.09
  heat=.35;left=.84;right=.89;tail=.64*wave(3.95*t)
  jaw=.18*ramp(.85,1.37);form=-.64;break}
 case 8:{
  const ponder=ramp(.18,.89),release=ramp(2.72,3.56)
  x=-.94*(1-release);y=.94*(1-release);roll=-8*ponder;lift=.35;brow=-.15
  shut=ramp(1.71,2.05)*(1-ramp(2.84,3.19))
  left=1.42*ponder;right=-.25
  tail=(.61-.46*ramp(.2,2.5))*wave(3.6*t-.32*t*t)
  form=.93;jaw=.29*(1-release);break}
 case 9:{
  const soften=ramp(2,3.08)
  roll=2.4;lift=.58;brow=-.82;open=.91+.08*soften
  pout=.62*(1-soften);heat=.16;form=-.6;jaw=.21*soften
  left=.52;right=.49;tail=0;drop=.75;break}
 }
 return {heat,x,y,roll,nod,brow,lift,open,shut,jaw,form,pout,puff,wet,left,right,tail,drop}
}
export function perform(o,ctx){
 const {m,age,seconds,t,settings:s,rig,state,energy,strength,blink,manualEyes,look,testing}=ctx
 const i=role(m),clock=t*.001
 const active=i>=0&&m!=='Neutral'
 const duration=Number.isFinite(seconds)?Math.max(.1,seconds):4.2
 const progress=Number.isFinite(seconds)?clamp(age/duration):Math.min(.89,age/duration)
 const style=s.emotionMix?.[cast[i]]??1
 const fade=active?smooth(progress/(i===6?.065:.145))*smooth((1-progress)/.16):0
 const amount=fade*Math.min(1.25,s.energy/.8*style)
 const c=cue(i,progress*lengths[i],clock)
 const controls=s.poseControls?.[cast[i]]??{}
 const time=progress*lengths[i]
 for(const k of ['open','x','y','lift','brow','jaw','form','pout','puff','heat','wet','roll','nod','left','right','drop'])c[k]+=controls[k]??0
 for(const k of ['pout','puff','wet','drop','jaw'])c[k]=clamp(c[k])
 c.open=Math.max(0,Math.min(1.25,c.open))
 c.form=Math.max(-1,Math.min(1,c.form))
 c.left+=(controls.LeftPulse||0)*Math.sin(time*10)
 c.right+=(controls.RightPulse||0)*Math.sin(time*10+.45)
 const speed=controls.speed??1
 const swing=speed===1?c.tail:cue(i,time*speed,clock+(speed-1)*time).tail
 c.tail=swing*(controls.swing??1)+(controls.wag||0)*Math.sin(time*speed*5)+(controls.offset||0)
 c.turn=controls.turn||0
 const actor=state.actor??={}
 const dt=Math.max(0,Math.min(.25,clock-(actor.time??clock-.033)));actor.time=clock
 const follow=(key,target,rate=13)=>actor[key]=(actor[key]??0)+(target-(actor[key]??0))*(1-Math.exp(-dt*rate*(controls.ease??1)))
 const v=follow('mix',amount,20)
 if(!active&&v<.002)return
 const weight=clamp(v)
 o.poseId=i+1;o.poseMix=weight;o.poseTalk=energy>0?1:0
 function value(k,rate){return follow(k,c[k]*amount,rate)}
 const mix=(a,b)=>a*(1-weight)+b
 const g=value('x',19),h=value('y',19)
 if(!testing){
  o.gazeX=mix(look[0],g);o.gazeY=mix(-look[1],h)
 }
 o.angleZ=value('roll',8)*strength;o.angleY=value('nod',9)*strength
 o.angleX=value('turn',9)*strength;o.bodyAngleX=o.bodyAngleZ=0
 o.browAngle=value('brow');o.browY=value('lift')
 const closed=clamp(c.shut*fade*(controls.blink??1))
 if(!manualEyes){
  const aperture=1-(1-c.open)*weight
  // Keep the painted open eye during glances. Reserve half-lid sprites for blinks.
  o.lidCurve=(1-aperture)*(i===3?1.68:i===4?1.34:1.12)*(1-closed)
  if(!testing){
   o.rangeX=(o.rangeX??1.45)*(1+.7*weight)
   o.rangeY=(o.rangeY??1.2)*(1+.45*weight)
  }
  // Keep spontaneous blinks out of the timed blink, laugh and held gaze.
  const timed=[0,2,3,5,6,8,9].includes(i)
  const lid=delay=>Math.max(0,Math.min(1.25,aperture+(controls[delay?'lidL':'lidR']||0)*weight))*(1-closed)*(timed?1:1-(1-blink(delay))*(controls.blink??1))
  o.eyeLOpen=lid(8);o.eyeROpen=lid(0)
  // On small full-length faces, use the mesh curve for gentle squints.
  // Reserve replacement lashes for closure or explicit per-eye edits.
  if(rig.guardProps&&closed===0&&!controls.lidL&&!controls.lidR){
   if(o.eyeLOpen>=.68)o.eyeLOpen=Math.max(1,o.eyeLOpen)
   if(o.eyeROpen>=.68)o.eyeROpen=Math.max(1,o.eyeROpen)
  }
  o.eyeSmile=o.eyeSmileL=i===2?closed:0
 }
 o.softJaw=!energy&&s.lips?i===2?1.78:i===1?1.29:i===6?1.34:1:0
 o.takeFrown=value('pout',11)*(energy?0:1);o.puff=value('puff',9)
 o.heat=clamp(value('heat',8))*(s.flush??1);o.blush=0;o.wet=value('wet')*s.tears*(1-closed);o.tearAge=.35
 const jaw=value('jaw',22),form=value('form')
 if(!energy&&s.lips){o.mouthOpen=clamp(jaw);o.mouthForm=form}
 o.gesture=weight
 const physics=strength*s.physics
 for(const [k,z] of (rig.tsZones??[]).entries()){
  const part={'Left ear':'left','Right ear':'right',Tail:'tail'}[z.name]
  if(!part||!z.power||z.enabled===0)continue
  const factor=part==='tail'?(c.tail<0?z.left:z.right)??1:(z.angle??7)/7
  const drive=value(part,(part==='tail'?12:16)*(z.speed??1)/(z.smooth??1))
  o['zone'+k]=mix(o['zone'+k]||0,drive*factor*physics*z.power)
  if(part==='tail'){
   o.tipLag=(o.tipLag||0)*(1-weight)
   o.tailSink=clamp(value('drop',6)*physics*z.power)
   o.plumeLift=(o.plumeLift||0)*(1-weight)-118*o.tailSink
   if(o.layerTail){
    o.tailWave=(o.tailWave||0)*(1-weight)
    o.tailRest=(o.tailRest||0)*(1-weight)+.29*o['zone'+k]-.31*o.tailSink
   }
  }
 }
}
