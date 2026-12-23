// Themes and invitation cards. Every card is drawn here from small motifs, so
// there are no image files to load.
window.Cards = (() => {
  const { el } = Party;
  const W = 500, H = 700;
  const spokes = (n, r1, r2, draw) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return draw([50 + Math.cos(a) * r1, 50 + Math.sin(a) * r1, 50 + Math.cos(a) * r2, 50 + Math.sin(a) * r2].map(v => v.toFixed(1)), i); }).join('');
  const stroke = (d, color, width = 4) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // Each motif fills a 100 x 100 square. p = { ink, a, b, c }
  const motifs = {
    balloon: p => `${stroke('M50 78q-8 10 2 21', p.ink, 2)}<ellipse cx="50" cy="40" rx="28" ry="35" fill="${p.a}"/><path d="M43 80h14l-7-9z" fill="${p.a}"/>${stroke('M34 28q4-12 13-13', '#fff')}`,
    cake: p => `<rect x="14" y="56" width="72" height="34" rx="5" fill="${p.a}"/><rect x="26" y="34" width="48" height="24" rx="4" fill="${p.b}"/><path d="M14 64q9 14 18 0t18 0 18 0 18 0v-6H14z" fill="#fff"/><path d="M50 34V20" stroke="${p.c}" stroke-width="6"/><path d="M50 5q8 10 0 15-8-5 0-15z" fill="#ffc23d"/><path d="M6 90h88" stroke="${p.ink}" stroke-width="5" stroke-linecap="round"/>`,
    star: p => `<path d="M50 6l12 30 32 2-25 21 8 32-27-18-27 18 8-32L6 38l32-2z" fill="${p.b}"/>`,
    burst: p => spokes(12, 14, 46, ([x1, y1, x2, y2], i) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${[p.a, p.b, p.c][i % 3]}" stroke-width="5" stroke-linecap="round"/>`),
    clock: p => `<circle cx="50" cy="50" r="44" fill="${p.b}"/><circle cx="50" cy="50" r="36" fill="#fffaf0"/>${spokes(12, 29, 33, ([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#241a2c" stroke-width="3"/>`)}${stroke('M50 50V25M50 50l-7-20', '#241a2c', 5)}<circle cx="50" cy="50" r="4" fill="${p.a}"/>`,
    bottle: p => `<g transform="rotate(24 50 50)"><path d="M43 20h14v20q14 8 14 24v26q0 6-6 6H35q-6 0-6-6V64q0-16 14-24z" fill="${p.a}"/><path d="M42 12h16v18H42z" fill="${p.b}"/><rect x="29" y="62" width="42" height="18" fill="#fff5dd"/></g>${stroke('M70 8l8-8M78 20l12-3M60 2l1-9', p.b, 4)}`,
    diya: p => `<path d="M50 8q22 28 0 46-22-18 0-46z" fill="#ffb52e"/><path d="M50 26q10 14 0 26-10-12 0-26z" fill="#fff3b8"/><path d="M6 54q44 14 88 0-6 38-44 38T6 54z" fill="${p.a}"/>${stroke('M20 68q30 12 60 0', p.b)}<circle cx="50" cy="82" r="4" fill="${p.c}"/>`,
    marigold: p => spokes(12, 33, 33, ([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="${p.a}"/>`) + spokes(9, 18, 18, ([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="${p.b}"/>`) + `<circle cx="50" cy="50" r="11" fill="${p.c}"/>`,
    splash: p => `<path d="M50 10q14 14 28 4-2 18 16 24-16 10-4 28-20-2-22 22-14-16-26 2-4-18-24-14 10-16-10-26 18-4 14-22 18 8 28-18z" fill="${p.a}"/><circle cx="12" cy="18" r="6" fill="${p.b}"/><circle cx="88" cy="86" r="8" fill="${p.c}"/><circle cx="90" cy="14" r="5" fill="${p.a}"/>`,
    hand: p => `<path d="M34 92q-14-22-22-32-4-8 4-9 7 0 16 12L28 24q0-7 6-7t7 7l4 22 1-32q0-7 6-7t7 7l0 32 6-27q2-7 8-5t4 9l-6 40q-2 20-12 29z" fill="${p.b}"/>`,
    tree: p => `<rect x="43" y="80" width="14" height="16" fill="#7a4b2c"/><path d="M50 8l22 28H62l18 24H68l20 22H12l20-22H20l18-24H28z" fill="${p.a}"/>${[[44, 34, p.b], [58, 52, p.c], [36, 62, p.c], [66, 72, p.b], [46, 74, p.c]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="4.500" fill="${c}"/>`).join('')}<path d="M50 0l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#ffcf5c"/>`,
    bauble: p => `<path d="M50 4v16" stroke="${p.ink}" stroke-width="3"/><rect x="42" y="18" width="16" height="10" fill="#ffcf5c"/><circle cx="50" cy="60" r="33" fill="${p.b}"/><path d="M18 54q32 14 64 0v14q-32 14-64 0z" fill="${p.c}"/>`,
    flake: p => spokes(6, 0, 44, ([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${p.c}" stroke-width="5" stroke-linecap="round"/>`) + spokes(6, 30, 30, ([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${p.c}"/>`),
    pumpkin: p => `<path d="M48 26q-2-14 10-20l6 6q-9 4-6 14z" fill="#4f7d3a"/><ellipse cx="28" cy="58" rx="22" ry="32" fill="${p.a}"/><ellipse cx="72" cy="58" rx="22" ry="32" fill="${p.a}"/><ellipse cx="50" cy="58" rx="24" ry="35" fill="${p.b}"/><path d="M26 50l9-13 9 13zM56 50l9-13 9 13zM24 64q26 12 52 0-6 22-26 22T24 64z" fill="#1c1018"/>`,
    bat: p => `<path d="M50 40l-6-10-3 12Q28 26 4 30q12 8 10 26 12-8 20 4 8-6 16 14 8-20 16-14 8-12 20-4-2-18 10-26-24-4-37 12l-3-12z" fill="${p.ink}"/><circle cx="46" cy="47" r="2.500" fill="${p.b}"/><circle cx="54" cy="47" r="2.500" fill="${p.b}"/>`,
    moon: p => `<path d="M66 8a44 44 0 1 0 24 66A40 40 0 0 1 66 8z" fill="${p.c}"/>`,
    reel: p => `<circle cx="50" cy="50" r="45" fill="${p.a}"/>${spokes(5, 25, 25, ([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${p.c}"/>`)}<circle cx="50" cy="50" r="6" fill="${p.c}"/>`,
    clap: p => `<rect x="8" y="40" width="84" height="52" rx="5" fill="${p.ink}"/><g transform="rotate(-12 8 38)"><rect x="8" y="20" width="84" height="17" rx="3" fill="${p.b}"/><path d="M22 20l12 17h12L34 20zM50 20l12 17h12L62 20z" fill="${p.ink}"/></g><path d="M20 58h36M20 74h58" stroke="${p.b}" stroke-width="5" stroke-linecap="round"/>`,
    shades: p => `<path d="M6 36h88v8q-2 26-22 26-18 0-20-22h-4q-2 22-20 22Q8 70 6 44z" fill="${p.ink}"/>${stroke('M18 46l10 12M62 46l10 12', p.b, 5)}`,
    sun: p => spokes(10, 32, 46, ([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${p.b}" stroke-width="7" stroke-linecap="round"/>`) + `<circle cx="50" cy="50" r="24" fill="${p.b}"/>`,
    ring: p => `<circle cx="50" cy="50" r="33" fill="none" stroke="#fff" stroke-width="22"/><circle cx="50" cy="50" r="33" fill="none" stroke="${p.a}" stroke-width="22" stroke-dasharray="26 25.800"/>`,
    waves: p => stroke('M2 34q12-16 24 0t24 0 24 0 24 0', p.c, 8) + stroke('M2 58q12-16 24 0t24 0 24 0 24 0', p.a, 8) + stroke('M2 82q12-16 24 0t24 0 24 0 24 0', p.c, 8),
    martini: p => `${stroke('M50 54v34M30 92h40', p.ink, 5)}<path d="M12 16h76L50 58z" fill="${p.a}"/><path d="M12 16h76l-9 10H21z" fill="#fff" opacity=".55"/><circle cx="58" cy="30" r="7" fill="${p.c}"/>${stroke('M44 38L74 4', p.ink, 3)}`,
    lime: p => `<circle cx="50" cy="50" r="42" fill="${p.c}"/><circle cx="50" cy="50" r="34" fill="#f8ffe0"/>${spokes(8, 7, 30, ([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${p.c}" stroke-width="13" stroke-linecap="round" opacity=".75"/>`)}`,
    note: p => `<path d="M34 78V22l46-10v54" fill="none" stroke="${p.ink}" stroke-width="7" stroke-linejoin="round"/><ellipse cx="24" cy="80" rx="14" ry="10" fill="${p.a}"/><ellipse cx="70" cy="68" rx="14" ry="10" fill="${p.b}"/>`
  };

  const pal = (bg, ink, a, b, c) => ({ bg, ink, a, b, c });
  const themes = [
    { id: 'birthday', name: 'Birthday', icon: 'cake', font: 'Shrikhand', kicker: 'Cake first, dancing after', title: 'Birthday Bash', motifs: ['cake', 'balloon', 'star'], pals: [pal('#ffe9c9', '#40142f', '#f0405e', '#ffb01f', '#19a693'), pal('#23104a', '#fff2d8', '#ff5f8f', '#ffc23d', '#46dccb'), pal('#ff6b57', '#2a0d1e', '#ffe08a', '#fff4e0', '#8b1e4e')] },
    { id: 'newyear', name: 'New Year', icon: 'clock', font: 'Monoton', kicker: 'Count down with us', title: 'Midnight', motifs: ['clock', 'burst', 'bottle'], pals: [pal('#0d1530', '#fbeecb', '#2f8f74', '#ffc94a', '#ff6b7d'), pal('#f4e7c6', '#1b1a2e', '#17614d', '#c98a12', '#c1334b'), pal('#3a0f2b', '#ffe9cf', '#0f8f86', '#ffb52e', '#ff7fa0')] },
    { id: 'diwali', name: 'Diwali', icon: 'diya', font: 'Yatra One', kicker: 'Lights, sweets and a few card games', title: 'Diwali Night', motifs: ['diya', 'marigold', 'burst'], pals: [pal('#4a0f33', '#ffe8b8', '#e8562a', '#ffb01f', '#ffd977'), pal('#fff0d1', '#5a1030', '#d8432b', '#f59a14', '#b01f55'), pal('#0f3b3f', '#ffeec2', '#f0682c', '#ffbe3b', '#f7d98a')] },
    { id: 'holi', name: 'Holi', icon: 'splash', font: 'Bungee', kicker: 'Wear white. Leave colourful.', title: 'Rang Barse', motifs: ['splash', 'hand', 'marigold'], pals: [pal('#fffaf0', '#2c1546', '#ec2f7b', '#12a89d', '#ffb01f'), pal('#5b1d8c', '#ffffff', '#ff4f8b', '#ffd23d', '#3fe0c5'), pal('#ffd43b', '#3a0f3f', '#e52a6f', '#7a2bbf', '#0b9a8d')] },
    { id: 'christmas', name: 'Christmas', icon: 'tree', font: 'Shrikhand', kicker: 'Join us for a jolly good time', title: 'Christmas Do', motifs: ['tree', 'bauble', 'flake'], pals: [pal('#0f3d2e', '#fdf3dd', '#2f8a57', '#e2413b', '#ffe3a1'), pal('#f6eee0', '#3a1414', '#1f7a4d', '#cc2b2b', '#e0a33a'), pal('#a51d24', '#fff3df', '#1e6b45', '#ffc85a', '#ffe9c4')] },
    { id: 'halloween', name: 'Halloween', icon: 'pumpkin', font: 'Bungee', kicker: 'Come as you aren’t', title: 'Fright Night', motifs: ['pumpkin', 'bat', 'moon'], pals: [pal('#22123a', '#f7e6ff', '#e8651b', '#ff9a2e', '#ffe39a'), pal('#ff8a1f', '#20102b', '#c94f0c', '#ffc14d', '#fff0c2'), pal('#16302b', '#eafbd8', '#d95c17', '#ff9c38', '#b7e36a')] },
    { id: 'bollywood', name: 'Bollywood', icon: 'clap', font: 'Yatra One', kicker: 'Lights, camera, thumka', title: 'Filmy Night', motifs: ['clap', 'reel', 'shades'], pals: [pal('#7d1128', '#ffeccb', '#ff8c2b', '#ffce47', '#2b0a17'), pal('#ffc93c', '#3b0b24', '#d9264a', '#fff3d6', '#5d1238'), pal('#0f4a5a', '#fff0d2', '#ff5d5d', '#ffc748', '#08272f')] },
    { id: 'pool', name: 'Pool party', icon: 'ring', font: 'Bungee', kicker: 'Bring a towel and zero plans', title: 'Make a Splash', motifs: ['ring', 'sun', 'waves'], pals: [pal('#16b1c4', '#06303d', '#ff5a5f', '#ffd84d', '#e8fcff'), pal('#ffe08a', '#0b3c49', '#ff6242', '#ff9f1c', '#1aa6b7'), pal('#0b3a5b', '#eafaff', '#ff6f91', '#ffd166', '#3cc8d9')] },
    { id: 'cocktail', name: 'Cocktails', icon: 'martini', font: 'Shrikhand', kicker: 'Shaken, stirred, slightly late', title: 'Cocktail Hour', motifs: ['martini', 'lime', 'note'], pals: [pal('#123b33', '#f6f0d9', '#ff7f6b', '#ffc857', '#9ed34a'), pal('#f9dcd3', '#3b1230', '#e4475b', '#f2a03d', '#6d9f2e'), pal('#2a1238', '#ffe9f0', '#ff6f8b', '#ffbf4a', '#a6dc55')] }
  ];
  const fonts = ['Shrikhand', 'Bungee', 'Yatra One', 'Monoton', 'Caveat Brush', 'Bricolage Grotesque'];
  const layouts = ['Poster', 'Garland', 'Corners'];
  const themeOf = id => themes.find(theme => theme.id === id) || themes[0];

  function artwork(theme, option, p) {
    const [hero, second, third] = theme.motifs;
    const put = (name, x, y, scale, turn = 0) => `<g transform="translate(${x} ${y}) scale(${scale}) rotate(${turn} 50 50)">${motifs[name](p)}</g>`;
    if (option === 0) return `<path d="M0 560q250-90 500 0v140H0z" fill="${p.b}" opacity=".28"/>` +
      put(second, 18, 20, .95, -14) + put(third, 208, 14, .55) + put(second, 390, 26, .85, 16) + put(third, 26, 470, .7, 12) + put(third, 410, 455, .6) +
      put(hero, 140, 455, 2.2);
    if (option === 1) {
      const spots = [[20, 20], [130, 8], [244, 8], [358, 8], [410, 100], [410, 220], [410, 340], [410, 460], [400, 600], [286, 618], [172, 618], [58, 618], [10, 500], [10, 380], [10, 260], [10, 140]];
      return `<rect x="54" y="54" width="392" height="592" rx="26" fill="none" stroke="${p.b}" stroke-width="4"/>` +
        spots.map(([x, y], i) => `<circle cx="${x + 38}" cy="${y + 38}" r="42" fill="${p.bg}"/>` + put(theme.motifs[i % 3], x, y, .76, i % 2 ? 10 : -10)).join('');
    }
    let rays = '';
    for (let i = 0; i < 14; i++) rays += `<path d="M250 350L${250 + 640 * Math.cos(i / 7 * Math.PI)} ${350 + 640 * Math.sin(i / 7 * Math.PI)}L${250 + 640 * Math.cos((i + .5) / 7 * Math.PI)} ${350 + 640 * Math.sin((i + .5) / 7 * Math.PI)}z" fill="${p.b}" opacity=".13"/>`;
    return rays + put(hero, -14, -4, 2.2, -10) + put(second, 296, 480, 2.1, 10) + put(third, 400, 30, .7, 12) + put(third, 300, 92, .42) + put(third, 18, 596, .7) + put(third, 232, 614, .4);
  }

  // Blocks with bind follow the party details until the host rewrites them.
  function defaultBlocks(theme, option) {
    const ink = theme.pals[option].ink, sans = 'Bricolage Grotesque';
    const block = (bind, x, y, w, size, font = sans) => ({ bind, x, y, w, size, font, color: ink, align: 'middle' });
    if (option === 0) return [block('kicker', 250, 134, 380, 22), block('title', 250, 236, 440, 74, theme.font), block('when', 250, 346, 400, 22), block('where', 250, 390, 400, 20), block('note', 250, 434, 340, 16)];
    if (option === 1) return [block('kicker', 250, 170, 270, 22), block('title', 250, 290, 310, 62, theme.font), block('when', 250, 410, 290, 23), block('where', 250, 474, 290, 20), block('note', 250, 542, 290, 16)];
    return [block('kicker', 362, 190, 210, 21), block('title', 250, 310, 440, 76, theme.font), block('when', 160, 428, 260, 21), block('where', 152, 494, 250, 19), block('note', 152, 560, 250, 16)];
  }

  function blockText(block, design, details) {
    if (block.text != null) return block.text;
    const theme = themeOf(design.theme);
    return {
      kicker: theme.kicker, title: details.title || theme.title, when: Party.when(details.when) || 'Date and time',
      where: details.where || 'Address', note: details.note || ''
    }[block.bind] || '';
  }

  const ruler = document.createElement('canvas').getContext('2d');
  function fit(text, block) {
    const maxLines = block.bind === 'title' ? 2 : 4;
    for (let size = block.size; ; size -= 2) {
      ruler.font = `${block.font === 'Bricolage Grotesque' ? 600 : 400} ${size}px "${block.font}"`;
      const lines = [];
      let widest = 0;
      for (const row of text.split('\n')) {
        let current = '';
        for (const word of row.split(' ')) {
          const next = current ? `${current} ${word}` : word;
          if (current && ruler.measureText(next).width > block.w) { lines.push(current); current = word; } else current = next;
        }
        lines.push(current);
      }
      for (const row of lines) widest = Math.max(widest, ruler.measureText(row).width);
      if (size <= 12 || (lines.length <= maxLines && widest <= block.w)) return { size, lines };
    }
  }

  const NS = 'http://www.w3.org/2000/svg';
  function render(design, details, { selected = -1, interactive = false, label = 'Invitation card' } = {}) {
    const theme = themeOf(design.theme), p = { ...theme.pals[design.option] };
    if (/^#[0-9a-f]{6}$/i.test(design.bg || '')) p.bg = design.bg;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'card');
    svg.setAttribute('role', interactive ? 'group' : 'img');
    const blocks = design.blocks || defaultBlocks(theme, design.option);
    svg.setAttribute('aria-label', interactive ? label : `${label}: ${blocks.map(b => blockText(b, design, details)).filter(Boolean).join(', ')}`);
    svg.innerHTML = `<rect width="${W}" height="${H}" fill="${p.bg}"/>${artwork(theme, design.option, p)}`;

    if (design.fx === 'confetti') svg.insertAdjacentHTML('beforeend', `<g class="fall" pointer-events="none">${Array.from({ length: 26 }, (_, i) => `<rect x="${(i * 83) % 490}" y="-20" width="9" height="14" rx="2" fill="${[p.a, p.b, p.c][i % 3]}" style="animation-delay:${(-i * .37).toFixed(2)}s;animation-duration:${4 + i % 4}s"/>`).join('')}</g>`);
    if (design.fx === 'sparkle') svg.insertAdjacentHTML('beforeend', `<g pointer-events="none">${Array.from({ length: 18 }, (_, i) => `<path class="twinkle" transform="translate(${20 + (i * 137) % 460} ${20 + (i * 211) % 660})" d="M0-11l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="${i % 2 ? '#fff' : p.b}" style="animation-delay:${(-i * .3).toFixed(1)}s"/>`).join('')}</g>`);

    blocks.forEach((block, i) => {
      const text = blockText(block, design, details);
      if (!text && !interactive) return;
      const { size, lines } = fit(text, block);
      const leading = size * 1.12, first = block.y - (lines.length - 1) * leading / 2 + size * .34;
      const group = document.createElementNS(NS, 'g');
      const edge = block.x - block.w / 2;
      const x = { start: edge, middle: block.x, end: edge + block.w }[block.align] ?? block.x;
      if (interactive) {
        const frame = document.createElementNS(NS, 'rect');
        const height = lines.length * leading + 12;
        for (const [key, value] of Object.entries({ x: edge - 6, y: block.y - height / 2, width: block.w + 12, height, rx: 6, class: `block-frame${i === selected ? ' is-selected' : ''}` })) frame.setAttribute(key, value);
        group.append(frame);
        group.setAttribute('tabindex', 0);
        group.setAttribute('role', 'button');
        group.setAttribute('aria-label', `Edit text: ${text || 'empty'}`);
        group.setAttribute('class', 'block');
        group.dataset.index = i;
      }
      const node = document.createElementNS(NS, 'text');
      for (const [key, value] of Object.entries({ 'font-family': `"${block.font}", sans-serif`, 'font-size': size, 'font-weight': block.font === 'Bricolage Grotesque' ? 600 : 400, fill: block.color, 'text-anchor': block.align })) node.setAttribute(key, value);
      lines.forEach((row, n) => {
        const span = document.createElementNS(NS, 'tspan');
        span.setAttribute('x', x);
        span.setAttribute('y', first + n * leading);
        span.textContent = row;
        node.append(span);
      });
      group.append(node);
      svg.append(group);
    });
    return svg;
  }

  // Never trust a card that arrives in a link: keep known values, clamp the rest.
  function clean(design) {
    const number = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));
    const theme = themeOf(design?.theme);
    const hex = value => /^#[0-9a-f]{6}$/i.test(value || '') ? value : null;
    const option = Math.floor(number(design?.option, 0, 2));
    return {
      theme: theme.id, option, bg: hex(design?.bg), fx: ['none', 'confetti', 'sparkle'].includes(design?.fx) ? design.fx : 'none',
      blocks: Array.isArray(design?.blocks) ? design.blocks.slice(0, 12).filter(block => block && typeof block === 'object').map(block => ({
        bind: ['kicker', 'title', 'when', 'where', 'note'].includes(block.bind) ? block.bind : undefined,
        text: block.text == null ? undefined : String(block.text).slice(0, 200),
        x: number(block.x, 0, W), y: number(block.y, 0, H), w: number(block.w, 60, W), size: number(block.size, 12, 120),
        font: fonts.includes(block.font) ? block.font : fonts[5], color: hex(block.color) || theme.pals[option].ink,
        align: ['start', 'middle', 'end'].includes(block.align) ? block.align : 'middle'
      })) : null
    };
  }

  const icon = theme => `<svg viewBox="0 0 100 100" aria-hidden="true">${motifs[theme.icon](theme.pals[1])}</svg>`;
  return { themes, fonts, layouts, themeOf, defaultBlocks, blockText, render, clean, icon, W, H };
})();
