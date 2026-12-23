    // ---------------------------------------------------------
    // 1. STORAGE & STATE MANAGEMENT
    // ---------------------------------------------------------
    const STORAGE_KEY = 'brain_gym_data_v1';
    const USER_EMAIL_KEY = 'brain_gym_user_email';
    const ADMIN_EMAILS = ['sirishk99@gmail.com'];
    let currentUserEmail = localStorage.getItem(USER_EMAIL_KEY) || null;

    function getTodayKey() {
      const d = new Date();
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function getYesterdayKey() {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }

    function getDefaultData() {
      return {
        fontSize: 'normal',
        streak: 0,
        lastActiveDate: null,
        lastActiveTimestamp: null,
        totalSessions: 0,
        totalScore: 0,
        todayScore: 0,
        scoresByExercise: {
          memory: 0,
          shopping: 0,
          numbers: 0,
          words: 0,
          hindi: 0,
          patterns: 0,
          sudoku: 0,
        },
        attemptsByExercise: {
          memory: 0,
          shopping: 0,
          numbers: 0,
          words: 0,
          hindi: 0,
          patterns: 0,
          sudoku: 0,
        },
        bestMemoryMovesEasy: null,
        bestMemoryScore: 0,
        bestShoppingScore: 0,
        bestNumberSpan: 3,
        bestWordScore: 0,
        bestHindiScore: 0,
        hindiStoryScores: {},
        memoryThemeScores: {},
        shoppingListScores: {},
        shoppingListPerfect: [],
        wordSetScores: {},
        bestPatternSpan: 3,
        bestSudokuScore: 0,
        bestSudokuSolved: 0,
        numberMaxLevelClears: 0,
        patternMaxLevelClears: 0,
        exerciseLevel: {
          memory: 1,
          shopping: 1,
          numbers: 1,
          words: 1,
          hindi: 1,
          patterns: 1,
          sudoku: 1,
        },
        todayDate: getTodayKey(),
        todayDone: {
          memory: false,
          shopping: false,
          numbers: false,
          words: false,
          hindi: false,
          patterns: false,
          sudoku: false,
        },
        wordsSolvedToday: 0,
        habitsToday: {
          water: false,
          walk: false,
          sleep: false,
          learn: false,
          social: false,
        },
        rotation: {
          memoryThemeIndex: 0,
          shoppingListIndex: 0,
          numberRound: 1,
          lastNumberSeq: '',
          wordSetIndex: 0,
          wordInSetIndex: 0,
          hindiStoryIndex: 0,
          hindiCompletedStories: [],
          patternRound: 1,
          lastPatternSeq: '',
        }
      };
    }

    function mergeWithDefaults(parsed) {
      const defaults = getDefaultData();

      // Reset daily trackers if it's a new calendar day
      if (parsed.todayDate !== getTodayKey()) {
        parsed.todayDate = getTodayKey();
        parsed.todayScore = 0;
        parsed.todayDone = { memory: false, shopping: false, numbers: false, words: false, hindi: false, patterns: false, sudoku: false };
        parsed.wordsSolvedToday = 0;
        parsed.habitsToday = { water: false, walk: false, sleep: false, learn: false, social: false };
      }

      // Safely merge nested objects for backwards compatibility
      return {
        ...defaults,
        ...parsed,
        scoresByExercise: { ...defaults.scoresByExercise, ...(parsed.scoresByExercise || {}) },
        attemptsByExercise: { ...defaults.attemptsByExercise, ...(parsed.attemptsByExercise || {}) },
        hindiStoryScores: { ...defaults.hindiStoryScores, ...(parsed.hindiStoryScores || {}) },
        memoryThemeScores: { ...defaults.memoryThemeScores, ...(parsed.memoryThemeScores || {}) },
        shoppingListScores: { ...defaults.shoppingListScores, ...(parsed.shoppingListScores || {}) },
        wordSetScores: { ...defaults.wordSetScores, ...(parsed.wordSetScores || {}) },
        exerciseLevel: { ...defaults.exerciseLevel, ...(parsed.exerciseLevel || {}) },
        todayDone: { ...defaults.todayDone, ...(parsed.todayDone || {}) },
        habitsToday: { ...defaults.habitsToday, ...(parsed.habitsToday || {}) },
        rotation: {
          ...defaults.rotation,
          ...(parsed.rotation || {}),
          hindiCompletedStories: Array.isArray(parsed.rotation?.hindiCompletedStories)
            ? parsed.rotation.hindiCompletedStories
            : []
        },
      };
    }

    function loadData() {
      const defaults = getDefaultData();

      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaults;
        return mergeWithDefaults(JSON.parse(raw));
      } catch (e) {
        return defaults;
      }
    }

    let appData = loadData();

    function saveData() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
      } catch (e) {
        // Gracefully ignore storage errors
      }
      if (currentUserEmail && window.fbSaveUserData) {
        window.fbSaveUserData(currentUserEmail, appData).catch(() => {
          // Gracefully ignore network/cloud sync errors; local copy is still safe
        });
      }
    }

    function addPoints(exerciseKey, points, roundBestKey = null, roundScore = null) {
      const pts = Math.max(0, Math.round(points));
      appData.totalScore = (appData.totalScore || 0) + pts;
      appData.todayScore = (appData.todayScore || 0) + pts;
      appData.scoresByExercise[exerciseKey] = (appData.scoresByExercise[exerciseKey] || 0) + pts;

      if (roundBestKey && roundScore !== null) {
        if (!appData[roundBestKey] || roundScore > appData[roundBestKey]) {
          appData[roundBestKey] = roundScore;
        }
      }

      saveData();
      updateDashboardUI();
      return pts;
    }

    function trackAttempt(exerciseKey) {
      appData.attemptsByExercise[exerciseKey] = (appData.attemptsByExercise[exerciseKey] || 0) + 1;
      saveData();
    }

    function recordExerciseCompletion(exerciseKey) {
      const today = getTodayKey();
      const yesterday = getYesterdayKey();

      // Update streak if first completion today
      if (appData.lastActiveDate !== today) {
        if (appData.lastActiveDate === yesterday) {
          appData.streak += 1;
        } else {
          appData.streak = 1;
        }
        appData.lastActiveDate = today;
      }
      appData.lastActiveTimestamp = new Date().toISOString();

      appData.todayDone[exerciseKey] = true;
      appData.totalSessions += 1;
      saveData();
      updateDashboardUI();
      launchConfetti();
      playCelebrationSound();
    }

    const CONFETTI_COLORS = ['#4F7A65', '#C67D24', '#234E52', '#1B3644', '#E6F0EB', '#FDF3E3'];

    function launchConfetti() {
      let container = document.getElementById('confetti-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'confetti-container';
        document.body.appendChild(container);
      }

      const pieceCount = 120;
      for (let i = 0; i < pieceCount; i++) {
        const piece = document.createElement('div');
        piece.className = 'confetti-piece';
        const size = 8 + Math.random() * 8;
        piece.style.left = `${Math.random() * 100}%`;
        piece.style.width = `${size}px`;
        piece.style.height = `${size * 1.4}px`;
        piece.style.backgroundColor = CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)];
        piece.style.animationDuration = `${2.2 + Math.random() * 1.4}s`;
        piece.style.animationDelay = `${Math.random() * 0.4}s`;
        container.appendChild(piece);
        piece.addEventListener('animationend', () => piece.remove());
      }
    }

    // Short, cheerful ascending chime (Web Audio API — no sound file needed)
    let celebrationAudioCtx = null;

    function playCelebrationSound() {
      try {
        if (!celebrationAudioCtx) {
          celebrationAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (celebrationAudioCtx.state === 'suspended') {
          celebrationAudioCtx.resume();
        }

        const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
        notes.forEach((freq, i) => {
          const oscillator = celebrationAudioCtx.createOscillator();
          const gainNode = celebrationAudioCtx.createGain();
          oscillator.type = 'sine';
          oscillator.frequency.value = freq;

          const startTime = celebrationAudioCtx.currentTime + i * 0.1;
          gainNode.gain.setValueAtTime(0, startTime);
          gainNode.gain.linearRampToValueAtTime(0.2, startTime + 0.02);
          gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.35);

          oscillator.connect(gainNode);
          gainNode.connect(celebrationAudioCtx.destination);
          oscillator.start(startTime);
          oscillator.stop(startTime + 0.4);
        });
      } catch (e) {
        // Gracefully ignore if Web Audio isn't available in this browser
      }
    }

    // ---------------------------------------------------------
    // 1b. LOGIN GATE (Email Entry & Per-User Cloud Sync)
    // ---------------------------------------------------------
    function isValidEmail(email) {
      // Local part: letters, digits, and common separators. Domain: letters, digits,
      // dots, hyphens, ending in a letters-only TLD of 2+ characters. Rejects stray
      // trailing characters like backslashes, quotes, or spaces that a looser pattern
      // would silently accept (e.g. "name@domain.com\").
      return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email);
    }

    async function submitLoginEmail() {
      const input = document.getElementById('login-email-input');
      const errorEl = document.getElementById('login-error');
      const email = input.value.trim().toLowerCase();

      if (!isValidEmail(email)) {
        errorEl.textContent = 'Please enter a valid email address.';
        errorEl.classList.remove('hidden');
        return;
      }
      errorEl.classList.add('hidden');

      localStorage.setItem(USER_EMAIL_KEY, email);
      await bootWithEmail(email);
    }

    async function loadAllContent() {
      try {
        const [memory, shopping, words, hindi] = await Promise.all([
          window.fbLoadContent('memoryThemes'),
          window.fbLoadContent('shoppingSets'),
          window.fbLoadContent('wordSets'),
          window.fbLoadContent('hindiStories'),
        ]);
        if (memory && Array.isArray(memory.themes)) MEMORY_THEMES = memory.themes;
        if (shopping && Array.isArray(shopping.sets)) SHOPPING_SETS = shopping.sets;
        if (words && Array.isArray(words.sets)) WORD_SETS = words.sets;
        if (hindi && Array.isArray(hindi.stories)) HINDI_STORIES = hindi.stories;
      } catch (e) {
        // Offline or cloud unavailable: keep using the hardcoded fallback content
      }
    }

    // ---------------------------------------------------------
    // 1c. ACTIVE CONTENT HELPERS (skip disabled items in rotation/pickers)
    // ---------------------------------------------------------
    function isContentActive(item, unlockedLevel = 1) {
      if (item.active === false) return false;
      return (item.level || 1) <= unlockedLevel;
    }

    // isDoneFn(idx), when provided, marks an item as finished — skipped by
    // rotation the same way a level-locked item is, until an admin resets it.
    function getNextActiveIndex(items, fromIdx, unlockedLevel = 1, isDoneFn = null) {
      const n = items.length;
      for (let step = 1; step <= n; step++) {
        const idx = (fromIdx + step) % n;
        if (!isContentActive(items[idx], unlockedLevel)) continue;
        if (isDoneFn && isDoneFn(idx)) continue;
        return idx;
      }
      return fromIdx; // nothing playable left: fall back to wherever we were
    }

    function resolveActiveIndex(items, idx, unlockedLevel = 1, isDoneFn = null) {
      if (items[idx] && isContentActive(items[idx], unlockedLevel) && !(isDoneFn && isDoneFn(idx))) return idx;
      return getNextActiveIndex(items, idx, unlockedLevel, isDoneFn);
    }

    // Level-locked (but not retired) content is still shown in pickers, just
    // greyed out and non-interactive, so people can see what's coming.
    function isItemLocked(item, unlockedLevel) {
      return (item.level || 1) > unlockedLevel;
    }

    function lockedContentCardHTML(idx, label) {
      return `
        <div class="p-3 rounded-xl border-2 border-softBorder bg-cream text-left">
          <div class="font-semibold text-navy flex items-center justify-between gap-2">
            <span>${idx + 1}. ${label}</span>
            <span>🔒</span>
          </div>
          <div class="text-navy/70 mt-1">Locked — finish Level 1 to unlock</div>
        </div>
      `;
    }

    // Shown for an item the person has already completed — greyed out and
    // non-interactive, since it can't be replayed until an admin resets it.
    function completedLockedCardHTML(idx, label) {
      return `
        <div class="p-3 rounded-xl border-2 border-dashed border-softBorder bg-creamDark/40 text-left opacity-60">
          <div class="font-semibold text-navy/50 flex items-center justify-between gap-2">
            <span>${idx + 1}. ${label}</span>
            <span>✓</span>
          </div>
          <div class="text-navy/40 mt-1 text-xs">Completed — ask admin to reset to play again</div>
        </div>
      `;
    }

    // Per-exercise "already completed, don't offer it again" checks. A theme/
    // list/set is locked the moment it has a recorded score; a Hindi story is
    // locked only once answered fully correctly, so an imperfect attempt can
    // still be retried (matching the retry-before-reveal behavior elsewhere).
    function isMemoryThemeDone(idx) {
      return !!appData.memoryThemeScores[idx];
    }
    function isShoppingListDone(idx) {
      return appData.shoppingListPerfect.includes(idx);
    }
    function isWordSetDone(idx) {
      return !!appData.wordSetScores[idx];
    }
    function isHindiStoryDone(idx) {
      const story = HINDI_STORIES[idx];
      if (!story) return false;
      const maxForStory = (story.questions.length * 15) + 20;
      return appData.hindiStoryScores[idx] === maxForStory;
    }

    // For exercises with no fixed content list (Numbers, Patterns, Sudoku),
    // show progress toward Level 2 as a small badge instead of a locked card.
    function levelBadgeText(exerciseKey, clears) {
      if ((appData.exerciseLevel[exerciseKey] || 1) >= 2) return '✓ Level 2 Unlocked';
      return `🔒 Level 2 Locked (${clears || 0} / 3)`;
    }

    // Checks whether every active Level-1 item in `items` has been completed
    // correctly (per isItemDoneByIndex), and if so, unlocks Level 2 for that
    // exercise. Returns true the moment it unlocks (for a one-time celebration).
    function maybeUnlockLevel2(exerciseKey, items, isItemDoneByIndex) {
      if ((appData.exerciseLevel[exerciseKey] || 1) >= 2) return false;
      const level1Indices = [];
      items.forEach((item, idx) => {
        if ((item.level || 1) === 1 && item.active !== false) level1Indices.push(idx);
      });
      if (level1Indices.length === 0) return false;
      const allDone = level1Indices.every(idx => isItemDoneByIndex(idx));
      if (allDone) {
        appData.exerciseLevel[exerciseKey] = 2;
        saveData();
        return true;
      }
      return false;
    }

    function showLevelUpToast(message) {
      const toast = document.getElementById('level-toast');
      if (!toast) return;
      toast.textContent = message;
      toast.classList.remove('hidden');
      launchConfetti();
      playCelebrationSound();
      clearTimeout(showLevelUpToast._timer);
      showLevelUpToast._timer = setTimeout(() => toast.classList.add('hidden'), 4500);
    }

    async function bootWithEmail(email) {
      currentUserEmail = email;
      await loadAllContent();

      try {
        const remote = await window.fbLoadUserData(email);
        if (remote) {
          appData = mergeWithDefaults(remote);
        } else {
          appData = loadData();
          await window.fbSaveUserData(email, appData);
        }
      } catch (e) {
        // Offline or cloud unavailable: keep working from the local cache
        appData = loadData();
      }

      saveData();
      setFontSize(appData.fontSize || 'normal');
      updateHeaderUserInfo();

      document.getElementById('login-gate').classList.add('hidden');
      const shell = document.getElementById('app-shell');
      shell.classList.remove('hidden');
      shell.classList.add('contents');
      requestAnimationFrame(updateHeaderHeightVar);

      navigateTo('home');
      updateTopScorerBadge();
    }

    // Shows a trophy on the Home score tile if this person currently has the
    // highest total score of anyone using Brain Gym (ties all get the trophy).
    async function updateTopScorerBadge() {
      const badge = document.getElementById('home-top-scorer-badge');
      if (!badge) return;
      try {
        const users = await window.fbLoadAllUsers();
        const maxScore = users.reduce((max, u) => Math.max(max, (u.data && u.data.totalScore) || 0), 0);
        const isTop = maxScore > 0 && (appData.totalScore || 0) >= maxScore;
        badge.classList.toggle('hidden', !isTop);
      } catch (e) {
        badge.classList.add('hidden');
      }
    }

    function updateHeaderHeightVar() {
      const header = document.querySelector('header');
      if (!header) return;
      document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
    }

    window.addEventListener('resize', updateHeaderHeightVar);

    function logoutUser() {
      localStorage.removeItem(USER_EMAIL_KEY);
      currentUserEmail = null;

      const shell = document.getElementById('app-shell');
      shell.classList.add('hidden');
      shell.classList.remove('contents');

      document.getElementById('login-email-input').value = '';
      document.getElementById('login-error').classList.add('hidden');
      document.getElementById('login-gate').classList.remove('hidden');
    }

    function updateHeaderUserInfo() {
      const emailEl = document.getElementById('user-info-email');
      if (emailEl) emailEl.textContent = currentUserEmail || '';

      const adminNav = document.getElementById('nav-admin-btn');
      if (adminNav) adminNav.classList.toggle('hidden', !ADMIN_EMAILS.includes(currentUserEmail));
    }

    // ---------------------------------------------------------
    // 2. FONT SIZE & NAVIGATION
    // ---------------------------------------------------------
    function setFontSize(size) {
      const html = document.documentElement;
      html.classList.remove('font-small', 'font-large', 'font-xlarge');
      if (size === 'small') html.classList.add('font-small');
      if (size === 'large') html.classList.add('font-large');
      if (size === 'xlarge') html.classList.add('font-xlarge');

      appData.fontSize = size;
      saveData();

      ['small', 'normal', 'large', 'xlarge'].forEach(s => {
        const btn = document.getElementById(`font-btn-${s}`);
        if (!btn) return;
        if (s === size) {
          btn.className = 'px-3 py-1.5 rounded-xl font-bold transition-all bg-navy text-white shadow-sm';
        } else {
          btn.className = 'px-3 py-1.5 rounded-xl font-semibold transition-all text-navy/75 hover:bg-white';
        }
      });

      requestAnimationFrame(updateHeaderHeightVar);
    }

    let currentView = 'home';

    function navigateTo(view) {
      currentView = view;
      // Stop shopping timer if leaving shopping view
      if (view !== 'shopping') clearShoppingTimer();

      // Hide all views
      ['home', 'memory', 'shopping', 'numbers', 'words', 'hindi', 'patterns', 'sudoku', 'progress', 'admin'].forEach(v => {
        const el = document.getElementById(`view-${v}`);
        if (el) el.classList.add('hidden');
      });

      // Show target view
      const target = document.getElementById(`view-${view}`);
      if (target) {
        target.classList.remove('hidden');
        target.classList.remove('fade-in');
        void target.offsetWidth; // trigger reflow for smooth animation
        target.classList.add('fade-in');
      }

      // Highlight active nav button
      const base = 'nav-btn flex flex-col items-center gap-1 w-full px-2 py-2.5 rounded-xl text-xs sm:text-sm text-center transition-all border-2';
      document.querySelectorAll('.nav-btn').forEach(btn => {
        const navKey = btn.getAttribute('data-nav');

        // The admin button's visibility is re-asserted here every navigation,
        // not just on login — otherwise this same loop's className overwrite
        // would strip the "hidden" class updateHeaderUserInfo() had set.
        if (navKey === 'admin' && !ADMIN_EMAILS.includes(currentUserEmail)) {
          btn.className = `hidden ${base}`;
          return;
        }

        const isActive = navKey === view;
        const isHindiBtn = navKey === 'hindi';
        const hindiFont = isHindiBtn ? ' font-hindi' : '';
        if (isActive) {
          btn.className = `${base} font-bold bg-navy text-white border-navy shadow-sm${hindiFont}`;
        } else {
          btn.className = `${base} font-semibold bg-cream text-navy border-softBorder hover:border-sage hover:text-sage${hindiFont}`;
        }
      });

      // Initialize view specifics
      if (view === 'memory' && !memoryState.initialized) initMemoryGame(memoryState.difficulty);
      if (view === 'shopping' && !shopState.initialized) startShoppingRound();
      if (view === 'numbers') updateNumberUI();
      if (view === 'patterns') updatePatternUI();
      if (view === 'sudoku' && !sudokuState.initialized) startSudokuPuzzle();
      if (view === 'words' && !wordState.initialized) loadCurrentWord();
      if (view === 'hindi' && !hindiState.initialized) loadHindiStory(getNextUnreadHindiIndex());
      if (view === 'progress') renderProgressView();
      if (view === 'admin') renderAdminView();
      if (view === 'home') updateTopScorerBadge();

      updateDashboardUI();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // How much of an exercise's current content a person has played at least
    // once. Discrete-content exercises (Memory/Names/Words/Hindi): fraction of
    // currently-unlocked active items with a recorded score. Adaptive exercises
    // with no fixed item list (Numbers/Patterns/Sudoku): progress toward the
    // Level 2 unlock, since that's the only natural "milestone" they have.
    function getExerciseCompletionPercent(key) {
      const level = (appData.exerciseLevel && appData.exerciseLevel[key]) || 1;

      function fractionDone(items, scoresMap) {
        let unlockedCount = 0;
        let doneCount = 0;
        items.forEach((item, idx) => {
          if (!isContentActive(item, level)) return;
          unlockedCount += 1;
          if (scoresMap[idx]) doneCount += 1;
        });
        return unlockedCount === 0 ? 0 : Math.round((doneCount / unlockedCount) * 100);
      }

      switch (key) {
        case 'memory':
          return fractionDone(MEMORY_THEMES, appData.memoryThemeScores);
        case 'shopping':
          return fractionDone(SHOPPING_SETS, appData.shoppingListScores);
        case 'words':
          return fractionDone(WORD_SETS, appData.wordSetScores);
        case 'hindi':
          return fractionDone(HINDI_STORIES, appData.hindiStoryScores);
        case 'numbers':
          return level >= 2 ? 100 : Math.round(((appData.numberMaxLevelClears || 0) / 3) * 100);
        case 'patterns':
          return level >= 2 ? 100 : Math.round(((appData.patternMaxLevelClears || 0) / 3) * 100);
        case 'sudoku':
          return level >= 2 ? 100 : Math.round(((appData.bestSudokuSolved || 0) / 3) * 100);
        default:
          return 0;
      }
    }

    function updateDashboardUI() {
      const doneObj = appData.todayDone;
      const doneCount = Object.values(doneObj).filter(Boolean).length;

      document.getElementById('header-total-score').textContent = appData.totalScore || 0;
      document.getElementById('home-total-score').textContent = appData.totalScore || 0;
      document.getElementById('home-streak').textContent = appData.streak;
      document.getElementById('home-today-count').textContent = `${doneCount}/7`;

      ['memory', 'shopping', 'numbers', 'words', 'hindi', 'patterns', 'sudoku'].forEach(key => {
        const badge = document.getElementById(`badge-home-${key}`);
        if (badge) {
          badge.classList.toggle('hidden', !doneObj[key]);
        }

        const pct = getExerciseCompletionPercent(key);
        const textEl = document.getElementById(`home-progress-${key}-text`);
        const barEl = document.getElementById(`home-progress-${key}-bar`);
        if (textEl) textEl.textContent = `${pct}%`;
        if (barEl) barEl.style.width = `${pct}%`;
      });

      const wordCountEl = document.getElementById('word-solved-count');
      if (wordCountEl) wordCountEl.textContent = appData.wordsSolvedToday;
    }

    // ---------------------------------------------------------
    // 3. EXERCISE 1: MEMORY MATCH (Card Pairs with Rotating Themes)
    // ---------------------------------------------------------
    // Hardcoded fallback content, used if Firestore content hasn't loaded yet
    // (offline, first-ever boot before seeding, or a Firestore read error).
    const DEFAULT_MEMORY_THEMES = [
      { name: 'Home & Tea', icons: ['☕', '🌸', '📚', '⏰', '🐦', '🌳', '🍎', '🏡'], active: true, level: 1 },
      { name: 'Fruits & Veggies', icons: ['🍌', '🥕', '🍅', '🍇', '🍊', '🥦', '🍓', '🌽'], active: true, level: 1 },
      { name: 'Nature & Weather', icons: ['☀️', '🌧️', '🌈', '🍃', '🦋', '🌼', '🌙', '⭐'], active: true, level: 1 },
      { name: 'Travel & Music', icons: ['🚂', '✈️', '🎵', '🎸', '📷', '🗺️', '⛵', '🎧'], active: true, level: 1 },
      { name: 'Office & City', icons: ['💼', '🖊️', '🏙️', '🚦', '📎', '🗂️', '☂️', '🕰️'], active: true, level: 2 },
      { name: 'Ocean & Sea Life', icons: ['🐠', '🐙', '🦀', '🐬', '🐚', '⚓', '🌊', '🦈'], active: true, level: 2 },
    ];
    let MEMORY_THEMES = DEFAULT_MEMORY_THEMES;

    let memoryState = {
      initialized: false,
      difficulty: 'easy',
      cards: [],
      flipped: [],
      matchedCount: 0,
      moves: 0,
      locked: false,
      totalPairs: 6
    };

    function shuffleArray(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function initMemoryGame(difficulty = 'easy', themeIdxOverride = null) {
      memoryState.initialized = true;
      memoryState.difficulty = difficulty;
      memoryState.totalPairs = difficulty === 'easy' ? 6 : 8;
      memoryState.flipped = [];
      memoryState.matchedCount = 0;
      memoryState.moves = 0;
      memoryState.locked = false;

      if (themeIdxOverride !== null) {
        appData.rotation.memoryThemeIndex = themeIdxOverride;
      } else {
        appData.rotation.memoryThemeIndex = resolveActiveIndex(MEMORY_THEMES, appData.rotation.memoryThemeIndex || 0, appData.exerciseLevel.memory, isMemoryThemeDone);
      }
      saveData();

      const themeIdx = appData.rotation.memoryThemeIndex % MEMORY_THEMES.length;
      const currentTheme = MEMORY_THEMES[themeIdx];
      const themeBadge = document.getElementById('mem-theme-badge');
      if (themeBadge) {
        themeBadge.textContent = `Theme ${themeIdx + 1} of ${MEMORY_THEMES.length}: ${currentTheme.name}`;
      }

      // Update difficulty button styles
      ['easy', 'medium'].forEach(d => {
        const btn = document.getElementById(`mem-btn-${d}`);
        if (d === difficulty) {
          btn.className = 'px-4 py-2 rounded-xl font-bold text-sm transition-all bg-sage text-white shadow-sm';
        } else {
          btn.className = 'px-4 py-2 rounded-xl font-semibold text-sm transition-all text-navy/75 hover:bg-white';
        }
      });

      const chosen = currentTheme.icons.slice(0, memoryState.totalPairs);
      memoryState.cards = shuffleArray([...chosen, ...chosen]).map((icon, index) => ({
        id: index,
        icon,
        flipped: false,
        matched: false
      }));

      document.getElementById('mem-feedback').classList.add('hidden');
      document.getElementById('mem-pairs').textContent = `0 / ${memoryState.totalPairs}`;
      document.getElementById('mem-moves').textContent = '0';

      const grid = document.getElementById('mem-grid');
      grid.innerHTML = '';

      memoryState.cards.forEach((card, idx) => {
        const btn = document.createElement('button');
        btn.className = 'card-scene aspect-square w-full focus-visible:outline-amberWarm rounded-2xl';
        btn.setAttribute('aria-label', 'Memory card');
        btn.onclick = () => flipMemoryCard(idx);

        btn.innerHTML = `
          <div id="mem-card-${idx}" class="card-inner">
            <div class="card-face bg-tealDeep border-2 border-navy/10 text-white/90 text-3xl font-serif shadow-sm hover:bg-sage transition-colors">
              🌿
            </div>
            <div class="card-face card-back bg-white border-2 border-sage text-4xl sm:text-5xl shadow-md">
              ${card.icon}
            </div>
          </div>
        `;
        grid.appendChild(btn);
      });

      renderMemoryThemeScores();
    }

    function renderMemoryThemeScores() {
      const container = document.getElementById('memory-theme-scores');
      if (!container) return;
      const currentThemeIdx = (appData.rotation.memoryThemeIndex || 0) % MEMORY_THEMES.length;

      container.innerHTML = MEMORY_THEMES.map((theme, idx) => {
        if (theme.active === false) return '';
        if (isItemLocked(theme, appData.exerciseLevel.memory)) return lockedContentCardHTML(idx, theme.name);
        if (isMemoryThemeDone(idx)) return completedLockedCardHTML(idx, theme.name);
        const isCurrent = idx === currentThemeIdx;
        const score = appData.memoryThemeScores[idx];
        return `
          <button onclick="initMemoryGame(memoryState.difficulty, ${idx})" class="p-3 rounded-xl border-2 text-sm text-left transition-colors ${isCurrent ? 'bg-sageLight border-sage' : 'bg-cream border-softBorder hover:border-sage'}">
            <div class="font-semibold text-navy flex items-center justify-between gap-2">
              <span>${idx + 1}. ${theme.name}</span>
              ${score ? '<span class="text-sage">✓</span>' : ''}
            </div>
            <div class="text-navy/70 mt-1">${score ? `Best: ${score} pts` : 'Not played yet'}</div>
          </button>
        `;
      }).join('');
    }

    function flipMemoryCard(index) {
      const card = memoryState.cards[index];
      if (memoryState.locked || card.flipped || card.matched) return;

      card.flipped = true;
      document.getElementById(`mem-card-${index}`).classList.add('is-flipped');
      memoryState.flipped.push(index);

      if (memoryState.flipped.length === 2) {
        memoryState.moves += 1;
        document.getElementById('mem-moves').textContent = memoryState.moves;
        memoryState.locked = true;

        const [i1, i2] = memoryState.flipped;
        const c1 = memoryState.cards[i1];
        const c2 = memoryState.cards[i2];

        if (c1.icon === c2.icon) {
          c1.matched = true;
          c2.matched = true;
          memoryState.matchedCount += 1;
          memoryState.flipped = [];
          memoryState.locked = false;

          document.getElementById('mem-pairs').textContent = `${memoryState.matchedCount} / ${memoryState.totalPairs}`;

          if (memoryState.matchedCount === memoryState.totalPairs) {
            trackAttempt('memory');
            recordExerciseCompletion('memory');
            if (memoryState.difficulty === 'easy') {
              if (!appData.bestMemoryMovesEasy || memoryState.moves < appData.bestMemoryMovesEasy) {
                appData.bestMemoryMovesEasy = memoryState.moves;
              }
            }
            // Award points: base 25 (easy) or 35 (medium) + bonus for fewer moves
            const basePts = memoryState.difficulty === 'easy' ? 25 : 35;
            const idealMoves = memoryState.totalPairs + 2;
            const moveBonus = Math.max(0, (idealMoves + 6 - memoryState.moves) * 2);
            const totalPts = basePts + moveBonus;
            addPoints('memory', totalPts, 'bestMemoryScore', totalPts);

            const playedThemeIdx = (appData.rotation.memoryThemeIndex || 0) % MEMORY_THEMES.length;
            appData.memoryThemeScores[playedThemeIdx] = Math.max(
              appData.memoryThemeScores[playedThemeIdx] || 0,
              totalPts
            );

            // Rotate to the next active, not-yet-completed theme for the next game
            appData.rotation.memoryThemeIndex = getNextActiveIndex(MEMORY_THEMES, appData.rotation.memoryThemeIndex || 0, appData.exerciseLevel.memory, isMemoryThemeDone);
            saveData();
            const nextThemeName = MEMORY_THEMES[appData.rotation.memoryThemeIndex].name;

            const fb = document.getElementById('mem-feedback');
            document.getElementById('mem-feedback-text').textContent =
              `You found all ${memoryState.totalPairs} pairs in ${memoryState.moves} moves and earned +${totalPts} points! ⭐ Next theme: ${nextThemeName}.`;
            fb.classList.remove('hidden');
            renderMemoryThemeScores();

            const leveledUp = maybeUnlockLevel2('memory', MEMORY_THEMES, idx => !!appData.memoryThemeScores[idx]);
            if (leveledUp) showLevelUpToast('🎉 Level 2 Unlocked — Memory Match! New themes added.');
          }
        } else {
          setTimeout(() => {
            c1.flipped = false;
            c2.flipped = false;
            document.getElementById(`mem-card-${i1}`).classList.remove('is-flipped');
            document.getElementById(`mem-card-${i2}`).classList.remove('is-flipped');
            memoryState.flipped = [];
            memoryState.locked = false;
          }, 850);
        }
      }
    }

    // ---------------------------------------------------------
    // 4. EXERCISE 2: SHOPPING LIST RECALL (Rotating Lists)
    // ---------------------------------------------------------
    const DEFAULT_SHOPPING_SETS = [
      {
        name: 'Fruits',
        active: true,
        level: 1,
        pool: [
          { name: 'Mango', icon: '🥭' },
          { name: 'Apple', icon: '🍎' },
          { name: 'Banana', icon: '🍌' },
          { name: 'Orange', icon: '🍊' },
          { name: 'Grapes', icon: '🍇' },
          { name: 'Watermelon', icon: '🍉' },
          { name: 'Pineapple', icon: '🍍' },
          { name: 'Strawberry', icon: '🍓' },
          { name: 'Peach', icon: '🍑' },
          { name: 'Pear', icon: '🍐' },
          { name: 'Cherry', icon: '🍒' },
          { name: 'Coconut', icon: '🥥' },
        ]
      },
      {
        name: 'Groceries',
        active: true,
        level: 1,
        pool: [
          { name: 'Rice', icon: '🍚' },
          { name: 'Dal', icon: '🫘' },
          { name: 'Flour', icon: '🌾' },
          { name: 'Sugar', icon: '🧂' },
          { name: 'Oil', icon: '🫗' },
          { name: 'Tea', icon: '🍵' },
          { name: 'Milk', icon: '🥛' },
          { name: 'Bread', icon: '🍞' },
          { name: 'Eggs', icon: '🥚' },
          { name: 'Butter', icon: '🧈' },
          { name: 'Honey', icon: '🍯' },
          { name: 'Biscuits', icon: '🍪' },
        ]
      },
      {
        name: 'Common Names',
        active: true,
        level: 1,
        pool: [
          { name: 'Ramesh', icon: '👨' },
          { name: 'Sita', icon: '👩' },
          { name: 'Mohan', icon: '👨' },
          { name: 'Geeta', icon: '👩' },
          { name: 'Suresh', icon: '👨' },
          { name: 'Anita', icon: '👩' },
          { name: 'Rajesh', icon: '👨' },
          { name: 'Kavita', icon: '👩' },
          { name: 'Vijay', icon: '👨' },
          { name: 'Sunita', icon: '👩' },
          { name: 'Arjun', icon: '👨' },
          { name: 'Meera', icon: '👩' },
        ]
      },
      {
        name: 'Family Relations',
        active: true,
        level: 1,
        pool: [
          { name: 'Mother', icon: '👩' },
          { name: 'Father', icon: '👨' },
          { name: 'Grandmother', icon: '👵' },
          { name: 'Grandfather', icon: '👴' },
          { name: 'Sister', icon: '👧' },
          { name: 'Brother', icon: '👦' },
          { name: 'Daughter', icon: '👧' },
          { name: 'Son', icon: '👦' },
          { name: 'Aunt', icon: '👩' },
          { name: 'Uncle', icon: '👨' },
          { name: 'Niece', icon: '👧' },
          { name: 'Nephew', icon: '👦' },
        ]
      },
      {
        name: 'Spices',
        active: true,
        level: 2,
        targetCount: 8,
        pool: [
          { name: 'Turmeric', icon: '🌶️' },
          { name: 'Cumin', icon: '🌶️' },
          { name: 'Coriander', icon: '🌿' },
          { name: 'Mustard Seeds', icon: '🌶️' },
          { name: 'Cinnamon', icon: '🌿' },
          { name: 'Cloves', icon: '🌶️' },
          { name: 'Cardamom', icon: '🌿' },
          { name: 'Black Pepper', icon: '🌶️' },
          { name: 'Fennel', icon: '🌿' },
          { name: 'Fenugreek', icon: '🌶️' },
          { name: 'Bay Leaf', icon: '🌿' },
          { name: 'Nutmeg', icon: '🌶️' },
          { name: 'Saffron', icon: '🌼' },
          { name: 'Ginger Powder', icon: '🌿' },
          { name: 'Asafoetida', icon: '🌶️' },
          { name: 'Star Anise', icon: '⭐' },
        ]
      },
      {
        name: 'Colors',
        active: true,
        level: 2,
        targetCount: 8,
        pool: [
          { name: 'Red', icon: '🔴' },
          { name: 'Blue', icon: '🔵' },
          { name: 'Green', icon: '🟢' },
          { name: 'Yellow', icon: '🟡' },
          { name: 'Orange', icon: '🟠' },
          { name: 'Purple', icon: '🟣' },
          { name: 'Pink', icon: '🩷' },
          { name: 'Brown', icon: '🟤' },
          { name: 'Black', icon: '⚫' },
          { name: 'White', icon: '⚪' },
          { name: 'Grey', icon: '⚪' },
          { name: 'Gold', icon: '🟡' },
          { name: 'Silver', icon: '⚪' },
          { name: 'Maroon', icon: '🔴' },
          { name: 'Turquoise', icon: '🔵' },
          { name: 'Violet', icon: '🟣' },
        ]
      }
    ];
    let SHOPPING_SETS = DEFAULT_SHOPPING_SETS;

    let shopState = {
      initialized: false,
      targets: [],
      options: [],
      selected: new Set(),
      secondsLeft: 15,
      totalSeconds: 15,
      paused: false,
      timerId: null
    };

    function clearShoppingTimer() {
      if (shopState.timerId) {
        clearInterval(shopState.timerId);
        shopState.timerId = null;
      }
    }

    function beginShoppingStudyPhase() {
      clearShoppingTimer();
      shopState.initialized = true;
      shopState.selected = new Set();
      shopState.paused = false;
      shopState.totalSeconds = 15;
      shopState.secondsLeft = 15;

      // Render study list
      const listEl = document.getElementById('shop-study-list');
      listEl.innerHTML = '';
      shopState.targets.forEach(item => {
        const li = document.createElement('li');
        li.className = 'flex items-center gap-3 bg-white p-3.5 rounded-2xl border border-softBorder font-semibold text-lg text-navy shadow-sm';
        li.innerHTML = `<span class="text-2xl">${item.icon}</span><span>${item.name}</span>`;
        listEl.appendChild(li);
      });

      document.getElementById('shop-phase-study').classList.remove('hidden');
      document.getElementById('shop-phase-recall').classList.add('hidden');
      document.getElementById('shop-phase-result').classList.add('hidden');
      document.getElementById('shop-pause-btn').textContent = '⏸ Need More Time';
      updateShoppingTimerUI();
      renderShoppingListScores();

      shopState.timerId = setInterval(() => {
        if (shopState.paused) return;
        shopState.secondsLeft -= 1;
        updateShoppingTimerUI();
        if (shopState.secondsLeft <= 0) {
          goToShoppingRecall();
        }
      }, 1000);
    }

    function startShoppingRound(setIdxOverride = null) {
      if (setIdxOverride !== null) {
        appData.rotation.shoppingListIndex = setIdxOverride;
      } else {
        appData.rotation.shoppingListIndex = resolveActiveIndex(SHOPPING_SETS, appData.rotation.shoppingListIndex || 0, appData.exerciseLevel.shopping, isShoppingListDone);
      }
      saveData();

      const setIdx = appData.rotation.shoppingListIndex % SHOPPING_SETS.length;
      const currentSet = SHOPPING_SETS[setIdx];
      const setBadge = document.getElementById('shop-set-badge');
      if (setBadge) {
        setBadge.textContent = `List ${setIdx + 1} of ${SHOPPING_SETS.length}: ${currentSet.name}`;
      }

      const targetCount = currentSet.targetCount || 6;
      const shuffled = shuffleArray(currentSet.pool);
      shopState.targets = shuffled.slice(0, targetCount);
      shopState.options = shuffleArray(shuffled.slice(0, targetCount * 2));

      beginShoppingStudyPhase();
    }

    function retryShoppingRound() {
      // Reuse the exact same list instead of rotating to a new one
      beginShoppingStudyPhase();
    }

    function updateShoppingTimerUI() {
      document.getElementById('shop-timer-label').textContent =
        shopState.paused ? 'Paused — take your time' : `${shopState.secondsLeft}s left`;
      const pct = Math.max(0, (shopState.secondsLeft / shopState.totalSeconds) * 100);
      document.getElementById('shop-progress-bar').style.width = `${pct}%`;
    }

    function pauseShoppingTimer() {
      shopState.paused = !shopState.paused;
      document.getElementById('shop-pause-btn').textContent =
        shopState.paused ? '▶ Resume Timer' : '⏸ Need More Time';
      updateShoppingTimerUI();
    }

    function goToShoppingRecall() {
      clearShoppingTimer();
      document.getElementById('shop-phase-study').classList.add('hidden');
      document.getElementById('shop-phase-recall').classList.remove('hidden');
      document.getElementById('shop-phase-result').classList.add('hidden');

      document.getElementById('shop-target-count').textContent = shopState.targets.length;
      document.getElementById('shop-selected-total').textContent = shopState.targets.length;
      document.getElementById('shop-selected-count').textContent = '0';

      const grid = document.getElementById('shop-recall-grid');
      grid.innerHTML = '';
      shopState.options.forEach(item => {
        const btn = document.createElement('button');
        btn.id = `shop-opt-${item.name}`;
        btn.className = 'p-4 rounded-2xl bg-white border-2 border-softBorder flex flex-col items-center justify-center gap-2 font-semibold text-navy hover:border-sage transition-all';
        btn.innerHTML = `<span class="text-3xl">${item.icon}</span><span class="text-base">${item.name}</span>`;
        btn.onclick = () => toggleShoppingItem(item.name);
        grid.appendChild(btn);
      });
    }

    function toggleShoppingItem(name) {
      const btn = document.getElementById(`shop-opt-${name}`);
      if (shopState.selected.has(name)) {
        shopState.selected.delete(name);
        btn.className = 'p-4 rounded-2xl bg-white border-2 border-softBorder flex flex-col items-center justify-center gap-2 font-semibold text-navy hover:border-sage transition-all';
      } else {
        shopState.selected.add(name);
        btn.className = 'p-4 rounded-2xl bg-sageLight border-2 border-sage flex flex-col items-center justify-center gap-2 font-bold text-navy shadow-sm scale-[1.02] transition-all';
      }
      document.getElementById('shop-selected-count').textContent = shopState.selected.size;
    }

    function checkShoppingAnswers() {
      const targetNames = new Set(shopState.targets.map(t => t.name));
      let correct = 0;
      const missed = [];

      targetNames.forEach(name => {
        if (shopState.selected.has(name)) correct += 1;
        else missed.push(name);
      });

      const isPerfect = correct === targetNames.size && shopState.selected.size === targetNames.size;
      const pointsEarned = (correct * 10) + (isPerfect ? 20 : 0);
      trackAttempt('shopping');
      addPoints('shopping', pointsEarned, 'bestShoppingScore', pointsEarned);
      recordExerciseCompletion('shopping');

      const playedListIdx = (appData.rotation.shoppingListIndex || 0) % SHOPPING_SETS.length;
      appData.shoppingListScores[playedListIdx] = Math.max(
        appData.shoppingListScores[playedListIdx] || 0,
        pointsEarned
      );
      if (isPerfect && !appData.shoppingListPerfect.includes(playedListIdx)) {
        appData.shoppingListPerfect.push(playedListIdx);
      }

      // Rotate to the next active list for the next round
      appData.rotation.shoppingListIndex = getNextActiveIndex(SHOPPING_SETS, appData.rotation.shoppingListIndex || 0, appData.exerciseLevel.shopping, isShoppingListDone);
      saveData();
      const nextListName = SHOPPING_SETS[appData.rotation.shoppingListIndex].name;

      const leveledUp = maybeUnlockLevel2('shopping', SHOPPING_SETS, idx => appData.shoppingListPerfect.includes(idx));
      if (leveledUp) showLevelUpToast('🎉 Level 2 Unlocked — Names! New lists added.');

      document.getElementById('shop-phase-recall').classList.add('hidden');
      const res = document.getElementById('shop-phase-result');
      res.classList.remove('hidden');

      const titleEl = document.getElementById('shop-result-title');
      const textEl = document.getElementById('shop-result-text');
      const missedEl = document.getElementById('shop-result-missed');
      const retryBtn = document.getElementById('shop-retry-btn');

      if (isPerfect) {
        titleEl.textContent = 'Perfect Memory! 🌟';
        textEl.textContent = `You remembered all ${targetNames.size} items and earned +${pointsEarned} points (including +20 perfect bonus)! Next list: ${nextListName}.`;
        missedEl.textContent = '';
        retryBtn.classList.add('hidden');
      } else {
        titleEl.textContent = 'Not Quite — Good Effort! 🌱';
        textEl.textContent = `You missed ${missed.length} out of ${targetNames.size} items, earning +${pointsEarned} points. No worries — you can study this exact list again, or move on to a fresh one.`;
        missedEl.innerHTML = `<strong>Items you missed:</strong> ${missed.join(', ')}`;
        retryBtn.classList.remove('hidden');
      }

      renderShoppingListScores();
    }

    function renderShoppingListScores() {
      const container = document.getElementById('shopping-list-scores');
      if (!container) return;
      const currentListIdx = (appData.rotation.shoppingListIndex || 0) % SHOPPING_SETS.length;

      container.innerHTML = SHOPPING_SETS.map((set, idx) => {
        if (set.active === false) return '';
        if (isItemLocked(set, appData.exerciseLevel.shopping)) return lockedContentCardHTML(idx, set.name);
        if (isShoppingListDone(idx)) return completedLockedCardHTML(idx, set.name);
        const isCurrent = idx === currentListIdx;
        const score = appData.shoppingListScores[idx];
        return `
          <button onclick="startShoppingRound(${idx})" class="p-3 rounded-xl border-2 text-sm text-left transition-colors ${isCurrent ? 'bg-sageLight border-sage' : 'bg-cream border-softBorder hover:border-sage'}">
            <div class="font-semibold text-navy flex items-center justify-between gap-2">
              <span>${idx + 1}. ${set.name}</span>
              ${score ? '<span class="text-sage">✓</span>' : ''}
            </div>
            <div class="text-navy/70 mt-1">${score ? `Best: ${score} pts` : 'Not played yet'}</div>
          </button>
        `;
      }).join('');
    }

    // ---------------------------------------------------------
    // 5. EXERCISE 3: NUMBER SEQUENCE FOCUS
    // ---------------------------------------------------------
    let numState = {
      mode: 'forward',
      length: 3,
      sequence: [],
      userInput: '',
      showing: false
    };

    function setNumberMode(mode) {
      numState.mode = mode;
      updateNumberUI();
    }

    function updateNumberUI() {
      ['forward', 'reverse'].forEach(m => {
        const btn = document.getElementById(`num-mode-${m}`);
        if (m === numState.mode) {
          btn.className = 'px-4 py-2 rounded-xl font-bold text-sm transition-all bg-tealDeep text-white shadow-sm';
        } else {
          btn.className = 'px-4 py-2 rounded-xl font-semibold text-sm transition-all text-navy/75 hover:bg-white';
        }
      });

      document.getElementById('num-length-display').textContent = `${numState.length} digits`;
      document.getElementById('num-best-display').textContent = `${appData.bestNumberSpan} digits`;
      document.getElementById('num-mode-hint').textContent =
        numState.mode === 'forward' ? 'Enter in forward order' : 'Enter in reverse order';
      const roundBadge = document.getElementById('num-round-badge');
      if (roundBadge) {
        roundBadge.textContent = `Fresh Sequence • Round ${appData.rotation.numberRound || 1}`;
      }
      const levelBadge = document.getElementById('num-level-badge');
      if (levelBadge) {
        levelBadge.textContent = levelBadgeText('numbers', appData.numberMaxLevelClears);
      }
    }

    function playNumberSequence() {
      numState.showing = true;
      numState.userInput = '';

      document.getElementById('num-start-area').classList.add('hidden');
      document.getElementById('num-input-area').classList.add('hidden');
      document.getElementById('num-feedback').classList.add('hidden');
      document.getElementById('num-status').textContent = 'Watch closely...';
      document.getElementById('num-big-display').textContent = '•';

      let i = 0;
      const showNext = () => {
        if (i < numState.sequence.length) {
          document.getElementById('num-big-display').textContent = numState.sequence[i];
          i += 1;
          setTimeout(() => {
            document.getElementById('num-big-display').textContent = '';
            setTimeout(showNext, 350);
          }, 900);
        } else {
          numState.showing = false;
          document.getElementById('num-status').textContent =
            numState.mode === 'forward'
              ? 'Tap the digits in the SAME order:'
              : 'Tap the digits in REVERSE order:';
          document.getElementById('num-big-display').textContent = '?';
          document.getElementById('num-user-entry').textContent = '_';
          document.getElementById('num-input-area').classList.remove('hidden');
        }
      };

      setTimeout(showNext, 600);
    }

    function startNumberRound() {
      if (numState.showing) return;
      // Generate a fresh random sequence avoiding the exact previous sequence
      let newSeq = '';
      let attempts = 0;
      do {
        numState.sequence = Array.from({ length: numState.length }, () => Math.floor(Math.random() * 9) + 1);
        newSeq = numState.sequence.join('');
        attempts += 1;
      } while (newSeq === appData.rotation.lastNumberSeq && attempts < 10);
      appData.rotation.lastNumberSeq = newSeq;
      saveData();

      playNumberSequence();
    }

    function retryNumberRound() {
      if (numState.showing) return;
      playNumberSequence();
    }

    function tapNumberKey(digit) {
      if (numState.userInput.length >= 9) return;
      numState.userInput += digit;
      document.getElementById('num-user-entry').textContent = numState.userInput || '_';
    }

    function clearNumberEntry() {
      numState.userInput = '';
      document.getElementById('num-user-entry').textContent = '_';
    }

    function backspaceNumberEntry() {
      numState.userInput = numState.userInput.slice(0, -1);
      document.getElementById('num-user-entry').textContent = numState.userInput || '_';
    }

    function checkNumberSequence() {
      const expected = numState.mode === 'forward'
        ? numState.sequence.join('')
        : [...numState.sequence].reverse().join('');

      document.getElementById('num-input-area').classList.add('hidden');
      const fb = document.getElementById('num-feedback');
      const title = document.getElementById('num-feedback-title');
      const text = document.getElementById('num-feedback-text');
      const retryBtn = document.getElementById('num-retry-btn');
      fb.classList.remove('hidden');
      trackAttempt('numbers');

      if (numState.userInput === expected) {
        const modeBonus = numState.mode === 'reverse' ? 15 : 0;
        const pts = (numState.length * 5) + modeBonus;
        addPoints('numbers', pts);
        fb.className = 'rounded-2xl p-5 text-center space-y-2 border-2 bg-sageLight border-sage/40';
        title.textContent = 'Spot On! 🎉';
        text.textContent = `You entered ${expected} correctly and earned +${pts} points! ⭐ Let's gently try one more digit!`;
        retryBtn.classList.add('hidden');
        if (numState.length > appData.bestNumberSpan) {
          appData.bestNumberSpan = numState.length;
        }

        const NUMBER_LEVEL1_MAX = 4;
        const NUMBER_LEVEL2_MAX = 6;
        if (appData.exerciseLevel.numbers < 2 && numState.length === NUMBER_LEVEL1_MAX) {
          appData.numberMaxLevelClears = (appData.numberMaxLevelClears || 0) + 1;
          if (appData.numberMaxLevelClears >= 3) {
            appData.exerciseLevel.numbers = 2;
            showLevelUpToast('🎉 Level 2 Unlocked — Number Sequence Focus! Longer sequences unlocked.');
          }
        }
        const numberLevelCap = appData.exerciseLevel.numbers >= 2 ? NUMBER_LEVEL2_MAX : NUMBER_LEVEL1_MAX;
        numState.length = Math.min(numberLevelCap, numState.length + 1);
        appData.rotation.numberRound = (appData.rotation.numberRound || 1) + 1;
        recordExerciseCompletion('numbers');
      } else {
        fb.className = 'rounded-2xl p-5 text-center space-y-2 border-2 bg-amberLight border-amberWarm/40';
        title.textContent = 'Not Quite — Good Effort! 🌱';
        text.textContent = `You entered ${numState.userInput || '(nothing)'}, but the sequence was ${expected}. No worries — you can try this exact sequence again, or move on to a fresh one.`;
        retryBtn.classList.remove('hidden');
        numState.length = Math.max(3, numState.length - 1);
        appData.rotation.numberRound = (appData.rotation.numberRound || 1) + 1;
        saveData();
      }

      updateNumberUI();
    }

    // ---------------------------------------------------------
    // 5b. EXERCISE 6: PATTERN & SHAPE REPEAT
    // ---------------------------------------------------------
    const PATTERN_SHAPES = [
      { id: 'circle', icon: '🔴' },
      { id: 'square', icon: '🟦' },
      { id: 'triangle', icon: '🔺' },
      { id: 'star', icon: '⭐' },
      { id: 'green', icon: '🟢' },
      { id: 'purple', icon: '🟣' },
    ];

    let patternState = {
      length: 3,
      sequence: [],
      userInput: [],
      showing: false
    };

    function shapeIcon(id) {
      const found = PATTERN_SHAPES.find(s => s.id === id);
      return found ? found.icon : '';
    }

    function updatePatternUI() {
      document.getElementById('pattern-length-display').textContent = `${patternState.length} shapes`;
      document.getElementById('pattern-best-display').textContent = `${appData.bestPatternSpan} shapes`;
      const roundBadge = document.getElementById('pattern-round-badge');
      if (roundBadge) {
        roundBadge.textContent = `Fresh Pattern • Round ${appData.rotation.patternRound || 1}`;
      }
      const levelBadge = document.getElementById('pattern-level-badge');
      if (levelBadge) {
        levelBadge.textContent = levelBadgeText('patterns', appData.patternMaxLevelClears);
      }
    }

    function playPatternSequence() {
      patternState.showing = true;
      patternState.userInput = [];

      document.getElementById('pattern-start-area').classList.add('hidden');
      document.getElementById('pattern-input-area').classList.add('hidden');
      document.getElementById('pattern-feedback').classList.add('hidden');
      document.getElementById('pattern-status').textContent = 'Watch closely...';
      document.getElementById('pattern-big-display').textContent = '•';

      let i = 0;
      const showNext = () => {
        if (i < patternState.sequence.length) {
          document.getElementById('pattern-big-display').textContent = shapeIcon(patternState.sequence[i]);
          i += 1;
          setTimeout(() => {
            document.getElementById('pattern-big-display').textContent = '';
            setTimeout(showNext, 350);
          }, 900);
        } else {
          patternState.showing = false;
          document.getElementById('pattern-status').textContent = 'Tap the shapes in the SAME order:';
          document.getElementById('pattern-big-display').textContent = '?';
          document.getElementById('pattern-user-entry').textContent = '_';
          document.getElementById('pattern-input-area').classList.remove('hidden');
        }
      };

      setTimeout(showNext, 600);
    }

    function startPatternRound() {
      if (patternState.showing) return;

      let newSeq = '';
      let attempts = 0;
      do {
        patternState.sequence = Array.from(
          { length: patternState.length },
          () => PATTERN_SHAPES[Math.floor(Math.random() * PATTERN_SHAPES.length)].id
        );
        newSeq = patternState.sequence.join(',');
        attempts += 1;
      } while (newSeq === appData.rotation.lastPatternSeq && attempts < 10);
      appData.rotation.lastPatternSeq = newSeq;
      saveData();

      playPatternSequence();
    }

    function retryPatternRound() {
      if (patternState.showing) return;
      playPatternSequence();
    }

    function renderPatternEntry() {
      const entryEl = document.getElementById('pattern-user-entry');
      entryEl.textContent = patternState.userInput.length
        ? patternState.userInput.map(shapeIcon).join(' ')
        : '_';
    }

    function tapPatternKey(shapeId) {
      if (patternState.userInput.length >= 9) return;
      patternState.userInput.push(shapeId);
      renderPatternEntry();
    }

    function clearPatternEntry() {
      patternState.userInput = [];
      renderPatternEntry();
    }

    function backspacePatternEntry() {
      patternState.userInput.pop();
      renderPatternEntry();
    }

    function checkPatternSequence() {
      document.getElementById('pattern-input-area').classList.add('hidden');
      const fb = document.getElementById('pattern-feedback');
      const title = document.getElementById('pattern-feedback-title');
      const text = document.getElementById('pattern-feedback-text');
      const retryBtn = document.getElementById('pattern-retry-btn');
      fb.classList.remove('hidden');
      trackAttempt('patterns');

      const isCorrect = patternState.userInput.length === patternState.sequence.length &&
        patternState.userInput.every((val, idx) => val === patternState.sequence[idx]);

      if (isCorrect) {
        const pts = patternState.length * 5;
        addPoints('patterns', pts);
        fb.className = 'rounded-2xl p-5 text-center space-y-2 border-2 bg-sageLight border-sage/40';
        title.textContent = 'Spot On! 🎉';
        text.textContent = `You matched the pattern of ${patternState.length} shapes correctly and earned +${pts} points! ⭐ Let's gently try one more shape!`;
        retryBtn.classList.add('hidden');
        if (patternState.length > appData.bestPatternSpan) {
          appData.bestPatternSpan = patternState.length;
        }

        const PATTERN_LEVEL1_MAX = 8;
        const PATTERN_LEVEL2_MAX = 10;
        if (appData.exerciseLevel.patterns < 2 && patternState.length === PATTERN_LEVEL1_MAX) {
          appData.patternMaxLevelClears = (appData.patternMaxLevelClears || 0) + 1;
          if (appData.patternMaxLevelClears >= 3) {
            appData.exerciseLevel.patterns = 2;
            showLevelUpToast('🎉 Level 2 Unlocked — Pattern & Shape Repeat! Longer patterns unlocked.');
          }
        }
        const patternLevelCap = appData.exerciseLevel.patterns >= 2 ? PATTERN_LEVEL2_MAX : PATTERN_LEVEL1_MAX;
        patternState.length = Math.min(patternLevelCap, patternState.length + 1);
        appData.rotation.patternRound = (appData.rotation.patternRound || 1) + 1;
        recordExerciseCompletion('patterns');
      } else {
        const yourAnswer = patternState.userInput.length ? patternState.userInput.map(shapeIcon).join(' ') : '(nothing)';
        fb.className = 'rounded-2xl p-5 text-center space-y-2 border-2 bg-amberLight border-amberWarm/40';
        title.textContent = 'Not Quite — Good Effort! 🌱';
        text.textContent = `You tapped ${yourAnswer}, but the pattern was ${patternState.sequence.map(shapeIcon).join(' ')}. No worries — you can try this exact pattern again, or move on to a fresh one.`;
        retryBtn.classList.remove('hidden');
        patternState.length = Math.max(3, patternState.length - 1);
        appData.rotation.patternRound = (appData.rotation.patternRound || 1) + 1;
        saveData();
      }

      updatePatternUI();
    }

    // ---------------------------------------------------------
    // 5c. EXERCISE 7: SUDOKU (Level 1: 5×5, Level 2: 10×10 with 2×5 boxes)
    // ---------------------------------------------------------
    const SUDOKU_LEVEL1_N = 5;
    const SUDOKU_LEVEL2_N = 10;
    const SUDOKU_LEVEL2_BOX_ROWS = 2;
    const SUDOKU_LEVEL2_BOX_COLS = 5;
    const SUDOKU_LEVEL1_BLANKS = 8;
    const SUDOKU_LEVEL2_BLANKS = 35;
    const SUDOKU_UNLOCK_THRESHOLD = 3;

    let sudokuState = {
      initialized: false,
      gridSize: SUDOKU_LEVEL1_N,
      boxRows: null,
      boxCols: null,
      solution: [],
      puzzle: [],
      given: [],
      selectedRow: null,
      selectedCol: null,
      totalBlanks: 0,
      solved: false,
    };

    function sudokuBasePattern(r, c, n, boxRows, boxCols) {
      return (boxCols * (r % boxRows) + Math.floor(r / boxRows) + c) % n;
    }

    // Level 2 (10×10, 2×5 boxes): standard band/stack shuffle technique,
    // randomizing a valid base grid while preserving row/column/box constraints.
    function generateBoxedSudokuGrid(n, boxRows, boxCols) {
      const bandCount = n / boxRows;
      const stackCount = n / boxCols;

      const bandOrder = shuffleArray(Array.from({ length: bandCount }, (_, i) => i));
      const rowPerm = [];
      bandOrder.forEach(band => {
        shuffleArray(Array.from({ length: boxRows }, (_, i) => i)).forEach(within => rowPerm.push(band * boxRows + within));
      });

      const stackOrder = shuffleArray(Array.from({ length: stackCount }, (_, i) => i));
      const colPerm = [];
      stackOrder.forEach(stack => {
        shuffleArray(Array.from({ length: boxCols }, (_, i) => i)).forEach(within => colPerm.push(stack * boxCols + within));
      });

      const digitPerm = shuffleArray(Array.from({ length: n }, (_, i) => i));

      const grid = [];
      for (let r = 0; r < n; r++) {
        const row = [];
        for (let c = 0; c < n; c++) {
          row.push(digitPerm[sudokuBasePattern(rowPerm[r], colPerm[c], n, boxRows, boxCols)] + 1);
        }
        grid.push(row);
      }
      return grid;
    }

    // Level 1 (5×5): 5 has no equal rectangular box factors, so this is a
    // plain Latin square puzzle — every row and column has 1-5 once, no
    // separate "box" constraint. Still a real, valid "fill the grid" puzzle.
    function generateLatinSquareGrid(n) {
      const rowPerm = shuffleArray(Array.from({ length: n }, (_, i) => i));
      const colPerm = shuffleArray(Array.from({ length: n }, (_, i) => i));
      const digitPerm = shuffleArray(Array.from({ length: n }, (_, i) => i));

      const grid = [];
      for (let r = 0; r < n; r++) {
        const row = [];
        for (let c = 0; c < n; c++) {
          row.push(digitPerm[(rowPerm[r] + colPerm[c]) % n] + 1);
        }
        grid.push(row);
      }
      return grid;
    }

    function renderSudokuNumberPad() {
      const pad = document.getElementById('sudoku-number-pad');
      if (!pad) return;
      const n = sudokuState.gridSize;
      let html = '';
      for (let i = 1; i <= n; i++) {
        html += `<button onclick="fillSudokuSelectedCell(${i})" class="py-2 rounded-xl bg-white border-2 border-softBorder text-base font-bold text-navy hover:bg-cream active:scale-95 transition">${i}</button>`;
      }
      pad.innerHTML = html;
    }

    function startSudokuPuzzle() {
      sudokuState.initialized = true;
      sudokuState.solved = false;
      sudokuState.selectedRow = null;
      sudokuState.selectedCol = null;

      const isLevel2 = appData.exerciseLevel.sudoku >= 2;
      if (isLevel2) {
        sudokuState.gridSize = SUDOKU_LEVEL2_N;
        sudokuState.boxRows = SUDOKU_LEVEL2_BOX_ROWS;
        sudokuState.boxCols = SUDOKU_LEVEL2_BOX_COLS;
        sudokuState.solution = generateBoxedSudokuGrid(SUDOKU_LEVEL2_N, SUDOKU_LEVEL2_BOX_ROWS, SUDOKU_LEVEL2_BOX_COLS);
      } else {
        sudokuState.gridSize = SUDOKU_LEVEL1_N;
        sudokuState.boxRows = null;
        sudokuState.boxCols = null;
        sudokuState.solution = generateLatinSquareGrid(SUDOKU_LEVEL1_N);
      }

      const n = sudokuState.gridSize;
      sudokuState.puzzle = sudokuState.solution.map(row => row.slice());
      sudokuState.given = Array.from({ length: n }, () => Array(n).fill(true));

      // Punch out a fixed number of random blank cells for the player to fill in
      const blankCount = isLevel2 ? SUDOKU_LEVEL2_BLANKS : SUDOKU_LEVEL1_BLANKS;
      const allCells = [];
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) allCells.push([r, c]);
      }
      const blanks = shuffleArray(allCells).slice(0, blankCount);
      blanks.forEach(([r, c]) => {
        sudokuState.puzzle[r][c] = 0;
        sudokuState.given[r][c] = false;
      });
      sudokuState.totalBlanks = blanks.length;

      renderSudokuNumberPad();
      document.getElementById('sudoku-feedback').classList.add('hidden');
      document.getElementById('sudoku-status').textContent = 'Tap an empty box, then tap a number';
      document.getElementById('sudoku-best-score').textContent = appData.bestSudokuScore || 0;
      const levelBadge = document.getElementById('sudoku-level-badge');
      if (levelBadge) {
        levelBadge.textContent = levelBadgeText('sudoku', appData.bestSudokuSolved);
      }
      renderSudokuBoard();
      updateSudokuFilledCount();
    }

    function selectSudokuCell(row, col) {
      if (sudokuState.given[row][col] || sudokuState.solved) return;
      sudokuState.selectedRow = row;
      sudokuState.selectedCol = col;
      renderSudokuBoard();
    }

    function fillSudokuSelectedCell(value) {
      const { selectedRow, selectedCol } = sudokuState;
      if (selectedRow === null || selectedCol === null || sudokuState.solved) return;
      sudokuState.puzzle[selectedRow][selectedCol] = value;
      renderSudokuBoard();
      updateSudokuFilledCount();
    }

    function clearSudokuSelectedCell() {
      const { selectedRow, selectedCol } = sudokuState;
      if (selectedRow === null || selectedCol === null || sudokuState.solved) return;
      sudokuState.puzzle[selectedRow][selectedCol] = 0;
      renderSudokuBoard();
      updateSudokuFilledCount();
    }

    function updateSudokuFilledCount() {
      const n = sudokuState.gridSize;
      let filled = 0;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (!sudokuState.given[r][c] && sudokuState.puzzle[r][c]) filled += 1;
        }
      }
      document.getElementById('sudoku-filled-count').textContent = `${filled} / ${sudokuState.totalBlanks}`;
    }

    function renderSudokuBoard() {
      const boardEl = document.getElementById('sudoku-board');
      if (!boardEl) return;
      const n = sudokuState.gridSize;
      const boxRows = sudokuState.boxRows;
      const boxCols = sudokuState.boxCols;

      boardEl.style.gridTemplateColumns = `repeat(${n}, 1fr)`;

      let html = '';
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const value = sudokuState.puzzle[r][c];
          const isGiven = sudokuState.given[r][c];
          const isSelected = r === sudokuState.selectedRow && c === sudokuState.selectedCol;

          let colorClasses = isGiven ? 'bg-creamDark text-navy' : 'bg-white text-tealDeep';
          if (isSelected) colorClasses = 'bg-sageLight text-navy';

          let borderClasses = '';
          if (boxRows && boxCols) {
            const vBorder = (c + 1) % boxCols === 0 && c !== n - 1 ? 'border-r-2 border-navy' : '';
            const hBorder = (r + 1) % boxRows === 0 && r !== n - 1 ? 'border-b-2 border-navy' : '';
            borderClasses = `${vBorder} ${hBorder}`;
          }

          const fontSizeClass = n > 8 ? 'text-xs' : 'text-sm sm:text-base';
          html += `<div class="sudoku-cell ${fontSizeClass} ${colorClasses} ${borderClasses}" onclick="selectSudokuCell(${r}, ${c})">${value || ''}</div>`;
        }
      }
      boardEl.innerHTML = html;
    }

    function checkSudokuAnswers() {
      trackAttempt('sudoku');
      const n = sudokuState.gridSize;

      let correctCount = 0;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (sudokuState.given[r][c]) continue;
          if (sudokuState.puzzle[r][c] === sudokuState.solution[r][c]) correctCount += 1;
        }
      }

      const allCorrect = correctCount === sudokuState.totalBlanks;
      const bonus = allCorrect ? 30 : 0;
      const ptsEarned = (correctCount * 8) + bonus;
      addPoints('sudoku', ptsEarned, 'bestSudokuScore', ptsEarned);
      recordExerciseCompletion('sudoku');

      // Highlight correct vs incorrect non-given cells
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (sudokuState.given[r][c] || !sudokuState.puzzle[r][c]) continue;
          const isRight = sudokuState.puzzle[r][c] === sudokuState.solution[r][c];
          const cellIndex = r * n + c;
          const cellEl = document.getElementById('sudoku-board').children[cellIndex];
          if (cellEl) {
            cellEl.classList.remove('bg-white', 'bg-sageLight', 'bg-creamDark');
            cellEl.classList.add(isRight ? 'bg-sageLight' : 'bg-amberLight');
          }
        }
      }

      const statusEl = document.getElementById('sudoku-status');
      const fb = document.getElementById('sudoku-feedback');
      const title = document.getElementById('sudoku-feedback-title');
      const text = document.getElementById('sudoku-feedback-text');

      if (allCorrect) {
        sudokuState.solved = true;
        appData.bestSudokuSolved = (appData.bestSudokuSolved || 0) + 1;

        if (appData.exerciseLevel.sudoku < 2 && appData.bestSudokuSolved >= SUDOKU_UNLOCK_THRESHOLD) {
          appData.exerciseLevel.sudoku = 2;
          showLevelUpToast('🎉 Level 2 Unlocked — Sudoku! Now playing 10×10 puzzles.');
        }
        saveData();
        const levelBadge = document.getElementById('sudoku-level-badge');
        if (levelBadge) {
          levelBadge.textContent = levelBadgeText('sudoku', appData.bestSudokuSolved);
        }
        statusEl.textContent = 'Solved! 🎉';
        fb.className = 'rounded-2xl p-6 text-center space-y-3 border-2 bg-sageLight border-sage/40';
        title.textContent = 'Beautifully Solved! 🎉';
        text.textContent = `Every box is correct! You earned +${ptsEarned} points (including a +${bonus} perfect bonus). Ready for a fresh puzzle?`;
        fb.classList.remove('hidden');
      } else {
        const missed = sudokuState.totalBlanks - correctCount;
        statusEl.textContent = `${missed} box${missed === 1 ? '' : 'es'} still need fixing`;
        fb.className = 'rounded-2xl p-6 text-center space-y-3 border-2 bg-amberLight border-amberWarm/40';
        title.textContent = 'Good Effort — Keep Going! 🌱';
        text.textContent = `You got ${correctCount} out of ${sudokuState.totalBlanks} boxes right, earning +${ptsEarned} points. The boxes marked in amber need another look — no rush, fix them and check again.`;
        fb.classList.remove('hidden');
      }

      updateSudokuFilledCount();
    }

    // ---------------------------------------------------------
    // 6. EXERCISE 4: WORD ASSOCIATION / UNSCRAMBLER (Rotating Sets)
    // ---------------------------------------------------------
    const DEFAULT_WORD_SETS = [
      {
        name: 'Home & Morning',
        active: true,
        level: 1,
        words: [
          { word: 'COFFEE', hint: 'A warm drink you brew in the morning.' },
          { word: 'GARDEN', hint: 'An outdoor space where flowers and vegetables grow.' },
          { word: 'WINDOW', hint: 'You look through it to see outside.' },
          { word: 'TEACUP', hint: 'Used for sipping warm herbal tea.' },
          { word: 'MORNING', hint: 'The early part of the day after sunrise.' },
        ]
      },
      {
        name: 'Kitchen & Market',
        active: true,
        level: 1,
        words: [
          { word: 'MARKET', hint: 'A place to buy fresh fruits and groceries.' },
          { word: 'KITCHEN', hint: 'The room where meals are prepared.' },
          { word: 'GINGER', hint: 'A fragrant root often added to warm tea.' },
          { word: 'BUTTER', hint: 'Smooth yellow spread made from cream.' },
          { word: 'BASKET', hint: 'Used to carry vegetables or fruits home.' },
        ]
      },
      {
        name: 'Comfort & Family',
        active: true,
        level: 1,
        words: [
          { word: 'PILLOW', hint: 'You rest your head on it at night.' },
          { word: 'LETTER', hint: 'You write it and put it in an envelope.' },
          { word: 'FAMILY', hint: 'People you love and share memories with.' },
          { word: 'BLANKET', hint: 'Keeps you cozy and warm while sleeping.' },
          { word: 'CANDLE', hint: 'Gives a soft, warm glow in the evening.' },
        ]
      },
      {
        name: 'Nature & Outdoors',
        active: true,
        level: 1,
        words: [
          { word: 'SUNSET', hint: 'When the sky turns warm orange in the evening.' },
          { word: 'BREEZE', hint: 'A gentle, refreshing flow of wind.' },
          { word: 'FLOWER', hint: 'Colorful bloom that grows in a garden.' },
          { word: 'TEMPLE', hint: 'A peaceful place of prayer and reflection.' },
          { word: 'RIVER', hint: 'A long flowing stream of fresh water.' },
        ]
      },
      {
        name: 'Seasons & Weather',
        active: true,
        level: 1,
        words: [
          { word: 'SUMMER', hint: 'The hottest season of the year.' },
          { word: 'WINTER', hint: 'The coldest season, when you wear warm clothes.' },
          { word: 'RAINBOW', hint: 'A colorful arc that appears in the sky after rain.' },
          { word: 'CLOUD', hint: 'A soft white shape floating in the sky.' },
          { word: 'THUNDER', hint: 'The loud rumbling sound during a storm.' },
        ]
      },
      {
        name: 'Body & Health',
        active: true,
        level: 1,
        words: [
          { word: 'DOCTOR', hint: 'A person who helps you when you are unwell.' },
          { word: 'MEDICINE', hint: 'You take this to feel better when sick.' },
          { word: 'EXERCISE', hint: 'Moving your body to stay healthy.' },
          { word: 'SLEEP', hint: 'Resting at night to feel fresh again.' },
          { word: 'WATER', hint: 'You should drink plenty of this every day.' },
        ]
      },
      {
        name: 'Festivals & Celebration',
        active: true,
        level: 1,
        words: [
          { word: 'DIWALI', hint: 'The festival of lights.' },
          { word: 'SWEETS', hint: 'Delicious treats shared during festivals.' },
          { word: 'LANTERN', hint: 'A light hung up during celebrations.' },
          { word: 'MUSIC', hint: 'Pleasant sounds that make you want to dance.' },
          { word: 'DANCE', hint: 'Moving your body joyfully to music.' },
        ]
      },
      {
        name: 'Everyday Objects',
        active: true,
        level: 1,
        words: [
          { word: 'MIRROR', hint: 'You look into this to see your reflection.' },
          { word: 'UMBRELLA', hint: 'Keeps you dry when it rains.' },
          { word: 'WALLET', hint: 'Used to carry money and cards.' },
          { word: 'CALENDAR', hint: 'Shows the days, months, and dates.' },
          { word: 'TELEPHONE', hint: 'Used to talk to someone far away.' },
        ]
      },
      {
        name: 'Challenging Words A',
        active: true,
        level: 2,
        words: [
          { word: 'BEAUTIFUL', hint: 'Having qualities that are very pleasing to look at.' },
          { word: 'NEIGHBOR', hint: 'A person who lives next door or nearby.' },
          { word: 'GRANDCHILDREN', hint: "The children of your son or daughter." },
          { word: 'AFTERNOON', hint: 'The part of the day between noon and evening.' },
          { word: 'CELEBRATION', hint: 'A special event held to mark a happy occasion.' },
        ]
      },
      {
        name: 'Challenging Words B',
        active: true,
        level: 2,
        words: [
          { word: 'MEDICATION', hint: 'A substance used to treat or prevent illness.' },
          { word: 'APPOINTMENT', hint: 'A fixed time arranged to meet someone.' },
          { word: 'VEGETABLE', hint: 'A plant food such as carrots or spinach eaten with a meal.' },
          { word: 'RELAXATION', hint: 'A state of being free from tension and worry.' },
          { word: 'CONVERSATION', hint: 'A friendly talk between two or more people.' },
        ]
      }
    ];
    let WORD_SETS = DEFAULT_WORD_SETS;

    let wordState = {
      initialized: false,
      scrambled: '',
      answerRevealed: false,
      solvedCurrent: false
    };

    function getCurrentWordEntry() {
      const setIdx = (appData.rotation.wordSetIndex || 0) % WORD_SETS.length;
      const currentSet = WORD_SETS[setIdx];
      const wordIdx = (appData.rotation.wordInSetIndex || 0) % currentSet.words.length;
      return { setIdx, currentSet, wordIdx, entry: currentSet.words[wordIdx] };
    }

    function scrambleWord(word) {
      let arr = word.split('');
      for (let attempt = 0; attempt < 10; attempt++) {
        arr = shuffleArray(arr);
        if (arr.join('') !== word) break;
      }
      return arr.join('');
    }

    function loadCurrentWord() {
      wordState.initialized = true;
      wordState.answerRevealed = false;
      wordState.solvedCurrent = false;

      appData.rotation.wordSetIndex = resolveActiveIndex(WORD_SETS, appData.rotation.wordSetIndex || 0, appData.exerciseLevel.words, isWordSetDone);
      saveData();

      const { setIdx, currentSet, wordIdx, entry } = getCurrentWordEntry();
      wordState.scrambled = scrambleWord(entry.word);

      const badge = document.getElementById('word-set-badge');
      if (badge) {
        badge.textContent = `Set ${setIdx + 1} of ${WORD_SETS.length} (${currentSet.name}) • Word ${wordIdx + 1} of ${currentSet.words.length}`;
      }

      const tilesEl = document.getElementById('word-tiles');
      tilesEl.innerHTML = '';
      wordState.scrambled.split('').forEach(letter => {
        const span = document.createElement('span');
        span.className = 'w-12 h-14 sm:w-14 sm:h-16 rounded-2xl bg-white border-2 border-navy/20 shadow-sm flex items-center justify-center font-serif text-2xl sm:text-3xl font-bold text-navy';
        span.textContent = letter;
        tilesEl.appendChild(span);
      });

      document.getElementById('word-input').value = '';
      document.getElementById('word-hint-box').classList.add('hidden');
      document.getElementById('word-feedback').classList.add('hidden');
      document.getElementById('word-hint-text').textContent = entry.hint;

      renderWordSetScores();
    }

    function renderWordSetScores() {
      const container = document.getElementById('word-set-scores');
      if (!container) return;
      const { setIdx: currentSetIdx } = getCurrentWordEntry();

      container.innerHTML = WORD_SETS.map((set, idx) => {
        if (set.active === false) return '';
        if (isItemLocked(set, appData.exerciseLevel.words)) return lockedContentCardHTML(idx, set.name);
        if (isWordSetDone(idx)) return completedLockedCardHTML(idx, set.name);
        const isCurrent = idx === currentSetIdx;
        const score = appData.wordSetScores[idx] || 0;
        return `
          <button onclick="jumpToWordSet(${idx})" class="p-3 rounded-xl border-2 text-sm text-left transition-colors ${isCurrent ? 'bg-sageLight border-sage' : 'bg-cream border-softBorder hover:border-sage'}">
            <div class="font-semibold text-navy flex items-center justify-between gap-2">
              <span>${idx + 1}. ${set.name}</span>
              ${score ? '<span class="text-sage">✓</span>' : ''}
            </div>
            <div class="text-navy/70 mt-1">${score ? `${score} pts earned` : 'Not played yet'}</div>
          </button>
        `;
      }).join('');
    }

    function revealWordHint() {
      document.getElementById('word-hint-box').classList.remove('hidden');
    }

    function showWordAnswer() {
      const { entry } = getCurrentWordEntry();
      wordState.answerRevealed = true;
      document.getElementById('word-input').value = entry.word;
      const fb = document.getElementById('word-feedback');
      const txt = document.getElementById('word-feedback-text');
      fb.className = 'rounded-2xl p-4 border-2 max-w-md mx-auto bg-amberLight border-amberWarm/40 text-navy';
      txt.textContent = `The word is ${entry.word}. Try the next one whenever you're ready!`;
      fb.classList.remove('hidden');
    }

    function checkWordAnswer() {
      const { entry } = getCurrentWordEntry();
      const guess = document.getElementById('word-input').value.trim().toUpperCase();
      const fb = document.getElementById('word-feedback');
      const txt = document.getElementById('word-feedback-text');
      fb.classList.remove('hidden');

      if (!guess) {
        fb.className = 'rounded-2xl p-4 border-2 max-w-md mx-auto bg-creamDark border-softBorder text-navy';
        txt.textContent = 'Type a word first, or tap "Reveal Hint" for help.';
        return;
      }

      if (guess === entry.word) {
        if (!wordState.solvedCurrent) {
          wordState.solvedCurrent = true;
          const pts = wordState.answerRevealed ? 10 : 25;
          addPoints('words', pts, 'bestWordScore', pts);
          appData.wordsSolvedToday += 1;
          const { setIdx: solvedSetIdx } = getCurrentWordEntry();
          appData.wordSetScores[solvedSetIdx] = (appData.wordSetScores[solvedSetIdx] || 0) + pts;
          saveData();
          recordExerciseCompletion('words');
          renderWordSetScores();
          fb.className = 'rounded-2xl p-4 border-2 max-w-md mx-auto bg-sageLight border-sage/40 text-navy';
          txt.textContent = `Wonderful! "${entry.word}" is correct! (+${pts} points ⭐)`;

          const leveledUp = maybeUnlockLevel2('words', WORD_SETS, idx => !!appData.wordSetScores[idx]);
          if (leveledUp) showLevelUpToast('🎉 Level 2 Unlocked — Word Association! New word sets added.');
        } else {
          fb.className = 'rounded-2xl p-4 border-2 max-w-md mx-auto bg-sageLight border-sage/40 text-navy';
          txt.textContent = `You already solved "${entry.word}"! Tap "Next Word →" for a new one.`;
        }
      } else {
        fb.className = 'rounded-2xl p-4 border-2 max-w-md mx-auto bg-amberLight border-amberWarm/40 text-navy';
        txt.textContent = `"${guess}" isn't correct — good effort! Try again, or tap "Reveal Hint" for a gentle clue.`;
      }
    }

    function nextWord() {
      trackAttempt('words');
      const setIdx = (appData.rotation.wordSetIndex || 0) % WORD_SETS.length;
      const currentSet = WORD_SETS[setIdx];
      let nextWordIdx = (appData.rotation.wordInSetIndex || 0) + 1;
      if (nextWordIdx >= currentSet.words.length) {
        appData.rotation.wordSetIndex = getNextActiveIndex(WORD_SETS, setIdx, appData.exerciseLevel.words, isWordSetDone);
        appData.rotation.wordInSetIndex = 0;
      } else {
        appData.rotation.wordInSetIndex = nextWordIdx;
      }
      saveData();
      loadCurrentWord();
    }

    function jumpToWordSet(setIdx) {
      appData.rotation.wordSetIndex = setIdx;
      appData.rotation.wordInSetIndex = 0;
      saveData();
      loadCurrentWord();
    }

    // ---------------------------------------------------------
    // 7. EXERCISE 5: HINDI COMPREHENSION (हिंदी पठन)
    // ---------------------------------------------------------
    const DEFAULT_HINDI_STORIES = [
      {
        title: 'सुबह की सैर (Morning Walk)',
        active: false, // superseded by newer stories below
        level: 1,
        text: 'रमेश जी हर सुबह छह बजे पास के बगीचे में सैर करने जाते हैं। वहाँ ठंडी हवा चलती है और चिड़ियों की मीठी आवाज़ सुनाई देती है। वे अपने पुराने दोस्तों के साथ कुछ देर हँसी-मज़ाक करते हैं और फिर घर लौटकर अदरक वाली गरम चाय पीते हैं। इससे उनका पूरा दिन ताज़गी और खुशी से भरा रहता है।',
        questions: [
          {
            q: 'रमेश जी सुबह कितने बजे सैर करने जाते हैं?',
            options: ['पाँच बजे', 'छह बजे', 'आठ बजे', 'सात बजे'],
            answer: 1
          },
          {
            q: 'बगीचे में उन्हें किसकी मीठी आवाज़ सुनाई देती है?',
            options: ['गाड़ियों की', 'चिड़ियों की', 'टीवी की', 'घड़ी की'],
            answer: 1
          },
          {
            q: 'घर लौटकर वे कौन-सी चाय पीते हैं?',
            options: ['काली चाय', 'ठंडी चाय', 'अदरक वाली गरम चाय', 'नींबू पानी'],
            answer: 2
          }
        ]
      },
      {
        title: 'सावन की पहली बारिश (First Monsoon Rain)',
        active: false, // superseded by newer stories below
        level: 1,
        text: 'गर्मी के कई दिनों बाद आज दोपहर आसमान में काले बादल छा गए। कुछ ही देर में रिमझिम बारिश शुरू हो गई और मिट्टी की सोंधी खुशबू पूरे आँगन में फैल गई। सुनीता जी ने रसोई में गरमा-गरम पकौड़े बनाए और पूरा परिवार बरामदे में बैठकर बारिश का आनंद लेने लगा।',
        questions: [
          {
            q: 'आसमान में कैसे बादल छा गए?',
            options: ['सफ़ेद बादल', 'काले बादल', 'लाल बादल', 'पीले बादल'],
            answer: 1
          },
          {
            q: 'बारिश शुरू होने पर आँगन में कैसी खुशबू फैल गई?',
            options: ['फूलों की', 'मिट्टी की सोंधी खुशबू', 'इत्र की', 'साबुन की'],
            answer: 1
          },
          {
            q: 'सुनीता जी ने रसोई में क्या बनाया?',
            options: ['हलवा', 'पकौड़े', 'खिचड़ी', 'खीर'],
            answer: 1
          }
        ]
      },
      {
        title: 'शाम की चाय और परिवार (Evening Tea Time)',
        active: false, // superseded by newer stories below
        level: 1,
        text: 'हर रविवार शाम को दादी और दादाजी अपने पोते-पोतियों के साथ छत पर बैठते हैं। दादी उन्हें बचपन की पुरानी और मज़ेदार कहानियाँ सुनाती हैं। मेज़ पर भुने हुए चने, बिस्कुट और इलायची वाली चाय रखी होती है। सूरज डूबते ही पूरा परिवार हँसते हुए पुराने दिनों को याद करता है।',
        questions: [
          {
            q: 'दादी और दादाजी बच्चों के साथ कब छत पर बैठते हैं?',
            options: ['हर सोमवार सुबह', 'हर रविवार शाम', 'हर शुक्रवार दोपहर', 'हर बुधवार रात'],
            answer: 1
          },
          {
            q: 'दादी बच्चों को क्या सुनाती हैं?',
            options: ['समाचार', 'बचपन की पुरानी कहानियाँ', 'चुटकुले', 'गाने'],
            answer: 1
          },
          {
            q: 'मेज़ पर कौन-सी चाय रखी होती है?',
            options: ['तुलसी वाली', 'इलायची वाली', 'पुदीना वाली', 'सादी पानी'],
            answer: 1
          }
        ]
      },
      {
        title: 'दादाजी का बगीचा (Grandfather’s Garden)',
        active: false, // superseded by newer stories below
        level: 1,
        text: 'मोहनलाल जी ने अपने घर के छोटे-से आँगन में एक सुंदर बगीचा बनाया है। वहाँ उन्होंने तुलसी, गुलाब और गेंदे के पौधे लगाए हैं। वे रोज़ सुबह पौधों को पानी देते हैं और सूखी पत्तियाँ हटाते हैं। जब रंग-बिरंगे फूल खिलते हैं, तो तितलियाँ उन्हें देखने आती हैं।',
        questions: [
          {
            q: 'मोहनलाल जी ने बगीचा कहाँ बनाया है?',
            options: ['बाज़ार में', 'घर के आँगन में', 'स्कूल में', 'सड़क पर'],
            answer: 1
          },
          {
            q: 'वे रोज़ सुबह पौधों की देखभाल के लिए क्या करते हैं?',
            options: ['पानी देते हैं', 'पौधे काट देते हैं', 'मिट्टी फेंक देते हैं', 'फूल तोड़ लेते हैं'],
            answer: 0
          },
          {
            q: 'फूल खिलने पर कौन उन्हें देखने आता है?',
            options: ['तितलियाँ', 'मछलियाँ', 'हिरण', 'कछुए'],
            answer: 0
          }
        ]
      },
      {
        title: 'पुराना रेडियो और गाने (Old Radio & Songs)',
        active: false, // superseded by newer stories below
        level: 1,
        text: 'किशन जी के पास एक पुराना लकड़ी वाला रेडियो है जो उन्हें उनके पिताजी से मिला था। वे हर शाम खिड़की के पास बैठकर उस पर पुराने हिंदी गाने और समाचार सुनते हैं। कभी-कभी उनकी पोती मीरा भी उनके पास आकर बैठ जाती है और दादाजी से गायकों के नाम पूछती है।',
        questions: [
          {
            q: 'किशन जी को पुराना रेडियो किससे मिला था?',
            options: ['दोस्त से', 'पिताजी से', 'पड़ोसी से', 'दुकानदार से'],
            answer: 1
          },
          {
            q: 'रेडियो पर वे शाम को क्या सुनते हैं?',
            options: ['क्रिकेट', 'पुराने हिंदी गाने और समाचार', 'फ़िल्में', 'विज्ञापन'],
            answer: 1
          },
          {
            q: 'मीरा दादाजी से क्या पूछती है?',
            options: ['गायकों के नाम', 'मौसम का हाल', 'समय', 'किताबों के नाम'],
            answer: 0
          }
        ]
      },
      {
        title: 'सब्ज़ी बाज़ार की सुबह (Morning Vegetable Market)',
        active: false, // superseded by newer stories below
        level: 1,
        text: 'कमला जी हर बुधवार सुबह अपना कपड़े का थैला लेकर ताज़ी सब्ज़ियाँ खरीदने बाज़ार जाती हैं। उन्हें पालक, टमाटर और हरी धनिया पसंद है। बाज़ार में सब्ज़ी वाले काका हमेशा मुस्कुराकर उनसे बात करते हैं और ताज़ा नींबू अलग से दे देते हैं।',
        questions: [
          {
            q: 'कमला जी किस दिन सब्ज़ी बाज़ार जाती हैं?',
            options: ['सोमवार', 'बुधवार', 'शनिवार', 'मंगलवार'],
            answer: 1
          },
          {
            q: 'वे सामान लाने के लिए अपने साथ क्या ले जाती हैं?',
            options: ['कपड़े का थैला', 'सूटकेस', 'डिब्बा', 'कागज़'],
            answer: 0
          },
          {
            q: 'सब्ज़ी वाले काका उन्हें अलग से क्या देते हैं?',
            options: ['आलू', 'ताज़ा नींबू', 'प्याज़', 'मिर्च'],
            answer: 1
          }
        ]
      },
      {
        title: 'दीवाली की सफ़ाई और मिठाइयाँ (Diwali Preparations)',
        active: false, // superseded by newer stories below
        level: 1,
        text: 'दीवाली आने से एक हफ़्ते पहले घर में खूब रौनक हो जाती है। सभी लोग मिलकर घर के कोनों की सफ़ाई करते हैं और दरवाज़े पर आम के पत्तों का तोरण लगाते हैं। शाम को आँगन में मिट्टी के दीये जलाए जाते हैं और पड़ोसियों में बेसन के लड्डू बाँटे जाते हैं।',
        questions: [
          {
            q: 'दरवाज़े पर किस चीज़ का तोरण लगाया जाता है?',
            options: ['नीम के पत्तों का', 'आम के पत्तों का', 'फूलदान का', 'कागज़ का'],
            answer: 1
          },
          {
            q: 'शाम को आँगन में क्या जलाया जाता है?',
            options: ['मिट्टी के दीये', 'लालटेन', 'अंगीठी', 'टॉर्च'],
            answer: 0
          },
          {
            q: 'पड़ोसियों में कौन-सी मिठाई बाँटी जाती है?',
            options: ['जलेबी', 'रसगुल्ला', 'बेसन के लड्डू', 'बर्फी'],
            answer: 2
          }
        ]
      },
      {
        title: 'पुराने दोस्त की चिट्ठी (An Old Friend’s Letter)',
        active: false, // superseded by newer stories below
        level: 1,
        text: 'आज सुबह डाकिया सुरेश जी के लिए एक हल्के नीले रंग का लिफ़ाफ़ा लाया। जब उन्होंने उसे खोला, तो देखा कि वह उनके स्कूल के पुराने दोस्त आनंद की चिट्ठी थी। आनंद ने अपने परिवार की कुशलता लिखी थी और अगले महीने गाँव आने का वादा किया था। यह पढ़कर सुरेश जी का मन खुशी से भर गया।',
        questions: [
          {
            q: 'डाकिया किस रंग का लिफ़ाफ़ा लेकर आया था?',
            options: ['हल्के लाल रंग का', 'हल्के नीले रंग का', 'हरे रंग का', 'सफ़ेद रंग का'],
            answer: 1
          },
          {
            q: 'चिट्ठी किसने भेजी थी?',
            options: ['छोटे भाई ने', 'स्कूल के पुराने दोस्त आनंद ने', 'बेटे ने', 'शिक्षक ने'],
            answer: 1
          },
          {
            q: 'आनंद ने अगले महीने क्या करने का वादा किया था?',
            options: ['किताब भेजने का', 'गाँव आने का', 'फ़ोन करने का', 'फ़ोटो भेजने का'],
            answer: 1
          }
        ]
      },
      {
        title: 'स्कूल के दिन (School Days)',
        active: true,
        level: 1,
        text: 'सुधा जी को अपने स्कूल के दिन आज भी याद हैं। वे रोज़ सुबह अपनी सहेलियों के साथ पैदल स्कूल जाती थीं और रास्ते में गीत गाती थीं। कक्षा में उनकी पसंदीदा विषय हिंदी थी, और शिक्षिका उन्हें कहानियाँ सुनाया करती थीं। छुट्टी की घंटी बजते ही सब बच्चे खुशी से मैदान की ओर दौड़ पड़ते थे।',
        questions: [
          {
            q: 'सुधा जी स्कूल कैसे जाती थीं?',
            options: ['साइकिल से', 'पैदल', 'बस से', 'रिक्शा से'],
            answer: 1
          },
          {
            q: 'कक्षा में उनका पसंदीदा विषय क्या था?',
            options: ['गणित', 'विज्ञान', 'हिंदी', 'अंग्रेज़ी'],
            answer: 2
          },
          {
            q: 'छुट्टी की घंटी बजते ही बच्चे कहाँ दौड़ पड़ते थे?',
            options: ['कक्षा में', 'मैदान की ओर', 'घर की ओर', 'पुस्तकालय में'],
            answer: 1
          }
        ]
      },
      {
        title: 'रसोई की खुशबू (Kitchen Aromas)',
        active: true,
        level: 1,
        text: 'दादी माँ की रसोई से हमेशा कुछ न कुछ पकने की खुशबू आती रहती थी। वे सुबह जल्दी उठकर ताज़ा पराठे बनाती थीं और साथ में घर का बना मक्खन परोसती थीं। त्योहारों पर वे हलवा और लड्डू बनाती थीं, जिनकी खुशबू पूरे घर में फैल जाती थी। बच्चे रसोई के बाहर इंतज़ार करते रहते थे।',
        questions: [
          {
            q: 'दादी माँ सुबह जल्दी उठकर क्या बनाती थीं?',
            options: ['पराठे', 'खिचड़ी', 'इडली', 'पूरी'],
            answer: 0
          },
          {
            q: 'पराठों के साथ वे क्या परोसती थीं?',
            options: ['अचार', 'घर का बना मक्खन', 'दही', 'चटनी'],
            answer: 1
          },
          {
            q: 'त्योहारों पर वे क्या बनाती थीं?',
            options: ['पकौड़े', 'हलवा और लड्डू', 'समोसे', 'पापड़'],
            answer: 1
          }
        ]
      },
      {
        title: 'पतंग उड़ाना (Flying Kites)',
        active: true,
        level: 1,
        text: 'मकर संक्रांति के दिन छत पर रंग-बिरंगी पतंगें उड़ने लगती हैं। रोहन और उसके दोस्त सुबह से ही डोर और पतंग लेकर छत पर पहुँच जाते हैं। जब हवा तेज़ चलती है, तो पतंगें ऊँची उड़ान भरती हैं और बच्चे खुशी से चिल्लाते हैं। शाम को सब मिलकर तिल के लड्डू खाते हैं।',
        questions: [
          {
            q: 'किस त्योहार पर पतंगें उड़ाई जाती हैं?',
            options: ['होली', 'मकर संक्रांति', 'रक्षाबंधन', 'दशहरा'],
            answer: 1
          },
          {
            q: 'रोहन छत पर क्या लेकर पहुँचता है?',
            options: ['गेंद', 'डोर और पतंग', 'किताबें', 'खिलौने'],
            answer: 1
          },
          {
            q: 'शाम को सब मिलकर क्या खाते हैं?',
            options: ['तिल के लड्डू', 'जलेबी', 'बर्फी', 'पेड़े'],
            answer: 0
          }
        ]
      },
      {
        title: 'पड़ोसी का कुत्ता (Neighbor’s Dog)',
        active: true,
        level: 1,
        text: 'पड़ोस में रहने वाला छोटा कुत्ता मोती हर शाम गली में घूमने निकलता है। वह सबको पहचानता है और पूँछ हिलाकर प्यार से स्वागत करता है। बच्चे उसे बिस्कुट खिलाना बहुत पसंद करते हैं। मोती रात को अपने घर के दरवाज़े के बाहर चुपचाप बैठा रहता है।',
        questions: [
          {
            q: 'पड़ोस के कुत्ते का नाम क्या है?',
            options: ['टॉमी', 'मोती', 'शेरू', 'राजा'],
            answer: 1
          },
          {
            q: 'मोती सबका स्वागत कैसे करता है?',
            options: ['भौंककर', 'पूँछ हिलाकर', 'कूदकर', 'सोकर'],
            answer: 1
          },
          {
            q: 'बच्चे मोती को क्या खिलाना पसंद करते हैं?',
            options: ['रोटी', 'बिस्कुट', 'दूध', 'फल'],
            answer: 1
          }
        ]
      },
      {
        title: 'ट्रेन की यात्रा (Train Journey)',
        active: true,
        level: 1,
        text: 'विनोद जी को ट्रेन से यात्रा करना बहुत पसंद है। खिड़की के पास बैठकर वे बाहर के हरे-भरे खेत और छोटे-छोटे स्टेशन देखते रहते हैं। रास्ते में चाय वाला गरम चाय बेचता हुआ आता है, और विनोद जी एक कुल्हड़ चाय ज़रूर लेते हैं। यात्रा के दौरान वे सहयात्रियों से बातचीत करना भी पसंद करते हैं।',
        questions: [
          {
            q: 'विनोद जी खिड़की से क्या देखते हैं?',
            options: ['पहाड़', 'हरे-भरे खेत', 'समुद्र', 'रेगिस्तान'],
            answer: 1
          },
          {
            q: 'रास्ते में कौन चाय बेचता हुआ आता है?',
            options: ['फेरीवाला', 'चाय वाला', 'कुली', 'टिकट चेकर'],
            answer: 1
          },
          {
            q: 'विनोद जी यात्रा में और क्या करना पसंद करते हैं?',
            options: ['सोना', 'सहयात्रियों से बातचीत', 'पढ़ना', 'गाना सुनना'],
            answer: 1
          }
        ]
      },
      {
        title: 'गाँव का मेला (Village Fair)',
        active: true,
        level: 1,
        text: 'हर साल सर्दियों में गाँव में एक बड़ा मेला लगता है। वहाँ झूले, खिलौनों की दुकानें और मीठे पकवानों के ठेले होते हैं। सुनील जी अपने नाती-पोतों के साथ मेला घूमने जाते हैं और उन्हें गुब्बारे व खिलौने दिलाते हैं। शाम को ढोल की आवाज़ पर सब मिलकर नाचते हैं।',
        questions: [
          {
            q: 'गाँव में मेला किस मौसम में लगता है?',
            options: ['गर्मी', 'सर्दी', 'बरसात', 'बसंत'],
            answer: 1
          },
          {
            q: 'सुनील जी मेले में बच्चों को क्या दिलाते हैं?',
            options: ['किताबें', 'गुब्बारे व खिलौने', 'कपड़े', 'जूते'],
            answer: 1
          },
          {
            q: 'शाम को किसकी आवाज़ पर सब नाचते हैं?',
            options: ['बांसुरी', 'ढोल', 'सितार', 'तबला'],
            answer: 1
          }
        ]
      },
      {
        title: 'सिलाई मशीन (Sewing Machine)',
        active: true,
        level: 1,
        text: 'माँ के पास एक पुरानी सिलाई मशीन है, जो उन्हें अपनी माँ से विरासत में मिली थी। वे हर रविवार बैठकर बच्चों के कपड़े सिलती हैं और कभी-कभी पड़ोसियों के लिए भी सिलाई कर देती हैं। मशीन की हल्की-हल्की आवाज़ सुनकर घर में एक अलग ही सुकून महसूस होता है।',
        questions: [
          {
            q: 'माँ को सिलाई मशीन किससे मिली थी?',
            options: ['अपनी माँ से', 'पति से', 'बहन से', 'दुकान से'],
            answer: 0
          },
          {
            q: 'माँ किस दिन बैठकर कपड़े सिलती हैं?',
            options: ['शनिवार', 'रविवार', 'सोमवार', 'शुक्रवार'],
            answer: 1
          },
          {
            q: 'मशीन की आवाज़ सुनकर घर में क्या महसूस होता है?',
            options: ['शोर', 'सुकून', 'डर', 'उदासी'],
            answer: 1
          }
        ]
      },
      {
        title: 'चिड़ियों का घोंसला (Bird’s Nest)',
        active: true,
        level: 1,
        text: 'आँगन के नीम के पेड़ पर हर साल चिड़िया अपना घोंसला बनाती है। कमला जी रोज़ सुबह उसके लिए थोड़े चावल के दाने और पानी रख देती हैं। जब छोटे-छोटे बच्चे अंडों से निकलते हैं, तो उनकी चहचहाहट से पूरा आँगन गूँज उठता है। कमला जी को यह नज़ारा देखना बहुत भाता है।',
        questions: [
          {
            q: 'चिड़िया घोंसला किस पेड़ पर बनाती है?',
            options: ['आम का पेड़', 'नीम का पेड़', 'पीपल का पेड़', 'बरगद का पेड़'],
            answer: 1
          },
          {
            q: 'कमला जी रोज़ सुबह चिड़िया के लिए क्या रखती हैं?',
            options: ['रोटी के टुकड़े', 'चावल के दाने और पानी', 'फल', 'दूध'],
            answer: 1
          },
          {
            q: 'छोटे बच्चों की चहचहाहट से क्या होता है?',
            options: ['आँगन शांत हो जाता है', 'पूरा आँगन गूँज उठता है', 'चिड़िया उड़ जाती है', 'कुछ नहीं होता'],
            answer: 1
          }
        ]
      },
      {
        title: 'कबीर के दोहे (Dohas of Kabir)',
        active: true,
        level: 2,
        text: 'बुरा जो देखन मैं चला, बुरा न मिलिया कोय। जो दिल खोजा आपना, मुझसे बुरा न कोय॥ काल करे सो आज कर, आज करे सो अब। पल में प्रलय होएगी, बहुरि करोगे कब॥ गुरु गोविन्द दोऊ खड़े, काके लागूं पाय। बलिहारी गुरु आपने, गोविन्द दियो बताय॥ माटी कहे कुम्हार से, तू क्या रौंदे मोहि। एक दिन ऐसा आएगा, मैं रौंदूंगी तोहि॥ साईं इतना दीजिए, जा में कुटुंब समाय। मैं भी भूखा न रहूं, साधु न भूखा जाय॥',
        questions: [
          {
            q: 'पहले दोहे में कबीर जी शुरू में किसकी तलाश में निकले थे?',
            options: ['बुराई की', 'अच्छाई की', 'धन की', 'मित्रों की'],
            answer: 0
          },
          {
            q: 'जब कबीर जी ने अपने दिल को खोजा, तो क्या पाया?',
            options: ['कोई हमसे बुरा नहीं है', 'सब लोग बुरे हैं', 'हम सबसे अच्छे हैं', 'कुछ नहीं मिला'],
            answer: 0
          },
          {
            q: 'दूसरे दोहे के अनुसार आज का काम कब कर लेना चाहिए?',
            options: ['कल पर', 'आज ही', 'अगले हफ्ते', 'कभी नहीं'],
            answer: 1
          },
          {
            q: 'कबीर जी कहते हैं कि प्रलय (मृत्यु) कब आ सकती है?',
            options: ['कभी नहीं', 'एक साल में', 'पल भर में', 'सौ साल में'],
            answer: 2
          },
          {
            q: 'तीसरे दोहे में कबीर जी सबसे पहले प्रणाम किसे करते हैं?',
            options: ['भगवान को', 'गुरु को', 'राजा को', 'माता-पिता को'],
            answer: 1
          },
          {
            q: 'कबीर जी गुरु को सबसे पहले प्रणाम क्यों करते हैं?',
            options: ['गुरु ने धन दिया', 'गुरु ने भगवान का रास्ता दिखाया', 'गुरु सबसे बड़े थे', 'कोई खास कारण नहीं'],
            answer: 1
          },
          {
            q: 'चौथे दोहे में मिट्टी कुम्हार से क्या कहती है?',
            options: ['मुझे मत छुओ', 'एक दिन मैं तुम्हें रौंदूंगी', 'मुझे प्यार करो', 'मैं टूट जाऊँगी'],
            answer: 1
          },
          {
            q: 'चौथा दोहा हमें मुख्य रूप से क्या सिखाता है?',
            options: ['घमंड नहीं करना चाहिए', 'हमेशा काम करो', 'मिट्टी से डरो', 'कुम्हार बनो'],
            answer: 0
          },
          {
            q: 'पांचवें दोहे में कबीर जी भगवान से क्या मांगते हैं?',
            options: ['बहुत सारा धन', 'इतना कि परिवार का पेट भर जाए', 'एक बड़ा घर', 'राजा जैसा जीवन'],
            answer: 1
          },
          {
            q: 'कबीर जी चाहते हैं कि उनके घर कौन भूखा न जाए?',
            options: ['कोई पशु', 'कोई साधु/अतिथि', 'कोई राजा', 'कोई पड़ोसी'],
            answer: 1
          }
        ]
      },
      {
        title: 'तुलसीदास: हनुमान चालीसा की पंक्तियाँ (Tulsidas: Lines from Hanuman Chalisa)',
        active: true,
        level: 2,
        text: 'जय हनुमान ज्ञान गुन सागर। जय कपीश तिहुं लोक उजागर॥ राम दूत अतुलित बल धामा। अंजनि-पुत्र पवनसुत नामा॥ महाबीर बिक्रम बजरंगी। कुमति निवार सुमति के संगी॥ कंचन बरन बिराज सुबेसा। कानन कुंडल कुंचित केसा॥ हाथ बज्र औ ध्वजा बिराजै। कांधे मूंज जनेउ साजै॥',
        questions: [
          {
            q: 'इन पंक्तियों में किसकी स्तुति (प्रशंसा) की गई है?',
            options: ['श्री राम की', 'हनुमान जी की', 'सीता माता की', 'लक्ष्मण जी की'],
            answer: 1
          },
          {
            q: 'हनुमान जी को किसका दूत (संदेशवाहक) कहा गया है?',
            options: ['राम का', 'रावण का', 'इंद्र का', 'शिव का'],
            answer: 0
          },
          {
            q: 'हनुमान जी को किसका पुत्र बताया गया है?',
            options: ['सूर्य का', 'अंजनि और पवन का', 'इंद्र का', 'विष्णु का'],
            answer: 1
          },
          {
            q: '"महाबीर" शब्द से हनुमान जी की कौन-सी विशेषता पता चलती है?',
            options: ['उनकी वीरता/बल', 'उनकी सुंदरता', 'उनकी उम्र', 'उनका रंग'],
            answer: 0
          },
          {
            q: 'हनुमान जी किस प्रकार की बुद्धि को दूर करते हैं?',
            options: ['अच्छी बुद्धि', 'बुरी बुद्धि (कुमति)', 'सब बुद्धि', 'किसी को नहीं'],
            answer: 1
          },
          {
            q: 'हनुमान जी किसके साथी (संगी) बताए गए हैं?',
            options: ['कुमति के', 'सुमति (अच्छी बुद्धि) के', 'राजा के', 'रावण के'],
            answer: 1
          },
          {
            q: 'हनुमान जी का रंग किस जैसा बताया गया है?',
            options: ['काला', 'कंचन (सोने) जैसा', 'सफ़ेद', 'नीला'],
            answer: 1
          },
          {
            q: 'हनुमान जी के कानों में क्या सजा हुआ है?',
            options: ['फूल', 'कुंडल', 'मुकुट', 'कुछ नहीं'],
            answer: 1
          },
          {
            q: 'हनुमान जी के हाथ में क्या है?',
            options: ['तलवार', 'वज्र और ध्वजा', 'धनुष', 'गदा'],
            answer: 1
          },
          {
            q: 'हनुमान जी के कंधे पर क्या सजा हुआ है?',
            options: ['दुपट्टा', 'मूंज का जनेऊ', 'चादर', 'माला'],
            answer: 1
          }
        ]
      },
      {
        title: 'सूरदास: माखन चोरी (Surdas: The Butter Theft)',
        active: true,
        level: 2,
        text: 'मैया मोरी, मैं नहिं माखन खायो। ख्याल परे ये सखा सबै मिलि, मेरे मुख लपटायो॥ यशोदा मैया ने बालक कृष्ण को गोद में बिठाया। उन्होंने प्यार से उनके मुँह पर लगा माखन देखा। फिर भी कृष्ण ने मासूमियत से इनकार कर दिया। उन्होंने कहा कि उनके दोस्तों ने यह शरारत की है। सभी ग्वाल-बाल मिलकर मुस्कुराने लगे। माँ यशोदा भी बालक की बातें सुनकर हँस पड़ीं। सूरदास जी कहते हैं कि यह दृश्य बहुत ही मनोहर था। भक्त आज भी इस प्रसंग को बड़े प्रेम से गाते हैं।',
        questions: [
          {
            q: 'पहली पंक्तियों में कौन कह रहा है कि उसने माखन नहीं खाया?',
            options: ['सूरदास', 'बाल कृष्ण', 'यशोदा मैया', 'राधा'],
            answer: 1
          },
          {
            q: 'बाल कृष्ण के अनुसार, माखन उनके मुँह पर किसने लगाया?',
            options: ['उनकी माँ ने', 'उनके सखाओं (दोस्तों) ने', 'किसी ने नहीं', 'गाय ने'],
            answer: 1
          },
          {
            q: 'यशोदा मैया ने कृष्ण को कहाँ बिठाया?',
            options: ['पालने में', 'अपनी गोद में', 'ज़मीन पर', 'झूले में'],
            answer: 1
          },
          {
            q: 'यशोदा मैया ने कृष्ण के मुँह पर क्या देखा?',
            options: ['दूध', 'माखन', 'शहद', 'पानी'],
            answer: 1
          },
          {
            q: 'कृष्ण ने माखन खाने से क्यों इनकार किया?',
            options: ['वे सच में नहीं जानते थे', 'उन्होंने मासूमियत से इनकार किया', 'वे डर गए थे', 'वे सो रहे थे'],
            answer: 1
          },
          {
            q: 'कृष्ण ने किस पर शरारत का इल्ज़ाम लगाया?',
            options: ['अपनी माँ पर', 'अपने दोस्तों पर', 'गाय पर', 'किसी पक्षी पर'],
            answer: 1
          },
          {
            q: 'कृष्ण की बात सुनकर सब ग्वाल-बाल ने क्या किया?',
            options: ['रोने लगे', 'मुस्कुराने लगे', 'भाग गए', 'गुस्सा हुए'],
            answer: 1
          },
          {
            q: 'यह प्रसंग सुनकर यशोदा मैया ने क्या किया?',
            options: ['डांटा', 'हँस पड़ीं', 'रोईं', 'चुप रहीं'],
            answer: 1
          },
          {
            q: 'सूरदास जी के अनुसार यह दृश्य कैसा था?',
            options: ['डरावना', 'मनोहर (सुंदर)', 'उदास', 'साधारण'],
            answer: 1
          },
          {
            q: 'आज भी भक्त इस प्रसंग को कैसे गाते हैं?',
            options: ['उदासी से', 'बड़े प्रेम से', 'गुस्से से', 'डर से'],
            answer: 1
          }
        ]
      },
      {
        title: 'मीरा बाई का भजन (A Bhajan of Meera Bai)',
        active: true,
        level: 2,
        text: 'मेरे तो गिरधर गोपाल, दूसरो न कोई। जाके सिर मोर मुकुट, मेरो पति सोई॥ मीरा बाई राजघराने की राजकुमारी थीं। फिर भी उन्होंने भगवान कृष्ण को ही अपना सब कुछ माना। वे दिन-रात कृष्ण भक्ति में डूबी रहती थीं। लोग उन्हें समझाते, पर मीरा अपनी भक्ति में अडिग रहतीं। वे मंदिरों में जाकर मधुर भजन गाया करती थीं। उनके भजन आज भी घर-घर में गाए जाते हैं। मीरा बाई का जीवन भक्ति और प्रेम का प्रतीक माना जाता है। उनकी कविताएँ आज भी लोगों के दिलों को छूती हैं।',
        questions: [
          {
            q: 'मीरा बाई के अनुसार, उनका एकमात्र प्रिय (स्वामी) कौन है?',
            options: ['राजा', 'गिरधर गोपाल (श्री कृष्ण)', 'उनके पति', 'कोई और'],
            answer: 1
          },
          {
            q: 'मीरा बाई किसके सिर पर मोर मुकुट होने की बात कहती हैं?',
            options: ['राजा के', 'गिरधर गोपाल के', 'पुजारी के', 'किसी सैनिक के'],
            answer: 1
          },
          {
            q: 'मीरा बाई का जन्म किस घराने में हुआ था?',
            options: ['किसान घराने में', 'राजघराने में', 'व्यापारी घराने में', 'पुजारी घराने में'],
            answer: 1
          },
          {
            q: 'मीरा बाई ने किसे अपना सब कुछ माना?',
            options: ['राजा को', 'भगवान कृष्ण को', 'अपने पिता को', 'धन को'],
            answer: 1
          },
          {
            q: 'मीरा बाई का अधिकतर समय कैसे बीतता था?',
            options: ['खेलने में', 'कृष्ण भक्ति में', 'पढ़ाई में', 'व्यापार में'],
            answer: 1
          },
          {
            q: 'जब लोग मीरा को समझाते, तो वे क्या करतीं?',
            options: ['उनकी बात मान लेतीं', 'अपनी भक्ति में अडिग रहतीं', 'रो पड़तीं', 'गुस्सा करतीं'],
            answer: 1
          },
          {
            q: 'मीरा बाई मंदिरों में जाकर क्या करती थीं?',
            options: ['नाचती थीं', 'मधुर भजन गाती थीं', 'सोती थीं', 'पढ़ाई करती थीं'],
            answer: 1
          },
          {
            q: 'मीरा बाई के भजन आज भी कहाँ गाए जाते हैं?',
            options: ['सिर्फ मंदिरों में', 'घर-घर में', 'सिर्फ विद्यालयों में', 'कहीं नहीं'],
            answer: 1
          },
          {
            q: 'मीरा बाई का जीवन किसका प्रतीक माना जाता है?',
            options: ['धन का', 'भक्ति और प्रेम का', 'शक्ति का', 'ज्ञान का'],
            answer: 1
          },
          {
            q: 'मीरा बाई की कविताएँ आज भी क्या करती हैं?',
            options: ['लोगों को डराती हैं', 'लोगों के दिलों को छूती हैं', 'भुला दी गई हैं', 'समझ में नहीं आतीं'],
            answer: 1
          }
        ]
      }
    ];
    let HINDI_STORIES = DEFAULT_HINDI_STORIES;

    let hindiState = {
      initialized: false,
      storyIndex: 0,
      answered: {},
      attempts: {},
      correctCount: 0,
      completedStory: false
    };

    function getNextUnreadHindiIndex() {
      const unlockedLevel = appData.exerciseLevel.hindi;
      const currentIdx = resolveActiveIndex(HINDI_STORIES, (appData.rotation.hindiStoryIndex || 0) % HINDI_STORIES.length, unlockedLevel, isHindiStoryDone);
      if (isContentActive(HINDI_STORIES[currentIdx], unlockedLevel) && !isHindiStoryDone(currentIdx)) return currentIdx;
      for (let i = 0; i < HINDI_STORIES.length; i++) {
        if (isContentActive(HINDI_STORIES[i], unlockedLevel) && !isHindiStoryDone(i)) return i;
      }
      return currentIdx;
    }

    function loadHindiStory(index) {
      hindiState.initialized = true;
      hindiState.storyIndex = index % HINDI_STORIES.length;
      appData.rotation.hindiStoryIndex = hindiState.storyIndex;
      saveData();
      hindiState.answered = {};
      hindiState.attempts = {};
      hindiState.correctCount = 0;
      hindiState.completedStory = false;

      const story = HINDI_STORIES[hindiState.storyIndex];
      const doneCount = (appData.rotation.hindiCompletedStories || []).length;
      document.getElementById('hindi-story-counter').textContent = `कहानी ${hindiState.storyIndex + 1} / ${HINDI_STORIES.length} (${doneCount} पूर्ण)`;
      document.getElementById('hindi-story-title').textContent = story.title;
      document.getElementById('hindi-story-text').textContent = story.text;
      document.getElementById('hindi-story-score-badge').textContent = `अंक: 0 / ${story.questions.length} सही`;
      document.getElementById('hindi-story-complete').classList.add('hidden');

      const qContainer = document.getElementById('hindi-questions-list');
      qContainer.innerHTML = '';

      story.questions.forEach((item, qIdx) => {
        const card = document.createElement('div');
        card.className = 'bg-white rounded-xl p-2.5 border-2 border-softBorder space-y-1.5';
        card.innerHTML = `
          <p class="font-bold text-sm text-navy">${qIdx + 1}. ${item.q}</p>
          <div class="grid grid-cols-2 gap-1.5" id="hindi-q-opts-${qIdx}">
            ${item.options.map((opt, oIdx) => `
              <button
                onclick="selectHindiOption(${qIdx}, ${oIdx})"
                id="hindi-opt-${qIdx}-${oIdx}"
                class="p-1.5 rounded-lg bg-cream border-2 border-softBorder text-left font-medium text-navy text-sm hover:border-sage transition-all"
              >
                ${opt}
              </button>
            `).join('')}
          </div>
          <p id="hindi-q-fb-${qIdx}" class="hidden text-xs font-semibold"></p>
        `;
        qContainer.appendChild(card);
      });

      renderHindiStoryScores();
    }

    function selectHindiOption(qIdx, oIdx) {
      if (hindiState.answered[qIdx] !== undefined) return; // already finalized
      if (document.getElementById(`hindi-opt-${qIdx}-${oIdx}`).disabled) return; // already tried this one

      const story = HINDI_STORIES[hindiState.storyIndex];
      const q = story.questions[qIdx];
      const isCorrect = oIdx === q.answer;
      const fb = document.getElementById(`hindi-q-fb-${qIdx}`);
      fb.classList.remove('hidden');

      if (isCorrect) {
        hindiState.answered[qIdx] = oIdx;
        hindiState.correctCount += 1;
        addPoints('hindi', 15);

        q.options.forEach((_, idx) => {
          const btn = document.getElementById(`hindi-opt-${qIdx}-${idx}`);
          btn.disabled = true;
          btn.className = idx === oIdx
            ? 'p-1.5 rounded-lg bg-sageLight border-2 border-sage text-left font-bold text-navy text-sm'
            : 'p-1.5 rounded-lg bg-cream/60 border-2 border-softBorder text-left font-medium text-navy/60 text-sm';
        });

        fb.className = 'text-xs font-semibold text-sage';
        fb.textContent = '✓ बहुत बढ़िया! सही उत्तर! (+15 अंक ⭐)';
      } else {
        const attemptsSoFar = (hindiState.attempts[qIdx] || 0) + 1;
        hindiState.attempts[qIdx] = attemptsSoFar;

        const wrongBtn = document.getElementById(`hindi-opt-${qIdx}-${oIdx}`);
        wrongBtn.disabled = true;
        wrongBtn.className = 'p-1.5 rounded-lg bg-amberLight border-2 border-amberWarm text-left font-semibold text-navy text-sm';

        if (attemptsSoFar >= 2) {
          // Retry used up: finalize as wrong and reveal the correct answer
          hindiState.answered[qIdx] = oIdx;
          q.options.forEach((_, idx) => {
            const btn = document.getElementById(`hindi-opt-${qIdx}-${idx}`);
            btn.disabled = true;
            if (idx === q.answer) {
              btn.className = 'p-1.5 rounded-lg bg-sageLight border-2 border-sage text-left font-bold text-navy text-sm';
            } else if (idx !== oIdx) {
              btn.className = 'p-1.5 rounded-lg bg-cream/60 border-2 border-softBorder text-left font-medium text-navy/60 text-sm';
            }
          });
          fb.className = 'text-xs font-semibold text-amberWarm';
          fb.textContent = `✗ यह भी सही उत्तर नहीं है। सही उत्तर है: "${q.options[q.answer]}" — कोई बात नहीं, अगला प्रश्न देखें।`;
        } else {
          // First wrong attempt: don't reveal the answer yet, let them try once more
          fb.className = 'text-xs font-semibold text-amberWarm';
          fb.textContent = '✗ यह सही उत्तर नहीं है। फिर से प्रयास करें।';
        }
      }

      document.getElementById('hindi-story-score-badge').textContent =
        `अंक: ${hindiState.correctCount} / ${story.questions.length} सही`;

      // Check if all 3 questions are answered
      if (Object.keys(hindiState.answered).length === story.questions.length && !hindiState.completedStory) {
        hindiState.completedStory = true;
        trackAttempt('hindi');
        const allCorrect = hindiState.correctCount === story.questions.length;
        const bonusPts = allCorrect ? 20 : 0;
        if (bonusPts > 0) addPoints('hindi', bonusPts);

        const storyTotal = (hindiState.correctCount * 15) + bonusPts;
        if (!appData.bestHindiScore || storyTotal > appData.bestHindiScore) {
          appData.bestHindiScore = storyTotal;
        }
        appData.hindiStoryScores[hindiState.storyIndex] = Math.max(
          appData.hindiStoryScores[hindiState.storyIndex] || 0,
          storyTotal
        );
        if (!appData.rotation.hindiCompletedStories.includes(hindiState.storyIndex)) {
          appData.rotation.hindiCompletedStories.push(hindiState.storyIndex);
        }
        // Advance stored pointer to the next active story
        appData.rotation.hindiStoryIndex = getNextActiveIndex(HINDI_STORIES, hindiState.storyIndex, appData.exerciseLevel.hindi);
        saveData();
        recordExerciseCompletion('hindi');

        const leveledUp = maybeUnlockLevel2(
          'hindi',
          HINDI_STORIES,
          idx => appData.hindiStoryScores[idx] === (HINDI_STORIES[idx].questions.length * 15) + 20
        );
        if (leveledUp) showLevelUpToast('🎉 Level 2 Unlocked — हिंदी पठन! Famous poetry added.');

        const banner = document.getElementById('hindi-story-complete');
        const title = document.getElementById('hindi-complete-title');
        const text = document.getElementById('hindi-complete-text');

        if (allCorrect) {
          title.textContent = 'शानदार! सभी उत्तर सही! 🎉';
          text.textContent = `आपने सभी ${story.questions.length} प्रश्नों के सही उत्तर दिए और +${storyTotal} अंक (बोनस +20 सहित) अर्जित किए!`;
        } else {
          const missedCount = story.questions.length - hindiState.correctCount;
          title.textContent = 'कुछ उत्तर गलत — अच्छा प्रयास! 🌸';
          text.textContent = `आपने ${missedCount} प्रश्न गलत किए और ${hindiState.correctCount} सही किए, +${storyTotal} अंक अर्जित किए। कोई बात नहीं — नीचे "फिर से प्रयास करें" दबाकर यही कहानी दोबारा पढ़ सकते हैं।`;
        }
        banner.classList.remove('hidden');
        renderHindiStoryScores();
      }
    }

    function renderHindiStoryScores() {
      const container = document.getElementById('hindi-story-scores');
      if (!container) return;
      const doneList = appData.rotation.hindiCompletedStories || [];

      container.innerHTML = HINDI_STORIES.map((story, idx) => {
        if (story.active === false) return '';
        if (isItemLocked(story, appData.exerciseLevel.hindi)) return lockedContentCardHTML(idx, story.title);
        if (isHindiStoryDone(idx)) return completedLockedCardHTML(idx, story.title);
        const isDone = doneList.includes(idx);
        const isCurrent = idx === hindiState.storyIndex;
        const score = appData.hindiStoryScores[idx] || 0;
        const maxPerStory = (story.questions.length * 15) + 20;
        return `
          <button onclick="loadHindiStory(${idx})" class="p-3 rounded-xl border-2 text-sm text-left transition-colors ${isCurrent ? 'bg-sageLight border-sage' : 'bg-cream border-softBorder hover:border-sage'}">
            <div class="font-semibold text-navy flex items-center justify-between gap-2">
              <span>${idx + 1}. ${story.title}</span>
              ${isDone ? '<span class="text-sage">✓</span>' : ''}
            </div>
            <div class="text-navy/70 mt-1">${isDone ? `${score} / ${maxPerStory} अंक` : 'अभी तक पूरा नहीं हुआ'}</div>
          </button>
        `;
      }).join('');
    }

    function retryHindiStory() {
      loadHindiStory(hindiState.storyIndex);
    }

    function nextHindiStory() {
      loadHindiStory(getNextUnreadHindiIndex());
    }

    // ---------------------------------------------------------
    // 8. PROGRESS, SCOREBOARD & DAILY HABITS
    // ---------------------------------------------------------
    const DAILY_HABITS = [
      { key: 'water', icon: '💧', title: 'Stay Hydrated', desc: 'Drink plenty of water throughout the day.' },
      { key: 'walk', icon: '🚶', title: 'Walk 20–30 Minutes', desc: 'A gentle daily walk boosts blood flow to the brain.' },
      { key: 'sleep', icon: '😴', title: 'Quality Sleep', desc: 'Restful sleep helps lock in the day’s memories.' },
      { key: 'learn', icon: '📖', title: 'Learn Something New', desc: 'Read a page, try a recipe, or practice a puzzle.' },
      { key: 'social', icon: '💬', title: 'Stay Social', desc: 'Chat with a friend, neighbor, or family member.' },
    ];

    const EXERCISE_LABELS = [
      { key: 'memory', icon: '🃏', label: 'Memory Match' },
      { key: 'shopping', icon: '📛', label: 'Names Recall' },
      { key: 'numbers', icon: '🔢', label: 'Number Sequence Focus' },
      { key: 'words', icon: '🔤', label: 'Word Association' },
      { key: 'hindi', icon: '📖', label: 'हिंदी पठन (Hindi Reading)' },
      { key: 'patterns', icon: '🔷', label: 'Pattern & Shape Repeat' },
      { key: 'sudoku', icon: '🔢', label: 'Sudoku 8×8' },
    ];

    // Max points achievable in a single round of each exercise — used as the
    // "expected marks" benchmark (max-per-round × attempts) on the Admin Dashboard.
    // Block Stacker has no hard ceiling (skill-based, unbounded), so its value here
    // is a soft "solid single round" reference point rather than a true maximum.
    const MAX_PER_ROUND = {
      memory: 51,
      shopping: 80,
      numbers: 55,
      words: 25,
      hindi: 65,
      patterns: 40,
      sudoku: 94,
    };

    function renderProgressView() {
      const doneCount = Object.values(appData.todayDone).filter(Boolean).length;
      document.getElementById('prog-total-score').textContent = appData.totalScore || 0;
      document.getElementById('prog-today-score').textContent = appData.todayScore || 0;
      document.getElementById('prog-streak').textContent = appData.streak;
      document.getElementById('prog-today').textContent = `${doneCount} / ${EXERCISE_LABELS.length}`;

      // Render Scoreboard / Best Scores
      const sbEl = document.getElementById('prog-scoreboard');
      const sbItems = [
        { icon: '🃏', name: 'Memory Match', total: appData.scoresByExercise.memory || 0, best: appData.bestMemoryScore ? `${appData.bestMemoryScore} pts` : (appData.bestMemoryMovesEasy ? `${appData.bestMemoryMovesEasy} moves` : '—') },
        { icon: '📛', name: 'Names', total: appData.scoresByExercise.shopping || 0, best: appData.bestShoppingScore ? `${appData.bestShoppingScore} pts` : '—' },
        { icon: '🔢', name: 'Number Sequence', total: appData.scoresByExercise.numbers || 0, best: `${appData.bestNumberSpan} digits` },
        { icon: '🔤', name: 'Word Association', total: appData.scoresByExercise.words || 0, best: appData.bestWordScore ? `${appData.bestWordScore} pts` : '—' },
        { icon: '📖', name: 'हिंदी पठन (Hindi)', total: appData.scoresByExercise.hindi || 0, best: appData.bestHindiScore ? `${appData.bestHindiScore} pts` : '—' },
        { icon: '🔷', name: 'Pattern & Shape Repeat', total: appData.scoresByExercise.patterns || 0, best: `${appData.bestPatternSpan} shapes` },
        { icon: '🔢', name: 'Sudoku 8×8', total: appData.scoresByExercise.sudoku || 0, best: appData.bestSudokuScore ? `${appData.bestSudokuScore} pts` : '—' },
      ];
      sbEl.innerHTML = sbItems.map(item => `
        <div class="bg-white border-2 border-softBorder rounded-2xl p-4 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <span class="text-2xl">${item.icon}</span>
            <div>
              <div class="font-bold text-navy text-sm sm:text-base">${item.name}</div>
              <div class="text-xs text-navy/65">Best: ${item.best}</div>
            </div>
          </div>
          <div class="text-right">
            <div class="font-bold text-lg text-amberWarm">${item.total}</div>
            <div class="text-xs text-navy/60">pts</div>
          </div>
        </div>
      `).join('');

      // Render today's exercises
      const exList = document.getElementById('prog-exercise-list');
      exList.innerHTML = '';
      EXERCISE_LABELS.forEach(ex => {
        const done = appData.todayDone[ex.key];
        const btn = document.createElement('button');
        btn.onclick = () => navigateTo(ex.key);
        btn.className = `p-4 rounded-2xl border-2 flex items-center justify-between text-left transition ${
          done
            ? 'bg-sageLight border-sage/40 text-navy'
            : 'bg-white border-softBorder text-navy hover:border-sage'
        }`;
        btn.innerHTML = `
          <div class="flex items-center gap-3 font-semibold">
            <span class="text-2xl">${ex.icon}</span>
            <span>${ex.label}</span>
          </div>
          <span class="font-bold text-sm px-3 py-1 rounded-full ${done ? 'bg-sage text-white' : 'bg-creamDark text-navy/70'}">
            ${done ? '✓ Done' : 'Play'}
          </span>
        `;
        exList.appendChild(btn);
      });

      // Render interactive daily habits
      const habitsEl = document.getElementById('habits-list');
      habitsEl.innerHTML = '';
      let habitsChecked = 0;

      DAILY_HABITS.forEach(h => {
        const isChecked = !!appData.habitsToday[h.key];
        if (isChecked) habitsChecked += 1;

        const row = document.createElement('button');
        row.onclick = () => toggleHabit(h.key);
        row.className = `w-full p-4 rounded-2xl border-2 flex items-center gap-4 text-left transition ${
          isChecked
            ? 'bg-sageLight border-sage/40'
            : 'bg-white border-softBorder hover:border-sage'
        }`;
        row.innerHTML = `
          <div class="w-8 h-8 rounded-xl border-2 flex items-center justify-center shrink-0 font-bold ${
            isChecked ? 'bg-sage border-sage text-white' : 'bg-cream border-navy/25 text-transparent'
          }">
            ✓
          </div>
          <div class="text-2xl shrink-0">${h.icon}</div>
          <div class="flex-1">
            <div class="font-bold text-navy ${isChecked ? 'line-through opacity-75' : ''}">${h.title}</div>
            <div class="text-sm text-navy/75">${h.desc}</div>
          </div>
        `;
        habitsEl.appendChild(row);
      });

      document.getElementById('habits-done-badge').textContent = `${habitsChecked} / ${DAILY_HABITS.length} checked`;
      showResetConfirm(false);
    }

    function showResetConfirm(confirming) {
      const container = document.getElementById('reset-controls');
      if (!container) return;
      if (confirming) {
        container.innerHTML = `
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-sm font-semibold text-navy mr-1">Are you sure?</span>
            <button onclick="resetAllProgress()" class="px-4 py-2 rounded-xl bg-amberWarm text-white font-bold hover:opacity-95 transition">
              Yes, Reset
            </button>
            <button onclick="showResetConfirm(false)" class="px-4 py-2 rounded-xl bg-white border-2 border-softBorder text-navy font-semibold hover:bg-creamDark transition">
              Cancel
            </button>
          </div>
        `;
      } else {
        container.innerHTML = `
          <button onclick="showResetConfirm(true)" class="px-5 py-2.5 rounded-xl bg-white border-2 border-amberWarm/50 text-amberWarm font-semibold hover:bg-amberLight transition">
            Reset Progress
          </button>
        `;
      }
    }

    function resetAllProgress() {
      // Preserve font size plus everything that gates Level 1/2 progress and
      // per-item completion locks — only an admin's "Reset Level Progress"
      // action is allowed to touch those. This button only clears points,
      // streaks, and daily checkmarks.
      const savedFontSize = appData.fontSize || 'normal';
      const savedExerciseLevel = { ...appData.exerciseLevel };
      const savedMemoryThemeScores = { ...appData.memoryThemeScores };
      const savedShoppingListScores = { ...appData.shoppingListScores };
      const savedShoppingListPerfect = [...(appData.shoppingListPerfect || [])];
      const savedWordSetScores = { ...appData.wordSetScores };
      const savedHindiStoryScores = { ...appData.hindiStoryScores };
      const savedHindiCompletedStories = [...(appData.rotation.hindiCompletedStories || [])];
      const savedNumberMaxLevelClears = appData.numberMaxLevelClears || 0;
      const savedPatternMaxLevelClears = appData.patternMaxLevelClears || 0;
      const savedBestSudokuSolved = appData.bestSudokuSolved || 0;

      appData = getDefaultData();
      appData.fontSize = savedFontSize;
      appData.exerciseLevel = savedExerciseLevel;
      appData.memoryThemeScores = savedMemoryThemeScores;
      appData.shoppingListScores = savedShoppingListScores;
      appData.shoppingListPerfect = savedShoppingListPerfect;
      appData.wordSetScores = savedWordSetScores;
      appData.hindiStoryScores = savedHindiStoryScores;
      appData.rotation.hindiCompletedStories = savedHindiCompletedStories;
      appData.numberMaxLevelClears = savedNumberMaxLevelClears;
      appData.patternMaxLevelClears = savedPatternMaxLevelClears;
      appData.bestSudokuSolved = savedBestSudokuSolved;

      saveData();
      updateDashboardUI();
      renderProgressView();
    }

    function toggleHabit(key) {
      appData.habitsToday[key] = !appData.habitsToday[key];
      saveData();
      renderProgressView();
    }

    // ---------------------------------------------------------
    // 9. ADMIN DASHBOARD (All Users' Progress)
    // ---------------------------------------------------------
    function getBestScore(d) {
      return Math.max(
        d.bestMemoryScore || 0,
        d.bestShoppingScore || 0,
        d.bestWordScore || 0,
        d.bestHindiScore || 0,
        (d.bestPatternSpan || 0) * 5,
        d.bestSudokuScore || 0
      );
    }

    function formatAdminLastActive(d) {
      if (!d.lastActiveTimestamp) return d.lastActiveDate || '—';
      const dt = new Date(d.lastActiveTimestamp);
      if (isNaN(dt.getTime())) return d.lastActiveDate || '—';
      const day = String(dt.getDate()).padStart(2, '0');
      const month = String(dt.getMonth() + 1).padStart(2, '0');
      const hours = String(dt.getHours()).padStart(2, '0');
      const minutes = String(dt.getMinutes()).padStart(2, '0');
      return `${day}-${month}-${dt.getFullYear()} ${hours}:${minutes}`;
    }

    function renderAdminActivityDetail(d, rowId, email) {
      const doneObj = d.todayDone || {};
      const pendingLabels = EXERCISE_LABELS.filter(ex => !doneObj[ex.key]).map(ex => ex.label);

      const activityRows = EXERCISE_LABELS.map(ex => {
        const score = (d.scoresByExercise && d.scoresByExercise[ex.key]) || 0;
        let attempts = (d.attemptsByExercise && d.attemptsByExercise[ex.key]) || 0;
        // Attempt tracking was added after some scores were already earned;
        // estimate at least 1 attempt so old activity doesn't show "Expected" as 0.
        if (attempts === 0 && score > 0) attempts = 1;
        const expected = attempts * (MAX_PER_ROUND[ex.key] || 0);
        const completed = doneObj[ex.key] ? '✓ Yes' : '— Not yet';
        return `
          <tr class="border-b border-softBorder/60">
            <td class="py-1.5 pr-4 text-navy/85">${ex.icon} ${ex.label}</td>
            <td class="py-1.5 pr-4">${completed}</td>
            <td class="py-1.5 pr-4 font-semibold text-navy">${score} / ${expected}</td>
            <td class="py-1.5 pr-4">${attempts}</td>
          </tr>
        `;
      }).join('');

      return `
        <tr id="${rowId}" class="hidden bg-cream/60">
          <td colspan="7" class="py-4 px-4">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
              <p class="text-sm font-bold text-navy">
                Pending today: ${pendingLabels.length ? pendingLabels.join(', ') : 'All exercises completed today! 🎉'}
              </p>
              <div class="flex flex-wrap gap-2">
                <button onclick="adminUnlockLevel2ForUser('${email}')" class="px-3 py-1.5 rounded-lg bg-amberWarm text-white text-xs font-semibold hover:opacity-90 transition shrink-0">
                  🔓 Unlock Level 2
                </button>
                <button onclick="adminShowResetLevelConfirm('${rowId}', '${email}')" class="px-3 py-1.5 rounded-lg bg-white border-2 border-softBorder text-navy text-xs font-semibold hover:bg-creamDark transition shrink-0">
                  ↺ Reset Level Progress
                </button>
                <button onclick="adminShowDeleteConfirm('${rowId}', '${email}')" class="px-3 py-1.5 rounded-lg bg-white border-2 border-amberWarm/50 text-amberWarm text-xs font-semibold hover:bg-amberLight transition shrink-0">
                  🗑️ Delete User
                </button>
              </div>
            </div>
            <div id="admin-confirm-${rowId}" class="hidden mb-3"></div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-sm">
                <thead>
                  <tr class="border-b border-softBorder">
                    <th class="py-1.5 pr-4 font-bold text-navy/70">Activity</th>
                    <th class="py-1.5 pr-4 font-bold text-navy/70">Completed Today</th>
                    <th class="py-1.5 pr-4 font-bold text-navy/70">Score / Expected (lifetime)</th>
                    <th class="py-1.5 pr-4 font-bold text-navy/70">Attempts (lifetime)</th>
                  </tr>
                </thead>
                <tbody>${activityRows}</tbody>
              </table>
            </div>
          </td>
        </tr>
      `;
    }

    async function adminUnlockLevel2ForUser(email) {
      // Only the admin account can write another user's exerciseLevel — this
      // button only renders inside the admin-gated dashboard, but the check
      // is repeated here since the write itself should never run otherwise.
      if (!ADMIN_EMAILS.includes(currentUserEmail)) return;

      const statusEl = document.getElementById('admin-status');
      try {
        const remote = await window.fbLoadUserData(email);
        if (!remote) {
          if (statusEl) statusEl.textContent = `Could not find saved data for ${email}.`;
          return;
        }
        remote.exerciseLevel = {
          memory: 2, shopping: 2, numbers: 2, words: 2, hindi: 2, patterns: 2, sudoku: 2,
        };
        await window.fbSaveUserData(email, remote);
        if (statusEl) statusEl.textContent = `✅ Level 2 unlocked for ${email}.`;
      } catch (e) {
        if (statusEl) statusEl.textContent = `Could not unlock Level 2 for ${email}: ${e.message || e}`;
      }
    }

    function adminShowResetLevelConfirm(rowId, email) {
      if (!ADMIN_EMAILS.includes(currentUserEmail)) return;
      const container = document.getElementById(`admin-confirm-${rowId}`);
      if (!container) return;
      container.classList.remove('hidden');
      container.innerHTML = `
        <div class="flex flex-wrap items-center gap-2 bg-amberLight border-2 border-amberWarm/40 rounded-xl p-2.5">
          <span class="text-sm font-semibold text-navy">Reset ${email}'s level progress back to Level 1 on every exercise?</span>
          <button onclick="adminResetLevelProgressForUser('${email}', '${rowId}')" class="px-3 py-1.5 rounded-lg bg-amberWarm text-white text-xs font-bold hover:opacity-90 transition">
            Yes, Reset
          </button>
          <button onclick="document.getElementById('admin-confirm-${rowId}').classList.add('hidden')" class="px-3 py-1.5 rounded-lg bg-white border-2 border-softBorder text-navy text-xs font-semibold hover:bg-creamDark transition">
            Cancel
          </button>
        </div>
      `;
    }

    function adminShowDeleteConfirm(rowId, email) {
      if (!ADMIN_EMAILS.includes(currentUserEmail)) return;
      const container = document.getElementById(`admin-confirm-${rowId}`);
      if (!container) return;
      container.classList.remove('hidden');
      container.innerHTML = `
        <div class="flex flex-wrap items-center gap-2 bg-amberLight border-2 border-amberWarm/40 rounded-xl p-2.5">
          <span class="text-sm font-semibold text-navy">Permanently delete all of ${email}'s saved data? This cannot be undone.</span>
          <button onclick="adminDeleteUser('${email}')" class="px-3 py-1.5 rounded-lg bg-amberWarm text-white text-xs font-bold hover:opacity-90 transition">
            Yes, Delete
          </button>
          <button onclick="document.getElementById('admin-confirm-${rowId}').classList.add('hidden')" class="px-3 py-1.5 rounded-lg bg-white border-2 border-softBorder text-navy text-xs font-semibold hover:bg-creamDark transition">
            Cancel
          </button>
        </div>
      `;
    }

    async function adminResetLevelProgressForUser(email, rowId) {
      if (!ADMIN_EMAILS.includes(currentUserEmail)) return;
      const statusEl = document.getElementById('admin-status');
      try {
        const remote = await window.fbLoadUserData(email);
        if (!remote) {
          if (statusEl) statusEl.textContent = `Could not find saved data for ${email}.`;
          return;
        }
        remote.exerciseLevel = {
          memory: 1, shopping: 1, numbers: 1, words: 1, hindi: 1, patterns: 1, sudoku: 1,
        };
        remote.memoryThemeScores = {};
        remote.shoppingListScores = {};
        remote.shoppingListPerfect = [];
        remote.wordSetScores = {};
        remote.hindiStoryScores = {};
        remote.numberMaxLevelClears = 0;
        remote.patternMaxLevelClears = 0;
        remote.bestSudokuSolved = 0;
        if (remote.rotation) remote.rotation.hindiCompletedStories = [];

        await window.fbSaveUserData(email, remote);
        if (statusEl) statusEl.textContent = `✅ Level progress reset to Level 1 for ${email}.`;
        const confirmEl = document.getElementById(`admin-confirm-${rowId}`);
        if (confirmEl) confirmEl.classList.add('hidden');
      } catch (e) {
        if (statusEl) statusEl.textContent = `Could not reset level progress for ${email}: ${e.message || e}`;
      }
    }

    async function adminDeleteUser(email) {
      if (!ADMIN_EMAILS.includes(currentUserEmail)) return;
      const statusEl = document.getElementById('admin-status');
      try {
        await window.fbDeleteUser(email);
        if (statusEl) statusEl.textContent = `🗑️ Deleted ${email}.`;
        renderAdminView();
      } catch (e) {
        if (statusEl) statusEl.textContent = `Could not delete ${email}: ${e.message || e}`;
      }
    }

    async function renderAdminView() {
      const statusEl = document.getElementById('admin-status');
      const bodyEl = document.getElementById('admin-table-body');
      if (!statusEl || !bodyEl) return;

      statusEl.textContent = 'Loading...';
      bodyEl.innerHTML = '';

      try {
        const users = await window.fbLoadAllUsers();
        statusEl.textContent = `${users.length} user${users.length === 1 ? '' : 's'} found.`;

        bodyEl.innerHTML = users.map((u, idx) => {
          const d = u.data || {};
          const doneCount = EXERCISE_LABELS.filter(ex => (d.todayDone || {})[ex.key]).length;
          const detailRowId = `admin-detail-${idx}`;
          return `
            <tr class="border-b border-softBorder">
              <td class="py-2 pr-4 font-semibold text-navy">${u.email}</td>
              <td class="py-2 pr-4 text-amberWarm font-bold">${d.totalScore || 0}</td>
              <td class="py-2 pr-4 text-sage font-bold">${getBestScore(d)}</td>
              <td class="py-2 pr-4">${d.streak || 0} 🔥</td>
              <td class="py-2 pr-4">${doneCount} / ${EXERCISE_LABELS.length}</td>
              <td class="py-2 pr-4 text-navy/70">${formatAdminLastActive(d)}</td>
              <td class="py-2 pr-4">
                <button onclick="document.getElementById('${detailRowId}').classList.toggle('hidden')" class="text-sage font-semibold hover:underline text-sm">
                  View Details
                </button>
              </td>
            </tr>
            ${renderAdminActivityDetail(d, detailRowId, u.email)}
          `;
        }).join('');
      } catch (e) {
        statusEl.textContent = 'Could not load user data. Check your connection and Firestore rules.';
      }
    }

    // ---------------------------------------------------------
    // 10. INITIALIZE ON LOAD
    // ---------------------------------------------------------
    window.addEventListener('DOMContentLoaded', () => {
      setFontSize(appData.fontSize || 'normal');
      if (currentUserEmail) {
        bootWithEmail(currentUserEmail);
      } else {
        document.getElementById('login-gate').classList.remove('hidden');
      }
    });
