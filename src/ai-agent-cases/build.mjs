// 사용법: node src/ai-agent-cases/build.mjs <PretendardVariable.ttf 경로> [fonttools·brotli·pillow가 설치된 python]
// docs/index.html (첫 화면), docs/ai-agent-cases/ (글꼴, 예전 주소 이동) 와 docs/pdfs/ai-agent-cases.pdf 를 만듭니다. 화면 이미지는 images.py 로 만듭니다.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { flow, groups, principles } from './content.mjs';

const [font, python = 'python3'] = process.argv.slice(2);
if (!font) throw new Error('PretendardVariable.ttf 경로를 넣어 주세요 (npm 패키지 pretendard 에 들어 있습니다).');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dir = resolve(root, 'docs/ai-agent-cases');
const page0 = resolve(root, 'docs/index.html');
const pdf = resolve(root, 'docs/pdfs/ai-agent-cases.pdf');
const WEB = 'https://jeonking80.github.io/portfolio/';
const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const read = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const all = groups.flatMap(g => g.items);
const SIZE = { legalai: [1800, 844], demandlens: [1200, 850], tradeflow: [1440, 900], campus: [1740, 978], hmi: [1440, 1000], dispatch: [1468, 750], porttrust: [1800, 1209], itops: [1800, 1005], qctrace: [1280, 900], wms: [1800, 1275] };

