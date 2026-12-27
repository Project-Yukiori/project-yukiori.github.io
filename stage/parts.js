// SPDX-License-Identifier: MPL-2.0
// Model-local import analysis. Never retain the vertex evidence or input buffer in the viewer.
const head = 1, eye = 2, hair = 3, torso = 4, foot = 5, limb = 6
const accessory = /[髪髮发](?:环|環|結|结|繩|绳|輪|圈|箍|带|帶)|飾|饰|髪留|髪止|眼鏡|眼镜|眼帯|眼罩|accessor|ornament|jewel|glasses|goggle|hair[ _-]?(?:pin|band|clip|tie|bow|ring)|髪輪|发夹|髮夾/i
const strands = /[髪髮]|头发|頭發|[前后後側侧]发|刘海|瀏海|辫|辮|馬尾|马尾|ツインテ|(?:^|[^a-z])(?:(?:long|short|back|front|side)?hair|ponytail|twin.?tail|bangs?|fringe|braid)(?![a-z])/i
const brow = /眉|睫|まつ|アイライン|目影|眼影|eyelash|eyebrow|brow|liner/i
const ocular = /whiteeyes|白目|眼白|眼睛|瞳|虹彩|目光|ハイライト|(?:^|[^a-z])(?:eye[s]?|iris|pupil|sclera)(?![a-z])|^目\d*$/i
const socket = /eye[ _-]?socket|眼窩|眼窝/i
const mouth = /口内|口腔|口唇|歯|牙齿|牙齒|舌|^(?:口|齒|齿|唇)|mouth|tongue|teeth/i
const face = /[顔颜顏脸臉]|^面\d*$|(?:^|[^a-z])(?:face|head)(?![a-z])/i
const skin = /肌|身体|身體|皮肤|皮膚|^(?:體|体|軀|躯|腿|裸足|足)\d*$|(?:^|[^a-z])(?:skin|body)(?![a-z])/i
const mask = /mask|面具|面罩|口罩|マスク/i
const front = /前[发髮髪]|刘海|瀏海|front.?hair|bangs?|fringe/i
const compact = s => (s || '').slice(0,160).normalize('NFKC')

export function boneGroup(label) {
  const s=compact(label)
  if(/^(頭|头|head)$/i.test(s))return head
  if(/^(?:[左右両双]?[目眼](?:先)?|(?:left|right)?[ _.-]?eye(?:[ _.-]?[lr])?)$/i.test(s))return eye
  if((strands.test(s)||/(?:^|[^a-z])[lr]?hair[flrb]{0,3}(?:[_.0-9-]|$)/i.test(s)) && !accessory.test(s))return hair
  if(/足首|つま先|脚踝|脚趾|ankle|toe|foot/i.test(s))return foot
  if(/半身|腰|首|胸|spine|neck|chest|torso|hips/i.test(s))return torso
  if(/腕|脚|足|ひざ|手|指|肩|肘|leg|arm|knee|finger|thumb|hand/i.test(s))return limb
  return 0
}

function garment(name) {
  if(/metal|buckle|搭扣|金属|金屬|金具|鐵|铁|belt|戒指/i.test(name))return 'metal'
  if(/tie|cloth2|shoes|silk|ネクタイ|靴|鞋|袖|リボン|ribbon|紗|纱|袜|襪/i.test(name))return 'silk'
  if(/cloth|skirt|pants|スカート|服|裙|dress|衣|裤|褲|外套|手套/i.test(name))return 'cloth'
  return 'off'
}

// Fallback for meshes without PMX data. Avoid substrings like chair, surface and eyeglass.
export function infer(label) {
  const name=compact(label)
  const fabric=garment(name)
  if(accessory.test(name)||mask.test(name)||fabric!=='off')return fabric
  if(brow.test(name)||mouth.test(name))return 'ink'
  if(ocular.test(name))return 'eye'
  if(face.test(name))return 'face'
  if(skin.test(name))return 'skin'
  if(/longhair|ponytail|braid|twin.?tail|ツインテ|马尾|馬尾|辫|辮/i.test(name))return 'tail'
  if(strands.test(name))return 'hair'
  return garment(name)
}

