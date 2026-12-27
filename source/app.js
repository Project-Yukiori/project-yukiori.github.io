const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)]
const root = document.documentElement,
  dialog = $('dialog'),
  main = $('main')
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const theme = () => root.dataset.theme
function pref(k, v) {
  try {
    if (v != null) localStorage.setItem('yukiori.' + k, v)
    return localStorage.getItem('yukiori.' + k)
  } catch {}
}
const autoLang = navigator.language.startsWith('zh') ? 0 : navigator.language.startsWith('ja') ? 2 : 1
lang = languages.includes(pref('lang')) ? languages.indexOf(pref('lang')) : autoLang
root.dataset.theme = pref('theme') === 'light' ? 'light' : 'dark'
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const paths = {
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  sun: 'M17 12a5 5 0 1 0-10 0 5 5 0 1 0 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  moon: 'M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z',
  globe: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0 M2.5 12h19M12 2.5q-8 9.5 0 19 8-9.5 0-19',
  more: 'M6 9l6 6 6-6',
  arrow: 'M3 12h17m-7-7 7 7-7 7',
  out: 'M5 19 19 5M6 5h13v13',
  down: 'M12 3v18M6 15l6 6 6-6',
  copy: 'M9 9h11v12H9z M5 15H3V3h12v2',
  menu: 'M3 8h18M3 16h18',
  close: 'M5 5l14 14M19 5 5 19',
  play: 'M6 3v18l14-9z',
  pause: 'M8 4v16M16 4v16',
  reset: 'M3 4v6h6 M3 10a9 9 0 1 1 2 8',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  git: 'M9 21v-3.5c-4 1.5-4-2-6-2.5m12 6v-3.5c0-1-.3-1.6-.9-2 4-.4 6.4-2.2 6.4-6.1 0-1.2-.4-2.5-1.5-3.4.3-1.1.3-2.2 0-3.5-1.4 0-2.7.6-4 1.5a15 15 0 0 0-6 0C8 3.3 6.6 2.5 5 2.5A6 6 0 0 0 5 6C4 7 3.5 8.2 3.5 9.4c0 3.9 2.5 5.7 6.4 6.1-.6.4-.9 1-.9 2',
}
const icon = (n) =>
  `<svg aria-hidden="true" class="ico" viewBox="0 0 24 24"><path d="${paths[n]}"/></svg>`
const docs = () => t('文档', 'Docs', 'ドキュメント'),
  demo = () => t('交互演示', 'Playground', 'デモ')
const enter = () => t('接入角色', 'Quick start', '導入ガイド')
const search = () => t('搜索文档', 'Search docs', '文書を検索')
const about = () => `<button data-panel="about">${t('关于项目','About','プロジェクト情報')}</button>`
const pad = (n) => String(n).padStart(2, '0')
let cleanup = () => {},
  pages,
  current
