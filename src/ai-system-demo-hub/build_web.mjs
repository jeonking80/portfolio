// 사용법: node src/ai-system-demo-hub/build_web.mjs <PretendardVariable.ttf 경로> [fonttools·brotli가 설치된 python]
// 허브 PDF 원본(ai-system-demo-hub.html)의 순서·수치·링크에 프로젝트별 본문(details.mjs, 각 프로젝트 PDF 원본)을 더해
// docs/ai-system-demo-hub/ 웹 페이지(첫 화면 → 카테고리 → 프로젝트 상세)를 만듭니다. python에는 fonttools·brotli·Pillow, 시스템에는 pdfimages가 필요합니다.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { DETAILS, FROM_HTML } from './details.mjs';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [font, python = 'python3'] = process.argv.slice(2);
if (!font) throw new Error('PretendardVariable.ttf 경로를 넣어 주세요 (npm 패키지 pretendard 에 들어 있습니다).');
const dir = fileURLToPath(new URL('../../docs/ai-system-demo-hub/', import.meta.url));
const SITE = 'https://jeonking80.github.io/portfolio/';
const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(new URL('./ai-system-demo-hub.html', import.meta.url).href);
const hub = await page.evaluate(() => {
  const t = (el, s) => el.querySelector(s).textContent.replace(/\s+/g, ' ').trim();
  const links = el => [...el.querySelectorAll('a')].map(a => [a.textContent.trim(), a.getAttribute('href')]);
  return {
    who: t(document, '.hero-eyebrow'), title: t(document, 'h1'), lead: t(document, '.hero p'),
    cards: [...document.querySelectorAll('.card')].map(c => ({
      title: t(c, '.card-title'), status: t(c, '.status'), desc: t(c, '.card-desc'), links: links(c.querySelector('.link-row')),
      rows: [...c.querySelectorAll('tbody tr')].map(r => ({ name: t(r, '.name'), desc: t(r, 'td:nth-child(2)'), links: links(r) })),
      figs: [...c.querySelectorAll('.metric-box')].map(m => [t(m, '.metric-val'), t(m, '.metric-lbl')]),
    })),
    rules: [...document.querySelectorAll('.prin-card')].map(p => [t(p, '.prin-title'), t(p, '.prin-body')]),
    rulesSub: [...document.querySelectorAll('.sec-head .sub')].at(-1).textContent.trim(),
    next: [document.querySelector('.case-link').firstChild.textContent.trim(), document.querySelector('.case-link').getAttribute('href')],
  };
});

