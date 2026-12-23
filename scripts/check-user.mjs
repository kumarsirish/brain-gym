import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore, doc, getDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyD7rjnq3WTRuDkw9lBjdVXHeVHPXrNosPw",
  authDomain: "brain-gym-20219.firebaseapp.com",
  projectId: "brain-gym-20219",
  storageBucket: "brain-gym-20219.firebasestorage.app",
  messagingSenderId: "48449178791",
  appId: "1:48449178791:web:f84da2fa3cbcb3f326df82"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function main() {
  await signInAnonymously(auth);
  const candidates = process.argv.slice(2);
  for (const email of candidates) {
    const snap = await getDoc(doc(db, 'users', email));
    console.log(JSON.stringify(email), '->', snap.exists() ? 'EXISTS' : 'not found');
  }
  process.exit(0);
}
main();
