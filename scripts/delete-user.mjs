// One-off utility to permanently delete a user's document from Firestore.
// Usage: node scripts/delete-user.mjs "<email>"

import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore, doc, getDoc, deleteDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyD7rjnq3WTRuDkw9lBjdVXHeVHPXrNosPw",
  authDomain: "brain-gym-20219.firebaseapp.com",
  projectId: "brain-gym-20219",
  storageBucket: "brain-gym-20219.firebasestorage.app",
  messagingSenderId: "48449178791",
  appId: "1:48449178791:web:f84da2fa3cbcb3f326df82"
};

const [email] = process.argv.slice(2);
if (!email) {
  console.error('Usage: node scripts/delete-user.mjs "<email>"');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function main() {
  await signInAnonymously(auth);
  const ref = doc(db, 'users', email);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    console.error(`No document found for ${JSON.stringify(email)} — nothing to delete.`);
    process.exit(1);
  }
  await deleteDoc(ref);
  console.log(`Deleted user document for ${JSON.stringify(email)}.`);
  process.exit(0);
}

main().catch(err => {
  console.error('Delete failed:', err.message || err);
  process.exit(1);
});
