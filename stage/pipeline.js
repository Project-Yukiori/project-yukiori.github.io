// Copyright (c) 2026 luochen Yukitsune.
// SPDX-License-Identifier: MPL-2.0
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.
// Three r180 WebGL2 showcase, one character, full perspective viewport.
// Adapted from ModernV2 OutlinePass, TransparencyOit, PostSsaoGtao, PostDepthRim and SurfacePbr.
import {applyYukiori} from './yukiori.js'

const bufferDecl = `
layout(location=1) out vec4 yMeta;
uniform int yPass;
uniform sampler2D ySolidZ, yPreviousZ;
uniform float yAo;
`
const coverage = `
  float alpha = clamp(diffuseColor.a, 0., 1.);
  if(yPass==0){
    if(alpha < .998) discard;
  }else{
    if(alpha < .004 || alpha >= .998)discard;
    ivec2 p=ivec2(gl_FragCoord.xy);
    if(gl_FragCoord.z>texelFetch(ySolidZ,p,0).r)discard;
    if(yPass>1 && gl_FragCoord.z<=texelFetch(yPreviousZ,p,0).r)discard;
  }
`
const finalColor = `
  yMeta=vec4(normal*.5+.5,yAo);
  gl_FragColor=vec4(max(outgoingLight,vec3(0.)),alpha);
`
// Replace the generic cloth/varnish lobe with the fabric sheen distribution.
const fabric = `
    float invR = 1.0 / (silk ? .39 : .64);
    float dCharlie=(2.0+invR)*pow(max(1.-nh*nh,.0078125),invR*.5)/(2.*PI);
    float vis=1./max(4.*(saturate(nl)+nv-saturate(nl)*nv),.0001);
    float fiber=min(dCharlie*vis*(silk?.68:.36),2.5);
    float spec=metal?.56*pow(nh,76.):fiber*saturate(nl);
    float clothRim=rim*(metal?.17:silk?.062:.021);
`

function surfaceSource(src) {
  const cut=src.indexOf('#include <opaque_fragment>')
  if(cut===-1) throw Error('Unexpected material fragment source')
  const surface=src.slice(0,cut)
    .replace('void main()',bufferDecl+'\nvoid main()')
    .replace('#include <alphatest_fragment>',coverage)
    .replace(/float spec = metal \?[^;]+;\s*float clothRim[^;]+;/,fabric)
  if(!surface.includes('ySolidZ')||!surface.includes('texelFetch(ySolidZ'))throw Error('Missing coverage hook')
  if(src.includes('float clothRim') && !surface.includes('dCharlie'))throw Error('Missing fabric hook')
  return surface+finalColor+'\n}'
}

