/* Everything that talks to Firebase (Google sign-in + Firestore database). */
import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/12.12.0/firebase-';

export async function createBackend() {
  if (!firebaseConfig) return null;
  const [app, auth, fs] = await Promise.all([
    import(SDK + 'app.js'), import(SDK + 'auth.js'), import(SDK + 'firestore.js')
  ]);
  const a = app.initializeApp(firebaseConfig);
  const au = auth.getAuth(a);
  const db = fs.getFirestore(a);
  const userRef = (uid) => fs.doc(db, 'users', uid);
  const plain = (d) => {
    const o = d.data();
    Object.keys(o).forEach((k) => { if (o[k] && typeof o[k].toDate === 'function') o[k] = o[k].toDate(); });
    o.id = d.id;
    return o;
  };
  const all = async (name) => (await fs.getDocs(fs.collection(db, name))).docs.map(plain);

  return {
    onUser(cb) { auth.onAuthStateChanged(au, cb); },
    signIn() { return auth.signInWithPopup(au, new auth.GoogleAuthProvider()); },
    signOut() { return auth.signOut(au); },

    /* create the profile on first sign-in, otherwise just note the visit */
    async touchUser(user) {
      const who = { name: user.displayName || '', email: user.email || '', photo: user.photoURL || '' };
      const snap = await fs.getDoc(userRef(user.uid));
      if (snap.exists()) await fs.updateDoc(userRef(user.uid), { ...who, lastSeen: fs.serverTimestamp() });
      else await fs.setDoc(userRef(user.uid), { ...who, bag: {}, loved: {}, createdAt: fs.serverTimestamp(), lastSeen: fs.serverTimestamp() });
    },
    watchUser(uid, cb) {
      return fs.onSnapshot(userRef(uid), (s) => { if (s.exists() && !s.metadata.hasPendingWrites) cb(s.data()); });
    },
    saveUser(uid, fields) { return fs.updateDoc(userRef(uid), fields); },

    addOrder(user, items, total) {
      return fs.addDoc(fs.collection(db, 'orders'), {
        uid: user.uid, name: user.displayName || '', email: user.email || '', items, total, createdAt: fs.serverTimestamp()
      });
    },
    addInquiry(email) { return fs.addDoc(fs.collection(db, 'inquiries'), { email, createdAt: fs.serverTimestamp() }); },

    async isAdmin(uid) { return (await fs.getDoc(fs.doc(db, 'admins', uid))).exists(); },
    users: () => all('users'),
    orders: () => all('orders'),
    inquiries: () => all('inquiries')
  };
}