function header() {
  const light = theme() === 'light'
  const flip = light
    ? t('深海蓝', 'Deep ocean', '深海ブルー')
    : t('冰雪白', 'Snow white', '雪のホワイト')
  const links = `<a href="#animate" class="${current && !['api', 'backends'].includes(current.slug) ? 'on' : ''}">${docs()}</a>
     <a href="#api" class="${['api', 'backends'].includes(current?.slug) ? 'on' : ''}">API</a><a href="#character">${demo()}</a>`
  $('header').innerHTML = `<a href="#home" aria-label="Yukiori">${brand}</a><nav>${links}</nav>
    <button id="find" aria-label="${search()}">${icon('search')}<span>${search()}</span><kbd>Ctrl K</kbd></button>
    <div class="pop"><button id="language" aria-label="Language" aria-expanded="false">${icon('globe')}<span>${t('中文', 'EN', '日本語')}</span>${icon('more')}</button>
    <div class="popup" hidden>${['简体中文', 'English', '日本語'].map((l, i) => `<button lang="${languages[i]}" data-lang="${i}" class="${i === lang ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <button id="theme" aria-label="${flip}" title="${flip}">${icon(light ? 'moon' : 'sun')}</button>
    <div class="pop small"><button id="menu" aria-label="${docs()}" aria-expanded="false">${icon('menu')}</button>
    <div class="popup" hidden><a href="#home">Yukiori</a>${indexLinks()}<a href="#character">${demo()}</a>${about()}</div></div>`
  $('#theme').onclick = () => {
    root.dataset.theme = light ? 'dark' : 'light'
    pref('theme', theme())
    header()
    $('#theme').focus({ preventScroll: true })
    if (!current) {
      cleanup()
      bindHome()
    }
  }
  $('#find').onclick = openSearch
  $$('.pop>button').forEach(
    (b) =>
      (b.onclick = () => {
        const show = b.nextElementSibling.hidden
        closeMenus()
        b.nextElementSibling.hidden = !show
        b.setAttribute('aria-expanded', show)
      }),
  )
  $$('[data-lang]').forEach(
    (b) =>
      (b.onclick = () => {
        lang = Number(b.dataset.lang)
        pref('lang', languages[lang])
        const section = current ? $('.toc a.on')?.hash?.split('/')[1] : null
        const returnTo = section && scrollY > 210 ? section : null
        render()
        if (returnTo) document.getElementById(returnTo)?.scrollIntoView()
        $('#language').focus({ preventScroll: true })
      }),
  )
}
function closeMenus() {
  $$('.popup').forEach((p) => {
    p.hidden = true
    p.previousElementSibling.setAttribute('aria-expanded', 'false')
  })
}
function home() {
  return `<section class="hero" id="home">
    <canvas id="sky" aria-hidden="true"></canvas>
    <div class="stage">
      <div class="copy">
        <div class="eyebrow"><i></i> ${t('开源角色运行时','Open character runtime','オープンソースのキャラクターランタイム')}</div>
        <h1 aria-label="Yukiori">${word}</h1>
        <p class="motto">Bring Virtual Characters to Life.</p>
        <p class="lead">${t('在 MDA 里编排动作，用 .NET 驱动实时交互。两种方式共用 Yukiori 的动画、物理与渲染能力。','Animate characters in MDA or respond to live input in .NET. Both share Yukiori’s animation, physics and rendering systems.','MDA で動きを作り、.NET でリアルタイムに操作。どちらも Yukiori のアニメーション、物理、描画を活用できます。')}</p>
        <div class="actions"><a class="primary" href="#start">${enter()} ${icon('arrow')}</a><a href="#character">${icon('play')}${t('角色演示','Try a PMX','モデル体験')}</a></div>
      </div>
      <div class="orb" aria-hidden="true">
        <div class="halo"></div>
        <svg class="rings" viewBox="0 0 600 600" fill="none" stroke="currentColor">
          <circle cx="300" cy="300" r="253" opacity=".21"/>
          <circle cx="300" cy="300" r="269" stroke-dasharray="1 13.09" stroke-width="5" opacity=".36"/>
          <circle cx="300" cy="300" r="269" stroke-dasharray="1 140" stroke-width="12" opacity=".65"/>
          <g transform="rotate(-31 300 300)"><ellipse cx="300" cy="300" rx="332" ry="127" opacity=".38"/>
          <circle cx="632" cy="300" r="3" fill="currentColor"/><circle cx="49" cy="383" r="4" fill="currentColor"/></g>
          <path opacity=".7" d="M48 92h14m-7-7v14M536 477h14m-7-7v14M480 60h10m-5-5v10M97 508h8m-4-4v8"/>
        </svg>
        <canvas id="ice"></canvas>
      </div>
    </div>
    <div class="under"><a href="#studio">${icon('down')} ${t('探索交互演示', 'Explore the playground', 'デモを体験')}</a>
      <span></span>${creatorLink()}</div>
  </section>${character()}${studio()}${lab()}${overview()}`
}
function indexLinks() {
  return pages
    .map(
      (p, i) =>
        `<a href="#${p.slug}" class="${p === current ? 'on' : ''}"><small>${pad(i + 1)}</small>${p.name}</a>`,
    )
    .join('')
}
function highlight(str) {
  const re =
    /("(?:[^"\\]|\\.)*"|'[^']*'|\/\/[^\n]*|\$[\w:]+|\b(?:new|using|var|try|catch|throw|void|double|false|true|if|null|private|public|return|is|or)\b|\b[A-Za-z]+(?=\()|\b\d+(?:\.\d+)?\b)/g
  return str
    .split(re)
    .map((s, i) =>
      i % 2
        ? `<span class="${/^["']/.test(s) ? 'str' : /^[A-Z$]/.test(s) ? 'fn' : 'kw'}">${esc(s)}</span>`
        : esc(s),
    )
    .join('')
}
function code(k) {
  const path = fileOf(k),
    cs = path.endsWith('.cs')
  return `<figure><figcaption><b>${cs ? 'C#' : k==='manifest' ? 'JSON' : 'PowerShell'}</b>
    <span title="${path}">${path.split('/').pop()}</span>
    <button data-copy="${k}">${icon('copy')}<span aria-live="polite">${t('复制', 'Copy', 'コピー')}</span></button></figcaption>
    <pre class="${cs ? 'cs' : 'shell'}" tabindex="0"><code>${highlight(source[k])}</code></pre></figure>`
}
function article() {
  const { slug, name, intro, sections } = current
  const idx = pages.indexOf(current)
  const toc = sections.map(([id, title]) => `<a href="#${slug}/${id}">${title}</a>`).join('')
  const title = t('本页目录', 'On this page', 'このページ')
  return `<div class="reader">
   <aside><strong>${t('使用手册', 'Handbook', 'ガイド')}</strong>${indexLinks()}
    <hr><a href="#studio">${icon('play')}${demo()}</a>${about()}</aside>
   <article><div class="eyebrow">YUKIORI &nbsp; / &nbsp; ${pad(idx + 1)} &nbsp;·&nbsp; ${source.sha.slice(0,7)}</div><h1>${name}</h1><p class="intro">${intro}</p>
    <div class="reading" aria-hidden="true"></div>
    <details><summary>${title}</summary>${toc}</details>
    ${sections
      .map(
        ([id, title, ...blocks]) => `<section id="${id}"><h2><a href="#${slug}/${id}">${title}</a></h2>
     ${blocks.map((p) => (p.startsWith('@') ? code(p.slice(1)) : `<p>${esc(p)}</p>`)).join('')}
     ${supplement(id)}</section>`,
      )
      .join('')}
    <div class="pager">${idx ? `<a href="#${pages[idx - 1].slug}">← ${pages[idx - 1].name}</a>` : ''}
    <a href="#${pages[idx + 1]?.slug || 'home'}">${pages[idx + 1]?.name || 'Yukiori'} →</a></div>
   </article><aside class="toc"><strong>${title}</strong>${toc}</aside>
  </div>`
}
function openInfo(panel) {
  const license=panel==='license'
  const name=license?'Mozilla Public License 2.0':'Project Yukiori'
  dialog.className='info'
  dialog.setAttribute('aria-label',name)
  dialog.innerHTML=`<div class="query"><b>${name}</b><button>Esc</button></div>
    <div class="paper">${license ? '<pre>'+esc(licenseText)+'<br>Three.js · MIT<br>'+esc(threeLicense)+'</pre>' :
     `<h2>Yukiori · 雪织</h2><p>${t('Yukiori 提供角色与场景运行时，MikuDance Advance 是建立在它之上的动画创作工具。','Yukiori provides a runtime for characters and scenes. MikuDance Advance is the animation editor built on top of it.','Yukiori はキャラクターとシーンのランタイムです。その上に構築したアニメーション制作ツールが MikuDance Advance です。')}</p>
     <p>${t('本站依据以下 MDA 源码版本编写，演示使用浏览器计算。','This guide follows the MDA revision below. The demos run in your browser.','このガイドは下記の MDA コミットに基づきます。デモはブラウザー上で計算されます。')}</p>
     <code>${source.sha}</code><p>GitHub · Project-Yukiori</p><p>Copyright © 2026 luochen Yukitsune</p>
     <button data-panel="license" class="textlink">MPL-2.0 ${icon('arrow')}</button>`}</div>`
  $('dialog .query button').onclick=()=>dialog.close()
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
  if(!dialog.open)dialog.showModal()
  $('dialog .query button').focus()
}
function openSearch() {
  closeMenus()
  dialog.className = ''
  dialog.innerHTML = `<div class="query">${icon('search')}<input aria-label="${search()}" placeholder="${search()}" autofocus><button>Esc</button></div><div id="matches"></div>`
  dialog.setAttribute('aria-label', search())
  const input = $('dialog input'),
    box = $('#matches')
  const data = pages.flatMap((p) =>
    p.sections.map(([id, title, ...rows]) => ({
      url: '#' + p.slug + '/' + id,
      title,
      group: p.name,
      excerpt: rows.find(r=>!r.startsWith('@')),
      body: [
        p.name,
        p.intro,
        title,
        ...rows.map((s) => (s.startsWith('@') ? fileOf(s.slice(1)) + ' ' + source[s.slice(1)] : s)),
      ]
        .join(' ')
        .toLowerCase(),
    })),
  )
  data.push(...[
    ['character',t('PMX 角色预览','Preview a PMX','PMX モデル表示'),'WebGL 2'],
    ['studio',t('运动曲线','Easing curves','補間曲線'),'cubic-bezier'],
    ['lab',t('同帧切换动作','Switch clips','モーション切替'),'VMD H03'],
    ['drivers',t('时间轴与实时驱动','Timeline and real time','タイムラインとリアルタイム'),'Advance SampleAt']
  ].map(([id,title,terms])=>({url:'#'+id,group:demo(),title,body:(title+' '+terms+' '+demo()).toLowerCase()})))
  let pick = 0
  function update() {
    const keys = input.value.trim().toLowerCase().split(/\s+/)
    const results = keys[0]
      ? data
          .filter((d) => keys.every((k) => d.body.includes(k)))
          .sort(
            (a, b) =>
              Number(b.title.toLowerCase().includes(keys[0])) -
              Number(a.title.toLowerCase().includes(keys[0])),
          )
      : pages.map((p) => ({ url: '#' + p.slug, title: p.name, group: docs() }))
    box.innerHTML =
      results
        .map(
          (d, i) =>
            `<a class="${i ? '' : 'on'}" href="${d.url}"><small>${d.group}</small><span>${esc(d.title)}${d.excerpt ? '<em>'+esc(d.excerpt)+'</em>' : ''}</span> ${icon('arrow')}</a>`,
        )
        .join('') ||
      `<p>${t('没有匹配内容，试试 PMX 或 NU1101', 'No results. Try PMX or NU1101.', '該当なし。PMX や NU1101 をお試しください。')}</p>`
    pick = 0
    box.scrollTop = 0
  }
  input.oninput = update
  update()
  input.onkeydown = (e) => {
    const list = $$('#matches a')
    if (!list.length) return
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault()
      list[pick].click()
    }
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault()
      list[pick].className = ''
      pick = (pick + list.length + (e.key === 'ArrowDown' ? 1 : -1)) % list.length
      list[pick].className = 'on'
      list[pick].scrollIntoView({ block: 'nearest' })
    }
  }
  $('dialog button').onclick = () => dialog.close()
  dialog.onclick = (e) => {
    if (e.target === dialog || e.target.closest('a')) dialog.close()
  }
  dialog.showModal()
}
async function copy(b) {
  const text = source[b.dataset.copy],
    span = b.querySelector('span')
  let ok = false
  try {
    await navigator.clipboard.writeText(text)
    ok = true
  } catch {
    const field = document.createElement('textarea')
    field.value = text
    field.style = 'position:fixed;top:0;opacity:0'
    document.body.append(field)
    field.select()
    try {
      ok = document.execCommand('copy')
    } catch {}
    field.remove()
    b.focus({ preventScroll: true })
  }
  if (!ok) {
    const range = document.createRange()
    range.selectNodeContents(b.closest('figure').querySelector('code'))
    getSelection().removeAllRanges()
    getSelection().addRange(range)
  }
  span.textContent = ok ? t('已复制', 'Copied', 'コピー済み') : 'Ctrl+C'
  clearTimeout(b.timer)
  b.timer = setTimeout(() => (span.textContent = t('复制', 'Copy', 'コピー')), 1900)
}
function bindHome() {
  initOverview()
  const stopStudio = initStudio()
  const stop = initScene(),
    halt = initLab()
  cleanup = () => {
    stop()
    halt()
    stopStudio()
  }
}
let releaseCharacter = () => {}
function render() {
  releaseCharacter()
  releaseCharacter = () => {}
  cleanup()
  const [route, id] = location.hash.slice(1).split('/')
  root.lang = languages[lang]
  pages = handbook()
  current = pages.find((p) => p.slug === route)
  document.title = current ? current.name + ' · Yukiori' : 'Yukiori — Bring Virtual Characters to Life.'
  header()
  main.innerHTML =
    (current ? article() : home()) +
    `<footer><a href="#home">${brand}</a><button data-panel="license">MPL-2.0</button> ${about()}</footer>`
  main.focus({ preventScroll: true })
  if (!current) {
    bindHome()
    releaseCharacter = initCharacter()
    window.onscroll = null
  } else {
    initWidgets()
    cleanup = () => {}
    window.onscroll = () => {
      const sections = $$('article section')
      const distance = Math.max(document.documentElement.scrollHeight - innerHeight, 1)
      $('.reading').style.transform = 'scaleX('+clamp(scrollY/distance,0,1)+')'
      let active = sections.findLastIndex((s) => s.getBoundingClientRect().top <= 160)
      if (innerHeight + scrollY >= document.body.scrollHeight - 1) active = sections.length - 1
      $$('.toc a').forEach((l, i) => l.classList.toggle('on', i === Math.max(0, active)))
    }
  }
  const target =
    ['character','lab','studio','drivers'].includes(route) ? document.getElementById(route) : current && id ? $$('article section').find((s) => s.id === id) : null
  if (target) {
    target.tabIndex = -1
    target.focus({ preventScroll: true })
    target.scrollIntoView()
  } else window.scrollTo(0, 0)
  window.onscroll?.()
}
function navigate() {
  const [slug, id] = location.hash.slice(1).split('/')
  const anchor =
    slug === current?.slug
      ? $$('article section').find((s) => s.id === id)
      : !current && ['character','lab','studio','drivers'].includes(slug)
        ? document.getElementById(slug)
        : null
  if (!anchor) return render()
  const details = $('article details')
  if (details) details.open = false
  anchor.tabIndex = -1
  anchor.focus({ preventScroll: true })
  anchor.scrollIntoView()
}
window.addEventListener('hashchange', navigate)
document.addEventListener('click', (e) => {
  const a = e.target.closest('a')
  if (a || !e.target.closest('.pop')) closeMenus()
  if (a?.hash && a.getAttribute('href') === location.hash) {
    e.preventDefault()
    navigate()
  }
  const panel = e.target.closest('[data-panel]')
  if (panel) openInfo(panel.dataset.panel)
  const copyBtn = e.target.closest('[data-copy]')
  if (copyBtn) copy(copyBtn)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const trigger = $('.pop button[aria-expanded=true]')
    closeMenus()
    trigger?.focus()
  }
  if ((((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || e.key === '/') && !dialog.open && !e.target.matches('input,select,textarea')) {
    e.preventDefault()
    openSearch()
  }
})
document.addEventListener('focusin', (e) => {
  if (!e.target.closest('.pop')) closeMenus()
})
document.addEventListener('pointermove', (e) => {
  if (reduce.matches) return
  const el = e.target.closest('header,.actions a,.console')
  if (!el) return
  const r = el.getBoundingClientRect()
  el.style.setProperty('--mx', e.clientX - r.x + 'px')
  el.style.setProperty('--my', e.clientY - r.y + 'px')
})
history.scrollRestoration = 'manual'
render()
