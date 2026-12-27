import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze, boneGroup, fringeIndices, infer} from '../stage/parts.js'
import {resolveRoles} from '../stage/yukiori.js'

function sample(bone, expressions=[], name='unknown', y=0){
  const model={
    position:new Float32Array([0,y,0, 1,y,0, -1,y,0]),
    faces:[0,1,2,2,1,0], materials:[{name,first:0,size:6,alpha:1}],
    anchors:new Map([['left eye',[-1,0,0]],['right eye',[1,0,0]]]),
    morphs:expressions.map(name=>({name,ids:[0,1,1,2],offsets:[1,0,0, 1,0,0, 1,0,0, 0,0,0]}))
  }
  return analyze(model,(_,w)=>{w[boneGroup(bone)]++;return true})[0]
}

test('anonymous animated head and unique moving vertices',()=>{
  const p=sample('head',['blink','blink','a'])
  assert.equal(p.role,'face')
  assert.equal(p.evidence.vertices,3)
  assert.equal(p.evidence.blink,2)
  assert.equal(p.evidence.speech,2)
  assert.equal(sample('head',['blink']).role,'ink')
  assert.equal(sample('head',['blink','a'],'eyebrow').role,'ink')
})
test('left and right are independent, conflicts abstain',()=>{
  for(const side of ['left eye','right eye']){
    assert.equal(sample(side).role,'eye')
    assert.equal(sample(side,[],'iris',30).role,'off')
    assert.equal(sample(side,['a']).role,'off')
  }
  assert.equal(sample('ankle.l',[],'eye').role,'off')
  assert.equal(sample('head',[],'face_mask').role,'off')
})
test('same labels do not couple slots or imports',()=>{
  const mats=[{name:'part'},{name:'part'}]
  const parts=[sample('head',['blink']),sample('left eye')]
  assert.deepEqual(resolveRoles(mats,{parts,roles:{part:'skin',1:'off'}}),['ink','off'])
  assert.deepEqual(resolveRoles(mats,{parts:parts.slice().reverse()}),['eye','ink'])
  assert.deepEqual(resolveRoles(mats,{parts}),['ink','eye'])
  assert.throws(()=>resolveRoles(mats,{parts,roles:{1:'other'}}),TypeError)
})
test('accessories and substrings do not cast hair shadows',()=>{
  for(const name of ['chair','surface','eyeglass','網目','髪飾り','hair_pin'])
    assert.equal(infer(name),'off')
  assert.equal(sample('HairL_01').role,'hair')
  assert.deepEqual(fringeIndices([{name:'bangs'},{name:'bangs'},{name:'hair'}],
    ['ink','hair','hair']),[1])
})

test('directional hair chains exclude ties and rings',()=>{
  for(const name of ['HairFRb_04_JNT','LHair_0','HairR_1'])
    assert.equal(boneGroup(name),boneGroup('hair'))
  for(const name of ['髪环','髪結','髪繩結','hairBand','chair'])
    assert.equal(boneGroup(name),0)
})
test('socket skin and sclera are separate despite matching blink weights',()=>{
  assert.equal(sample('head',['blink'],'eyesocket').role,'face')
  assert.equal(sample('head',['blink'],'whiteeyes').role,'eye')
})
test('a descending braid survives atlas renaming',()=>{
  const model={position:[0,0,0,0,-6,0,0,-8,0],faces:[0,1,2],
    materials:[{name:'braid',first:0,size:3,texture:'shared.png',alpha:1}],
    morphs:[],anchors:new Map([['left eye',[-1,0,0]],['right eye',[1,0,0]]])}
  const parts=analyze(model,(v,w)=>{w[v===0?boneGroup('head'):0]++;return true})
  assert.equal(parts[0].role,'tail')
})

test('shared hair bones do not turn clothes or fasteners into fringe',()=>{
  const names=['Ribbon','Buckle','Hairpin','Hair Ribbon','髪リボン','cloth','hair','Hair Metal']
  const mats=names.map(name=>({name}))
  const parts=names.map(name=>sample('hair',[],name))
  const roles=resolveRoles(mats,{parts})
  assert.deepEqual(roles,['silk','metal','off','silk','silk','cloth','hair','metal'])
  assert.deepEqual(fringeIndices(mats,roles),[6])
  assert.deepEqual(fringeIndices(mats,resolveRoles(mats,{parts,roles:{0:'hair',6:'off'}})),[0])
})

test('a fringe hidden at attachment can cast again without recreating the pass',async()=>{
  const T=await import('../stage/three.module.min.js')
  const {applyYukiori}=await import('../stage/yukiori.js')
  const states=[]
  const renderer={
    extensions:{has:()=>true},capabilities:{},getRenderTarget:()=>null,
    getDrawingBufferSize:v=>v.set(16,16),setRenderTarget(){},
    render(scene){states.push(scene.children[0].material.map(m=>m.visible))}
  }
  class PMREMGenerator {
    fromEquirectangular(){return {width:16,height:16,dispose(){}}}
    dispose(){}
  }
  const mats=['bangs','ribbon'].map(name=>new T.ShaderMaterial({
    name,visible:false,uniforms:{opacity:{value:1}},
    fragmentShader:T.ShaderChunk.lights_phong_pars_fragment+'\n#include <opaque_fragment>'
  }))
  const mesh=new T.Mesh(new T.BufferGeometry(),mats)
  const fx=applyYukiori({...T,PMREMGenerator},mesh,{
    renderer,panorama:{},light:new T.DirectionalLight(),center:new T.Vector3()
  })
  const camera=new T.PerspectiveCamera()
  try{
    for(const visible of [false,true,false,true]){
      for(const m of mats)m.visible=visible
      fx.prepare(camera)
    }
    mats[0].uniforms.opacity.value=0
    fx.prepare(camera)
    assert.deepEqual(states,[[false,false],[true,false],[false,false],[true,false],[false,false]])
  }finally{
    fx.dispose()
    mesh.geometry.dispose()
    for(const m of mats)m.dispose()
  }
})
