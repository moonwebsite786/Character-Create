// Server only. Place next to public/ or adjust these relative imports.
// For a Next.js project prefer a server module outside public and configure
// these imports to match the trusted package directory.
import {readCharacter} from './public/ts-mesh/package.js'
import {unpackAvatar,validateAvatarFiles} from './public/ts-mesh/engine.js'

export async function validateUpload(file) {
  if(!file||!Number.isSafeInteger(file.size)||file.size<1||file.size>4000000)throw Error('Maximum character upload is 4,000,000 bytes')
  const pack=await readCharacter(file)
  const files=unpackAvatar(pack.avatar)
  const issues=validateAvatarFiles(files)
  if(issues.length)throw Error(issues[0])
  let pixels=0
  for(const [path,bytes] of Object.entries(files)){
    if(!/^(avatar\.json|rig\.json|source\.png|thumbnail\.png|built\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:png|json))$/.test(path))throw Error('Unsupported avatar asset')
    if(path.endsWith('.png')){
      const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
      if(bytes.length<24||view.getUint32(0)!==0x89504e47||view.getUint32(12)!==0x49484452)throw Error('Invalid layer')
      const w=view.getUint32(16),h=view.getUint32(20)
      if(!w||!h||w>4096||h>4096)throw Error('Layer dimensions out of range')
      pixels+=w*h
    }
  }
  const {mesh,image}=JSON.parse(new TextDecoder().decode(files['rig.json']))
  if(pixels>40000000||image.width>4096||image.height>4096||mesh.baseCell<5||mesh.fine.cell<2||mesh.fine.x1>image.width||mesh.fine.y1>image.height)throw Error('Rig exceeds supported complexity')
  return {format:'tsukinagi.mesh.v1',name:pack.cfg.name,hasRoom:pack.cfg.hasRoom,size:file.size}
}
