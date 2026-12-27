// Only UI and local file selection ship on the landing page. No model or remote URLs.
function character(){
  const chip=(group,labels)=>labels.map(([key,label],i)=>
    `<button type="button" data-${group}="${key}" aria-pressed="${i===0}">${label}</button>`).join('')
  const range=(id,label,lo,hi,value,unit)=>`<label class="adjust">
    <span>${label}</span><input type="range" id="${id}" min="${lo}" max="${hi}" value="${value}"><output>${value}${unit}</output></label>`
  const dir=t('选择模型文件夹','Choose model folder','フォルダー選択')
  const files=t('选择 PMX 和贴图','Select PMX & textures','PMX と画像を選択')
  const options=(label,buttons)=>`<div class="strip" role="group" aria-label="${label}">${buttons}</div>`
  return `<section id="character">
    <div class="eyebrow"><i></i> YUKIORI &nbsp; / &nbsp; WEBGL 2</div>
    <h2>${t('把你的角色放进光里','Light your own character','あなたのモデルに光を')}</h2>
    <p>${t('选择解压后的模型文件夹，保留原来的贴图目录。模型与贴图只在此标签页中读取，不会上传。','Choose the extracted model folder with its texture directories intact. Your files stay in this tab and are never uploaded.','展開したモデルのフォルダーを、画像の構成を保ったまま選択します。ファイルはこのタブ内で処理され、アップロードされません。')}</p>
    <div class="showcase" data-sky="0">
      <div class="viewport">
        <div id="screen"></div>
        <div class="backplate" role="button" tabindex="0">
          <svg viewBox="0 0 240 170" aria-hidden="true" fill="none">
            <path d="M120 6 193 44 193 124 120 164 47 124 47 44Z M47 44 120 83 193 44 M120 83V164" stroke="currentColor" stroke-opacity=".52"/>
            <path d="M47 124 120 84 193 124 M120 6V84" stroke="currentColor" stroke-opacity=".55" stroke-dasharray="3 6"/>
            <ellipse cx="120" cy="84" rx="111" ry="36" transform="rotate(-16 120 84)" stroke="currentColor" stroke-opacity=".66"/>
            <circle cx="220" cy="43" r="3.2" fill="currentColor"/>
            <path fill="#d5f5ff" fill-opacity=".08" d="M120 6 193 44 120 83 47 44Z"/>
            <path fill="#90c3ff" fill-opacity=".09" d="M120 164V83L193 44V124Z"/>
            <path stroke="currentColor" stroke-width="3" stroke-linecap="round" d="M120 68V98 M105 83H135"/>
          </svg>
          <strong>${t('打开本地 PMX','Open a local PMX','手元の PMX を開く')}</strong>
          <span>PMX 2.0 / 2.1　·　PNG / JPG / BMP / WebP</span>
        </div>
        <div class="viewlabel"><span id="stageStatus">${t('等待模型','No model','モデル未選択')}</span><span id="stageName"></span></div>
        <div class="viewtips" hidden>${t('拖动旋转 · 方向键微调','Drag to orbit · Arrow keys to adjust','ドラッグで回転 · 矢印キーで微調整')}</div>
      </div>
      <div class="inspector">
        <input hidden type="file" id="pmxFolder" webkitdirectory multiple>
        <input hidden type="file" id="pmxFiles" multiple accept=".pmx,.png,.jpg,.jpeg,.bmp,.webp">
        <div class="pick">
          <button id="pickFolder">${dir}</button><button id="pickFiles">${files}</button>
        </div>
        <select id="pmxModel" hidden aria-label="PMX"></select>
        <p class="status" aria-live="polite" id="modelMessage"></p>
        <fieldset id="rigControls" disabled>
          ${options(t('渲染','Rendering','描画'),chip('shade',[['yukiori','Yukiori'],['phong',t('基础光照','Basic lighting','基本照明')]]))}
          ${options(t('灯光','Light','ライティング'),chip('tone',[[0,t('日光','Daylight','昼')],[1,t('落日','Sunset','夕暮れ')],[2,t('月夜','Moonlight','月夜')]]))}
          ${range('azimuth',t('光向','Light','光の向き'),-180,180,-32,'°')}
          ${range('sizePMX',t('缩放','Zoom','ズーム'),50,220,100,'%')}
          ${range('liftPMX',t('高度','Height','高さ'),-60,60,0,'%')}
          <div class="switches">${[['shadow',t('刘海投影','Bangs','前髪の影')],['ibl',t('环境反射','Reflections','環境反射')],['ink',t('描边','Outline','輪郭')]].map(([k,label])=>`<label><input type="checkbox" checked data-fx="${k}">${label}</label>`).join('')}</div>
          <select id="morphPMX" aria-label="${t('顶点表情','Vertex morph','頂点モーフ')}"></select>
          ${range('weightPMX',t('权重','Weight','強さ'),0,100,100,'%')}
          <div class="camrow">
            ${options(t('取景','Framing','構図'),chip('full',[[0,t('近景','Portrait','近景')],[1,t('全身','Full body','全身')]]))}
            <button id="homePMX">${icon('reset')} ${t('重置','Reset','リセット')}</button>
          </div>
        </fieldset>
        <button id="clearPMX" hidden>${t('卸载模型并释放资源','Unload model','モデルを解放')}</button>
      </div>
    </div>
    <details class="usage"><summary>${t('支持范围与使用说明','Compatibility and controls','対応範囲と操作')}</summary>
    <p>${t('需要 WebGL 2 和浮点渲染目标。单个 PMX 上限 128 MiB、60 万顶点、512 个材质。选择文件时请同时选中贴图，重名贴图请改选文件夹。目录选择器可能显示“上传”，本页不发送文件。','Requires WebGL 2 and floating-point render targets. Limit per PMX is 128 MiB, 600,000 vertices and 512 materials. Include textures when selecting files. Use a folder for duplicate filenames. The browser may say “upload” when granting local access. This page sends no files.','WebGL 2 と浮動小数点レンダーターゲットが必要です。PMX は 128 MiB、60 万頂点、512 材質まで。画像も一緒に選択し、同名画像にはフォルダーを使います。選択時に「アップロード」と出ても、このページはファイルを送信しません。')}</p>
    <p>${t('预览绑定姿态和单个顶点表情。结合骨骼、表情与材质信息推断部位，展示基础贴图、刘海投影、环境反射及屏幕空间效果。贴图按预算缩放，透明最多合成四层。暂不处理球面贴图、专用 Toon、组合表情、骨骼动画、物理或 MME。','Preview the bind pose and one vertex morph. Bone weights, expressions and material data guide shading, fringe shadows and reflections. Textures are resized to a budget. Transparency uses up to four layers. Sphere maps, custom toon ramps, group morphs, skeletal motion, physics and MME are not evaluated.','初期ポーズと単一の頂点モーフを表示します。ボーンの影響度・表情・材質から部位を推定し、前髪の影や環境反射を描きます。画像は縮小される場合があり、半透明は最大4層です。スフィア、独自 Toon、グループモーフ、ボーンアニメーション、物理、MME は非対応です。')}</p>
    </details>
    <div class="studioLinks"><a href="#studio">${t('试试运动曲线','Try motion curves','補間曲線を試す')} ${icon('arrow')}</a><a href="#animate">${t('在 MDA 里制作动画','Animate in MDA','MDA で動画制作')} ${icon('arrow')}</a></div>
  </section>`
}

