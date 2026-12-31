    import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
    import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
    import { getFirestore, doc, getDoc, setDoc, deleteDoc, collection, getDocs } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

    const firebaseConfig = {
      apiKey: "AIzaSyD7rjnq3WTRuDkw9lBjdVXHeVHPXrNosPw",
      authDomain: "brain-gym-20219.firebaseapp.com",
      projectId: "brain-gym-20219",
      storageBucket: "brain-gym-20219.firebasestorage.app",
      messagingSenderId: "48449178791",
      appId: "1:48449178791:web:f84da2fa3cbcb3f326df82"
    };

    const firebaseApp = initializeApp(firebaseConfig);
    const auth = getAuth(firebaseApp);
    const db = getFirestore(firebaseApp);

    // Anonymous sign-in lets Firestore rules require request.auth != null,
    // keeping out raw bots/scrapers while every real visitor still just types an email.
    window.fbReady = signInAnonymously(auth).catch(() => {});

    function emailToDocId(email) {
      return email.trim().toLowerCase();
    }

    window.fbLoadUserData = async function (email) {
      await window.fbReady;
      const snap = await getDoc(doc(db, 'users', emailToDocId(email)));
      return snap.exists() ? snap.data() : null;
    };

    window.fbSaveUserData = async function (email, data) {
      await window.fbReady;
      await setDoc(doc(db, 'users', emailToDocId(email)), data);
    };

    window.fbDeleteUser = async function (email) {
      await window.fbReady;
      await deleteDoc(doc(db, 'users', emailToDocId(email)));
    };

    window.fbLoadAllUsers = async function () {
      await window.fbReady;
      const snap = await getDocs(collection(db, 'users'));
      const results = [];
      snap.forEach(docSnap => results.push({ email: docSnap.id, data: docSnap.data() }));
      return results;
    };

    // Quiz content (Hindi stories, shopping lists, word sets, memory themes) lives in
    // the 'content' collection so it can be edited in Firestore without a redeploy.
    window.fbLoadContent = async function (contentId) {
      await window.fbReady;
      const snap = await getDoc(doc(db, 'content', contentId));
      return snap.exists() ? snap.data() : null;
    };

    window.fbSaveContent = async function (contentId, data) {
      await window.fbReady;
      await setDoc(doc(db, 'content', contentId), data);
    };
