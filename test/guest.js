// What a guest sees: the envelope opens, then the card, the questions and the map.
window.Guest = (() => {
  const { el, newId, text, count, linkTo, readInvite, readCode, cleanInvite, map, copy, confetti, toast, letters } = Party;

  /* The RSVP card: artwork on top, the questions underneath in the same colours. */
  const light = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((sum, c, i) => sum + c * [.2126, .7152, .0722][i], 0);
  const contrast = (a, b) => { const [low, high] = [light(a), light(b)].sort((x, y) => x - y); return (high + .05) / (low + .05); };
  function paint(node, design) {
    const palette = Cards.themeOf(design.theme).pals[design.option], paper = design.bg || palette.bg;
    const ink = contrast(palette.ink, paper) >= 4.5 ? palette.ink : contrast('#ffffff', paper) > contrast('#1c1020', paper) ? '#ffffff' : '#1c1020';
    node.style.setProperty('--paper', paper);
    node.style.setProperty('--ink', ink);
    return node;
  }

  function questions(invite, previous, onsubmit) {
    const host = invite.details.host || 'your host';
    const picks = (legend, name, options, chosen, type = 'checkbox') => options.length > 0 && el('fieldset', { className: 'picks' }, el('legend', {}, legend),
      type === 'checkbox' && el('p', { className: 'hint' }, 'Pick as many as you like.'),
      el('div', {}, options.map(([value, label]) => el('label', {}, el('input', { type, name, value, checked: chosen.includes(value) }), el('span', {}, label)))));
    const number = (label, name, value, min) => el('label', {}, label, el('input', { type: 'number', name, value, min, max: 20, step: 1, inputMode: 'numeric', required: true }));
    const coming = el('fieldset', { className: 'answer' }, el('legend', {}, 'Are you coming?'), el('div', {}, [['yes', 'Yes'], ['no', 'No'], ['maybe', 'Maybe']].map(([value, label]) =>
      el('label', {}, el('input', { type: 'radio', name: 'status', value, required: true, checked: previous.status === value }), el('span', {}, label)))));
    const rest = el('fieldset', { className: 'rest' },
      picks('What would you like to eat?', 'food', invite.food.map(o => [o.id, o.label]), previous.food || []),
      picks('What would you like to drink?', 'drinks', invite.drinks.map(o => [o.id, o.label]), previous.drinks || []),
      invite.questions.map(question => question.choices.length
        ? picks(question.label, `q-${question.id}`, question.choices.map(choice => [choice, choice]), [previous.answers?.[question.id]], 'radio')
        : el('label', {}, question.label, el('input', { name: `q-${question.id}`, maxLength: 200, value: previous.answers?.[question.id] || '' }))),
      el('div', { className: 'pair' }, number('Adults, including you', 'adults', previous.adults || 1, 1), number('Children', 'kids', previous.kids || 0, 0)));
    const form = el('form', { className: 'rsvp', onsubmit }, coming, rest,
      el('label', {}, 'Your name', el('input', { name: 'name', value: previous.name || invite.name || '', maxLength: 60, required: true, autocomplete: 'name' })),
      el('label', {}, `Message for ${host} (optional)`, el('input', { name: 'message', maxLength: 200, value: previous.message || '' })),
      el('div', {}, el('button', { className: 'primary big' }, 'Send my RSVP'), el('p', { className: 'hint' }, `Your answers go to ${host}’s dashboard.`)));
    const sync = () => { const away = new FormData(form).get('status') === 'no'; rest.hidden = away; rest.disabled = away; };
    form.addEventListener('change', sync);
    sync();
    return form;
  }

  // A short link holds a code, so fetch the invite first. Older links carry it all.
  async function start(root) {
    root.hidden = false;
    addEventListener('hashchange', () => location.reload());
    const say = (heading, line, ...more) => root.replaceChildren(el('div', { className: 'broken' }, el('h1', {}, heading), line && el('p', {}, line), more));
    const code = readCode(location.hash);
    let invite = code ? null : readInvite(location.hash);
    if (code) {
      say('Opening your invite…');
      try { invite = cleanInvite(await Live.readInvite(code.party)); }
      catch { return say('Your invite didn’t load', 'Check your internet connection, then try again.', el('div', { className: 'buttons' }, el('button', { type: 'button', className: 'primary', onclick: () => location.reload() }, 'Try again'))); }
      if (!invite) return say('This invite isn’t available', 'The host may have ended it, or the link may be incomplete. Ask them to send it again.');
      Object.assign(invite, code);
      root.replaceChildren();
    }
    if (!invite) return say('This invite link is incomplete', 'Ask your host to send it again, then open the full link.');
    const { details, design } = invite;
    const title = details.title || Cards.themeOf(design.theme).title;
    document.title = `You’re invited: ${title}`;

    // Group links carry no guest id, so remember one here. Answering again then
    // updates the first reply instead of adding the same person twice.
    const memory = `house-party-rsvp-${invite.party}`;
    let previous = {};
    try { previous = JSON.parse(localStorage.getItem(memory)) || {}; } catch {}
    if (invite.id && previous.id !== invite.id) previous = {};
    const id = invite.id || previous.id || newId();

    const envelope = el('div', { className: 'envelope' }, el('div', { className: 'envelope-back' }), el('div', { className: 'envelope-card alive sheen' }, Cards.render(design, details)), el('div', { className: 'envelope-front' }), el('div', { className: 'envelope-flap' }));
    const greeting = el('h1', {}, invite.name ? `${invite.name}, you’re invited` : 'You’re invited');
    letters(greeting);
    root.append(el('header', { className: 'arrival' }, greeting));
    // The card's words arrive once. A later redraw must not hide them again.
    setTimeout(() => envelope.classList.add('is-settled'), 4200);

    // Text is measured to fit the card, so draw it again once its font arrives.
    document.fonts.addEventListener('loadingdone', () => envelope.querySelector('.card').replaceWith(Cards.render(design, details)));

    const form = questions(invite, previous, submit);
    form.classList.add('is-arriving');
    form.addEventListener('animationend', event => { if (event.target === form) form.classList.remove('is-arriving'); });
    root.append(el('div', { className: `guest-body${details.where ? '' : ' no-map'}` },
      paint(el('div', { className: 'invite-column' }, envelope, form), design), details.where && directions(details.where)));
    let sending = false;
    async function submit(event) {
      event.preventDefault();
      if (sending) return;
      const data = new FormData(form), status = data.get('status');
      if (!text(data.get('name'), 60)) return toast('Add your name so your host knows who replied.');
      const answers = {};
      for (const question of invite.questions) { const value = text(data.get(`q-${question.id}`), 200); if (value) answers[question.id] = value; }
      const reply = { id, name: text(data.get('name'), 60), status, adults: Math.max(1, count(data.get('adults'))), kids: count(data.get('kids')), food: data.getAll('food'), drinks: data.getAll('drinks'), answers, message: text(data.get('message'), 200) };
      try { localStorage.setItem(memory, JSON.stringify(reply)); } catch {}

      const names = (ids, options) => options.filter(o => ids.includes(o.id)).map(o => o.label).join(', ');
      const people = reply.adults + reply.kids, food = names(reply.food, invite.food), drinks = names(reply.drinks, invite.drinks);
      const packed = { n: reply.name, s: status, a: reply.adults, c: reply.kids, f: reply.food, k: reply.drinks, q: answers, m: reply.message };
      const button = form.querySelector('button.primary');
      sending = button.disabled = true;
      button.textContent = 'Sending…';
      const arrived = await Live.send(invite.party, id, packed);
      sending = button.disabled = false;
      button.textContent = 'Send my RSVP';
      const change = el('button', { type: 'button', className: 'quiet', onclick: () => done.replaceWith(form) }, 'Change my answers');
      const finish = (...parts) => { done.append(...parts); letters(done.querySelector('h2')); form.replaceWith(done); done.querySelector('h2').focus(); };
      const done = el('section', { className: 'rsvp done' });
      if (arrived) {
        if (status === 'yes') confetti();
        return finish(el('h2', { tabIndex: -1 }, { yes: 'You’re on the list', maybe: 'Noted as a maybe', no: 'Thanks for letting them know' }[status]),
          el('p', {}, `Your answers are on ${details.host || 'your host'}’s dashboard. You don’t need to do anything else.`), el('div', { className: 'buttons' }, change));
      }

      // The database couldn't be reached, so let the guest retry or pass the reply on.
      const link = linkTo('reply', { p: invite.party, i: id, ...packed });
      const message = [`RSVP from ${reply.name}: ${{ yes: 'I’m coming', maybe: 'I might come', no: 'I can’t make it' }[status]} to ${title}.`,
        status !== 'no' && people > 1 && `${people} of us in total.`, food && `Food: ${food}`, drinks && `Drinks: ${drinks}`, reply.message].filter(Boolean).join('\n') + `\n\nTap to add my answers to your dashboard: ${link}`;
      const again = el('button', { type: 'button', className: 'primary', onclick: () => { done.replaceWith(form); form.requestSubmit(); } }, 'Try again');
      finish(el('h2', { tabIndex: -1 }, 'That didn’t go through'),
        el('p', {}, `Your answers haven’t reached ${details.host || 'your host'} yet. Try again, or copy your RSVP and send it to them yourself.`),
        el('div', { className: 'buttons' }, again, el('button', { type: 'button', onclick: () => copy(message, 'RSVP copied. Send it to your host.') }, 'Copy my RSVP'), change));
    }
  }

  function directions(address) {
    const holder = el('div', { className: 'map-box' }, map.frame(map.place(address), 'Map of the party'));
    const from = el('input', { placeholder: 'Cyber City, Gurugram', required: true, maxLength: 200, autocomplete: 'off' });
    const open = el('a', { className: 'button', href: map.directions(address), target: '_blank', rel: 'noopener' }, 'Open in Google Maps');
    const route = start => { holder.replaceChildren(map.frame(map.route(start, address), 'Route to the party')); open.href = map.directions(address, start); };
    const locate = el('button', { type: 'button', onclick: () => {
      if (!navigator.geolocation) return toast('This browser can’t share your location. Type a starting point instead.');
      locate.disabled = true;
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => { locate.disabled = false; route(`${coords.latitude},${coords.longitude}`); },
        () => { locate.disabled = false; toast('Your location isn’t available. Type a starting point instead.'); }, { timeout: 10000 });
    } }, 'Use my location');
    return el('section', { className: 'getting-there' }, el('h2', {}, 'Getting there'), el('p', {}, address), holder,
      el('form', { className: 'inline', onsubmit: event => { event.preventDefault(); if (from.value.trim()) route(from.value.trim()); } }, el('label', {}, 'Where are you starting from?', from), el('button', { className: 'primary' }, 'Show route')),
      el('div', { className: 'buttons' }, locate, open));
  }
  return { start };
})();
