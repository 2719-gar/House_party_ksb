// Shared logic: saved state, links, head counts, costs and small page helpers.
window.Party = (() => {
  const text = (value, max) => String(value ?? '').trim().slice(0, max);
  const count = (value, max = 20) => Math.max(0, Math.min(max, Math.floor(Number(value) || 0)));
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => b.toString(36).padStart(2, '0')).join('');
  const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
  const STATUS = { waiting: 'No reply yet', yes: 'Coming', maybe: 'Maybe', no: 'Not coming' };

  /* Saved party */
  // The test copy at /test/ shares the live site's storage, so it keeps its party apart.
  const isTest = location.pathname.includes('/test/');
  const KEY = isTest ? 'house-party-test' : 'house-party-2';
  const fresh = () => ({
    id: newId(),
    key: newKey(), // proves to the database that this browser is the host; only ever in the private host link
    seen: 0,
    design: { theme: 'houseparty', option: 0, bg: null, fx: 'sparkle', blocks: null },
    details: { title: '', host: '', when: '', where: '', note: '' },
    food: [],
    drinks: [],
    questions: [],
    guests: [],
    costs: { hosts: 1, extra: 10, budget: '', basis: 'all', fixed: [{ id: newId(), label: 'Ice, cups and plates', price: 400 }] }
  });
  const store = { state: null };
  store.load = () => { try { store.state = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { store.state = fresh(); } store.state.key ??= newKey(); delete store.state.details.phone; };
  store.save = () => { try { localStorage.setItem(KEY, JSON.stringify(store.state)); } catch { toast('This browser is blocking storage, so your party won’t be saved.'); } store.onsave?.(); };
  store.reset = () => { store.state = fresh(); store.save(); };
  // Takes a party that was saved online, keeping only the shapes the app expects.
  store.adopt = (data, id, key) => {
    const base = fresh(), rows = value => list(value, 600).filter(row => row && typeof row === 'object' && row.id);
    const items = value => rows(value).map(row => ({ ...row, label: text(row.label, 40), each: Number(row.each) || 0, price: Number(row.price) || 0 }));
    store.state = {
      id, key, seen: Number(data.seen) || 0, design: Cards.clean(data.design),
      details: Object.fromEntries(Object.keys(base.details).map(name => [name, text(data.details?.[name], 300)])),
      food: items(data.food), drinks: items(data.drinks),
      questions: rows(data.questions).map(row => ({ ...row, label: text(row.label, 120), choices: list(row.choices, 8).map(choice => text(choice, 40)) })),
      guests: rows(data.guests).filter(row => row.status in STATUS).map(row => ({ ...row, name: text(row.name, 60) || 'Guest', adults: Math.max(1, count(row.adults)), kids: count(row.kids), food: list(row.food, 20), drinks: list(row.drinks, 20), answers: row.answers && typeof row.answers === 'object' ? row.answers : {} })),
      costs: { ...base.costs, ...data.costs, fixed: rows(data.costs?.fixed).map(row => ({ id: row.id, label: text(row.label, 40), price: Number(row.price) || 0 })) }
    };
    if (typeof data.shared === 'string') store.state.shared = data.shared;
  };
  store.KEY = KEY;

  /* Links. An invite link is short: a code for the invite saved in the database.
     Reply links, and invite links from before that, carry their data after the "#". */
  function encode(data) {
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    let binary = '';
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(code) {
    try {
      const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
      const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, c => c.charCodeAt(0))));
      return data && typeof data === 'object' ? data : null;
    } catch { return null; }
  }
  const linkTo = (kind, data) => `${location.href.split('#')[0]}#${kind}=${encode(data)}`;
  const list = (value, max) => Array.isArray(value) ? value.slice(0, max) : [];

  const isInvite = hash => /^#(i|invite)=/.test(hash);
  function inviteLink(state, guest) {
    const name = guest && encodeURIComponent(guest.name).replace(/[-.!~*'()_]/g, c => '%' + c.charCodeAt(0).toString(16));
    return `${location.origin}${location.pathname.replace(/index\.html$/, '')}#i=${state.id}${guest ? `-${guest.id}-${name}` : ''}`;
  }
  // Reads a short link: the party, and the guest when the link is personal.
  function readCode(hash) {
    const [, party, id = '', name = ''] = /^#i=([a-z0-9]{6,20})(?:-([a-z0-9]{6,20})-([^-]*))?/.exec(hash) || [];
    if (!party) return null;
    try { return { party, id, name: text(decodeURIComponent(name), 60) }; } catch { return { party, id, name: '' }; }
  }
  // What guests need to see. This is what the database keeps.
  function inviteData({ id, design, details, food, drinks, questions }) {
    return {
      p: id, d: Cards.clean(design), e: details,
      f: food.map(o => [o.id, o.label]), k: drinks.map(o => [o.id, o.label, o.adult ? 1 : 0]),
      q: questions.map(q => [q.id, q.label, ...q.choices])
    };
  }
  const readInvite = hash => cleanInvite(decode((/#invite=([\w-]+)/.exec(hash) || [])[1] || ''));
  function cleanInvite(data) {
    if (!data || !data.p) return null;
    const e = data.e || {};
    const options = value => list(value, 20).filter(Array.isArray).map(([id, label, adult]) => ({ id: text(id, 12), label: text(label, 40), adult: !!adult }));
    return {
      party: text(data.p, 20), id: text(data.i, 20), name: text(data.n, 60), design: Cards.clean(data.d),
      details: { title: text(e.title, 80), host: text(e.host, 60), when: text(e.when, 20), where: text(e.where, 200), note: text(e.note, 300) },
      food: options(data.f), drinks: options(data.k),
      questions: list(data.q, 10).filter(Array.isArray).map(([id, label, ...choices]) => ({ id: text(id, 12), label: text(label, 120), choices: choices.slice(0, 8).map(c => text(c, 40)) }))
    };
  }
  // Accepts a link or a whole message with a link in it.
  const readReply = message => cleanReply(decode((/#reply=([\w-]+)/.exec(message) || [])[1] || ''));
  function cleanReply(data) {
    if (!data || !data.p || !data.i || !['yes', 'maybe', 'no'].includes(data.s)) return null;
    const answers = {};
    for (const [id, value] of Object.entries(data.q && typeof data.q === 'object' ? data.q : {}).slice(0, 10)) answers[text(id, 12)] = text(value, 200);
    return {
      party: text(data.p, 20),
      guest: {
        id: text(data.i, 20), name: text(data.n, 60) || 'Guest', status: data.s, adults: Math.max(1, count(data.a)), kids: count(data.c),
        food: list(data.f, 20).map(id => text(id, 12)), drinks: list(data.k, 20).map(id => text(id, 12)), answers, message: text(data.m, 200)
      }
    };
  }

  /* Estimate. Replies count exactly. The hosts, and guests who haven't picked
     anything yet, are assumed to choose like everyone who has (or half the
     menu each until the first reply arrives). */
  function estimate({ food, drinks, guests, costs }) {
    const coming = guests.filter(g => g.status === 'yes' || (costs.basis !== 'yes' && g.status === 'maybe') || (costs.basis === 'all' && g.status === 'waiting'));
    const picked = coming.filter(g => g.food?.length || g.drinks?.length);
    const unpicked = coming.filter(g => !picked.includes(g));
    const adults = group => group.reduce((n, g) => n + g.adults, 0);
    const people = group => group.reduce((n, g) => n + g.adults + g.kids, 0);
    const lines = group => (group === 'food' ? food : drinks).map(item => {
      const size = item.adult ? adults : people;
      const votes = size(coming.filter(g => g[group]?.includes(item.id)));
      const rate = size(picked) ? votes / size(picked) : .5;
      const eaters = votes + rate * (size(unpicked) + costs.hosts);
      const servings = Math.ceil(+(eaters * item.each * (1 + costs.extra / 100)).toFixed(6));
      return { item, votes, servings, cost: servings * item.price };
    });
    const sum = rows => rows.reduce((n, row) => n + row.cost, 0);
    const foodLines = lines('food'), drinkLines = lines('drinks');
    const fixed = costs.fixed.reduce((n, row) => n + row.price, 0);
    const heads = people(coming) + costs.hosts;
    const total = sum(foodLines) + sum(drinkLines) + fixed;
    return { food: foodLines, drinks: drinkLines, foodTotal: sum(foodLines), drinksTotal: sum(drinkLines), fixed, total, heads, perHead: heads ? total / heads : 0 };
  }

  /* Formatting */
  const money = value => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value);
  const when = value => {
    const date = new Date(value);
    return isNaN(date) ? '' : date.toLocaleString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  };

  /* Google Maps, without an API key */
  const map = {
    place: address => `https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`,
    route: (from, to) => `https://www.google.com/maps?saddr=${encodeURIComponent(from)}&daddr=${encodeURIComponent(to)}&output=embed`,
    directions: (to, from) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(to)}${from ? `&origin=${encodeURIComponent(from)}` : ''}`,
    frame: (src, title) => el('iframe', { className: 'map', src, title, loading: 'lazy', referrerPolicy: 'no-referrer-when-downgrade', allowFullscreen: true })
  };

  /* Page helpers. el() only ever sets text, so guest input can't inject markup. */
  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(props)) {
      if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else if (key in node) node[key] = value;
      else node.setAttribute(key, value);
    }
    node.append(...children.flat().filter(child => child != null && child !== false));
    return node;
  }
  let toastTimer;
  function toast(message) {
    const node = document.getElementById('toast');
    node.textContent = message;
    node.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('is-shown'), 4500);
  }
  async function copy(message, done) {
    try { await navigator.clipboard.writeText(message); toast(done); }
    catch {
      // Some browsers block the clipboard, so try the older way, then show the text.
      const box = el('textarea', { value: message, readOnly: true, rows: 5, ariaLabel: 'Text to copy' });
      const sheet = dialog('Copy this', [box], [['Done', true]]);
      box.focus(); box.select();
      let copied = false;
      try { copied = document.execCommand('copy'); } catch {}
      if (copied) { sheet.close(); toast(done); }
    }
  }
  // Built into the page, because some in-app browsers don't show confirm() boxes.
  function dialog(message, body, choices, onpick) {
    const node = el('dialog', { className: 'ask-box', onclose: () => node.remove() }, el('p', {}, message), body,
      el('div', { className: 'buttons' }, choices.map(([label, value], i) => el('button', { type: 'button', className: i ? '' : 'primary', onclick: () => { node.close(); onpick?.(value); } }, label))));
    document.body.append(node);
    node.showModal();
    return node;
  }
  const confirmThen = (message, label, action) => dialog(message, [], [[label, true], ['Cancel', false]], yes => { if (yes) action(); });
  /* Motion */
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // Splits a line into letters that arrive one after another. Screen readers get the whole line.
  function letters(node, from = 0) {
    const line = node.textContent;
    let i = from;
    const words = line.split(' ').map(word => el('span', { className: 'word' }, [...word].map(letter => { const span = el('span', { className: 'ch' }, letter); span.style.setProperty('--i', i++); return span; })));
    node.replaceChildren(el('span', { className: 'sr' }, line), el('span', { ariaHidden: 'true' }, words.flatMap((word, n) => n ? [' ', word] : [word])));
    return i;
  }
  // Rolls a number from its old value to the new one.
  function roll(node, from, to, format = String) {
    node.textContent = format(to);
    if (from === to || still.matches || document.hidden) return node;
    const began = performance.now(), length = 800;
    const tick = now => {
      const at = Math.min(1, Math.max(0, (now - began) / length)), eased = 1 - (1 - at) ** 4;
      node.textContent = format(Math.round(from + (to - from) * eased));
      if (at < 1 && node.isConnected) requestAnimationFrame(tick);
    };
    setTimeout(() => { requestAnimationFrame(tick); });
    setTimeout(() => { node.textContent = format(to); }, length + 200);
    return node;
  }
  // Leans a card towards the pointer.
  function tilt(node) {
    node.classList.add('tilt');
    node.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return;
      const box = node.getBoundingClientRect(), x = (event.clientX - box.left) / box.width - .5, y = (event.clientY - box.top) / box.height - .5;
      node.style.setProperty('--ry', `${(x * 14).toFixed(1)}deg`);
      node.style.setProperty('--rx', `${(-y * 11).toFixed(1)}deg`);
    });
    node.addEventListener('pointerleave', () => { node.style.removeProperty('--ry'); node.style.removeProperty('--rx'); });
    return node;
  }
  function confetti() {
    if (still.matches) return;
    const colors = ['#d9b36c', '#f3d9a4', '#a8323f', '#f8ecdc'];
    const layer = el('div', { className: 'confetti', ariaHidden: 'true' }, Array.from({ length: 70 }, (_, i) => {
      const bit = el('i');
      bit.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 4]};animation-delay:${Math.random() * .6}s;animation-duration:${2 + Math.random() * 1.6}s`;
      return bit;
    }));
    document.body.append(layer);
    setTimeout(() => layer.remove(), 4500);
  }

  return { isTest, text, count, newId, STATUS, store, linkTo, isInvite, inviteLink, readCode, inviteData, readInvite, cleanInvite, readReply, cleanReply, estimate, money, when, map, el, toast, copy, confirmThen, letters, roll, tilt, confetti };
})();
