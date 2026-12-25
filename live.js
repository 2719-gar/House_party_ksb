// Live replies through Supabase. Guests can only add an answer. Reading and
// deleting need the host key, which never leaves the host's browser except to
// prove itself to the database. Without a connection, guests can retry or copy their reply.
window.Live = (() => {
  // Both values are meant to be public. The rules are in supabase.sql.
  const URL_BASE = 'https://vhulxyussffuvjchdmen.supabase.co';
  const KEY = 'sb_publishable_EHTiiTdpl2ut770LPZc9YA_-M3dJySr';
  const EVERY = 5000;
  const { store } = Party;
  const on = Boolean(URL_BASE && KEY);
  let opened = '', status = on ? 'connecting' : 'off', busy = false;

  async function call(name, body) {
    if (!on) throw new Error('Live replies are not set up');
    const response = await fetch(`${URL_BASE}/rest/v1/rpc/${name}`, {
      method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    return response.json();
  }

  // Guest side. False means it was not saved.
  const send = (party, guest, data) => call('send_reply', { p_party: party, p_guest: guest, p_data: data }).catch(() => false);
  const remove = (party, key, guest = null) => on ? call('delete_replies', { p_party: party, p_key: key, p_guest: guest }).catch(() => false) : Promise.resolve(true);

  // The invite behind a short link. Reading gives null when there is none, and throws when offline.
  const saveInvite = (party, key, data) => call('save_invite', { p_party: party, p_key: key, p_data: data }).catch(() => false);
  const readInvite = party => call('read_invite', { p_party: party });

  // Host side: look for new replies every few seconds while the page is visible.
  async function check() {
    if (!on || busy || document.hidden) return;
    busy = true;
    const { id, key, seen = 0 } = store.state;
    try {
      if (opened !== id) {
        if (!await call('open_party', { p_party: id, p_key: key })) throw new Error('This party belongs to another browser');
        opened = id;
      }
      const rows = await call('read_replies', { p_party: id, p_key: key, p_after: seen });
      status = 'on';
      // A new party may have started, or another tab caught up, while waiting.
      if (store.state.id === id) Dashboard.receive(rows.filter(row => row.seq > (store.state.seen || 0)));
    } catch { status = 'offline'; }
    busy = false;
    Dashboard.showStatus();
  }
  function start() {
    if (!on) return;
    check();
    setInterval(check, EVERY);
    addEventListener('visibilitychange', check);
  }
  return { start, check, send, remove, saveInvite, readInvite, get status() { return status; } };
})();
