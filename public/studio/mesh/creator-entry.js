if(parent!==window && location.search==='?currentMesh'){
 document.querySelector('link[href^="create.css"]')?.remove()
 document.body.replaceChildren()
 document.title='Mesh Creator · Expression mesh'
 window.frameElement.mountMesh()
}else await import('./create.js?v=fresh3')