// 구조가 같은 프로젝트 PDF 원본에서 본문을 읽습니다.
const SRC = new URL('../', import.meta.url);
for (const [name, file] of Object.entries(FROM_HTML)) {
  await page.goto(new URL(file, SRC).href);
  const d = await page.evaluate(() => {
    const H = (el, s) => { const x = s ? el.querySelector(s) : el; return x ? x.innerHTML.replace(/\s+/g, ' ').trim() : ''; };
    const all = (el, s) => [...el.querySelectorAll(s)];
    const lis = el => all(el, 'li').map(x => H(x));
    const kv = el => { const c = el.cloneNode(true), h = c.querySelector('h3,h4'); const t = H(h); h.remove(); return [t, H(c)]; };
    const secs = all(document, 'h2').map(h => {
      const c = h.cloneNode(true), sub = c.querySelector('small'); sub?.remove();
      const box = h.parentElement;
      return { t: c.textContent.trim(), sub: sub ? H(sub) : '', el: box.tagName === 'SECTION' && all(box, 'h2').length > 1 ? h.nextElementSibling : box };
    });
    const table = el => { const rows = all(el, 'tr').map(x => [...x.children].map(y => H(y))); return rows; };
    const find = re => secs.find(x => re.test(x.t));
    const head = document.querySelector('header');
    const users = all(head, 'span').find(x => /^사용자/.test(x.textContent.trim())).textContent.replace(/^\s*사용자\s*/, '').trim();
    const demo = all(head, 'a').find(x => /바로 열기/.test(x.textContent));
    const period = head.querySelector('.who').lastChild.textContent.trim();
    const blocks = [], kpis = [];
    let x = find(/왜 만들었나|개발 배경/);
    const two = all(x.el, 'h3').map(h => [h.textContent.trim(), lis(h.parentElement)]);
    blocks.push({ type: 'pair', title: x.t, sub: x.sub, bad: two[0], good: two[1] });
    x = find(/실제 화면/);
    blocks.push({ type: 'shots', title: x.t, sub: x.sub, items: all(x.el, 'img').map(i => {
      let c = i.parentElement; while (!c.querySelector('.cap,figcaption')) c = c.parentElement;
      c = c.querySelector('.cap,figcaption').cloneNode(true); const b = c.querySelector('b'); const t = H(b); b.remove();
      return [i.src, t, c.textContent.replace(/\s+/g, ' ').trim()];
    }) });
    for (const f of secs.filter(x => x.el.querySelector('svg'))) blocks.push({ type: 'flow', title: f.t, sub: f.sub, html: f.el.querySelector('svg').outerHTML });
    x = find(/어떤 기술|사용 기술/);
    if (x) { const rows = table(x.el), h = all(x.el, 'th').length ? rows.shift() : null; blocks.push({ type: 'table', title: x.t, sub: x.sub, head: h || ['구분', '기술과 역할'], rows }); }
    x = find(/핵심 구현/);
    if (x) blocks.push({ type: 'cards', cols: 2, title: x.t, sub: x.sub, pills: all(x.el, '.pill').map(p => p.textContent), items: all(x.el, 'h3').map(h => kv(h.parentElement)) });
    x = find(/고친/);
    blocks.push({ type: 'cards', cols: 3, tone: 'fix', title: x.t, sub: x.sub, items: all(x.el, 'h3,h4').map(h => kv(h.parentElement)) });
    x = find(/검증 결과/);
    for (const k of all(x.el, '.kpi,.k')) kpis.push([H(k, 'b'), H(k, 'strong'), H(k, 'span')]);
    if (x.el.querySelector('table')) { const rows = table(x.el), h = rows.shift(); blocks.push({ type: 'table', title: x.t, sub: x.sub, head: h, rows }); }
    else { const p = all(x.el, 'p').at(-1).cloneNode(true), b = p.querySelector('b'), t = b.textContent.replace(/:$/, ''); b.remove(); blocks.push({ type: 'table', title: x.t, sub: x.sub, head: [t, '확인한 결과'], rows: p.innerHTML.split('·').map(y => y.split('→').map(z => z.trim())) }); }
    const role = find(/본인 역할/), lim = find(/범위와 한계/);
    const intro = [...role.el.children].find(c => c.tagName === 'P');
    const rl = lis(role.el).length ? lis(role.el) : all(role.el, 'h3').map(h => { const [t, b] = kv(h.parentElement); return `<b>${t.replace(/^\d+\. /, '')}:</b> ${b}`; });
    blocks.push({ type: 'two', left: ['본인 역할', role.sub, rl, intro ? H(intro) : ''], right: [lim.t, lim.sub, lis(lim.el)] });
    return { period, users, lead: H(head.querySelector('p')), demo: demo?.href, kpis, blocks };
  });
  DETAILS[name] = d;
}
for (const b of Object.values(DETAILS).flatMap(d => d.blocks)) if (b.svg) b.html = readFileSync(new URL(b.svg, SRC), 'utf8').match(/<svg[\s\S]*?<\/svg>/)[0];
await browser.close();

// 'PDF 내에서 클릭할 수 있습니다' 안내는 웹 페이지에 맞지 않아 뺍니다.
const lead = hub.lead.replace(/ 모든 파란색·청록색 링크는.*$/, '');
const HUB_PDF = 'href="../pdfs/ai-system-demo-hub.pdf" download="전우석_산업별_AI_시스템_데모_포트폴리오.pdf"';

