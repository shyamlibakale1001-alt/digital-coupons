"use strict";

/**
 * Supabase public client configuration.
 * ONLY put the public anon key here — NEVER put the service_role key in frontend code.
 */
const SUPABASE_CONFIG = {
  url: "https://clrgoylrsyiblfzjptts.supabase.co",
  anonKey: "sb_publishable_981TwwoPx5I2H-A-OwtRwA_qhOtyqXA",
};

const ROLE_HOME_PAGES = {
  student: "index.html",
  volunteer: "volunteer.html",
  admin: "admin.html",
};

let supabaseClient = null;
if (
  SUPABASE_CONFIG.url &&
  SUPABASE_CONFIG.anonKey &&
  typeof supabase !== "undefined" &&
  typeof supabase.createClient === "function"
) {
  supabaseClient = supabase.createClient(
    SUPABASE_CONFIG.url,
    SUPABASE_CONFIG.anonKey,
    {
      auth: {
        // Keep sessions short: stored in sessionStorage (cleared when tab/browser closes)
        storage: typeof window !== "undefined" ? window.sessionStorage : undefined,
        persistSession: true,
        autoRefreshToken: false,
      },
    }
  );
}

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
const DEFAULT_STUDENT_ID = "shyamli";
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
    id: "shyamli",
    name: "Shyamli Bakale",
    roll: "E26B07F0813",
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
    id: "janhavi",
    name: "Janhavi Sharma",
    roll: "E26B07F0816",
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
    id: "abhinandan",
    name: "Abhinandan Rathore",
    roll: "E26B07F0596",
    room: "A-305",
    block: "A",
    coupons: { breakfast: 30, lunch: 30, snacks: 30, dinner: 30 },
    usedToday: { breakfast: null, lunch: null, snacks: null, dinner: null },
    history: [],
  },
  {
    id: "aanya",
    name: "Aanya Ahuja",
    roll: "E26B07F0758",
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
    id: "tanmay",
    name: "Tanmay Gahlot",
    roll: "E26B07F0588",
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
    id: "sapna",
    name: "Sapna Talke",
    roll: "E26B07F0703",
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
  auth: {
    session: null,
    profile: null,
    loading: false,
    error: "",
    message: "",
    otpSentEmail: "",
    staffList: [],
  },
  liveStudent: {
    loading: false,
    error: "",
    mealSlots: null,
    allowances: { breakfast: 30, lunch: 30, snacks: 30, dinner: 30 },
    usedToday: { breakfast: null, lunch: null, snacks: null, dinner: null },
    history: [],
    qr: {
      open: false,
      meal: null,
      token: "",
      issuedAtMs: 0,
      expiresAtMs: 0,
      loading: false,
      error: "",
    },
  },
  liveVolunteer: {
    loading: false,
    error: "",
    mealSlots: null,
    servedCount: 0,
    students: [],
    cameraActive: false,
    cameraError: "",
    verifying: false,
  },
  liveAdmin: {
    loading: false,
    error: "",
    message: "",
    mealSlots: null,
    totalStudents: 0,
    servedToday: { breakfast: 0, lunch: 0, snacks: 0, dinner: 0 },
    scanLog: [],
    filters: { date: "", meal: "all", result: "all" },
    csvPreview: {
      validRows: [],
      errors: [],
      importing: false,
      resultMessage: "",
    },
  },
};

let resultTimerId = null;
let qrTimerId = null;
let studentRealtimeChannel = null;
let adminRealtimeChannel = null;
let html5QrInstance = null;

function isSupabaseConfigured() {
  return Boolean(supabaseClient);
}

function getHomePageForRole(role) {
  return ROLE_HOME_PAGES[role] || "index.html";
}

function isPageAuthorized(page) {
  if (!isSupabaseConfigured()) return false;
  if (!state.auth.session || !state.auth.profile) return false;
  return state.auth.profile.active && state.auth.profile.role === page;
}

async function loadStaffList() {
  if (!supabaseClient || !state.auth.profile || state.auth.profile.role !== "admin") {
    return;
  }
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id, role, full_name, active")
    .in("role", ["volunteer", "admin"])
    .order("full_name");
  if (!error && Array.isArray(data)) {
    state.auth.staffList = data;
  }
}

async function syncAuthSession() {
  if (!supabaseClient) return;
  state.auth.loading = true;
  render();

  try {
    const { data: { session } } = await supabaseClient.auth.getSession();
    state.auth.session = session || null;
    state.auth.profile = null;

    if (session && session.user) {
      const { data: profile, error } = await supabaseClient
        .from("profiles")
        .select("id, role, full_name, roll_no, room, active")
        .eq("id", session.user.id)
        .single();

      if (error || !profile) {
        await supabaseClient.auth.signOut();
        state.auth.session = null;
        state.auth.error = "Your email is not in the college list. Sign-up is disabled.";
      } else if (!profile.active) {
        await supabaseClient.auth.signOut();
        state.auth.session = null;
        state.auth.error = "This account has been deactivated. Contact an admin.";
      } else {
        state.auth.profile = profile;
        state.auth.error = "";
        const currentPage = getPageType();
        if (profile.role !== currentPage && typeof window !== "undefined") {
          window.location.replace(getHomePageForRole(profile.role));
          return;
        }
        if (profile.role === "student") {
          await loadLiveStudentData();
          subscribeStudentRealtime(profile.id);
        } else if (profile.role === "volunteer") {
          await loadLiveVolunteerData();
        } else if (profile.role === "admin") {
          if (!state.liveAdmin.filters.date) {
            state.liveAdmin.filters.date = getIstDateString();
          }
          await Promise.all([loadStaffList(), loadLiveAdminData()]);
          subscribeAdminRealtime();
        }
      }
    }
  } catch (err) {
    state.auth.error = err && err.message ? err.message : "Authentication check failed.";
  } finally {
    state.auth.loading = false;
    render();
  }
}

async function handleStudentOtpRequest(email) {
  if (!supabaseClient) {
    state.auth.error = "Set SUPABASE_CONFIG.url and anonKey in shared.js first.";
    render();
    return;
  }
  state.auth.error = "";
  state.auth.message = "";
  state.auth.loading = true;
  render();

  const { error } = await supabaseClient.auth.signInWithOtp({
    email: email.trim(),
    options: {
      shouldCreateUser: false,
      emailRedirectTo: typeof window !== "undefined" ? window.location.href : undefined,
    },
  });

  state.auth.loading = false;
  if (error) {
    state.auth.error = error.message || "Unable to send login code. Check your college email.";
  } else {
    state.auth.otpSentEmail = email.trim();
    state.auth.message = "Check your email for a magic link or 6-digit code.";
  }
  render();
  if (supabaseClient) {
    syncAuthSession();
  }
}

async function handleStudentOtpVerify(token) {
  if (!supabaseClient || !state.auth.otpSentEmail) return;
  state.auth.error = "";
  state.auth.loading = true;
  render();

  const { error } = await supabaseClient.auth.verifyOtp({
    email: state.auth.otpSentEmail,
    token: token.trim(),
    type: "email",
  });

  state.auth.loading = false;
  if (error) {
    state.auth.error = error.message || "Invalid or expired code.";
    render();
    return;
  }
  await syncAuthSession();
}

async function handleStaffLogin(email, password) {
  if (!supabaseClient) {
    state.auth.error = "Set SUPABASE_CONFIG.url and anonKey in shared.js first.";
    render();
    return;
  }
  state.auth.error = "";
  state.auth.message = "";
  state.auth.loading = true;
  render();

  const { error } = await supabaseClient.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  state.auth.loading = false;
  if (error) {
    state.auth.error = error.message || "Invalid email or password.";
    render();
    return;
  }
  await syncAuthSession();
}

