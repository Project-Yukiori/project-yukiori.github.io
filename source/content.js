const languages = ['zh-CN', 'en', 'ja']
let lang = 0
const t = (...v) => v[lang]
const organization = 'https://github.com/Project-Yukiori'
const repo = 'https://github.com/luochenYukitsune/miku-dance-advance'
const sourcePage = p => repo + '/blob/' + source.sha + '/' + p
const files = {
  pack: 'docs/development/first-character.md',
  verify: 'scripts/sdk/README.md',
  build: 'docs/development/first-character.md',
  prepare: 'CharacterHost',
  sample: 'CharacterHost',
  swap: 'CharacterHost',
  tail: 'Cpu',
  modern: 'Modern',
  physics: 'Physics',
  plugin: 'Plugin',
}
function fileOf(k) {
  return files[k].includes('/') ? files[k] : 'scripts/sdk/sample/' + files[k] + '.cs'
}
// rows are id, title, paragraph(s) or @snippet
function manual() {
  return [
    {
      slug: 'start',
      name: t('快速入门', 'Quick start', 'クイックスタート'),
      intro: t(
        '用内存中的 PMX 和 VMD 在编辑器外验证一个角色。默认只直接引用 Yukiori.Application，无需 GPU 或物理求解器。',
        'Verify one character outside the editor with in-memory PMX and VMD. The sample directly references only Yukiori.Application and needs no GPU or physics solver.',
        'メモリ上の PMX と VMD でキャラクター 1 体を検証します。既定の直接参照は Yukiori.Application のみで、エディター、GPU、物理ソルバーは不要です。',
      ),
      sections: [
        [
          'tools',
          t('准备环境', 'Prerequisites', '開発環境'),
          t(
            '准备 Windows x64、.NET SDK 10.0.102、Python 3.10+ 标准库与 PowerShell。确认能调用 x64 的 dotnet.exe 和 python。已有可信 kit 可跳到第三节。',
            'Use Windows x64, .NET SDK 10.0.102, Python 3.10+ and PowerShell. Check that x64 dotnet.exe and python are available. With a trusted kit, skip to section 3.',
            'Windows x64、.NET SDK 10.0.102、Python 3.10 以上の標準ライブラリと PowerShell を用意します。x64 の dotnet.exe と python を確認します。信頼できる kit があれば第 3 節へ進みます。',
          ),
          t(
            '在包含 Yukiori.slnx 的源码根目录打开 PowerShell。按顺序执行以下命令，首次还原通常需要联网。',
            'Open PowerShell in the source directory containing Yukiori.slnx. Run these steps in order. The initial restore typically needs network access.',
            'Yukiori.slnx があるディレクトリで PowerShell を開き、順番に実行します。初回の復元には通常ネット接続が必要です。',
          ),
          '@build',
        ],
        [
          'pack',
          t('生成本地 NuGet 源', 'Build the local NuGet feed', 'ローカル NuGet ソースの作成'),
          t(
            '在同一个终端确认 $packages 指向含有锁定版本原始 .nupkg 的目录。如果使用了回退缓存，先修正这个路径。pack.py 会创建独立目录并核对 Release DLL。',
            'In the same terminal, check that $packages points to the original locked .nupkg files. Correct the path if restore used a fallback cache. The script builds a local feed and checks Release DLLs.',
            '同じ端末で $packages がロック済みの元の .nupkg を含むことを確認してください。フォールバックを使った場合は先にパスを直します。スクリプトはローカルフィードを生成し、Release DLL を照合します。',
          ),
          '@pack',
          t(
            '仅供本地验证。保留原许可，请勿上传到包源或作为发行附件。',
            'Local verification only. Keep the original licenses. Do not upload packages or attach them to releases.',
            'ローカル検証専用です。元のライセンスを維持し、公開やリリースへの添付は避けてください。',
          ),
        ],
        [
          'verify',
          t('在 kit 中运行', 'Run inside kit', 'kit 内で実行'),
          t(
            '在上一步生成的 $kit 目录中另开 PowerShell，运行下面的命令。verify.py 仅从 kit/feed 还原，再用空缓存运行部署副本。',
            'Open a new PowerShell session in the generated $kit directory. The verifier restores only from kit/feed, then runs the deployment with an empty cache.',
            '生成した $kit フォルダーで新しい PowerShell を開きます。verify.py は kit/feed のみから復元し、空のキャッシュで配置したコピーを実行します。',
          ),
          '@verify',
        ],
        [
          'results',
          t('读取结果', 'Read the results', '結果を確認'),
          t(
            '查看本轮 $run 下的 check/results.json。默认预期 17 项行为和 9 项预期拒绝。意外结果会非零退出。对照 check/build 中的外部项目、check/run 中的部署副本与 cache/consumer/*/commands.log。',
            'Read check/results.json under this $run. Expect 17 behavior checks and 9 expected rejections. Unexpected results exit nonzero. Compare projects in check/build, deployments in check/run and cache/consumer/*/commands.log.',
            '今回の $run にある check/results.json を開きます。既定の期待値は動作 17 件と意図した拒否 9 件です。想定外の場合は非ゼロ終了します。check/build のプロジェクト、check/run の配置先と cache/consumer/*/commands.log を照合します。',
          ),
        ],
      ],
    },
    {
      slug: 'modules',
      name: t('模块与运行时', 'Modules & runtime', 'モジュールとランタイム'),
      intro: t(
        'Yukiori 是 MikuDance Advance 使用的共享库。先从 CPU 角色实例开始，再按宿主需求选择后端。',
        'Yukiori provides shared libraries for MikuDance Advance. Start with a CPU character and choose backends to suit your host.',
        'Yukiori は MikuDance Advance が使う共有ライブラリ群です。CPU 上のキャラクターから始め、ホストに合わせてバックエンドを選びます。',
      ),
      sections: [
        [
          'core',
          t('从文件到姿态', 'From file to pose', 'ファイルからポーズへ'),
          t(
            'Yukiori.Core 提供中立数据与契约，不依赖图形设备或 GUI。Formats 读取 PMX 模型与 VMD 动作，Animation 按时间采样。Application 组合加载与控制器，宿主从 CurrentSample 读取表面与轮廓。',
            'Yukiori.Core holds neutral data and contracts without GPU or GUI dependencies. Formats reads PMX models and VMD motion. Animation samples over time. Application coordinates loading and control. The host reads the surface and outline from CurrentSample.',
            'Yukiori.Core は GPU や GUI に依存しないデータと契約を定義します。Formats は PMX モデルと VMD を読み込み、Animation が時刻に応じてサンプリングします。Application が両者をまとめ、ホストは CurrentSample から表面と輪郭を読み取ります。',
          ),
        ],
        [
          'runtime',
          t('编辑器与渲染', 'Editor and rendering', 'エディターと描画'),
          t(
            'Mda.App 负责编辑器。Yukiori.Rendering.D3D12 提供 Modern 路径。Mda.Rendering.D3D9.Compatibility 为 Classic 保留独立的 D3D9 / MME / FX 兼容路径。CPU 示例不启动这些模块。',
            'Mda.App owns the editor. Yukiori.Rendering.D3D12 serves Modern. Mda.Rendering.D3D9.Compatibility keeps the Classic D3D9 / MME / FX path independent. The CPU sample starts none of them.',
            'エディターは Mda.App、Modern は Yukiori.Rendering.D3D12 が担当します。Classic の D3D9 / MME / FX 互換経路は Mda.Rendering.D3D9.Compatibility に分離されています。CPU サンプルはこれらを起動しません。',
          ),
        ],
        [
          'solver',
          t('物理与工程兼容', 'Physics and projects', '物理とプロジェクト互換性'),
          t(
            '即使关闭求解，也要保留 Yukiori.Physics 契约。新工程默认 MMD BEPU 2.4.0。导入原版 PMM 与继承旧默认值的工程沿用 Bullet 2.75。此处可选验证只涉及刚体。',
            'Keep the Yukiori.Physics contract even when simulation is off. New projects default to MMD BEPU 2.4.0. Imported PMM and projects inheriting the old default use Bullet 2.75. Optional checks here cover rigid bodies only.',
            '物理演算を切っても Yukiori.Physics の契約は必要です。新規プロジェクトの既定は MMD BEPU 2.4.0 です。PMM の読み込みと旧既定値を引き継ぐ場合は Bullet 2.75 を使います。追加検証は剛体のみです。',
          ),
        ],
        [
          'scope',
          t('实验范围与路线', 'Scope and direction', '実験の範囲と今後'),
          t(
            '当前入口是 MDA 源码中的本地 NuGet 验证。CharacterHost 属于示例层。面向其他宿主的复用是长期方向，尚无稳定 SDK 或公开包承诺。示例不管理多人场景，也不在换片时迁移物理状态。',
            'The current entry point is a local NuGet experiment in MDA. CharacterHost belongs to the sample. Reuse by other hosts is a long-term direction with no commitment to a stable SDK or public packages. The sample omits multi-character orchestration and physics transfer on clip changes.',
            '現在は MDA ソース内のローカル NuGet 検証です。CharacterHost はサンプルに属します。他のホストでの再利用は長期的な方向性で、安定版 SDK やパッケージ公開の確約はありません。複数人の管理や切替時の物理状態の移行は対象外です。',
          ),
        ],
      ],
    },
    {
      slug: 'api',
      name: t('API 与示例', 'API & examples', 'API と実例'),
      intro: t(
        '实验 API · 以下节选来自 scripts/sdk/sample。按实例串行调用，流由调用方持有。完整示例随 kit 运行。',
        'Experimental API · Excerpts from scripts/sdk/sample. Serialize calls per instance. The caller owns the streams. Run the complete example via the kit.',
        '実験的 API · scripts/sdk/sample からの抜粋です。インスタンスごとに直列に呼び出し、ストリームは呼び出し側で管理します。完全な例は kit で実行できます。',
      ),
      sections: [
        [
          'load',
          t('加载与首次采样', 'Load and sample', '読み込みと初回サンプル'),
          t(
            'CharacterHost 复制传入的 PMX 字节。Prepare 创建只读流，借用 VMD，调用 PmxCharacterLoader.Load。采样失败时释放候选控制器并重新抛出异常。',
            'CharacterHost copies the PMX bytes. Prepare creates a read-only stream and borrows the VMD for PmxCharacterLoader.Load. A failed sample disposes the candidate controller and rethrows.',
            'CharacterHost は PMX バイト列を複製します。Prepare は読み取り専用ストリームを作り、VMD を借用して PmxCharacterLoader.Load に渡します。失敗時には候補を破棄し例外を再送出します。',
          ),
          '@prepare',
        ],
        [
          'time',
          t('源帧与局部帧', 'Source and local frames', 'ソースとローカルフレーム'),
          t(
            'SampleAt 接受绝对帧，成功才更新 sourceFrame。Advance 按秒推进。Pose.LocalFrame 取 SourceFrame 与 DurationFrames 的较小值，片尾不会截断宿主时钟。',
            'SampleAt takes an absolute frame and updates sourceFrame only on success. Advance takes elapsed seconds. Pose.LocalFrame is the smaller of SourceFrame and DurationFrames. The host clock continues past the clip end.',
            'SampleAt は絶対フレームを取り、成功時だけ sourceFrame を更新します。Advance は秒単位です。Pose.LocalFrame は SourceFrame と DurationFrames の小さい方で、末尾でもホストの時計は進みます。',
          ),
          '@sample',
        ],
        [
          'switch',
          t('同帧切换动作', 'Switch at the same frame', '同一フレームで切り替える'),
          t(
            'Switch 先按原始源帧准备新控制器，再替换引用并释放旧实例。准备失败会保留旧姿态。已发布快照在控制器释放后仍可首次读取顶点。',
            'Switch prepares a new controller at the original source frame, swaps references, then disposes the previous controller. Preparation failures preserve the old pose. A published snapshot supports its first vertex read even after disposal.',
            'Switch は元のソースフレームで新しいコントローラーを準備し、参照を更新して旧インスタンスを破棄します。失敗時は旧ポーズを保ちます。公開済みスナップショットは破棄後も初めて頂点を読み取れます。',
          ),
          '@swap',
        ],
        [
          'h03',
          t('H03 · 越过片尾', 'H03 · Beyond the tail', 'H03 · 終端を越えて'),
          t(
            '在 Cpu.cs 的 BeyondEnd 中，3.5 帧先推进至 4，再推进至 5.5。A 的根骨停在 X = 8，换到 B 后根骨位于 Y = 5.5。节选依赖同文件的辅助函数。',
            'BeyondEnd in Cpu.cs advances from 3.5 to 4, then to 5.5. A holds at root X = 8. Switching to B gives root Y = 5.5. This excerpt uses helpers from the same file.',
            'Cpu.cs の BeyondEnd は 3.5 から 4、さらに 5.5 へ進みます。A はルート X = 8 を保ち、B に切り替えると Y = 5.5 になります。以下は同ファイルの補助関数を使います。',
          ),
          '@tail',
        ],
      ],
    },
    {
      slug: 'backends',
      name: t('后端与插件', 'Backends & plugins', 'バックエンドとプラグイン'),
      intro: t(
        '在 pack.py 命令末尾追加打包参数，在 verify.py 命令末尾追加 --also 和相应名称。CPU 始终先运行。',
        'Append packaging flags to the pack.py command and --also with the selected names to the verify.py command. CPU checks always run first.',
        'pack.py コマンド末尾に作成オプションを、verify.py コマンド末尾に --also と対象名を追加します。CPU 検証が先に実行されます。',
      ),
      sections: [
        [
          'rigid',
          'Bepu / Bullet',
          t(
            '使用 --bepu 搭配 --also Bepu，或 --bullet <mmd_bullet.dll> 搭配 --also Bullet。后者要求本地编译的 x64 刚体桥。Physics.cs 为两实例设置反向重力，分别检查复位和释放。',
            'Pair --bepu with --also Bepu, or --bullet <mmd_bullet.dll> with --also Bullet. Bullet requires a locally built x64 rigid bridge. Physics.cs applies opposite gravity to two instances to check reset and disposal independently.',
            '--bepu と --also Bepu、または --bullet <mmd_bullet.dll> と --also Bullet を組み合わせます。後者はローカルでビルドした x64 剛体ブリッジが必要です。Physics.cs は逆方向の重力でリセットと解放を別々に検証します。',
          ),
          '@physics',
        ],
        [
          'modern',
          'Modern · D3D12',
          t(
            '使用 --dxc <解压根目录> 搭配 --also Modern。仅此项需硬件 GPU，务必串行。Modern.cs 比较三角形移动前后的中心像素与背景，首帧存为 65 × 65 RGBA8。',
            'Use --dxc <extracted-root> with --also Modern. Only this check requires a hardware GPU. Run serially. Modern.cs compares center and background pixels before and after motion and saves frame one as 65 × 65 RGBA8.',
            '--dxc <展開先> と --also Modern を使います。この検証のみ実機 GPU が必要です。直列で実行します。Modern.cs は移動前後の中心と背景を比較し、最初のフレームを 65 × 65 RGBA8 で保存します。',
          ),
          '@modern',
        ],
        [
          'plugin',
          'Plugin · Hello',
          t(
            '使用 --plugin 搭配 --also Plugin。Hello 只引用 Contracts，宿主引用 Plugins。两者共享一份契约。验证覆盖执行、停用与卸载请求，不保证 GC 已回收上下文。',
            'Pair --plugin with --also Plugin. Hello references only Contracts. The host uses Plugins and shares one contract. Checks cover execution, disable and unload requests. Garbage collection is outside the check.',
            '--plugin と --also Plugin を使います。Hello は Contracts のみを参照し、ホストは Plugins を参照して契約を共有します。実行、無効化、アンロード要求を検証し、GC の回収は保証しません。',
          ),
          '@plugin',
        ],
      ],
    },
    {
      slug: 'help',
      name: t('排错指南', 'Troubleshooting', 'トラブル解決'),
      intro: t(
        '先定位失败阶段。保留本轮 $run，在新目录中重试。',
        'Identify the failing stage. Keep this $run and retry in a fresh directory.',
        '失敗した段階を確認します。今回の $run を残し、新しいディレクトリで再試行します。',
      ),
      sections: [
        [
          'nu1101',
          'NU1101 · NuGet',
          t(
            '在 cache/consumer/*/commands.log 找出缺失的传递包名。确认 kit/feed 完整，核对 NUGET_PACKAGES 中锁定版本的原始包。重新生成整个 kit，保留锁文件。',
            'Find the missing transitive package in cache/consumer/*/commands.log. Check kit/feed and the original locked versions in NUGET_PACKAGES. Rebuild the full kit with lockfiles intact.',
            'cache/consumer/*/commands.log で欠けた推移的依存を調べ、kit/feed と NUGET_PACKAGES 内のロック済み原本を確認します。ロックファイルを維持して kit 全体を作り直します。',
          ),
        ],
        [
          'reject',
          'REJECT · 20',
          t(
            '部署清单发现 DLL、原生文件缺失或字节不匹配会输出文件名并退出 20。先看 results.json 是否属于预期拒绝。若异常，将 check/run 与可信 kit 对照，别漏掉 Yukiori.Physics。',
            'Missing DLLs, native files or mismatched bytes produce a filename and exit code 20. Check results.json for an expected rejection. Otherwise compare check/run against the trusted kit, including Yukiori.Physics.',
            'DLL やネイティブファイルの欠落、内容不一致ではファイル名を出力してコード 20 で終了します。results.json で意図した拒否かを確認します。想定外なら Yukiori.Physics を含め check/run と信頼できる kit を照合します。',
          ),
        ],
        [
          'pose',
          t('换片后姿态异常', 'Unexpected pose after a switch', '切替後のポーズが違う'),
          t(
            '同时记录 SourceFrame 和 LocalFrame。把 A 片尾的局部帧 4 传给 B 会丢掉 1.5 帧。检查调用顺序，在 Prepare 成功前不要释放旧实例。',
            'Log SourceFrame and LocalFrame together. Passing A’s last local frame of 4 into B loses 1.5 frames. Check call order and keep the old instance alive until Prepare succeeds.',
            'SourceFrame と LocalFrame を同時に記録します。A の末尾 4 を B に渡すと 1.5 フレーム失います。呼び出し順を確認し、Prepare が成功するまで元のインスタンスを保持します。',
          ),
        ],
        [
          'gpu',
          t('无硬件设备', 'No hardware adapter', '実機 GPU がない'),
          t(
            'Modern 示例拒绝 WARP。无设备时省略 Modern，先跑 CPU。若要验证离屏帧，在配有 D3D12 硬件和匹配 DXC 清单的环境中单独运行。',
            'Modern rejects WARP. Omit Modern and run CPU checks first. For offscreen frames, run separately on D3D12 hardware with DXC matching the manifest.',
            'Modern は WARP を拒否します。まず Modern を省いて CPU を検証します。オフスクリーン描画は D3D12 実機とマニフェストに合う DXC で個別に実行します。',
          ),
        ],
      ],
    },
  ]
}
