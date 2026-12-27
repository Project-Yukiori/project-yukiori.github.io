import {readPMX} from './pmx.js'

self.onmessage=async ({data:file})=>{
  try{
    const model=readPMX(await file.arrayBuffer())
    const transfers=[model.position,model.faces,model.normal,model.uv]
    for(const morph of model.morphs) transfers.push(morph.ids,morph.offsets)
    self.postMessage({model},transfers.map(a=>a.buffer))
  }catch(e){
    self.postMessage({error:e.message==='size'?'size':'invalid'})
  }
}