async function handleSignOut() {
  unsubscribeStudentRealtime();
  unsubscribeAdminRealtime();
  stopQrTimer();
  await stopVolunteerCamera();
  if (supabaseClient) {
    await supabaseClient.auth.signOut();
  }
  state.auth.session = null;
  state.auth.profile = null;
  state.auth.otpSentEmail = "";
  state.auth.message = "";
  state.auth.error = "";
  state.auth.staffList = [];
  state.liveStudent.qr = {
    open: false,
    meal: null,
    token: "",
    issuedAtMs: 0,
    expiresAtMs: 0,
    loading: false,
    error: "",
  };
  render();
}

async function handleToggleStaffActive(staffId, nextActive) {
  if (!supabaseClient) return;
  const { error } = await supabaseClient.rpc("admin_set_staff_active", {
    p_staff_id: staffId,
    p_active: nextActive,
  });
  if (error) {
    state.auth.error = error.message;
  } else {
    await loadStaffList();
  }
  render();
}

async function handleCreateStaff(email, password, fullName, role) {
  if (!supabaseClient || !state.auth.session) return;
  state.auth.error = "";
  state.auth.message = "";
  const resp = await fetch(`${SUPABASE_CONFIG.url}/functions/v1/create-staff`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${state.auth.session.access_token}`,
    },
    body: JSON.stringify({ email, password, full_name: fullName, role }),
  });
  const body = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    state.auth.error = body.error || "Failed to create staff account.";
  } else {
    state.auth.message = `Created ${role} account for ${fullName}.`;
    await loadStaffList();
  }
  render();
  if (supabaseClient) {
    syncAuthSession();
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

/* --- Live Student Data, issue_qr & Realtime --- */

function getIstParts(dateObj = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = {};
  for (const p of fmt.formatToParts(dateObj)) {
    parts[p.type] = p.value;
  }
  return parts;
}

function getIstDateString() {
  const p = getIstParts();
  return `${p.year}-${p.month}-${p.day}`;
}

function getIstMonthString() {
  const p = getIstParts();
  return `${p.year}-${p.month}-01`;
}

function getIstMinutesNow() {
  const p = getIstParts();
  return Number(p.hour) * 60 + Number(p.minute);
}

function parseSqlTimeToMinutes(timeStr) {
  const [h, m] = String(timeStr || "00:00").split(":");
  return Number(h) * 60 + Number(m);
}

function formatIstTimeFromIso(isoStr) {
  if (!isoStr) return "";
  return new Date(isoStr).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatIstDateLabel(dateStr) {
  if (!dateStr) return "";
  if (dateStr === getIstDateString()) return "Today";
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
}

function getLiveMealDef(mealKey) {
  if (state.liveStudent.mealSlots && state.liveStudent.mealSlots[mealKey]) {
    return state.liveStudent.mealSlots[mealKey];
  }
  return MEALS[mealKey];
}

function getLiveStudentMealStatus(mealKey) {
  if (state.liveStudent.usedToday[mealKey]) {
    return "used";
  }
  const time = getIstMinutesNow();
  const meal = getLiveMealDef(mealKey);
  if (time >= meal.start && time < meal.end) {
    return "available";
  }
  if (time < meal.start) {
    return "upcoming";
  }
  return "missed";
}

function unsubscribeStudentRealtime() {
  if (supabaseClient && studentRealtimeChannel) {
    supabaseClient.removeChannel(studentRealtimeChannel);
    studentRealtimeChannel = null;
  }
}

function subscribeStudentRealtime(studentId) {
  if (!supabaseClient) return;
  unsubscribeStudentRealtime();

  studentRealtimeChannel = supabaseClient
    .channel(`student-live-${studentId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "coupons",
        filter: `student_id=eq.${studentId}`,
      },
      (payload) => {
        const row = payload.new;
        if (
          row &&
          row.status === "used" &&
          state.liveStudent.qr.open &&
          state.liveStudent.qr.meal === row.meal
        ) {
          state.liveStudent.qr.open = false;
          stopQrTimer();
        }
        loadLiveStudentData();
      }
    )
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "allowances",
        filter: `student_id=eq.${studentId}`,
      },
      () => {
        loadLiveStudentData();
      }
    )
    .subscribe();
}

async function loadLiveStudentData() {
  if (!supabaseClient || !state.auth.profile) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    state.liveStudent.error = "You are offline. Connect to the internet to load your coupons.";
    state.liveStudent.loading = false;
    render();
    return;
  }

  state.liveStudent.loading = true;
  state.liveStudent.error = "";
  render();

  const studentId = state.auth.profile.id;
  const todayStr = getIstDateString();
  const monthStr = getIstMonthString();

  try {
    const [slotsRes, allowRes, todayCouponsRes, historyRes] = await Promise.all([
      supabaseClient.from("meal_slots").select("meal, start_time, end_time"),
      supabaseClient
        .from("allowances")
        .select("meal, remaining")
        .eq("student_id", studentId)
        .eq("month", monthStr),
      supabaseClient
        .from("coupons")
        .select("meal, status, used_at")
        .eq("student_id", studentId)
        .eq("date", todayStr),
      supabaseClient
        .from("coupons")
        .select("meal, date, used_at")
        .eq("student_id", studentId)
        .eq("status", "used")
        .order("used_at", { ascending: false })
        .limit(5),
    ]);

    const firstErr =
      slotsRes.error || allowRes.error || todayCouponsRes.error || historyRes.error;
    if (firstErr) {
      throw firstErr;
    }

    const slotsMap = {};
    for (const row of slotsRes.data || []) {
      const start = parseSqlTimeToMinutes(row.start_time);
      const end = parseSqlTimeToMinutes(row.end_time);
      slotsMap[row.meal] = {
        key: row.meal,
        label: MEALS[row.meal] ? MEALS[row.meal].label : row.meal,
        start,
        end,
        windowText: `${formatMinutes(start)} – ${formatMinutes(end)}`,
      };
    }
    state.liveStudent.mealSlots = Object.keys(slotsMap).length ? slotsMap : null;

    const allowances = { breakfast: 0, lunch: 0, snacks: 0, dinner: 0 };
    for (const row of allowRes.data || []) {
      allowances[row.meal] = row.remaining;
    }
    state.liveStudent.allowances = allowances;

    const usedToday = { breakfast: null, lunch: null, snacks: null, dinner: null };
    for (const row of todayCouponsRes.data || []) {
      if (row.status === "used") {
        usedToday[row.meal] = formatIstTimeFromIso(row.used_at);
      }
    }
    state.liveStudent.usedToday = usedToday;

    state.liveStudent.history = (historyRes.data || []).map((row) => ({
      meal: row.meal,
      date: formatIstDateLabel(row.date),
      time: formatIstTimeFromIso(row.used_at),
    }));

    if (
      state.liveStudent.qr.open &&
      state.liveStudent.qr.meal &&
      usedToday[state.liveStudent.qr.meal]
    ) {
      state.liveStudent.qr.open = false;
      stopQrTimer();
    }
  } catch (err) {
    state.liveStudent.error =
      (err && err.message) || "Failed to load coupons from server.";
  } finally {
    state.liveStudent.loading = false;
    render();
  }
}

