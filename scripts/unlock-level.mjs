// One-off utility to set a user's exerciseLevel directly in Firestore,
// useful for testing Level 2 content without grinding through Level 1 first.
//
// Usage: node scripts/unlock-level.mjs <email> [level]
// level defaults to 2.

import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyD7rjnq3WTRuDkw9lBjdVXHeVHPXrNosPw",
  authDomain: "brain-gym-20219.firebaseapp.com",
  projectId: "brain-gym-20219",
  storageBucket: "brain-gym-20219.firebasestorage.app",
  messagingSenderId: "48449178791",
  appId: "1:48449178791:web:f84da2fa3cbcb3f326df82"
};

const [email, levelArg] = process.argv.slice(2);
const level = levelArg ? parseInt(levelArg, 10) : 2;

if (!email) {
  console.error('Usage: node scripts/unlock-level.mjs <email> [level]');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function main() {
  await signInAnonymously(auth);

  const userRef = doc(db, 'users', email.trim().toLowerCase());
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    console.error(`No document found for "${email}" — they need to log in at least once first.`);
    process.exit(1);
  }

  const data = snap.data();
  data.exerciseLevel = {
    memory: level,
    shopping: level,
    numbers: level,
    words: level,
    hindi: level,
    patterns: level,
    sudoku: level,
  };

  await setDoc(userRef, data);
  console.log(`Set exerciseLevel to ${level} for every activity on "${email}".`);
  process.exit(0);
}

main().catch(err => {
  console.error('Unlock failed:', err.message || err);
  process.exit(1);
});
