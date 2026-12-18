"use strict";

/**
 * Prototype PIN gate configuration.
 * NOTE: This is a prototype gate only and NOT real security, because the PINs
 * are visible in the client-side source code.
 */
const PAGE_PINS = {
  volunteer: "2580",
  admin: "1357",
};

const PIN_STORAGE_PREFIX = "mess_coupons_pin_";

/**
 * Meal definitions with windows stored as minutes since midnight.
 * Window is open when start <= time < end.
 */
const MEALS = {
  breakfast: {
    key: "breakfast",
    label: "Breakfast",
    start: 7 * 60 + 30, // 7:30 am (450)
    end: 9 * 60 + 30,   // 9:30 am (570)
    windowText: "7:30 am – 9:30 am",
  },
  lunch: {
    key: "lunch",
    label: "Lunch",
    start: 12 * 60 + 30, // 12:30 pm (750)
    end: 14 * 60 + 30,   // 2:30 pm (870)
    windowText: "12:30 pm – 2:30 pm",
  },
  snacks: {
    key: "snacks",
    label: "Snacks",
    start: 16 * 60 + 30, // 4:30 pm (990)
    end: 17 * 60 + 30,   // 5:30 pm (1050)
    windowText: "4:30 pm – 5:30 pm",
  },
  dinner: {
    key: "dinner",
    label: "Dinner",
    start: 19 * 60 + 30, // 7:30 pm (1170)
    end: 21 * 60 + 30,   // 9:30 pm (1290)
    windowText: "7:30 pm – 9:30 pm",
  },
};

const MEAL_ORDER = ["breakfast", "lunch", "snacks", "dinner"];

const DEFAULT_DEMO_TIME = 16 * 60 + 45; // 4:45 pm (1005)
const DEFAULT_STUDENT_ID = "aarav";
const MONTHLY_COUPON_TOTAL = 30;
const TOKEN_TTL_MS = 60 * 1000;
const STORAGE_KEY = "mess_coupons_state_v1";
const VOLUNTEER_USED_KEY = "mess_coupons_volunteer_used_v1";

const DEMO_TIME_LABELS = {
  480: "8:00 am",
  660: "11:00 am",
  780: "1:00 pm",
  1005: "4:45 pm",
  1200: "8:00 pm",
  1350: "10:30 pm",
  "real time": "Real time",
};

const INITIAL_STUDENTS = [
  {
    id: "aarav",
    name: "Aarav Mehta",
    roll: "23CS1014",
    room: "B-214",
    block: "B",
    coupons: { breakfast: 24, lunch: 22, snacks: 25, dinner: 23 },
    usedToday: { breakfast: "8:12 am", lunch: "1:05 pm", snacks: null, dinner: null },
    history: [
      { meal: "lunch", date: "Today", time: "1:05 pm" },
      { meal: "breakfast", date: "Today", time: "8:12 am" },
      { meal: "dinner", date: "Yesterday", time: "8:20 pm" },
      { meal: "snacks", date: "Yesterday", time: "4:50 pm" },
      { meal: "lunch", date: "Yesterday", time: "1:18 pm" },
    ],
  },
  {
    id: "riya",
    name: "Riya Kulkarni",
    roll: "23EC1042",
    room: "B-108",
    block: "B",
    coupons: { breakfast: 20, lunch: 18, snacks: 22, dinner: 19 },
    usedToday: { breakfast: null, lunch: null, snacks: null, dinner: null },
    history: [
      { meal: "dinner", date: "Yesterday", time: "8:05 pm" },
      { meal: "lunch", date: "Yesterday", time: "12:55 pm" },
      { meal: "breakfast", date: "Yesterday", time: "8:40 am" },
    ],
  },
  {
    id: "kabir",
    name: "Kabir Singh",
    roll: "24ME1008",
    room: "A-305",
    block: "A",
    coupons: { breakfast: 30, lunch: 30, snacks: 30, dinner: 30 },
    usedToday: { breakfast: null, lunch: null, snacks: null, dinner: null },
    history: [],
  },
  {
    id: "sneha",
    name: "Sneha Patil",
    roll: "23EE1029",
    room: "A-112",
    block: "A",
    coupons: { breakfast: 10, lunch: 8, snacks: 12, dinner: 9 },
    usedToday: { breakfast: null, lunch: null, snacks: null, dinner: null },
    history: [
      { meal: "dinner", date: "Yesterday", time: "8:45 pm" },
      { meal: "snacks", date: "Yesterday", time: "5:02 pm" },
      { meal: "lunch", date: "Yesterday", time: "1:30 pm" },
    ],
  },
  {
    id: "dev",
    name: "Dev Sharma",
    roll: "22CE1051",
    room: "C-221",
    block: "C",
    coupons: { breakfast: 0, lunch: 0, snacks: 0, dinner: 0 },
    usedToday: { breakfast: null, lunch: null, snacks: null, dinner: null },
    history: [
      { meal: "dinner", date: "2 days ago", time: "8:10 pm" },
      { meal: "lunch", date: "2 days ago", time: "1:40 pm" },
    ],
  },
  {
    id: "ananya",
    name: "Ananya Rao",
    roll: "23CS1088",
    room: "B-317",
    block: "B",
    coupons: { breakfast: 15, lunch: 14, snacks: 16, dinner: 15 },
    usedToday: { breakfast: null, lunch: null, snacks: "4:38 pm", dinner: null },
    history: [
      { meal: "snacks", date: "Today", time: "4:38 pm" },
      { meal: "dinner", date: "Yesterday", time: "7:55 pm" },
      { meal: "lunch", date: "Yesterday", time: "1:10 pm" },
    ],
  },
];

