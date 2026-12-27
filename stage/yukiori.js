// Copyright (c) 2026 luochen Yukitsune.
// SPDX-License-Identifier: MPL-2.0
// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at https://mozilla.org/MPL/2.0/.

// Three.js r180 / local PMX. All calculations precede tone mapping and sRGB.
// Adapted from Yukiori Modern V2 MaterialCommon.hlsli, in view space.
const kinds = ['off', 'face', 'skin', 'eye', 'ink', 'hair', 'tail', 'cloth', 'silk', 'metal'];
const attached = new WeakSet();

function infer(name) {
  if (/^eyesocket$|^mouth$/i.test(name)) return 'face'
  if (/睫|まつ|eyelash|眉|brow|口内|mouth|liner/i.test(name)) return 'ink'
  if (/瞳|目|虹彩|瞼|eye|iris|瞳孔/i.test(name)) return 'eye'
  if (/顔|[脸臉]|face|^head$/i.test(name)) return 'face'
  if (/肌|身体|皮肤|skin|body/i.test(name)) return 'skin'
  if (/longhair|ponytail|twin.?tail|ツインテ|马尾/i.test(name)) return 'tail'
  if (/hair|髪|[前后]发|刘海|髮|bangs|fringe/i.test(name)) return 'hair'
  if (/metal|金属|金屬|panel|belt|金具/i.test(name)) return 'metal'
  if (/tie|cloth2|shoes|silk|ネクタイ|靴|袖|リボン|ribbon/i.test(name)) return 'silk'
  if (/cloth|skirt|pants|スカート|服|裙|dress/i.test(name)) return 'cloth'
  return 'off'
}

// WebGL adaptation of ShadowSampling.hlsli and SurfacePbr.hlsli.
// A linear studio panorama for transparent characters with no host HDRI.
function studio(T, colored) {
  const w=512,h=w/2, data=new Uint16Array(w*h*4)
  const cards = [
    [-0.87,0.36,0.42, 0.36,0.59, [4.3,5.4,7.8]],
    [0.75,0.20,0.65, 0.15,0.62, [5.9,4.5,4.0]],
    [0.48,0.65,-0.70, 0.66,0.39, [3.4,5.1,9.0]],
    [-0.54,0.18,-0.86, 0.21,0.79, [4.4,3.2,5.8]],
    [0.08,0.94,0.37, 1.35,0.23, [3.6,3.8,4.9]],
    [-0.14,0.28,1.0, 0.50,0.058, [2.3,2.7,3.6]]
  ].map(([x,y,z,w,h,color])=>{
    const d=new T.Vector3(x,y,z).normalize()
    const r=new T.Vector3(d.z,0,-d.x).normalize()
    const gel = x<0 ? [.28,.79,1.92] : [1.92,.46,.21]
    return {d,r,u:d.clone().cross(r),w,h,color:colored?color.map((c,k)=>c*gel[k]):color}
  })
  const v=new T.Vector3()
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const phi=((j+0.5)/h-0.5)*Math.PI, theta=((i+0.5)/w-0.5)*2*Math.PI
    v.set(Math.cos(phi)*Math.cos(theta),Math.sin(phi),Math.cos(phi)*Math.sin(theta))
    const ceiling=Math.max(0,v.y),ground=Math.max(0,-v.y)
    const rgb=[0.045+0.36*ceiling+0.17*ground,0.055+0.46*ceiling+0.13*ground,0.095+0.80*ceiling+0.19*ground]
    for(const card of cards){
      const z=card.d.dot(v)
      if(z<=0)continue
      const edge=Math.max(Math.abs(card.r.dot(v))/(card.w*z),Math.abs(card.u.dot(v))/(card.h*z))
      const mask=1-T.MathUtils.smoothstep(edge,0.85,1.1)
      for(let k=0;k<3;k++)rgb[k]+=mask*card.color[k]
    }
    const start=(j*w+i)*4
    for(let k=0;k<3;k++)data[start+k]=T.DataUtils.toHalfFloat(rgb[k])
    data[start+3]=T.DataUtils.toHalfFloat(1)
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
  tex.mapping=T.EquirectangularReflectionMapping
  tex.colorSpace=T.LinearSRGBColorSpace
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}

