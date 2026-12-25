// The private host link. Once the host makes one, the whole party is saved online
// after each change, so the link opens the dashboard in any browser. The copy sits
// beside the invite, encrypted with the host key, because guests can read that record.
window.Backup = (() => {
  const { store, toast, confirmThen } = Party;
  const LIMIT = 28000; // the database refuses more than 30,000 bytes
  let timer, queue = Promise.resolve();

  /* Packing: JSON, compressed, then encrypted. */
  const toText = bytes => { let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte); return btoa(binary); };
  const toBytes = code => Uint8Array.from(atob(code), c => c.charCodeAt(0));
  const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  const secret = async key => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)), 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function pack(key, value) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const small = await through(new TextEncoder().encode(JSON.stringify(value)), new CompressionStream('gzip'));
    return `${toText(iv)}.${toText(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await secret(key), small)))}`;
  }
  async function unpack(key, code) {
    const [iv, body] = code.split('.').map(toBytes);
    const small = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await secret(key), body));
    return JSON.parse(new TextDecoder().decode(await through(small, new DecompressionStream('gzip'))));
  }

  /* state.sync = { at, mark }: when this browser last matched the online copy, and what it held. */
  const party = ({ key, sync, ...rest }) => rest;
  function mark(state) {
    const { seen, ...rest } = party(state); // reading a reply isn't a change by the host
    let hash = 5381;
    for (const letter of JSON.stringify(rest)) hash = (hash * 33 ^ letter.codePointAt(0)) >>> 0;
    return `${hash}`;
  }
  const isDirty = state => state.sync.mark !== mark(state);
  const inTurn = job => (queue = queue.then(job, job));

  // Saves the invite guests see, and the host's copy when there is a host link.
  async function write(state, published, after = 0) {
    const now = { ...state, shared: published ? JSON.stringify(published) : state.shared };
    const data = now.shared ? JSON.parse(now.shared) : {};
    const at = Math.max(Date.now(), after + 1), was = mark(now);
    if (state.sync) {
      data.h = await pack(state.key, { at, party: party(now) });
      // A huge guest list won't fit. Replies are in the database anyway, so read them again from there.
      if (new TextEncoder().encode(JSON.stringify(data)).length > LIMIT) data.h = await pack(state.key, { at, party: { ...party(now), seen: 0, guests: now.guests.filter(guest => guest.status === 'waiting') } });
    }
    if (store.state.id !== state.id || !await Live.saveInvite(state.id, state.key, data) || store.state.id !== state.id) return false;
    if (published) store.state.shared = now.shared;
    if (store.state.sync) store.state.sync = { at, mark: was };
    store.save();
    Dashboard.showSaved();
    return true;
  }
  const publish = data => inTurn(() => write(store.state, data)).catch(() => false);

  // Takes a newer copy from another browser, or sends this one's changes.
  const sync = () => inTurn(async () => {
    const state = store.state;
    if (!state.sync) return false;
    const remote = await Live.readInvite(state.id);
    if (store.state !== state) return false;
    if (!remote && state.sync.at) return false; // ended from another browser, so don't bring it back
    const copy = remote?.h ? await unpack(state.key, remote.h) : null;
    if (copy && copy.at > state.sync.at && !isDirty(state)) {
      if (!document.activeElement?.matches('input, textarea, select')) adopt(state.id, state.key, copy);
      return true;
    }
    return isDirty(state) || !copy ? write(state, null, copy?.at) : true;
  }).catch(() => false);

  function adopt(id, key, copy) {
    store.adopt(copy.party, id, key);
    store.state.sync = { at: copy.at, mark: '' };
    store.state.sync.mark = mark(store.state);
    store.save();
    Studio.refresh();
    Dashboard.refresh();
    Live.check();
  }

  const link = () => `${location.origin}${location.pathname.replace(/index\.html$/, '')}#host=${store.state.id}-${store.state.key}`;
  async function enable() {
    const state = store.state;
    state.sync ??= { at: 0, mark: '' };
    if (await sync()) return true;
    if (!state.sync.at) delete state.sync;
    return false;
  }

  // Opens a host link: brings the party into this browser.
  async function open(hash) {
    const [, id, key] = /^#host=([a-z0-9]{6,20})-([0-9a-f]{32})$/.exec(hash) || [];
    if (!id) return toast('This host link is incomplete. Copy the whole link and try again.');
    const current = store.state;
    if (current.id === id && current.key === key) { if (current.sync) sync(); return; }
    toast('Opening your party…');
    let remote, copy;
    try { remote = await Live.readInvite(id); } catch { return toast('Your party didn’t load. Check your internet connection and open the link again.'); }
    try { copy = await unpack(key, remote.h); } catch { return toast('This host link doesn’t work any more. The party may have been deleted.'); }
    const take = () => { adopt(id, key, copy); toast('Your party is open in this browser.'); };
    const { details, guests, food, drinks } = store.state;
    if (!details.title && !details.when && !details.where && !guests.length && !food.length && !drinks.length) return take();
    confirmThen(`This browser already has another party saved${details.title ? `: ${details.title.trim()}` : ''}. Replace it with the one from your host link? ${store.state.sync ? 'You can open the old one again with its own host link.' : 'The old one has no host link, so you won’t be able to get it back.'}`, 'Replace it', take);
  }

  function start() {
    store.onsave = () => {
      if (!store.state.sync || !isDirty(store.state)) return;
      clearTimeout(timer);
      timer = setTimeout(sync, 2000);
    };
    sync();
    addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  }
  return { start, enable, open, publish, link };
})();
