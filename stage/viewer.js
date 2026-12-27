import * as T from './three.module.min.js'
import {textureLookup} from './pmx.js'
import {attachPipeline} from './pipeline.js'

function parse(file, signal){
  if(file.size>128*1024*1024)throw Error('size')
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./reader.js',import.meta.url),{type:'module'})
    function end(error,model){
      signal.removeEventListener('abort',cancel)
      worker.terminate()
      if(error)reject(Error(error))
      else resolve(model)
    }
    const cancel=()=>end('cancel')
    signal.addEventListener('abort',cancel,{once:true})
    worker.onmessage=({data})=>end(data.error,data.model)
    worker.onerror=()=>end('invalid')
    worker.postMessage(file)
  })
}

async function bitmap(file,side){
  if(!file || file.size>48*1024*1024)throw Error('image')
  const sig=new DataView(await file.slice(0,12).arrayBuffer())
  const id=sig.getUint16(0)
  if(!(id===0xffd8||id===0x424d||sig.getUint32(0)===0x89504e47||
       (sig.getUint32(0)===0x52494646&&sig.getUint32(8)===0x57454250)))throw Error('image')
  const image=await createImageBitmap(file,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
  if(image.width<=side && image.height<=side)return image
  try{
    const scale=side/Math.max(image.width,image.height)
    return await createImageBitmap(image,{
      resizeWidth:Math.max(1,Math.round(image.width*scale)),
      resizeHeight:Math.max(1,Math.round(image.height*scale)),
      resizeQuality:'high',premultiplyAlpha:'none'
    })
  }finally{image.close()}
}
function material(info,map){
  const phong=T.ShaderLib.phong, uniforms=T.UniformsUtils.clone(phong.uniforms)
  uniforms.map.value=map
  uniforms.opacity.value=info.alpha
  uniforms.diffuse.value.fromArray(info.diffuse).convertSRGBToLinear()
  uniforms.specular.value.set(0x111119)
  const mat=new T.ShaderMaterial({
    name:info.name,uniforms,lights:true,opacity:info.alpha,
    visible:info.alpha>.003,side:info.flags&1?T.DoubleSide:T.FrontSide,
    vertexShader:phong.vertexShader,
    fragmentShader:phong.fragmentShader.replace('#include <lights_phong_pars_fragment>',T.ShaderChunk.lights_phong_pars_fragment)
  })
  mat.map=map
  mat.userData.outlineParameters={visible:!!(info.flags&16),alpha:info.outline,color:info.edge,
    thickness:T.MathUtils.clamp(info.width,0,2)*.0025}
  return mat
}

export async function mount(canvas,file,files,signal,roles){
  signal.throwIfAborted()
  const model=await parse(file,signal)
  signal.throwIfAborted()
  const geo=new T.BufferGeometry(), textures=new Map(), missing=new Set(), mats=[]
  let renderer,gl,fx,disposed=false
  const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
  white.needsUpdate=true
  function dispose(){
    if(disposed)return
    disposed=true
    fx?.dispose()
    for(const mat of mats)mat.dispose()
    for(const tex of textures.values()){
      tex.image.close()
      tex.dispose()
    }
    white.dispose()
    geo.dispose()
    renderer?.dispose()
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  try{
    gl=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'low-power'})
    if(!gl||!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')))throw Error('webgl')
    renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true})
    renderer.debug.onShaderError=()=>{throw Error('shader')}
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(28,1,.1,300)
    const key=new T.DirectionalLight(), fill=new T.AmbientLight()
    const positions=new T.BufferAttribute(model.position.slice(),3)
    geo.setAttribute('position',positions)
    geo.setAttribute('normal',new T.BufferAttribute(model.normal,3))
    geo.setAttribute('uv',new T.BufferAttribute(model.uv,2))
    geo.setIndex(new T.BufferAttribute(model.faces,1))
    geo.computeBoundingBox()
    const box=geo.boundingBox, size=box.getSize(new T.Vector3()), mid=box.getCenter(new T.Vector3())
    const height=size.y
    if(height<.001 || height>100000)throw Error('invalid')
    const resolve=textureLookup(files,file)
    const maps=new Set(model.materials.map(m=>m.texture && resolve(m.texture)).filter(Boolean))
    const side=Math.min(2048,Math.floor(Math.sqrt(32*1024*1024/Math.max(1,maps.size))))
    for(const info of model.materials){
      signal.throwIfAborted()
      const image=info.texture && resolve(info.texture)
      if(info.texture && !textures.has(image) && !missing.has(info.texture)){
        try{
          const src=await bitmap(image,side)
          if(signal.aborted){src.close();signal.throwIfAborted()}
          const tex=new T.Texture(src)
          tex.colorSpace=T.SRGBColorSpace
          tex.flipY=false
          tex.wrapS=tex.wrapT=T.RepeatWrapping
          tex.needsUpdate=true
          textures.set(image,tex)
        }catch{
          signal.throwIfAborted()
          missing.add(info.texture)
        }
      }
      geo.addGroup(info.first,info.size,mats.length)
      mats.push(material(info,textures.get(image)||white))
    }
    const mesh=new T.Mesh(geo,mats)
    mesh.frustumCulled=false
    scene.add(mesh,key,fill)
    const anchor=(...keys)=>keys.map(k=>model.anchors.get(k)).find(Boolean)
    const head=anchor('頭','头','head'), left=anchor('左目','左眼','eye.l'), right=anchor('右目','右眼','eye.r')
    const center=head?new T.Vector3(...head):new T.Vector3(mid.x,box.min.y+height*.9,mid.z)
    if(left&&right&&head)center.y=(left[1]+right[1])/2
    const options={center,scale:1,layers:4,parts:model.parts,roles}
    fx=attachPipeline(T,{scene,renderer,mesh},options)
    let lastMorph=-1,lastWeight=0
    function draw(state){
      if(disposed||gl.isContextLost())return
      const {width:w,height:h}=canvas.getBoundingClientRect()
      if(!w||!h)return
      const ratio=Math.min(1.65,1350/Math.max(w,h),Math.sqrt(1024000/(w*h)))
      const a=Math.max(1,Math.round(w*ratio)), b=Math.max(1,Math.round(h*ratio))
      if(a!==canvas.width||b!==canvas.height)renderer.setSize(a,b,false)
      const {yaw,pitch,zoom,light,tone,morph,weight}=state
      if(lastMorph!==morph || lastWeight!==weight){
        positions.array.set(model.position)
        const active=model.morphs[morph]
        if(active)for(let i=0;i<active.ids.length;i++)
          for(let j=0;j<3;j++)positions.array[active.ids[i]*3+j]+=weight*active.offsets[3*i+j]
        positions.needsUpdate=true
        lastMorph=morph
        lastWeight=weight
      }
      const styled=state.mode==='yukiori'
      fx.uniforms.ykBlend.value=styled?1:0
      fx.uniforms.ykShadow.value=state.shadow?1:0
      fx.uniforms.ykIbl.value=state.ibl?1.18:0
      options.ink=styled&&state.ink
      const [sun,intensity,ambient,power]=[
        [0xfffaf5,2.32,0xf2f5ff,1.03],
        [0xffd2ab,2.61,0xf3badd,1.08],
        [0xaacaff,2.35,0xb7a7ff,1.01]
      ][tone]
      key.color.set(sun); key.intensity=intensity
      fill.color.set(ambient); fill.intensity=power
      const angle=light*Math.PI/180
      key.position.set(Math.sin(angle),.52,Math.cos(angle))
      camera.aspect=w/h
      const full=Math.max(height,size.x/camera.aspect)*1.13
      const portrait=height*.365*Math.max(1,.78/camera.aspect)
      const span=(state.full?full:portrait)/zoom
      const target=state.full?mid.clone():center.clone()
      if(!state.full)target.y-=height*.042
      target.y+=state.lift*height
      const distance=span/(2*Math.tan(camera.fov*Math.PI/360))
      camera.near=height*.004
      camera.far=distance+Math.max(height,size.z,size.x)*2
      camera.position.copy(target).addScaledVector(
        new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),distance)
      camera.lookAt(target)
      camera.updateProjectionMatrix()
      fx.render(camera)
      if(gl.getError()!==gl.NO_ERROR)throw Error('webgl')
    }
    const parts=model.parts.map((part,i)=>({...part,index:i,effective:fx.roles[i],
      textureLoaded:!!mats[i].map && mats[i].map!==white}))
    return {draw,dispose,parts,missing:[...missing],textures:textures.size,
      names:model.morphs.map(m=>m.name),title:model.name || file.name}
  }catch(error){dispose();throw error}
}
