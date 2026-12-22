// One-off utility to fix a mistyped/malformed email used as a Firestore
// document ID under the 'users' collection — copies the saved data to a
// correctly-spelled document and deletes the old one.
//
// Usage: node scripts/rename-user.mjs "<old-email>" "<new-email>"

import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, deleteDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyD7rjnq3WTRuDkw9lBjdVXHeVHPXrNosPw",
  authDomain: "brain-gym-20219.firebaseapp.com",
  projectId: "brain-gym-20219",
  storageBucket: "brain-gym-20219.firebasestorage.app",
  messagingSenderId: "48449178791",
  appId: "1:48449178791:web:f84da2fa3cbcb3f326df82"
};

const [oldEmail, newEmail] = process.argv.slice(2);
if (!oldEmail || !newEmail) {
  console.error('Usage: node scripts/rename-user.mjs "<old-email>" "<new-email>"');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function main() {
  await signInAnonymously(auth);

  const oldRef = doc(db, 'users', oldEmail);
  const newRef = doc(db, 'users', newEmail);

  const oldSnap = await getDoc(oldRef);
  if (!oldSnap.exists()) {
    console.error(`No document found for "${oldEmail}" — nothing to rename.`);
    process.exit(1);
  }

  const newSnap = await getDoc(newRef);
  if (newSnap.exists()) {
    console.error(`A document for "${newEmail}" already exists — aborting to avoid overwriting real progress. Resolve manually.`);
    process.exit(1);
  }

  await setDoc(newRef, oldSnap.data());
  await deleteDoc(oldRef);

  console.log(`Moved data from "${oldEmail}" to "${newEmail}" and removed the old record.`);
  process.exit(0);
}

main().catch(err => {
  console.error('Rename failed:', err.message || err);
  process.exit(1);
});