function initCharacter(){
  const controls=$('#rigControls'), chooser=$('#pmxModel')
  const screen=$('#screen'), box=$('.showcase'), msg=$('#modelMessage'), morph=$('#morphPMX')
  const defaults=()=>({yaw:0,pitch:0,light:-32,zoom:1,lift:0,tone:0,mode:'yukiori',
    shadow:true,ink:true,ibl:true,full:false,weight:1,morph:-1})
  let current=null, asset=null, state=defaults(), frame=0, pointer=null, files=[], models=[]
  const waiting=t('等待模型','No model','モデル未選択')
  const errors={
    webgl:t('请使用支持 WebGL 2 和浮点渲染的浏览器。','WebGL 2 with float rendering is required.','浮動小数点描画対応の WebGL 2 が必要です。'),
    size:t('模型过大，请换一个较小的 PMX。','Try a smaller PMX.','小さな PMX を選択してください。'),
    invalid:t('无法读取此 PMX，请检查版本和文件完整性。','Cannot read this PMX. Check the file and version.','PMX のバージョンとファイルを確認してください。'),
    offline:t('请在官网使用交互预览，本地文件模式无法加载 WebGL 模块。','Open the live site to load the WebGL modules.','WebGL モジュールは公式サイトで読み込めます。')
  }
  const chooseMorph=t('选择顶点表情','Choose vertex morph','頂点モーフを選択')
  morph.add(new Option(chooseMorph,'-1'))
  function release(){
    const previous=current
    current=null
    previous?.abort()
    cancelAnimationFrame(frame)
    frame=0
    pointer=null
    asset?.dispose()
    asset=null
    screen.replaceChildren()
    controls.disabled=true
    morph.replaceChildren(new Option(chooseMorph,'-1'))
    $('.viewtips').hidden=true
    box.classList.remove('ready')
    box.dataset.sky='0'
    $('#stageStatus').textContent=waiting
    $('#stageName').textContent=''
    msg.textContent=''
  }
  function clear(){
    release()
    files=[];models=[]
    chooser.replaceChildren()
    chooser.hidden=$('#clearPMX').hidden=true
    $('#pmxFiles').value=$('#pmxFolder').value=''
  }
  function reject(error){
    release()
    msg.textContent=errors[error.message]||t('渲染未完成，请重新选择文件或检查图形加速。','Rendering failed. Reselect the files or check graphics acceleration.','描画できません。再選択するかグラフィック設定を確認してください。')
  }
  function draw(){
    if(!asset||frame)return
    frame=requestAnimationFrame(()=>{
      frame=0
      try{asset.draw(state)}catch(e){reject(e)}
    })
  }
  const observer=new ResizeObserver(draw)
  observer.observe(screen)
  const sliders=[
    ['azimuth','light',1,'°'],['sizePMX','zoom',100,'%'],
    ['liftPMX','lift',100,'%'],['weightPMX','weight',100,'%']
  ]
  function sync(redraw=true){
    for(const [id,key,ratio,unit] of sliders){
      const el=$('#'+id)
      el.value=Math.round(state[key]*ratio)
      el.nextElementSibling.textContent=el.value+unit
    }
    $('#weightPMX').disabled=state.morph<0
    morph.value=String(state.morph)
    $$('[data-tone]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.tone===state.tone))
    $$('[data-full]').forEach(b=>b.setAttribute('aria-pressed',Boolean(+b.dataset.full)===state.full))
    $$('[data-shade]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.shade===state.mode))
    $$('[data-fx]').forEach(el=>{
      el.disabled=state.mode!=='yukiori'
      el.checked=!el.disabled&&state[el.dataset.fx]
    })
    box.dataset.sky=state.tone
    $('#stageStatus').textContent=state.mode==='yukiori'?'YUKIORI  /  WEBGL 2':'PHONG  /  WEBGL 2'
    if(redraw)draw()
  }
  for(const [id,key,ratio] of sliders){
    const el=$('#'+id)
    el.oninput=()=>{state[key]=+el.value/ratio;sync()}
  }
  $$('[data-fx]').forEach(b=>b.onchange=()=>{state[b.dataset.fx]=b.checked;sync()})
  $$('[data-shade]').forEach(b=>b.onclick=()=>{state.mode=b.dataset.shade;sync()})
  $$('[data-tone]').forEach(b=>b.onclick=()=>{state.tone=+b.dataset.tone;sync()})
  $$('[data-full]').forEach(b=>b.onclick=()=>{
    state.full=!!+b.dataset.full
    state.lift=0;state.zoom=1;sync()
  })
  $('#homePMX').onclick=()=>{state=defaults();sync()}
  morph.onchange=()=>{state.morph=+morph.value;sync()}
  function orbit(dx,dy){
    state.yaw=(state.yaw-dx)%(Math.PI*2)
    state.pitch=clamp(state.pitch+dy,-1.23,1.23)
    draw()
  }
  function attach(canvas){
    canvas.tabIndex=0
    canvas.setAttribute('aria-label',t('角色视口，方向键旋转','Character viewport. Arrow keys to orbit.','キャラクター表示、矢印キーで回転'))
    canvas.onpointerdown=e=>{
      if(!e.isPrimary)return
      pointer=e
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove=e=>{
      if(!pointer||pointer.pointerId!==e.pointerId)return
      orbit((e.clientX-pointer.clientX)*5/canvas.clientWidth,(e.clientY-pointer.clientY)*3/canvas.clientHeight)
      pointer=e
    }
    canvas.onlostpointercapture=()=>{pointer=null}
    canvas.onkeydown=e=>{
      const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
      if(delta){e.preventDefault();orbit(delta[0]*.09,delta[1]*.07)}
    }
  }
  async function load(){
    release()
    const token=current=new AbortController()
    const file=models[+chooser.value]
    const canvas=document.createElement('canvas')
    screen.replaceChildren(canvas)
    msg.textContent=t('正在本地读取模型和贴图…','Reading local files…','ローカルで読み込み中…')
    $('#clearPMX').hidden=false
    canvas.addEventListener('webglcontextlost',()=>{if(token===current)reject(Error('webgl'))},{once:true})
    try{
      if(location.protocol==='file:')throw Error('offline')
      const mod=await import('./stage/viewer.js')
      if(token!==current)return
      const next=await mod.mount(canvas,file,files,token.signal)
      if(token!==current){next.dispose();return}
      asset=next
      state=defaults()
      asset.draw(state)
      attach(canvas)
      controls.disabled=false
      morph.replaceChildren(new Option(asset.names.length?chooseMorph:t('无顶点表情','No vertex morphs','頂点モーフなし'),'-1'))
      asset.names.forEach((name,i)=>morph.add(new Option(name,String(i))))
      morph.disabled=!asset.names.length
      box.classList.add('ready')
      $('.viewtips').hidden=false
      $('#stageName').textContent=asset.title
      const n=asset.missing.length
      msg.textContent=t('已载入贴图 ','Textures loaded · ','読み込んだ画像 ')+asset.textures+
        (n?' · '+t('未能加载 ','Unavailable ','未読込 ')+n+' · '+asset.missing.slice(0,2).map(f=>f.split(/[\\/]/).pop().slice(0,65)).join(', '):'')
      sync(false)
    }catch(e){if(token===current)reject(e)}
  }
  function select(e){
    const picked=Array.from(e.target.files)
    e.target.value=''
    if(!picked.length)return
    clear()
    files=picked.filter(f=>/\.(pmx|png|bmp|webp|jpe?g)$/i.test(f.name))
    models=files.filter(f=>/\.pmx$/i.test(f.name))
    if(!models.length){
      files=[]
      msg.textContent=t('没有找到 PMX，请先解压模型。','No PMX found. Extract the model first.','PMX がありません。先に展開してください。')
      return
    }
    models.forEach((f,i)=>chooser.add(new Option(f.webkitRelativePath||f.name,String(i))))
    chooser.hidden=models.length<2
    load()
  }
  chooser.onchange=load
  $('#pmxFiles').onchange=$('#pmxFolder').onchange=select
  $('#pickFolder').hidden=!('webkitdirectory' in $('#pmxFolder'))
  const opener=$('.backplate')
  opener.onclick=()=>$('#pmxFiles').click()
  opener.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();opener.click()}
  }
  $('#pickFolder').onclick=()=>$('#pmxFolder').click()
  $('#pickFiles').onclick=()=>$('#pmxFiles').click()
  $('#clearPMX').onclick=clear
  return ()=>{observer.disconnect();clear()}
}