const extrude=`
#include <project_vertex>
vec4 nClip=projectionMatrix*vec4(normalize(-transformedNormal),0.);
vec2 axis=(nClip.xy-gl_Position.xy*nClip.w/gl_Position.w)*ySize;
float w=gl_Position.w;
float dist=smoothstep(.2,5.,abs(w))*mix(1.,.52,smoothstep(36.,145.,abs(w)));
float res=clamp(sqrt(ySize.y/1080.),.78,1.85);
float scale=2.*w*yWidth*res*dist/max(length(axis),.0001);
if(nClip.w<0.) scale=min(scale,.90*w/max(-nClip.w,1e-6));
gl_Position+=nClip*scale;
gl_Position.z+=.000015*gl_Position.w;
yUv=uv;
`
const inkSource=`
uniform sampler2D yTex;
uniform vec3 yColor, yLight, yDye, yAlbedo;
uniform float yOpacity;
varying vec2 yUv;
layout(location=1) out vec4 yMeta;
void main(){
 vec4 base=texture2D(yTex,yUv);
 if(base.a*yOpacity<.45)discard;
 vec3 albedo=base.rgb*yAlbedo;
 vec3 pigment=albedo*(.42+.02*albedo)*yDye;
 vec3 edge=mix(yColor,pigment,.78)*yLight;
 gl_FragColor=vec4(edge,1.);
 yMeta=vec4(.5,.5,.5,0.);
}
`
const screenVert=`
varying vec2 vUv;
void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }
`
const collect=`
varying vec2 vUv;
uniform sampler2D layer;
void main(){ vec4 s=texture2D(layer,vUv);gl_FragColor=vec4(s.rgb*s.a,s.a); }
`
const ambient=`
varying vec2 vUv;
uniform sampler2D zBuffer,meta;
uniform vec2 px;
uniform mat4 invP;
uniform vec3 lamp;
uniform float pScale;
vec3 pos(vec2 uv,float z){
 vec4 p=invP*vec4(uv*2.-1.,z*2.-1.,1.);
 return p.xyz/p.w;
}
void main(){
 vec4 data=texture2D(meta,vUv);
 float z=texture2D(zBuffer,vUv).r;
 gl_FragColor=vec4(0.);
 if(z>=1. || data.a<=.001)return;
 vec3 N=normalize(data.rgb*2.-1.),P=pos(vUv,z);
 float size=clamp(.38*pScale/(-P.z),3.,56.);
 float phi=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*3.14159265;
 vec2 dir=vec2(cos(phi),sin(phi));
 float amount=0.;
 for(int i=0;i<8;i++){
   float horizon=0.;
   for(int j=1;j<=3;j++){
     vec2 q=vUv+px*dir*(size*float(j*j)/9.+.5);
     float h=texture2D(zBuffer,q).r;
     vec3 delta=pos(q,h)-P;
     float dist=length(delta);
     float gate=1.-smoothstep(.08,.46,dist);
     horizon=max(horizon,max(0.,(dot(delta,N)-.004)/max(dist,.001)-.065)*gate);
   }
   amount+=horizon;
   dir=mat2(.7071068,.7071068,-.7071068,.7071068)*dir;
 }
 vec2 l=normalize(lamp.xy+vec2(0.,1e-6));
 float rim=0.;
 for(int j=1;j<=2;j++){
   vec2 q=vUv+l*px*float(j)*1.35;
   float dz=P.z-pos(q,texture2D(zBuffer,q).r).z;
   rim+=smoothstep(.06,.19,dz)*.5;
 }
 float fresnel=smoothstep(.18,.82,1.-max(0.,dot(N,normalize(-P))));
 rim*=smoothstep(-.22,.35,dot(N,lamp))*(.25+.75*fresnel);
 gl_FragColor=vec4(min(.42,amount*.154)*data.a,rim,0.,1.);
}
`
const finish=`
varying vec2 vUv;
uniform sampler2D raw,meta,acc,zBuffer,ao;
uniform float yFinish;
uniform vec2 px;
uniform vec3 yRim;

void main(){
 vec4 body=texture2D(raw,vUv);
 vec4 above=texture2D(acc,vUv);
 vec4 flags=texture2D(meta,vUv);
 float z=texture2D(zBuffer,vUv).r;
 if(yFinish>.0 && body.a>.0 && flags.a>.001){
   float sum=0.,wsum=0.;
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     vec2 q=vUv+vec2(float(i),float(j))*px;
     float dz=abs(texture2D(zBuffer,q).r-z);
     float w=exp(-dz*14000.-float(i*i+j*j)*.45);
     sum+=texture2D(ao,q).r*w;
     wsum+=w;
   }
   body.rgb*=1.-(sum/wsum)*vec3(.94,.92,.76);
   float rim=texture2D(ao,vUv).g;
   body.rgb+=min(.34*rim*yRim,max(vec3(0.),1.04-body.rgb));
 }
 gl_FragColor=above+(1.-above.a)*body;
}
`
const present=`
varying vec2 vUv;
uniform sampler2D hdr;
void main(){
 vec4 c=texture2D(hdr,vUv);
 gl_FragColor=vec4(c.rgb/max(c.a,.0001),c.a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #ifdef Y_PREMULT
 gl_FragColor.rgb*=gl_FragColor.a;
 #endif
}
`
const u=value=>({value})

