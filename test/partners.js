// Party partners: local cafes, bakers and decorators who give our hosts a discount.
// To add one, copy the example into PARTNERS and fill it in. Only add a partner after they agree to the discount.
//   { name: 'Cafe name', what: 'Snacks and pizza', area: 'Sector 15, Faridabad',
//     off: 10,                                discount in percent, paid by the partner
//     code: 'PEGPLATE10',                     what the host quotes, so the partner can count our orders
//     whatsapp: '919800000000',               country code first, digits only
//     menu: 'https://example.com/menu' },     leave out if there isn't one
window.Partners = (() => {
  const { el, copy, store, estimate, when, isTest } = Party;

  const PARTNERS = [];

  // Made-up partners, shown only on the test copy, so the section can be tried out.
  const SAMPLES = [
    { name: 'Sample cafe', what: 'Snacks, pizza and mocktails', area: 'Near your college', off: 10, code: 'PEGPLATE10' },
    { name: 'Sample baker', what: 'Cakes and brownies', area: 'Near your college', off: 5, code: 'PEGPLATE5' }
  ];
  const all = () => PARTNERS.length ? PARTNERS : isTest ? SAMPLES : [];

  // The host sends this from their own WhatsApp. It leaves out the address and every guest's name.
  function order(partner) {
    const { details } = store.state;
    const sums = estimate(store.state);
    const picked = sums.food.filter(line => line.servings);
    const day = when(details.when);
    return [`Hi ${partner.name}, I’m planning a house party and found you on Peg and Plate.`,
      day && `When: ${day}`, `People: about ${sums.heads}`,
      picked.length && `Food we need: ${picked.map(line => `${line.item.label} (${line.servings} servings)`).join(', ')}`,
      `Discount code: ${partner.code} (${partner.off}% off)`,
      'What can you make, and what would it cost?'].filter(Boolean).join('\n');
  }

  function row(partner) {
    const number = String(partner.whatsapp || '').replace(/\D/g, '');
    const menu = /^https:\/\//.test(partner.menu || '') && partner.menu;
    const ask = number
      ? el('a', { className: 'button primary', target: '_blank', rel: 'noopener', href: `https://wa.me/${number}`, onclick: event => { event.currentTarget.href = `https://wa.me/${number}?text=${encodeURIComponent(order(partner))}`; } }, 'Order on WhatsApp')
      : el('button', { type: 'button', className: 'primary', onclick: () => copy(order(partner), 'Order message copied.') }, 'Copy order message');
    return el('li', {},
      el('div', {}, el('h3', {}, partner.name), el('p', {}, partner.what), el('p', { className: 'hint' }, partner.area)),
      el('p', { className: 'partner-off' }, el('strong', {}, `${partner.off}% off`), el('span', {}, `Code ${partner.code}`)),
      el('div', { className: 'buttons' }, ask,
        menu && el('a', { className: 'button', target: '_blank', rel: 'noopener', href: menu }, 'See the menu'),
        el('button', { type: 'button', onclick: () => copy(partner.code, 'Code copied.') }, 'Copy code')));
  }

  // Nothing appears on the live site until there is a real partner.
  function section() {
    const partners = all();
    if (!partners.length) return '';
    return el('section', { className: 'partners' }, el('h2', {}, 'Order from a party partner'),
      el('p', {}, 'These local places give our hosts a discount. You order from them and pay them directly.'),
      partners === SAMPLES && el('p', { className: 'notice' }, 'These are samples to show how it looks. Add real partners in partners.js.'),
      el('ul', {}, partners.map(row)));
  }
  return { section, order };
})();
