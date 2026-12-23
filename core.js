// Shared logic: saved state, links, head counts, costs and small page helpers.
window.Party = (() => {
  const text = (value, max) => String(value ?? '').trim().slice(0, max);
  const count = (value, max = 20) => Math.max(0, Math.min(max, Math.floor(Number(value) || 0)));
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => b.toString(36).padStart(2, '0')).join('');
  const STATUS = { waiting: 'No reply yet', yes: 'Coming', maybe: 'Maybe', no: 'Not coming' };

  /* Saved party */
  const KEY = 'house-party-2';
  const option = ([label, each, price, adult = false]) => ({ id: newId().slice(0, 4), label, each, price, adult });
  const fresh = () => ({
    id: newId(),
    design: { theme: 'birthday', option: 0, bg: null, fx: 'confetti', blocks: null },
    details: { title: '', host: '', when: '', where: '', note: '', phone: '' },
    food: [['Paneer tikka', 1, 120], ['Chicken tikka', 1, 150], ['Pizza', 2, 70], ['Biryani', 1, 180], ['Dessert', 1, 60]].map(option),
    drinks: [['Soft drinks', 2, 25], ['Mocktails', 1, 80], ['Beer', 2, 150, true], ['Whisky', 2, 120, true]].map(option),
    questions: [],
    guests: [],
    costs: { hosts: 1, extra: 10, budget: '', basis: 'all', fixed: [{ id: newId(), label: 'Ice, cups and plates', price: 400 }] }
  });
  const store = { state: null };
  store.load = () => { try { store.state = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { store.state = fresh(); } };
  store.save = () => { try { localStorage.setItem(KEY, JSON.stringify(store.state)); } catch { toast('This browser is blocking storage, so your party won’t be saved.'); } };
  store.reset = () => { store.state = fresh(); store.save(); };
  store.KEY = KEY;

  /* Links: the data travels after the "#", so it never reaches a server. */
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

  function inviteLink(state, guest) {
    const { design, details, food, drinks, questions } = state;
    return linkTo('invite', {
      p: state.id, i: guest?.id, n: guest?.name, d: design, e: details,
      f: food.map(o => [o.id, o.label]), k: drinks.map(o => [o.id, o.label, o.adult ? 1 : 0]),
      q: questions.map(q => [q.id, q.label, ...q.choices])
    });
  }
  function readInvite(hash) {
    const data = decode((/#invite=([\w-]+)/.exec(hash) || [])[1] || '');
    if (!data || !data.p) return null;
    const e = data.e || {};
    const options = value => list(value, 20).filter(Array.isArray).map(([id, label, adult]) => ({ id: text(id, 12), label: text(label, 40), adult: !!adult }));
    return {
      party: text(data.p, 20), id: text(data.i, 20), name: text(data.n, 60), design: Cards.clean(data.d),
      details: { title: text(e.title, 80), host: text(e.host, 60), when: text(e.when, 20), where: text(e.where, 200), note: text(e.note, 300), phone: text(e.phone, 20) },
      food: options(data.f), drinks: options(data.k),
      questions: list(data.q, 10).filter(Array.isArray).map(([id, label, ...choices]) => ({ id: text(id, 12), label: text(label, 120), choices: choices.slice(0, 8).map(c => text(c, 40)) }))
    };
  }
  // Accepts a link or a whole message with a link in it.
  function readReply(message) {
    const data = decode((/#reply=([\w-]+)/.exec(message) || [])[1] || '');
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
  function whatsapp(message, phone = '') {
    let digits = phone.replace(/\D/g, '').replace(/^0+/, '');
    if (digits.length === 10 && !phone.trim().startsWith('+')) digits = `91${digits}`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }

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
    catch { window.prompt('Copy this text:', message); }
  }
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#ffb52e', '#ff5a6b', '#31d3c0', '#fff3e2'];
    const layer = el('div', { className: 'confetti', ariaHidden: 'true' }, Array.from({ length: 70 }, (_, i) => {
      const bit = el('i');
      bit.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % 4]};animation-delay:${Math.random() * .6}s;animation-duration:${2 + Math.random() * 1.6}s`;
      return bit;
    }));
    document.body.append(layer);
    setTimeout(() => layer.remove(), 4500);
  }

  return { text, count, newId, STATUS, store, linkTo, inviteLink, readInvite, readReply, estimate, money, when, whatsapp, map, el, toast, copy, confetti };
})();
