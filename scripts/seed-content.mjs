// One-time (or re-run-as-needed) script to push quiz content into Firestore's
// 'content' collection, extracted straight from the DEFAULT_* fallback arrays
// in app.js so the Firestore copy starts out identical to what's hardcoded.
//
// This is a maintenance utility only — it is NOT part of the deployed static
// site and does not need a build step for the app itself.
//
// Usage: npm install && npm run seed-content

import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const firebaseConfig = {
  apiKey: "AIzaSyD7rjnq3WTRuDkw9lBjdVXHeVHPXrNosPw",
  authDomain: "brain-gym-20219.firebaseapp.com",
  projectId: "brain-gym-20219",
  storageBucket: "brain-gym-20219.firebasestorage.app",
  messagingSenderId: "48449178791",
  appId: "1:48449178791:web:f84da2fa3cbcb3f326df82"
};

function extractArrayLiteral(source, constName) {
  const marker = `const ${constName} = [`;
  const markerIdx = source.indexOf(marker);
  if (markerIdx === -1) throw new Error(`Could not find "${constName}" in app.js`);

  const arrayStart = source.indexOf('[', markerIdx);
  let depth = 0;
  for (let i = arrayStart; i < source.length; i++) {
    if (source[i] === '[') depth++;
    if (source[i] === ']') {
      depth -= 1;
      if (depth === 0) {
        const literal = source.slice(arrayStart, i + 1);
        // Safe here only because these literals are self-contained plain
        // data (strings/objects/arrays) with no references to other code.
        return new Function(`return ${literal};`)();
      }
    }
  }
  throw new Error(`Unbalanced brackets while reading "${constName}"`);
}

const appJsPath = path.join(__dirname, '..', 'app.js');
const appJsSource = fs.readFileSync(appJsPath, 'utf8');

const MEMORY_THEMES = extractArrayLiteral(appJsSource, 'DEFAULT_MEMORY_THEMES');
const SHOPPING_SETS = extractArrayLiteral(appJsSource, 'DEFAULT_SHOPPING_SETS');
const WORD_SETS = extractArrayLiteral(appJsSource, 'DEFAULT_WORD_SETS');
const HINDI_STORIES = extractArrayLiteral(appJsSource, 'DEFAULT_HINDI_STORIES');
const GK_SETS = extractArrayLiteral(appJsSource, 'DEFAULT_GK_SETS');

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function main() {
  await signInAnonymously(auth);

  await setDoc(doc(db, 'content', 'memoryThemes'), { themes: MEMORY_THEMES });
  console.log(`Seeded memoryThemes (${MEMORY_THEMES.length} themes)`);

  await setDoc(doc(db, 'content', 'shoppingSets'), { sets: SHOPPING_SETS });
  console.log(`Seeded shoppingSets (${SHOPPING_SETS.length} sets)`);

  await setDoc(doc(db, 'content', 'wordSets'), { sets: WORD_SETS });
  console.log(`Seeded wordSets (${WORD_SETS.length} sets)`);

  await setDoc(doc(db, 'content', 'hindiStories'), { stories: HINDI_STORIES });
  console.log(`Seeded hindiStories (${HINDI_STORIES.length} stories)`);

  await setDoc(doc(db, 'content', 'gkSets'), { sets: GK_SETS });
  console.log(`Seeded gkSets (${GK_SETS.length} sets)`);

  console.log('Done.');
  process.exit(0);
}

main().catch(err => {
  console.error('Seed failed:', err.message || err);
  process.exit(1);
});