async function requestStudentQr(mealKey) {
  if (!supabaseClient) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    state.liveStudent.qr.error = "You are offline. Cannot issue QR code.";
    render();
    return;
  }
  if (state.liveStudent.qr.loading) return;

  state.liveStudent.qr.loading = true;
  state.liveStudent.qr.error = "";
  state.liveStudent.qr.open = true;
  state.liveStudent.qr.meal = mealKey;
  render();

  try {
    const { data, error } = await supabaseClient.rpc("issue_qr", { p_meal: mealKey });
    if (error) throw error;

    const ttlMs =
      data.issued_at && data.expires_at
        ? Math.max(5000, new Date(data.expires_at).getTime() - new Date(data.issued_at).getTime())
        : TOKEN_TTL_MS;

    const nowMs = Date.now();
    state.liveStudent.qr = {
      open: true,
      meal: mealKey,
      token: data.token,
      issuedAtMs: nowMs,
      expiresAtMs: nowMs + ttlMs,
      loading: false,
      error: "",
    };
  } catch (err) {
    state.liveStudent.qr.loading = false;
    state.liveStudent.qr.error =
      (err && err.message) || "Could not generate QR code.";
  }
  render();
}

/* --- Student View --- */

function renderQrPanel() {
  const qr = state.liveStudent.qr;
  if (!qr.open || !qr.meal) {
    return "";
  }
  const meal = getLiveMealDef(qr.meal);

  if (qr.loading && !qr.token) {
    return `
      <section id="qr-panel" class="qr-panel" aria-label="Meal QR code">
        <p class="qr-meal-name">${escapeHtml(meal.label)}</p>
        <p class="empty-note">Issuing QR code...</p>
        <button type="button" id="qr-hide-btn" class="btn-secondary qr-hide-btn">Hide QR</button>
      </section>
    `;
  }

  if (qr.error && !qr.token) {
    return `
      <section id="qr-panel" class="qr-panel" aria-label="Meal QR code">
        <p class="qr-meal-name">${escapeHtml(meal.label)}</p>
        <p class="pin-error" role="alert">${escapeHtml(qr.error)}</p>
        <button type="button" id="qr-hide-btn" class="btn-secondary qr-hide-btn">Hide QR</button>
      </section>
    `;
  }

  const totalMs = Math.max(1, qr.expiresAtMs - qr.issuedAtMs);
  const remainingMs = Math.max(0, qr.expiresAtMs - Date.now());
  const remainingSec = Math.ceil(remainingMs / 1000);
  const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));

  return `
    <section id="qr-panel" class="qr-panel" aria-label="Meal QR code">
      <div class="qr-frame">
        <canvas id="qr-canvas" width="200" height="200" aria-label="QR code for ${escapeHtml(meal.label)}"></canvas>
      </div>
      <p class="qr-meal-name">${escapeHtml(meal.label)}</p>
      <div class="qr-countdown">
        <div class="countdown-track">
          <div id="qr-countdown-fill" class="countdown-fill" style="width: ${pct}%"></div>
        </div>
        <span id="qr-countdown-text" class="qr-countdown-text">Refreshes in ${remainingSec}s</span>
      </div>
      ${qr.error ? `<p class="pin-error" role="alert">${escapeHtml(qr.error)}</p>` : ""}
      <div class="qr-token-row">
        <code id="qr-token-text" class="qr-token-text">${escapeHtml(qr.token)}</code>
        <button type="button" id="qr-copy-btn" class="btn-copy">Copy</button>
      </div>
      <button type="button" id="qr-hide-btn" class="btn-secondary qr-hide-btn">Hide QR</button>
    </section>
  `;
}

function renderStudentView() {
  const profile = state.auth.profile;
  const todayStr = formatTodayDate();
  const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;

  const statusBanners = [];
  if (isOffline) {
    statusBanners.push(
      `<div class="status-banner status-banner-offline" role="status">You are offline. Live updates paused.</div>`
    );
  }
  if (state.liveStudent.loading) {
    statusBanners.push(
      `<div class="status-banner status-banner-loading" role="status">Loading your coupons...</div>`
    );
  }
  if (state.liveStudent.error) {
    statusBanners.push(`
      <div class="status-banner status-banner-error" role="alert">
        <span>${escapeHtml(state.liveStudent.error)}</span>
        <button type="button" id="retry-student-btn" class="btn-small">Retry</button>
      </div>
    `);
  }

  const qrPanelHtml = renderQrPanel();

  const mealCardsHtml = MEAL_ORDER.map((mealKey) => {
    const meal = getLiveMealDef(mealKey);
    const mealStatus = getLiveStudentMealStatus(mealKey);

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
      const usedTime = state.liveStudent.usedToday[mealKey];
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
            <h2 class="meal-name">${escapeHtml(meal.label)}</h2>
            <p class="meal-window">${escapeHtml(meal.windowText)}</p>
          </div>
          <span class="badge ${badgeClass}">${escapeHtml(badgeText)}</span>
        </div>
        <div class="meal-actions">
          <button
            type="button"
            class="btn-primary"
            data-action="show-qr"
            data-meal="${escapeHtml(meal.key)}"
            ${isAvailable && !isOffline ? "" : "disabled"}
          >
            Show QR
          </button>
          ${reason ? `<span class="meal-reason">${escapeHtml(reason)}</span>` : ""}
        </div>
      </article>
    `;
  }).join("");

  const progressHtml = MEAL_ORDER.map((mealKey) => {
    const meal = getLiveMealDef(mealKey);
    const left = state.liveStudent.allowances[mealKey] ?? 0;
    const pct = Math.max(0, Math.min(100, (left / MONTHLY_COUPON_TOTAL) * 100));
    const countClass = left === 0 ? "progress-count progress-count-zero" : "progress-count";

    return `
      <div class="progress-item">
        <div class="progress-header">
          <span class="progress-label">${escapeHtml(meal.label)}</span>
          <span class="${countClass}">${left} of ${MONTHLY_COUPON_TOTAL} left</span>
        </div>
        <div class="progress-track" role="progressbar" aria-valuenow="${left}" aria-valuemin="0" aria-valuemax="${MONTHLY_COUPON_TOTAL}" aria-label="${escapeHtml(meal.label)} coupons left">
          <div class="progress-fill" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join("");

  const recentHistory = state.liveStudent.history.slice(0, 5);
  const historyHtml = recentHistory.length
    ? `<ul class="history-list">
        ${recentHistory
          .map((item) => {
            const label = MEALS[item.meal] ? MEALS[item.meal].label : item.meal;
            return `
              <li class="history-item">
                <span class="history-meal">${escapeHtml(label)}</span>
                <span class="history-when">${escapeHtml(item.date)} · ${escapeHtml(item.time)}</span>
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
          <h1 class="student-name">${escapeHtml(profile.full_name)}</h1>
          <p class="student-meta">Room ${escapeHtml(profile.room || "—")} · ${escapeHtml(profile.roll_no || "")}</p>
        </div>
      </div>
      <p class="student-date">${todayStr}</p>
    </header>

    ${statusBanners.join("")}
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
  if (!canvas || typeof QRCode === "undefined" || !token) return;
  QRCode.toCanvas(
    canvas,
    token,
    { width: 200, margin: 1, color: { dark: "#111827", light: "#ffffff" } },
    () => {}
  );
}

function updateQrCountdown() {
  const qr = state.liveStudent.qr;
  if (!qr.open) {
    stopQrTimer();
    return;
  }
  if (qr.loading || !qr.token) return;

  const remainingMs = Math.max(0, qr.expiresAtMs - Date.now());
  if (remainingMs <= 0) {
    requestStudentQr(qr.meal);
    return;
  }

  const totalMs = Math.max(1, qr.expiresAtMs - qr.issuedAtMs);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));

  const fillEl = document.getElementById("qr-countdown-fill");
  const textEl = document.getElementById("qr-countdown-text");
  if (fillEl) fillEl.style.width = `${pct}%`;
  if (textEl) textEl.textContent = `Refreshes in ${remainingSec}s`;
}