function makePasses(T, mesh, mats, roles, options) {
  const {renderer,light}=options
  if(!renderer || !light?.isDirectionalLight)throw Error('Pass renderer and a directional light to Yukiori')
  if(!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float'))
    throw Error('Yukiori needs a half-float render target for environment filtering')
  if(renderer.capabilities.reversedDepthBuffer || renderer.capabilities.logarithmicDepthBuffer)
    throw Error('Yukiori needs conventional perspective depth')
  const sky=options.panorama ?? studio(T,options.colored)
  const gen=new T.PMREMGenerator(renderer)
  let env
  try {env=gen.fromEquirectangular(sky)}
  finally {gen.dispose(); if(!options.panorama)sky.dispose()}
  const depth=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  const hidden=new T.MeshBasicMaterial({visible:false})
  const casters=mats.map((m,i)=>{
    if(roles[i]!=='hair' || (options.fringe && !options.fringe.includes(m.name))) return hidden
    const map=m.uniforms?.map?.value??null
    return new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false,map,alphaTest:0.42})
  })
  const hair=new T.Mesh(mesh.geometry,casters)
  hair.matrixAutoUpdate=false
  hair.frustumCulled=false
  const pass=new T.Scene()
  pass.add(hair)
  const uniforms={
    ykHairDepth:{value:depth.depthTexture},ykStudio:{value:env.texture},
    ykRes:{value:new T.Vector2()},ykRange:{value:new T.Vector2()},
    ykProj:{value:new T.Matrix4()},ykKey:{value:new T.Vector3()},
    ykShadow:{value:options.shadow??1},ykIbl:{value:options.reflection??1},
    ykDepthScale:{value:1}
  }
  const target=new T.Vector3()
  function prepare(camera){
    if (!camera?.isPerspectiveCamera || renderer.getRenderTarget())throw Error('Prepare before drawing to a perspective canvas')
    const size=renderer.getDrawingBufferSize(uniforms.ykRes.value)
    depth.setSize(size.x,size.y)
    uniforms.ykRange.value.set(camera.near,camera.far)
    uniforms.ykProj.value.copy(camera.projectionMatrix)
    light.getWorldPosition(uniforms.ykKey.value).sub(light.target.getWorldPosition(target)).normalize()
    mesh.updateWorldMatrix(true,true)
    camera.updateWorldMatrix(true,false)
    uniforms.ykDepthScale.value=target.setFromMatrixScale(mesh.matrixWorld).y
    hair.matrix.copy(mesh.matrixWorld)
    hair.layers.mask=mesh.layers.mask
    for(let i=0;i<casters.length;i++)if(casters[i]!==hidden){
      const caster=casters[i], mat=mats[i]
      const map=mat.uniforms?.map?.value??null
      caster.visible=mesh.visible && mat.visible && (mat.uniforms?.opacity?.value??1)>0.42
      if(Boolean(map)!==Boolean(caster.map))caster.needsUpdate=true
      caster.map=map
    }
    const auto=renderer.autoClear
    try {
      renderer.setRenderTarget(depth)
      renderer.autoClear=true
      renderer.render(pass,camera)
      uniforms.ykHairDepth.value=depth.depthTexture
    } finally { renderer.setRenderTarget(null); renderer.autoClear=auto }
  }
  function dispose(){
    for (const m of new Set([...casters,hidden]))m.dispose()
    depth.dispose()
    env.dispose()
  }
  const defines=['#define ENVMAP_TYPE_CUBE_UV',
     '#define CUBEUV_TEXEL_WIDTH '+(1/env.width).toPrecision(12),
     '#define CUBEUV_TEXEL_HEIGHT '+(1/env.height).toPrecision(12),
     '#define CUBEUV_MAX_MIP '+Math.log2(env.height/4).toFixed(1),
     '#include <cube_uv_reflection_fragment>','#undef ENVMAP_TYPE_CUBE_UV',''].join('\n')
  return {uniforms,prepare,dispose,defines}
}

