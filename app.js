// Starts the right view and moves between floors.
(() => {
  const { store } = Party;
  const floors = ['', 'studio', 'dashboard'];
  const $ = id => document.getElementById(id);

  if (Party.isInvite(location.hash)) {
    document.body.classList.add('is-guest');
    Guest.start($('guest'));
    return;
  }

  store.load();
  if (Party.isTest) document.querySelector('.brand').textContent = 'Peg and Plate test';
  if (!Cards.isCurrent(store.state.design)) Object.assign(store.state.design, { theme: Cards.themeOf(store.state.design.theme).id, option: 0, bg: null, fx: 'sparkle', blocks: null });
  store.save();
  $('host').hidden = false;
  House.build($('stage'));
  Studio.start($('studio'));
  Dashboard.start($('dashboard'));

  function goTo(floor, focus) {
    document.body.dataset.floor = floor;
    ['lobby', 'studio', 'dashboard'].forEach((id, i) => { $(id).hidden = i !== floor; });
    document.querySelectorAll('.lift a').forEach((link, i) => { if (i === floor) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current'); });
    const tv = $('tv');
    tv.setAttribute('tabindex', floor === 0 ? 0 : -1);
    House.goTo(floor);
    if (floor === 2) Dashboard.refresh();
    scrollTo({ top: 0, behavior: 'instant' });
    if (focus) {
      const heading = $(['lobby', 'studio', 'dashboard'][floor]).querySelector('h1, h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }

  function route(focus) {
    if (Party.isInvite(location.hash)) return location.reload();
    if (location.hash.startsWith('#host=')) {
      Backup.open(location.hash);
      history.replaceState(null, '', '#dashboard'); // keeps the host key out of the address bar
    }
    if (location.hash.startsWith('#reply=')) {
      Dashboard.record(location.hash);
      history.replaceState(null, '', '#dashboard');
    }
    goTo(Math.max(0, floors.indexOf(location.hash.slice(1))), focus);
  }
  addEventListener('hashchange', () => route(true));
  Backup.start();
  route(false);
  Live.start();

  // The TV pulls you in, then lets you out one floor down.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let leaving = false;
  function enterTv() {
    if (leaving || document.body.dataset.floor !== '0') return;
    if (still.matches) { location.hash = '#studio'; return; }
    leaving = true;
    document.body.classList.add('is-entering');
    House.zoomToTv();
    setTimeout(() => { leaving = false; document.body.classList.remove('is-entering'); location.hash = '#studio'; }, 750);
  }
  $('tv').addEventListener('click', enterTv);
  $('tv').addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); enterTv(); } });

  // The headline's letters stretch as they arrive and when the pointer comes near.
  let count = 0;
  for (const line of $('headline').children) count = Party.letters(line, count);
  const chars = [...$('headline').querySelectorAll('.ch')];
  let pointer = null;
  addEventListener('pointermove', event => {
    if (document.body.dataset.floor !== '0' || event.pointerType === 'touch' || still.matches) return;
    if (!pointer) requestAnimationFrame(() => {
      const near = chars.map(char => { const box = char.getBoundingClientRect(); return Math.max(0, 1 - Math.hypot(box.left + box.width / 2 - pointer.x, box.top + box.height / 2 - pointer.y) / 190); });
      chars.forEach((char, i) => char.style.setProperty('--near', near[i].toFixed(2)));
      pointer = null;
    });
    pointer = { x: event.clientX, y: event.clientY };
  });

  // Keep open tabs in step, for example when a reply link opens a new one.
  addEventListener('storage', event => { if (event.key === store.KEY && event.newValue) { store.load(); Studio.refresh(); Dashboard.refresh(); } });
  // Card text is measured to fit, so draw it again once each font arrives.
  document.fonts.addEventListener('loadingdone', () => { if (!document.activeElement?.matches('input, textarea, select')) Studio.refresh(); });
})();
