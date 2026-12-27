/* Accounts: Google sign-in, one profile per person, bag and loved items saved to that profile. */
import { createBackend } from './backend.js';

const OWNER = 'aranya.owner';   // whose bag and hearts this browser is holding
const DIRTY = 'aranya.dirty';   // a change that has not reached the database yet
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} }
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

const store = window.AranyaStore;
let backend, user = null, stopWatching = null, ready = false, admin = false, open = false;

/* local -> database */
function payload() {
  const { bag, wishlist } = store.get();
  const loved = {};
  Object.keys(wishlist).forEach((id) => {
    const p = store.product(id);
    if (p) loved[id] = { name: p.name, price: p.price };
  });
  return { bag, loved };
}
let saving = 0;
async function push() {
  if (!user || !ready) return;
  const ticket = ++saving;
  try {
    await backend.saveUser(user.uid, payload());
    if (ticket === saving) ls.set(DIRTY, null);
  } catch (e) { console.warn('Aranya: could not save', e); }
}

/* database -> local */
function apply(data) {
  const wishlist = {};
  Object.keys(data.loved || {}).forEach((id) => { wishlist[id] = true; });
  store.set(data.bag || {}, wishlist);
  render();
}

/* what was picked before signing in joins what the profile already has */
function merge(data) {
  const local = store.get();
  const bag = { ...(data.bag || {}) };
  Object.keys(local.bag).forEach((id) => {
    if (!bag[id] || local.bag[id].qty > bag[id].qty) bag[id] = local.bag[id];
  });
  const wishlist = { ...local.wishlist };
  Object.keys(data.loved || {}).forEach((id) => { wishlist[id] = true; });
  store.set(bag, wishlist);
}

async function signedIn(u) {
  user = u; ready = false; render();
  try {
    await backend.touchUser(u);
  } catch (e) { console.warn('Aranya: could not open the profile', e); return; }
  const owner = ls.get(OWNER);
  let first = true;
  stopWatching = backend.watchUser(u.uid, (data) => {
    if (first) {
      first = false;
      ready = true;
      if (!owner) { merge(data); ls.set(OWNER, u.uid); push(); render(); return; }
      if (owner === u.uid && ls.get(DIRTY)) { push(); render(); return; }
      ls.set(OWNER, u.uid); ls.set(DIRTY, null);
      apply(data); return;
    }
    if (!ls.get(DIRTY)) apply(data);
  });
  try { admin = await backend.isAdmin(u.uid); } catch (e) { admin = false; }
  render();
}

function signedOut() {
  if (stopWatching) stopWatching();
  stopWatching = null; user = null; ready = false; admin = false; open = false;
  // a shared computer must not show one person's bag and hearts to the next
  if (ls.get(OWNER)) { ls.set(OWNER, null); ls.set(DIRTY, null); store.set({}, {}); }
  render();
}

/* ---------- the button in the header and the profile panel ---------- */
let btn, panel, menuBtn;
function build() {
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = 'assets/css/account.css?v=2';
  document.head.appendChild(css);

  btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'account-btn';
  const actions = document.querySelector('.nav__actions');
  if (!actions) return false;
  actions.prepend(btn);

  const menu = document.querySelector('.mobile-menu');      // phones can sign in from the menu too
  if (menu) {
    menuBtn = document.createElement('button');
    menuBtn.type = 'button';
    menuBtn.className = 'mobile-menu__sign';
    menu.append(menuBtn);
    menuBtn.addEventListener('click', () => { menu.classList.remove('open'); btn.click(); });
  }

  panel = document.createElement('div');
  panel.className = 'account hidden';
  document.body.appendChild(panel);

  btn.addEventListener('click', () => {
    if (!user) { backend.signIn().catch((e) => console.warn('Aranya: sign-in did not finish', e.code || e)); return; }
    open = !open; render();
  });
  panel.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (e.target === panel) { open = false; render(); return; }
    if (!t) return;
    if (t.dataset.close !== undefined) { open = false; render(); }
    else if (t.dataset.signout !== undefined) backend.signOut();
    else if (t.dataset.tobag) { store.add(t.dataset.tobag); open = false; render(); }
    else if (t.dataset.unlove) { store.unlove(t.dataset.unlove); render(); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { open = false; render(); } });
  return true;
}

function render() {
  if (!btn) return;
  btn.textContent = user ? (user.displayName || 'Account').split(' ')[0] : 'Sign in';
  if (menuBtn) menuBtn.textContent = user ? 'Your profile' : 'Sign in with Google';
  panel.classList.toggle('just-opened', open && !!user && panel.classList.contains('hidden'));
  panel.classList.toggle('hidden', !open || !user);
  if (!open || !user) return;

  const { bag, wishlist } = store.get();
  const loved = Object.keys(wishlist).map((id) => store.product(id)).filter(Boolean);
  const inBag = Object.values(bag).reduce((n, i) => n + i.qty, 0);
  panel.innerHTML =
    '<div class="account__card" role="dialog" aria-label="Your profile">' +
      '<div class="account__head">' +
        (user.photoURL ? '<img src="' + esc(user.photoURL) + '" alt="" referrerpolicy="no-referrer">' : '') +
        '<div class="account__who"><strong>' + esc(user.displayName || 'Your profile') + '</strong><span>' + esc(user.email || '') + '</span></div>' +
        '<button type="button" data-close aria-label="Close">×</button>' +
      '</div>' +
      '<p class="account__label">[ Loved · ' + loved.length + ' ]</p>' +
      (loved.length ? '<ul class="account__list">' + loved.map((p) =>
        '<li><a class="account__thumb" href="product.html?id=' + encodeURIComponent(p.id) + '" tabindex="-1" aria-hidden="true"><img style="' + p.fit + '" src="' + esc(p.img) + '" alt=""></a>' +
        '<span class="account__name">' + esc(p.name) + '<span>' + inr(p.price) + '</span></span>' +
        '<button type="button" data-tobag="' + esc(p.id) + '">+ Bag</button>' +
        '<button type="button" data-unlove="' + esc(p.id) + '" aria-label="Remove from loved">×</button></li>').join('') + '</ul>'
        : '<p class="account__empty">Tap a heart on any item and it is kept here.</p>') +
      '<p class="account__label">[ In your bag · ' + inBag + ' ]</p>' +
      '<div class="account__foot">' +
        (admin ? '<a href="admin.html">Admin</a>' : '') +
        '<button type="button" data-signout>Sign out</button>' +
      '</div>' +
    '</div>';
}

async function start() {
  if (!store) return;
  backend = await createBackend();
  if (!backend || !build()) return;
  render();

  window.addEventListener('aranya:change', () => {
    if (user) { ls.set(DIRTY, '1'); push(); render(); }
  });
  window.addEventListener('aranya:order', (e) => {
    if (user) backend.addOrder(user, e.detail.items, e.detail.total).catch((x) => console.warn('Aranya: order not logged', x));
  });
  window.addEventListener('aranya:inquiry', (e) => {
    backend.addInquiry(e.detail.email).catch((x) => console.warn('Aranya: inquiry not saved', x));
  });
  backend.onUser((u) => { u ? signedIn(u) : signedOut(); });
}

start().catch((e) => console.warn('Aranya: accounts are unavailable', e));
