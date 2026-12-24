import {honey} from './honey.js'
import {forge,surface} from './forge.js'
import {checkedExport} from './creator-checks.js'
import {vault} from './vault.js'
export async function choose(){
 const wait=document.getElementById('waiting'),box=document.createElement('div')
 box.style='padding:24px;background:#301f29;border-radius:18px;max-width:390px;text-align:center'
 box.innerHTML='<h2>Honey · Sunlit afternoon</h2><p>Select the square, closed-mouth portrait. Keep the original crop and background.</p><input type="file" accept="image/png,image/jpeg,image/webp"><p role="status">Processing stays on this device.</p>'
 wait.replaceChildren(box)
 const input=box.querySelector('input'),note=box.lastChild
 return new Promise(resolve=>input.onchange=async()=>{
  const file=input.files[0];if(!file)return
  try{
   input.disabled=true;note.textContent='Fitting eyes, ears and tail…'
   const im=await createImageBitmap(file),w=im.width
   if(w!==im.height||w<512||w>3000)throw Error('Use the uncropped square portrait, 512–3000 px.')
   const src=surface(w,w);src.drawImage(im,0,0);im.close()
   if(file.type==='image/png')src.roselleSource=new Uint8Array(await file.arrayBuffer())
   const obj=honey(w,w)
   let ratio=1,rig=await forge(src,obj)
   while(rig.size>3960000&&ratio>.33){ratio*=Math.min(.96,Math.sqrt(3700000/rig.size));rig=await forge(src,obj,ratio)}
   const pack=await checkedExport(rig,obj,false)
   const link=s=>document.querySelector(s)
   link('.download').href=URL.createObjectURL(pack.archive);link('.download').download='Honey-Chatbot.zip'
   link('.original').href=URL.createObjectURL(file);link('#foot a').hidden=true
   const id=crypto.randomUUID()
   await vault('put',{name:'Honey',id,w,h:w,updated:Date.now(),settings:{...obj,cut:false},image:file,blob:rig},id)
   link('.edit').href='create.html?project='+id
   resolve(pack.archive)
  }catch(e){note.textContent=e.message;input.disabled=false;input.value=''}
 })
}
