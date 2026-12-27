const sim = { f: 5.5, clip: 'A' }
function lab() {
  return `<section id="lab">
    <div class="labcopy">
      <div class="eyebrow"><i></i> MOTION LAB &nbsp; / &nbsp; H03</div>
      <h2>${t('同帧切换动作', 'One frame, two clips', '同一フレームで切替')}</h2>
      <p>${t('拖动时间轴，或在第 5.5 帧直接切换到 B。A 在第 4 帧结束，宿主时钟继续向前。B 会从第几帧接上？', 'Scrub the timeline or switch to B at frame 5.5. A ends at frame 4, but the host clock keeps going. Where does B pick up?', 'タイムラインを動かすか、5.5 フレームで B に切り替えてください。A は 4 で終わり、時計は進みます。B はどこから始まるでしょうか。')}</p>
      <a href="#api/h03" class="textlink">${t('查看 C# 示例', 'Read the C# example', 'C# の実例を見る')} ${icon('arrow')}</a>
      <p class="note">${t('浏览器示意 · 按 Cpu.cs 的期望值绘制根骨位移，仅作慢放讲解。未运行引擎或物理模拟。', 'Illustration · Slow playback of expected root translations from Cpu.cs. No engine or physics simulation runs here.', '模式図 · Cpu.cs の期待値を使ったルート移動のスロー再生です。エンジンや物理演算は実行しません。')}</p>
    </div>
    <div class="console">
      <div class="bar"><div class="clips"><button data-clip="A">A.vmd</button><button data-clip="B">B.vmd</button></div><output id="frame"></output></div>
      <svg viewBox="0 0 450 236" class="plot" aria-hidden="true">
        <defs><pattern id="grid" width="21" height="21" x="63" y="11" patternUnits="userSpaceOnUse"><path d="M0 21V0H21" stroke="currentColor" opacity=".24" fill="none"/></pattern></defs>
        <path fill="url(#grid)" d="M21 11h252v210H21z"/>
        <path d="M63 21v179h184" stroke="currentColor" fill="none" opacity=".58"/>
        <path id="track" stroke="currentColor" stroke-dasharray="4 4" fill="none"/>
        <text x="42" y="32">Y</text><text x="250" y="216">X</text><text x="43" y="216">0</text>
        <g id="bone" stroke="currentColor"><circle r="15" fill="currentColor" opacity=".15"/>
          <path d="M0 0l-7 -12 7 -29 7 29Z" fill="currentColor" fill-opacity=".55"/>
          <circle r="5" fill="currentColor"/><circle cy="-41" r="2" fill="currentColor"/></g>
        <text x="294" y="64">LocalFrame</text><text x="294" y="96" class="val" id="local"></text>
        <text x="294" y="144">Root (X, Y)</text><text x="294" y="176" class="val" id="xy"></text>
      </svg>
      <div class="transport"><button id="play"></button><div><input type="range" min="0" max="9" step="0.1" aria-label="SourceFrame">
      <div class="ticks">${Array.from({ length: 10 }, (_, i) => `<span>${i}</span>`).join('')}</div></div>
      <button id="reset" aria-label="${t('还原示例', 'Restore example', '例をリセット')}">${icon('reset')}</button></div>
    </div></section>`
}
function initLab() {
  const slider = $('#lab input'),
    btn = $('#play')
  let id = 0,
    start
  function paint() {
    const a = sim.clip === 'A',
      f = sim.f,
      l = Math.min(f, a ? 4 : 8),
      x = a ? 2 * l : 0,
      y = a ? 0 : l
    $('#frame').textContent = 'SourceFrame  ' + f.toFixed(1)
    $('#local').textContent = l.toFixed(1) + ' / ' + (a ? 4 : 8)
    $('#xy').textContent = x.toFixed(1) + ', ' + y.toFixed(1)
    $('#bone').setAttribute('transform', `translate(${63 + x * 21} ${200 - y * 21})`)
    $('#track').setAttribute('d', a ? 'M63 200h168' : 'M63 200V32')
    $$('[data-clip]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.clip === sim.clip))
    slider.value = f
  }
  function control() {
    btn.innerHTML = icon(id ? 'pause' : 'play')
    btn.ariaLabel = id ? t('暂停', 'Pause', '一時停止') : t('播放', 'Play', '再生')
  }
  function stop() {
    cancelAnimationFrame(id)
    id = 0
    control()
  }
  function next(now) {
    sim.f = clamp(Math.round((now - start) / 60) / 10, 0, 9)
    paint()
    if (sim.f >= 9) stop()
    else id = requestAnimationFrame(next)
  }
  btn.onclick = () => {
    if (id) return stop()
    start = performance.now() - (sim.f === 9 ? 0 : sim.f * 600)
    id = requestAnimationFrame(next)
    control()
  }
  slider.oninput = () => {
    stop()
    sim.f = Number(slider.value)
    paint()
  }
  $('#reset').onclick = () => {
    stop()
    sim.f = 5.5
    sim.clip = 'A'
    paint()
  }
  $$('[data-clip]').forEach(
    (b) =>
      (b.onclick = () => {
        stop()
        sim.clip = b.dataset.clip
        paint()
      }),
  )
  control()
  paint()
  return stop
}