const direct = /* glsl */`
uniform int ykKind;
uniform vec3 ykCenter, ykUp, ykForward;
uniform float ykBlend, ykHair, ykSheen;
vec3 ykDiffuse = vec3(0.0), ykGlint = vec3(0.0);
vec3 ykUnit(vec3 p, vec3 fallback) {
  return dot(p,p) > 1e-8 ? normalize(p) : fallback;
}
float ykBand(float t, float exponent) {
  return pow(max(1.0 - t*t, 0.00001), exponent);
}
uniform sampler2D ykHairDepth, ykStudio;
uniform vec2 ykRes, ykRange;
uniform vec3 ykKey;
uniform mat4 ykProj;
uniform float ykShadow, ykIbl, ykDepthScale;

float ykOcclusion(vec3 P){
  vec2 uv=gl_FragCoord.xy/ykRes;
  vec3 L=normalize(vec3(ykKey.x,max(0.28,ykKey.y),ykKey.z));
  vec4 stepClip=ykProj*vec4(P+mat3(viewMatrix)*L*(0.14*ykDepthScale),1.0);
  vec2 delta=(stepClip.xy/stepClip.w*0.5+0.5-uv)*ykRes;
  float len=length(delta);
  delta=len>0.0001 ? delta/len*clamp(len,0.0025*ykRes.y,0.018*ykRes.y) : vec2(0.0,0.003*ykRes.y);
  // Spiral PCF over the projected hair. No screen noise or temporal jitter.
  float sum=0.;
  float radius=max(1.30,length(delta)*0.34);
  vec2 dir=vec2(1.,0.);
  const mat2 spin=mat2(-.73736888,.67549029,-.67549029,-.73736888);
  const int taps=32;
  for(int i=0;i<taps;i++){
    vec2 q=uv+(delta+dir*radius*sqrt((float(i)+.5)/float(taps)))/ykRes;
    dir=spin*dir;
    if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))) continue;
    float z=texture2D(ykHairDepth,q).x;
    float dz=(P.z-perspectiveDepthToViewZ(z,ykRange.x,ykRange.y))/-ykDepthScale;
    sum+=smoothstep(.003,.018,dz)*(1.-smoothstep(.90,1.25,dz));
  }
  return smoothstep(.055,.91,sum/float(taps));
}

vec3 ykEnvBRDF(vec3 f0,float r,float nv){
  vec4 t=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);
  float a=min(t.x*t.x,exp2(-9.28*nv))*t.x+t.y;
  vec2 ab=vec2(-1.04,1.04)*a+t.zw;
  return f0*ab.x+saturate(50.*f0.g)*ab.y;
}

vec3 ykReflection(vec3 N,vec3 V,vec3 albedo){
  float nv=saturate(dot(N,V));
  if(ykKind<5 || nv<=0.)return vec3(0.);
  bool hair=ykKind==5||ykKind==6,metal=ykKind==9,silk=ykKind==8;
  float r=hair?.33:(metal?.16:(silk?.245:.54));
  vec3 bent=N;
  if(hair||silk){
    vec3 T=mat3(viewMatrix)*(ykKind==5?ykUp:vec3(0.,1.,0.));
    vec3 axis=cross(N,T);
    bent=normalize(mix(N,ykUnit(cross(cross(axis,V),axis),N),hair?.39:.22));
  }
  vec3 R=transpose(mat3(viewMatrix))*reflect(-V,bent);
  vec3 radiance=textureCubeUV(ykStudio,R,r).rgb;
  float horizon=R.y+dot(R,ykKey)*0.18;
  float edge=pow(1.-nv,3.);
  vec3 f0=metal ? mix(vec3(.12),albedo,.42) : vec3(hair?.05:.044);
  vec3 brdf=ykEnvBRDF(f0,r,nv);
  vec3 c=radiance*brdf;
  if(hair){
    float gate=mix(.39,1.,smoothstep(-.3,.5,dot(N,mat3(viewMatrix)*ykKey)));
    c*=mix(vec3(1.),sqrt(max(albedo,vec3(.0))),.39)*gate*(.77+.54*edge)*ykHair;
  }else if(metal){
    float band=1.-smoothstep(.08,.23,abs(horizon-.27));
    c*=.34+1.37*band+.52*smoothstep(.40,.9,horizon);
  }else if(silk){
    float pearl=1.-smoothstep(.04,.38,abs(horizon-.48));
    vec3 fiber=mix(vec3(.30),vec3(1.),sqrt(saturate(albedo)));
    c=c*(.58+.7*pearl)+radiance*fiber*(.07*pearl+.06*edge);
  }else{
    c=c*.42+radiance*.023*edge;
  }
  float peak=max(c.r,max(c.g,c.b));
  return c/(1.+peak*(metal?1.25:(hair?2.0:2.7)));
}

// Keep the native BRDF path for continuous comparison and retain shadowed light colors.
void ykDirect(const in IncidentLight light, const in vec3 P, const in vec3 N,
              const in vec3 V, const in vec3 coat, const in BlinnPhongMaterial mat,
              inout ReflectedLight result) {
  RE_Direct_BlinnPhong(light, P, N, V, coat, mat, result);
  vec3 L = light.direction, H = ykUnit(L+V, N);
  vec3 U = mat3(viewMatrix) * ykUp, F = mat3(viewMatrix) * ykForward;
  vec3 R = cross(U,F);
  vec3 D = ykUnit(P - (viewMatrix * vec4(ykCenter, 1.0)).xyz, N);
  float nl = dot(N,L), nv = saturate(dot(N,V)), nh = saturate(dot(N,H));
  float rim = (1.0 - nv) * (1.0 - nv);
  vec3 shade, shine = vec3(0.0);
  if (ykKind == 1 || ykKind == 2) {
    float cel = smoothstep(-0.13, 0.22, nl);
    if (ykKind == 1) {
      // Flatten the nose normal and move a curved shadow over the cheek as the head turns.
      vec3 sphere = ykUnit(D - 0.55*dot(D,U)*U,N);
      float s = dot(ykUnit(mix(N,sphere,0.91),sphere), L);
      vec2 axis = vec2(dot(L,R),dot(L,F));
      float angle = dot(axis,axis) > 0.0001 ? acos(clamp(normalize(axis).y,-1.0,1.0))/PI : 0.0;
      float x = dot(D,R) * sign(axis.x), y = dot(D,U);
      float cut = 0.61 + 0.57*x + 0.07*exp(-90.0*y*y) - 0.055*exp(-55.0*(y+0.24)*(y+0.24));
      float plane = smoothstep(-0.05,0.05,cut-angle);
      cel = mix(smoothstep(-0.17,0.36,s),plane,0.75);
      // Art-directed brow shading. Does not require a shadow map.
      cel *= 1.0 - smoothstep(0.10,0.39,y)*0.57;
    }
    vec3 shadow = ykKind == 1 ? vec3(0.78,0.34,0.46) : vec3(0.70,0.33,0.41);
    shade = mix(shadow,vec3(1.08,1.005,0.99),cel);
    shade += vec3(0.105,0.039,0.021)*ykBand(cel-0.5,38.0);
  } else if (ykKind == 3 || ykKind == 4) {
    shade = vec3(1.0);
  } else if (ykKind == 5 || ykKind == 6) {
    bool crown = ykKind == 5;
    vec3 macroN = crown ? ykUnit(mix(N,D,0.70*smoothstep(-0.2,0.45,dot(N,D))),N) : N;
    float key = dot(macroN,L);
    float cel = smoothstep(0.035,0.28,mix(nl,key,0.53));
    shade = mix(vec3(0.24,0.19,0.53),vec3(0.91,0.89,1.05),cel);
    shade *= 0.56 + 0.56*smoothstep(-0.33,0.98,key);
    shade *= 0.80 + 0.20*dot(macroN,U);
    // Two shifted Kajiya-Kay lobes. Head-relative meridians bridge fringe seams.
    vec3 axis = crown ? U : mat3(viewMatrix) * vec3(0.0,1.0,0.0);
    vec3 T = ykUnit(axis - macroN*dot(axis,macroN),R);
    float band = 0.90*ykBand(dot(normalize(T+macroN*0.085),H),crown ? 76.0 : 38.0)
               + 0.24*ykBand(dot(normalize(T-macroN*0.15),H),15.0);
    float az = atan(dot(D,F),dot(D,R)+0.00001);
    if (crown) {
      float arc = dot(D,U) - 0.47 - 0.16*dot(U,H) + 0.055*cos(az*5.0) + 0.05*dot(N,U);
      band = band * 0.6 + 0.88*ykBand(arc,138.0) + 0.29*ykBand(arc,21.0);
    }
    float breakup = crown ? 0.90 + 0.10*cos(26.0*az + 4.0*dot(N,U)) : 1.0;
    float gate = smoothstep(-0.08,0.34,key)*smoothstep(-0.04,0.42,dot(macroN,V));
    vec3 tint = mix(vec3(0.76,0.90,1.0),mat.diffuseColor,0.32);
    shine = tint*ykHair*(band*gate*breakup*(crown ? 0.74 : 0.33)
          + rim*(0.18+0.24*cel)*smoothstep(-0.45,0.20,key));
  } else {
    bool metal = ykKind == 9, silk = ykKind == 8;
    float cel = smoothstep(-0.09,0.19,nl);
    shade = mix(vec3(0.28,0.31,0.43),vec3(1.05,1.04,1.02),cel);
    shade *= 0.79 + 0.32*smoothstep(-0.25,0.95,nl);
    float spec = metal ? 0.56*pow(nh,76.0) : silk ? 0.16*pow(nh,24.0) : 0.046*pow(nh,15.0);
    float clothRim = rim * (metal ? 0.17 : silk ? 0.095 : 0.045);
    shine = ykSheen * mix(vec3(0.82,0.91,1.0),mat.diffuseColor,0.18)
          * (spec + clothRim) * smoothstep(-0.18,0.33,nl);
  }
  vec3 energy = light.color * RECIPROCAL_PI;
  ykDiffuse += energy * shade * mat.diffuseColor;
  ykGlint += energy * shine;
}
#define RE_Direct ykDirect
`;

