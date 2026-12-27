// PMX 2.0/2.1 reader for the bind pose and vertex expressions.
// Keep skin offsets only while classifying material regions. No animation or physics.
import {analyze,boneGroup} from './parts.js'
const limit = 128 * 1024 * 1024
export function readPMX(buffer) {
  const data = new DataView(buffer)
  let at = 0
  function take(n) {
    if (n < 0 || at + n > buffer.byteLength) throw Error('invalid')
    at += n
    return at - n
  }
  const byte = () => data.getUint8(take(1))
  const int = () => data.getInt32(take(4), true)
  function count(max) {
    const n = int()
    if (n < 0 || n > max) throw Error('size')
    return n
  }
  function float() {
    const n = data.getFloat32(take(4), true)
    if (!Number.isFinite(n) || Math.abs(n) > 1e6) throw Error('invalid')
    return n
  }
  if (buffer.byteLength > limit || int() !== 0x20584d50) throw Error('invalid')
  const version = Math.round(float() * 10)
  const n = byte()
  if (![20,21].includes(version) || n < 8) throw Error('invalid')
  const encoding = byte(), extra = byte()
  const widths = Array.from({length:6},byte)
  const [vi,ti,mi,bi,fi,ri] = widths
  if (encoding > 1 || extra > 4 || widths.some(w=>![1,2,4].includes(w))) throw Error('invalid')
  take(n-8)
  const decode = new TextDecoder(encoding ? 'utf-8' : 'utf-16le')
  function text() {
    const length = count(1<<20)
    return decode.decode(new Uint8Array(buffer,take(length),length))
  }
  function index(w,signed=true) {
    if (w === 1) return signed ? data.getInt8(take(1)) : byte()
    if (w === 2) return signed ? data.getInt16(take(2),true) : data.getUint16(take(2),true)
    return int()
  }
  const xyz = () => [float(),float(),-float()]
  const name = text()
  text(); text(); text()
  const vertices = count(600000)
  if (!vertices || vertices * 38 > buffer.byteLength-at) throw Error('invalid')
  const position = new Float32Array(vertices*3), normal = new Float32Array(vertices*3)
  const uv = new Float32Array(vertices*2)
  const offsetsByVertex=new Uint32Array(vertices)
  const skin = [bi,bi*2+4,bi*4+16,bi*2+40,bi*4+16]
  for (let i=0;i<vertices;i++) {
    position.set(xyz(),3*i)
    normal.set(xyz(),3*i)
    uv[2*i]=float(); uv[2*i+1]=float()
    take(extra*16)
    offsetsByVertex[i]=at
    const type=byte()
    if (type>=skin.length) throw Error('invalid')
    take(skin[type]+4)
  }
  const triangles = count(3600000)
  if (!triangles || triangles%3 || triangles*vi>buffer.byteLength-at) throw Error('invalid')
  const faces = new Uint32Array(triangles)
  for (let i=0;i<triangles;i++) {
    const j=index(vi,false)
    if (j<0 || j>=vertices) throw Error('invalid')
    faces[i + 2 - 2*(i%3)] = j // Reverse winding after reflecting Z.
  }
  const textures=Array.from({length:count(4096)},text)
  let first=0
  const materials=Array.from({length:count(512)},()=>{
    const label=text(), en=text()
    const diffuse=[float(),float(),float()], alpha=float()
    take(28)
    const flags=byte(), edge=[float(),float(),float()], outline=float(), width=float()
    const tex=index(ti)
    take(ti+1)
    take(byte()===0?ti:1)
    take(count(1<<20))
    const size=count(triangles)
    if (size%3 || first+size>triangles || tex < -1 || tex>=textures.length) throw Error('invalid')
    const item={name:label||en,diffuse,alpha,flags,edge,outline,width,texture:textures[tex],first,size}
    first+=size
    return item
  })
  if(first!==triangles)throw Error('invalid')
  const anchors = new Map()
  const bones=count(32768)
  const groups=new Uint8Array(bones)
  for(let i=0;i<bones;i++){
    const jp=text(), en=text()
    groups[i]=boneGroup(jp)||boneGroup(en)
    const p=xyz()
    for(const key of [jp,en])if(key)anchors.set(key.toLowerCase(),p)
    take(bi+4)
    const flags=data.getUint16(take(2),true)
    take(flags&1?bi:12)
    if(flags&0x300)take(bi+4)
    if(flags&0x400)take(12)
    if(flags&0x800)take(24)
    if(flags&0x2000)take(4)
    if(flags&32){
      take(bi+8)
      for(let k=count(32768);k;k--){take(bi);if(byte())take(24)}
    }
  }
  const morphs=[]
  const stride=[fi+4,0,bi+28,vi+16,vi+16,vi+16,vi+16,vi+16,mi+113,fi+4,ri+25]
  let total=0
  for(let i=count(4096);i;i--){
    const label=text(), en=text()
    const panel=byte(), type=byte(), size=count(3600000)
    if(type>=stride.length)throw Error('invalid')
    if(type!==1){take(stride[type]*size);continue}
    total+=size
    if(total>2400000)throw Error('size')
    const ids=new Uint32Array(size), offsets=new Float32Array(size*3)
    for(let j=0;j<size;j++){
      ids[j]=index(vi,false)
      if(ids[j]>=vertices)throw Error('invalid')
      offsets.set(xyz(),3*j)
    }
    if(size)morphs.push({name:label||en||String(i),ids,offsets,panel})
  }
  // Read only records already bounds-checked above. Bad weights lose their vote.
  const ids=new Int32Array(4), amounts=new Float64Array(4)
  function readWeights(v,weights){
    at=offsetsByVertex[v]
    const type=byte(), size=type===0?1:type===1||type===3?2:4
    for(let k=0;k<size;k++)ids[k]=index(bi)
    let total=0
    for(let k=0;k<size;k++){
      const w=size===1?1:size===2&&k===1?1-amounts[0]:data.getFloat32(take(4),true)
      if(!Number.isFinite(w)||w<0||w>1||(w>0&&(ids[k]<0||ids[k]>=bones)))return false
      amounts[k]=w
      total+=w
    }
    if(!total)return false
    for(let k=0;k<size;k++)if(amounts[k])weights[groups[ids[k]]]+=amounts[k]/total
    return true
  }
  const model={name,position,normal,uv,faces,materials,anchors,morphs}
  model.parts=analyze(model,readWeights)
  return model
}

// Resolve only against the explicit FileList. Asset strings never become URLs.
export const filePath = file => file.webkitRelativePath || file.name
function normalize(path) {
  const parts=[]
  for(const token of path.replaceAll('\\','/').normalize('NFC').toLowerCase().split('/')){
    if(!token || token==='.')continue
    if(token==='..')parts.pop()
    else parts.push(token)
  }
  return parts.join('/')
}
export function textureLookup(files, model) {
  const exact=new Map(), unique=new Map()
  const parent=filePath(model).replace(/[^/]*$/,'')
  for(const f of files) {
    if(!/\.(png|jpe?g|bmp|webp)$/i.test(f.name))continue
    const path=normalize(filePath(f)), leaf=normalize(f.name)
    exact.set(path,exact.has(path)?null:f)
    unique.set(leaf,unique.has(leaf)?null:f)
  }
  return name=>{
    const key=normalize(parent+name)
    if(model.webkitRelativePath || exact.has(key))return exact.get(key)
    return unique.get(normalize(name).split('/').pop())
  }
}
