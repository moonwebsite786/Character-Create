// Used by both the original preview and the validated, portable character pack.
export function tuning(f){
 const style=f.style||'Friendly',quiet=f.comfort==='still'
 const energy={Calm:.67,Shy:.77,Friendly:.81,Playful:.92,Energetic:.99,Serious:.72}[style]??.8
 return {comfort:f.comfort||'calm',personality:style,shoulderGuard:1,pinShoulders:true,eyesOnly:true,
   energy,breath:quiet?0:.46,physics:quiet?0:.84,wind:quiet?0:.22}
}