function cloneStudents(students) {
  return students.map((s) => ({
    ...s,
    coupons: { ...s.coupons },
    usedToday: { ...s.usedToday },
    history: s.history.map((h) => ({ ...h })),
    latestToken: s.latestToken ? { ...s.latestToken } : null,
  }));
}

/**
 * Shared state (persisted in localStorage) + per-tab UI state.
 */
const state = {
  demoControlsOpen: false,
  demoTime: DEFAULT_DEMO_TIME,
  selectedStudentId: DEFAULT_STUDENT_ID,
  students: cloneStudents(INITIAL_STUDENTS),
  scanLog: [],
  qrPanel: { open: false, meal: null },
  scanResult: null,
  manualQuery: "",
  manualSelectedId: null,
  pinError: "",
};

let resultTimerId = null;
let qrTimerId = null;

function isPageUnlocked(page) {
  if (!PAGE_PINS[page]) return true;
  try {
    if (typeof sessionStorage === "undefined") return false;
    return sessionStorage.getItem(PIN_STORAGE_PREFIX + page) === "1";
  } catch (_) {
    return false;
  }
}

function unlockPage(page, enteredPin) {
  const expected = PAGE_PINS[page];
  if (!expected) return true;

  if (String(enteredPin).trim() === expected) {
    state.pinError = "";
    try {
      if (typeof sessionStorage !== "undefined") {
        sessionStorage.setItem(PIN_STORAGE_PREFIX + page, "1");
      }
    } catch (_) {
      // Ignore sessionStorage errors
    }
    return true;
  }

  state.pinError = "Incorrect PIN. Please try again.";
  return false;
}

function lockPage(page) {
  state.pinError = "";
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem(PIN_STORAGE_PREFIX + page);
    }
  } catch (_) {
    // Ignore sessionStorage errors
  }
}

