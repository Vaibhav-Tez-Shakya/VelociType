/* VelociType Core Typing Engine, Dynamic Words, Ghost Racer & Modes */

(() => {
  "use strict";

  const STORAGE_KEYS = {
    theme: "velocitype_theme",
    caretStyle: "velocitype_caret_style",
    confidence: "velocitype_confidence",
    keyboard: "velocitype_keyboard",
    ghost: "velocitype_ghost",
    difficulty: "velocitype_difficulty",
    suddenDeath: "velocitype_sudden_death",
    pbs: "velocitype_pbs",
    runs: "velocitype_runs",
    streak: "velocitype_streak",
    customText: "velocitype_custom_text",
    playerName: "velocitype_player_name",
    roomCode: "velocitype_room_code",
  };

  const MODE_VALUES = {
    time: [15, 30, 60],
    words: [10, 25, 50],
    quote: [1],
    code: ["python", "javascript", "html", "cpp"],
    daily: [1],
    custom: [1],
    weak: [1],
  };

  const CODE_LABELS = {
    python: "python",
    javascript: "js",
    html: "html",
    cpp: "c++",
  };

  const state = {
    mode: "time",
    modeValue: 15,
    codeLang: "python",
    punctuation: false,
    numbers: false,
    confidenceMode: false,
    suddenDeath: false,
    difficulty: "standard",
    showKeyboard: true,
    caretStyle: "line",
    ghostSetting: "0",
    theme: "midnight",
    focusChars: "",

    words: [],
    quoteSource: null,
    wordIndex: 0,
    typedWords: [],
    isAppendingWords: false,

    started: false,
    finished: false,
    startTime: null,
    timerId: null,
    sampleTimerId: null,
    ghostTimerId: null,
    timeLeft: 15,
    elapsedSeconds: 0,

    totalKeystrokes: 0,
    correctKeystrokes: 0,
    wpmTimeline: [],
    missedKeys: {},
    keyStats: {},
    lastResult: null,
    user: null,
    authMode: "login",
    playerName: "Guest",
    roomCode: null,
    customGhostWpm: 0,
    drawerOpen: false,
    activeRankTab: "global",
    roomPollId: null,
    roomWs: null,
    tabPressed: false,
  };

  // DOM References
  const el = {
    html: document.documentElement,
    typingView: document.getElementById("typing-view"),
    resultsView: document.getElementById("results-view"),
    typingBox: document.getElementById("typing-box"),
    wordsContainer: document.getElementById("words-container"),
    caret: document.getElementById("caret"),
    ghostCaret: document.getElementById("ghost-caret"),
    focusOverlay: document.getElementById("focus-overlay"),
    progressFill: document.getElementById("progress-fill"),
    hudCounter: document.getElementById("hud-counter"),
    hudUnit: document.getElementById("hud-unit"),
    liveWpm: document.getElementById("live-wpm"),
    liveAcc: document.getElementById("live-acc"),
    capsWarning: document.getElementById("capslock-warning"),
    testModeGroup: document.getElementById("test-mode-group"),
    modeIndicator: document.getElementById("mode-indicator"),
    modeValuesGroup: document.getElementById("mode-values-group"),
    modifierToggles: document.getElementById("modifier-toggles"),
    keyboardToggle: document.getElementById("keyboard-toggle"),
    virtualKeyboard: document.getElementById("virtual-keyboard"),
    confidenceToggle: document.getElementById("confidence-toggle"),
    confidenceState: document.getElementById("confidence-state"),
    suddenDeathToggle: document.getElementById("sudden-death-toggle"),
    suddenDeathState: document.getElementById("sudden-death-state"),
    difficultySelect: document.getElementById("difficulty-select"),
    ghostPaceSelect: document.getElementById("ghost-pace-select"),
    caretStyleSelect: document.getElementById("caret-style-select"),
    liveRaceBar: document.getElementById("live-race-bar"),
    liveRaceCode: document.getElementById("live-race-code"),
    liveRacePlayers: document.getElementById("live-race-players"),
    themeSwatches: document.getElementById("theme-swatches"),
    customTextPanel: document.getElementById("custom-text-panel"),
    customTextInput: document.getElementById("custom-text-input"),
    customTextApply: document.getElementById("custom-text-apply"),
    restartBtn: document.getElementById("restart-btn"),
    brandReset: document.getElementById("brand-reset"),
    nextTestBtn: document.getElementById("next-test-btn"),
    downloadScorecardBtn: document.getElementById("download-scorecard-btn"),
    rankingsToggleBtn: document.getElementById("rankings-toggle-btn"),
    drawerBackdrop: document.getElementById("drawer-backdrop"),
    rankingsDrawer: document.getElementById("rankings-drawer"),
    drawerCloseBtn: document.getElementById("drawer-close-btn"),
    playerNameInput: document.getElementById("player-name-input"),
    activeRoomPill: document.getElementById("active-room-pill"),
    globalTabPanel: document.getElementById("global-tab-panel"),
    friendsTabPanel: document.getElementById("friends-tab-panel"),
    historyTabPanel: document.getElementById("history-tab-panel"),
    historySparkline: document.getElementById("history-sparkline"),
    historySummary: document.getElementById("history-summary"),
    myHistoryList: document.getElementById("my-history-list"),
    lbScopeSelect: document.getElementById("lb-scope-select"),
    lbModeSelect: document.getElementById("lb-mode-select"),
    lbRefreshBtn: document.getElementById("lb-refresh-btn"),
    myRankBanner: document.getElementById("my-rank-banner"),
    globalLbList: document.getElementById("global-lb-list"),
    createRoomBtn: document.getElementById("create-room-btn"),
    joinRoomInput: document.getElementById("join-room-input"),
    joinRoomBtn: document.getElementById("join-room-btn"),
    roomStatusBar: document.getElementById("room-status-bar"),
    roomCodeDisplay: document.getElementById("room-code-display"),
    copyRoomLinkBtn: document.getElementById("copy-room-link-btn"),
    leaveRoomBtn: document.getElementById("leave-room-btn"),
    roomLbList: document.getElementById("room-lb-list"),
    authToggleBtn: document.getElementById("auth-toggle-btn"),
    authBtnLabel: document.getElementById("auth-btn-label"),
    drawerAccountBar: document.getElementById("drawer-account-bar"),
    drawerUsername: document.getElementById("drawer-username"),
    drawerLogoutBtn: document.getElementById("drawer-logout-btn"),
    drawerGuestBar: document.getElementById("drawer-guest-bar"),
    drawerSigninBtn: document.getElementById("drawer-signin-btn"),
    authBackdrop: document.getElementById("auth-backdrop"),
    authModal: document.getElementById("auth-modal"),
    authCloseBtn: document.getElementById("auth-close-btn"),
    authForm: document.getElementById("auth-form"),
    authUsername: document.getElementById("auth-username"),
    authPassword: document.getElementById("auth-password"),
    authPwToggle: document.getElementById("auth-pw-toggle"),
    authError: document.getElementById("auth-error"),
    authSubmitBtn: document.getElementById("auth-submit-btn"),
    settingsToggleBtn: document.getElementById("settings-toggle-btn"),
    settingsPopover: document.getElementById("settings-popover"),
    sideRank: document.getElementById("side-rank"),
    sideModePb: document.getElementById("side-mode-pb"),
    sideAllPb: document.getElementById("side-all-pb"),
    sideRuns: document.getElementById("side-runs"),
    sideStreak: document.getElementById("side-streak"),
    liveSparkline: document.getElementById("live-sparkline"),
    weakKeysList: document.getElementById("weak-keys-list"),
    practiceWeakBtn: document.getElementById("practice-weak-btn"),
    telCorrect: document.getElementById("tel-correct"),
    telErrors: document.getElementById("tel-errors"),
    telWords: document.getElementById("tel-words"),
    resWpm: document.getElementById("res-wpm"),
    resAcc: document.getElementById("res-acc"),
    resRaw: document.getElementById("res-raw"),
    resChars: document.getElementById("res-chars"),
    resConsistency: document.getElementById("res-consistency"),
    resPb: document.getElementById("res-pb"),
    resTime: document.getElementById("res-time"),
    rankBadge: document.getElementById("rank-badge"),
    pbBadge: document.getElementById("pb-badge"),
    resultsModeLabel: document.getElementById("results-mode-label"),
    quoteSource: document.getElementById("quote-source"),
    wpmChart: document.getElementById("wpm-chart"),
    pbFooter: document.getElementById("pb-footer"),
  };

  // --- Preferences ---
  function loadPreferences() {
    let savedTheme = localStorage.getItem(STORAGE_KEYS.theme) || "midnight";
    if (savedTheme === "nord") {
      savedTheme = "tokyo";
      localStorage.setItem(STORAGE_KEYS.theme, savedTheme);
    }
    applyTheme(savedTheme, false);

    const savedCaret = localStorage.getItem(STORAGE_KEYS.caretStyle) || "line";
    state.caretStyle = savedCaret;
    el.caret.setAttribute("data-style", savedCaret);
    el.caretStyleSelect.value = savedCaret;

    const savedGhost = localStorage.getItem(STORAGE_KEYS.ghost) || "0";
    state.ghostSetting = savedGhost;
    el.ghostPaceSelect.value = savedGhost;

    const savedConfidence = localStorage.getItem(STORAGE_KEYS.confidence);
    state.confidenceMode = savedConfidence === "true";
    updateConfidenceUI();

    const savedSudden = localStorage.getItem(STORAGE_KEYS.suddenDeath);
    state.suddenDeath = savedSudden === "true";
    updateSuddenDeathUI();

    const savedDiff = localStorage.getItem(STORAGE_KEYS.difficulty) || "standard";
    state.difficulty = savedDiff;
    el.difficultySelect.value = savedDiff;

    const savedKeyboard = localStorage.getItem(STORAGE_KEYS.keyboard);
    state.showKeyboard = savedKeyboard === null ? true : savedKeyboard === "true";
    updateKeyboardUI();

    const savedCustom = localStorage.getItem(STORAGE_KEYS.customText);
    if (savedCustom) {
      el.customTextInput.value = savedCustom;
    }

    const savedName = localStorage.getItem(STORAGE_KEYS.playerName) || "";
    state.playerName = savedName || "Guest";
    el.playerNameInput.value = savedName;

    const urlRoom = new URLSearchParams(window.location.search).get("room");
    const savedRoom = urlRoom || localStorage.getItem(STORAGE_KEYS.roomCode);
    if (savedRoom) {
      joinRoomByCode(savedRoom, false);
    }

    updateProfilePanel();
    syncAuthSession();
  }

  function applyTheme(themeName, redraw = true) {
    if (redraw) {
      document.body.classList.remove("theme-switching");
      void document.body.offsetWidth;
      document.body.classList.add("theme-switching");
      setTimeout(() => document.body.classList.remove("theme-switching"), 400);
    }
    state.theme = themeName;
    el.html.setAttribute("data-theme", themeName);
    el.themeSwatches.querySelectorAll("[data-theme-option]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.themeOption === themeName);
    });
    if (redraw) {
      drawSparkline();
      if (state.finished) drawWpmChart();
    }
  }

  function updateConfidenceUI() {
    el.confidenceState.textContent = state.confidenceMode ? "ON" : "OFF";
    el.confidenceToggle.classList.toggle("active", state.confidenceMode);
  }

  function updateSuddenDeathUI() {
    el.suddenDeathState.textContent = state.suddenDeath ? "ON" : "OFF";
    el.suddenDeathToggle.classList.toggle("active", state.suddenDeath);
  }

  function updateKeyboardUI() {
    el.keyboardToggle.classList.toggle("active", state.showKeyboard);
    el.virtualKeyboard.classList.toggle("hidden", !state.showKeyboard);
  }

  function updateModeIndicator() {
    if (!el.modeIndicator) return;
    const activeBtn = el.testModeGroup.querySelector(".mode-btn.active");
    if (!activeBtn) {
      el.modeIndicator.style.opacity = "0";
      return;
    }
    el.modeIndicator.style.opacity = "1";
    el.modeIndicator.style.width = `${activeBtn.offsetWidth}px`;
    el.modeIndicator.style.transform = `translateX(${activeBtn.offsetLeft}px)`;
  }

  function recordKeyStat(key, isCorrect) {
    const normalized = key.toLowerCase();
    const stat = state.keyStats[normalized] || { hits: 0, misses: 0 };
    if (isCorrect) stat.hits++;
    else stat.misses++;
    state.keyStats[normalized] = stat;

    const keyEl = el.virtualKeyboard.querySelector(`[data-key="${CSS.escape(normalized)}"]`);
    if (!keyEl) return;
    const total = stat.hits + stat.misses;
    keyEl.classList.remove("heat-good", "heat-warn", "heat-bad");
    if (total < 2) return;
    const acc = stat.hits / total;
    if (acc >= 0.9) keyEl.classList.add("heat-good");
    else if (acc >= 0.7) keyEl.classList.add("heat-warn");
    else keyEl.classList.add("heat-bad");
  }

  function clearKeyHeatmap() {
    el.virtualKeyboard
      .querySelectorAll(".kb-key")
      .forEach((k) => k.classList.remove("heat-good", "heat-warn", "heat-bad"));
  }

  function flashVirtualKey(key, isCorrect) {
    recordKeyStat(key, isCorrect);
    if (!state.showKeyboard) return;
    const normalized = key.toLowerCase();
    const keyEl = el.virtualKeyboard.querySelector(`[data-key="${CSS.escape(normalized)}"]`);
    if (!keyEl) return;

    const cls = isCorrect ? "hit" : "miss";
    keyEl.classList.remove("hit", "miss");
    void keyEl.offsetWidth;
    keyEl.classList.add(cls);
    setTimeout(() => keyEl.classList.remove(cls), 140);
  }

  // --- Fetching Words & Dynamic Appending ---
  async function loadWords() {
    if (state.mode === "custom") {
      const raw = (el.customTextInput.value || "").trim();
      const parsed = raw ? raw.split(/\s+/).slice(0, 200) : [
        "Paste", "your", "own", "text", "above", "and", "click", "Use", "Custom", "Text."
      ];
      state.words = parsed;
      state.quoteSource = "Custom Text";
      state.typedWords = state.words.map(() => "");
      renderWords();
      return;
    }

    const count = state.mode === "words" ? state.modeValue : 80;
    const params = new URLSearchParams({
      mode: state.mode,
      count: String(count),
      punctuation: String(state.punctuation),
      numbers: String(state.numbers),
      language: state.codeLang,
      focus: state.focusChars,
      difficulty: state.difficulty,
    });

    try {
      const response = await fetch(`/api/words?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch words");
      const data = await response.json();
      state.words = data.words || [];
      state.quoteSource = data.source || null;
    } catch {
      state.words = [
        "velocity", "rhythm", "keyboard", "focus", "practice", "stream",
        "accuracy", "speed", "python", "fastapi", "minimal", "signal",
      ];
      state.quoteSource = null;
    }

    state.typedWords = state.words.map(() => "");
    renderWords();
  }

  async function maybeAppendMoreWords() {
    if (state.mode !== "time" || state.isAppendingWords || state.finished) return;
    if (state.wordIndex < state.words.length - 15) return;

    state.isAppendingWords = true;
    try {
      const params = new URLSearchParams({
        mode: "time",
        count: "50",
        punctuation: String(state.punctuation),
        numbers: String(state.numbers),
        difficulty: state.difficulty,
      });
      const response = await fetch(`/api/words?${params.toString()}`);
      if (!response.ok) return;
      const data = await response.json();
      const extra = data.words || [];
      if (!extra.length) return;

      const startIdx = state.words.length;
      state.words.push(...extra);
      state.typedWords.push(...extra.map(() => ""));

      const fragment = document.createDocumentFragment();
      extra.forEach((word, offset) => {
        fragment.appendChild(createWordElement(word, startIdx + offset));
      });
      el.wordsContainer.appendChild(fragment);
    } catch {
      // Ignore transient network errors during live append
    } finally {
      state.isAppendingWords = false;
    }
  }

  function createWordElement(word, wIdx) {
    const wordEl = document.createElement("div");
    wordEl.className = "word";
    wordEl.dataset.index = String(wIdx);

    for (let cIdx = 0; cIdx < word.length; cIdx++) {
      const charSpan = document.createElement("span");
      charSpan.className = "letter";
      charSpan.textContent = word[cIdx];
      wordEl.appendChild(charSpan);
    }
    return wordEl;
  }

  function renderWords() {
    el.wordsContainer.innerHTML = "";
    const fragment = document.createDocumentFragment();
    state.words.forEach((word, wIdx) => {
      fragment.appendChild(createWordElement(word, wIdx));
    });

    el.wordsContainer.appendChild(fragment);
    el.wordsContainer.scrollTop = 0;
    updateWordVisuals(0);
    requestAnimationFrame(() => {
      positionCaret();
      positionGhostCaret(0);
    });
  }

  function updateWordVisuals(wIdx) {
    const wordEl = el.wordsContainer.children[wIdx];
    if (!wordEl) return;

    const target = state.words[wIdx];
    const typed = state.typedWords[wIdx] || "";

    wordEl.querySelectorAll(".letter.extra").forEach((node) => node.remove());

    const baseLetters = wordEl.querySelectorAll(".letter");
    for (let i = 0; i < target.length; i++) {
      const span = baseLetters[i];
      span.classList.remove("correct", "incorrect");
      if (i < typed.length) {
        span.classList.add(typed[i] === target[i] ? "correct" : "incorrect");
      }
    }

    if (typed.length > target.length) {
      for (let i = target.length; i < typed.length; i++) {
        const extraSpan = document.createElement("span");
        extraSpan.className = "letter extra incorrect";
        extraSpan.textContent = typed[i];
        wordEl.appendChild(extraSpan);
      }
    }

    wordEl.classList.toggle("active", wIdx === state.wordIndex);
    wordEl.classList.toggle(
      "word-error",
      wIdx < state.wordIndex && typed !== target
    );
  }

  function positionCaret() {
    if (state.finished) return;
    const wordEl = el.wordsContainer.children[state.wordIndex];
    if (!wordEl) return;

    const typed = state.typedWords[state.wordIndex] || "";
    const letters = wordEl.querySelectorAll(".letter");
    const boxRect = el.typingBox.getBoundingClientRect();

    let targetRect;
    let placeAtEnd = false;

    if (typed.length < letters.length) {
      targetRect = letters[typed.length].getBoundingClientRect();
    } else if (letters.length > 0) {
      targetRect = letters[letters.length - 1].getBoundingClientRect();
      placeAtEnd = true;
    } else {
      targetRect = wordEl.getBoundingClientRect();
    }

    const left = (placeAtEnd ? targetRect.right : targetRect.left) - boxRect.left;
    const top = targetRect.top - boxRect.top;

    el.caret.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    el.caret.style.height = `${Math.round(targetRect.height || 28)}px`;
    if (state.caretStyle === "block" || state.caretStyle === "underline") {
      el.caret.style.width = `${Math.round(targetRect.width || 15)}px`;
    } else {
      el.caret.style.width = "";
    }

    const wordTopRelative = wordEl.offsetTop - el.wordsContainer.scrollTop;
    const lineHeight = wordEl.offsetHeight || 38;
    if (wordTopRelative > lineHeight * 2) {
      el.wordsContainer.scrollTop += lineHeight;
      requestAnimationFrame(positionCaret);
    }
  }

  // --- 1v1 Ghost / Pace Racer ---
  function getGhostWpm() {
    if (state.customGhostWpm > 0) return state.customGhostWpm;
    if (state.ghostSetting === "0") return 0;
    if (state.ghostSetting === "pb") {
      const pbs = JSON.parse(localStorage.getItem(STORAGE_KEYS.pbs) || "{}");
      const modeKey = `${state.mode}-${state.modeValue}`;
      return pbs[modeKey] || 60;
    }
    return Number(state.ghostSetting) || 0;
  }

  function positionGhostCaret(charOffset) {
    const ghostWpm = getGhostWpm();
    if (!ghostWpm || state.finished) {
      el.ghostCaret.classList.add("hidden");
      return;
    }
    el.ghostCaret.classList.remove("hidden");

    let remaining = Math.max(0, Math.floor(charOffset));
    let gWordIdx = 0;
    while (gWordIdx < state.words.length - 1 && remaining > state.words[gWordIdx].length) {
      remaining -= state.words[gWordIdx].length + 1;
      gWordIdx++;
    }

    const wordEl = el.wordsContainer.children[gWordIdx];
    if (!wordEl) return;

    const letters = wordEl.querySelectorAll(".letter:not(.extra)");
    const boxRect = el.typingBox.getBoundingClientRect();
    let targetRect;
    let atEnd = false;

    if (remaining < letters.length) {
      targetRect = letters[remaining].getBoundingClientRect();
    } else if (letters.length > 0) {
      targetRect = letters[letters.length - 1].getBoundingClientRect();
      atEnd = true;
    } else {
      targetRect = wordEl.getBoundingClientRect();
    }

    const left = (atEnd ? targetRect.right : targetRect.left) - boxRect.left;
    const top = targetRect.top - boxRect.top;

    // Hide ghost caret if it has scrolled outside the visible word container
    const containerRect = el.wordsContainer.getBoundingClientRect();
    if (targetRect.top < containerRect.top - 4 || targetRect.bottom > containerRect.bottom + 4) {
      el.ghostCaret.classList.add("hidden");
      return;
    }

    el.ghostCaret.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    el.ghostCaret.style.height = `${Math.round(targetRect.height || 28)}px`;
  }

  // --- Metrics, Telemetry & Sparkline ---
  function computeCharStats() {
    let correctChars = 0;
    let incorrectChars = 0;
    let extraChars = 0;
    let missedChars = 0;

    const lastIndex = state.finished
      ? Math.min(state.wordIndex, state.words.length - 1)
      : state.wordIndex;

    for (let i = 0; i <= lastIndex; i++) {
      const target = state.words[i];
      const typed = state.typedWords[i] || "";
      if (!target) continue;

      const minLen = Math.min(target.length, typed.length);
      for (let j = 0; j < minLen; j++) {
        if (typed[j] === target[j]) {
          correctChars++;
        } else {
          incorrectChars++;
        }
      }

      if (typed.length > target.length) {
        extraChars += typed.length - target.length;
      } else if (i < state.wordIndex && typed.length < target.length) {
        missedChars += target.length - typed.length;
      }

      if (i < state.wordIndex) {
        correctChars++;
      }
    }

    return { correctChars, incorrectChars, extraChars, missedChars };
  }

  function calculateMetrics() {
    const elapsedMin = state.startTime
      ? Math.max((Date.now() - state.startTime) / 60000, 1 / 60)
      : 1 / 60;
    const stats = computeCharStats();
    const wpm = Math.round((stats.correctChars / 5) / elapsedMin);
    const totalTyped =
      stats.correctChars + stats.incorrectChars + stats.extraChars;
    const rawWpm = Math.round((totalTyped / 5) / elapsedMin);
    const accuracy =
      state.totalKeystrokes > 0
        ? Math.round((state.correctKeystrokes / state.totalKeystrokes) * 100)
        : 100;

    return { wpm, rawWpm, accuracy, ...stats };
  }

  function calculateConsistency() {
    const vals = state.wpmTimeline.map((p) => p.wpm);
    if (vals.length < 2) return 100;
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    if (mean <= 0) return 100;
    const variance = vals.reduce((sum, v) => sum + (v - mean) ** 2, 0) / vals.length;
    const cv = Math.sqrt(variance) / mean;
    return Math.max(0, Math.min(100, Math.round((1 - cv) * 100)));
  }

  function getSpeedRank(wpm) {
    if (wpm >= 110) return "Supersonic Bolt";
    if (wpm >= 80) return "Apex Raptor";
    if (wpm >= 55) return "Velocity Sprinter";
    if (wpm >= 35) return "Swift Runner";
    return "Hatchling";
  }

  function updateWeakKeysUI() {
    const entries = Object.entries(state.missedKeys)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    if (!entries.length) {
      el.weakKeysList.innerHTML = `<span class="empty-note">No misses yet</span>`;
      el.practiceWeakBtn.disabled = true;
      return;
    }

    el.weakKeysList.innerHTML = entries
      .map(
        ([ch, count]) =>
          `<span class="weak-key-chip">${ch === " " ? "SPC" : ch.toUpperCase()} <span>&times;${count}</span></span>`
      )
      .join("");
    el.practiceWeakBtn.disabled = false;
  }

  function drawSparkline() {
    const canvas = el.liveSparkline;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 220;
    const height = 84;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue("--accent").trim() || "#38bdf8";
    const border = styles.getPropertyValue("--border").trim() || "rgba(255,255,255,0.08)";

    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height - 10);
    ctx.lineTo(width, height - 10);
    ctx.stroke();

    const points = state.wpmTimeline;
    if (!points.length) return;

    const maxWpm = Math.max(40, ...points.map((p) => p.wpm)) + 10;
    const coords = points.map((pt, idx) => ({
      x: points.length === 1 ? width / 2 : (idx / (points.length - 1)) * (width - 8) + 4,
      y: height - 12 - (pt.wpm / maxWpm) * (height - 22),
    }));

    if (coords.length > 1) {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, `${accent}36`);
      grad.addColorStop(1, `${accent}00`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(coords[0].x, height - 10);
      coords.forEach((c) => ctx.lineTo(c.x, c.y));
      ctx.lineTo(coords[coords.length - 1].x, height - 10);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    coords.forEach((c, idx) => {
      if (idx === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();
  }

  function updateLiveHUD() {
    const metrics = calculateMetrics();
    el.liveWpm.textContent = String(metrics.wpm);
    el.liveAcc.textContent = `${metrics.accuracy}%`;
    el.telCorrect.textContent = String(metrics.correctChars);
    el.telErrors.textContent = String(metrics.incorrectChars + metrics.extraChars);
    el.telWords.textContent = String(state.wordIndex);

    if (state.mode === "time") {
      el.hudCounter.textContent = String(state.timeLeft);
      el.hudUnit.textContent = "sec";
      const pct = ((state.modeValue - state.timeLeft) / state.modeValue) * 100;
      el.progressFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    } else {
      el.hudCounter.textContent = `${state.wordIndex}/${state.words.length}`;
      el.hudUnit.textContent = state.mode === "code" ? state.codeLang : "words";
      const pct = state.words.length ? (state.wordIndex / state.words.length) * 100 : 0;
      el.progressFill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    }

    if (state.started && !state.finished && state.roomCode) {
      const pct = state.mode === "time"
        ? ((state.modeValue - state.timeLeft) / state.modeValue) * 100
        : state.words.length
        ? (state.wordIndex / state.words.length) * 100
        : 0;
      sendRoomLiveUpdate(metrics.wpm, Math.round(pct), false);
    }
  }

  function updateProfilePanel() {
    const pbs = JSON.parse(localStorage.getItem(STORAGE_KEYS.pbs) || "{}");
    const runs = Number(localStorage.getItem(STORAGE_KEYS.runs) || "0");
    const streak = Number(localStorage.getItem(STORAGE_KEYS.streak) || "0");
    const modeKey = `${state.mode}-${state.modeValue}`;
    const modeBest = pbs[modeKey];
    const values = Object.values(pbs);
    const allBest = values.length ? Math.max(...values) : null;

    el.sideModePb.textContent = modeBest !== undefined ? `${modeBest} wpm` : "—";
    el.sideAllPb.textContent = allBest !== null ? `${allBest} wpm` : "—";
    el.sideRuns.textContent = String(runs);
    el.sideStreak.textContent = `${streak}d`;
    el.sideRank.textContent = allBest !== null ? getSpeedRank(allBest) : "Hatchling";
    el.pbFooter.textContent = allBest !== null ? `Best WPM: ${allBest}` : "Best WPM: —";
  }

  function startTest() {
    if (state.started) return;
    state.started = true;
    state.startTime = Date.now();
    state.elapsedSeconds = 0;
    state.wpmTimeline = [];
    document.body.classList.add("is-typing");

    if (state.mode === "time") {
      state.timeLeft = state.modeValue;
      state.timerId = setInterval(() => {
        state.timeLeft--;
        updateLiveHUD();
        if (state.timeLeft <= 0) {
          finishTest();
        }
      }, 1000);
    }

    state.sampleTimerId = setInterval(() => {
      state.elapsedSeconds++;
      const metrics = calculateMetrics();
      state.wpmTimeline.push({ sec: state.elapsedSeconds, wpm: metrics.wpm });
      updateLiveHUD();
      drawSparkline();
    }, 1000);

    const ghostWpm = getGhostWpm();
    if (ghostWpm > 0) {
      state.ghostTimerId = setInterval(() => {
        const elapsedSec = (Date.now() - state.startTime) / 1000;
        const charsPerSec = (ghostWpm * 5) / 60;
        positionGhostCaret(elapsedSec * charsPerSec);
      }, 90);
    }
  }

  async function finishTest() {
    if (state.finished) return;
    state.finished = true;
    clearInterval(state.timerId);
    clearInterval(state.sampleTimerId);
    clearInterval(state.ghostTimerId);
    document.body.classList.remove("is-typing");
    el.progressFill.style.width = "100%";
    el.ghostCaret.classList.add("hidden");

    const durationSeconds = state.startTime
      ? Math.max((Date.now() - state.startTime) / 1000, 1)
      : 1;
    const metrics = calculateMetrics();
    if (
      state.wpmTimeline.length === 0 ||
      state.wpmTimeline[state.wpmTimeline.length - 1].sec < Math.round(durationSeconds)
    ) {
      state.wpmTimeline.push({
        sec: Math.max(1, Math.round(durationSeconds)),
        wpm: metrics.wpm,
      });
    }

    const modeKey = `${state.mode}-${state.modeValue}`;
    const pbs = JSON.parse(localStorage.getItem(STORAGE_KEYS.pbs) || "{}");
    const prevPb = pbs[modeKey] || 0;
    const isNewPb = metrics.wpm > prevPb;
    if (isNewPb) {
      pbs[modeKey] = metrics.wpm;
      localStorage.setItem(STORAGE_KEYS.pbs, JSON.stringify(pbs));
    }

    const runs = Number(localStorage.getItem(STORAGE_KEYS.runs) || "0") + 1;
    localStorage.setItem(STORAGE_KEYS.runs, String(runs));

    const consistency = calculateConsistency();

    el.resWpm.textContent = String(metrics.wpm);
    el.resAcc.textContent = `${metrics.accuracy}%`;
    el.resRaw.textContent = String(metrics.rawWpm);
    el.resChars.textContent = `${metrics.correctChars} / ${metrics.incorrectChars} / ${metrics.extraChars} / ${metrics.missedChars}`;
    el.resConsistency.textContent = `${consistency}%`;
    el.resPb.textContent = `${Math.max(prevPb, metrics.wpm)} wpm`;
    el.resTime.textContent = `${Math.round(durationSeconds)}s`;
    el.rankBadge.textContent = getSpeedRank(metrics.wpm);
    el.resultsModeLabel.textContent =
      state.mode === "code"
        ? `code ${state.codeLang}`
        : ["quote", "daily", "custom", "weak"].includes(state.mode)
        ? state.mode
        : `${state.mode} ${state.modeValue}`;
    el.quoteSource.textContent = state.quoteSource ? `— ${state.quoteSource}` : "";
    el.pbBadge.classList.toggle("hidden", !isNewPb);

    el.typingView.classList.add("hidden");
    el.resultsView.classList.remove("hidden");

    el.resWpm.classList.remove("flap-in");
    el.resAcc.classList.remove("flap-in");
    void el.resWpm.offsetWidth;
    el.resWpm.classList.add("flap-in");
    el.resAcc.classList.add("flap-in");

    state.lastResult = {
      wpm: metrics.wpm,
      rawWpm: metrics.rawWpm,
      accuracy: metrics.accuracy,
      consistency,
      rank: getSpeedRank(metrics.wpm),
      modeLabel: el.resultsModeLabel.textContent,
      durationSeconds: Math.round(durationSeconds),
      isNewPb,
    };

    sendRoomLiveUpdate(metrics.wpm, 100, true);

    updateProfilePanel();
    drawSparkline();
    drawWpmChart();

    try {
      await fetch("/api/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          player_name: state.playerName || "Anonymous",
          room_code: state.roomCode,
          wpm: metrics.wpm,
          raw_wpm: metrics.rawWpm,
          accuracy: metrics.accuracy,
          mode: state.mode,
          mode_value: typeof state.modeValue === "number" ? state.modeValue : 1,
          duration_seconds: Number(durationSeconds.toFixed(2)),
          correct_chars: metrics.correctChars,
          incorrect_chars: metrics.incorrectChars,
          extra_chars: metrics.extraChars,
          missed_chars: metrics.missedChars,
        }),
      });
      const savedData = await res.json().catch(() => ({}));
      if (typeof savedData.daily_streak === "number" && state.user) {
        localStorage.setItem(STORAGE_KEYS.streak, String(savedData.daily_streak));
        updateProfilePanel();
      }
      if (state.drawerOpen) {
        if (state.activeRankTab === "global") loadGlobalLeaderboard();
        else if (state.activeRankTab === "friends" && state.roomCode) loadRoomLeaderboard();
        else if (state.activeRankTab === "history") loadMyHistory();
      }
    } catch {
      // Offline or rate-limited fallback silently ignored
    }
  }

  function drawWpmChart() {
    const canvas = el.wpmChart;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 560;
    const height = 210;

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const points = state.wpmTimeline;
    if (!points.length) return;

    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue("--accent").trim() || "#38bdf8";
    const muted = styles.getPropertyValue("--muted").trim() || "#555e70";
    const border = styles.getPropertyValue("--border").trim() || "rgba(255,255,255,0.08)";

    const pad = { top: 18, right: 18, bottom: 26, left: 38 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxWpm = Math.max(40, ...points.map((p) => p.wpm)) + 10;

    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.font = "11px JetBrains Mono, monospace";
    ctx.fillStyle = muted;

    for (let i = 0; i <= 3; i++) {
      const y = pad.top + (plotH * i) / 3;
      const val = Math.round(maxWpm - (maxWpm * i) / 3);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();
      ctx.fillText(String(val), 6, y + 4);
    }

    const coords = points.map((pt, idx) => ({
      x:
        points.length === 1
          ? pad.left + plotW / 2
          : pad.left + (idx / (points.length - 1)) * plotW,
      y: pad.top + plotH - (pt.wpm / maxWpm) * plotH,
    }));

    if (coords.length > 1) {
      const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
      grad.addColorStop(0, `${accent}36`);
      grad.addColorStop(1, `${accent}00`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(coords[0].x, pad.top + plotH);
      coords.forEach((c) => ctx.lineTo(c.x, c.y));
      ctx.lineTo(coords[coords.length - 1].x, pad.top + plotH);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.beginPath();
    coords.forEach((c, idx) => {
      if (idx === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();

    ctx.fillStyle = accent;
    coords.forEach((c) => {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // --- Keystroke Handling ---
  function handleKeyDown(e) {
    if (e.getModifierState) {
      el.capsWarning.classList.toggle("hidden", !e.getModifierState("CapsLock"));
    }

    if (e.key === "Tab") {
      e.preventDefault();
      state.tabPressed = true;
      return;
    }
    if (e.key === "Enter" && state.tabPressed) {
      e.preventDefault();
      state.tabPressed = false;
      resetTest();
      return;
    }
    state.tabPressed = false;

    if (e.key === "Escape") {
      e.preventDefault();
      resetTest();
      return;
    }

    if (state.finished) return;
    if (["SELECT", "INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
      return;
    }

    if (e.altKey || e.metaKey) return;
    if (e.ctrlKey && e.key !== "Backspace") return;

    if (e.key === "Backspace") {
      e.preventDefault();
      if (state.confidenceMode) return;

      const prevIndex = state.wordIndex;
      const currentTyped = state.typedWords[state.wordIndex] || "";
      if (e.ctrlKey) {
        if (currentTyped.length > 0) {
          state.typedWords[state.wordIndex] = "";
        } else if (state.wordIndex > 0) {
          state.wordIndex--;
          state.typedWords[state.wordIndex] = "";
        }
      } else if (currentTyped.length > 0) {
        state.typedWords[state.wordIndex] = currentTyped.slice(0, -1);
      } else if (state.wordIndex > 0) {
        state.wordIndex--;
      }

      if (prevIndex !== state.wordIndex) {
        updateWordVisuals(prevIndex);
      }
      updateWordVisuals(state.wordIndex);
      positionCaret();
      updateLiveHUD();
      return;
    }

    if (e.key === " ") {
      e.preventDefault();
      const currentTyped = state.typedWords[state.wordIndex] || "";
      if (!currentTyped.length) return;

      if (!state.started) startTest();

      const target = state.words[state.wordIndex];
      const wordOk = currentTyped === target;
      state.totalKeystrokes++;
      if (wordOk) {
        state.correctKeystrokes++;
      }

      flashVirtualKey(" ", wordOk);
      const completedIdx = state.wordIndex;
      if (wordOk) {
        const doneEl = el.wordsContainer.children[completedIdx];
        if (doneEl) {
          doneEl.classList.remove("word-pop");
          void doneEl.offsetWidth;
          doneEl.classList.add("word-pop");
        }
      }
      state.wordIndex++;
      updateWordVisuals(completedIdx);
      maybeAppendMoreWords();

      if (state.wordIndex >= state.words.length) {
        finishTest();
        return;
      }

      updateWordVisuals(state.wordIndex);
      positionCaret();
      updateLiveHUD();
      return;
    }

    if (e.key.length === 1) {
      e.preventDefault();
      if (!state.started) startTest();

      const target = state.words[state.wordIndex];
      const currentTyped = state.typedWords[state.wordIndex] || "";

      if (currentTyped.length >= target.length + 12) return;

      const nextTyped = currentTyped + e.key;
      state.typedWords[state.wordIndex] = nextTyped;

      const charIdx = nextTyped.length - 1;
      const expectedChar = charIdx < target.length ? target[charIdx] : null;
      const isCorrect = expectedChar !== null && e.key === expectedChar;

      state.totalKeystrokes++;
      if (isCorrect) {
        state.correctKeystrokes++;
      } else {
        const keyLabel = expectedChar || e.key;
        state.missedKeys[keyLabel] = (state.missedKeys[keyLabel] || 0) + 1;
        updateWeakKeysUI();
      }

      flashVirtualKey(e.key, isCorrect);
      updateWordVisuals(state.wordIndex);
      positionCaret();
      updateLiveHUD();

      if (state.suddenDeath && !isCorrect) {
        finishTest();
        return;
      }

      if (
        state.mode !== "time" &&
        state.wordIndex === state.words.length - 1 &&
        nextTyped === target
      ) {
        finishTest();
      }
    }
  }

  // --- Reset & Mode Controls ---
  async function resetTest(preserveWeakKeys = false) {
    clearInterval(state.timerId);
    clearInterval(state.sampleTimerId);
    clearInterval(state.ghostTimerId);

    state.started = false;
    state.finished = false;
    state.startTime = null;
    state.wordIndex = 0;
    state.totalKeystrokes = 0;
    state.correctKeystrokes = 0;
    state.wpmTimeline = [];
    if (!preserveWeakKeys) {
      state.missedKeys = {};
      state.keyStats = {};
      clearKeyHeatmap();
    }
    state.timeLeft = typeof state.modeValue === "number" ? state.modeValue : 15;

    document.body.classList.remove("is-typing");
    el.resultsView.classList.add("hidden");
    el.typingView.classList.remove("hidden");
    el.customTextPanel.classList.toggle("hidden", state.mode !== "custom");

    el.liveWpm.textContent = "0";
    el.liveAcc.textContent = "100%";
    el.progressFill.style.width = "0%";
    updateWeakKeysUI();
    drawSparkline();
    updateProfilePanel();

    await loadWords();
    updateLiveHUD();
    if (state.mode !== "custom") {
      el.typingBox.focus();
    }
  }

  function renderModeValues() {
    if (state.mode === "code") {
      el.modeValuesGroup.innerHTML = MODE_VALUES.code
        .map(
          (lang) =>
            `<button class="mode-btn ${lang === state.codeLang ? "active" : ""}" type="button" data-value="${lang}">${CODE_LABELS[lang]}</button>`
        )
        .join("");
      state.modeValue = 1;
      return;
    }

    if (["quote", "daily", "custom", "weak"].includes(state.mode)) {
      const labelMap = {
        quote: "random quote",
        daily: "today's seed",
        custom: "your text",
        weak: "weak keys",
      };
      el.modeValuesGroup.innerHTML = `<span class="mode-tag">${labelMap[state.mode]}</span>`;
      state.modeValue = 1;
      return;
    }

    const values = MODE_VALUES[state.mode];
    if (!values.includes(state.modeValue)) {
      state.modeValue = values[0];
    }

    el.modeValuesGroup.innerHTML = values
      .map(
        (v) =>
          `<button class="mode-btn ${v === state.modeValue ? "active" : ""}" type="button" data-value="${v}">${v}</button>`
      )
      .join("");
  }

  function downloadScorecard() {
    if (!state.lastResult) return;
    const canvas = document.createElement("canvas");
    const w = 840;
    const h = 420;
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext("2d");
    ctx.scale(2, 2);

    const styles = getComputedStyle(document.documentElement);
    const bg = styles.getPropertyValue("--bg").trim() || "#0b0f17";
    const surface = styles.getPropertyValue("--surface").trim() || "#141a26";
    const text = styles.getPropertyValue("--text").trim() || "#eef2f8";
    const muted = styles.getPropertyValue("--sub").trim() || "#919cb2";
    const accent = styles.getPropertyValue("--accent").trim() || "#38bdf8";
    const border = styles.getPropertyValue("--border-strong").trim() || "rgba(255,255,255,0.14)";

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = surface;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(24, 24, w - 48, h - 48, 18);
    ctx.fill();
    ctx.stroke();

    // Header
    ctx.fillStyle = text;
    ctx.font = "700 26px Space Grotesk, Inter, sans-serif";
    ctx.fillText("VelociType", 54, 74);

    ctx.fillStyle = accent;
    ctx.font = "600 13px JetBrains Mono, monospace";
    ctx.fillText(
      `${state.lastResult.modeLabel.toUpperCase()}  •  ${state.lastResult.rank.toUpperCase()}`,
      54,
      100
    );

    // Hero Metrics
    ctx.fillStyle = muted;
    ctx.font = "500 14px JetBrains Mono, monospace";
    ctx.fillText("WPM", 54, 155);
    ctx.fillText("ACCURACY", 195, 155);
    ctx.fillText("CONSISTENCY", 360, 155);
    ctx.fillText("RAW WPM", 535, 155);
    ctx.fillText("TIME", 685, 155);

    ctx.fillStyle = accent;
    ctx.font = "700 60px JetBrains Mono, monospace";
    ctx.fillText(String(state.lastResult.wpm), 54, 218);

    ctx.fillStyle = text;
    ctx.fillText(`${state.lastResult.accuracy}%`, 195, 218);

    ctx.font = "600 34px JetBrains Mono, monospace";
    ctx.fillText(`${state.lastResult.consistency}%`, 360, 206);
    ctx.fillText(String(state.lastResult.rawWpm), 535, 206);
    ctx.fillText(`${state.lastResult.durationSeconds}s`, 685, 206);

    // Mini progression line at bottom
    const pts = state.wpmTimeline;
    if (pts.length > 1) {
      const gx = 54;
      const gy = 265;
      const gw = w - 108;
      const gh = 92;
      const maxWpm = Math.max(40, ...pts.map((p) => p.wpm)) + 10;

      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.lineJoin = "round";
      ctx.beginPath();
      pts.forEach((p, idx) => {
        const x = gx + (idx / (pts.length - 1)) * gw;
        const y = gy + gh - (p.wpm / maxWpm) * gh;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    ctx.fillStyle = muted;
    ctx.font = "500 12px JetBrains Mono, monospace";
    ctx.fillText("velocitype-jvak.onrender.com", 54, h - 46);

    const link = document.createElement("a");
    link.download = `velocitype-${state.lastResult.wpm}wpm.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  // --- Event Listeners ---
  document.addEventListener("keydown", handleKeyDown);
  window.addEventListener("resize", () => {
    requestAnimationFrame(positionCaret);
    drawSparkline();
    updateModeIndicator();
  });

  el.typingBox.addEventListener("focus", () => {
    el.focusOverlay.classList.add("hidden");
    el.caret.classList.remove("paused");
  });

  el.typingBox.addEventListener("blur", () => {
    if (!state.finished) {
      el.caret.classList.add("paused");
    }
  });

  el.testModeGroup.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-mode]");
    if (!btn) return;
    state.mode = btn.dataset.mode;
    state.focusChars = "";
    el.testModeGroup
      .querySelectorAll(".mode-btn")
      .forEach((b) => b.classList.toggle("active", b === btn));
    updateModeIndicator();
    renderModeValues();
    resetTest();
  });

  el.modeValuesGroup.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-value]");
    if (!btn) return;
    if (state.mode === "code") {
      state.codeLang = btn.dataset.value;
    } else {
      state.modeValue = Number(btn.dataset.value);
    }
    el.modeValuesGroup
      .querySelectorAll(".mode-btn")
      .forEach((b) => b.classList.toggle("active", b === btn));
    resetTest();
  });

  el.modifierToggles.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-modifier]");
    if (!btn) return;
    const mod = btn.dataset.modifier;
    state[mod] = !state[mod];
    btn.classList.toggle("active", state[mod]);
    resetTest();
  });

  el.keyboardToggle.addEventListener("click", () => {
    state.showKeyboard = !state.showKeyboard;
    localStorage.setItem(STORAGE_KEYS.keyboard, String(state.showKeyboard));
    updateKeyboardUI();
    el.typingBox.focus();
  });

  el.confidenceToggle.addEventListener("click", () => {
    state.confidenceMode = !state.confidenceMode;
    localStorage.setItem(STORAGE_KEYS.confidence, String(state.confidenceMode));
    updateConfidenceUI();
    el.typingBox.focus();
  });

  el.suddenDeathToggle.addEventListener("click", () => {
    state.suddenDeath = !state.suddenDeath;
    localStorage.setItem(STORAGE_KEYS.suddenDeath, String(state.suddenDeath));
    updateSuddenDeathUI();
    el.typingBox.focus();
  });

  el.difficultySelect.addEventListener("change", (e) => {
    state.difficulty = e.target.value;
    localStorage.setItem(STORAGE_KEYS.difficulty, state.difficulty);
    resetTest();
  });

  el.ghostPaceSelect.addEventListener("change", (e) => {
    state.ghostSetting = e.target.value;
    localStorage.setItem(STORAGE_KEYS.ghost, state.ghostSetting);
    positionGhostCaret(0);
    el.typingBox.focus();
  });

  el.caretStyleSelect.addEventListener("change", (e) => {
    state.caretStyle = e.target.value;
    localStorage.setItem(STORAGE_KEYS.caretStyle, state.caretStyle);
    el.caret.setAttribute("data-style", state.caretStyle);
    positionCaret();
    el.typingBox.focus();
  });

  el.themeSwatches.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-theme-option]");
    if (!btn) return;
    const chosen = btn.dataset.themeOption;
    localStorage.setItem(STORAGE_KEYS.theme, chosen);
    applyTheme(chosen, true);
    el.typingBox.focus();
  });

  el.customTextApply.addEventListener("click", () => {
    localStorage.setItem(STORAGE_KEYS.customText, el.customTextInput.value);
    resetTest();
    el.typingBox.focus();
  });

  el.practiceWeakBtn.addEventListener("click", () => {
    const keys = Object.entries(state.missedKeys)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([k]) => k)
      .join("");
    if (!keys) return;
    state.mode = "weak";
    state.focusChars = keys;
    el.testModeGroup
      .querySelectorAll(".mode-btn")
      .forEach((b) => b.classList.remove("active"));
    updateModeIndicator();
    renderModeValues();
    resetTest(true);
  });

  // --- Rankings Drawer, Global Leaderboard & Friend Rooms ---
  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function renderLeaderboardRows(container, entries, emptyMsg) {
    if (!entries || !entries.length) {
      container.innerHTML = `<p class="empty-note">${emptyMsg}</p>`;
      return;
    }
    const headerHtml = `
      <div class="lb-header">
        <span>#</span>
        <span>Player</span>
        <span>Speed</span>
        <span>Acc</span>
        <span></span>
      </div>`;
    const rowsHtml = entries
      .map((row) => {
        const initial = escapeHtml((row.player_name || "?").trim().charAt(0).toUpperCase() || "?");
        return `
        <div class="lb-row ${row.is_me ? "is-me" : ""} ${row.rank <= 3 ? `podium-${row.rank}` : ""}">
          <span class="lb-rank">#${row.rank}</span>
          <div class="lb-player">
            <span class="lb-avatar">${initial}</span>
            <span class="lb-name">${escapeHtml(row.player_name)}</span>
            ${row.verified ? '<span class="verified-mark" title="Verified account">✓</span>' : ""}
          </div>
          <span class="lb-wpm">${row.wpm} wpm</span>
          <span class="lb-acc">${row.accuracy}%</span>
          <button class="race-btn" type="button" data-race-wpm="${row.wpm}">Race</button>
        </div>`;
      })
      .join("");
    container.innerHTML = headerHtml + rowsHtml;
  }

  async function loadGlobalLeaderboard() {
    const scope = el.lbScopeSelect.value;
    const [mode, val] = el.lbModeSelect.value.split(":");
    try {
      const res = await fetch(
        `/api/leaderboard?mode=${encodeURIComponent(mode)}&mode_value=${encodeURIComponent(val)}&scope=${encodeURIComponent(scope)}`
      );
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      if (data.my_rank) {
        el.myRankBanner.textContent = `Your rank: #${data.my_rank.rank} of ${data.total_players} (${data.my_rank.wpm} wpm)`;
        el.myRankBanner.classList.remove("hidden");
      } else if (!state.user) {
        el.myRankBanner.textContent = "Sign in to post your scores to Global Rankings.";
        el.myRankBanner.classList.remove("hidden");
      } else {
        el.myRankBanner.classList.add("hidden");
      }
      renderLeaderboardRows(
        el.globalLbList,
        data.entries,
        "No scores yet for this mode. Complete a test to claim #1!"
      );
    } catch {
      el.globalLbList.innerHTML = `<p class="empty-note">Could not load leaderboard.</p>`;
    }
  }

  async function loadRoomLeaderboard() {
    if (!state.roomCode) return;
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(state.roomCode)}`);
      if (!res.ok) {
        leaveRoom();
        el.roomLbList.innerHTML = `<p class="empty-note">Room not found or expired.</p>`;
        return;
      }
      const data = await res.json();
      renderLeaderboardRows(
        el.roomLbList,
        data.entries,
        "Room is ready! Finish a test to post the first score."
      );
    } catch {
      el.roomLbList.innerHTML = `<p class="empty-note">Could not refresh room.</p>`;
    }
  }

  function updateRoomUI() {
    const inRoom = Boolean(state.roomCode);
    el.roomStatusBar.classList.toggle("hidden", !inRoom);
    el.activeRoomPill.classList.toggle("hidden", !inRoom);
    el.liveRaceBar.classList.toggle("hidden", !inRoom);
    if (inRoom) {
      el.roomCodeDisplay.textContent = state.roomCode;
      el.activeRoomPill.textContent = state.roomCode;
      el.liveRaceCode.textContent = state.roomCode;
    }
  }

  function connectRoomWs(code) {
    disconnectRoomWs();
    if (!code) return;
    const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/rooms/${encodeURIComponent(code)}`);
    state.roomWs = ws;

    ws.addEventListener("open", () => {
      sendRoomLiveUpdate(0, 0, false);
    });

    ws.addEventListener("message", (event) => {
      try {
        const data = JSON.parse(event.data);
        renderLiveRacePlayers(data.players || []);
      } catch {
        // Ignore malformed messages
      }
    });
  }

  function disconnectRoomWs() {
    if (state.roomWs) {
      try {
        state.roomWs.close();
      } catch {
        // Ignore
      }
      state.roomWs = null;
    }
    el.liveRacePlayers.innerHTML = "";
  }

  function sendRoomLiveUpdate(wpm, progress, finished) {
    if (!state.roomWs || state.roomWs.readyState !== WebSocket.OPEN) return;
    const name = state.user ? state.user.username : state.playerName || "Guest";
    state.roomWs.send(JSON.stringify({ name, wpm, progress, finished }));
  }

  function renderLiveRacePlayers(players) {
    if (!players.length) {
      el.liveRacePlayers.innerHTML = `<span class="empty-note">Waiting for players...</span>`;
      return;
    }
    el.liveRacePlayers.innerHTML = players
      .map(
        (p) => `
        <div class="race-player-row">
          <span class="race-player-name">${escapeHtml(p.name)}</span>
          <div class="race-track"><div class="race-fill" style="width:${p.progress}%"></div></div>
          <span class="race-wpm">${p.wpm} wpm</span>
        </div>`
      )
      .join("");
  }

  async function joinRoomByCode(code, openTab = true) {
    const clean = (code || "").trim().toUpperCase();
    if (!clean) return;
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(clean)}`);
      if (!res.ok) {
        el.roomLbList.innerHTML = `<p class="empty-note">Room "${escapeHtml(clean)}" not found.</p>`;
        return;
      }
      state.roomCode = clean;
      localStorage.setItem(STORAGE_KEYS.roomCode, clean);
      const url = new URL(window.location.href);
      url.searchParams.set("room", clean);
      window.history.replaceState({}, "", url.toString());
      updateRoomUI();
      connectRoomWs(clean);
      if (openTab) switchRankTab("friends");
      loadRoomLeaderboard();
    } catch {
      el.roomLbList.innerHTML = `<p class="empty-note">Could not join room.</p>`;
    }
  }

  function leaveRoom() {
    state.roomCode = null;
    localStorage.removeItem(STORAGE_KEYS.roomCode);
    const url = new URL(window.location.href);
    url.searchParams.delete("room");
    window.history.replaceState({}, "", url.toString());
    disconnectRoomWs();
    updateRoomUI();
    el.roomLbList.innerHTML = `<p class="empty-note">Create a room or enter a friend's code to race together.</p>`;
  }

  async function loadMyHistory() {
    try {
      const res = await fetch("/api/results?limit=20");
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      const rows = data.results || [];
      drawHistorySparkline(rows);
      if (!rows.length) {
        el.myHistoryList.innerHTML = `<p class="empty-note">No saved runs yet. Complete a test to track your progress!</p>`;
        return;
      }
      el.myHistoryList.innerHTML = rows
        .map(
          (r) => `
          <div class="history-row">
            <span class="history-mode">${escapeHtml(r.mode)} ${r.mode === "quote" || r.mode === "daily" ? "" : r.mode_value}</span>
            <span class="lb-wpm">${Math.round(r.wpm)} wpm</span>
            <span class="lb-acc">${Math.round(r.accuracy)}%</span>
            <span class="rail-sub">${Math.round(r.duration_seconds)}s</span>
          </div>`
        )
        .join("");
    } catch {
      el.myHistoryList.innerHTML = `<p class="empty-note">Could not load history.</p>`;
    }
  }

  function drawHistorySparkline(rows) {
    const canvas = el.historySparkline;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 360;
    const height = 120;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    if (!rows.length) {
      if (el.historySummary) el.historySummary.textContent = "Avg — • Peak —";
      return;
    }

    const points = [...rows].reverse().map((r) => Math.round(Number(r.wpm)));
    const avg = Math.round(points.reduce((a, b) => a + b, 0) / points.length);
    const peak = Math.max(...points);
    if (el.historySummary) {
      el.historySummary.textContent = `Avg ${avg} wpm • Peak ${peak} wpm`;
    }

    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue("--accent").trim() || "#38bdf8";
    const muted = styles.getPropertyValue("--muted").trim() || "#5a6478";
    const border = styles.getPropertyValue("--border").trim() || "rgba(255,255,255,0.08)";

    const pad = { top: 12, right: 10, bottom: 16, left: 32 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const maxWpm = Math.max(40, peak) + 12;

    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.font = "10px JetBrains Mono, monospace";
    ctx.fillStyle = muted;

    for (let i = 0; i <= 2; i++) {
      const y = pad.top + (plotH * i) / 2;
      const val = Math.round(maxWpm - (maxWpm * i) / 2);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(width - pad.right, y);
      ctx.stroke();
      ctx.fillText(String(val), 2, y + 3);
    }

    const coords = points.map((wpm, idx) => ({
      x: points.length === 1 ? pad.left + plotW / 2 : pad.left + (idx / (points.length - 1)) * plotW,
      y: pad.top + plotH - (wpm / maxWpm) * plotH,
    }));

    if (coords.length > 1) {
      const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
      grad.addColorStop(0, `${accent}3d`);
      grad.addColorStop(1, `${accent}00`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(coords[0].x, pad.top + plotH);
      coords.forEach((c) => ctx.lineTo(c.x, c.y));
      ctx.lineTo(coords[coords.length - 1].x, pad.top + plotH);
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    coords.forEach((c, idx) => {
      if (idx === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.stroke();

    ctx.fillStyle = accent;
    coords.forEach((c) => {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function switchRankTab(tabName) {
    state.activeRankTab = tabName;
    document.querySelectorAll("[data-rank-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.rankTab === tabName);
    });
    el.globalTabPanel.classList.toggle("hidden", tabName !== "global");
    el.friendsTabPanel.classList.toggle("hidden", tabName !== "friends");
    el.historyTabPanel.classList.toggle("hidden", tabName !== "history");

    clearInterval(state.roomPollId);
    if (tabName === "global") {
      loadGlobalLeaderboard();
    } else if (tabName === "history") {
      loadMyHistory();
    } else if (state.roomCode && state.drawerOpen) {
      loadRoomLeaderboard();
      state.roomPollId = setInterval(loadRoomLeaderboard, 5000);
    }
  }

  function toggleRankingsDrawer(forceOpen) {
    const next = typeof forceOpen === "boolean" ? forceOpen : !state.drawerOpen;
    state.drawerOpen = next;
    el.rankingsDrawer.classList.toggle("open", next);
    el.rankingsDrawer.setAttribute("aria-hidden", String(!next));
    el.drawerBackdrop.classList.toggle("hidden", !next);
    el.rankingsToggleBtn.classList.toggle("active", next);

    if (next) {
      switchRankTab(state.activeRankTab);
    } else {
      clearInterval(state.roomPollId);
      el.typingBox.focus();
    }
  }

  function handleRaceClick(e) {
    const btn = e.target.closest("[data-race-wpm]");
    if (!btn) return;
    const targetWpm = Number(btn.dataset.raceWpm);
    if (!targetWpm) return;
    state.customGhostWpm = targetWpm;
    positionGhostCaret(0);
    toggleRankingsDrawer(false);
    resetTest();
  }

  // --- Account Auth & Cross-Device PB Sync ---
  function applyAccountState(user, stats) {
    state.user = user || null;
    const isLoggedIn = Boolean(user);

    el.authToggleBtn.classList.toggle("active", isLoggedIn);
    el.authBtnLabel.textContent = isLoggedIn ? `@${user.username}` : "Sign In";
    el.drawerAccountBar.classList.toggle("hidden", !isLoggedIn);
    el.drawerGuestBar.classList.toggle("hidden", isLoggedIn);
    if (isLoggedIn) {
      el.drawerUsername.textContent = `@${user.username}`;
    }

    if (isLoggedIn && stats) {
      const localPbs = JSON.parse(localStorage.getItem(STORAGE_KEYS.pbs) || "{}");
      const mergedPbs = { ...localPbs };
      Object.entries(stats.pbs || {}).forEach(([k, v]) => {
        mergedPbs[k] = Math.max(mergedPbs[k] || 0, v);
      });
      localStorage.setItem(STORAGE_KEYS.pbs, JSON.stringify(mergedPbs));

      const localRuns = Number(localStorage.getItem(STORAGE_KEYS.runs) || "0");
      localStorage.setItem(STORAGE_KEYS.runs, String(Math.max(localRuns, stats.runs || 0)));
      localStorage.setItem(STORAGE_KEYS.streak, String(stats.daily_streak || 0));
      updateProfilePanel();
    } else if (!isLoggedIn) {
      localStorage.setItem(STORAGE_KEYS.streak, "0");
      updateProfilePanel();
    }
  }

  async function syncAuthSession() {
    try {
      const res = await fetch("/api/auth/me");
      if (!res.ok) return;
      const data = await res.json();
      applyAccountState(data.user, data.stats);
    } catch {
      // Ignore transient network errors
    }
  }

  function openAuthModal(mode = "login") {
    switchAuthTab(mode);
    el.authError.classList.add("hidden");
    el.authBackdrop.classList.remove("hidden");
    el.authModal.classList.remove("hidden");
    el.authUsername.focus();
  }

  function closeAuthModal() {
    el.authBackdrop.classList.add("hidden");
    el.authModal.classList.add("hidden");
    el.authError.classList.add("hidden");
    el.typingBox.focus();
  }

  function switchAuthTab(mode) {
    state.authMode = mode;
    document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.authTab === mode);
    });
    el.authSubmitBtn.textContent = mode === "register" ? "Create Account" : "Sign In";
    el.authPassword.setAttribute("autocomplete", mode === "register" ? "new-password" : "current-password");
    el.authError.classList.add("hidden");
  }

  el.authToggleBtn.addEventListener("click", () => {
    if (state.user) {
      toggleRankingsDrawer(true);
    } else {
      openAuthModal("login");
    }
  });
  el.drawerSigninBtn.addEventListener("click", () => openAuthModal("login"));
  el.authCloseBtn.addEventListener("click", closeAuthModal);
  el.authBackdrop.addEventListener("click", closeAuthModal);

  document.querySelectorAll("[data-auth-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchAuthTab(btn.dataset.authTab));
  });

  function showAuthError(msg) {
    el.authError.textContent = msg;
    el.authError.classList.remove("hidden", "shake");
    void el.authError.offsetWidth;
    el.authError.classList.add("shake");
  }

  function clearAuthError() {
    el.authError.classList.add("hidden");
    el.authError.textContent = "";
  }

  el.authPwToggle.addEventListener("click", () => {
    const isHidden = el.authPassword.type === "password";
    el.authPassword.type = isHidden ? "text" : "password";
    el.authPwToggle.textContent = isHidden ? "Hide" : "Show";
    el.authPassword.focus();
  });

  let authSubmitting = false;

  el.authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (authSubmitting) return;

    const username = el.authUsername.value.trim();
    const password = el.authPassword.value;

    if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) {
      showAuthError("Username must be 3-20 characters (letters, numbers, or _).");
      el.authUsername.focus();
      return;
    }
    if (password.length < 6) {
      showAuthError("Password must be at least 6 characters.");
      el.authPassword.focus();
      return;
    }

    clearAuthError();
    authSubmitting = true;
    el.authSubmitBtn.disabled = true;
    el.authSubmitBtn.textContent =
      state.authMode === "register" ? "Creating account..." : "Signing in...";

    const endpoint = state.authMode === "register" ? "/api/auth/register" : "/api/auth/login";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        showAuthError(data.detail || "Invalid username or password.");
        return;
      }
      el.authPassword.value = "";
      el.authPassword.type = "password";
      el.authPwToggle.textContent = "Show";
      applyAccountState(data.user, data.stats);
      closeAuthModal();
      const savedData = await res.json().catch(() => ({}));
      if (typeof savedData.daily_streak === "number" && state.user) {
        localStorage.setItem(STORAGE_KEYS.streak, String(savedData.daily_streak));
        updateProfilePanel();
      }
      if (state.drawerOpen) {
        if (state.activeRankTab === "global") loadGlobalLeaderboard();
        else if (state.activeRankTab === "friends" && state.roomCode) loadRoomLeaderboard();
        else if (state.activeRankTab === "history") loadMyHistory();
      }
    } catch {
      showAuthError("Network error. Please try again.");
    } finally {
      authSubmitting = false;
      el.authSubmitBtn.disabled = false;
      el.authSubmitBtn.textContent =
        state.authMode === "register" ? "Create Account" : "Sign In";
    }
  });

  el.drawerLogoutBtn.addEventListener("click", async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore
    }
    applyAccountState(null, null);
    if (state.drawerOpen) {
      if (state.activeRankTab === "global") loadGlobalLeaderboard();
      else if (state.roomCode) loadRoomLeaderboard();
    }
  });

  el.settingsToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = el.settingsPopover.classList.toggle("hidden");
    el.settingsToggleBtn.classList.toggle("active", !isHidden);
    el.settingsToggleBtn.setAttribute("aria-expanded", String(!isHidden));
  });

  document.addEventListener("click", (e) => {
    if (
      !el.settingsPopover.classList.contains("hidden") &&
      !el.settingsPopover.contains(e.target) &&
      !el.settingsToggleBtn.contains(e.target)
    ) {
      el.settingsPopover.classList.add("hidden");
      el.settingsToggleBtn.classList.remove("active");
      el.settingsToggleBtn.setAttribute("aria-expanded", "false");
    }
  });

  el.rankingsToggleBtn.addEventListener("click", () => toggleRankingsDrawer());
  el.drawerCloseBtn.addEventListener("click", () => toggleRankingsDrawer(false));
  el.drawerBackdrop.addEventListener("click", () => toggleRankingsDrawer(false));

  el.playerNameInput.addEventListener("input", (e) => {
    const val = e.target.value.trim();
    state.playerName = val || "Anonymous";
    localStorage.setItem(STORAGE_KEYS.playerName, val);
  });

  document.querySelectorAll("[data-rank-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchRankTab(btn.dataset.rankTab));
  });

  el.lbScopeSelect.addEventListener("change", loadGlobalLeaderboard);
  el.lbModeSelect.addEventListener("change", loadGlobalLeaderboard);
  el.lbRefreshBtn.addEventListener("click", loadGlobalLeaderboard);

  el.createRoomBtn.addEventListener("click", async () => {
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: ["time", "words", "quote", "code", "daily"].includes(state.mode) ? state.mode : "time",
          mode_value: typeof state.modeValue === "number" ? state.modeValue : 15,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      await joinRoomByCode(data.room.code, true);
    } catch {
      // Ignore transient errors
    }
  });

  el.joinRoomBtn.addEventListener("click", () => {
    joinRoomByCode(el.joinRoomInput.value, true);
  });

  el.copyRoomLinkBtn.addEventListener("click", async () => {
    if (!state.roomCode) return;
    const shareUrl = `${window.location.origin}/?room=${encodeURIComponent(state.roomCode)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      el.copyRoomLinkBtn.textContent = "Copied!";
      setTimeout(() => {
        el.copyRoomLinkBtn.textContent = "Copy Link";
      }, 1500);
    } catch {
      // Ignore clipboard permission errors
    }
  });

  el.leaveRoomBtn.addEventListener("click", leaveRoom);
  el.globalLbList.addEventListener("click", handleRaceClick);
  el.roomLbList.addEventListener("click", handleRaceClick);

  el.ghostPaceSelect.addEventListener("change", () => {
    state.customGhostWpm = 0;
  });

  el.restartBtn.addEventListener("click", () => resetTest());
  el.brandReset.addEventListener("click", () => resetTest());
  el.nextTestBtn.addEventListener("click", () => resetTest());
  el.downloadScorecardBtn.addEventListener("click", downloadScorecard);

  const resultsSurface = document.querySelector(".results-surface");
  if (resultsSurface) {
    resultsSurface.addEventListener("mousemove", (e) => {
      const rect = resultsSurface.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      resultsSurface.style.setProperty("--tilt-x", `${(-ny * 4.5).toFixed(2)}deg`);
      resultsSurface.style.setProperty("--tilt-y", `${(nx * 4.5).toFixed(2)}deg`);
      resultsSurface.style.setProperty("--glare-x", `${((nx + 0.5) * 100).toFixed(1)}%`);
      resultsSurface.style.setProperty("--glare-y", `${((ny + 0.5) * 100).toFixed(1)}%`);
      resultsSurface.style.setProperty("--glare-opacity", "1");
    });

    resultsSurface.addEventListener("mouseleave", () => {
      resultsSurface.style.setProperty("--tilt-x", "0deg");
      resultsSurface.style.setProperty("--tilt-y", "0deg");
      resultsSurface.style.setProperty("--glare-opacity", "0");
    });
  }

  // Boot
  loadPreferences();
  renderModeValues();
  requestAnimationFrame(updateModeIndicator);
  resetTest();
})();
