import {outline} from './contours.js?v=pair2'
export function maple(width=1234,height=1079){
 const k=width/3703,sy=height/3239,d=573
 const points=[[1934,1519],[2507,1387],[2274,1664],[1850,1950],[2510,1890]].map(([x,y])=>[x*k,y*sy])
 const fit={maple:true,mapleNew:true,anime:true,style:'Friendly',comfort:'calm',lw:296/d,lh:190/d,rw:270/d,rh:175/d,tilt:.03,curve:.05,mw:174/d,open:.138,sway:.12,length:1,brow:.44,travel:.039,
 irisX0:38/296,irisX1:-33/270,irisY0:2/190,irisY1:15/175,irisR0:104/296,irisR1:101/270,irisManual0:true,irisManual1:true,lash0:.078,lash1:.078,shut0:.71,shut1:.71,cover:1.1}
 const rows=[[[510,450,407,380,366,363,368,385,407],[510,543,562,566,557,537,520,508,497]],[[349,295,263,247,240,241,248,267,297],[349,415,413,412,413,415,400,373,297]],[[608,617,622,625,624,619,609,595,574],[608,621,626,630,629,624,614,600,574]]]
 rows[0][0][8]=rows[0][1][8]=462
 rows.forEach((pair,i)=>{
 const o=outline(points,fit,i),path={}
 o.rows.forEach((row,k)=>row.forEach((p,j)=>path[p.id]=[0,((1060+pair[k][j])*sy-p.y)/o.h]))
 fit['path'+i]=path
 })
 fit.motion=[['Left ear',1230,537,278,339,-23,17],['Right ear',2780,507,262,329,22,20],['Tail',478,1650,437,575,-36,-78],['Left charm',1340,1230,65,168,13,4],['Right charm',2810,1195,74,164,14,3],['Left curl',937,2090,310,400,16,5],['Right curl',3000,2160,280,387,-15,6]].map(([name,...a])=>[name,...a.map((v,i)=>v*(i%2?sy:k))])
 return {points,fit,name:'Maple',info:'Maple · calibrated portrait',sourceWidth:width,sourceHeight:height,room:true,tracking:{comfort:'calm',physics:.91,follow:true,pageFollow:true,eyesOnly:true,gazeLeft:60,gazeRight:60,gazeUp:42,gazeDown:42,tears:.75,flush:0,breath:.78,energy:.8}}
}