const line = d => `<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
const svg = (id, d, box = 24) => `<symbol id="i-${id}" viewBox="0 0 ${box} ${box}">${d}</symbol>`;
const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[
  svg('pdf', line('<path d="M14 2.8H7A2.2 2.2 0 0 0 4.8 5v14A2.2 2.2 0 0 0 7 21.2h10a2.2 2.2 0 0 0 2.2-2.2V8z"/><path d="M14 2.8V8h5.2"/>') + '<text x="12" y="17.3" text-anchor="middle" font-size="6.2" font-weight="800" letter-spacing="0" fill="currentColor">PDF</text>'),
  svg('play', line('<circle cx="12" cy="12" r="9.2"/>') + '<path d="M10 8.3v7.4l6-3.7z" fill="currentColor"/>'),
  svg('web', line('<circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8c5 5.2 5 13.2 0 18.4-5-5.2-5-13.2 0-18.4z"/>')),
  svg('github', '<path fill="currentColor" d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/>', 16),
].join('')}</svg>`;
const icon = id => `<svg class="i" aria-hidden="true"><use href="#i-${id}"/></svg>`;
// 서버에 올라간 PDF는 상대 주소로 걸어야 브라우저가 열지 않고 내려받습니다.
const link = name => ([t, u]) => u.endsWith('.pdf')
  ? `<a href="${e(u.replace(SITE, '../../'))}" download="전우석_${e(name.replace(/ /g, '_'))}_포트폴리오.pdf">${icon('pdf')}${e(t)}</a>`
  : u.startsWith(SITE) ? `<a href="${e(u.replace(SITE, '../../'))}">${icon('web')}${e(t)}</a>`
  : `<a href="${e(u)}" target="_blank" rel="noopener">${icon(u.includes('github.com/') ? 'github' : u.includes('drive.google') ? 'play' : 'web')}${e(t)}</a>`;

// 화면 이미지는 폭 1600px 이하 webp로 줄여 img/ 에 둡니다.
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
mkdirSync(join(dir, 'img'), { recursive: true });
const tmp = mkdtempSync(join(tmpdir(), 'hub-'));
const ID = { 'IT Ops Lab': 'it-ops-lab', 'QC Trace': 'qc-trace', 'WMS Lite': 'wms-lite', 'HMI-MES': 'hmi-mes', 'TradeFlow AI': 'tradeflow-ai', '스마트배차': 'smart-dispatch', 'DemandLens AI': 'demandlens-ai', 'LegalAI Workspace': 'legal-ai', 'Campus Data Platform': 'campus-data-platform', 'PortTrust': 'porttrust' };
const jobs = [];
for (const [name, d] of Object.entries(DETAILS)) for (const b of d.blocks.filter(b => b.type === 'shots')) b.items.forEach((it, i) => {
  let src = it[0];
  if (src.startsWith('PDF:')) {
    const [, pdf, n] = src.split(':');
    execFileSync('pdfimages', ['-png', join(ROOT, 'docs/pdfs', `${pdf}.pdf`), join(tmp, pdf)]);
    src = join(tmp, `${pdf}-00${n}.png`);
  } else src = src.startsWith('file:') ? fileURLToPath(src) : join(ROOT, src);
  it[0] = `${ID[name]}-${i + 1}.webp`;
  jobs.push([src, join(dir, 'img', it[0]), it[0]]);
});
const SIZE = JSON.parse(execFileSync(python, ['-c', `import sys,json
from PIL import Image
o={}
for s,d,k in json.loads(sys.argv[1]):
    i=Image.open(s).convert('RGB')
    if i.width>1600: i=i.resize((1600,round(i.height*1600/i.width)),Image.LANCZOS)
    i.save(d,'WEBP',quality=84,method=6); o[k]=i.size
print(json.dumps(o))`, JSON.stringify(jobs)], { encoding: 'utf8' }));

