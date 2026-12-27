function pluginsGuide(){
  return {
    slug:'plugins',name:t('第一个命令插件','Your first plugin','最初のプラグイン'),
    intro:t('通过仓库自带的 Hello 示例读取宿主和接口版本。只需命令权限，无需模型或渲染设备。','Use the bundled Hello example to read the host and API versions. The command only needs editor.commands. No model is required.','同梱の Hello でホストと API のバージョンを読み取ります。権限は editor.commands だけで、モデルも不要です。'),
    sections:[
      ['version',t('分清三个版本号','Match the versions','バージョンを確認'),
        t('本页以 Mda.App.exe 主线为准。清单 schemaVersion 是 1，apiVersion 是 3，Yukiori.Plugins.Contracts 包是 4.0.0。v0.7.1-dev 使用 API 2，不能照搬这份清单。','For the source build of Mda.App.exe use schemaVersion 1, apiVersion 3 and Yukiori.Plugins.Contracts 4.0.0. The v0.7.1-dev preview uses API 2 and cannot use this manifest.','ソース版 Mda.App.exe では schemaVersion は 1、apiVersion は 3、Yukiori.Plugins.Contracts は 4.0.0 です。API 2 の v0.7.1-dev にはこの設定を使えません。'),'@manifest'],
      ['zip',t('生成 Hello 安装包','Build the Hello ZIP','Hello の ZIP を作る'),
        t('在 Windows x64 准备好主线编辑器、.NET SDK 10.0.102 和源码。在仓库根目录打开 PowerShell。以下命令还原锁定依赖，发布到新的临时目录，最后输出 ZIP 路径。','Prepare the source-built editor, .NET SDK 10.0.102 and repository on Windows x64. Run this in PowerShell at the repository root. It restores locked dependencies, publishes into a new temporary directory and prints the ZIP path.','Windows x64 でソース版、.NET SDK 10.0.102 とリポジトリを準備します。ルートで PowerShell を開いて実行します。固定依存関係の復元後、一時フォルダーに発行し ZIP のパスを表示します。'),'@hello',
        t('压缩包根目录应有 mda-plugin.json、Mda.HelloPlugin.dll、Mda.HelloPlugin.deps.json。契约由宿主提供，不能把它的 DLL 一起打包。','Keep mda-plugin.json, Mda.HelloPlugin.dll and Mda.HelloPlugin.deps.json at the ZIP root. The host supplies the contracts DLL. Exclude it from the package.','ZIP 直下には mda-plugin.json、Mda.HelloPlugin.dll、Mda.HelloPlugin.deps.json を置きます。契約 DLL はホストが提供するので同梱しません。')],
      ['run',t('导入并验证命令','Run the command','コマンドを実行'),
        t('插件 → 管理插件 → 导入插件，选择 ZIP。检查权限后启用示例插件，在所选插件的命令中运行插件信息。结果应含宿主版本和接口版本 3。','Open Plugins → Manage Plugins, import the ZIP and review permissions. Enable the sample and run Plugin Info from its commands. Look for the host version and API 3.','プラグイン管理で ZIP を読み込み、権限を確認してサンプルを有効にします。コマンド一覧のプラグイン情報でホストのバージョンと API 3 を確認します。'),
        t('Hello 默认在独立进程中运行。若导入通过但启用失败，检查工作进程启动诊断。测试结束后在同一窗口停用。','Hello runs in a separate process by default. If import succeeds but activation fails, check worker startup diagnostics. Disable the sample in the same window when done.','Hello は既定で別プロセスを使います。読み込めても起動できない場合はワーカーの起動ログを確認します。確認後は同じ画面で無効にします。')],
      ['extensions',t('接入画风和工程存储','Rendering and storage','描画と保存'),
        t('画风实现 IModernV2RenderingStyleDefinition，使用契约 4 重编画风及依赖，清单仍填 API 3。天空和后处理走 Modern。Classic 使用独立的 D3D9 路径。','Implement IModernV2RenderingStyleDefinition for styles. Rebuild the style and its dependencies against Contracts 4, keeping API 3 in the manifest. Sky and post effects use Modern. Classic has a separate D3D9 path.','描画スタイルは IModernV2RenderingStyleDefinition を実装し、依存先も含めて Contracts 4 で再ビルドします。マニフェストは API 3 のままです。空とポスト処理は Modern 用で、Classic は別の D3D9 経路です。'),
        t('工程存储按单次调用保护目标。多次写入之间若切换了文档，停止后续写入并重新核对目标。用工程副本测试停用、另存和重新启用后的数据。','Storage targets are protected per call. If documents switch between writes, stop and recheck the target. Test disabling, saving a copy and re-enabling the plugin on a disposable project.','保存先の保護は呼び出し単位です。複数の書き込みの途中で文書が変わったら中断して対象を確認します。プロジェクトのコピーで無効化、別名保存、再有効化を試します。')]
    ]
  }
}
function supplement(id){
  switch(id){
    case 'pose':return `<a class="textlink" href="#studio">${t('在站内试试运动曲线','Try the motion curve','動きの曲線を試す')} ${icon('arrow')}</a>`
    case 'range':return `<div class="calculator">
      <label>${t('起始帧','Start','開始')}<input id="firstFrame" type="number" min="0" max="30" value="0"></label>
      <label>${t('结束帧','End','終了')}<input id="endFrame" type="number" min="1" max="31" value="30"></label>
      <label>${t('输出帧率','Frame rate','フレームレート')}<select id="rate"><option>30</option><option>60</option></select></label>
      <output id="duration" aria-live="polite"></output></div>`
    case 'version':return `<div class="calculator manifest"><label>apiVersion<select id="apiVersion"><option>2</option><option selected>3</option><option>4</option></select></label>
      <label><input type="checkbox" id="dll"> ${t('捆绑契约 DLL','Bundle contracts DLL','契約 DLL 同梱')}</label>
      <output id="checkPackage" aria-live="polite"></output></div>`
    case 'h03':return `<a class="textlink" href="#lab">${demo()} ${icon('arrow')}</a>`
    default:return ''
  }
}
function initWidgets(){
  const form=$('.calculator')
  if(!form)return
  if($('#duration')){
    form.oninput=()=>{
      const a=$('#firstFrame').valueAsNumber,b=$('#endFrame').valueAsNumber,r=+$('#rate').value
      const valid=Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<b&&b<=31
      const result=valid?`${(b-a)*r/30} ${t('张画面','frames','枚')} · ${((b-a)/30).toFixed(3)} s · `+
        (b===31?t('包含第 30 帧','Includes frame 30','30 フレームを含む'):t('不含第 30 帧','Excludes frame 30','30 フレームを含まない')):
        t('请输入整数，满足 0 ≤ 起始 < 结束 ≤ 31。','Use integers with 0 ≤ start < end ≤ 31.','整数で 0 ≤ 開始 < 終了 ≤ 31 にしてください。')
      $('#duration').textContent=result
    }
  }else{
    form.oninput=()=>{
      const notes=[]
      if($('#apiVersion').value!=='3')notes.push(t('主线需要 API 3。','This host needs API 3.','API 3 が必要です。'))
      if($('#dll').checked)notes.push(t('请移除契约 DLL。','Remove the contracts DLL.','契約 DLL を外してください。'))
      $('#checkPackage').textContent=notes.join(' ')||t('示例的两项设置正确，仍需实际导入验证。','Both example settings match. Verify by importing the ZIP.','この2項目は適合します。ZIP の読み込みも確認してください。')
    }
  }
  form.oninput()
}
