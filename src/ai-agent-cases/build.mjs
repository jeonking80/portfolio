// 사용법: node src/ai-agent-cases/build.mjs [PretendardVariable.ttf 경로]
// docs/ai-agent-cases/index.html 과 docs/pdfs/ai-agent-cases.pdf 를 만듭니다.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { flow, groups, principles } from './content.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = resolve(root, 'docs/ai-agent-cases/index.html');
const pdf = resolve(root, 'docs/pdfs/ai-agent-cases.pdf');
const WEB = 'https://jeonking80.github.io/portfolio/ai-agent-cases/';
const e = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const css = readFileSync(new URL('./style.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('./page.js', import.meta.url), 'utf8');

const card = p => `<a class="card" href="#${p.id}"><span class="tag">${e(p.tag)}</span><strong>${e(p.name)}</strong><span class="num">${e(p.key[0])}</span><span class="cap">${e(p.key[1])}</span></a>`;
const detail = p => `<details class="item" id="${p.id}">
<summary><span class="head"><span class="tag">${e(p.tag)}</span><h3>${e(p.name)}</h3><span class="lead">${e(p.lead)}</span></span><span class="sign" aria-hidden="true"></span></summary>
<div class="body">
<dl class="figs">${p.figs.map(([v, l]) => `<div><dt>${e(l)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>
<section class="why"><h4>해결하려던 문제</h4><p>${e(p.problem)}</p></section>
<section><h4>구조</h4><ul class="how c${p.how.length}">${p.how.map(([t, d]) => `<li><b>${e(t)}</b><span>${e(d)}</span></li>`).join('')}</ul></section>
<section><h4>찾은 결함과 고친 결과</h4>${p.fixes.map(([a, b]) => `<div class="fix"><p><b>발견</b>${e(a)}</p><p><b>해결</b>${e(b)}</p></div>`).join('')}</section>
<div class="two"><section><h4>제가 맡은 일</h4><p>${e(p.human)}</p></section>
<section><h4>남은 한계</h4><ul>${p.limits.map(x => `<li>${e(x)}</li>`).join('')}</ul></section></div>
<p class="links">${p.links.map(([t, u]) => `<a href="${e(u)}" target="_blank" rel="noopener">${e(t)}</a>`).join('')}<a class="up" href="#top">요약으로 돌아가기</a></p>
</div></details>`;

const rules = c => `<section class="group rules ${c}"><h2>기업 환경에 적용할 때의 기준</h2><ol>${principles.map(([t, d]) => `<li><b>${e(t)}</b><p>${e(d)}</p></li>`).join('')}</ol></section>`;

const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AI 에이전트 개발·업무 자동화 사례 — 전우석</title>
<meta name="description" content="AI 에이전트로 개발하고 업무를 자동화한 11개 시스템의 구조, 결함과 해결, 검증 수치, 한계를 정리한 전우석의 사례집입니다.">
<!-- 자동 생성 파일입니다. src/ai-agent-cases/content.mjs 를 고친 뒤 build.mjs 를 실행하세요. -->
<style>
${css}</style>
</head>
<body>
<header id="top"><div class="wrap">
<p class="who"><span>전우석 · <a href="mailto:jeonking@gmail.com">jeonking@gmail.com</a></span><a class="print-only" href="${WEB}">웹에서 인터랙티브 버전 보기 ↗</a></p>
<h1>AI 에이전트 기반 개발·업무 자동화 사례</h1>
<p class="intro">구현은 AI 에이전트에게 맡기고, 업무 규칙과 권한, 최종 승인은 제가 맡았습니다. 완료 여부는 AI의 보고가 아니라 실제로 돌린 결과로 판단했습니다. 그렇게 만든 11개 시스템의 구조와 결함, 수치, 한계를 정리했습니다.</p>
<ol class="flow">${flow.map(([w, t, d]) => `<li class="${w === '사람' ? 'me' : ''}"><span>${e(w)}</span><b>${e(t)}</b><small>${e(d)}</small></li>`).join('')}</ol>
<p class="acts screen-only"><a class="btn" href="../pdfs/ai-agent-cases.pdf" download="전우석_AI에이전트_자동화_사례.pdf">PDF 저장</a><a class="btn ghost" href="../">전체 포트폴리오</a><a class="btn ghost" href="https://github.com/jeonking80" target="_blank" rel="noopener">GitHub</a></p>
</div></header>
<main class="wrap">
<section class="board" aria-label="한눈에 보기">
${groups.map(g => `<div class="row n${g.items.length}"><h2><span>${e(g.no)}</span>${e(g.title)}</h2><div class="cards">${g.items.map(card).join('')}</div></div>`).join('\n')}
<p class="note">숫자는 2026년 12월 기준 각 저장소의 시험 기록과 포트폴리오에서 가져왔습니다. 카드를 누르면 자세한 내용으로 이동합니다.</p>
</section>
<div class="bar screen-only"><h2>자세히 보기</h2><button type="button" id="all" aria-expanded="false">모두 펼치기</button></div>
${groups.map((g, i) => `<section class="group" id="${g.id}"><h2><span>${e(g.no)}</span>${e(g.title)}</h2><p class="glead">${e(g.lead)}</p>\n${g.items.map(detail).join('\n')}</section>${i ? '' : rules('print-only')}`).join('\n')}
${rules('screen-only')}
</main>
<footer><div class="wrap"><p>사례 1은 출시 전 비공개 상용 프로젝트라 소스와 서비스 주소를 공개하지 않습니다. 사례 2와 3은 개인 프로젝트이며 저장소와 시연 영상을 볼 수 있습니다.</p>
<p><a href="https://jeonking80.github.io/portfolio/pdfs/ai-system-demo-hub.pdf">산업별 데모 포트폴리오 PDF</a><a href="https://jeonking80.github.io/portfolio/">전체 포트폴리오</a><a href="https://github.com/jeonking80">GitHub</a></p></div></footer>
<script>
${js}</script>
</body>
</html>
`;
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, html);

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(out).href);
const font = process.argv[2];
if (font) {
  const b64 = readFileSync(font).toString('base64');
  await page.addStyleTag({ content: `@font-face{font-family:"Pretendard Variable";font-weight:45 920;src:url(data:font/ttf;base64,${b64})}` });
}
await page.evaluate(async () => { document.querySelectorAll('details').forEach(d => { d.open = true; }); await document.fonts.ready; });
await page.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true, tagged: true, outline: true, displayHeaderFooter: true, headerTemplate: '<i></i>',
  footerTemplate: '<div style="width:100%;font-size:7px;color:#64748b;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
await browser.close();
console.log('OK', out, pdf, font ? 'font embedded' : 'system font');
