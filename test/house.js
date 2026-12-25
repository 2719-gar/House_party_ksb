// The house: three photographed rooms stacked like floors, with live TV screens.
window.House = (() => {
  const { el, letters } = Party;
  const PHOTO = [1536, 1024];
  // Light positions and screen corners are measured on the photos, in photo pixels.
  const rooms = [
    { src: 'lounge.webp', screen: [[107, 128], [580, 142], [580, 390], [121, 436]], lights: [[866, 330, 260], [629, 405, 170], [116, 497, 130], [621, 660, 110], [682, 745, 130], [1178, 150, 300, 'neon'], [905, 440, 120, 'phone'], [1090, 475, 120, 'phone'], [1262, 520, 120, 'phone']] },
    { src: 'kitchen.webp', lights: [[283, 680, 130], [345, 640, 150], [945, 832, 170], [390, 155, 200], [1187, 420, 120], [860, 170, 280, 'neon']] },
    { src: 'study.webp', screen: [[124, 120], [645, 144], [643, 442], [135, 464]], lights: [[982, 395, 260], [687, 470, 180], [150, 535, 140], [626, 832, 150], [1040, 522, 90], [1345, 200, 280, 'neon'], [1105, 505, 130, 'phone']] }
  ];
  let building, floor = 0, entering = false;

  // Where each photo shows, the point to keep in view, and how far to zoom in.
  function regions() {
    const w = innerWidth, h = innerHeight;
    if (w < 900) return [
      { x: 0, y: 56, w, h: h * .5, focus: [640, 430] },
      { x: 0, y: 56, w, h: 200, focus: [800, 560], zoom: 1.1 },
      { x: 0, y: 56, w, h: 200, focus: [768, 330] }
    ];
    return [
      { x: 0, y: 0, w, h, focus: [740, 0] },
      { x: 0, y: 64, w: Math.min(w * .3, 430), h: h - 64, focus: [815, 500] },
      { x: 0, y: 64, w, h: Math.min(h * .46, 400), focus: [768, 325], max: .78 }
    ];
  }

  function place(room, area) {
    const cover = Math.max(area.w / PHOTO[0], area.h / PHOTO[1]);
    const scale = Math.min(cover, area.max || 9) * (area.zoom || 1);
    const at = [area.w, area.h].map((size, i) => {
      const length = PHOTO[i] * scale;
      return length < size ? (size - length) / 2 : Math.min(0, Math.max(size - length, size / 2 - area.focus[i] * scale));
    });
    room.view.style.cssText = `left:${area.x}px;top:${area.y}px;width:${area.w}px;height:${area.h}px`;
    room.photo.style.transform = `translate(${at[0]}px,${at[1]}px) scale(${scale})`;
  }
  function layout() {
    regions().forEach((area, i) => { if (!(entering && i === 0)) place(rooms[i], area); });
    building.style.transform = `translateY(${-floor * 100}%)`;
  }

  // Maps a flat w × h panel onto the four corners of a screen in the photo.
  function pin(node, w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
    const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    const base = dx1 * dy2 - dy1 * dx2, g = (sx * dy2 - sy * dx2) / base, k = (dx1 * sy - dy1 * sx) / base;
    node.style.width = `${w}px`;
    node.style.height = `${h}px`;
    node.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1]})`;
  }

  function build(stage) {
    const bars = el('span', { className: 'bars', ariaHidden: 'true' }, Array.from({ length: 34 }, (_, i) => {
      const bar = el('i');
      bar.style.cssText = `--top:${(.25 + .75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .4))).toFixed(2)};animation-delay:${(-i * .37 % 2).toFixed(2)}s`;
      return bar;
    }));
    const tv = el('a', { id: 'tv', className: 'screen tv', role: 'link', tabIndex: 0, ariaLabel: 'Go downstairs and create an invite' }, el('em', {}, 'You coming in?'), bars, el('span', { className: 'tv-cta' }, 'Tap to start'));
    letters(tv.querySelector('em'));
    const board = el('div', { className: 'screen board', ariaHidden: 'true' });
    building = el('div', { className: 'building' }, rooms.map((room, i) => {
      const lights = room.lights.map(([x, y, size, kind = 'flame'], n) => {
        const light = el('i', { className: `light ${kind}` });
        light.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;animation-delay:${-n * .7}s`;
        return light;
      });
      room.photo = el('div', { className: 'photo' }, el('img', { src: room.src, alt: '', width: PHOTO[0], height: PHOTO[1] }), lights, [tv, false, board][i]);
      room.view = el('div', { className: 'view' }, room.photo);
      return el('div', { className: `storey storey-${i}` }, room.view);
    }));
    pin(tv, 520, 300, rooms[0].screen);
    pin(board, 540, 330, rooms[2].screen);
    stage.append(building);
    layout();
    addEventListener('resize', layout);
  }

  function goTo(next) {
    floor = next;
    layout();
    if (entering) setTimeout(() => { entering = false; layout(); }, 1300);
  }
  function zoomToTv() {
    entering = true;
    const { x, y } = regions()[0];
    const scale = Math.max(innerWidth / 440, innerHeight / 235);
    rooms[0].photo.style.transform = `translate(${innerWidth / 2 - x - 346 * scale}px,${innerHeight / 2 - y - 274 * scale}px) scale(${scale})`;
  }
  // The TV downstairs shows the live head count and total.
  function board(coming, total) {
    building?.querySelector('.board').replaceChildren(el('b', {}, String(coming)), el('span', {}, coming === 1 ? 'person coming' : 'people coming'), el('b', { className: 'board-total' }, total), el('span', {}, 'estimated'));
  }
  return { build, goTo, zoomToTv, board };
})();