const strip = s => s.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '');
const headOf = b => `<div class="bh"><h2>${b.title}</h2>${b.sub ? `<p>${b.sub}</p>` : ''}</div>`;
const pills = p => p?.length ? `<ul class="tech" aria-label="사용 기술">${p.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
const list = l => `<ul class="list">${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
let uid = 0;
const BLOCK = {
  pair: b => `${headOf(b)}<div class="pair"><div><h3>${b.bad[0]}</h3>${list(b.bad[1])}</div><div class="good"><h3>${b.good[0]}</h3>${list(b.good[1])}</div></div>`,
  // 가로로 긴 화면은 한 줄을 다 쓰고, 나머지는 두 장씩 놓습니다.
  shots: b => { const wide = b.items.map(([f], i) => i === 0 || SIZE[f][0] / SIZE[f][1] > 2.9); let run = 0;
    b.items.forEach((x, i) => { if (wide[i]) { if (run % 2) wide[i - 1] = true; run = 0; } else run++; }); if (run % 2) wide[b.items.length - 1] = true;
    return `${headOf(b)}<div class="shots">${b.items.map(([f, t, c], i) => `<figure${wide[i] ? ' class="wide"' : ''}><a href="../img/${f}" aria-label="${e(strip(t))} 크게 보기"><img src="../img/${f}" width="${SIZE[f][0]}" height="${SIZE[f][1]}" alt="${e(strip(t))} 화면" loading="lazy" decoding="async"></a><figcaption><b>${t}</b>${c}</figcaption></figure>`).join('')}</div>`; },
  flow: b => { const u = `f${++uid}`; return `${headOf(b)}<div class="flow" tabindex="0" role="group" aria-label="${e(b.title)} 그림">${b.html.replace(/\bid="([^"]+)"/g, `id="${u}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${u}$1)`).replace(/ font-family="[^"]*"/g, '').replace(/(🔒|⚡|✅)️? ?/gu, '')}</div><p class="swipe">그림을 옆으로 밀면 이어서 볼 수 있습니다.</p>`; },
  steps: b => `${headOf(b)}<ol class="steps n${b.items.length}">${b.items.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>`,
  cards: b => `${headOf(b)}${pills(b.pills)}<div class="cards c${b.cols}${b.tone ? ` ${b.tone}` : ''}">${b.items.map(([t, d]) => `<div><h3>${t}</h3>${d.startsWith('<p>') ? d : `<p>${d}</p>`}</div>`).join('')}</div>`,
  table: b => `${headOf(b)}${pills(b.pills)}<table class="n${b.head.length}"><thead><tr>${b.head.map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${b.rows.map(r => `<tr>${r.map((x, i) => `<td data-h="${e(strip(b.head[i]))}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table>${b.note ? `<p class="note">${b.note}</p>` : ''}`,
  two: b => `<div class="two">${[b.left, b.right].map(([title, sub, l, intro]) => `<div>${headOf({ title, sub })}${intro ? `<p class="intro">${intro}</p>` : ''}${list(l)}</div>`).join('')}</div>`,
};
const THUMB = { 'IT Ops Lab': ['itops', 1800, 1005], 'QC Trace': ['qctrace', 1280, 900], 'WMS Lite': ['wms', 1800, 1275], 'HMI-MES': ['hmi', 1440, 1000], 'TradeFlow AI': ['tradeflow', 1440, 900], '스마트배차': ['dispatch', 1468, 750], 'DemandLens AI': ['demandlens', 1200, 850], 'LegalAI Workspace': ['legalai', 1800, 844], 'Campus Data Platform': ['campus', 1740, 978], 'PortTrust': ['porttrust', 1800, 1209] };
const thumb = (name, up) => { const [id, w, h] = THUMB[name]; return `<span class="pic"><img src="${up}ai-agent-cases/img/${id}.webp" width="${w}" height="${h}" alt="" decoding="async"></span>`; };

// 카테고리 6개. 프로젝트가 하나뿐인 카테고리는 목록을 거치지 않고 바로 상세로 갑니다.
const CATS = hub.cards.map(c => {
  const [no, rest] = c.title.split(/ · (.*)/s);
  if (c.rows.length) return { no, name: rest.replace(/ \(.*/, ''), slug: 'enterprise', desc: c.desc, links: c.links, items: c.rows.map(r => ({ name: r.name, desc: r.desc, kpis: DETAILS[r.name].kpis, links: DETAILS[r.name].demo ? [...r.links, ['공개 데모', DETAILS[r.name].demo]] : r.links })) };
  const [name, item] = rest.split(' | ');
  // PortTrust는 허브 수치와 PDF 수치가 같아 설명이 있는 PDF 쪽을 씁니다.
  return { no, name, slug: ID[item], items: [{ name: item, desc: c.desc, kpis: DETAILS[item].kpis?.length ? DETAILS[item].kpis : c.figs, links: c.links }] };
});
const FLAT = CATS.flatMap(c => c.items.map(p => ({ ...p, cat: c, slug: ID[p.name] })));

const doc = ({ up, title, desc, main, script = '' }) => `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)} — 전우석</title>
<meta name="description" content="${e(desc)}">
<link rel="preload" href="${up}pretendard-subset.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}style.css">
<!-- 자동 생성 파일입니다. src/ai-system-demo-hub/ 의 원본을 고친 뒤 build_web.mjs 를 실행하세요. -->
</head>
<body>
${sprite}
${main}
${script}</body>
</html>
`;
const crumb = list => `<nav class="crumb" aria-label="현재 위치"><ol>${list.map(([t, u]) => `<li>${u ? `<a href="${u}">${e(t)}</a>` : `<span aria-current="page">${e(t)}</span>`}</li>`).join('')}</ol></nav>`;
const HOME = [hub.title, '../'];
const pages = {};

pages[''] = doc({ up: '', title: hub.title, desc: lead, main: `<header class="hero"><div><p class="eyebrow">${e(hub.who)}</p><h1>${e(hub.title)}</h1><p class="lead">${e(lead)}</p>
<p class="acts"><a class="pill" ${HUB_PDF}>${icon('pdf')}PDF로 받기</a></p></div></header>
<main class="page">
<ul class="tiles">${CATS.map(c => `<li><a href="${c.slug}/">${thumb(c.items[0].name, '../')}<span class="tx"><small><b>${c.no}</b>${c.items.length > 1 ? `프로젝트 ${c.items.length}개` : e(c.items[0].name)}</small><strong>${e(c.name)}</strong><span>${c.items.length > 1 ? c.items.map(p => `<u>${e(p.name)}</u>`).join(' · ') : strip(DETAILS[c.items[0].name].lead)}</span><em>${c.items.length > 1 ? '프로젝트 보기' : '자세히 보기'} →</em></span></a></li>`).join('\n')}</ul>
<section class="rules"><h2>공통 개발 원칙</h2><p>${e(hub.rulesSub)}</p>
<div class="cards c3">${hub.rules.map(([t, d]) => `<div><h3>${e(t)}</h3><p>${e(d)}</p></div>`).join('')}</div></section>
<a class="next" href="${e(hub.next[1].replace(SITE, '../'))}">${e(hub.next[0])}<span>웹페이지 보기 →</span></a>
</main>` });

for (const c of CATS.filter(c => c.items.length > 1)) pages[c.slug] = doc({ up: '../', title: c.name, desc: c.desc, main: `${crumb([HOME, [c.name]])}
<main class="page"><header class="top"><p class="sector"><b>${c.no}</b>프로젝트 ${c.items.length}개</p><h1 class="name">${e(c.name)}</h1><p class="lead">${e(c.desc)}</p>
<div class="links">${c.links.map(link('기업현장시스템')).join('')}</div></header>
<ul class="rows">${c.items.map((p, i) => `<li><a href="../${ID[p.name]}/">${thumb(p.name, '../../')}<span class="tx"><small>${c.no}-${i + 1}</small><strong>${e(p.name)}</strong><span>${strip(DETAILS[p.name].lead)}</span><em>자세히 보기 →</em></span></a></li>`).join('\n')}</ul></main>` });

const SPY = `<script>
{
  // 지금 읽는 항목을 목록에 표시합니다. 화면 위쪽 20% 선까지 올라온 마지막 항목이 기준입니다.
  const bar = document.querySelector('.side');
  const tabs = [...bar.querySelectorAll('a')].map(a => [a, document.querySelector(a.hash)]);
  let last;
  const mark = () => {
    const end = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const [now] = end ? tabs.at(-1) : tabs.findLast(([, s]) => s.getBoundingClientRect().top <= innerHeight * .2) || [];
    if (now === last) return;
    last?.removeAttribute('aria-current');
    now?.setAttribute('aria-current', 'true');
    if (now) { const a = now.getBoundingClientRect(), b = bar.getBoundingClientRect(); bar.scrollLeft += a.left - b.left - (b.width - a.width) / 2; }
    last = now;
  };
  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  mark();
  // 화면 사진을 누르면 크게 보여 줍니다.
  const box = document.querySelector('.zoom'), big = box.querySelector('img');
  for (const a of document.querySelectorAll('.shots a')) a.addEventListener('click', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault(); big.src = a.href; big.alt = a.firstChild.alt; box.showModal();
  });
  box.addEventListener('click', ev => { if (ev.target !== big) box.close(); });
  // 시연 영상은 페이지를 옮기지 않고 이 창에서 재생합니다. 누를 때만 불러오고, 닫으면 지워서 소리를 멈춥니다.
  const player = document.querySelector('.player'), frame = player.querySelector('.frame'), title = player.querySelector('b').textContent;
  const video = document.querySelector('.links a[href*="drive.google.com/file/"]');
  if (history.state?.video) history.replaceState(null, '');
  video?.addEventListener('click', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault();
    const f = document.createElement('iframe');
    f.src = video.href.replace(/\\/view.*/, '/preview');
    f.title = title;
    f.allow = 'autoplay; fullscreen';
    f.allowFullscreen = true;
    // 뒤로 가기를 누르면 목록으로 나가지 않고 영상만 닫히게 합니다.
    history.pushState({ video: true }, '');
    frame.replaceChildren(f);
    player.querySelector('a').href = video.href;
    player.showModal();
  });
  player.addEventListener('close', () => { frame.replaceChildren(); if (history.state?.video) history.back(); });
  player.addEventListener('click', ev => { if (ev.target === player || ev.target.closest('button')) player.close(); });
  addEventListener('popstate', () => { if (player.open) player.close(); });
}
</script>
`;
FLAT.forEach((p, i) => {
  const d = DETAILS[p.name], c = p.cat, many = c.items.length > 1;
  const go = (q, cls, label) => q ? `<a class="${cls}" href="../${q.slug}/"><small>${label}</small>${e(q.name)}</a>` : `<a class="${cls}" href="../"><small>${label}</small>전체 목록</a>`;
  const nav = d.blocks.map((b, k) => `<li><a href="#s${k + 1}">${b.type === 'two' ? `${b.left[0].replace(/과 개발 방식/, '')} · 한계` : b.title}</a></li>`).join('');
  pages[p.slug] = doc({ up: '../', title: p.name, desc: strip(d.lead), script: SPY, main: `${crumb([HOME, ...(many ? [[c.name, `../${c.slug}/`]] : []), [p.name]])}
<div class="page"><header class="top"><p class="sector"><b>${c.no}${many ? `-${c.items.indexOf(c.items.find(x => x.name === p.name)) + 1}` : ''}</b>${e(c.name)}</p><h1 class="name">${e(p.name)}</h1>
<p class="lead">${d.lead}</p>
<p class="meta"><span><b>사용자</b>${d.users}</span>${d.period ? `<span><b>기간</b>${d.period.replace(/^개인 프로젝트 · /, '')}</span>` : ''}</p>
<div class="links">${p.links.map(link(p.name)).join('')}</div>
<dl class="figs">${p.kpis.map(([v, k, n]) => `<div><dt>${k}${n ? `<small>${n}</small>` : ''}</dt><dd>${v}</dd></div>`).join('')}</dl></header>
<div class="shell"><nav class="side" aria-label="이 페이지의 내용"><ul>${nav}</ul></nav>
<main>${d.blocks.map((b, k) => `<section class="block" id="s${k + 1}">${BLOCK[b.type](b)}</section>`).join('\n')}</main></div>
<nav class="pager" aria-label="다른 프로젝트">${go(FLAT[i - 1], 'prev', '← 이전')}${go(FLAT[i + 1], 'nxt', '다음 →')}</nav></div>
<dialog class="zoom" aria-label="화면 크게 보기"><button type="button" aria-label="닫기">✕</button><div><img alt=""></div></dialog>
<dialog class="player" aria-labelledby="player-t"><div class="pbar"><b id="player-t">${e(p.name)} 시연 영상</b><a target="_blank" rel="noopener">드라이브에서 열기</a><button type="button" aria-label="영상 닫기">닫기</button></div><div class="frame"></div></dialog>` });
});

for (const [slug, html] of Object.entries(pages)) { mkdirSync(join(dir, slug), { recursive: true }); writeFileSync(join(dir, slug, 'index.html'), html); }
copyFileSync(new URL('./web.css', import.meta.url), join(dir, 'style.css'));
// 페이지에 쓰인 글자만 담은 글꼴을 만듭니다(OFL 1.1).
const chars = join(tmp, 'chars.txt');
writeFileSync(chars, [...new Set(Object.values(pages).join(''))].join(''));
execFileSync(python, ['-m', 'fontTools.subset', font, `--text-file=${chars}`, '--flavor=woff2', '--layout-features=*', `--output-file=${join(dir, 'pretendard-subset.woff2')}`]);
console.log('OK', Object.keys(pages).length);