// 서버에 올라간 PDF는 상대 주소로 걸어야 브라우저가 열지 않고 내려받습니다.
const MINE = './pdfs/ai-agent-cases.pdf';
const MINE_NAME = '전우석_AI에이전트_자동화_사례.pdf';
const FILES = [
  ['AI 에이전트 자동화 사례', '이 페이지의 PDF 버전', MINE, MINE_NAME],
  ['산업별 AI·시스템 데모', '전체 프로젝트 허브', './pdfs/ai-system-demo-hub.pdf', '전우석_산업별_AI_시스템_데모_포트폴리오.pdf'],
  ['멜리고 에셋 스토어', '웹 스토어 구축 포트폴리오', './meligo-store/pdfs/meligo-asset-store-portfolio.pdf', '전우석_멜리고_에셋스토어_포트폴리오.pdf'],
];
const SITE = 'https://jeonking80.github.io/portfolio/';
const svg = (id, d, box = 24) => `<symbol id="i-${id}" viewBox="0 0 ${box} ${box}">${d}</symbol>`;
const line = d => `<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${[
  svg('pdf', line('<path d="M14 2.8H7A2.2 2.2 0 0 0 4.8 5v14A2.2 2.2 0 0 0 7 21.2h10a2.2 2.2 0 0 0 2.2-2.2V8z"/><path d="M14 2.8V8h5.2"/>') + '<text x="12" y="17.3" text-anchor="middle" font-size="6.2" font-weight="800" letter-spacing="0" fill="currentColor">PDF</text>'),
  svg('down', line('<path d="M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 20h14"/>')),
  svg('mail', line('<rect x="2.8" y="5" width="18.4" height="14" rx="2.4"/><path d="m3.5 7 8.5 6 8.5-6"/>')),
  svg('phone', line('<rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M10.8 18.3h2.4"/>')),
  svg('play', line('<circle cx="12" cy="12" r="9.2"/>') + '<path d="M10 8.3v7.4l6-3.7z" fill="currentColor"/>'),
  svg('web', line('<circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8c5 5.2 5 13.2 0 18.4-5-5.2-5-13.2 0-18.4z"/>')),
  svg('github', '<path fill="currentColor" d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/>', 16),
].join('')}</svg>`;
const icon = id => `<svg class="i" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const kind = (t, u) => u.endsWith('.pdf') ? 'pdf' : u.includes('github.com/') ? 'github' : u.includes('drive.google') ? 'play' : 'web';
const link = p => ([t, u]) => u.endsWith('.pdf')
  ? `<a href="${e(u.replace(SITE, './'))}" download="전우석_${e((FILES.find(f => u.endsWith(f[2].slice(2))) || [])[3]?.slice(4, -4) || p.name.replace(/ /g, '_') + '_포트폴리오')}.pdf">${icon('pdf')}${e(t)}</a>`
  : `<a href="${e(u)}" target="_blank" rel="noopener">${icon(kind(t, u))}${e(t)}</a>`;

const img = (id, alt = '', lazy = true) => `<img src="ai-agent-cases/img/${id}.webp" width="${SIZE[id][0]}" height="${SIZE[id][1]}" alt="${e(alt)}"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
const phone = '<img class="phone" src="ai-agent-cases/img/dispatch-phone.webp" width="380" height="758" alt="" loading="lazy" decoding="async">';
const steps = `<ol class="flow">${flow.map(([w, t, d]) => `<li${w === '사람' ? ' class="me"' : ''}><span>${e(w)}</span><b>${e(t)}</b><small>${e(d)}</small></li>`).join('')}</ol>`;
const shot = p => p.id === 'meligo' ? `<div class="shot diagram">${steps}</div>` : `<div class="shot s-${p.id}">${img(p.id, p.name + ' 실제 화면')}${p.id === 'dispatch' ? phone : ''}</div>`;
const figs = p => `<dl class="figs">${p.figs.map(([v, l]) => `<div><dt>${e(l)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`;

const tile = p => `<a class="tile t-${p.id}" href="#${p.id}" data-open>
<div class="copy"><h3>${e(p.name)}</h3><p class="claim">${e(p.claim)}</p><p class="key"><b>${e(p.key[0])}</b>${e(p.key[1])}</p></div>
<div class="pic">${img(p.id)}${p.id === 'dispatch' ? phone : ''}</div><span class="plus" aria-hidden="true"></span></a>`;

const sheet = (p, i) => {
  const near = [all[i - 1], all[i + 1]];
  return `<dialog class="sheet" id="${p.id}" aria-labelledby="${p.id}-t"><div class="bar"><span>${e(p.name)}</span><button type="button" class="x" aria-label="닫기"></button></div>
<article>
<header class="head"><p class="tag">${e(p.tag)}</p><h2 id="${p.id}-t">${e(p.name)}</h2><p class="claim">${e(p.claim)}</p><p class="lead">${e(p.lead)}</p></header>
<p class="links">${p.links.map(link(p)).join('')}</p>
${shot(p)}
${figs(p)}
<div class="a"><section class="why"><h3>해결하려던 문제</h3><p>${e(p.problem)}</p></section>
<section><h3>구조</h3><ul class="how">${p.how.map(([t, d]) => `<li><b>${e(t)}</b> ${e(d)}</li>`).join('')}</ul></section></div>
<section class="b"><h3>찾은 결함과 해결</h3>${p.fixes.map(([a, b]) => `<div class="fix"><p>${e(a)}</p><p>${e(b)}</p></div>`).join('')}</section>
<div class="c"><section><h3>제가 맡은 일</h3><p>${e(p.human)}</p></section>
<section><h3>남은 한계</h3><ul class="limits">${p.limits.map(x => `<li>${e(x)}</li>`).join('')}</ul></section></div>
<nav class="near" aria-label="다른 프로젝트">${near.map((n, k) => n ? `<a href="#${n.id}" data-open><small>${k ? '다음' : '이전'}</small>${e(n.name)}</a>` : '<span></span>').join('')}</nav>
<p class="home"><a href="#top">요약으로 돌아가기</a></p>
</article></dialog>`;
};

const [one, two, three] = groups;
const mel = one.items[0];
const cell = p => `<a href="#${p.id}">${p.id === 'meligo' ? '<i class="blank"><b>AI</b><b>AI</b><b class="me">사람</b></i>' : `<i>${img(p.id)}</i>`}<strong>${e(p.name)}</strong><b>${e(p.key[0])}</b><span>${e(p.key[1])}</span></a>`;

const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AI 에이전트 개발·업무 자동화 사례 — 전우석</title>
<meta name="description" content="AI 에이전트로 개발하고 업무를 자동화한 11개 시스템의 구조, 결함과 해결, 검증 수치, 한계를 정리한 전우석의 사례집입니다.">
<link rel="preload" href="ai-agent-cases/pretendard-subset.woff2" as="font" type="font/woff2" crossorigin>
<!-- 자동 생성 파일입니다. src/ai-agent-cases/content.mjs 를 고친 뒤 build.mjs 를 실행하세요. -->
<style>
${read('./style.css')}</style>
</head>
<body id="top">
${sprite}
<nav class="top" aria-label="주 메뉴"><div><a class="me" href="#top">전우석</a><a href="#case-1">개발 체계</a><a href="#case-2">업무 자동화 AI</a><a href="#case-3">현장 시스템</a><a class="pill" href="${MINE}" download="${MINE_NAME}">PDF 다운로드</a></div></nav>
<main>
<header class="hero">
<p class="eyebrow">AI 에이전트 기반 개발·업무 자동화 사례</p>
<h1>AI가 만들고,<br>사람이 결정합니다.</h1>
<p class="lead">구현은 AI 에이전트에게 맡기고, 규칙과 권한과 최종 승인은 제가 맡았습니다. 완료는 AI의 보고가 아니라 실제로 돌린 결과로 판단했습니다. 그렇게 만든 시스템 11개입니다.</p>
<p class="acts"><a class="pill" href="#case-1">프로젝트 보기</a><a class="more" href="${MINE}" download="${MINE_NAME}">${icon('pdf')}PDF 다운로드</a></p>
<div class="stage" aria-hidden="true"><div class="l">${img('hmi', '', false)}</div><div class="r">${img('porttrust', '', false)}</div><div class="m">${img('campus', '', false)}</div></div>
</header>

<section class="dark" id="case-1"><div class="wrap">
<h2>${e(mel.name)}</h2>
<p class="claim">${e(mel.claim)}</p>
<p class="lead">${e(mel.lead)}</p>
${steps}
${figs(mel)}
<p class="acts"><a class="pill" href="#meligo" data-open>자세히 보기</a></p>
</div></section>

<section class="wrap case" id="case-2"><h2>${e(two.title)}</h2><p class="lead">${e(two.lead)}</p>
<div class="bento two">${two.items.map(tile).join('\n')}</div></section>

<section class="wrap case" id="case-3"><h2>${e(three.title)}</h2><p class="lead">${e(three.lead)}</p>
<div class="bento three">${three.items.map(tile).join('\n')}</div>
<p class="note">숫자는 2026년 12월에 확인한 각 저장소의 시험 기록과 포트폴리오에서 가져왔습니다. 화면 속 회사, 사람, 거래는 가상 데이터입니다.</p></section>

<section class="rules"><div class="wrap"><h2>기업 환경에 적용할 때의 기준</h2>
<ol>${principles.map(([t, d]) => `<li><h3>${e(t)}</h3><p>${e(d)}</p></li>`).join('')}</ol>
<div class="end"><p>멜리고 스토어는 출시 전 비공개 상용 프로젝트라 소스와 서비스 주소를 공개하지 않습니다. 나머지 10개는 개인 프로젝트이며 저장소와 시연 영상을 볼 수 있습니다.</p>
<ul class="files">${FILES.map(([t, d, f, n]) => `<li><a href="${f}" download="${n}">${icon('pdf')}<span><b>${e(t)}</b><small>${e(d)}</small></span>${icon('down')}</a></li>`).join('')}</ul>
<p class="ends"><a href="https://github.com/jeonking80" target="_blank" rel="noopener">${icon('github')}GitHub</a><a href="mailto:jeonking@gmail.com">${icon('mail')}jeonking@gmail.com</a><a href="tel:+821091366300">${icon('phone')}010-9136-6300</a></p></div></div></section>
</main>

<section class="cover" aria-hidden="true">
<p class="who"><span><b>전우석</b><a href="mailto:jeonking@gmail.com">${icon('mail')}jeonking@gmail.com</a><a href="tel:+821091366300">${icon('phone')}010-9136-6300</a><a href="https://github.com/jeonking80">${icon('github')}github.com/jeonking80</a></span><a href="${WEB}">웹에서 인터랙티브 버전 보기 ↗</a></p>
<p class="eyebrow">AI 에이전트 기반 개발·업무 자동화 사례</p>
<h2>AI가 만들고, 사람이 결정합니다.</h2>
<p class="lead">구현은 AI 에이전트에게 맡기고, 규칙과 권한과 최종 승인은 제가 맡았습니다. 완료는 AI의 보고가 아니라 실제로 돌린 결과로 판단했습니다.</p>
<div class="cells"><h3>${e('멀티에이전트 개발 체계')}</h3><h3 class="w4">${e(two.title)}</h3>${[mel, ...two.items].map(cell).join('')}</div>
<div class="cells six"><h3>${e(three.title)}</h3>${three.items.map(cell).join('')}</div>
<div class="base"><h3>기업 환경에 적용할 때의 기준</h3>${principles.map(([t, d]) => `<p><b>${e(t)}</b>${e(d)}</p>`).join('')}</div>
</section>
<div id="sheets">
${all.map(sheet).join('\n')}
</div>
<script>
${read('./page.js')}</script>
</body>
</html>
`;
writeFileSync(page0, html);
// 예전 주소(/ai-agent-cases/)로 들어오면 첫 화면으로 보냅니다. #프로젝트 도 그대로 넘깁니다.
writeFileSync(join(dir, 'index.html'), `<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><title>AI 에이전트 개발·업무 자동화 사례 — 전우석</title>
<link rel="canonical" href="${SITE}"><script>location.replace('../' + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url=../"></noscript></head>
<body><a href="../">AI 에이전트 개발·업무 자동화 사례로 이동</a></body></html>
`);

// 페이지에 쓰인 글자만 담은 글꼴을 만듭니다(OFL 1.1).
const tmp = join(mkdtempSync(join(tmpdir(), 'font-')), 'chars.txt');
writeFileSync(tmp, [...new Set(html)].join('') + '…·—–‘’“”');
execFileSync(python, ['-m', 'fontTools.subset', font, `--text-file=${tmp}`, '--flavor=woff2', '--layout-features=*', `--output-file=${join(dir, 'pretendard-subset.woff2')}`]);

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(page0).href);
// PDF 용량을 줄이려고 화면 이미지를 JPEG로 바꿔 넣습니다(webp는 무손실로 풀려 들어갑니다).
const jpg = Object.fromEntries(Object.keys(SIZE).map(id => [id, execFileSync(python, ['-c', 'import sys,base64,io;from PIL import Image;b=io.BytesIO();Image.open(sys.argv[1]).convert("RGB").save(b,"JPEG",quality=88,subsampling=0);print(base64.b64encode(b.getvalue()).decode())', join(dir, 'img', id + '.webp')], { encoding: 'utf8', maxBuffer: 1e8 }).trim()]));
await page.evaluate(async jpg => {
  document.querySelectorAll('a[href^="./"]').forEach(a => { a.href = new URL(a.getAttribute('href'), 'https://jeonking80.github.io/portfolio/').href; });
  document.querySelectorAll('img').forEach(i => { const id = i.getAttribute('src').slice(19, -5); if (jpg[id]) i.src = 'data:image/jpeg;base64,' + jpg[id]; });
  document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
  await Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]);
}, jpg);
await page.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
await browser.close();
console.log('OK');
