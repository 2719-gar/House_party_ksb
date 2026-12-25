// Card themes, artwork and rendering. Every card is an SVG, 500 by 700.
window.Cards = (() => {
  const W = 500, H = 700, GOLD = '#d9b36c', CREAM = '#f8ecdc';
  const fonts = ['Anybody', 'Anek Latin', 'Rozha One', 'Limelight', 'Chonburi', 'Bodoni Moda', 'Italiana', 'Cormorant Garamond', 'Pinyon Script', 'Josefin Sans', 'Figtree'];
  const layouts = ['Photo', 'Arch', 'Classic'];

  /* crop: the part of the photo behind the whole card [x, y, width], 5:7.
     spot: the detail shown in the arch [x, y, width]. text: where words sit on the photo. */
  const theme = (id, name, title, kicker, font, src, crop, spot, text, deep, paper) => ({
    id, name, title, kicker, font, src, crop, spot, text,
    pals: [
      { bg: deep, ink: CREAM, a: GOLD, b: '#f3d9a4', c: '#a8323f' },
      { bg: paper, ink: deep, a: '#96631f', b: '#7d1f2c', c: '#4d5a3c' },
      { bg: deep, ink: '#f3dfb8', a: GOLD, b: CREAM, c: '#c9757a' }
    ]
  });
  const themes = [
    theme('birthday', 'Birthday', 'Birthday Dinner', 'Cake at midnight', 'Rozha One', 'kitchen.webp', [900, 436, 420], [975, 690, 270], 'high', '#3a1220', '#f4e7e0'),
    theme('houseparty', 'House party', 'House Party', 'Good music, better company', 'Anybody', 'lounge.webp', [850, 110, 640], [900, 270, 430], 'low', '#150e0b', '#f1e8da'),
    theme('housewarming', 'Housewarming', 'Come See Our New Home', 'The boxes are unpacked', 'Chonburi', 'study.webp', [640, 130, 420], [860, 290, 270], 'low', '#2c1b0f', '#f0e6d4'),
    theme('dinner', 'Dinner party', 'Dinner at Ours', 'Come hungry', 'Rozha One', 'kitchen.webp', [470, 128, 640], [555, 560, 400], 'low', '#2b0f11', '#f3e8dc'),
    theme('cocktail', 'Cocktail night', 'Cocktail Hour', 'Shaken, stirred, slightly late', 'Limelight', 'kitchen.webp', [880, 20, 440], [930, 130, 330], 'low', '#0f2a24', '#e9ece0'),
    theme('anniversary', 'Anniversary', 'Our Anniversary', 'Celebrate with us', 'Rozha One', 'kitchen.webp', [60, 436, 420], [90, 470, 310], 'low', '#4a0f1c', '#f6e8e4'),
    theme('movie', 'Movie night', 'Movie Night', 'Lights off at eight', 'Limelight', 'study.webp', [110, 60, 560], [380, 360, 400], 'high', '#111827', '#e6e8ea'),
    theme('games', 'Game night', 'Game Night', 'Bring your poker face', 'Anybody', 'lounge.webp', [440, 408, 440], [480, 590, 330], 'low', '#1d2416', '#ebead9'),
    theme('gettogether', 'Get-together', 'It’s Been Too Long', 'Everyone, one room', 'Chonburi', 'kitchen.webp', [322, 170, 360], [330, 180, 330], 'low', '#2c1a29', '#efe6ea')
  ];
  const themeOf = id => themes.find(item => item.id === id) || themes[0];

  let uid = 0;
  const picture = (item, [x, y, w], ratio, box) => `<svg ${box} viewBox="${x} ${y} ${w} ${w * ratio}" preserveAspectRatio="xMidYMid slice"><image href="${item.src}" width="1536" height="1024"/></svg>`;
  function artwork(item, option, p) {
    const id = `card-${++uid}`, line = `fill="none" stroke="${p.a}"`;
    if (option === 0) {
      const low = item.text === 'low';
      return `<defs><linearGradient id="${id}" x1="0" x2="0" y1="${low ? 1 : 0}" y2="${low ? 0 : 1}"><stop offset=".18" stop-color="${p.bg}" stop-opacity=".96"/><stop offset=".42" stop-color="${p.bg}" stop-opacity=".72"/><stop offset=".72" stop-color="${p.bg}" stop-opacity="0"/></linearGradient></defs>` +
        `${picture(item, item.crop, 1.4, `width="${W}" height="${H}"`)}<rect width="${W}" height="${H}" fill="url(#${id})"/><rect x="18" y="18" width="464" height="664" ${line} stroke-opacity=".55"/>`;
    }
    if (option === 1) {
      const arch = (x, top, bottom) => `M${x} ${bottom}V${top + 250 - x}a${250 - x} ${250 - x} 0 0 1 ${500 - 2 * x} 0V${bottom}z`;
      return `<defs><clipPath id="${id}"><path d="${arch(112, 48, 362)}"/></clipPath></defs><g clip-path="url(#${id})">${picture(item, item.spot, 1.14, 'x="112" y="48" width="276" height="314"')}</g>` +
        `<path d="${arch(100, 36, 374)}" ${line} stroke-width="1.5"/><path d="M215 674h26m18 0h26M250 667l7 7-7 7-7-7z" ${line} stroke-width="1.5"/>`;
    }
    const rays = Array.from({ length: 19 }, (_, i) => {
      const angle = Math.PI * (i + 1) / 20, long = i % 2 ? 128 : 150;
      return `M${250 - 46 * Math.cos(angle)} ${668 - 46 * Math.sin(angle)}L${250 - long * Math.cos(angle)} ${668 - long * Math.sin(angle)}`;
    }).join('');
    return `<rect x="20" y="20" width="460" height="660" ${line} stroke-width="1.5"/><rect x="29" y="29" width="442" height="642" ${line} stroke-opacity=".5"/>` +
      `<path d="${rays}M204 668a46 46 0 0 1 92 0M216 668a34 34 0 0 1 68 0M228 668a22 22 0 0 1 44 0" ${line} stroke-width="1.5"/>` +
      `<path d="M150 92h84m32 0h84M250 80l12 12-12 12-12-12z" ${line} stroke-width="1.5"/>`;
  }

  // Blocks with bind follow the party details until the host rewrites them.
  function defaultBlocks(item, option) {
    const p = item.pals[option], scale = { Anybody: .8, Limelight: .84, Chonburi: .8 }[item.font] || .96;
    const block = (bind, y, w, size, font = 'Anek Latin', color = p.ink) => ({ bind, x: 250, y, w, size, font, color, align: 'middle' });
    const set = (kicker, title, size, when, step, w) => [block('kicker', kicker, w, 18, 'Anek Latin', p.a), block('title', title, w, Math.round(size * scale), item.font), block('when', when, w, 20), block('where', when + step, w, 18), block('note', when + 2 * step, w, 16)];
    if (option === 0) return item.text === 'low' ? set(396, 486, 72, 584, 32, 420) : set(62, 152, 72, 250, 32, 420);
    if (option === 1) return set(408, 482, 56, 566, 31, 420);
    return set(152, 262, 76, 382, 36, 390);
  }

  function blockText(block, design, details) {
    if (block.text != null) return block.text;
    const item = themeOf(design.theme);
    return {
      kicker: item.kicker, title: details.title || item.title, when: Party.when(details.when) || 'Date and time',
      where: details.where || 'Address', note: details.note || ''
    }[block.bind] || '';
  }

  const weight = font => ({ Figtree: 500, 'Anek Latin': 500, Anybody: 750 })[font] || 400;
  const ruler = document.createElement('canvas').getContext('2d');
  function fit(text, block) {
    const maxLines = block.bind === 'title' ? 2 : block.bind ? 1 : 4;
    for (let size = block.size; ; size -= 1) {
      ruler.font = `${weight(block.font)} ${size}px "${block.font}"`;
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
      if (size <= 13 || (lines.length <= maxLines && widest <= block.w)) return { size, lines };
    }
  }

  const NS = 'http://www.w3.org/2000/svg';
  function render(design, details, { selected = -1, interactive = false, label = 'Invitation card' } = {}) {
    const item = themeOf(design.theme), p = { ...item.pals[design.option] };
    if (/^#[0-9a-f]{6}$/i.test(design.bg || '')) p.bg = design.bg;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'card');
    svg.setAttribute('role', interactive ? 'group' : 'img');
    const blocks = design.blocks || defaultBlocks(item, design.option);
    svg.setAttribute('aria-label', interactive ? label : `${label}: ${blocks.map(b => blockText(b, design, details)).filter(Boolean).join(', ')}`);
    svg.innerHTML = `<rect width="${W}" height="${H}" fill="${p.bg}"/>${artwork(item, design.option, p)}`;

    if (design.fx === 'confetti') svg.insertAdjacentHTML('beforeend', `<g class="fall" pointer-events="none">${Array.from({ length: 24 }, (_, i) => `<rect x="${(i * 83) % 490}" y="-20" width="4" height="${8 + i % 3 * 3}" fill="${[p.a, p.b, p.c][i % 3]}" style="animation-delay:${(-i * .57).toFixed(2)}s;animation-duration:${7 + i % 5}s"/>`).join('')}</g>`);
    if (design.fx === 'sparkle') svg.insertAdjacentHTML('beforeend', `<g pointer-events="none">${Array.from({ length: 34 }, (_, i) => `<circle class="twinkle" cx="${10 + (i * 137) % 480}" cy="${10 + (i * 211) % 680}" r="${1 + i % 3 * .7}" fill="${i % 3 ? p.a : p.b}" style="animation-delay:${(-i * .43).toFixed(1)}s"/>`).join('')}</g>`);

    blocks.forEach((block, i) => {
      const text = blockText(block, design, details);
      if (!text && !interactive) return;
      const { size, lines } = fit(text, block);
      const leading = size * 1.08, first = block.y - (lines.length - 1) * leading / 2 + size * .34;
      const group = document.createElementNS(NS, 'g');
      const edge = block.x - block.w / 2;
      const x = { start: edge, middle: block.x, end: edge + block.w }[block.align] ?? block.x;
      if (interactive) {
        const frame = document.createElementNS(NS, 'rect');
        const height = lines.length * leading + 10;
        for (const [key, value] of Object.entries({ x: edge - 6, y: block.y - height / 2, width: block.w + 12, height, rx: 2, class: `block-frame${i === selected ? ' is-selected' : ''}` })) frame.setAttribute(key, value);
        group.append(frame);
        group.setAttribute('tabindex', 0);
        group.setAttribute('role', 'button');
        group.setAttribute('aria-label', `Edit text: ${text || 'empty'}`);
        group.setAttribute('class', 'block');
        group.dataset.index = i;
      }
      const node = document.createElementNS(NS, 'text');
      for (const [key, value] of Object.entries({ 'font-family': `"${block.font}", serif`, 'font-size': size, 'font-weight': weight(block.font), fill: block.color, 'text-anchor': block.align })) node.setAttribute(key, value);
      lines.forEach((row, n) => {
        const span = document.createElementNS(NS, 'tspan');
        span.setAttribute('x', x);
        span.setAttribute('y', first + n * leading);
        span.textContent = row;
        node.append(span);
      });
      group.append(node);
      if (!interactive) { group.setAttribute('class', 'line'); group.style.setProperty('--i', i); }
      svg.append(group);
    });
    return svg;
  }

  // Never trust a card that arrives in a link: keep known values, clamp the rest.
  function clean(design) {
    const number = (value, min, max) => Math.max(min, Math.min(max, Number(value) || 0));
    const item = themeOf(design?.theme);
    const hex = value => /^#[0-9a-f]{6}$/i.test(value || '') ? value : null;
    const option = Math.floor(number(design?.option, 0, 2));
    return {
      theme: item.id, option, bg: hex(design?.bg), fx: ['none', 'confetti', 'sparkle'].includes(design?.fx) ? design.fx : 'none',
      blocks: Array.isArray(design?.blocks) ? design.blocks.slice(0, 12).filter(block => block && typeof block === 'object').map(block => ({
        bind: ['kicker', 'title', 'when', 'where', 'note'].includes(block.bind) ? block.bind : undefined,
        text: block.text == null ? undefined : String(block.text).slice(0, 200),
        x: number(block.x, 0, W), y: number(block.y, 0, H), w: number(block.w, 60, W), size: number(block.size, 12, 120),
        font: fonts.includes(block.font) ? block.font : 'Figtree', color: hex(block.color) || item.pals[option].ink,
        align: ['start', 'middle', 'end'].includes(block.align) ? block.align : 'middle'
      })) : null
    };
  }
  // A saved card from an older set of themes starts again from the new artwork.
  const isCurrent = design => themes.some(item => item.id === design.theme) && !(design.blocks || []).some(block => !fonts.includes(block.font));

  return { themes, fonts, layouts, themeOf, defaultBlocks, blockText, render, clean, isCurrent, W, H };
})();
