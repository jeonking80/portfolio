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
  addEventListener('popstate', sync);
  addEventListener('hashchange', sync);
  addEventListener('beforeprint', () => { sheets.forEach(d => d.open && d.close()); document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); });
  addEventListener('afterprint', sync);
  sync();
}
