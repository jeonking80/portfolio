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
  // 시연 영상은 페이지를 옮기지 않고 이 창에서 재생합니다. 누를 때만 불러오고, 닫으면 지워서 소리를 멈춥니다.
  const player = document.querySelector('.player'), frame = player.querySelector('.frame');
  const play = a => {
    const f = document.createElement('iframe');
    f.src = a.href.replace(/\/view.*/, '/preview');
    f.title = a.closest('dialog').querySelector('h2').textContent + ' 시연 영상';
    f.allow = 'autoplay; fullscreen';
    f.allowFullscreen = true;
    frame.replaceChildren(f);
    player.querySelector('b').textContent = f.title;
    player.querySelector('a').href = a.href;
    player.showModal();
  };
  player.addEventListener('close', () => frame.replaceChildren());
  player.addEventListener('click', ev => { if (ev.target === player || ev.target.closest('button')) player.close(); });
  document.addEventListener('click', ev => {
    if (ev.target.closest('.player')) return;
    const v = ev.target.closest('.sheet a[href*="drive.google.com/file/"]');
    if (v && !ev.metaKey && !ev.ctrlKey && !ev.shiftKey) { ev.preventDefault(); play(v); return; }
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
  // 영상을 보다가 뒤로 가기를 누르면 영상만 닫고 보던 프로젝트는 그대로 둡니다.
  addEventListener('popstate', () => {
    const on = player.open && sheets.find(d => d.open);
    if (player.open) player.close();
    if (on && '#' + on.id !== location.hash) { history.pushState(null, '', '#' + on.id); pushed = true; } else sync();
  });
  addEventListener('hashchange', sync);
  addEventListener('beforeprint', () => { player.close(); sheets.forEach(d => d.open && d.close()); document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); });
  addEventListener('afterprint', sync);
  sync();
}