function saveState() {
  try {
    if (typeof localStorage === "undefined") return;
    const payload = {
      demoTime: state.demoTime,
      selectedStudentId: state.selectedStudentId,
      students: state.students,
      scanLog: state.scanLog,
      qrPanel: state.qrPanel,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (_) {
    // Ignore storage errors (private mode, quota, etc.)
  }
}

function loadState() {
  try {
    if (typeof localStorage === "undefined") return;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return;

    if (parsed.demoTime === "real time" || typeof parsed.demoTime === "number") {
      state.demoTime = parsed.demoTime;
    }
    if (typeof parsed.selectedStudentId === "string") {
      state.selectedStudentId = parsed.selectedStudentId;
    }
    if (Array.isArray(parsed.students) && parsed.students.length > 0) {
      state.students = cloneStudents(parsed.students);
    }
    if (Array.isArray(parsed.scanLog)) {
      state.scanLog = parsed.scanLog;
    }
    if (parsed.qrPanel && typeof parsed.qrPanel === "object") {
      state.qrPanel = {
        open: Boolean(parsed.qrPanel.open),
        meal: parsed.qrPanel.meal || null,
      };
    }
  } catch (_) {
    // Keep current in-memory state if storage read/parse fails
  }
}

function clearScanResult() {
  if (resultTimerId !== null) {
    clearTimeout(resultTimerId);
    resultTimerId = null;
  }
  state.scanResult = null;
}

/**
 * Restores all sample data and demo settings to their starting values.
 */
function resetData() {
  state.demoTime = DEFAULT_DEMO_TIME;
  state.selectedStudentId = DEFAULT_STUDENT_ID;
  state.students = cloneStudents(INITIAL_STUDENTS);
  state.scanLog = [];
  state.qrPanel = { open: false, meal: null };
  state.manualQuery = "";
  state.manualSelectedId = null;
  clearScanResult();
  clearVolunteerUsed();
  saveState();
}

/**
 * Returns the active time as minutes since midnight.
 */
function getCurrentMinutes() {
  if (state.demoTime === "real time") {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }
  return state.demoTime;
}

/**
 * Returns "available", "upcoming", "used", or "missed" for a student and meal
 * at the current demo (or real) time.
 */
function status(student, meal) {
  if (!student || !MEALS[meal]) {
    throw new Error(`Invalid student or meal: ${meal}`);
  }

  if (student.usedToday[meal]) {
    return "used";
  }

  const time = getCurrentMinutes();
  const { start, end } = MEALS[meal];

  if (time >= start && time < end) {
    return "available";
  }
  if (time < start) {
    return "upcoming";
  }
  return "missed";
}

function getCurrentMeal() {
  const time = getCurrentMinutes();
  for (const mealKey of MEAL_ORDER) {
    const meal = MEALS[mealKey];
    if (time >= meal.start && time < meal.end) {
      return meal;
    }
  }
  return null;
}

function getSelectedStudent() {
  return (
    state.students.find((s) => s.id === state.selectedStudentId) ||
    state.students[0]
  );
}

function formatMinutes(totalMinutes) {
  const h24 = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  const period = h24 >= 12 ? "pm" : "am";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

function formatTodayDate() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function generateToken(student, mealKey) {
  const dateStr = getTodayIsoDate();
  const issuedAt = Date.now();
  const randomVal = Math.random().toString(36).slice(2, 8);
  const token = `${student.id}|${mealKey}|${dateStr}|${issuedAt}|${randomVal}`;
  student.latestToken = { token, meal: mealKey, issuedAt };
  saveState();
  return student.latestToken;
}

function parseToken(tokenStr) {
  if (typeof tokenStr !== "string") return null;
  const parts = tokenStr.trim().split("|");
  if (parts.length !== 5) return null;
  const [studentId, mealKey, dateStr, issuedAtRaw, nonce] = parts;
  const issuedAt = Number(issuedAtRaw);
  if (!studentId || !MEALS[mealKey] || !dateStr || !Number.isFinite(issuedAt) || !nonce) {
    return null;
  }
  return { studentId, mealKey, dateStr, issuedAt, nonce };
}

/* --- Student View --- */

function renderQrPanel(student) {
  if (!state.qrPanel.open || !state.qrPanel.meal) {
    return "";
  }
  const mealKey = state.qrPanel.meal;
  if (status(student, mealKey) !== "available") {
    state.qrPanel = { open: false, meal: null };
    saveState();
    return "";
  }

  if (
    !student.latestToken ||
    student.latestToken.meal !== mealKey ||
    Date.now() - student.latestToken.issuedAt >= TOKEN_TTL_MS
  ) {
    generateToken(student, mealKey);
  }

  const meal = MEALS[mealKey];
  const elapsed = Date.now() - student.latestToken.issuedAt;
  const remainingMs = Math.max(0, TOKEN_TTL_MS - elapsed);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const pct = Math.max(0, Math.min(100, (remainingMs / TOKEN_TTL_MS) * 100));

  return `
    <section id="qr-panel" class="qr-panel" aria-label="Meal QR code">
      <div class="qr-frame">
        <canvas id="qr-canvas" width="200" height="200" aria-label="QR code for ${meal.label}"></canvas>
      </div>
      <p class="qr-meal-name">${meal.label}</p>
      <div class="qr-countdown">
        <div class="countdown-track">
          <div id="qr-countdown-fill" class="countdown-fill" style="width: ${pct}%"></div>
        </div>
        <span id="qr-countdown-text" class="qr-countdown-text">Refreshes in ${remainingSec}s</span>
      </div>
      <div class="qr-token-row">
        <code id="qr-token-text" class="qr-token-text">${student.latestToken.token}</code>
        <button type="button" id="qr-copy-btn" class="btn-copy">Copy</button>
      </div>
      <button type="button" id="qr-hide-btn" class="btn-secondary qr-hide-btn">Hide QR</button>
    </section>
  `;
}

function renderStudentView() {
  const student = getSelectedStudent();
  const todayStr = formatTodayDate();
  const qrPanelHtml = renderQrPanel(student);

  const mealCardsHtml = MEAL_ORDER.map((mealKey) => {
    const meal = MEALS[mealKey];
    const mealStatus = status(student, mealKey);

    let badgeText = "";
    let badgeClass = "badge-neutral";
    let isAvailable = false;
    let reason = "";

    if (mealStatus === "available") {
      badgeText = "Available now";
      badgeClass = "badge-available";
      isAvailable = true;
    } else if (mealStatus === "upcoming") {
      const opensAt = formatMinutes(meal.start);
      badgeText = `Upcoming · Opens at ${opensAt}`;
      reason = `Opens at ${opensAt}`;
    } else if (mealStatus === "used") {
      const usedTime = student.usedToday[mealKey];
      badgeText = `Used · ${usedTime}`;
      reason = "Already used today";
    } else {
      badgeText = "Missed";
      reason = "Window closed";
    }

    return `
      <article class="meal-card ${isAvailable ? "meal-card-available" : ""}">
        <div class="meal-card-top">
          <div>
            <h2 class="meal-name">${meal.label}</h2>
            <p class="meal-window">${meal.windowText}</p>
          </div>
          <span class="badge ${badgeClass}">${badgeText}</span>
        </div>
        <div class="meal-actions">
          <button
            type="button"
            class="btn-primary"
            data-action="show-qr"
            data-meal="${meal.key}"
            ${isAvailable ? "" : "disabled"}
          >
            Show QR
          </button>
          ${reason ? `<span class="meal-reason">${reason}</span>` : ""}
        </div>
      </article>
    `;
  }).join("");

  const progressHtml = MEAL_ORDER.map((mealKey) => {
    const meal = MEALS[mealKey];
    const left = student.coupons[mealKey];
    const pct = Math.max(0, Math.min(100, (left / MONTHLY_COUPON_TOTAL) * 100));
    const countClass = left === 0 ? "progress-count progress-count-zero" : "progress-count";

    return `
      <div class="progress-item">
        <div class="progress-header">
          <span class="progress-label">${meal.label}</span>
          <span class="${countClass}">${left} of ${MONTHLY_COUPON_TOTAL} left</span>
        </div>
        <div class="progress-track" role="progressbar" aria-valuenow="${left}" aria-valuemin="0" aria-valuemax="${MONTHLY_COUPON_TOTAL}" aria-label="${meal.label} coupons left">
          <div class="progress-fill" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join("");

  const recentHistory = student.history.slice(0, 5);
  const historyHtml = recentHistory.length
    ? `<ul class="history-list">
        ${recentHistory
          .map((item) => {
            const label = MEALS[item.meal] ? MEALS[item.meal].label : item.meal;
            return `
              <li class="history-item">
                <span class="history-meal">${label}</span>
                <span class="history-when">${item.date} · ${item.time}</span>
              </li>
            `;
          })
          .join("")}
      </ul>`
    : `<p class="empty-note">No meals used yet.</p>`;

  return `
    <header class="student-header">
      <div class="student-header-top">
        <div>
          <h1 class="student-name">${escapeHtml(student.name)}</h1>
          <p class="student-meta">Room ${escapeHtml(student.room)} · Block ${escapeHtml(student.block)} · ${escapeHtml(student.roll)}</p>
        </div>
      </div>
      <p class="student-date">${todayStr}</p>
    </header>

    ${qrPanelHtml}

    <h2 class="section-title">Today's coupons</h2>
    <section class="meal-list" aria-label="Today's coupons">
      ${mealCardsHtml}
    </section>

    <h2 class="section-title">Monthly coupons left</h2>
    <section class="card-panel" aria-label="Monthly coupons left">
      <div class="progress-list">
        ${progressHtml}
      </div>
    </section>

    <h2 class="section-title">Recent history</h2>
    <section class="card-panel" aria-label="Recent history">
      ${historyHtml}
    </section>
  `;
}

function stopQrTimer() {
  if (qrTimerId !== null) {
    clearInterval(qrTimerId);
    qrTimerId = null;
  }
}

function drawQrCode(token) {
  const canvas = document.getElementById("qr-canvas");
  if (!canvas || typeof QRCode === "undefined") return;
  QRCode.toCanvas(
    canvas,
    token,
    { width: 200, margin: 1, color: { dark: "#111827", light: "#ffffff" } },
    () => {}
  );
}

function updateQrCountdown() {
  const student = getSelectedStudent();
  if (!state.qrPanel.open || !student.latestToken) {
    stopQrTimer();
    return;
  }

  let elapsed = Date.now() - student.latestToken.issuedAt;
  if (elapsed >= TOKEN_TTL_MS) {
    const fresh = generateToken(student, state.qrPanel.meal);
    drawQrCode(fresh.token);
    const tokenEl = document.getElementById("qr-token-text");
    if (tokenEl) tokenEl.textContent = fresh.token;
    elapsed = 0;
  }

  const remainingMs = Math.max(0, TOKEN_TTL_MS - elapsed);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const pct = Math.max(0, Math.min(100, (remainingMs / TOKEN_TTL_MS) * 100));

  const fillEl = document.getElementById("qr-countdown-fill");
  const textEl = document.getElementById("qr-countdown-text");
  if (fillEl) fillEl.style.width = `${pct}%`;
  if (textEl) textEl.textContent = `Refreshes in ${remainingSec}s`;
}

function syncStudentQrPanel() {
  stopQrTimer();
  if (getPageType() !== "student" || !state.qrPanel.open) return;

  const student = getSelectedStudent();
  if (student.latestToken) {
    drawQrCode(student.latestToken.token);
  }
  qrTimerId = setInterval(updateQrCountdown, 250);
}

/* --- Volunteer Counter Storage & Token Validation --- */
/**
 * LIMITATION: Without a backend, the volunteer counter tracks used tokens in its
 * own browser storage (VOLUNTEER_USED_KEY). A student's separate phone will NOT
 * automatically flip to "Used" unless both pages share the same browser storage.
 */

function loadVolunteerUsed() {
  try {
    if (typeof localStorage === "undefined") return {};
    const raw = localStorage.getItem(VOLUNTEER_USED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_) {
    return {};
  }
}

function getVolunteerUsedTime(dateStr, studentId, mealKey) {
  const map = loadVolunteerUsed();
  const dayMap = map[dateStr];
  if (!dayMap || typeof dayMap !== "object") return null;
  return dayMap[`${studentId}:${mealKey}`] || null;
}

function setVolunteerUsedTime(dateStr, studentId, mealKey, timeStr) {
  try {
    if (typeof localStorage === "undefined") return;
    const map = loadVolunteerUsed();
    if (!map[dateStr] || typeof map[dateStr] !== "object") {
      map[dateStr] = {};
    }
    map[dateStr][`${studentId}:${mealKey}`] = timeStr;
    localStorage.setItem(VOLUNTEER_USED_KEY, JSON.stringify(map));
  } catch (_) {
    // Ignore storage errors
  }
}

function clearVolunteerUsed() {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(VOLUNTEER_USED_KEY);
    }
  } catch (_) {
    // Ignore storage errors
  }
}

function scheduleResultClear() {
  if (resultTimerId !== null) {
    clearTimeout(resultTimerId);
  }
  if (typeof setTimeout !== "undefined") {
    resultTimerId = setTimeout(() => {
      resultTimerId = null;
      state.scanResult = null;
      if (getPageType() === "volunteer") {
        render();
      }
    }, 3000);
  }
}

function recordScanLog(student, mealKey, result, manual = false) {
  state.scanLog.unshift({
    time: formatMinutes(getCurrentMinutes()),
    studentName: student.name,
    room: student.room,
    meal: mealKey,
    result,
    manual,
  });
}

function validateTokenString(tokenStr) {
  const parsed = parseToken(tokenStr);
  const selectedFallback = getSelectedStudent();
  const currentMeal = getCurrentMeal();

  const student = parsed
    ? state.students.find((s) => s.id === parsed.studentId)
    : null;
  const mealKey =
    (parsed && parsed.mealKey) ||
    (currentMeal && currentMeal.key) ||
    "snacks";
  const meal = MEALS[mealKey];
  const displayStudent = student || selectedFallback;

  const finish = (allowed, statusLabel, reason) => {
    recordScanLog(displayStudent, mealKey, statusLabel, false);
    saveState();
    state.scanResult = {
      allowed,
      status: statusLabel,
      studentName: displayStudent.name,
      room: displayStudent.room,
      mealLabel: meal.label,
      reason,
    };
    scheduleResultClear();
    return state.scanResult;
  };

  // 1. Valid format, today's date, and not older than 60 seconds
  if (
    !parsed ||
    !student ||
    parsed.dateStr !== getTodayIsoDate() ||
    Date.now() - parsed.issuedAt > TOKEN_TTL_MS ||
    parsed.issuedAt - Date.now() > 5000
  ) {
    return finish(false, "QR expired", "Ask the student to refresh their QR.");
  }

  // 2. Meal window not open
  const time = getCurrentMinutes();
  if (time < meal.start || time >= meal.end) {
    return finish(
      false,
      "Not valid now",
      `${meal.label} window is ${meal.windowText}.`
    );
  }

  // 3. No coupons left for that meal
  if (student.coupons[mealKey] <= 0) {
    return finish(
      false,
      "No coupons left",
      `0 ${meal.label.toLowerCase()} coupons remaining this month.`
    );
  }

  // 4. Already used today (checked in volunteer counter's own storage + sample data)
  const usedAt =
    getVolunteerUsedTime(parsed.dateStr, student.id, mealKey) ||
    student.usedToday[mealKey];
  if (usedAt) {
    return finish(
      false,
      "Already used",
      `First used today at ${usedAt}.`
    );
  }

  // 5. Allowed
  const usedTime = formatMinutes(time);
  setVolunteerUsedTime(parsed.dateStr, student.id, mealKey, usedTime);
  student.usedToday[mealKey] = usedTime;
  student.coupons[mealKey] -= 1;
  student.history.unshift({ meal: mealKey, date: "Today", time: usedTime });
  if (state.selectedStudentId === student.id) {
    state.qrPanel = { open: false, meal: null };
  }

  return finish(true, "Allowed", `Approved at ${usedTime}.`);
}

function validateAndScanSelectedStudent() {
  const student = getSelectedStudent();
  const tokenStr = student.latestToken ? student.latestToken.token : "";
  return validateTokenString(tokenStr);
}

function approveManually(studentId) {
  const student = state.students.find((s) => s.id === studentId);
  const currentMeal = getCurrentMeal();
  if (!student || !currentMeal) return null;

  const mealKey = currentMeal.key;
  if (student.usedToday[mealKey] || student.coupons[mealKey] <= 0) {
    return null;
  }

  const usedTime = formatMinutes(getCurrentMinutes());
  setVolunteerUsedTime(getTodayIsoDate(), student.id, mealKey, usedTime);
  student.usedToday[mealKey] = usedTime;
  student.coupons[mealKey] -= 1;
  student.history.unshift({ meal: mealKey, date: "Today", time: usedTime });

  if (state.selectedStudentId === student.id) {
    state.qrPanel = { open: false, meal: null };
  }

  recordScanLog(student, mealKey, "Allowed", true);
  saveState();

  state.scanResult = {
    allowed: true,
    status: "Allowed",
    studentName: student.name,
    room: student.room,
    mealLabel: currentMeal.label,
    reason: `Approved manually at ${usedTime}.`,
  };
  scheduleResultClear();
  return state.scanResult;
}

function renderManualResults() {
  const query = state.manualQuery.trim().toLowerCase();
  const matches = state.students.filter(
    (s) =>
      !query ||
      s.name.toLowerCase().includes(query) ||
      s.roll.toLowerCase().includes(query)
  );

  const listHtml = matches.length
    ? `<div class="manual-list">
        ${matches
          .map((s) => {
            const isSelected = state.manualSelectedId === s.id;
            return `
              <button
                type="button"
                class="manual-student-btn"
                data-manual-select="${s.id}"
                aria-pressed="${isSelected}"
              >
                <span>${escapeHtml(s.name)}</span>
                <span class="manual-student-meta">${escapeHtml(s.roll)} · ${escapeHtml(s.room)}</span>
              </button>
            `;
          })
          .join("")}
      </div>`
    : `<p class="empty-note">No matching students.</p>`;

  const selected = state.students.find((s) => s.id === state.manualSelectedId);
  if (!selected) {
    return listHtml;
  }

  const currentMeal = getCurrentMeal();
  let statusText = "";
  let canApprove = false;

  if (!currentMeal) {
    statusText = "No meal in progress";
  } else {
    const mealKey = currentMeal.key;
    if (selected.usedToday[mealKey]) {
      statusText = `${currentMeal.label}: Already used at ${selected.usedToday[mealKey]}`;
    } else if (selected.coupons[mealKey] <= 0) {
      statusText = `${currentMeal.label}: No coupons left`;
    } else {
      statusText = `${currentMeal.label}: Available (${selected.coupons[mealKey]} left)`;
      canApprove = true;
    }
  }

  return `
    ${listHtml}
    <div class="manual-selected">
      <div class="manual-selected-info">
        <span class="manual-selected-name">${escapeHtml(selected.name)} (${escapeHtml(selected.room)})</span>
        <span class="manual-selected-status">${statusText}</span>
      </div>
      <button
        type="button"
        id="manual-approve-btn"
        class="btn-primary manual-approve-btn"
        data-manual-approve="${selected.id}"
        ${canApprove ? "" : "disabled"}
      >
        Approve manually
      </button>
    </div>
  `;
}

function renderVolunteerView() {
  const currentMeal = getCurrentMeal();
  const student = getSelectedStudent();

  const servedCount = currentMeal
    ? state.scanLog.filter(
        (entry) => entry.meal === currentMeal.key && entry.result === "Allowed"
      ).length
    : 0;

  const slotText = currentMeal
    ? `${currentMeal.label} · ${currentMeal.windowText}`
    : "No meal in progress";

  const resultHtml = state.scanResult
    ? `
      <section
        class="result-card ${state.scanResult.allowed ? "result-allowed" : "result-blocked"}"
        role="status"
        aria-live="assertive"
      >
        <p class="result-status">${escapeHtml(state.scanResult.status)}</p>
        <p class="result-details">${escapeHtml(state.scanResult.studentName)} · ${escapeHtml(state.scanResult.room)} · ${escapeHtml(state.scanResult.mealLabel)}</p>
        <p class="result-reason">${escapeHtml(state.scanResult.reason)}</p>
        <button type="button" id="next-student-btn" class="result-next-btn">
          Next student
        </button>
      </section>
    `
    : "";

  const scannerHtml = state.scanResult
    ? ""
    : `
      <section class="scanner-card" aria-label="QR scanner">
        <div class="camera-frame">
          <div class="camera-reticle">QR Frame</div>
          <span class="camera-hint">Reading QR for ${escapeHtml(student.name)} (${escapeHtml(student.room)})</span>
        </div>
        <button type="button" id="scan-qr-btn" class="btn-primary scan-btn">
          Scan QR
        </button>
        <form id="paste-token-form" class="paste-token-form">
          <input
            type="text"
            id="paste-token-input"
            class="search-input"
            placeholder="Paste token from another device"
            aria-label="Paste QR token"
          />
          <button type="submit" class="btn-secondary paste-token-btn">
            Check
          </button>
        </form>
      </section>
    `;

  return `
    <header class="volunteer-header">
      <div>
        <h1 class="volunteer-title">Mess counter</h1>
        <p class="volunteer-slot ${currentMeal ? "volunteer-slot-open" : ""}">${slotText}</p>
      </div>
      <div class="served-box">
        <span class="served-count">${servedCount}</span>
        <span class="served-label">Served this slot</span>
      </div>
    </header>

    ${resultHtml}
    ${scannerHtml}

    <h2 class="section-title">Manual fallback (dead phone)</h2>
    <section class="manual-card" aria-label="Manual fallback">
      <input
        type="search"
        id="manual-search-input"
        class="search-input"
        placeholder="Search by name or roll number"
        value="${escapeHtml(state.manualQuery)}"
        aria-label="Search student by name or roll number"
      />
      <div id="manual-results">
        ${renderManualResults()}
      </div>
    </section>
  `;
}

/* --- Admin View --- */

function renderAdminView() {
  const time = getCurrentMinutes();
  const totalStudents = state.students.length;

  const mealCardsHtml = MEAL_ORDER.map((mealKey) => {
    const meal = MEALS[mealKey];
    const isOpen = time >= meal.start && time < meal.end;
    const isClosed = time >= meal.end;

    const served = state.students.filter((s) => Boolean(s.usedToday[mealKey])).length;
    const unused = totalStudents - served;
    const unusedText = isClosed
      ? `${unused} unused, window closed`
      : `${unused} unused`;

    return `
      <article class="admin-meal-card ${isOpen ? "admin-meal-open" : ""}">
        <div>
          <h3 class="admin-meal-title">
            ${meal.label}
            ${isOpen ? '<span class="badge badge-available">Open now</span>' : ""}
          </h3>
          <p class="admin-meal-counts">${unusedText}</p>
        </div>
        <div>
          <div class="admin-served-num">${served}</div>
          <div class="admin-served-sub">served</div>
        </div>
      </article>
    `;
  }).join("");

  const logRowsHtml = state.scanLog.length
    ? `
      <div class="table-wrap">
        <table class="log-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Student</th>
              <th>Room</th>
              <th>Meal</th>
              <th>Result</th>
              <th>Type</th>
            </tr>
          </thead>
          <tbody>
            ${state.scanLog
              .map((entry) => {
                const mealLabel = MEALS[entry.meal] ? MEALS[entry.meal].label : entry.meal;
                const resultClass =
                  entry.result === "Allowed" ? "log-result-ok" : "log-result-bad";
                return `
                  <tr>
                    <td>${escapeHtml(entry.time)}</td>
                    <td>${escapeHtml(entry.studentName)}</td>
                    <td>${escapeHtml(entry.room)}</td>
                    <td>${escapeHtml(mealLabel)}</td>
                    <td class="${resultClass}">${escapeHtml(entry.result)}</td>
                    <td>${entry.manual ? "Manual" : "QR"}</td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </div>
    `
    : `<p class="empty-note">No scans logged yet.</p>`;

  return `
    <p class="admin-note">Counts cover the ${totalStudents} sample students only.</p>

    <h2 class="section-title">Today's counts per meal</h2>
    <section class="admin-meals-grid" aria-label="Today's counts per meal">
      ${mealCardsHtml}
    </section>

    <h2 class="section-title">Scan log</h2>
    <section class="card-panel" aria-label="Scan log">
      ${logRowsHtml}
    </section>
  `;
}

/* --- PIN Screen & Demo Controls & Page Shell --- */

function renderPinScreen(page) {
  const label = page === "admin" ? "Admin" : "Volunteer";
  const errorHtml = state.pinError
    ? `<p class="pin-error" role="alert">${escapeHtml(state.pinError)}</p>`
    : "";

  return `
    <section class="pin-card" aria-label="${label} PIN gate">
      <h1 class="pin-title">${label} access</h1>
      <p class="pin-subtitle">Enter the 4-digit PIN to continue.</p>
      ${errorHtml}
      <form id="pin-form" class="pin-form" autocomplete="off">
        <input
          type="password"
          id="pin-input"
          class="pin-input"
          inputmode="numeric"
          pattern="[0-9]*"
          maxlength="4"
          placeholder="••••"
          aria-label="4-digit PIN"
          required
          autofocus
        />
        <button type="submit" class="btn-primary scan-btn">Unlock</button>
      </form>
    </section>
  `;
}

function renderLockBar() {
  return `
    <div class="lock-bar">
      <button type="button" id="lock-page-btn" class="btn-lock">Lock</button>
    </div>
  `;
}

function getPageType() {
  if (typeof document === "undefined" || !document.body) return "student";
  return document.body.dataset.page || "student";
}

function renderDemoControls() {
  const toggleBtn = document.getElementById("demo-toggle");
  const panel = document.getElementById("demo-panel");
  const summary = document.getElementById("demo-summary");
  const timeSelect = document.getElementById("demo-time-select");
  const studentSelect = document.getElementById("demo-student-select");

  if (!toggleBtn || !panel || !summary || !timeSelect || !studentSelect) {
    return;
  }

  toggleBtn.setAttribute("aria-expanded", String(state.demoControlsOpen));
  panel.hidden = !state.demoControlsOpen;

  timeSelect.value = String(state.demoTime);

  if (studentSelect.options.length === 0) {
    studentSelect.innerHTML = state.students
      .map((s) => `<option value="${s.id}">${escapeHtml(s.name)} (${escapeHtml(s.room)})</option>`)
      .join("");
  }
  studentSelect.value = state.selectedStudentId;

  const student = getSelectedStudent();
  const timeLabel = DEMO_TIME_LABELS[state.demoTime] || "Custom";
  summary.textContent = `${timeLabel} · ${student.name}`;
}

function renderActiveView() {
  const viewRoot = document.getElementById("view-root");
  if (!viewRoot) return;

  const page = getPageType();

  if (PAGE_PINS[page] && !isPageUnlocked(page)) {
    stopQrTimer();
    viewRoot.innerHTML = renderPinScreen(page);
    return;
  }

  if (page === "student") {
    viewRoot.innerHTML = renderStudentView();
    syncStudentQrPanel();
    return;
  }

  stopQrTimer();

  if (page === "volunteer") {
    viewRoot.innerHTML = renderLockBar() + renderVolunteerView();
    return;
  }

  viewRoot.innerHTML = renderLockBar() + renderAdminView();
}

function render() {
  const page = getPageType();
  const demoSection = document.querySelector(".demo-controls");
  const unlocked = isPageUnlocked(page);

  if (demoSection) {
    demoSection.hidden = !unlocked;
  }

  if (unlocked) {
    renderDemoControls();
  }
  renderActiveView();
}

function initApp() {
  loadState();

  const toggleBtn = document.getElementById("demo-toggle");
  const timeSelect = document.getElementById("demo-time-select");
  const studentSelect = document.getElementById("demo-student-select");
  const resetBtn = document.getElementById("demo-reset-btn");

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      state.demoControlsOpen = !state.demoControlsOpen;
      renderDemoControls();
    });
  }

  if (timeSelect) {
    timeSelect.addEventListener("change", (e) => {
      const val = e.target.value;
      state.demoTime = val === "real time" ? "real time" : Number(val);
      saveState();
      render();
    });
  }

  if (studentSelect) {
    studentSelect.addEventListener("change", (e) => {
      state.selectedStudentId = e.target.value;
      state.qrPanel = { open: false, meal: null };
      clearScanResult();
      saveState();
      render();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      resetData();
      render();
    });
  }

  const viewRoot = document.getElementById("view-root");
  if (viewRoot) {
    viewRoot.addEventListener("click", (e) => {
      const showBtn = e.target.closest('[data-action="show-qr"]');
      if (showBtn && !showBtn.disabled) {
        const mealKey = showBtn.dataset.meal;
        const student = getSelectedStudent();
        generateToken(student, mealKey);
        state.qrPanel = { open: true, meal: mealKey };
        saveState();
        render();
        return;
      }

      if (e.target.closest("#qr-hide-btn")) {
        state.qrPanel = { open: false, meal: null };
        saveState();
        render();
        return;
      }

      if (e.target.closest("#scan-qr-btn")) {
        validateAndScanSelectedStudent();
        render();
        return;
      }

      if (e.target.closest("#next-student-btn")) {
        clearScanResult();
        render();
        return;
      }

      const manualSelectBtn = e.target.closest("[data-manual-select]");
      if (manualSelectBtn) {
        state.manualSelectedId = manualSelectBtn.dataset.manualSelect;
        const resultsEl = document.getElementById("manual-results");
        if (resultsEl) resultsEl.innerHTML = renderManualResults();
        return;
      }

      const manualApproveBtn = e.target.closest("[data-manual-approve]");
      if (manualApproveBtn && !manualApproveBtn.disabled) {
        approveManually(manualApproveBtn.dataset.manualApprove);
        render();
        return;
      }

      if (e.target.closest("#lock-page-btn")) {
        lockPage(getPageType());
        render();
        return;
      }

      const copyBtn = e.target.closest("#qr-copy-btn");
      if (copyBtn) {
        const student = getSelectedStudent();
        if (student.latestToken && navigator.clipboard) {
          navigator.clipboard.writeText(student.latestToken.token).then(() => {
            copyBtn.textContent = "Copied!";
            setTimeout(() => {
              if (document.body.contains(copyBtn)) {
                copyBtn.textContent = "Copy";
              }
            }, 1500);
          });
        }
      }
    });

    viewRoot.addEventListener("input", (e) => {
      if (e.target.id === "manual-search-input") {
        state.manualQuery = e.target.value;
        const resultsEl = document.getElementById("manual-results");
        if (resultsEl) resultsEl.innerHTML = renderManualResults();
      }
    });

    viewRoot.addEventListener("submit", (e) => {
      if (e.target.id === "pin-form") {
        e.preventDefault();
        const pinInput = document.getElementById("pin-input");
        const entered = pinInput ? pinInput.value : "";
        unlockPage(getPageType(), entered);
        render();
        return;
      }

      if (e.target.id === "paste-token-form") {
        e.preventDefault();
        const tokenInput = document.getElementById("paste-token-input");
        const tokenStr = tokenInput ? tokenInput.value : "";
        validateTokenString(tokenStr);
        render();
      }
    });
  }

  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      loadState();
      render();
    }
  });

  render();
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initApp);
}