function syncStudentQrPanel() {
  stopQrTimer();
  const qr = state.liveStudent.qr;
  if (getPageType() !== "student" || !qr.open) return;

  if (qr.token) {
    drawQrCode(qr.token);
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

/* --- Live Volunteer Data, Camera & RPCs --- */

function getLiveVolunteerCurrentMeal() {
  const time = getIstMinutesNow();
  const slots = state.liveVolunteer.mealSlots || MEALS;
  for (const mealKey of MEAL_ORDER) {
    const meal = slots[mealKey] || MEALS[mealKey];
    if (time >= meal.start && time < meal.end) {
      return meal;
    }
  }
  return null;
}

async function loadLiveVolunteerData() {
  if (!supabaseClient || !state.auth.profile) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    state.liveVolunteer.error = "You are offline. Connect to verify coupons.";
    state.liveVolunteer.loading = false;
    render();
    return;
  }

  state.liveVolunteer.loading = true;
  state.liveVolunteer.error = "";
  render();

  try {
    const [slotsRes, studentsRes] = await Promise.all([
      supabaseClient.from("meal_slots").select("meal, start_time, end_time"),
      supabaseClient
        .from("profiles")
        .select("id, full_name, roll_no, room")
        .eq("role", "student")
        .eq("active", true)
        .order("full_name"),
    ]);

    if (slotsRes.error) throw slotsRes.error;
    if (studentsRes.error) throw studentsRes.error;

    const slotsMap = {};
    for (const row of slotsRes.data || []) {
      const start = parseSqlTimeToMinutes(row.start_time);
      const end = parseSqlTimeToMinutes(row.end_time);
      slotsMap[row.meal] = {
        key: row.meal,
        label: MEALS[row.meal] ? MEALS[row.meal].label : row.meal,
        start,
        end,
        windowText: `${formatMinutes(start)} – ${formatMinutes(end)}`,
      };
    }
    state.liveVolunteer.mealSlots = Object.keys(slotsMap).length ? slotsMap : null;
    state.liveVolunteer.students = studentsRes.data || [];

    const currentMeal = getLiveVolunteerCurrentMeal();
    if (currentMeal) {
      const countRes = await supabaseClient.rpc("get_served_count", {
        p_meal: currentMeal.key,
      });
      if (!countRes.error && typeof countRes.data === "number") {
        state.liveVolunteer.servedCount = countRes.data;
      }
    } else {
      state.liveVolunteer.servedCount = 0;
    }
  } catch (err) {
    state.liveVolunteer.error =
      (err && err.message) || "Failed to load counter data.";
  } finally {
    state.liveVolunteer.loading = false;
    render();
  }
}

function mapRpcResultToScanResult(data, fallbackReason = "") {
  const code = data && data.result ? data.result : "expired";
  const mealKey = data && data.meal ? data.meal : null;
  const mealLabel =
    mealKey && MEALS[mealKey] ? MEALS[mealKey].label : mealKey || "Meal";
  const studentName = (data && data.student_name) || "Unknown student";
  const room = (data && data.room) || "—";

  if (code === "allowed") {
    const timeStr = data.used_at ? formatIstTimeFromIso(data.used_at) : "";
    return {
      allowed: true,
      status: "Allowed",
      studentName,
      room,
      mealLabel,
      reason: timeStr ? `Approved at ${timeStr}.` : "Approved.",
    };
  }
  if (code === "already_used") {
    const firstTime = data.used_at ? formatIstTimeFromIso(data.used_at) : "earlier today";
    return {
      allowed: false,
      status: "Already used",
      studentName,
      room,
      mealLabel,
      reason: `First used today at ${firstTime}.`,
    };
  }
  if (code === "not_valid_now") {
    return {
      allowed: false,
      status: "Not valid now",
      studentName,
      room,
      mealLabel,
      reason: "Meal window is not open now.",
    };
  }
  if (code === "no_coupons_left") {
    return {
      allowed: false,
      status: "No coupons left",
      studentName,
      room,
      mealLabel,
      reason: "0 coupons remaining this month.",
    };
  }
  return {
    allowed: false,
    status: "QR expired",
    studentName,
    room,
    mealLabel,
    reason: fallbackReason || "Ask the student to refresh their QR.",
  };
}

async function verifyScanWithSupabase(tokenStr) {
  if (!supabaseClient || state.liveVolunteer.verifying) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    state.liveVolunteer.error = "You are offline. Cannot verify scan.";
    render();
    return;
  }

  state.liveVolunteer.verifying = true;
  state.liveVolunteer.error = "";
  render();

  try {
    const { data, error } = await supabaseClient.rpc("verify_scan", {
      p_token: String(tokenStr || "").trim(),
    });
    if (error) throw error;

    state.scanResult = mapRpcResultToScanResult(data);
    scheduleResultClear();

    const currentMeal = getLiveVolunteerCurrentMeal();
    if (currentMeal && data && data.result === "allowed") {
      const countRes = await supabaseClient.rpc("get_served_count", {
        p_meal: currentMeal.key,
      });
      if (!countRes.error && typeof countRes.data === "number") {
        state.liveVolunteer.servedCount = countRes.data;
      }
    }
  } catch (err) {
    state.liveVolunteer.error = (err && err.message) || "Scan verification failed.";
  } finally {
    state.liveVolunteer.verifying = false;
    render();
  }
}

async function approveManualWithSupabase(studentId) {
  if (!supabaseClient || state.liveVolunteer.verifying) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    state.liveVolunteer.error = "You are offline. Cannot approve manually.";
    render();
    return;
  }

  state.liveVolunteer.verifying = true;
  state.liveVolunteer.error = "";
  render();

  try {
    const { data, error } = await supabaseClient.rpc("approve_manual", {
      p_student_id: studentId,
    });
    if (error) throw error;

    state.scanResult = mapRpcResultToScanResult(data);
    scheduleResultClear();

    const currentMeal = getLiveVolunteerCurrentMeal();
    if (currentMeal && data && data.result === "allowed") {
      const countRes = await supabaseClient.rpc("get_served_count", {
        p_meal: currentMeal.key,
      });
      if (!countRes.error && typeof countRes.data === "number") {
        state.liveVolunteer.servedCount = countRes.data;
      }
    }
  } catch (err) {
    state.liveVolunteer.error = (err && err.message) || "Manual approval failed.";
  } finally {
    state.liveVolunteer.verifying = false;
    render();
  }
}

async function stopVolunteerCamera() {
  state.liveVolunteer.cameraActive = false;
  if (html5QrInstance) {
    try {
      await html5QrInstance.stop();
      html5QrInstance.clear();
    } catch (_) {
      // Ignore camera stop errors
    }
    html5QrInstance = null;
  }
}