const compose = /* glsl */`
  // PMX ambient is a constant emission in this loader. Modulate its neutral floor
  // with the painted texture to avoid turning lashes and saturated shadows grey.
  float ykFill = (ykKind == 5 || ykKind == 6) ? 0.48 : (ykKind >= 7 ? 0.72 : 1.0);
  vec3 ykBase = ykDiffuse + ykFill*reflectedLight.indirectDiffuse;
  #ifdef USE_MAP
    ykBase += totalEmissiveRadiance * (0.12 + ykFill*0.59*diffuseColor.rgb);
  #else
    ykBase += totalEmissiveRadiance;
  #endif
  #ifdef USE_MATCAP
    #ifdef MATCAP_BLENDING_MULTIPLY
      ykBase *= matcapColor.rgb;
    #elif defined(MATCAP_BLENDING_ADD)
      float ykGain = ykKind <= 4 ? 0.24 : (ykKind == 9 ? 0.88 : 0.50);
      ykBase += ykGain*matcapColor.rgb;
    #endif
  #endif
  float ykRoom = max(1.30 - max(ykBase.r,max(ykBase.g,ykBase.b)), 0.0);
  float ykPeak = max(ykGlint.r,max(ykGlint.g,ykGlint.b));
  float ykWeight = mix(0.50,1.0,saturate(ykRoom));
  vec3 ykSpec = ykGlint * (ykRoom*ykWeight / max(0.00001,ykPeak*ykWeight + 0.60*ykRoom));
  if (ykKind >= 7) ykBase = mix(ykBase, outgoingLight, 0.16);
  if (ykKind == 3 || ykKind == 4) ykBase = mix(outgoingLight,ykBase,0.68);
  if(ykKind==1){
    float shadow=ykOcclusion(-vViewPosition)*ykShadow;
    vec3 warm=diffuseColor.rgb*vec3(.75,.43,.49);
    ykBase=mix(ykBase,min(ykBase,warm),saturate(shadow*.88));
  }
  ykSpec+=ykIbl*ykReflection(normal,normalize(vViewPosition),diffuseColor.rgb);
  outgoingLight = mix(outgoingLight,ykBase + ykSpec,ykBlend);
  #include <opaque_fragment>
`;

