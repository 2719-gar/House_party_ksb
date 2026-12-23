// The three-floor house, drawn in isometric projection, and the camera that
// travels through it. x runs down-right, y runs down-left, z runs up.
window.House = (() => {
  const U = 44, C = .866, STOREY = 13;
  let base = 0; // height of the floor being drawn
  const point = (x, y, z = 0) => [+((x - y) * C * U).toFixed(1), +((x + y) * U / 2 - (z + base) * U).toFixed(1)];
  const path = points => points.map(p => point(...p).join(' ')).join(' L');
  const poly = (points, fill, extra = '') => `<path d="M${path(points)}Z" fill="${fill}" ${extra}/>`;
  const line = (points, color, width, extra = '') => `<path d="M${path(points)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const dot = (p, r, fill, extra = '') => { const [x, y] = point(...p); return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`; };
  const oval = (p, rx, fill, extra = '') => { const [x, y] = point(...p); return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * .56}" fill="${fill}" ${extra}/>`; };

  // colours: [top, side facing left, side facing right]
  const box = (x, y, z, w, d, h, [top, left, right]) =>
    poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], left) +
    poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], right) +
    poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], top);

  // Draw flat artwork straight onto a wall. The origin is its top-left corner.
  const onLeftWall = (y, z, art, attrs = '') => { const [e, f] = point(0, y, z); return `<g transform="matrix(${C} -.5 0 1 ${e} ${f})" ${attrs}>${art}</g>`; };
  const onRightWall = (x, z, art, attrs = '') => { const [e, f] = point(x, 0, z); return `<g transform="matrix(${C} .5 0 1 ${e} ${f})" ${attrs}>${art}</g>`; };

  function head([x, y, z], skin, hair, long) {
    const [cx, cy] = point(x, y, z);
    return `<g transform="translate(${cx} ${cy})">
      ${long ? `<path d="M-19-4q-3 26 2 34h34q6-10 2-34z" fill="${hair}"/>` : ''}
      <circle r="17" fill="${skin}"/>
      <path d="M-18-1q-1-19 18-19t18 19q-3 2-5-5-14 3-24-4-3 8-7 9z" fill="${hair}"/>
      <path d="M-9 4q2 2 4 0M3 5q2 2 4 0" fill="none" stroke="#2b1a24" stroke-width="2" stroke-linecap="round"/>
      <path d="M-4 10q3 2 6 0" fill="none" stroke="#2b1a24" stroke-width="1.6" stroke-linecap="round"/></g>`;
  }
  const phone = (x, y, z) => {
    const [cx, cy] = point(x, y, z);
    return `<ellipse cx="${cx}" cy="${cy - 8}" rx="26" ry="20" fill="#9fe9ff" opacity=".22" class="glow"/>
      <g transform="translate(${cx} ${cy}) rotate(-8)"><rect x="-8" y="-14" width="16" height="25" rx="3" fill="#181221"/><rect x="-6" y="-11" width="12" height="19" rx="1" fill="#bdf2ff"/><g class="scroll"><path d="M-4-7h8M-4-3h6M-4 1h8" stroke="#3b7f97" stroke-width="2"/></g></g>`;
  };

  function sitting(x, y, { skin, hair, top, legs, long, delay = 0 }) {
    const leg = side => line([[x + side * .32, y, 1.25], [x + side * .32, y + 1.35, 1.3], [x + side * .32, y + 1.4, .25]], legs, 17) +
      line([[x + side * .32, y + 1.4, .16], [x + side * .32, y + 1.75, .14]], '#f4ead8', 11);
    const arm = side => line([[x + side * .5, y - .2, 2.6], [x + side * .62, y + .4, 1.9], [x + side * .16, y + .95, 2.1]], top, 11) + dot([x + side * .16, y + .95, 2.1], 6, skin);
    return `<g>${leg(-1)}${leg(1)}<g class="bob" style="animation-delay:${delay}s">
      ${line([[x, y - .05, 1.5], [x, y - .25, 2.45]], top, 38)}${line([[x, y - .2, 2.8], [x, y - .2, 3.1]], skin, 11)}
      ${head([x, y - .1, 3.45], skin, hair, long)}${arm(-1)}${arm(1)}${phone(x, y + 1, 2.3)}</g></g>`;
  }

  function shell(floor, height, colors) {
    const tiles = [];
    for (let x = 0; x < 10; x += 1.25) for (let y = 0; y < 10; y += 1.25) {
      const i = (x + y) / 1.25;
      const lit = floor === 0 && (x / 1.25 * 3 + y / 1.25 * 5) % 7 < 2;
      tiles.push(poly([[x, y], [x + 1.25, y], [x + 1.25, y + 1.25], [x, y + 1.25]], i % 2 ? colors.tileA : colors.tileB, lit ? `class="tile" style="--c:${colors.lit[i % colors.lit.length]};animation-delay:${-(i * .37).toFixed(2)}s"` : ''));
    }
    return poly([[0, 0, 0], [0, 10, 0], [0, 10, height], [0, 0, height]], colors.wallL) +
      poly([[0, 0, 0], [10, 0, 0], [10, 0, height], [0, 0, height]], colors.wallR) +
      line([[0, 0, 0], [0, 0, height]], colors.edge, 3) + tiles.join('') +
      box(0, 0, -.7, 10, 10, .7, ['none', colors.slabL, colors.slabR]);
  }
  const column = (x, y, height) => box(x - .16, y - .16, 0, .32, .32, height, ['#5a4564', '#4a3853', '#372a40']);

  /* Top floor: the party */
  function partyFloor() {
    base = STOREY * 2;
    const couch = ['#f0566a', '#c23a50', '#a32d43'], soft = ['#ff7283', '#d4465c', '#b8364d'];
    const bars = Array.from({ length: 15 }, (_, i) => `<rect class="bar" x="${20 + i * 12}" y="38" width="8" height="66" rx="2" fill="${['#ffb52e', '#ff5a6b', '#31d3c0'][i % 3]}" style="animation-delay:${-(i * .23 % 1.1).toFixed(2)}s"/>`).join('');
    const bulbs = (a, b, n) => {
      let out = '', wire = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, sag = Math.sin(Math.PI * t) * .7;
        const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 6.3 - sag];
        wire.push(p);
        if (i && i < n) { const [x, y] = point(...p); out += `<circle cx="${x}" cy="${y + 7}" r="5.500" class="bulb" fill="${['#ffcf5c', '#ff7a88', '#5fe6d5'][i % 3]}" style="animation-delay:${-i * .3}s"/>`; }
      }
      return line(wire, '#17101d', 2) + out;
    };
    return `<g>${shell(0, 6.5, { wallL: '#3a1f4a', wallR: '#4b2657', edge: '#2b1638', tileA: '#2d1c3c', tileB: '#38234a', slabL: '#21152c', slabR: '#180f21', lit: ['#ff5a6b', '#ffb52e', '#31d3c0'] })}
      ${bulbs([0, 10], [0, 0], 10)}${bulbs([0, 0], [10, 0], 10)}
      ${onRightWall(1.05, 5.7, `<g class="neon"><text x="0" y="52" font-family="Shrikhand, Georgia, serif" font-size="56" textLength="360" lengthAdjust="spacingAndGlyphs">You coming in?</text></g>`)}
      ${box(.1, 2.2, 0, 1.1, 5.6, .8, ['#6e4a35', '#573826', '#452b1c'])}
      <g id="tv" class="tv" tabindex="0" role="link" aria-label="Turn on the TV and create an invite">
        ${onLeftWall(7.6, 5.4, `<rect x="-7" y="-7" width="236" height="150" rx="9" fill="#0b0710"/><rect width="222" height="136" rx="4" fill="#1a1030"/>
          <text x="20" y="26" font-family="Bricolage Grotesque, sans-serif" font-size="13" font-weight="600" fill="#fff">Now playing: House Party Mix</text>${bars}
          <g class="tv-cta"><rect x="36" y="50" width="150" height="40" rx="20" fill="#ffb52e"/><path d="M56 61v18l14-9z" fill="#21140a"/><text x="79" y="75" font-family="Bricolage Grotesque, sans-serif" font-size="15" font-weight="800" fill="#21140a">Tap to start</text></g>`)}
      </g>
      ${box(.2, 8.3, 0, 1, 1, 2.8, ['#33263d', '#241a2c', '#1a1220'])}
      <g class="thump">${onLeftWall(9.1, 2.2, '')}${dot([.7, 9.3, 1.9], 14, '#0d0812')}${dot([.7, 9.3, 1.9], 6, '#ff5a6b')}${dot([.7, 9.3, .8], 17, '#0d0812')}${dot([.7, 9.3, .8], 7, '#ffb52e')}</g>
      ${oval([5.7, 5.2, 0], 165, '#5a2b63')}${oval([5.7, 5.2, 0], 140, '#6d3472')}
      ${box(3, .25, 0, 6.4, .8, 2.5, couch)}${box(2.6, .25, 0, .6, 2.5, 1.7, couch)}${box(3.2, 1.05, 0, 5.9, 1.7, 1.05, soft)}
      ${line([[5.15, 1.1, 1.06], [5.15, 2.75, 1.06], [5.15, 2.75, .2]], '#a32d43', 2)}${line([[7.15, 1.1, 1.06], [7.15, 2.75, 1.06], [7.15, 2.75, .2]], '#a32d43', 2)}
      ${sitting(4.15, 1.7, { skin: '#c98a62', hair: '#1d1216', top: '#31d3c0', legs: '#2c3e78', long: true })}
      ${sitting(6.15, 1.7, { skin: '#8d5a3c', hair: '#120b0d', top: '#ffb52e', legs: '#4a2f63', delay: -.4 })}
      ${sitting(8.15, 1.7, { skin: '#e0aa80', hair: '#59281c', top: '#f2e6d8', legs: '#23586b', long: true, delay: -.8 })}
      ${box(9.1, .25, 0, .6, 2.5, 1.7, couch)}
      ${box(4.4, 5, 0, 3, 1.9, .9, ['#8a5d40', '#6b452d', '#543422'])}
      ${oval([5.3, 5.9, .92], 34, '#f3d08a')}${oval([5.3, 5.9, .98], 28, '#e2552f')}${dot([5, 5.8, 1], 4, '#fff1c9')}${dot([5.5, 6.1, 1], 4, '#fff1c9')}${dot([5.6, 5.6, 1], 4, '#3f8f4a')}
      ${[[6.6, 5.5, '#31d3c0'], [6.9, 6.2, '#ff5a6b'], [6.4, 6.4, '#ffcf5c']].map(([x, y, c]) => line([[x, y, 1], [x, y, 1.4]], c, 13)).join('')}
      <g class="sway">${[[9, 5.9, 4.1, '#ffb52e'], [9.4, 5.2, 4.9, '#ff5a6b'], [8.6, 6.6, 5, '#31d3c0']].map(([x, y, z, c]) => { const [bx, by] = point(x, y, z); return line([[9, 6, .1], [x, y, z - .6]], '#d9c9e2', 1.5) + `<ellipse cx="${bx}" cy="${by}" rx="21" ry="26" fill="${c}"/><path d="M${bx - 11} ${by - 8}q3-9 10-10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`; }).join('')}</g>
    </g>`;
  }

  const windowArt = `<rect width="120" height="120" rx="3" fill="#10203f"/><circle cx="84" cy="34" r="14" fill="#ffe7a8"/><path d="M0 92l18-22 14 14 22-30 24 34 16-14 26 20v26H0z" fill="#0a142b"/><path d="M60 0v120M0 60h120" stroke="#6b5179" stroke-width="5"/><rect width="120" height="120" rx="3" fill="none" stroke="#6b5179" stroke-width="7"/>`;

  /* Middle floor: someone trying extra food */
  function foodFloor() {
    base = STOREY;
    const counter = ['#e9d9c3', '#1f6f69', '#185852'], table = ['#f0c06a', '#c5893a', '#a56f2b'];
    const x = 6, y = 3.6, skin = '#a86f4a', top = '#ff5a6b';
    return `<g>${shell(1, STOREY - .7, { wallL: '#123f45', wallR: '#185058', edge: '#0d3036', tileA: '#e6d3b6', tileB: '#b96a4a', slabL: '#122c30', slabR: '#0c2124', lit: [] })}
      ${column(0, 10, STOREY - .7)}${column(10, 0, STOREY - .7)}
      ${onLeftWall(6.2, 5.8, windowArt)}
      ${box(.2, .3, 0, 1.9, 1.7, 5, ['#f6efe2', '#ded3c1', '#c3b6a2'])}${line([[.25, 2.02, 3.2], [2.05, 2.02, 3.2]], '#a99b86', 2)}${line([[1.8, 2.05, 3.6], [1.8, 2.05, 4.5]], '#8d806d', 4)}
      ${box(2.3, .2, 0, 7.3, 1.5, 2, counter)}
      ${[['#ffb52e', 3.2], ['#ff5a6b', 4], ['#7fd069', 4.8]].map(([c, bx]) => line([[bx, .8, 2.1], [bx, .8, 2.7]], c, 15) + line([[bx, .8, 2.8], [bx, .8, 3.2]], c, 6)).join('')}
      ${box(6.4, .5, 2, 1.7, .9, 1, ['#56606b', '#3b444e', '#2c343d'])}${box(8.5, .6, 2, .7, .7, .7, ['#ffcf5c', '#e0a22e', '#c2871d'])}
      <g>${line([[x, y, 1.5], [x, y, 3]], top, 42)}${line([[x, y, 3.3], [x, y, 3.6]], skin, 12)}<g class="munch">${head([x, y, 4], skin, '#1a1012')}</g>
        ${line([[x - .55, y, 3.1], [x - 1.05, y + .55, 2.4], [x - .8, y + 1, 2.5]], top, 12)}${oval([x - .8, y + 1.1, 2.65], 20, '#fff7ea')}${dot([x - .8, y + 1.1, 2.75], 7, '#e2552f')}
        <g class="bite">${line([[x + .55, y, 3.1], [x + 1.1, y + .3, 2.6], [x + .4, y + .75, 3.5]], top, 12)}${(() => { const [px, py] = point(x + .4, y + .75, 3.6); return `<path d="M${px - 14} ${py - 12}l26-3-10 25z" fill="#ffcf5c"/><path d="M${px - 15} ${py - 13}l28-3" stroke="#c77a34" stroke-width="6" stroke-linecap="round"/><circle cx="${px}" cy="${py - 6}" r="3.500" fill="#d8402f"/>`; })()}</g></g>
      ${box(2.6, 5.1, 0, 5.2, 2.2, 1.9, table)}
      ${oval([3.8, 6.1, 1.92], 46, '#c77a34')}${oval([3.8, 6.1, 2], 38, '#ffcf5c')}${[[3.4, 6], [4, 5.8], [4.1, 6.4], [3.6, 6.5]].map(([a, b]) => dot([a, b, 2.02], 5, '#d8402f')).join('')}
      ${box(5.4, 5.5, 1.9, 1, 1, .7, ['#fff1f3', '#f59aa8', '#e07d8d'])}${line([[5.9, 6, 2.65], [5.9, 6, 3]], '#31d3c0', 4)}${dot([5.9, 6, 3.15], 5, '#ffb52e', 'class="bulb"')}
      ${[[7, 5.7, '#31d3c0'], [7.3, 6.4, '#ff5a6b'], [6.8, 6.9, '#ffcf5c']].map(([a, b, c]) => line([[a, b, 2], [a, b, 2.5]], c, 13)).join('')}
      <g opacity=".28">${column(10, 10, STOREY - .7)}</g>
    </g>`;
  }

  /* Ground floor: someone using the app */
  function appFloor() {
    base = 0;
    const chart = `<rect width="190" height="140" rx="6" fill="#f7efe0"/><text x="14" y="26" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="15" fill="#2a1a2e">Who’s coming</text>${[['#1f9c83', 130], ['#e79a1a', 78], ['#e14a5c', 44]].map(([c, w], i) => `<rect class="grow-x" x="14" y="${42 + i * 30}" width="${w}" height="18" rx="4" fill="${c}" style="animation-delay:${i * .2}s"/>`).join('')}`;
    const [bx, by] = point(5, 4.4, .55);
    return `<g>${shell(2, STOREY - .7, { wallL: '#27264f', wallR: '#323064', edge: '#1b1a3a', tileA: '#7a4d38', tileB: '#6b4230', slabL: '#1b1930', slabR: '#131124', lit: [] })}
      ${column(0, 10, STOREY - .7)}${column(10, 0, STOREY - .7)}
      ${onLeftWall(8, 6.4, chart)}${onRightWall(3.6, 6.4, windowArt)}
      ${box(6.6, .3, 0, 3, 1.3, 3, ['#8a5d40', '#6b452d', '#543422'])}${['#ff5a6b', '#31d3c0', '#ffb52e', '#f2e6d8', '#7fd069'].map((c, i) => box(6.8 + i * .42, .7, 3, .34, .8, 1.1, [c, c, '#0003'])).join('')}
      ${line([[1.4, 1.4, .1], [1.4, 1.4, 5]], '#cdb8d6', 5)}<g class="glow">${dot([1.4, 1.4, 5.2], 60, '#ffcf5c', 'opacity=".16"')}</g>${(() => { const [lx, ly] = point(1.4, 1.4, 5.2); return `<path d="M${lx - 26} ${ly + 18}l12-34h28l12 34z" fill="#ffcf5c"/>`; })()}
      ${oval([5, 5, 0], 190, '#a93a55')}${oval([5, 5, 0], 162, '#c24b64')}${oval([5, 5, 0], 132, '#a93a55')}
      <path d="M${bx - 78} ${by + 16}q-8-86 62-96 78-8 92 60 12 54-38 62-104 16-116-26z" fill="#31b8a8"/><path d="M${bx - 70} ${by + 26}q50 36 140 4" fill="none" stroke="#218a7e" stroke-width="5" stroke-linecap="round"/>
      ${sitting(5, 4.5, { skin: '#c98a62', hair: '#24130f', top: '#ffb52e', legs: '#24305f', long: true })}
      ${box(7.4, 5.6, 0, 1.4, 1.4, 1.2, ['#8a5d40', '#6b452d', '#543422'])}${line([[8.1, 6.3, 1.3], [8.1, 6.3, 1.7]], '#ff5a6b', 16)}
      ${box(1.2, 7.6, 0, 1, 1, 1, ['#f2e6d8', '#d1c3b1', '#b5a694'])}${[[1, 7.4, 3.3], [2.2, 7.8, 3.1], [1.7, 8.5, 3.5], [1.2, 8.6, 2.7], [2.3, 7.4, 2.4]].map(p => line([[1.7, 8.1, 1], p], '#3f9c5a', 13)).join('')}
      <g opacity=".28">${column(10, 10, STOREY - .7)}</g>
    </g>`;
  }

  /* Camera. The drawing is 800 units wide; floors sit STOREY * U apart. */
  const LEFT = -410, TOP = -(STOREY * 2 + 7.4) * U, WIDTH = 820, HEIGHT = (STOREY * 2 + 7.4 + 10 + 1.2) * U;
  const pitch = STOREY * U;
  const views = [
    { x: 0, y: -2 * pitch + 60, w: 840, h: 860 },
    { x: 0, y: -pitch + 130, w: 800, h: 700 },
    { x: 0, y: 130, w: 800, h: 700 }
  ];
  const tvView = (() => { base = STOREY * 2; const [x, y] = point(0, 5.1, 3.9); return { x, y, w: 190, h: 150 }; })();
  let svg, current = 0;

  function region(floor) {
    const w = innerWidth, h = innerHeight;
    if (w < 900) return floor === 0 ? { x: 0, y: h * .4, w, h: h * .6 } : { x: 0, y: 56, w, h: 190 };
    return floor === 0 ? { x: w * .42, y: 0, w: w * .58, h } : { x: 0, y: 64, w: Math.min(w * .3, 430), h: h - 64 };
  }
  function aim(view, area) {
    const scale = Math.min(area.w / view.w, area.h / view.h);
    const x = area.x + area.w / 2 - (view.x - LEFT) * scale, y = area.y + area.h / 2 - (view.y - TOP) * scale;
    svg.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  }
  function goTo(floor) { current = floor; if (svg) aim(views[floor], region(floor)); }
  function zoomToTv() { aim(tvView, { x: 0, y: 0, w: innerWidth, h: innerHeight }); }

  function build(stage) {
    stage.innerHTML = `<svg width="${WIDTH}" height="${HEIGHT}" viewBox="${LEFT} ${TOP} ${WIDTH} ${HEIGHT}" aria-hidden="false">${appFloor()}${foodFloor()}${partyFloor()}</svg>`;
    svg = stage.firstElementChild;
    svg.style.transition = 'none';
    goTo(0);
    svg.getBoundingClientRect();
    svg.style.transition = '';
    addEventListener('resize', () => goTo(current));
  }
  return { build, goTo, zoomToTv };
})();
