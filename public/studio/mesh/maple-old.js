import {outline} from './contours.js?v=pair2'
export function maple(){
 const points=[[621,542],[854,485],[755,600],[540,690],[889,660]],d=233
 const fit={maple:true,anime:true,style:'Friendly',comfort:'calm',lw:116/d,lh:80/d,rw:112/d,rh:78/d,tilt:.05,curve:.03,mw:62/d,open:.153,sway:.14,length:1,brow:.46,travel:.038,
 irisX0:16/116,irisX1:-16/112,irisY0:-2/80,irisY1:3/78,irisR0:41/116,irisR1:40/112,irisManual0:true,irisManual1:true,lash0:.08,lash1:.08,shut0:.71,shut1:.71,cover:1.1}
 const rows=[[[558,532,515,505,501,501,507,520,550],[558,572,580,581,575,569,563,557,550]],[[503,474,458,450,446,446,450,458,466],[503,520,522,521,520,521,515,498,466]],[[604,607,608,607,605,603,599,595,591],[604,609,610,609,607,605,601,597,591]]]
 rows.forEach((pair,i)=>{
 const o=outline(points,fit,i),path={}
 o.rows.forEach((row,k)=>row.forEach((p,j)=>path[p.id]=[0,(pair[k][j]-p.y)/o.h]))
 fit['path'+i]=path
 })
 fit.motion=[['Left ear',458,154,111,138,-10,8],['Right ear',932,133,108,136,10,8],['Tail',140,620,145,213,-17,-32],['Left charm',313,401,28,66,6,1],['Right charm',1006,378,30,60,6,1],['Left curl',234,806,111,146,6,2],['Right curl',1035,816,105,147,-6,2]]
 return {points,fit,name:'Maple',info:'Maple · calibrated portrait',sourceWidth:1230,sourceHeight:1278,room:true,tracking:{comfort:'calm',physics:.91,follow:true,pageFollow:true,eyesOnly:true,gazeLeft:60,gazeRight:60,gazeUp:42,gazeDown:42,tears:.75,flush:0,breath:.78,energy:.8}}
}
