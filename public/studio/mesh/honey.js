import {outline} from './contours.js'
export function honey(width=1254,height=1254){
 const sx=width/1254,sy=height/1254,d=210
 const points=[[617,570],[827,516],[752,635],[584,765],[958,741]].map(([x,y])=>[x*sx,y*sy])
 const fit={honey:true,anime:true,softLids:true,comfort:'calm',style:'Friendly',lw:112/d,lh:79/d,rw:104/d,rh:76/d,
 tilt:.055,curve:.031,mw:64/d,open:.156,sway:0,length:1,brow:.45,travel:.042,
 irisX0:14/112,irisX1:7/104,irisY0:0,irisY1:2/76,irisR0:43/112,irisR1:43/104,
 irisManual0:true,irisManual1:true,lash0:.079,lash1:.085,shut0:.73,shut1:.71,cover:1.08}
 const guides=[
 [[593,565,548,539,531,528,530,538,570],[593,604,610,609,603,596,591,587,570]],
 [[521,499,485,478,475,477,482,492,507],[521,542,550,550,548,549,549,538,507]],
 [[638,641,643,644,643,641,638,633,626],[638,641,643,644,643,641,638,633,626]]]
 guides.forEach((pair,i)=>{
  const o=outline(points,fit,i),path={}
  o.rows.forEach((row,k)=>row.forEach((p,j)=>path[p.id]=[0,(sy*(pair[k][j]+(i===2?(k-.5)*4*j*(8-j)/16:0))-p.y)/o.h]))
  fit['path'+i]=path
 })
 fit.motion=[['Left ear',431,105,99,114,-11,7],['Right ear',980,110,95,111,11,8],['Tail',137,610,137,197,-12,-25],['Left charm',280,372,33,61,8,2],['Right charm',1032,349,30,61,7,2],['Pendant',762,788,40,48,2,1],['Left curl',238,768,99,152,6,3],['Right curl',1057,836,81,122,-6,4]].map(([name,...p])=>[name,...p.map((x,i)=>x*(i%2?sy:sx))])
 return {points,fit,room:false,name:'Honey',sourceWidth:width,sourceHeight:height,info:'Honey · warm window · pinned scene',tracking:{comfort:'calm',physics:.92,wind:.28,energy:.8,breath:0,eyesOnly:true,follow:true,pageFollow:true,gazeLeft:67,gazeRight:67,gazeUp:46,gazeDown:42,deadZone:4,response:.89,sensitivity:1.17,gazeDrift:7,returnAfter:1.55,tears:.63,flush:.54,indicator:false}}
}
