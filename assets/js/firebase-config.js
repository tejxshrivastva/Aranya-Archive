/* The web settings of the Firebase project that holds accounts and data.
   Firebase console > Project settings > Your apps > Web app > "Config".
   These values are public by design; firestore.rules is what protects the data.
   While this is null the site works as before and no sign-in button is shown. */
export const firebaseConfig = {
  apiKey: 'AIzaSyCb3BoLxt0qp0zWPn13u6-1A4dCDOclt5o',
  authDomain: 'aranya-archive.firebaseapp.com',
  projectId: 'aranya-archive',
  storageBucket: 'aranya-archive.firebasestorage.app',
  messagingSenderId: '142282167649',
  appId: '1:142282167649:web:afffd1c1ef5da044c06120'
};
