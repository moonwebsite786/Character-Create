import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {baseline,editRig} from '../public/studio/mesh/preserve-rig.js'
import {unpackAvatar} from '../public/studio/mesh/engine.js'

for(const name of ['koharu','momo','petal']){
 const path=new URL('../public/studio/mesh/'+name+'.mavatar',import.meta.url)
 const source=new Blob([await readFile(path)])
 const files=unpackAvatar(await source.arrayBuffer())
 const decode=(archive,key)=>JSON.parse(new TextDecoder().decode(archive[key]))
 const rig=decode(files,'rig.json')
 const points=rig.eyes.map(e=>[(e.x0+e.x1)/2,e.top[0]])
 const obj={points,fit:{lw:.5,lh:.3,rw:.5,rh:.3},name}
 const prev=baseline(obj)
 const src={canvas:rig.image}
 assert.equal(await editRig(source,src,prev,obj),source)
 obj.fit.irisR0=.36
 const next=unpackAvatar(await (await editRig(source,src,prev,obj)).arrayBuffer())
 const key='built/layers.json'
 assert.deepEqual(Object.keys(next),Object.keys(files))
 for(const k of Object.keys(files))if(k!==key)assert.deepEqual(next[k],files[k],k)
 const before=decode(files,key),after=decode(next,key)
 assert.deepEqual(after.eyes[1],before.eyes[1])
 assert.ok(after.eyes[0].iris[2]>0)
 delete obj.fit.irisR0
 assert.equal(await editRig(source,src,prev,obj),source)
 console.log(name,'passed')
}
