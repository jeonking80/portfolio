{
  const items = [...document.querySelectorAll('details.item')], all = document.getElementById('all');
  const sync = () => { const open = items.every(d => d.open); all.textContent = open ? '모두 접기' : '모두 펼치기'; all.setAttribute('aria-expanded', open); };
  const show = () => {
    const d = items.find(x => '#' + x.id === location.hash);
    if (d) { d.open = true; d.scrollIntoView(); d.querySelector('summary').focus({ preventScroll: true }); }
  };
  all.onclick = () => { const open = !items.every(d => d.open); items.forEach(d => { d.open = open; }); };
  items.forEach(d => d.addEventListener('toggle', sync));
  addEventListener('hashchange', show);
  // 같은 카드를 다시 눌러도(주소가 그대로여도) 펼쳐지게 합니다.
  document.querySelectorAll('.card').forEach(a => a.addEventListener('click', () => { if (a.hash === location.hash) setTimeout(show); }));
  show();
  let closed = [];
  addEventListener('beforeprint', () => { closed = items.filter(d => !d.open); closed.forEach(d => { d.open = true; }); });
  addEventListener('afterprint', () => closed.forEach(d => { d.open = false; }));
}