export function attachPipeline(T, {renderer:r,scene,mesh}, options={}){
  const lamp=scene.children.find(o=>o.isDirectionalLight)
  const mats=mesh.material
  const quality=options.scale??2, layers=options.layers??4
  const fx=applyYukiori(T,mesh,{...options,renderer:r,light:lamp})
  const size=new T.Vector2(),px=new T.Vector2()
  const props=['fragmentShader','visible','transparent','blending','depthWrite','forceSinglePass','depthFunc']
  const original=mats.map(m=>Object.fromEntries(props.map(k=>[k,m[k]])))
  const managed=[]
  const own=x=>(managed.push(x),x)
  const target=(count,z,type=T.HalfFloatType)=>own(new T.WebGLRenderTarget(1,1,{
     type,count,depthBuffer:z,depthTexture:z?new T.DepthTexture(1,1,T.UnsignedIntType):null,
     minFilter:T.NearestFilter,magFilter:T.NearestFilter
  }))
  const solid=target(2,true), peel=[target(1,true),target(1,true)]
  const acc=target(1,false),ao=target(1,false,T.UnsignedByteType),finished=target(1,false)
  finished.texture.minFilter=finished.texture.magFilter=T.LinearFilter
  const all=[solid,...peel,acc,ao,finished]
  const shared={yPass:u(0),ySolidZ:u(null),yPreviousZ:u(null)}
  const dark=own(new T.MeshBasicMaterial({visible:false}))
  const inks=mats.map((m,i)=>{
    const role=fx.roles[i], o=m.userData.outlineParameters
    const shield=['eye','ink','face','off'].includes(role)
    Object.assign(m.uniforms,shared,{yAo:u(shield?0:role==='skin'?.36:role==='hair'?.63:1)})
    m.fragmentShader=surfaceSource(m.fragmentShader)
    m.transparent=false;m.blending=T.NoBlending;m.depthWrite=true;m.depthFunc=T.LessEqualDepth
    m.forceSinglePass=true;m.needsUpdate=true
    if(!o?.visible || !o.alpha || shield)return dark
    const skin=role==='skin'||role==='face'
    const ink=own(new T.ShaderMaterial({
      side:T.BackSide,depthWrite:true,blending:T.NoBlending,
      vertexShader:'uniform vec2 ySize;uniform float yWidth;varying vec2 yUv;\n'+m.vertexShader.replace('#include <project_vertex>',extrude),
      fragmentShader:inkSource,
      uniforms:{
        ySize:u(size),yWidth:u(quality**.5*o.thickness*300*(skin?.88:1.12)),
        yTex:m.uniforms.map,yOpacity:m.uniforms.opacity,
        yColor:u(new T.Color().fromArray(o.color).convertSRGBToLinear()),
        yAlbedo:m.uniforms.diffuse,yLight:u(new T.Color()),
        yDye:u(skin?new T.Vector3(1.06,.88,.84):new T.Vector3(1,1,1))
      }
    }))
    return ink
  })
  const quad=new T.Mesh(own(new T.PlaneGeometry(2,2)),dark)
  quad.frustumCulled=false
  const postWorld=new T.Scene(),postCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
  postWorld.add(quad)
  function post(fragmentShader,uniforms,other={}){
    return own(new T.ShaderMaterial({vertexShader:screenVert,fragmentShader,uniforms,depthTest:false,depthWrite:false,blending:T.NoBlending,...other}))
  }
  const blend=post(collect,{layer:u(null)},{transparent:true,blending:T.CustomBlending,blendSrc:T.OneMinusDstAlphaFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation})
  const shade=post(ambient,{zBuffer:u(null),meta:u(solid.textures[1]),px:u(px),invP:u(null),lamp:u(new T.Vector3()),pScale:u(1)})
  const merge=post(finish,{yFinish:fx.uniforms.ykBlend,raw:u(solid.texture),acc:u(acc.texture),meta:u(solid.textures[1]),zBuffer:u(null),ao:u(ao.texture),px:u(px),yRim:u(new T.Color())})
  const output=post(present,{hdr:u(finished.texture)},{defines:r.getContext().getContextAttributes().premultipliedAlpha?{Y_PREMULT:1}:{}})
  function screen(mat,dst){
    quad.material=mat
    r.setRenderTarget(dst)
    r.render(postWorld,postCam)
  }
  function render(cam){
    const world=scene
    if(r.getRenderTarget() || world.background)throw Error('Expected transparent canvas')
    const restore=r.autoClear,clear=r.getClearColor(new T.Color()),alpha=r.getClearAlpha()
    world.updateMatrixWorld(true)
    fx.update()
    fx.prepare(cam)
    r.getDrawingBufferSize(size).multiplyScalar(quality).round()
    px.set(1/size.x,1/size.y)
    fx.uniforms.ykRes.value.copy(size)
    for(const rt of all)rt.setSize(size.x,size.y)
    const key=lamp.color.clone().multiplyScalar(lamp.intensity*.39)
    const fill=scene.children.find(o=>o.isAmbientLight)
    if(fill)key.add(fill.color.clone().multiplyScalar(.3))
    for(const m of inks)if(m!==dark)m.uniforms.yLight.value.copy(key)
    try{
      r.setClearColor(0,0)
      r.autoClear=false
      shared.yPass.value=0
      shared.ySolidZ.value=shared.yPreviousZ.value=null
      for(let i=0;i<mats.length;i++)mats[i].visible=original[i].visible && mats[i].opacity>.003
      r.setRenderTarget(solid);r.clear()
      r.render(world,cam)
      if(options.ink!==false){
      mesh.material=inks
      for(let i=0;i<inks.length;i++)if(inks[i]!==dark)inks[i].visible=mats[i].visible
      r.render(world,cam)
      mesh.material=mats
      }
      shared.ySolidZ.value=solid.depthTexture
      r.setRenderTarget(acc);r.clear()
      // Front-to-back depth peeling. Equal-depth ties use the host material order.
      for(let i=0;i<layers;i++){
        const dst=peel[i%2]
        shared.yPass.value=i+1
        shared.yPreviousZ.value=i?peel[(i+1)%2].depthTexture:null
        r.setRenderTarget(dst);r.clear()
        r.render(world,cam)
        blend.uniforms.layer.value=dst.texture
        screen(blend,acc)
      }
      shade.uniforms.zBuffer.value=merge.uniforms.zBuffer.value=solid.depthTexture
      shade.uniforms.pScale.value=cam.projectionMatrix.elements[5]*size.y*.5
      shade.uniforms.invP.value=cam.projectionMatrixInverse
      shade.uniforms.lamp.value.copy(fx.uniforms.ykKey.value).transformDirection(cam.matrixWorldInverse)
      merge.uniforms.yRim.value.copy(key)
      screen(shade,ao)
      screen(merge,finished)
      screen(output,null)
    } finally {
      mesh.material=mats
      mats.forEach((m,i)=>m.visible=original[i].visible)
      r.setRenderTarget(null)
      r.setClearColor(clear,alpha)
      r.autoClear=restore
    }
  }
  let disposed=false
  return {render,roles:fx.roles,uniforms:fx.uniforms,dispose(){
    if(disposed)return
    disposed=true
    mats.forEach((m,i)=>{
      Object.assign(m,original[i])
      for(const k of [...Object.keys(shared),'yAo']) delete m.uniforms[k]
      m.needsUpdate=true
    })
    fx.dispose()
    for(const obj of managed)obj.dispose()
  }}
}