function patch(source) {
  const re = /#define[ \t]+RE_Direct[ \t]+RE_Direct_BlinnPhong/;
  if (!re.test(source) || !source.includes('#include <opaque_fragment>')) {
    throw new Error('Yukiori requires the Phong lighting chunk');
  }
  return source.replace(re, direct).replace('#include <opaque_fragment>', compose);
}

export function applyYukiori(THREE, mesh, options = {}) {
  const anchor = mesh, offset = options.center;
  const shared = {
    ykCenter: { value: new THREE.Vector3() }, ykUp: { value: new THREE.Vector3() },
    ykForward: { value: new THREE.Vector3() },
    ykBlend: { value: options.strength ?? 1 }, ykHair: { value: options.hair ?? 1 },
    ykSheen: { value: options.sheen ?? 1 }
  };
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const roles = mats.map((mat,i) => {
    const role = options.roles?.[i] ?? options.roles?.[mat.name] ?? infer(mat.name);
    if (!kinds.includes(role)) throw new TypeError('Unknown Yukiori role: ' + role);
    return role;
  });
  const plans = new Map();
  mats.forEach((mat,i) => {
    if (roles[i] === 'off' || plans.has(mat)) return;
    if (attached.has(mat)) throw new Error('Yukiori already attached to ' + mat.name);
    plans.set(mat,{ original: mat.fragmentShader, patched: patch(mat.fragmentShader), kind: kinds.indexOf(roles[i]) });
  });
  const passes=makePasses(THREE,mesh,mats,roles,options)
  Object.assign(shared,passes.uniforms)
  for (const [mat,p] of plans) {
    attached.add(mat);
    Object.assign(mat.uniforms,shared,{ ykKind: { value: p.kind } });
    mat.fragmentShader = p.patched.replace('uniform int ykKind;',passes.defines+'uniform int ykKind;');
    mat.needsUpdate = true;
  }
  function update() {
    anchor.updateWorldMatrix(true,false);
    shared.ykCenter.value.copy(offset).applyMatrix4(anchor.matrixWorld);
    shared.ykUp.value.set(0,1,0).transformDirection(anchor.matrixWorld);
    shared.ykForward.value.set(0,0,1).transformDirection(anchor.matrixWorld);
  }
  let disposed=false
  function dispose() {
    if(disposed)return
    disposed=true
    for (const [mat,p] of plans) {
      mat.fragmentShader = p.original;
      for (const key in shared) delete mat.uniforms[key];
      delete mat.uniforms.ykKind;
      mat.needsUpdate = true;
      attached.delete(mat);
    }
    passes.dispose();
    plans.clear();
  }
  update();
  return { update, prepare:passes.prepare, dispose, roles, uniforms: shared };
}
