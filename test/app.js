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
  if (Party.isTest) document.querySelector('.brand').textContent = 'Test copy';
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

  // The headline's letters stretch as they arrive, when the pointer comes near, and to the music.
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

  /* The TV's music: a small loop made in the browser, off until asked for. */
  let audio, timer, beat = 0, nextAt = 0;
  function sound(type, frequency, at, length, volume, slideTo) {
    const wave = audio.createOscillator(), gain = audio.createGain();
    wave.type = type;
    wave.frequency.setValueAtTime(frequency, at);
    if (slideTo) wave.frequency.exponentialRampToValueAtTime(slideTo, at + length);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(.001, at + length);
    wave.connect(gain).connect(audio.destination);
    wave.start(at);
    wave.stop(at + length);
  }
  function schedule() {
    const bass = [55, 55, 82.4, 55, 65.4, 65.4, 98, 73.4], lead = [440, 0, 523.3, 659.3, 0, 587.3, 523.3, 0];
    while (nextAt < audio.currentTime + .25) {
      const n = beat % 16;
      if (n % 4 === 0) sound('sine', 130, nextAt, .22, .32, 42);
      if (n % 4 === 2) sound('square', 7200, nextAt, .03, .012);
      if (n % 2 === 0) sound('triangle', bass[(beat >> 1) % 8] * 2, nextAt, .2, .12);
      const note = lead[(beat + (beat >> 4)) % 8];
      if (note && beat % 32 > 15) sound('sine', note, nextAt, .16, .045);
      nextAt += 60 / 118 / 4;
      beat++;
    }
  }
  $('music').addEventListener('click', () => {
    const playing = Boolean(timer);
    if (playing) { clearInterval(timer); timer = null; audio.suspend(); }
    else {
      audio ??= new AudioContext();
      audio.resume();
      nextAt = audio.currentTime + .05;
      timer = setInterval(schedule, 80);
    }
    document.body.classList.toggle('is-playing', !playing);
    $('music').textContent = playing ? 'Play the music' : 'Stop the music';
  });
})();
