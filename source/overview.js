// Same clock, two input conventions. The example is intentionally deterministic.
function creatorLink(){
  return external(t('用 MDA 做第一段动画','Make an animation in MDA','MDA で最初のアニメーションを作る'), sourcePage('docs/guide/first-animation.md'))
}
let drive = 'timeline'
function overview(){
  return `<section class="drivers">
    <div class="trace">
      <div class="ruler"><span>SourceFrame</span><output id="readout"></output></div>
      <svg viewBox="0 0 520 156" aria-hidden="true">
        <defs>
          <linearGradient id="stroke"><stop stop-color="var(--blue)"/><stop offset="1" stop-color="var(--key)"/></linearGradient>
          <pattern id="division" width="46" height="156" patternUnits="userSpaceOnUse" x="30"><path d="M.5 22v108" stroke="var(--line)"/></pattern>
        </defs>
        <rect x="30" y="12" width="461" height="126" fill="url(#division)"/>
        <path d="M30 128H490 M30 78H490 M30 28H490" stroke="var(--line)"/>
        <path d="M30 128L398 28H490" stroke="url(#stroke)" stroke-width="2.5" fill="none"/>
        <g fill="var(--muted)" text-anchor="middle" font-family="monospace" font-size="13">${[0,2,4,6,8,10].map(x=>`<text x="${30+x*46}" y="151">${x}</text>`).join('')}</g>
        <g id="needle"><path d="M0 10V130" stroke="var(--blue)" stroke-dasharray="3 4"/><circle r="6" id="cursorY" fill="var(--blue)" stroke="var(--raised)" stroke-width="2"/></g>
      </svg>
      <div class="command"><code id="example"></code><button id="step"></button></div>
      <p>${t('演示 B.vmd 的根骨 Y 坐标，按每秒 30 帧换算。','Root Y of B.vmd, illustrated at 30 frames per second.','B.vmd のルート Y 座標を毎秒 30 フレームで換算した例です。')}</p>
    </div>
    <div class="explain"><div class="eyebrow"><i></i> PLAYBACK</div>
    <h2>${t('一个角色，两种驱动','One character, two ways to drive it','キャラクターの動かし方')}</h2>
    <div class="modes"><button data-mode="timeline">${t('时间轴','Timeline','タイムライン')}</button><button data-mode="realtime">${t('实时','Real time','リアルタイム')}</button></div>
    <p id="description"></p><a class="textlink" href="#api/time">${t('查看时钟接口','Explore the clock API','時間制御 API を見る')} ${icon('arrow')}</a></div>
  </section>
  <section class="routes"><div class="eyebrow"><i></i> PROJECT YUKIORI</div>
  <h2>${t('从这里开始','Find your starting point','ここから始める')}</h2>
  <div>${[
    [t('制作动画','Animate in MDA','アニメーション制作'),t('从导入模型到导出第一段视频。','Load a model and export your first video.','モデルを読み込み、動画として書き出します。'),sourcePage('docs/guide/first-animation.md')],
    [t('接入角色','Integrate a character','キャラクターを組み込む'),t('用 C# 读取姿态，无需启动编辑器。','Read a pose in C# without opening an editor.','エディターを使わず C# でポーズを取得します。'),'#start'],
    [t('编写插件','Write a plugin','プラグイン開発'),t('为 MDA 添加面板、导出功能或画风。','Add a panel, an export hook or a rendering style.','MDA にパネルや出力機能、描画スタイルを追加します。'),sourcePage('docs/development/plugins.md')]
  ].map(([h,d,link],i)=>`<a href="${link}" ${link.startsWith('https')?'target="_blank" rel="noopener noreferrer"':''}><small>0${i+1}</small><strong>${h} ${icon(i===1?'arrow':'out')}</strong><span>${d}</span></a>`).join('')}</div></section>`
}
function initOverview(){
  let f=2.5
  function reflect(){
    const live=drive==='realtime'
    $$('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===drive)))
    $('#description').textContent=live
      ? t('传入经过的秒数，让角色从当前姿态继续运动。试着推进 0.1 秒，时钟就会向前走 3 帧。','Pass elapsed seconds to continue from the current pose. A 0.1 second step advances the clock by three frames.','経過秒数を渡して現在のポーズから動かします。0.1 秒進めると、時計は 3 フレーム進みます。')
      : t('直接指定想看的帧。试着在第 2.5 帧和第 5.5 帧之间跳转，比较两个时刻的根骨位置。','Choose a frame directly. Jump between 2.5 and 5.5 to compare the two root positions.','フレームを直接指定します。2.5 と 5.5 を行き来してルートの位置を比べてみましょう。')
    const past=f>=8.5
    const target=live?(past?2.5:f+3):(f===2.5?5.5:2.5)
    $('#example').textContent=live&&!past?'host.Advance(0.1);':'host.SampleAt('+target+');'
    $('#step').textContent=live?(past?t('复位','Reset','リセット'):'+ 0.1 s'):t('跳至 ','Go to ','移動 ')+target
    $('#readout').textContent=f.toFixed(1)+'  /  Y = '+Math.min(f,8).toFixed(1)
    $('#needle').setAttribute('transform','translate('+(30+46*f)+' 0)')
    $('#cursorY').setAttribute('cy',128-12.5*Math.min(f,8))
    $('#step').onclick=()=>{f=target;reflect()}
  }
  $$('[data-mode]').forEach(b=>b.onclick=()=>{drive=b.dataset.mode;f=2.5;reflect()})
  reflect()
}
