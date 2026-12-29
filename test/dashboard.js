// Ground floor: what guests answered, and what the party will cost.
window.Dashboard = (() => {
  const { el, newId, store, STATUS, readReply, cleanReply, estimate, money, toast, copy, confirmThen, roll, confetti } = Party;
  let root, resultBox, openGuest = null;
  let shownTotal = 0, shownTally = {}, arrived = new Set();
  const state = () => store.state;

  function record(message) {
    const reply = readReply(message);
    if (!reply) { toast('That doesn’t contain an RSVP link. Paste the whole message.'); return false; }
    if (reply.party !== state().id) { toast('That reply is for a different party, or you made this party in another browser.'); return false; }
    put(reply.guest);
    store.save();
    toast(`${reply.guest.name}: ${STATUS[reply.guest.status].toLowerCase()}. Added to your dashboard.`);
    return true;
  }

  function put(answer) {
    const existing = state().guests.find(guest => guest.id === answer.id);
    if (existing) Object.assign(existing, answer); else state().guests.push(answer);
  }

  // Replies that arrived by themselves. The rows come from guests, so they get
  // the same checks as a pasted message.
  function receive(rows) {
    if (!rows.length) return;
    const names = [];
    for (const row of rows) {
      const reply = cleanReply({ ...row.data, p: state().id, i: row.guest });
      if (reply) { put(reply.guest); arrived.add(reply.guest.id); names.push([reply.guest.name, STATUS[reply.guest.status].toLowerCase()]); }
      state().seen = Math.max(state().seen || 0, row.seq);
    }
    store.save();
    if (names.length) toast(names.length === 1 ? `${names[0][0]} just replied: ${names[0][1]}.` : `${names.length} new replies.`);
    if (names.some(([, status]) => status === STATUS.yes.toLowerCase())) confetti();
    // Don't redraw a field while the host is typing in it.
    if (!root.contains(document.activeElement) || !document.activeElement.matches('input, select')) refresh();
    else document.activeElement.addEventListener('blur', () => setTimeout(refresh), { once: true });
  }
  const statusText = () => ({ on: 'Live. New replies appear here by themselves.', connecting: 'Connecting to live replies…', offline: 'Live replies aren’t connecting right now. It keeps trying.' })[Live.status] || 'Live replies are off. Paste a guest’s RSVP message below.';
  function showStatus() {
    const line = root?.querySelector('.live');
    if (!line || (line.dataset.status === Live.status)) return;
    line.dataset.status = Live.status;
    line.textContent = statusText();
  }
  const labels = (ids, options) => options.filter(option => ids?.includes(option.id)).map(option => option.label).join(', ');

  function guestRow(guest) {
    const status = el('select', { ariaLabel: `Reply from ${guest.name}`, onchange: () => { guest.status = status.value; store.save(); refresh(); } },
      Object.entries(STATUS).map(([value, label]) => el('option', { value }, label)));
    status.value = guest.status;
    const facts = [['Party of', guest.status === 'no' ? '' : `${guest.adults} adult${guest.adults === 1 ? '' : 's'}${guest.kids ? `, ${guest.kids} child${guest.kids === 1 ? '' : 'ren'}` : ''}`],
      ['Food', labels(guest.food, state().food)], ['Drinks', labels(guest.drinks, state().drinks)],
      ...state().questions.map(question => [question.label, guest.answers?.[question.id]]), ['Message', guest.message]].filter(([, value]) => value);
    const details = el('details', { open: openGuest === guest.id, ontoggle: () => { if (details.open) openGuest = guest.id; else if (openGuest === guest.id) openGuest = null; } },
      el('summary', {}, el('strong', {}, guest.name)),
      el('dl', {}, facts.map(([label, value]) => el('div', {}, el('dt', {}, label), el('dd', {}, value)))),
      el('button', { type: 'button', className: 'quiet', onclick: () => confirmThen(`Remove ${guest.name} and their answers?`, 'Remove', () => {
        state().guests = state().guests.filter(g => g.id !== guest.id);
        store.save(); refresh();
        Live.remove(state().id, state().key, guest.id).then(done => { if (!done) toast(`Removed here, but ${guest.name}’s reply couldn’t be deleted from the database.`); });
      }) }, 'Remove guest'));
    return el('li', { className: `is-${guest.status}${arrived.delete(guest.id) ? ' is-new' : ''}` }, details, status);
  }

  function answers() {
    const { guests, food, drinks, questions } = state();
    const replied = guests.filter(guest => guest.status === 'yes' || guest.status === 'maybe');
    const group = (heading, rows) => {
      const most = Math.max(1, ...rows.map(row => row[1]));
      return el('section', { className: 'poll' }, el('h3', {}, heading), rows.length ? el('ul', {}, rows.map(([label, votes]) => {
        const bar = el('i');
        bar.style.width = `${votes / most * 100}%`;
        return el('li', {}, el('span', {}, label), el('b', {}, String(votes)), el('div', {}, bar));
      })) : el('p', { className: 'hint' }, 'No answers yet.'));
    };
    const size = (guest, option) => guest.adults + (option.adult ? 0 : guest.kids);
    const picks = (key, options) => options.map(option => [option.label, replied.filter(g => g[key]?.includes(option.id)).reduce((n, g) => n + size(g, option), 0)]);
    return el('div', { className: 'polls' }, group('Food, by people', picks('food', food)), group('Drinks, by people', picks('drinks', drinks)),
      questions.map(question => {
        const given = replied.map(guest => guest.answers?.[question.id]).filter(Boolean);
        const names = question.choices.length ? question.choices : [...new Set(given)];
        return group(question.label, names.map(name => [name, given.filter(answer => answer === name).length]));
      }));
  }

  function result() {
    const { costs } = state();
    const sums = estimate(state());
    const rows = [['Food', sums.foodTotal], ['Drinks', sums.drinksTotal], ['Other costs', sums.fixed]];
    const budget = Number(costs.budget);
    House.board(state().guests.filter(guest => guest.status === 'yes').reduce((n, guest) => n + guest.adults + guest.kids, 0), money(sums.total));
    const unpriced = [...sums.food, ...sums.drinks].filter(line => !line.item.price).map(line => line.item.label);
    const total = el('p', { className: 'total' });
    roll(total, shownTotal, sums.total, money);
    shownTotal = sums.total;
    resultBox.replaceChildren(
      el('p', { className: 'total-label' }, `Estimate for ${sums.heads} ${sums.heads === 1 ? 'person' : 'people'}`),
      total, el('p', {}, `${money(sums.perHead)} each`),
      el('dl', {}, rows.map(([label, value]) => el('div', {}, el('dt', {}, label), el('dd', {}, money(value))))),
      budget > 0 ? el('p', { className: sums.total > budget ? 'over' : 'under' }, sums.total > budget ? `${money(sums.total - budget)} over budget` : `${money(budget - sums.total)} left in budget`) : '',
      unpriced.length ? el('p', { className: 'under' }, `Not counted yet, because there’s no price: ${unpriced.join(', ')}`) : '',
      el('button', { type: 'button', onclick: () => copy(shoppingList(), 'Shopping list copied.') }, 'Copy shopping list'));
    for (const line of [...sums.food, ...sums.drinks]) {
      const row = root.querySelector(`[data-item="${line.item.id}"]`);
      if (!row) continue;
      row.querySelector('.servings').textContent = `${line.servings} serving${line.servings === 1 ? '' : 's'}`;
      row.querySelector('.cost').textContent = money(line.cost);
    }
  }
  function shoppingList() {
    const sums = estimate(state());
    return [`Shopping list for ${state().details.title || 'the party'} (${sums.heads} people)`,
      ...[...sums.food, ...sums.drinks].filter(line => line.servings).map(line => `- ${line.item.label}: ${line.servings} servings, ${money(line.cost)}`),
      ...state().costs.fixed.map(row => `- ${row.label || 'Other'}: ${money(row.price)}`), `Total: ${money(sums.total)}`].join('\n');
  }

  function number(object, key, label, max = 1e6) {
    const input = el('input', { type: 'number', min: 0, max, step: 'any', inputMode: 'decimal', value: object[key], ariaLabel: label });
    input.addEventListener('input', () => { object[key] = Math.max(0, Math.min(max, Number(input.value) || 0)); store.save(); result(); });
    return input;
  }

  function costTable() {
    const { food, drinks, costs } = state();
    const rows = (heading, items) => el('section', { className: 'costs' }, el('h3', {}, heading), !items.length && el('p', { className: 'hint' }, 'Nothing chosen yet. ', el('a', { href: '#studio', onclick: () => Studio.show(3, false) }, 'Choose what you’re serving'), '.'), el('ul', {}, items.map(item => {
      const row = el('li', {}, el('strong', {}, item.label),
        el('label', {}, 'Servings each', number(item, 'each', `Servings of ${item.label} each`, 50)), el('label', {}, 'Price per serving (₹)', number(item, 'price', `Price of one serving of ${item.label}`)),
        el('span', { className: 'servings' }), el('span', { className: 'cost' }));
      row.dataset.item = item.id;
      return row;
    })));
    const other = el('section', { className: 'costs' }, el('h3', {}, 'Other costs'), el('ul', {}, costs.fixed.map(row => {
      const name = el('input', { maxLength: 40, value: row.label, placeholder: 'Decorations', ariaLabel: 'Name of cost', oninput: () => { row.label = name.value; store.save(); } });
      return el('li', { className: 'fixed-cost' }, el('label', {}, 'Item', name), el('label', {}, 'Price (₹)', number(row, 'price', 'Price')),
        el('button', { type: 'button', className: 'quiet', onclick: () => { costs.fixed = costs.fixed.filter(r => r !== row); store.save(); refresh(); } }, 'Remove'));
    })), el('button', { type: 'button', onclick: () => { costs.fixed.push({ id: newId(), label: '', price: 0 }); store.save(); refresh(); } }, 'Add a cost'));
    return [rows('Food', food), rows('Drinks', drinks), other];
  }

  /* The private host link, which opens this dashboard in any browser. */
  function showSaved() {
    const line = root?.querySelector('.saved');
    if (line && state().sync) line.textContent = `Last saved online: ${new Date(state().sync.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}`;
  }
  function hostLink() {
    if (state().sync) return el('section', {}, el('h2', {}, 'Your private host link'),
      el('p', {}, 'Open it on any phone or computer to get this dashboard back. Save it somewhere safe, like your notes.'),
      el('p', { className: 'notice' }, 'Don’t send this one to guests. Anyone who has it can see every reply and change or delete your party.'),
      el('div', { className: 'buttons' }, el('button', { type: 'button', onclick: () => copy(Backup.link(), 'Host link copied. Keep it to yourself.') }, 'Copy my host link')),
      el('p', { className: 'hint saved' }));
    const make = el('button', { type: 'button', className: 'primary', onclick: async () => {
      make.disabled = true;
      make.textContent = 'Saving…';
      const made = await Backup.enable();
      refresh();
      toast(made ? 'Your host link is ready. Copy it and keep it safe.' : 'That didn’t save. Check your internet connection and try again.');
    } }, 'Make my host link');
    return el('section', {}, el('h2', {}, 'Don’t lose your party'),
      el('p', {}, 'Your party is saved only in this browser. Make a private link and you can open this dashboard on any phone or computer.'),
      el('div', { className: 'buttons' }, make));
  }

  function refresh() {
    if (!root) return;
    const { guests, costs } = state();
    const tally = status => guests.filter(guest => guest.status === status).length;
    const reply = el('input', { placeholder: 'Paste a guest’s message here', required: true, ariaLabel: 'Guest’s reply' });
    const basis = el('select', { onchange: () => { costs.basis = basis.value; store.save(); result(); } },
      [['yes', 'Only guests who said yes'], ['maybe', 'Yes and maybe'], ['all', 'Everyone who might come']].map(([value, label]) => el('option', { value }, label)));
    basis.value = costs.basis;
    resultBox = el('div', { className: 'result' });
    const tallyNode = status => { const node = roll(el('dd'), shownTally[status] || 0, tally(status)); shownTally[status] = tally(status); return node; };
    const strip = el('div', { className: 'strip', ariaHidden: 'true' }, ['yes', 'maybe', 'no', 'waiting'].filter(tally).map(status => { const part = el('i', { className: `is-${status}` }); part.style.flexGrow = tally(status); return part; }));

    root.replaceChildren(
      el('header', { className: 'step-head' }, el('h2', { tabIndex: -1 }, 'Who’s coming, and what it costs')),
      el('section', { className: 'replies' },
        el('dl', { className: 'tallies' }, ['yes', 'maybe', 'no', 'waiting'].map(status => el('div', { className: `is-${status}` }, tallyNode(status), el('dt', {}, STATUS[status])))), strip,
        el('p', { className: 'live', role: 'status' }),
        guests.length ? el('ul', { className: 'guest-list' }, guests.map(guestRow)) : el('p', { className: 'empty' }, 'No guests yet. ', el('a', { href: '#studio', onclick: () => Studio.show(4, false) }, 'Get your invite link'), '.'),
        el('details', { className: 'by-hand', open: Live.status === 'off' }, el('summary', {}, 'Did a guest send you their RSVP as a message?'),
          el('form', { className: 'inline', onsubmit: event => { event.preventDefault(); if (record(reply.value)) refresh(); } }, reply, el('button', { className: 'primary' }, 'Add reply')),
          el('p', { className: 'hint' }, 'Or tap the link in the message, in this same browser.'))),
      el('section', {}, el('h2', {}, 'What they picked'), answers()),
      el('section', { className: 'estimate' }, el('h2', {}, 'The estimate'),
        el('p', { className: 'hint' }, 'Starting prices are rough guesses, so change them to match yours. You, and guests who haven’t picked yet, are assumed to choose like everyone else.'),
        el('div', { className: 'estimate-grid' },
          el('div', {}, el('div', { className: 'fields rules' },
            el('label', {}, 'Count', basis), el('label', {}, 'People hosting', number(costs, 'hosts', 'People hosting', 20)),
            el('label', {}, 'Extra food and drink (%)', number(costs, 'extra', 'Extra percentage', 100)), el('label', {}, 'Budget (₹)', number(costs, 'budget', 'Budget', 1e8))), costTable()),
          resultBox)),
      Partners.section(),
      hostLink(),
      el('footer', { className: 'foot' }, el('p', { className: 'hint' }, state().sync ? 'Your party is saved online and in this browser.' : 'Your party is saved in this browser, so open the dashboard here.'), el('button', { type: 'button', className: 'quiet', onclick: () => confirmThen('Start a new party? This deletes the current card, guests and answers, and the invite links and host link you already have stop working.', 'Start a new party', () => {
        const { id, key } = state();
        Live.remove(id, key).then(done => { if (!done) toast('The old party is gone from this browser, but its replies couldn’t be deleted from the database.'); });
        store.reset(); refresh(); Studio.show(0, false); location.hash = '#studio';
      }) }, 'Start a new party')));
    result();
    showStatus();
    showSaved();
  }
  return { start(node) { root = node; refresh(); }, refresh, record, receive, showStatus, showSaved };
})();
