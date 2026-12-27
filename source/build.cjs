// No build dependencies. Refresh imports only from the pinned local mirror.
const fs = require('node:fs'),
  path = require('node:path'),
  crypto = require('node:crypto')
const { execFileSync } = require('node:child_process')
const read = (p) => fs.readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
const local = (p) => path.join(__dirname, p)
const sha = 'a9d24182f86c6e6026fd446caa26a3c320928bb5'
if (process.argv.includes('--refresh')) {
  const mirror = path.resolve(process.argv.find(v => v.startsWith('--source='))?.slice(9) || '../miku-dance-advance')
  if (execFileSync('git', ['-C', mirror, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() !== sha)
    throw Error('Expected the pinned source commit')
  const from = (p) => read(path.join(mirror, p))
  const blocks = (p) => [...from(p).matchAll(/```powershell\n([\s\S]*?)\n```/g)].map((m) => m[1])
  const sample = (p, start, end) => {
    const src = from('scripts/sdk/sample/' + p + '.cs')
    const i = src.indexOf(start),
      j = src.indexOf(end, i)
    if (i === -1 || j === -1) throw Error(p + start)
    const part = src.slice(src.lastIndexOf('\n', i) + 1, j).trimEnd()
    const pad = part.match(/^ */)[0].length
    return part
      .split('\n')
      .map((l) => l.slice(pad))
      .join('\n')
  }
  const [build, , pack] = blocks('docs/development/first-character.md')
  const verify = blocks('scripts/sdk/README.md')[2]
  const data = {
    sha,
    pack,
    verify,
    build,
    prepare: sample(
      'CharacterHost',
      'private CharacterAnimationController Prepare',
      'public Pose Current',
    ),
    swap: sample('CharacterHost', 'public void Switch', 'public void Dispose'),
    sample: sample('CharacterHost', 'public void SampleAt', 'public void Advance'),
    tail: sample('Cpu', 'using var host = Open(ClipA, 3.5);', 'host.Advance(.1);'),
    modern: sample('Modern', 'using var motion', '// Pixel'),
    physics: sample('Physics', 'using var left', 'for (int k'),
    plugin: sample('Plugin', 'var scan', 'var loadContext'),
    hello: blocks('docs/development/plugins/quickstart.md')[0],
    manifest: from('examples/Mda.HelloPlugin/mda-plugin.json').replace(/^\uFEFF/, '').trim(),
  }
  if (!data.tail.includes('tail-A->B')) throw Error('H03')
  fs.writeFileSync(local('extracts.json'), JSON.stringify(data, null, 2))
  fs.copyFileSync(path.join(mirror, 'LICENSE'), local('../LICENSE'))
}
const extracts = JSON.parse(read(local('extracts.json')))
if (extracts.sha !== sha) throw Error('Wrong reference')
const brand = read(local('Horizontal-Dark.svg'))
const word =
  '<svg viewBox="479 101 1061 250" aria-hidden="true">' +
  brand.slice(brand.indexOf('<path id="letter')).replaceAll('#FFFFFF', 'currentColor').trim()
const header = brand
  .replace(/ id="[^"]+"/g, '')
  .replaceAll('#FFFFFF', 'currentColor')
  .replace('width="1576" height="448"', 'class="brand"')
const icon = 'data:image/svg+xml,' + encodeURIComponent(read(local('Icon-Dark.svg')))
const script = ['content', 'crystal', 'lab', 'overview', 'studio', 'handbook', 'widgets', 'character', 'app'].map((n) => read(local(n + '.js'))).join('\n')
const licenseText = read(local('../LICENSE'))
const js = `'use strict';const threeLicense=${JSON.stringify(read(local('../stage/THREE-LICENSE.txt')))},licenseText=${JSON.stringify(licenseText)},flake=${JSON.stringify(icon)},source=${JSON.stringify(extracts)},brand=${JSON.stringify(header)},word=${JSON.stringify(word)};\n${script}`
new Function(js)
const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark light"><title>Yukiori · 雪织 — Bring Virtual Characters to Life</title>
<meta name="description" content="Yukiori 雪织是面向虚拟角色与场景的开源技术底座。探索时间轴与实时驱动，试用动作切换示例，开始制作 MMD 动画或在 .NET 中接入角色。">
<link rel="canonical" href="https://project-yukiori.github.io/"><meta property="og:url" content="https://project-yukiori.github.io/"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#091832"><meta property="og:title" content="Yukiori · Bring Virtual Characters to Life"><meta property="og:type" content="website"><meta property="og:description" content="An open-source runtime for virtual characters and scenes. Explore timeline playback and real-time motion."><meta property="og:image" content="https://project-yukiori.github.io/yukiori.png"><link rel="icon" href="${icon}">
<style>${read(local('style.css'))}
${read(local('enhance.css'))}${read(local('experience.css'))}
${read(local('character.css'))}</style></head>
<body><header></header><main id="main" tabindex="-1"><noscript><h1>Yukiori · 雪织</h1><p>开源的虚拟角色与场景技术底座。请启用 JavaScript 查看交互演示。</p><p>Enable JavaScript to explore the interactive handbook. このサイトには JavaScript が必要です。</p></noscript></main><dialog></dialog>
<script>${js.replace(/<\/script/gi, '<\\/script')}</script></body></html>`
const dest = process.argv.find((v) => v.startsWith('--out='))?.slice(6) || path.join(__dirname, 'dist')
fs.mkdirSync(dest, { recursive: true })
fs.writeFileSync(path.join(dest, 'index.html'), html)
console.log(Buffer.byteLength(html), 'bytes', crypto.createHash('sha256').update(html).digest('hex'))
