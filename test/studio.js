// Middle floor: choose a theme, edit the card, add details, set questions, get the link.
window.Studio = (() => {
  const { el, text, newId, store, inviteLink, inviteData, map, toast, copy, letters, tilt } = Party;
  const steps = ['Theme', 'Card', 'Details', 'Questions', 'Get link'];
  let root, step = 0, selected = 1, history = [], lastEdit = '';
  const state = () => store.state;
  // Ready-made choices: [name, servings each, rough price per serving, alcohol].
  // The ids are fixed, so switching one off and on again keeps guests' answers.
  const menu = (letter, rows) => rows.map(([label, each, price, adult = false], i) => ({ id: letter + i, label, each, price, adult }));
  const menus = {
    food: menu('f', [['Paneer tikka', 1, 120], ['Chicken tikka', 1, 150], ['Kebabs', 1, 150], ['Momos', 1, 80], ['Samosa', 2, 20], ['Spring rolls', 1, 80], ['Fries', 1, 70], ['Pizza', 2, 70], ['Burgers', 1, 100], ['Pasta', 1, 130], ['Noodles', 1, 100], ['Biryani', 1, 180], ['Butter chicken', 1, 200], ['Dal and naan', 1, 120], ['Salad', 1, 50], ['Cake', 1, 80], ['Ice cream', 1, 60]]),
    drinks: menu('d', [['Soft drinks', 2, 25], ['Juice', 1, 40], ['Mocktails', 1, 80], ['Cold coffee', 1, 70], ['Lassi', 1, 50], ['Chai', 1, 20], ['Beer', 2, 150, true], ['Wine', 1, 250, true], ['Whisky', 2, 120, true], ['Vodka', 2, 100, true], ['Rum', 2, 80, true], ['Gin', 2, 130, true]])
  };
  const save = () => store.save();
  const field = (label, control, className = '') => el('label', { className }, label, control);

  function show(next, focus = true) {
    const again = next === step && root.firstChild; // a redraw, so nothing needs to arrive
    step = next;
    root.replaceChildren(
      el('nav', { className: 'steps', ariaLabel: 'Invitation steps' }, steps.map((name, i) =>
        el('button', { type: 'button', ariaCurrent: i === step ? 'step' : null, onclick: () => show(i) }, name))),
      el('div', { className: again ? 'step' : 'step is-new' }, [themeStep, cardStep, detailsStep, questionsStep, linkStep][step]()));
    if (focus) {
      const heading = root.querySelector('h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      scrollTo({ top: 0 });
    }
  }
  const footer = (label = `Next: ${steps[step + 1]}`) => el('div', { className: 'step-foot' },
    step > 0 && el('button', { type: 'button', onclick: () => show(step - 1) }, 'Back'),
    el('button', { type: 'button', className: 'primary', onclick: () => show(step + 1) }, label));
  const title = (heading, copyText) => {
    const node = el('h2', {}, heading);
    letters(node);
    return el('header', { className: 'step-head' }, node, copyText && el('p', {}, copyText));
  };

  /* 1. Theme */
  function themeStep() {
    return [title('What are you celebrating?', 'Pick a theme. You can change everything on the card next.'),
      el('div', { className: 'themes' }, Cards.themes.map((theme, i) => {
        const isOn = state().design.theme === theme.id;
        const button = el('button', { type: 'button', className: `theme${isOn ? ' is-on' : ''}`, ariaPressed: String(isOn), onclick: () => {
          if (!isOn) { remember(); Object.assign(state().design, { theme: theme.id, option: 0, bg: null, blocks: null }); save(); }
          show(1);
        } }, Cards.render({ theme: theme.id, option: 0 }, {}, { label: theme.name }), el('span', {}, theme.name));
        button.style.setProperty('--i', i);
        return tilt(button);
      }))];
  }

  /* 2. Card editor */
  function remember(key = '') {
    if (key && key === lastEdit) return; // one undo step per run of typing or dragging
    lastEdit = key;
    history.push(JSON.stringify(state().design));
    if (history.length > 60) history.shift();
  }
  function blocks() {
    const design = state().design;
    design.blocks ??= Cards.defaultBlocks(Cards.themeOf(design.theme), design.option);
    return design.blocks;
  }
  let stage, panel;
  function drawCard(focus) {
    const card = Cards.render(state().design, state().details, { selected, interactive: true, label: 'Card editor' });
    stage.replaceChildren(card);
    if (focus) card.querySelector(`[data-index="${selected}"]`)?.focus({ preventScroll: true });
  }
  function change(key, update, redrawPanel = false) {
    remember(key);
    update(blocks()[selected]);
    save();
    drawCard();
    if (redrawPanel) drawPanel();
  }
  function select(index, focus) {
    if (index !== selected) lastEdit = '';
    selected = index;
    drawCard(focus);
    drawPanel();
  }

  function cardStep() {
    selected = 1;
    const { design } = state();
    const theme = Cards.themeOf(design.theme);
    stage = el('div', { className: 'card-stage' });
    panel = el('div', { className: 'panel' });
    const options = el('div', { className: 'options', role: 'group', ariaLabel: 'Card options' }, Cards.layouts.map((name, option) =>
      el('button', { type: 'button', ariaPressed: String(design.option === option), onclick: () => {
        if (design.option === option) return;
        remember();
        Object.assign(design, { option, bg: null, blocks: null });
        save();
        show(1, false);
      } }, Cards.render({ theme: theme.id, option }, state().details, { label: name }), el('span', {}, name))));
    stage.addEventListener('pointerdown', startDrag);
    stage.addEventListener('focusin', event => {
      const index = event.target.closest?.('.block')?.dataset.index;
      if (index !== undefined && Number(index) !== selected) select(Number(index), true);
    });
    stage.addEventListener('keydown', nudge);
    drawCard();
    drawPanel();
    return [title('Make the card yours', 'Tap any text to edit it, or drag it to move it.'),
      options, el('div', { className: 'editor' }, stage, panel), footer()];
  }

  function toCard(event) {
    const svg = stage.firstElementChild;
    return new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  }
  function startDrag(event) {
    const block = event.target.closest('.block');
    if (!block) return;
    event.preventDefault();
    select(Number(block.dataset.index), true);
    const from = toCard(event), { x, y } = blocks()[selected];
    let moved = false;
    const move = next => {
      const to = toCard(next);
      if (!moved && Math.hypot(to.x - from.x, to.y - from.y) < 5) return;
      if (!moved) { moved = true; lastEdit = ''; }
      change('drag', b => { b.x = Math.round(Math.max(0, Math.min(Cards.W, x + to.x - from.x))); b.y = Math.round(Math.max(0, Math.min(Cards.H, y + to.y - from.y))); });
    };
    const end = () => {
      lastEdit = '';
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', end);
      removeEventListener('pointercancel', end);
      if (!moved && matchMedia('(pointer: fine)').matches) panel.querySelector('textarea')?.focus({ preventScroll: true });
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', end);
    addEventListener('pointercancel', end);
  }
  function nudge(event) {
    if (!event.target.closest('.block')) return;
    const [dx, dy] = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[event.key] || [];
    if (dx !== undefined) { event.preventDefault(); change('nudge', b => { b.x += dx; b.y += dy; }); drawCard(true); }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); panel.querySelector('textarea').focus(); }
    else if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); removeBlock(); }
  }
  function removeBlock() {
    if (blocks().length < 2) return toast('A card needs at least one line of text.');
    remember();
    blocks().splice(selected, 1);
    save();
    select(Math.max(0, selected - 1));
  }

  function drawPanel() {
    const { design, details } = state();
    const theme = Cards.themeOf(design.theme), palette = theme.pals[design.option];
    const list = design.blocks || Cards.defaultBlocks(theme, design.option);
    selected = Math.min(selected, list.length - 1);
    const block = list[selected];
    const words = el('textarea', { rows: 3, maxLength: 200, value: Cards.blockText(block, design, details) });
    words.addEventListener('input', () => change(`text${selected}`, b => { b.text = words.value; }));
    const font = el('select', {}, Cards.fonts.map(name => el('option', { value: name }, name)));
    font.value = block.font;
    font.addEventListener('change', () => change('', b => { b.font = font.value; }));
    const range = (label, key, min, max) => {
      const input = el('input', { type: 'range', min, max, value: block[key] });
      input.addEventListener('input', () => change(`${key}${selected}`, b => { b[key] = Number(input.value); }));
      return field(label, input);
    };
    const colour = (label, value, apply) => {
      const input = el('input', { type: 'color', value });
      input.addEventListener('input', () => apply(input.value));
      return field(label, input);
    };
    const swatches = (label, colors, apply) => el('div', { className: 'swatches', role: 'group', ariaLabel: label }, [...new Set(colors)].map(color => {
      const button = el('button', { type: 'button', ariaLabel: `${label} ${color}`, onclick: () => apply(color) });
      button.style.background = color;
      return button;
    }));
    const setText = color => change('', b => { b.color = color; }, true);
    const setBackground = (color, key = '') => { remember(key); design.bg = color; save(); drawCard(); };
    const aligned = [['start', 'Left'], ['middle', 'Centre'], ['end', 'Right']].map(([value, label]) =>
      el('button', { type: 'button', ariaPressed: String(block.align === value), onclick: () => change('', b => { b.align = value; }, true) }, label));
    const effects = [['sparkle', 'Gold dust'], ['confetti', 'Confetti'], ['none', 'None']].map(([value, label]) =>
      el('button', { type: 'button', ariaPressed: String(design.fx === value), onclick: () => { remember(); design.fx = value; save(); drawCard(); drawPanel(); } }, label));

    panel.replaceChildren(
      el('section', {}, el('h3', {}, 'Text'), field('Words', words),
        block.bind && block.text != null && ['title', 'when', 'where', 'note'].includes(block.bind) &&
          el('button', { type: 'button', className: 'quiet', onclick: () => change('', b => { delete b.text; }, true) }, 'Use the party details instead'),
        field('Font', font), el('div', { className: 'pair' }, range('Size', 'size', 12, 120), range('Width', 'w', 80, 480)),
        colour('Text colour', block.color, value => change(`color${selected}`, b => { b.color = value; })),
        swatches('Text colour', [palette.ink, '#ffffff', '#1c1020', palette.a, palette.b, palette.c], setText),
        el('div', { className: 'segments', role: 'group', ariaLabel: 'Text alignment' }, aligned),
        el('div', { className: 'buttons' },
          el('button', { type: 'button', onclick: () => {
            remember();
            blocks().push({ text: 'Your text', x: 250, y: 350, w: 260, size: 24, font: 'Anek Latin', color: palette.ink, align: 'middle' });
            save();
            select(blocks().length - 1);
          } }, 'Add text'),
          el('button', { type: 'button', onclick: removeBlock }, 'Delete text'))),
      el('section', {}, el('h3', {}, 'Background'),
        colour('Card colour', design.bg || palette.bg, value => setBackground(value, 'bg')),
        swatches('Card colour', theme.pals.flatMap(p => [p.bg, p.a]), color => { setBackground(color); drawPanel(); })),
      el('section', {}, el('h3', {}, 'Effect'), el('div', { className: 'segments', role: 'group', ariaLabel: 'Card effect' }, effects)),
      el('button', { type: 'button', className: 'quiet', disabled: !history.length, onclick: () => {
        lastEdit = '';
        state().design = JSON.parse(history.pop());
        save();
        show(1, false);
      } }, 'Undo last change'));
  }

  /* 3. Details */
  function detailsStep() {
    const { details } = state();
    const input = (key, props) => {
      const node = el(props.rows ? 'textarea' : 'input', { ...props, value: details[key] });
      node.addEventListener('input', () => { details[key] = node.value; save(); });
      return node;
    };
    const mapBox = el('div', { className: 'map-box' });
    let shown = null;
    const drawMap = () => {
      const address = details.where.trim();
      if (address === shown) return;
      shown = address;
      mapBox.replaceChildren(address.length > 3
        ? map.frame(map.place(address), 'Map of the party address')
        : el('p', {}, 'Add the address to see it on Google Maps.'));
    };
    const where = input('where', { maxLength: 200, placeholder: 'Sector 29, Gurugram', autocomplete: 'off' });
    let typing;
    where.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(drawMap, 900); });
    where.addEventListener('change', drawMap);
    drawMap();
    return [title('Where and when?', 'These fill in the card for you. Guests also get the map and a route.'),
      el('div', { className: 'two-up' },
        el('div', { className: 'fields' },
          field('Party name', input('title', { maxLength: 80, placeholder: Cards.themeOf(state().design.theme).title }), 'wide'),
          field('Your name', input('host', { maxLength: 60 })),
          field('Date and time', input('when', { type: 'datetime-local' })),
          field('Address', where, 'wide'),
          field('Note for guests', input('note', { rows: 2, maxLength: 300, placeholder: 'Dress code, parking, what to bring' }), 'wide')),
        mapBox), footer()];
  }

  /* 4. Questions */
  function questionsStep() {
    const optionList = (key, heading, hint, placeholder) => {
      const box = el('section', { className: 'question' });
      const menu = menus[key];
      const draw = () => {
        const items = state()[key];
        const same = (a, b) => a.label.toLowerCase() === b.label.toLowerCase();
        const toggle = item => {
          const chosen = items.find(o => same(o, item));
          if (!chosen && items.length >= 20) return toast('That’s 20 options, which is the most a card can hold.');
          state()[key] = chosen ? items.filter(o => o !== chosen) : [...items, { ...item }];
          save(); draw();
        };
        const all = [...menu, ...items.filter(item => !menu.some(o => same(o, item)))];
        const name = el('input', { maxLength: 40, placeholder, required: true, ariaLabel: `Add something else to ${key}` });
        const adult = el('input', { type: 'checkbox' });
        box.replaceChildren(el('h3', {}, heading), el('p', { className: 'hint' }, hint),
          el('div', { className: 'menu', role: 'group', ariaLabel: heading }, all.map(item => el('button', {
            type: 'button', ariaPressed: String(items.some(o => same(o, item))),
            onclick: event => { const at = [...event.currentTarget.parentNode.children].indexOf(event.currentTarget); toggle(item); const now = box.querySelectorAll('.menu button')[at]; now?.focus(); now?.classList.add('is-popped'); }
          }, item.label, item.adult && el('small', {}, 'adults')))),
          el('form', { className: 'inline', onsubmit: event => {
            event.preventDefault();
            const label = text(name.value, 40);
            if (!label) return;
            if (all.some(o => same(o, { label }) && items.some(i => same(i, o)))) return toast(`${label} is already on the card.`);
            toggle(menu.find(o => same(o, { label })) || { id: newId().slice(0, 4), label, each: 1, price: 0, adult: adult.checked });
            box.querySelector('form input').focus();
          } }, name, key === 'drinks' && el('label', { className: 'check' }, adult, 'Alcohol'), el('button', {}, 'Add')));
      };
      draw();
      return box;
    };
    const extra = el('section', { className: 'question wide' });
    const drawExtra = () => {
      const label = el('input', { maxLength: 120, placeholder: 'Will you need parking?', required: true });
      const choices = el('input', { maxLength: 200, placeholder: 'Yes, No' });
      extra.replaceChildren(el('h3', {}, 'Anything else you want to ask?'),
        el('ul', { className: 'asked' }, state().questions.map(question => el('li', {}, el('div', {}, el('strong', {}, question.label), el('span', {}, question.choices.length ? question.choices.join(', ') : 'Guests type an answer')),
          el('button', { type: 'button', className: 'quiet', ariaLabel: `Remove question: ${question.label}`, onclick: () => { state().questions = state().questions.filter(q => q !== question); save(); drawExtra(); } }, 'Remove')))),
        el('form', { className: 'fields', onsubmit: event => {
          event.preventDefault();
          if (!text(label.value, 120)) return;
          if (state().questions.length >= 10) return toast('That’s 10 questions. Remove one to add another.');
          state().questions.push({ id: newId().slice(0, 4), label: text(label.value, 120), choices: [...new Set(choices.value.split(',').map(c => text(c, 40)).filter(Boolean))].slice(0, 8) });
          save(); drawExtra();
          extra.querySelector('form input').focus();
        } }, field('Question', label), field('Choices, separated by commas (leave empty for a typed answer)', choices), el('div', { className: 'wide' }, el('button', {}, 'Add question'))));
    };
    drawExtra();

    return [title('What will you ask your guests?', 'Tap the food and drinks you’re serving. Guests answer when they open their invite, and can pick as many as they like.'),
      el('div', { className: 'ask' },
          optionList('food', 'Which food are you serving?', 'Tap all that apply.', 'Add another dish'),
          optionList('drinks', 'Which drinks are you serving?', 'Tap all that apply. Alcohol is counted for adults only.', 'Add another drink'), extra), footer()];
  }
  /* 5. Get the link. The host shares it however they like. */
  function ready() {
    const missing = [['when', 'date'], ['where', 'address']].filter(([key]) => !state().details[key].trim()).map(([, label]) => label);
    if (!missing.length) return true;
    show(2);
    toast(`Add the ${missing.join(' and ')} first, then get your link.`);
    return false;
  }

  // Saves what guests see behind the link. The link itself never changes for a party.
  const isSaved = () => state().shared === JSON.stringify(inviteData(state()));
  async function share() {
    if (!ready()) return false;
    if (isSaved()) return true;
    const { id, key } = state(), data = inviteData(state()), now = JSON.stringify(data);
    if (!await Live.saveInvite(id, key, data)) { toast('Your invite couldn’t be saved. Check your internet connection and try again.'); return false; }
    if (state().id !== id) return false;
    state().shared = now;
    save();
    return true;
  }

  function linkStep() {
    const shared = el('div', { className: 'shared' });
    let copied;
    const reveal = async event => {
      const pressed = event?.currentTarget;
      if (pressed) { pressed.disabled = true; pressed.textContent = 'Saving…'; }
      const saved = await share();
      if (pressed) { pressed.disabled = false; pressed.textContent = label; }
      if (!saved || (pressed && !shared.isConnected)) return;
      const link = inviteLink(state());
      const box = el('input', { readOnly: true, value: link, ariaLabel: 'Your invite link', onfocus: () => box.select() });
      shared.replaceChildren(box, el('div', { className: 'buttons' },
        el('button', { type: 'button', className: 'primary', onclick: event => {
          const button = event.currentTarget;
          box.select();
          copy(link, 'Link copied. Paste it wherever you like.');
          button.classList.add('is-popped');
          clearTimeout(copied);
          copied = setTimeout(() => button.classList.remove('is-popped'), 600);
        } }, 'Copy link'),
        el('a', { className: 'button', href: link, target: '_blank', rel: 'noopener' }, 'Open it as a guest')),
        el('p', { className: 'hint' }, 'Send this one link to everyone. If you change something later, come back here and update it. The link stays the same.'));
      if (!pressed) return;
      shared.classList.add('is-open');
      shared.querySelector('button').focus({ preventScroll: true });
    };
    const label = state().shared ? 'Update my invite' : 'Get my invite link';
    if (state().shared && isSaved()) reveal();
    else shared.append(el('p', { className: 'hint' }, state().shared ? 'You’ve changed the invite. Update it so guests see the new version. Your link stays the same.' : 'One link for everyone. Guests type their own name.'),
      el('div', { className: 'buttons' }, el('button', { type: 'button', className: 'primary big', onclick: reveal }, label)));

    const listBox = el('ul', { className: 'people' });
    const draw = () => listBox.replaceChildren(...state().guests.map(guest => el('li', {}, el('div', {}, el('strong', {}, guest.name), el('span', {}, Party.STATUS[guest.status])),
      el('button', { type: 'button', ariaLabel: `Copy the link for ${guest.name}`, onclick: async () => { if (await share()) copy(inviteLink(state(), guest), `Link for ${guest.name} copied.`); } }, 'Copy link'))));
    draw();
    const name = el('input', { maxLength: 60, placeholder: 'Guest name', required: true, ariaLabel: 'Guest name' });
    const local = location.protocol === 'file:' || ['localhost', '127.0.0.1'].includes(location.hostname);
    return [title('Get your invite link', 'Share it anywhere you like. Guests open it and answer, and their reply appears on your dashboard.'),
      local && el('p', { className: 'notice' }, 'This copy is running on your own computer, so these links won’t open for guests. Use the online version.'),
      el('div', { className: 'two-up send' },
        tilt(el('div', { className: 'alive sheen' }, Cards.render(state().design, state().details))),
        el('div', { className: 'send-side' },
          el('section', {}, el('h3', {}, 'Your invite link'), shared),
          el('section', {}, el('h3', {}, 'A personal link (optional)'), el('p', { className: 'hint' }, 'Add a name and that guest’s invite greets them by name.'),
            el('form', { className: 'inline', onsubmit: event => {
              event.preventDefault();
              if (!text(name.value, 60)) return;
              state().guests.push({ id: newId(), name: text(name.value, 60), status: 'waiting', adults: 1, kids: 0, food: [], drinks: [], answers: {}, message: '' });
              save(); draw();
              name.value = ''; name.focus();
            } }, name, el('button', {}, 'Add')), listBox))),
      el('div', { className: 'step-foot' }, el('button', { type: 'button', onclick: () => show(3) }, 'Back'), el('a', { className: 'button primary', href: '#dashboard' }, 'Go down to the dashboard'))];
  }

  return { start(node) { root = node; show(0, false); }, show, refresh() { if (root) show(step, false); } };
})();
