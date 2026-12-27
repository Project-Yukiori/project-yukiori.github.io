function handbook(){
  const animate={
    slug:'animate',name:t('第一段角色动画','Your first animation','最初のアニメーション'),
    intro:t('用 MDA 做一次抬手练习。准备一个有权使用的 PMX 或 PMD 模型，保留原来的贴图目录。有配套 VMD 也可以直接用。','Animate a raised hand in MDA. Start with a PMX or PMD model you have permission to use. Keep its texture folders intact. A matching VMD is optional.','MDA で手を上げる動作を作ります。使用許可のある PMX または PMD を用意し、テクスチャのフォルダー構成を保ちます。対応する VMD も使えます。'),
    sections:[
      ['workspace',t('选择工作空间','Open a workspace','作業環境を選ぶ'),
        t('本教程使用 Windows x64 主线源码版 Mda.App.exe。预发行版 v0.7.1-dev 的程序名是 Mmd.Modern.App.exe，菜单和插件版本会有不同。','Use the Windows x64 source build, Mda.App.exe. The v0.7.1-dev preview uses Mmd.Modern.App.exe and has different menus and plugin support.','Windows x64 のソースビルド版 Mda.App.exe を使います。先行版 v0.7.1-dev の Mmd.Modern.App.exe ではメニューやプラグインの仕様が異なります。'),
        t('启动时选择现代渲染引擎，确认后切到动画。用文件 → 导入模型，或把模型拖进窗口，用途选角色。模型应同时出现在大纲和视口里。','Choose Modern at startup and enter Animation. Drag the model into the window or use File → Import Model. Choose Character and check both the outline and the viewport.','起動時に Modern を選び、アニメーションに切り替えます。モデルをウィンドウにドロップし、用途をキャラクターに設定します。アウトラインとビューポートの両方を確認します。')],
      ['camera',t('把取景记到相机轨','Record the shot','カメラに構図を記録'),
        t('在视口空白处左拖旋转，右拖或中键拖动平移，滚轮缩放。找不到模型时，在大纲选中角色，右击视口空白处，对焦选中模型或骨骼。','Drag empty space to orbit. Drag with the right or middle button to pan and scroll to zoom. To recover a lost subject, select it in the outline and use the viewport context menu to focus it.','余白を左ドラッグで回転、右または中ドラッグで平行移動、ホイールでズームします。見失ったらアウトラインで選択し、余白の右クリックメニューからフォーカスします。'),
        t('自由观察只改变工作视角。回到第 0 帧，双击大纲里的相机，给头和手留出空间。视口中按 Enter 登记镜头，Esc 退出，再选回角色。','The free view is for inspection. At frame 0, double-click the camera in the outline, leave room for the head and hand, then press Enter in the viewport to key the shot. Press Esc and select the character again.','自由視点は確認用です。0 フレームでカメラをダブルクリックし、頭と手が収まる構図にします。ビューポートで Enter を押して登録し、Esc で終了してキャラクターを選び直します。')],
      ['pose',t('给手臂打三个关键帧','Key the arm in three steps','腕のキーを3つ打つ'),
        t('第 0 帧选一根能旋转的手臂骨骼。焦点放在时间轴或视口，按 K 或 Enter。到第 30 帧，按 E 拖动旋转环抬手，再登记一次。','At frame 0 select a rotatable arm bone. Focus the timeline or viewport and press K or Enter. At frame 30 press E, rotate the arm upward and key it again.','0 フレームで回転できる腕のボーンを選び、タイムラインかビューポートで K または Enter を押します。30 フレームで E を押し、回転リングで腕を上げて登録します。'),
        t('时间轴上按 → 到第 31 帧，保持姿势再登记一次。回到第 15 帧，手臂应该抬到一半附近。只挪动播放头不会延长工程。','On the timeline press → to move to 31. Key the same pose again to extend the project. Check the intermediate pose at 15. Moving the playhead alone leaves the end unchanged.','タイムラインで → を押して 31 に進み、同じ姿勢をもう一度登録します。15 に戻り中間姿勢を確認します。再生位置を動かすだけでは長さは変わりません。')],
      ['motion',t('改用 VMD 或表情','Use a VMD or an expression','VMD や表情を使う'),
        t('选中角色后拖入 VMD，检查有键的区间。角色不动时先检查目标、起始帧和骨骼名。导错对象要先撤销。','Select the character before dropping a VMD. Scrub where keys appear. Check the target, start frame and bone names if the pose stays still. Undo a mistaken import before trying again.','キャラクターを選び VMD をドロップします。キーのある区間で動かない場合は対象、開始位置、ボーン名を確認し、誤った読み込みは元に戻します。'),
        t('做眨眼时，用同一个表情在 0、30、31 帧分别登记睁眼、闭眼、闭眼。滑块只负责预览，每次都要点该表情的登记。','For an eyelid test, key the same morph at 0, 30 and 31 with the eyes open, closed and closed. The slider previews a weight. Register it at each frame.','まばたきのテストでは同じモーフを 0、30、31 で開、閉、閉と登録します。スライダーはプレビュー用なので、各フレームで登録してください。')],
      ['save',t('保存后重新打开','Save and reopen','保存して開き直す'),
        t('空格播放，方向键逐帧检查。用 Ctrl+S 保存为新工程 wave.pma，再按 Ctrl+O 重开，确认 0、30、31 帧的键还在。若出现未登记提示，回到对应帧检查。','Play with Space and step with the arrows. Save a new wave.pma with Ctrl+S. Reopen with Ctrl+O and check keys 0, 30 and 31. Revisit the indicated frame if a pending pose is reported.','スペースで再生し矢印でコマ送りします。Ctrl+S で新規の wave.pma に保存し、Ctrl+O で開き直して 0、30、31 のキーを確認します。未登録の警告があれば該当フレームを確認します。'),
        t('导入 PMM 或升级 v2–v9 旧工程时，用 Ctrl+Shift+S 另存到新文件，保留原件。需要旧式 MME 或 PMC 时，重启后选择传统引擎。','When importing PMM or upgrading a v2–v9 project, use Ctrl+Shift+S to keep the original. For legacy MME or PMC, restart and choose Classic.','PMM 読み込み時や v2–v9 の更新時は Ctrl+Shift+S で別名保存し、元データを残します。MME や PMC には再起動して Classic を選んでください。')]
    ]
  }
  const video={
    slug:'export',name:t('视频与透明图片','Video and PNG','動画と透過 PNG'),
    intro:t('先导出一小段无声 MP4，核对最后一个姿势和镜头，再处理音轨或透明背景。','Start with a short silent MP4. Check the final pose and framing before adding sound or exporting a transparent still.','まず短い無音 MP4 で最後の姿勢と構図を確認し、その後に音声や透過画像を試します。'),
    sections:[
      ['range',t('算清楚结束帧','Plan the frame range','終了位置を計算'),
      t('输出 → 导出视频。时间轴每秒 30 帧，包含起始帧，不包含结束帧。以刚做的抬手动作为例，最后登记的键在 31。试把结束帧从 30 改成 31。','Choose Output → Export Video. The 30 Hz timeline includes the start and excludes the end. In the arm exercise the last key is at 31. Try changing the end from 30 to 31.','出力から動画を書き出します。毎秒 30 フレームの範囲は開始を含み、終了を含みません。腕の例では最終キーが 31 です。終了を 30 から 31 に変えてみてください。')],
      ['encode',t('试导和检查','Check a test export','試し書き出し'),
      t('选择一个新的 MP4 文件，先用 30 fps。预热帧数不能大于起始帧，从 0 开始时预热也填 0。若提示越界，先检查末键是否登记。','Pick a new MP4 path and start at 30 fps. Warm-up cannot exceed the first frame. Use zero when starting at zero. If the range is rejected, check that you registered the last key.','新しい MP4 を指定し、まず 30 fps で試します。プリロールは開始フレーム以下にします。0 からなら 0 です。範囲エラーでは最後のキーを確認します。'),
      t('导出后用播放器检查第一帧和末帧。若视频与视口构图不同，检查相机轨的键。提示工具缺失时到设置 → 视频工具，核对 FFmpeg 和 ffprobe 的路径。','Check the first and last frames in a player. For a different composition, inspect the camera track. If tools are missing, check FFmpeg and ffprobe in Settings → Video Tools.','プレーヤーで最初と最後を確認します。構図の違いはカメラのキーを、ツール不足は設定の動画ツールで FFmpeg と ffprobe のパスを確認します。')],
      ['media',t('加入声音或导出透明图','Audio or a transparent still','音声と透過画像'),
      t('需要声音时启用一条 PCM WAV 音轨。要透明背景，改用输出 → 导出图片，选择 PNG，关闭超分和时域重建，勾选透明背景。','Enable a single PCM WAV track for audio. For a transparent background choose Output → Export Image, select PNG, disable upscaling and temporal reconstruction, then enable transparency.','音声は PCM WAV を 1 トラックだけ有効にします。透過画像では画像出力で PNG を選び、超解像と時間再構成をオフにして背景透過を有効にします。'),
      t('分享工程前单独确认素材能否再分发。模型作者允许发布视频，也可能限制转交模型和贴图。','Check redistribution terms before sharing the project. Permission to publish a video may exclude the models or textures themselves.','プロジェクトを共有する前に素材の再配布条件を確認します。動画公開が許可されてもモデルや画像を渡せるとは限りません。')]
    ]
  }
  const sdk=manual()
  return [animate,video,...sdk.slice(0,-1),pluginsGuide(),sdk.at(-1)]
}
