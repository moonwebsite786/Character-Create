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
 let x=0,y=0,roll=0,nod=0,brow=0,lift=0,open=1,shut=0,jaw=0,form=0,pout=0,puff=0,wet=0,left=0,right=0,tail=rest,drop=0
 switch(i){
 case 0:
  left=.42*bounce(1.4,.13);right=.18*bounce(2.72,.15)
  shut=bell(2.16,.105);break
 case 1:
  open=.89;lift=.24;jaw=.40+.09*wave(t*4);form=0
  left=-.62-.3*bounce(.39,.15);right=-.57-.25*bounce(.47,.15)
  tail=.55*wave(t*6.4);nod=1.3*bounce(.48,.21);roll=1.2;break
 case 2:{
  const laugh=.5+.5*wave(t*10)
  shut=ramp(.14,.39)*(1-ramp(2.72,3.22));lift=.38
  jaw=.61+.32*laugh;form=0
  left=-.48-.66*laugh;right=-.77-.32*wave(t*10-.6)
  nod=1.4*wave(t*10-.35);roll=-1.6;tail=1.08*wave(t*4.8);break}
 case 3:{
  const down=1-ramp(2.65,3.82)
  y=-.57*down;x=-.11*down;nod=-3.2*down;roll=1.35*down
  open=1-.047*down;shut=bell(2.58,.115)
  brow=-.49*down;lift=.12*down;pout=.87*down;wet=.38*ramp(.5,1.45)*down
  left=1.48*ramp(.1,1.06)*down;right=1.4*ramp(.22,1.17)*down
  tail=.09*wave(t*1.9);drop=1.05*ramp(.16,1.2)*down
  jaw=.12*bell(3.79,.34);form=-.5;break}
 case 4:
  x=-.67*(1-ramp(2.24,2.98));y=-.06;roll=-1.6;nod=-1.3
  brow=.39;lift=-.12;pout=.73;puff=.78+.14*wave(t*3.4);open=.96
  left=.88;right=.64;tail=.84*bounce(.42,.155)-.28*bell(.77,.15);drop=.23;break
 case 5:{
  const away=1-ramp(1.66,2.58)
  x=.62*away;y=-.32*away;roll=2.1;nod=-1.8*away
  shut=bell(1.82,.13);open=.95;lift=.12
  left=.69+.32*bounce(.81,.15);right=.66+.27*bounce(1.08,.14)
  tail=.24*wave(t*3.4);form=0;jaw=.23*(1-away);break}
 case 6:
  lift=.78;nod=2.7;form=.53;jaw=.53-.32*ramp(1.12,2.22)
  left=-1.09-.26*bounce(.19,.09);right=-1.06-.27*bounce(.22,.1)
  tail=0;break
 case 7:
  roll=3.9;nod=2.2;y=.56;x=.12;lift=.28
  left=1.24;right=1.05;tail=.52*wave(3.14*t);jaw=.11;form=-.62;break
 case 8:
  x=-.52;y=.58;roll=-3.25;lift=.21;brow=-.14
  shut=ramp(1.69,2.02)*(1-ramp(2.82,3.16))
  left=1.34;right=-.24;tail=(.49-.35*ramp(.2,2.12))*wave(2.6*t);form=.89;jaw=.16;break
 case 9:
  roll=.88;lift=.27;brow=-.54;pout=.56;left=.76;right=.75;tail=0;drop=.69;break
 }
 return {x,y,roll,nod,brow,lift,open,shut,jaw,form,pout,puff,wet,left,right,tail,drop}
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
 const actor=state.actor??={}
 const dt=Math.max(0,Math.min(.25,clock-(actor.time??clock-.033)));actor.time=clock
 const follow=(key,target,rate=13)=>actor[key]=(actor[key]??0)+(target-(actor[key]??0))*(1-Math.exp(-dt*rate))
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
 o.angleX=0;o.bodyAngleX=o.bodyAngleZ=0
 o.browAngle=value('brow');o.browY=value('lift')
 const closed=clamp(c.shut*fade)
 if(!manualEyes){
  const aperture=1-(1-c.open)*weight
  o.eyeLOpen=aperture*(1-closed)*blink(8);o.eyeROpen=aperture*(1-closed)*blink(0)
  o.eyeSmile=o.eyeSmileL=i===2?closed:0
 }
 o.softJaw=!energy&&s.lips?i===2?1.78:i===1?1.29:i===6?1.34:1:0
 o.takeFrown=value('pout',11)*(energy?0:1);o.puff=value('puff',9)
 o.heat=o.blush=0;o.wet=value('wet')*s.tears*(1-closed);o.tearAge=.35
 const jaw=value('jaw',22),form=value('form')
 if(!energy&&s.lips){o.mouthOpen=clamp(jaw);o.mouthForm=form}
 const physics=strength*s.physics
 for(const [k,z] of rig.tsZones.entries()){
  const part={'Left ear':'left','Right ear':'right',Tail:'tail'}[z.name]
  if(!part||!z.power||z.enabled===0)continue
  const factor=part==='tail'?(c.tail<0?z.left:z.right)??1:(z.angle??7)/7
  const drive=value(part,(part==='tail'?12:16)*(z.speed??1)/(z.smooth??1))
  o['zone'+k]=mix(o['zone'+k]||0,drive*factor*physics*z.power)
  if(part==='tail'){
   o.tipLag=(o.tipLag||0)*(1-weight)
   o.plumeLift=(o.plumeLift||0)*(1-weight)-118*value('drop',6)*physics*z.power
  }
 }
}