function classify(material, evidence) {
  const name=compact(material.name)
  const texture=compact(material.texture?.slice(-160).split(/[\\/]/).pop())
  const {vertices,weights,blink,speech,nearEyes}=evidence
  const [unknown,h,e,strand,body,feet,arms]=weights
  const named=infer(name)
  const region=feet>.5||(feet>0&&evidence.low>.5)?'foot':body+arms+feet>.5?'body':e>.5?'eye':h>.5?'head':'mixed'
  const result=(role,reason)=>({role,reason,region,evidence})
  if(!vertices)return result('off','empty')
  if(material.alpha<=.003)return result('off','hidden')
  const eyeZone=nearEyes===null || nearEyes>=.5
  const animated=n=>n>=Math.ceil(vertices*.01)
  const movesMouth=animated(speech), movesEyes=animated(blink)
  const headBound=h>.5

  // Rigid ornaments and cloth can be skinned entirely to the same chain as the fringe.
  if(accessory.test(name))return result(garment(name),'accessory')
  if(strand>0 && garment(name)!=='off')return result(named,'shared-hair-chain')
  if(headBound && eyeZone && socket.test(name))return result('face','socket-skin')
  if(headBound && movesEyes && eyeZone && brow.test(name))return result('ink','brow-layer')
  // A narrow strip moving almost entirely with the eyelids can share mouth offsets.
  const eyeLayer=blink>vertices/2 && speech<blink/2
  if(headBound && eyeZone && eyeLayer)return result(ocular.test(name)?'eye':'ink','lid-coverage')
  if(headBound && movesMouth && movesEyes && eyeZone && !mask.test(name))
    return result('face','head-mouth-blink')
  if(e>.5)return eyeZone && !movesMouth ? result('eye','eye-weight') : result('off','eye-conflict')
  if(mask.test(name))return result('off','mask-ambiguous')
  if(headBound && movesEyes && !movesMouth && eyeZone)
    return result(ocular.test(name)&&!brow.test(name)?'eye':'ink','blink-layer')
  if((headBound || (mouth.test(name)&&nearEyes>=.5)) && movesMouth && !movesEyes)return result('ink','mouth-layer')
  if(body+arms+feet>.5){
    if(named==='skin'||(!name&&skin.test(texture)))return result('skin','body-weight')
    return result(garment(name),named==='off'?'body-unresolved':'body-material')
  }
  const hairHint=strands.test(texture)&&!accessory.test(texture)
  if(named==='tail' && evidence.descending && h+strand>0 && !movesMouth && !movesEyes)
    return result('tail','head-to-back')
  if(named==='tail' && hairHint && h+strand>0 && !movesMouth && !movesEyes)
    return result('tail','tail-texture-binding')
  if((strand>.5 && nearEyes!==0) || (h+strand>.5 && (named==='hair'||named==='tail'||name==='发'||(hairHint&&named==='off'))))
    return result(named==='tail'?'tail':'hair','hair-binding')
  if(headBound && eyeZone && (brow.test(name)||mouth.test(name)))return result('ink','facial-detail')
  if(headBound && eyeZone && ocular.test(name))return result('eye','eye-detail')
  if(headBound && eyeZone && named==='face')return result('face','static-head')
  if(named==='skin' && unknown<.5)return result('skin','skin-binding')
  if(evidence.invalid)return result('off','invalid-weights')
  return result(garment(name),'inconclusive')
}

function motion(morph) {
  const s=compact(morph.name)
  if(/^(まばたき|瞬き|blink|wink|眨眼|闭眼|閉眼|ウィンク|ウインク)/i.test(s))return 1
  if(/^(あ|い|う|え|お|ワ|口角上げ|口角下げ|[aiueo]|mouth[ _-]?open|口開け)\d*$/i.test(s))return 2
  return 0
}

// Each morph offset is visited once. Count distinct moving vertices even for repeated expressions.
export function analyze(model,readWeights) {
  const {position,faces,materials,morphs,anchors}=model
  const n=position.length/3
  const moves=new Uint8Array(n), displacement=new Float32Array(n), seen=new Uint16Array(n)
  let extent=0
  for(let k=0;k<position.length;k++)
    extent=Math.max(extent,Math.abs(position[k]-position[k%3]))
  // Ignore sub-ULP motion at model scale, independently of export units.
  const floor=extent*2**-23
  for(const morph of morphs){
    const bit=motion(morph)
    if(!bit)continue
    const {ids,offsets}=morph
    for(let j=0;j<ids.length;j++){
      const k=j*3, v=ids[j]
      const length=Math.hypot(offsets[k],offsets[k+1],offsets[k+2])
      if(length>floor){
        moves[v]|=bit
        displacement[v]=Math.max(displacement[v],length)
      }
    }
  }
  const find=(...keys)=>keys.map(k=>anchors.get(k)).find(Boolean)
  const ankle=find('左足首','右足首','左足首d','右足首d','ankle.l','ankle.r')
  const crown=find('頭','头','head')
  const lowLimit=ankle&&crown&&crown[1]>ankle[1]?ankle[1]+(crown[1]-ankle[1])*.15:null
  const left=find('左目','左眼','eye.l','left eye'), right=find('右目','右眼','eye.r','right eye')
  const eyes=left&&right?left.map((x,k)=>(x+right[k])/2):null
  const span=eyes?Math.hypot(...left.map((x,k)=>x-right[k])):0
  return materials.map((material,index)=>{
    const weights=Array(7).fill(0)
    let top=-Infinity,bottom=Infinity
    let vertices=0,blink=0,speech=0,near=0,low=0,maxMotion=0,invalid=0
    for(let i=material.first;i<material.first+material.size;i++){
      const v=faces[i]
      if(seen[v]===index+1)continue
      seen[v]=index+1
      vertices++
      top=Math.max(top,position[v*3+1])
      bottom=Math.min(bottom,position[v*3+1])
      if(!readWeights(v,weights))invalid++
      if(moves[v]&1)blink++
      if(moves[v]&2)speech++
      maxMotion=Math.max(maxMotion,displacement[v])
      if(lowLimit!==null && position[v*3+1]<=lowLimit)low++
      if(span>0 && Math.abs(position[v*3]-eyes[0])<=2*span &&
          Math.abs(position[v*3+1]-eyes[1])<=2*span && Math.abs(position[v*3+2]-eyes[2])<=2*span)near++
    }
    if(vertices)for(let k=0;k<weights.length;k++)weights[k]/=vertices
    return classify(material,{vertices,weights,blink,speech,maxMotion,invalid,floor,
      descending:span>0 && top>=eyes[1]-span && top-bottom>2*span,
      low:lowLimit!==null&&vertices?low/vertices:null,
      nearEyes:span>0&&vertices?near/vertices:null})
  })
}

export function fringeIndices(materials,roles) {
  const hair=[]
  for(let i=0;i<materials.length;i++)if(roles[i]==='hair')hair.push(i)
  const bangs=hair.filter(i=>front.test(compact(materials[i].name)))
  return bangs.length?bangs:hair
}
