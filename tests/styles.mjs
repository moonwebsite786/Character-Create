import assert from 'node:assert/strict'
import {analyse,preset,portable} from '../public/studio/mesh/style-library.js'
import {cast,perform} from '../public/studio/mesh/expressions.js'
const face={points:[[20,40],[40,30],[34,52]],fit:{anime:true}}
const a=analyse(face,{height:200})
assert.equal(a.style,'Architect')
assert.equal(analyse({...face,fit:{motion:[['Tail']]}},{height:200}).style,'Koharu')
const source=preset(a.style,a)
const data=portable({...source,meshEdits:{Sad:[[1,2]]},zones:[{}],points:face.points})
assert.deepEqual(data,source)
data.poseControls.Sad.wet=0
assert.notEqual(data.poseControls.Sad.wet,source.poseControls.Sad.wet)
for(const [i,m] of cast.entries()){
 const out={},seconds=data.emotionTime[m]
 perform(out,{m,seconds,age:seconds*.45,t:1000,settings:{...data,energy:1,lips:true,tears:1,physics:1},rig:{},state:{},strength:1,blink:()=>1,look:[0,0]})
 assert.equal(out.poseId,i+1)
 assert.ok(Object.values(out).every(Number.isFinite))
}
console.log('10 poses, independent style copies and anatomy isolation passed')
