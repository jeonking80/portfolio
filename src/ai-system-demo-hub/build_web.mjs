// 사용법: node src/ai-system-demo-hub/build_web.mjs <PretendardVariable.ttf 경로> [fonttools·brotli가 설치된 python]
// 허브 PDF 원본(ai-system-demo-hub.html)의 글과 링크를 그대로 읽어 docs/ai-system-demo-hub/ 웹 페이지를 만듭니다.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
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
await browser.close();

// 'PDF 내에서 클릭할 수 있습니다' 안내는 웹 페이지에 맞지 않아 뺍니다.
const lead = hub.lead.replace(/ 모든 파란색·청록색 링크는.*$/, '');
const IMG = { 'IT Ops Lab': ['itops', 1800, 1005], 'QC Trace': ['qctrace', 1280, 900], 'WMS Lite': ['wms', 1800, 1275], 'HMI-MES': ['hmi', 1440, 1000], 'TradeFlow AI': ['tradeflow', 1440, 900], '스마트배차': ['dispatch', 1468, 750], 'DemandLens AI': ['demandlens', 1200, 850], 'LegalAI Workspace': ['legalai', 1800, 844], 'Campus Data Platform': ['campus', 1740, 978], 'PortTrust': ['porttrust', 1800, 1209] };
const TABS = ['기업·현장', '물류·배차', '데이터·AI', '리걸테크', '교육', '항만물류'];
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
  ? `<a href="${e(u.replace(SITE, '../'))}" download="전우석_${e(name.replace(/ /g, '_'))}_포트폴리오.pdf">${icon('pdf')}${e(t)}</a>`
  : u.startsWith(SITE) ? `<a href="${e(u.replace(SITE, '../'))}">${icon('web')}${e(t)}</a>`
  : `<a href="${e(u)}" target="_blank" rel="noopener">${icon(u.includes('github.com/') ? 'github' : u.includes('drive.google') ? 'play' : 'web')}${e(t)}</a>`;
const img = name => { const [id, w, h] = IMG[name]; return `<img src="../ai-agent-cases/img/${id}.webp" width="${w}" height="${h}" alt="${e(name)} 실제 화면" loading="lazy" decoding="async">`; };

const card = (c, i) => {
  const [no, rest] = c.title.split(/ · (.*)/s);
  const head = s => `<p class="sector"><b>${e(no)}</b>${e(s)} · ${e(c.status)}</p>`;
  if (c.rows.length) {
    const [name, note] = rest.match(/^(.*?) \((.*)\)$/).slice(1);
    return `<section class="wrap group" id="p${no}">${head(note)}<h2>${e(name)}</h2><p class="desc">${e(c.desc)}</p>
<ul class="rows">${c.rows.map(r => `<li><div class="pic">${img(r.name)}</div><div><h3>${e(r.name)}</h3><p>${e(r.desc)}</p></div><div class="to">${r.links.map(link(r.name)).join('')}</div></li>`).join('\n')}</ul>
<div class="links">${c.links.map(link('기업현장시스템')).join('')}</div></section>`;
  }
  const [sector, name] = rest.split(' | ');
  return `<section class="wrap one" id="p${no}"><div>${head(sector)}<h2>${e(name)}</h2><p class="desc">${e(c.desc)}</p>
<dl class="figs">${c.figs.map(([v, l]) => `<div><dt>${e(l)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
<div class="links">${c.links.map(link(name)).join('')}</div></div>
<div class="shot">${img(name)}${name === '스마트배차' ? '<img class="phone" src="../ai-agent-cases/img/dispatch-phone.webp" width="380" height="758" alt="" loading="lazy" decoding="async">' : ''}</div></section>`;
};

const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(hub.title)} — 전우석</title>
<meta name="description" content="${e(lead)}">
<link rel="preload" href="pretendard-subset.woff2" as="font" type="font/woff2" crossorigin>
<!-- 자동 생성 파일입니다. src/ai-system-demo-hub/ai-system-demo-hub.html 을 고친 뒤 build_web.mjs 를 실행하세요. -->
<style>
${readFileSync(new URL('./web.css', import.meta.url), 'utf8')}</style>
</head>
<body id="top">
${sprite}
<nav class="top" aria-label="주 메뉴"><div><a class="me" href="#top">전우석</a><div class="tabs">${hub.cards.map((c, i) => `<a href="#p${c.title.slice(0, 2)}">${e(TABS[i])}</a>`).join('')}</div><a class="pill" ${HUB_PDF}>PDF 다운로드</a></div></nav>
<main>
<header class="hero"><p class="eyebrow">${e(hub.who)}</p><h1>${e(hub.title)}</h1><p class="lead">${e(lead)}</p>
<p class="acts"><a class="pill" href="#p01">프로젝트 보기</a><a class="more" ${HUB_PDF}>${icon('pdf')}PDF 다운로드</a></p></header>

${hub.cards.map(card).join('\n\n')}

<section class="rules"><div class="wrap"><h2>공통 개발 원칙</h2><p class="desc">${e(hub.rulesSub)}</p>
<ol>${hub.rules.map(([t, d]) => `<li><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ol>
<a class="next" href="${e(hub.next[1].replace(SITE, '../'))}">${e(hub.next[0])}<span>웹페이지 보기 →</span></a>
<p class="who">${e(hub.who)}</p></div></section>
</main>
<script>
{
  // 지금 보이는 구역의 탭을 표시합니다. 화면 위쪽 40% 선을 지나는 구역이 기준입니다.
  const bar = document.querySelector('.tabs');
  const tabs = [...bar.children].map(a => [a, document.querySelector(a.hash)]);
  let last;
  const mark = () => {
    const y = innerHeight * .4;
    const [now] = tabs.find(([, s]) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }) || [];
    if (now === last) return;
    last?.removeAttribute('aria-current');
    now?.setAttribute('aria-current', 'true');
    if (now) bar.scrollLeft = now.offsetLeft - bar.offsetLeft - (bar.clientWidth - now.offsetWidth) / 2;
    last = now;
  };
  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  mark();
}
</script>
</body>
</html>
`;
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, 'index.html'), html);
// 페이지에 쓰인 글자만 담은 글꼴을 만듭니다(OFL 1.1).
const chars = join(mkdtempSync(join(tmpdir(), 'font-')), 'chars.txt');
writeFileSync(chars, [...new Set(html)].join(''));
execFileSync(python, ['-m', 'fontTools.subset', font, `--text-file=${chars}`, '--flavor=woff2', '--layout-features=*', `--output-file=${join(dir, 'pretendard-subset.woff2')}`]);
console.log('OK');
