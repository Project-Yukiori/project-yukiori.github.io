// The cubic timing curve maps elapsed time to distance along the arc.
const curves = [[.33,.33,.67,.67],[.42,0,.58,1],[.16,.8,.3,1],[.7,0,.84,.2]]
const motion = { frame: 18, preset: 1, points: curves[1].slice() }
function cubic(t, a, b) {
  return 3*(1-t)**2*t*a + 3*(1-t)*t*t*b + t**3
}
function position(time) {
  if (time <= 0 || time >= 1) return time
  const [x1,y1,x2,y2] = motion.points
  let lo=0, hi=1
  for(let i=0; i<24; i++){
    const mid=(lo+hi)/2
    if(cubic(mid,x1,x2)<time) lo=mid
    else hi=mid
  }
  return cubic((lo+hi)/2,y1,y2)
}
function studio(){
  const labels = [
    t('匀速','Linear','等速'), t('缓入缓出','Ease in/out','緩急'),
    t('先快后慢','Ease out','減速'), t('先慢后快','Ease in','加速')
  ]
  return `<section id="studio">
    <div class="eyebrow"><i></i> MOTION STUDIO</div>
    <h2>${t('同样两秒，动起来有什么不同？','Two seconds. Four ways to move.','同じ2秒、動きはどう変わる？')}</h2>
    <p>${t('拖动曲线上的两个控制点，或选择预设。实心雪花跟着曲线走，虚线圆环始终匀速。','Drag either handle or try a preset. The snowflake follows your curve. The dashed ring moves at a constant rate.','ハンドルをドラッグするかプリセットを選びます。雪の結晶は曲線に従い、破線の円は等速で進みます。')}</p>
    <div class="bench">
      <div class="preview">
        <div class="meter"><span>${t('运动预览','Motion preview','動きのプレビュー')}</span><output id="progress"></output></div>
        <svg viewBox="0 0 620 245" aria-hidden="true" class="view">
          <defs>
            <linearGradient id="tail"><stop stop-color="var(--key)" stop-opacity=".35"/><stop offset=".64" stop-color="var(--blue)"/><stop offset="1" stop-color="var(--str)"/></linearGradient>
            <path id="arc" d="M58 171C160 171 181 64 310 64S460 171 562 171"/>
          </defs>
          <use href="#arc" stroke="var(--muted)" stroke-width="1.6" stroke-dasharray="3 6" fill="none"/>
          <use id="travel" href="#arc" fill="none" stroke="url(#tail)" stroke-width="3" stroke-linecap="round"/>
          <g id="marks" fill="var(--blue)">${Array.from({length:11},()=>'<circle r="3"/>').join('')}</g>
          <circle id="pace" r="40" fill="none" stroke="var(--key)" stroke-width="2" stroke-dasharray="5 5"/>
          <g id="traveler"><circle r="36" fill="#4189de" opacity=".16"/><image href="${flake}" x="-35" y="-35" width="70" height="70"/></g>
        </svg>
        <div class="transport">
          <button id="runStudio"></button>
          <div><input id="scrub" type="range" min="0" max="60" step="1" aria-label="${t('预览帧','Preview frame','プレビューフレーム')}"/>
          <div class="ticks"><span>0</span><span>15</span><span>30</span><span>45</span><span>60</span></div></div>
          <button id="restore" aria-label="${t('重置曲线和帧','Restore curve and frame','曲線とフレームを戻す')}">${icon('reset')}</button>
        </div>
      </div>
      <div class="curve">
        <div class="presets">${labels.map((s,i)=>`<button data-curve="${i}">${s}</button>`).join('')}</div>
        <svg viewBox="0 0 320 180" id="curve">
          <path d="M25 18H295V162H25Z M25 54H295M25 90H295M25 126H295M92.5 18V162M160 18V162M227.5 18V162" stroke="var(--line)" fill="none"/>
          <path d="M25 162L295 18" stroke="var(--muted)" stroke-dasharray="4 5"/>
          <path id="tangents" stroke="var(--key)" fill="none" stroke-width="1.6"/>
          <path id="spline" stroke="var(--blue)" fill="none" stroke-width="2.8"/>
          <path id="elapsed" fill="none" stroke="var(--muted)" stroke-dasharray="2 3"/>
          <circle id="samplePoint" r="4.5" fill="var(--str)"/>
          ${[0,2].map(i=>`<g class="handle" data-axis="${i}" tabindex="0" role="button" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"><circle r="17" fill="transparent"/><circle r="7" fill="var(--raised)" stroke="var(--key)" stroke-width="3"/></g>`).join('')}
        </svg>
        <output id="coords"></output>
      </div>
    </div>
    <div class="studioLinks"><a href="#animate/pose">${t('试做抬手动作','Animate a wave','手を上げる動作を作る')} ${icon('arrow')}</a>
    <a href="#lab">${t('切换动作','Switch clips','モーション切替')} ${icon('arrow')}</a><a href="#drivers">${t('比较两种驱动','Compare clocks','時間制御を比較')} ${icon('arrow')}</a></div>
  </section>`
}
function initStudio(){
  const svg=$('#curve'), arc=$('#arc'), length=arc.getTotalLength()
  const slider=$('#scrub'), run=$('#runStudio')
  let raf=0, started, active
  const at=f=>arc.getPointAtLength(length*f)
  const dot=(node,x,y)=>{node.setAttribute('cx',x);node.setAttribute('cy',y)}
  $$('#marks circle').forEach((node,i)=>{const p=at(i/10);dot(node,p.x,p.y)})
  function frame(){
    const f=motion.frame/60, value=position(f), point=at(value), clock=at(f)
    slider.value=motion.frame
    $('#progress').textContent=`${String(motion.frame).padStart(2,'0')} / 60 f   ·   ${(motion.frame/30).toFixed(2)} s   ·   ${Math.round(value*100)}%`
    $('#travel').setAttribute('stroke-dasharray',`${value*length} ${length+1}`)
    $('#traveler').setAttribute('transform',`translate(${point.x} ${point.y}) rotate(${value*180})`)
    dot($('#pace'),clock.x,clock.y)
    dot($('#samplePoint'),25+270*f,162-144*value)
    $('#elapsed').setAttribute('d',`M${25+270*f} 162V${162-144*value}H25`)
  }
  function draw(){
    const p=motion.points
    const coords=i=>`${25+270*p[i]} ${162-144*p[i+1]}`
    $('#spline').setAttribute('d',`M25 162C${coords(0)} ${coords(2)} 295 18`)
    $('#tangents').setAttribute('d',`M25 162L${coords(0)} M295 18L${coords(2)}`)
    $('#coords').textContent='cubic-bezier('+p.map(v=>v.toFixed(2)).join(', ')+')'
    $$('.handle').forEach(h=>{
      const i=+h.dataset.axis
      h.setAttribute('transform','translate('+coords(i)+')')
      h.setAttribute('aria-label',t('方向键调整控制点','Arrow keys to edit point','矢印キーで制御点を調整')+' '+(1+i/2)+' · '+p[i]+', '+p[i+1])
    })
    $$('[data-curve]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.curve===motion.preset))
    frame()
  }
  function change(i,x,y){
    motion.points[i]=Math.round(100*clamp(x,0,1))/100
    motion.points[i+1]=Math.round(100*clamp(y,0,1))/100
    motion.preset=-1
    draw()
  }
  function move(e){
    if(!active || active.pointer!==e.pointerId)return
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    change(active.axis,(p.x-25)/270,(162-p.y)/144)
  }
  $$('.handle').forEach(h=>{
    const i=+h.dataset.axis
    h.onpointerdown=e=>{
      if(!e.isPrimary)return
      h.setPointerCapture(e.pointerId)
      active={pointer:e.pointerId,axis:i}
    }
    h.onpointermove=move
    h.onlostpointercapture=()=>active=null
    h.onkeydown=e=>{
      const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
      if(!d)return
      e.preventDefault()
      const k=e.shiftKey ? .1 : .01
      change(i,motion.points[i]+k*d[0],motion.points[i+1]+k*d[1])
    }
  })
  function button(){
    run.innerHTML=icon(raf?'pause':'play')
    run.ariaLabel=raf?t('暂停','Pause','一時停止'):t('播放','Play','再生')
  }
  function stop(){cancelAnimationFrame(raf);raf=0;button()}
  function tick(now){
    motion.frame=clamp(Math.round((now-started)*.03),0,60)
    frame()
    if(motion.frame===60)stop()
    else raf=requestAnimationFrame(tick)
  }
  run.onclick=()=>{
    if(raf)return stop()
    started=performance.now()-(motion.frame===60?0:motion.frame)*1000/30
    raf=requestAnimationFrame(tick)
    button()
  }
  slider.oninput=()=>{stop();motion.frame=+slider.value;frame()}
  $$('[data-curve]').forEach(b=>b.onclick=()=>{
    motion.preset=+b.dataset.curve
    motion.points=curves[motion.preset].slice()
    draw()
  })
  $('#restore').onclick=()=>{stop();Object.assign(motion,{frame:18,preset:1,points:curves[1].slice()});draw()}
  draw()
  button()
  return stop
}
