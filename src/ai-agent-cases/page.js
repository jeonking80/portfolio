{
  const sheets = [...document.querySelectorAll('dialog.sheet')];
  let pushed = false; // 이 페이지에서 시트를 열었으면 닫을 때 뒤로 가기를 씁니다.
  const sync = () => {
    const want = sheets.find(d => '#' + d.id === location.hash);
    sheets.forEach(d => { if (d.open && d !== want) d.close(); });
    if (want && !want.open) { want.showModal(); want.scrollTop = 0; }
    if (!want) pushed = false;
  };
  const shut = () => { if (pushed) history.back(); else { history.replaceState(null, '', location.pathname + location.search); sync(); } };
  document.addEventListener('click', ev => {
    const a = ev.target.closest('a[data-open]');
    if (a && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) {
      ev.preventDefault();
      if (a.closest('dialog')) history.replaceState(null, '', a.hash);
      else { history.pushState(null, '', a.hash); pushed = true; }
      sync();
    } else if (ev.target.closest('.x') || ev.target.matches('dialog.sheet')) shut();
  });
  sheets.forEach(d => d.addEventListener('cancel', ev => { ev.preventDefault(); shut(); }));
  // 지금 보이는 구역의 탭을 표시합니다. 화면 위쪽 40% 선을 지나는 구역이 기준입니다.
  const tabs = [...document.querySelectorAll('.top a[href^="#case-"]')].map(a => [a, document.querySelector(a.hash)]);
  const mark = () => tabs.forEach(([a, s]) => {
    const r = s.getBoundingClientRect(), y = innerHeight * .4;
    if (r.top <= y && r.bottom > y) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  mark();
  addEventListener('popstate', sync);
  addEventListener('hashchange', sync);
  addEventListener('beforeprint', () => { sheets.forEach(d => d.open && d.close()); document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); });
  addEventListener('afterprint', sync);
  sync();
}
