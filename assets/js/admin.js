/* Admin page: who has signed up, what they love, what they asked to order.
   Only accounts listed in the database's "admins" collection can read any of it (see firestore.rules). */
import { createBackend } from './backend.js';

const root = document.getElementById('admin');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inr = (n) => '₹' + (Number(n) || 0).toLocaleString('en-IN');
const day = (d) => d instanceof Date ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const newest = (key) => (a, b) => (b[key] || 0) - (a[key] || 0);

const card = (html) => '<section class="admin__card">' + html + '</section>';
const top = (right) => card('<div class="admin__top"><h1>Aranya Archive · Admin</h1><div><a href="index.html">Site</a> ' + right + '</div></div>');
const table = (title, head, rows) => card('<h2>' + title + '</h2>' + (rows.length
  ? '<table><thead><tr>' + head.map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table>'
  : '<p>Nothing yet.</p>'));

let backend;
async function show(user) {
  if (!user) {
    root.innerHTML = top('<button data-in>Sign in with Google</button>') + card('Sign in to see the numbers.');
    return;
  }
  const out = '<button data-out>Sign out</button>';
  root.innerHTML = top(out) + card('Loading…');
  if (!(await backend.isAdmin(user.uid))) {
    root.innerHTML = top(out) + card('<h2>This account is not an admin</h2><p>To make it one, add a document with this ID to the “admins” collection in the database:</p><code>' + esc(user.uid) + '</code>');
    return;
  }
  const [users, orders, inquiries] = await Promise.all([backend.users(), backend.orders(), backend.inquiries()]);
  const since = Date.now() - 7 * 864e5;
  const loved = {};
  users.forEach((u) => Object.values(u.loved || {}).forEach((p) => { if (p && p.name) loved[p.name] = (loved[p.name] || 0) + 1; }));
  const inBag = (u) => Object.values(u.bag || {}).reduce((n, i) => n + (Number(i && i.qty) || 0), 0);
  const stat = (label, n) => card('<b>' + n + '</b>' + label);

  root.innerHTML = top(out) +
    '<div class="admin__stats">' +
      stat('Users', users.length) +
      stat('New this week', users.filter((u) => u.createdAt > since).length) +
      stat('Active this week', users.filter((u) => u.lastSeen > since).length) +
      stat('Order requests', orders.length) +
      stat('Enquiries', inquiries.length) +
    '</div>' +
    table('Users', ['Name', 'Email', 'Joined', 'Last seen', 'Loved', 'In bag'], users.sort(newest('createdAt')).map((u) =>
      '<tr><td>' + esc(u.name) + '</td><td class="plain">' + esc(u.email) + '</td><td>' + day(u.createdAt) + '</td><td>' + day(u.lastSeen) + '</td><td>' + Object.keys(u.loved || {}).length + '</td><td>' + inBag(u) + '</td></tr>')) +
    table('Most loved', ['Item', 'People'], Object.entries(loved).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([name, n]) =>
      '<tr><td>' + esc(name) + '</td><td>' + n + '</td></tr>')) +
    table('Order requests (sent to WhatsApp)', ['Date', 'Who', 'Items', 'Total'], orders.sort(newest('createdAt')).map((o) =>
      '<tr><td>' + day(o.createdAt) + '</td><td>' + esc(o.name) + '<br><span style="text-transform:none">' + esc(o.email) + '</span></td><td>' +
      [].concat(o.items || []).filter(Boolean).map((i) => esc(i.name) + ' × ' + esc(i.qty)).join('<br>') + '</td><td>' + inr(o.total) + '</td></tr>')) +
    table('Enquiries', ['Date', 'Email'], inquiries.sort(newest('createdAt')).map((q) =>
      '<tr><td>' + day(q.createdAt) + '</td><td class="plain">' + esc(q.email) + '</td></tr>'));
}

async function start() {
  backend = await createBackend();
  if (!backend) { root.innerHTML = top('') + card('The database is not connected yet.'); return; }
  let current = null;
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-in]')) backend.signIn().catch((x) => console.warn(x.code || x));
    if (e.target.closest('[data-out]')) backend.signOut();
  });
  backend.onUser((u) => {
    current = u;
    show(u).catch((x) => { console.warn(x); if (current === u) root.innerHTML = top('<button data-out>Sign out</button>') + card('Could not load. Check the database rules.'); });
  });
}
start().catch((e) => { console.warn(e); root.textContent = 'Could not reach the database.'; });