async function startVolunteerCamera() {
  state.liveVolunteer.cameraError = "";
  if (typeof Html5Qrcode === "undefined") {
    state.liveVolunteer.cameraError =
      "Camera scanner library failed to load. Paste a token below.";
    render();
    return;
  }

  state.liveVolunteer.cameraActive = true;
  render();

  try {
    html5QrInstance = new Html5Qrcode("qr-reader");
    await html5QrInstance.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      async (decodedText) => {
        await stopVolunteerCamera();
        await verifyScanWithSupabase(decodedText);
      },
      () => {}
    );
  } catch (err) {
    state.liveVolunteer.cameraActive = false;
    html5QrInstance = null;
    state.liveVolunteer.cameraError =
      "Camera unavailable (requires HTTPS and camera permission). Paste a token below.";
    render();
  }
}

function renderManualResults() {
  const isLive = getPageType() === "volunteer" && isSupabaseConfigured();
  const sourceStudents = isLive
    ? state.liveVolunteer.students.map((s) => ({
        id: s.id,
        name: s.full_name,
        roll: s.roll_no || "",
        room: s.room || "—",
      }))
    : state.students;

  const query = state.manualQuery.trim().toLowerCase();
  const matches = sourceStudents.filter(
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
                data-manual-select="${escapeHtml(s.id)}"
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

  const selected = sourceStudents.find((s) => s.id === state.manualSelectedId);
  if (!selected) {
    return listHtml;
  }

  const currentMeal = isLive ? getLiveVolunteerCurrentMeal() : getCurrentMeal();
  let statusText = "";
  let canApprove = false;

  if (!currentMeal) {
    statusText = "No meal in progress";
  } else if (isLive) {
    statusText = `${currentMeal.label} slot open`;
    canApprove = !state.liveVolunteer.verifying;
  } else {
    const rawStudent = state.students.find((s) => s.id === selected.id);
    const mealKey = currentMeal.key;
    if (rawStudent.usedToday[mealKey]) {
      statusText = `${currentMeal.label}: Already used at ${rawStudent.usedToday[mealKey]}`;
    } else if (rawStudent.coupons[mealKey] <= 0) {
      statusText = `${currentMeal.label}: No coupons left`;
    } else {
      statusText = `${currentMeal.label}: Available (${rawStudent.coupons[mealKey]} left)`;
      canApprove = true;
    }
  }

  return `
    ${listHtml}
    <div class="manual-selected">
      <div class="manual-selected-info">
        <span class="manual-selected-name">${escapeHtml(selected.name)} (${escapeHtml(selected.room)})</span>
        <span class="manual-selected-status">${escapeHtml(statusText)}</span>
      </div>
      <button
        type="button"
        id="manual-approve-btn"
        class="btn-primary manual-approve-btn"
        data-manual-approve="${escapeHtml(selected.id)}"
        ${canApprove ? "" : "disabled"}
      >
        Approve manually
      </button>
    </div>
  `;
}

function renderVolunteerView() {
  const currentMeal = getLiveVolunteerCurrentMeal();
  const servedCount = state.liveVolunteer.servedCount;
  const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;

  const slotText = currentMeal
    ? `${currentMeal.label} · ${currentMeal.windowText}`
    : "No meal in progress";

  const statusBanners = [];
  if (isOffline) {
    statusBanners.push(
      `<div class="status-banner status-banner-offline" role="status">You are offline. Cannot verify scans.</div>`
    );
  }
  if (state.liveVolunteer.loading) {
    statusBanners.push(
      `<div class="status-banner status-banner-loading" role="status">Loading mess counter...</div>`
    );
  }
  if (state.liveVolunteer.error) {
    statusBanners.push(
      `<div class="status-banner status-banner-error" role="alert"><span>${escapeHtml(state.liveVolunteer.error)}</span></div>`
    );
  }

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

  const cameraAreaHtml = state.liveVolunteer.cameraActive
    ? `
      <div id="qr-reader" class="qr-reader"></div>
      <button type="button" id="stop-camera-btn" class="btn-secondary scan-btn">
        Stop camera
      </button>
    `
    : `
      <div class="camera-frame">
        <div class="camera-reticle">QR Frame</div>
        <span class="camera-hint">Tap Scan QR to open phone camera</span>
      </div>
      <button type="button" id="scan-qr-btn" class="btn-primary scan-btn" ${isOffline || state.liveVolunteer.verifying ? "disabled" : ""}>
        ${state.liveVolunteer.verifying ? "Checking..." : "Scan QR"}
      </button>
    `;

  const cameraErrorHtml = state.liveVolunteer.cameraError
    ? `<p class="pin-error" role="alert">${escapeHtml(state.liveVolunteer.cameraError)}</p>`
    : "";

  const scannerHtml = state.scanResult
    ? ""
    : `
      <section class="scanner-card" aria-label="QR scanner">
        ${cameraAreaHtml}
        ${cameraErrorHtml}
        <form id="paste-token-form" class="paste-token-form">
          <input
            type="text"
            id="paste-token-input"
            class="search-input"
            placeholder="Paste token manually"
            aria-label="Paste QR token"
          />
          <button type="submit" class="btn-secondary paste-token-btn" ${isOffline || state.liveVolunteer.verifying ? "disabled" : ""}>
            Check
          </button>
        </form>
      </section>
    `;

  return `
    <header class="volunteer-header">
      <div>
        <h1 class="volunteer-title">Mess counter</h1>
        <p class="volunteer-slot ${currentMeal ? "volunteer-slot-open" : ""}">${escapeHtml(slotText)}</p>
      </div>
      <div class="served-box">
        <span class="served-count">${servedCount}</span>
        <span class="served-label">Served this slot</span>
      </div>
    </header>

    ${statusBanners.join("")}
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

/* --- Live Admin Data, Realtime, CSV Import/Export & Monthly Reset --- */

function unsubscribeAdminRealtime() {
  if (supabaseClient && adminRealtimeChannel) {
    supabaseClient.removeChannel(adminRealtimeChannel);
    adminRealtimeChannel = null;
  }
}

function subscribeAdminRealtime() {
  if (!supabaseClient) return;
  unsubscribeAdminRealtime();

  adminRealtimeChannel = supabaseClient
    .channel("admin-live")
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "coupons" },
      () => loadLiveAdminData()
    )
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "scan_log" },
      () => loadLiveAdminData()
    )
    .subscribe();
}

async function loadLiveAdminData() {
  if (!supabaseClient || !state.auth.profile) return;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    state.liveAdmin.error = "You are offline. Connect to load admin data.";
    state.liveAdmin.loading = false;
    render();
    return;
  }

  state.liveAdmin.loading = true;
  state.liveAdmin.error = "";
  render();

  const todayStr = getIstDateString();

  try {
    const [slotsRes, profilesRes, todayCouponsRes, logRes] = await Promise.all([
      supabaseClient.from("meal_slots").select("meal, start_time, end_time"),
      supabaseClient
        .from("profiles")
        .select("id, role, full_name, room, active"),
      supabaseClient
        .from("coupons")
        .select("meal, status")
        .eq("date", todayStr)
        .eq("status", "used"),
      supabaseClient
        .from("scan_log")
        .select("id, time, student_id, meal, result, manual")
        .order("time", { ascending: false })
        .limit(300),
    ]);

    const firstErr =
      slotsRes.error || profilesRes.error || todayCouponsRes.error || logRes.error;
    if (firstErr) throw firstErr;

    const slotsMap = {};
    for (const row of slotsRes.data || []) {
      const start = parseSqlTimeToMinutes(row.start_time);
      const end = parseSqlTimeToMinutes(row.end_time);
      slotsMap[row.meal] = {
        key: row.meal,
        label: MEALS[row.meal] ? MEALS[row.meal].label : row.meal,
        start,
        end,
        windowText: `${formatMinutes(start)} – ${formatMinutes(end)}`,
      };
    }
    state.liveAdmin.mealSlots = Object.keys(slotsMap).length ? slotsMap : null;

    const profileMap = {};
    let activeStudents = 0;
    for (const p of profilesRes.data || []) {
      profileMap[p.id] = p;
      if (p.role === "student" && p.active) {
        activeStudents += 1;
      }
    }
    state.liveAdmin.totalStudents = activeStudents;

    const servedToday = { breakfast: 0, lunch: 0, snacks: 0, dinner: 0 };
    for (const c of todayCouponsRes.data || []) {
      if (c.meal in servedToday) {
        servedToday[c.meal] += 1;
      }
    }
    state.liveAdmin.servedToday = servedToday;

    state.liveAdmin.scanLog = (logRes.data || []).map((entry) => {
      const stud = entry.student_id ? profileMap[entry.student_id] : null;
      const istParts = getIstParts(new Date(entry.time));
      return {
        id: entry.id,
        isoTime: entry.time,
        dateStr: `${istParts.year}-${istParts.month}-${istParts.day}`,
        timeStr: formatIstTimeFromIso(entry.time),
        studentName: stud ? stud.full_name : "Unknown",
        room: stud && stud.room ? stud.room : "—",
        meal: entry.meal || "—",
        result: entry.result,
        manual: Boolean(entry.manual),
      };
    });
  } catch (err) {
    state.liveAdmin.error = (err && err.message) || "Failed to load admin data.";
  } finally {
    state.liveAdmin.loading = false;
    render();
  }
}

function getFilteredAdminLogs() {
  const { date, meal, result } = state.liveAdmin.filters;
  return state.liveAdmin.scanLog.filter((entry) => {
    if (date && entry.dateStr !== date) return false;
    if (meal !== "all" && entry.meal !== meal) return false;
    if (result !== "all" && entry.result !== result) return false;
    return true;
  });
}

function csvCell(val) {
  const s = String(val ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

function exportAdminScanLogCsv() {
  const rows = getFilteredAdminLogs();
  const header = ["Date", "Time (IST)", "Student", "Room", "Meal", "Result", "Type"];
  const lines = [
    header.map(csvCell).join(","),
    ...rows.map((r) =>
      [
        r.dateStr,
        r.timeStr,
        r.studentName,
        r.room,
        r.meal,
        r.result,
        r.manual ? "Manual" : "QR",
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mess-scan-log-${state.liveAdmin.filters.date || "all"}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function parseAndValidateStudentCsv(csvText) {
  const lines = String(csvText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return {
      validRows: [],
      errors: ["CSV must include a header row and at least one student row."],
    };
  }

  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase());
  const requiredCols = ["email", "full_name", "roll_no", "room"];
  const missing = requiredCols.filter((c) => !headers.includes(c));
  if (missing.length > 0) {
    return {
      validRows: [],
      errors: [`Missing required columns: ${missing.join(", ")}`],
    };
  }

  const idx = {
    email: headers.indexOf("email"),
    full_name: headers.indexOf("full_name"),
    roll_no: headers.indexOf("roll_no"),
    room: headers.indexOf("room"),
  };

  const validRows = [];
  const errors = [];
  const seenEmails = new Set();
  const seenRolls = new Set();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(",").map((c) => c.trim());
    const rowNum = i + 1;
    const email = (cols[idx.email] || "").toLowerCase();
    const full_name = cols[idx.full_name] || "";
    const roll_no = cols[idx.roll_no] || "";
    const room = cols[idx.room] || "";

    const rowErrs = [];
    if (!emailRegex.test(email)) rowErrs.push("invalid email");
    if (!full_name) rowErrs.push("missing full_name");
    if (!roll_no) rowErrs.push("missing roll_no");
    if (!room) rowErrs.push("missing room");
    if (email && seenEmails.has(email)) rowErrs.push("duplicate email");
    if (roll_no && seenRolls.has(roll_no)) rowErrs.push("duplicate roll_no");

    if (rowErrs.length > 0) {
      errors.push(`Row ${rowNum}: ${rowErrs.join(", ")}`);
    } else {
      seenEmails.add(email);
      seenRolls.add(roll_no);
      validRows.push({ email, full_name, roll_no, room });
    }
  }

  return { validRows, errors };
}

async function handleImportStudents() {
  const validRows = state.liveAdmin.csvPreview.validRows;
  if (!supabaseClient || !state.auth.session || validRows.length === 0) return;

  state.liveAdmin.csvPreview.importing = true;
  state.liveAdmin.csvPreview.resultMessage = "";
  render();

  try {
    const resp = await fetch(`${SUPABASE_CONFIG.url}/functions/v1/import-students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${state.auth.session.access_token}`,
      },
      body: JSON.stringify({ students: validRows }),
    });
    const body = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      state.liveAdmin.csvPreview.errors = [body.error || "Import failed."];
    } else {
      state.liveAdmin.csvPreview.resultMessage = `Imported ${body.imported || 0} student(s).`;
      if (Array.isArray(body.errors) && body.errors.length > 0) {
        state.liveAdmin.csvPreview.errors = body.errors;
      } else {
        state.liveAdmin.csvPreview.validRows = [];
      }
      await loadLiveAdminData();
    }
  } catch (err) {
    state.liveAdmin.csvPreview.errors = [
      (err && err.message) || "Network error during import.",
    ];
  } finally {
    state.liveAdmin.csvPreview.importing = false;
    render();
  }
}

async function handleMonthlyReset() {
  if (!supabaseClient) return;
  state.liveAdmin.error = "";
  state.liveAdmin.message = "";
  render();

  const { data, error } = await supabaseClient.rpc("monthly_reset", {
    p_default_remaining: 30,
  });
  if (error) {
    state.liveAdmin.error = error.message || "Monthly reset failed.";
  } else {
    state.liveAdmin.message = `Monthly reset complete: ${data} allowance row(s) created for next month.`;
  }
  render();
}

function renderAdminStaffSection() {
  const staffRows = state.auth.staffList.length
    ? state.auth.staffList
        .map((s) => {
          const isSelf = state.auth.profile && s.id === state.auth.profile.id;
          return `
            <div class="staff-row">
              <div>
                <div class="staff-name">${escapeHtml(s.full_name)}</div>
                <div class="staff-meta">${escapeHtml(s.role)} · ${s.active ? "Active" : "Inactive"}</div>
              </div>
              <button
                type="button"
                class="btn-small"
                data-staff-toggle="${escapeHtml(s.id)}"
                data-next-active="${String(!s.active)}"
                ${isSelf ? "disabled" : ""}
              >
                ${s.active ? "Deactivate" : "Activate"}
              </button>
            </div>
          `;
        })
        .join("")
    : `<p class="empty-note">No staff accounts loaded.</p>`;

  return `
    <h2 class="section-title">Staff accounts</h2>
    <section class="card-panel" aria-label="Staff accounts">
      <div class="staff-list">${staffRows}</div>
      <form id="create-staff-form" class="auth-form">
        <div class="auth-field">
          <label for="staff-name-input">Full name</label>
          <input type="text" id="staff-name-input" class="search-input" required />
        </div>
        <div class="auth-field">
          <label for="staff-email-input">Email</label>
          <input type="email" id="staff-email-input" class="search-input" required />
        </div>
        <div class="auth-field">
          <label for="staff-password-input">Password</label>
          <input type="password" id="staff-password-input" class="search-input" minlength="8" required />
        </div>
        <div class="auth-field">
          <label for="staff-role-select">Role</label>
          <select id="staff-role-select" class="search-input">
            <option value="volunteer">Volunteer</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <button type="submit" class="btn-primary">Create staff account</button>
      </form>
    </section>
  `;
}

function renderAdminView() {
  const time = getIstMinutesNow();
  const totalStudents = state.liveAdmin.totalStudents;
  const slots = state.liveAdmin.mealSlots || MEALS;
  const isOffline = typeof navigator !== "undefined" && navigator.onLine === false;

  const statusBanners = [];
  if (isOffline) {
    statusBanners.push(
      `<div class="status-banner status-banner-offline" role="status">You are offline. Live updates paused.</div>`
    );
  }
  if (state.liveAdmin.loading) {
    statusBanners.push(
      `<div class="status-banner status-banner-loading" role="status">Loading admin data...</div>`
    );
  }
  if (state.liveAdmin.error) {
    statusBanners.push(
      `<div class="status-banner status-banner-error" role="alert"><span>${escapeHtml(state.liveAdmin.error)}</span></div>`
    );
  }
  if (state.liveAdmin.message) {
    statusBanners.push(
      `<div class="auth-info" role="status">${escapeHtml(state.liveAdmin.message)}</div>`
    );
  }

  const mealCardsHtml = MEAL_ORDER.map((mealKey) => {
    const meal = slots[mealKey] || MEALS[mealKey];
    const isOpen = time >= meal.start && time < meal.end;
    const isClosed = time >= meal.end;

    const served = state.liveAdmin.servedToday[mealKey] || 0;
    const unused = Math.max(0, totalStudents - served);
    const unusedText = isClosed
      ? `${unused} unused, window closed`
      : `${unused} unused`;

    return `
      <article class="admin-meal-card ${isOpen ? "admin-meal-open" : ""}">
        <div>
          <h3 class="admin-meal-title">
            ${escapeHtml(meal.label)}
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

  const filteredLogs = getFilteredAdminLogs();
  const logRowsHtml = filteredLogs.length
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
            ${filteredLogs
              .map((entry) => {
                const mealLabel = MEALS[entry.meal] ? MEALS[entry.meal].label : entry.meal;
                const resultClass =
                  entry.result === "allowed" ? "log-result-ok" : "log-result-bad";
                return `
                  <tr>
                    <td>${escapeHtml(entry.timeStr)}</td>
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
    : `<p class="empty-note">No matching scans.</p>`;

  const csv = state.liveAdmin.csvPreview;
  const csvErrorsHtml = csv.errors.length
    ? `<ul class="csv-errors">${csv.errors.map((e) => `<li>${escapeHtml(e)}</li>`).join("")}</ul>`
    : "";
  const csvMsgHtml = csv.resultMessage
    ? `<p class="auth-info">${escapeHtml(csv.resultMessage)}</p>`
    : "";

  return `
    ${statusBanners.join("")}

    <div class="admin-actions-row">
      <h2 class="section-title" style="margin: 0">Today's counts (${totalStudents} students)</h2>
      <button type="button" id="monthly-reset-btn" class="btn-small" ${isOffline ? "disabled" : ""}>
        Run monthly reset
      </button>
    </div>

    <section class="admin-meals-grid" aria-label="Today's counts per meal">
      ${mealCardsHtml}
    </section>

    <h2 class="section-title">Scan log</h2>
    <section class="card-panel" aria-label="Scan log">
      <div class="filter-grid">
        <input
          type="date"
          id="filter-date"
          class="search-input"
          value="${escapeHtml(state.liveAdmin.filters.date)}"
          aria-label="Filter by date"
        />
        <select id="filter-meal" class="search-input" aria-label="Filter by meal">
          <option value="all" ${state.liveAdmin.filters.meal === "all" ? "selected" : ""}>All meals</option>
          <option value="breakfast" ${state.liveAdmin.filters.meal === "breakfast" ? "selected" : ""}>Breakfast</option>
          <option value="lunch" ${state.liveAdmin.filters.meal === "lunch" ? "selected" : ""}>Lunch</option>
          <option value="snacks" ${state.liveAdmin.filters.meal === "snacks" ? "selected" : ""}>Snacks</option>
          <option value="dinner" ${state.liveAdmin.filters.meal === "dinner" ? "selected" : ""}>Dinner</option>
        </select>
        <select id="filter-result" class="search-input" aria-label="Filter by result">
          <option value="all" ${state.liveAdmin.filters.result === "all" ? "selected" : ""}>All results</option>
          <option value="allowed" ${state.liveAdmin.filters.result === "allowed" ? "selected" : ""}>allowed</option>
          <option value="already_used" ${state.liveAdmin.filters.result === "already_used" ? "selected" : ""}>already_used</option>
          <option value="not_valid_now" ${state.liveAdmin.filters.result === "not_valid_now" ? "selected" : ""}>not_valid_now</option>
          <option value="expired" ${state.liveAdmin.filters.result === "expired" ? "selected" : ""}>expired</option>
          <option value="no_coupons_left" ${state.liveAdmin.filters.result === "no_coupons_left" ? "selected" : ""}>no_coupons_left</option>
        </select>
      </div>
      <div class="admin-actions-row">
        <span class="empty-note">${filteredLogs.length} row(s)</span>
        <button type="button" id="export-csv-btn" class="btn-small" ${filteredLogs.length === 0 ? "disabled" : ""}>
          Export CSV
        </button>
      </div>
      ${logRowsHtml}
    </section>

    <h2 class="section-title">Import students (CSV)</h2>
    <section class="card-panel" aria-label="Import students from CSV">
      <p class="empty-note" style="margin-bottom: 10px">
        Columns: <code>email,full_name,roll_no,room</code>
      </p>
      <input type="file" id="csv-file-input" accept=".csv,text/csv" class="search-input" />
      ${csvMsgHtml}
      ${csvErrorsHtml}
      ${
        csv.validRows.length > 0
          ? `<button type="button" id="import-csv-btn" class="btn-primary" style="margin-top: 10px; width: 100%" ${csv.importing ? "disabled" : ""}>
              ${csv.importing ? "Importing..." : `Import ${csv.validRows.length} valid student(s)`}
            </button>`
          : ""
      }
    </section>

    ${renderAdminStaffSection()}
  `;
}

/* --- Auth Screens, Session Bar, Demo Controls & Page Shell --- */

function renderAuthScreen(page) {
  const errorHtml = state.auth.error
    ? `<p class="pin-error" role="alert">${escapeHtml(state.auth.error)}</p>`
    : "";
  const msgHtml = state.auth.message
    ? `<p class="auth-info" role="status">${escapeHtml(state.auth.message)}</p>`
    : "";
  const configNotice = !isSupabaseConfigured()
    ? `<p class="empty-note">Configure <code>SUPABASE_CONFIG.url</code> and <code>anonKey</code> in <code>shared.js</code> to enable login.</p>`
    : "";

  if (page === "student") {
    const otpVerifyHtml = state.auth.otpSentEmail
      ? `
        <form id="student-otp-verify-form" class="auth-form">
          <div class="auth-field">
            <label for="auth-otp">6-digit code</label>
            <input
              type="text"
              id="auth-otp"
              class="search-input"
              inputmode="numeric"
              maxlength="6"
              placeholder="123456"
              required
            />
          </div>
          <button type="submit" class="btn-primary scan-btn" ${state.auth.loading ? "disabled" : ""}>
            Verify code
          </button>
        </form>
      `
      : "";

    return `
      <section class="auth-card" aria-label="Student sign in">
        <h1 class="auth-title">Student sign in</h1>
        <p class="auth-subtitle">Sign in with your pre-registered college email.</p>
        ${configNotice}
        ${errorHtml}
        ${msgHtml}
        <form id="student-otp-form" class="auth-form">
          <div class="auth-field">
            <label for="auth-email">College email</label>
            <input
              type="email"
              id="auth-email"
              class="search-input"
              placeholder="name@college.edu"
              value="${escapeHtml(state.auth.otpSentEmail)}"
              required
            />
          </div>
          <button type="submit" class="btn-primary scan-btn" ${state.auth.loading ? "disabled" : ""}>
            Send login link / code
          </button>
        </form>
        ${otpVerifyHtml}
      </section>
    `;
  }

  const label = page === "admin" ? "Admin" : "Volunteer";
  return `
    <section class="auth-card" aria-label="${label} sign in">
      <h1 class="auth-title">${label} sign in</h1>
      <p class="auth-subtitle">Sign in with your staff email and password.</p>
      ${configNotice}
      ${errorHtml}
      ${msgHtml}
      <form id="staff-login-form" class="auth-form">
        <div class="auth-field">
          <label for="auth-email">Staff email</label>
          <input type="email" id="auth-email" class="search-input" required />
        </div>
        <div class="auth-field">
          <label for="auth-password">Password</label>
          <input type="password" id="auth-password" class="search-input" required />
        </div>
        <button type="submit" class="btn-primary scan-btn" ${state.auth.loading ? "disabled" : ""}>
          Sign in
        </button>
      </form>
    </section>
  `;
}

function renderSessionBar() {
  if (!state.auth.profile) return "";
  return `
    <div class="session-bar">
      <span class="session-user">${escapeHtml(state.auth.profile.full_name)} (${escapeHtml(state.auth.profile.role)})</span>
      <button type="button" id="signout-btn" class="btn-small">Sign out</button>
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

  if (!isPageAuthorized(page)) {
    stopQrTimer();
    viewRoot.innerHTML = renderAuthScreen(page);
    return;
  }

  if (page === "student") {
    viewRoot.innerHTML = renderSessionBar() + renderStudentView();
    syncStudentQrPanel();
    return;
  }

  stopQrTimer();

  if (page === "volunteer") {
    viewRoot.innerHTML = renderSessionBar() + renderVolunteerView();
    return;
  }

  viewRoot.innerHTML = renderSessionBar() + renderAdminView();
}

function render() {
  const page = getPageType();
  const demoSection = document.querySelector(".demo-controls");
  const authorized = isPageAuthorized(page);

  if (demoSection) {
    demoSection.hidden = !authorized;
  }

  if (authorized) {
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
        requestStudentQr(showBtn.dataset.meal);
        return;
      }

      if (e.target.closest("#qr-hide-btn")) {
        state.liveStudent.qr = {
          open: false,
          meal: null,
          token: "",
          issuedAtMs: 0,
          expiresAtMs: 0,
          loading: false,
          error: "",
        };
        stopQrTimer();
        render();
        return;
      }

      if (e.target.closest("#retry-student-btn")) {
        loadLiveStudentData();
        return;
      }

      if (e.target.closest("#scan-qr-btn")) {
        startVolunteerCamera();
        return;
      }

      if (e.target.closest("#stop-camera-btn")) {
        stopVolunteerCamera().then(() => render());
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
        approveManualWithSupabase(manualApproveBtn.dataset.manualApprove);
        return;
      }

      if (e.target.closest("#signout-btn")) {
        handleSignOut();
        return;
      }

      const staffToggleBtn = e.target.closest("[data-staff-toggle]");
      if (staffToggleBtn && !staffToggleBtn.disabled) {
        handleToggleStaffActive(
          staffToggleBtn.dataset.staffToggle,
          staffToggleBtn.dataset.nextActive === "true"
        );
        return;
      }

      if (e.target.closest("#monthly-reset-btn")) {
        handleMonthlyReset();
        return;
      }

      if (e.target.closest("#export-csv-btn")) {
        exportAdminScanLogCsv();
        return;
      }

      if (e.target.closest("#import-csv-btn")) {
        handleImportStudents();
        return;
      }

      const copyBtn = e.target.closest("#qr-copy-btn");
      if (copyBtn) {
        const tokenToCopy = state.liveStudent.qr.token;
        if (tokenToCopy && navigator.clipboard) {
          navigator.clipboard.writeText(tokenToCopy).then(() => {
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

    viewRoot.addEventListener("change", (e) => {
      if (e.target.id === "filter-date") {
        state.liveAdmin.filters.date = e.target.value;
        render();
        return;
      }
      if (e.target.id === "filter-meal") {
        state.liveAdmin.filters.meal = e.target.value;
        render();
        return;
      }
      if (e.target.id === "filter-result") {
        state.liveAdmin.filters.result = e.target.value;
        render();
        return;
      }
      if (e.target.id === "csv-file-input") {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const parsed = parseAndValidateStudentCsv(reader.result);
          state.liveAdmin.csvPreview = {
            validRows: parsed.validRows,
            errors: parsed.errors,
            importing: false,
            resultMessage: "",
          };
          render();
        };
        reader.readAsText(file);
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
      if (e.target.id === "student-otp-form") {
        e.preventDefault();
        const emailEl = document.getElementById("auth-email");
        handleStudentOtpRequest(emailEl ? emailEl.value : "");
        return;
      }

      if (e.target.id === "student-otp-verify-form") {
        e.preventDefault();
        const otpEl = document.getElementById("auth-otp");
        handleStudentOtpVerify(otpEl ? otpEl.value : "");
        return;
      }

      if (e.target.id === "staff-login-form") {
        e.preventDefault();
        const emailEl = document.getElementById("auth-email");
        const passEl = document.getElementById("auth-password");
        handleStaffLogin(emailEl ? emailEl.value : "", passEl ? passEl.value : "");
        return;
      }

      if (e.target.id === "create-staff-form") {
        e.preventDefault();
        const nameEl = document.getElementById("staff-name-input");
        const emailEl = document.getElementById("staff-email-input");
        const passEl = document.getElementById("staff-password-input");
        const roleEl = document.getElementById("staff-role-select");
        handleCreateStaff(
          emailEl ? emailEl.value : "",
          passEl ? passEl.value : "",
          nameEl ? nameEl.value : "",
          roleEl ? roleEl.value : "volunteer"
        );
        return;
      }

      if (e.target.id === "paste-token-form") {
        e.preventDefault();
        const tokenInput = document.getElementById("paste-token-input");
        const tokenStr = tokenInput ? tokenInput.value : "";
        verifyScanWithSupabase(tokenStr);
      }
    });
  }

  window.addEventListener("storage", (e) => {
    if (e.key === STORAGE_KEY) {
      loadState();
      render();
    }
  });

  window.addEventListener("online", () => {
    const page = getPageType();
    if (page === "student" && isPageAuthorized("student")) {
      loadLiveStudentData();
    } else if (page === "volunteer" && isPageAuthorized("volunteer")) {
      loadLiveVolunteerData();
    } else if (page === "admin" && isPageAuthorized("admin")) {
      loadLiveAdminData();
    } else {
      render();
    }
  });

  window.addEventListener("offline", () => {
    render();
  });

  render();
  if (supabaseClient) {
    syncAuthSession();
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", initApp);
}
