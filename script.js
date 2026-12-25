const SUPABASE_URL = "https://iagievvxkmmyxjzrehga.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_8muA03jKlmNHM8AW5CHG8g_7E44ITZ1";
const db = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const ICT_WHATSAPP_NUMBER = "2348146180433";

const COURSES = {
  data: { name: "Data Analysis", amount: 220000 },
  web: { name: "Web Development", amount: 250000 },
  excel: { name: "Excel", amount: 50000 },
  cyber: { name: "Cyber Security", amount: 880000 },
  affiliate: { name: "Affiliate Marketing", amount: 60000 },
  software: { name: "Software Development", amount: 550000 }
};

const defaultTestimonies = [
  { name: "Verified Student", course_name: "Web Development", rating: 5, text: "I learned HTML, CSS and JavaScript with practical projects." },
  { name: "Verified Student", course_name: "Data Analysis", rating: 5, text: "The training helped me understand Excel and data reports better." },
  { name: "Verified Student", course_name: "Excel", rating: 5, text: "I can now use formulas, PivotTables and charts confidently at work." },
  { name: "Verified Student", course_name: "Cyber Security", rating: 5, text: "The lessons were practical and easy to follow from the beginning." },
  { name: "Verified Student", course_name: "Affiliate Marketing", rating: 5, text: "I learned how to promote products and track my sales properly." },
  { name: "Verified Student", course_name: "Software Development", rating: 5, text: "We built real projects, not only theory. That helped me a lot." }
];

let testimonyIndex = 0;
let testimonyTimer = null;
let lastStats = null;
let currentTestimonies = defaultTestimonies.slice();

function el(id) { return document.getElementById(id); }
function setText(id, value) { const node = el(id); if (node) node.textContent = value == null ? "" : String(value); }
function showMessage(element, text, isError) {
  if (!element) return;
  element.textContent = text;
  element.style.color = isError ? "#c0392b" : "#07875f";
}
function money(amount) { return "₦" + Number(amount || 0).toLocaleString("en-NG"); }
function validEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function uniqueReference() {
  const now = new Date();
  const part = now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, "0") +
    String(now.getDate()).padStart(2, "0") +
    String(now.getHours()).padStart(2, "0") +
    String(now.getMinutes()).padStart(2, "0") +
    String(now.getSeconds()).padStart(2, "0");
  return "CTL-" + part + "-" + Math.floor(1000 + Math.random() * 9000);
}
async function hashPassword(password) {
  if (window.crypto && crypto.subtle && window.isSecureContext) {
    const data = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hashBuffer)).map(function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }
  let hash = 5381;
  for (let i = 0; i < password.length; i++) {
    hash = ((hash << 5) + hash + password.charCodeAt(i)) >>> 0;
  }
  return "fallback-" + hash.toString(16);
}
async function rpc(name, params) {
  if (!db) throw new Error("Supabase did not load. Check your internet connection and refresh.");
  const result = params ? await db.rpc(name, params) : await db.rpc(name);
  if (result.error) throw result.error;
  return result.data;
}
async function rpcVariants(name, variants) {
  let lastError = null;
  for (const params of variants) {
    try { return await rpc(name, params); }
    catch (error) { lastError = error; }
  }
  throw lastError || new Error(name + " failed.");
}
function normalizeUser(raw) {
  if (!raw) return null;
  const user = Array.isArray(raw) ? raw[0] : raw;
  if (!user) return null;
  const courseKey = user.course_key || user.course || "web";
  const course = COURSES[courseKey] || { name: user.course_name || "Course", amount: user.course_amount || 0 };
  return Object.assign({}, user, {
    full_name: user.full_name || user.name || "Student",
    email: String(user.email || "").toLowerCase(),
    phone: user.phone || "",
    course_key: courseKey,
    course_name: user.course_name || course.name,
    course_amount: Number(user.course_amount || course.amount || 0),
    learning_mode: user.learning_mode || user.learningMode || "Physical",
    preferred_start: user.preferred_start || user.preferredStart || "",
    payment_reference: user.payment_reference || user.paymentReference || "",
    payment_status: user.payment_status || user.paymentStatus || "Not paid",
    approval_status: String(user.approval_status || "pending").toLowerCase(),
    proof_submitted_at: user.proof_submitted_at || user.proofSubmittedAt || null,
    testimony_submitted: Boolean(user.testimony_submitted)
  });
}
function getCurrentUser() {
  try {
    const saved = JSON.parse(localStorage.getItem("ctl_current_user") || "null");
    if (saved) return normalizeUser(saved);
  } catch (error) {}
  try {
    const email = localStorage.getItem("ctl_current_email");
    const users = JSON.parse(localStorage.getItem("ctl_users") || "[]");
    const oldUser = users.find(function (user) { return user.email === email; });
    return oldUser ? normalizeUser(oldUser) : null;
  } catch (error) { return null; }
}
function saveCurrentUser(rawUser) {
  const user = normalizeUser(rawUser);
  if (!user) return null;
  localStorage.setItem("ctl_current_user", JSON.stringify(user));
  localStorage.setItem("ctl_current_email", user.email);
  return user;
}
function approvalStatus(user) { return String((user && user.approval_status) || "pending").toLowerCase(); }
function isAccepted(user) { return approvalStatus(user) === "accepted"; }
function isRejected(user) { return approvalStatus(user) === "rejected"; }
function hasSentProof(user) { return Boolean(user && user.proof_submitted_at); }
function displayStatus(user) {
  if (isAccepted(user)) return "Registration Confirmed";
  if (isRejected(user)) return "Registration Rejected";
  if (hasSentProof(user)) return "Waiting for Admin Approval";
  return "Payment Pending";
}
function canShareTestimony(user) { return isAccepted(user); }

function updateTestimonyAccess(user) {
  const lock = el("testimonyLock");
  const form = el("testimonyForm");
  if (!lock || !form) return;
  const registerBtn = el("lockRegisterBtn");
  const loginBtn = el("lockLoginBtn");
  const paymentBtn = el("lockPaymentBtn");
  [registerBtn, loginBtn, paymentBtn].forEach(function (btn) {
    if (btn) btn.classList.add("hidden");
  });

  if (canShareTestimony(user)) {
    lock.classList.add("hidden");
    form.classList.remove("hidden");
    return;
  }

  lock.classList.remove("hidden");
  form.classList.add("hidden");

  if (!user) {
    setText("testimonyLockTitle", "Share testimony is for verified students");
    setText("testimonyLockText", "Register for a course, complete payment and send proof on 【entity-WhatsApp¦canonical_name=WhatsApp】 before you can share testimony.");
    if (registerBtn) registerBtn.classList.remove("hidden");
    if (loginBtn) loginBtn.classList.remove("hidden");
    return;
  }
  if (isRejected(user)) {
    setText("testimonyLockTitle", "Registration rejected");
    setText("testimonyLockText", "Admin rejected this registration. Check your payment proof and send the correct proof again on 【entity-WhatsApp¦canonical_name=WhatsApp】.");
    if (paymentBtn) { paymentBtn.textContent = "Go to Payment"; paymentBtn.classList.remove("hidden"); }
    return;
  }
  if (hasSentProof(user)) {
    setText("testimonyLockTitle", "Waiting for admin approval");
    setText("testimonyLockText", "Your payment proof has been submitted. After admin clicks Accept in Supabase, testimony sharing will unlock here.");
    if (paymentBtn) { paymentBtn.textContent = "Open Payment"; paymentBtn.classList.remove("hidden"); }
    return;
  }
  setText("testimonyLockTitle", "Send proof on 【entity-WhatsApp¦canonical_name=WhatsApp】 to share testimony");
  setText("testimonyLockText", "You have registered, but payment proof is not submitted yet. Complete payment and click Send Proof Image on 【entity-WhatsApp¦canonical_name=WhatsApp】.");
  if (paymentBtn) { paymentBtn.textContent = "Go to Payment"; paymentBtn.classList.remove("hidden"); }
}

function initials(name) {
  return String(name || "CT").trim().split(/\s+/).slice(0, 2).map(function (part) {
    return part.charAt(0).toUpperCase();
  }).join("") || "CT";
}

function showStudentArea(rawUser) {
  const user = normalizeUser(rawUser);
  if (!user) { hideStudentArea(); return; }
  const course = COURSES[user.course_key] || { name: user.course_name, amount: user.course_amount };
  const reference = user.payment_reference || uniqueReference();
  const status = displayStatus(user);

  if (el("dashboardSection")) el("dashboardSection").classList.remove("hidden");
  if (el("paymentSection")) el("paymentSection").classList.remove("hidden");
  if (el("userBox")) el("userBox").classList.remove("hidden");
  if (el("navDashboard")) el("navDashboard").classList.remove("hidden");

  setText("welcomeText", "Welcome, " + user.full_name + ". You registered for " + course.name + ".");
  setText("paymentStatusText", "Payment status: " + status);
  setText("transferCourse", course.name);
  setText("transferAmount", money(course.amount));
  setText("transferReference", reference);

  setText("dashAvatar", initials(user.full_name));
  setText("dashWelcome", "Welcome, " + user.full_name);
  setText("dashCourseLine", course.name + " • " + user.learning_mode + " learning");
  setText("dashCourse", course.name);
  setText("dashAmount", money(course.amount));
  setText("dashPaymentStatus", status);
  setText("dashMode", user.learning_mode);
  setText("dashName", user.full_name);
  setText("dashEmail", user.email);
  setText("dashPhone", user.phone);
  setText("dashStart", user.preferred_start || "As soon as possible");
  setText("dashReference", reference);
  setText("dashFullStatus", status);

  const pill = el("dashStatusPill");
  if (pill) {
    pill.textContent = status;
    pill.className = "status-pill " + (isAccepted(user) ? "status-done" : "status-pending");
  }

  const step2 = el("dashStep2");
  const step3 = el("dashStep3");
  if (step2) step2.className = "progress-step " + (hasSentProof(user) || isAccepted(user) ? "done" : "current");
  setText("dashStep2Icon", hasSentProof(user) || isAccepted(user) ? "✓" : "2");
  setText("dashStep2Desc", hasSentProof(user)
    ? "Payment proof submitted. Waiting for admin confirmation."
    : "Pay by bank transfer and send proof image on WhatsApp.");

  if (step3) step3.className = "progress-step " + (isAccepted(user) ? "done" : (hasSentProof(user) ? "current" : "locked"));
  setText("dashStep3Icon", isAccepted(user) ? "✓" : (hasSentProof(user) ? "3" : "🔒"));
  setText("dashStep3Desc", isAccepted(user)
    ? "Your registration is confirmed. You can share testimony now."
    : (hasSentProof(user)
      ? "Unlocks after admin clicks Accept in Supabase."
      : "Unlocks after admin accepts your payment proof."));

  setText("dashNextStep", isAccepted(user)
    ? "Next step: Share your testimony below and prepare for your class."
    : (isRejected(user)
      ? "Next step: Send the correct payment proof again on WhatsApp."
      : (hasSentProof(user)
        ? "Next step: Wait for admin approval. This dashboard updates automatically after Accept."
        : "Next step: Complete payment and send proof image on 【entity-WhatsApp¦canonical_name=WhatsApp】.")));

  if (lastStats) applyStatsToDashboard(lastStats);
  updateTestimonyAccess(user);
}
window.showStudentArea = showStudentArea;

function hideStudentArea() {
  ["dashboardSection", "paymentSection", "userBox", "navDashboard"].forEach(function (id) {
    if (el(id)) el(id).classList.add("hidden");
  });
  updateTestimonyAccess(null);
}

function fallbackStats() {
  let users = [];
  try { users = JSON.parse(localStorage.getItem("ctl_users") || "[]"); } catch (error) {}
  const proofUsers = users.filter(function (user) { return user.proofSubmittedAt || user.proof_submitted_at; });
  return {
    total_students: proofUsers.length,
    total_teachers: 6,
    total_courses: 6,
    total_registrations: users.length,
    proof_submitted: proofUsers.length,
    total_testimonies: currentTestimonies.length,
    physical_students: proofUsers.filter(function (u) { return (u.learningMode || u.learning_mode) === "Physical"; }).length,
    online_students: proofUsers.filter(function (u) { return (u.learningMode || u.learning_mode) === "Online"; }).length,
    per_course: Object.values(COURSES).map(function (course) {
      const rows = users.filter(function (u) { return (COURSES[u.course || u.course_key] || {}).name === course.name; });
      return {
        course_name: course.name,
        registrations: rows.length,
        students: rows.filter(function (u) { return u.proofSubmittedAt || u.proof_submitted_at; }).length
      };
    })
  };
}

function applyStatsToDashboard(stats) {
  const totalStudents = Math.max(Number(stats.total_students || 0), Number(stats.proof_submitted || 0));
  setText("dashStatStudents", totalStudents);
  setText("dashStatTeachers", Number(stats.total_teachers || 6));
  setText("dashStatCourses", Number(stats.total_courses || 6));
  setText("dashStatRegistrations", Number(stats.total_registrations || 0));
}

function renderLiveDashboard(rawStats) {
  const stats = rawStats && typeof rawStats === "object" ? rawStats : fallbackStats();
  lastStats = stats;
  const totalStudents = Math.max(Number(stats.total_students || 0), Number(stats.proof_submitted || 0));

  setText("statTotalStudents", totalStudents);
  setText("statTotalTeachers", Number(stats.total_teachers || 6));
  setText("statTotalCourses", Number(stats.total_courses || 6));
  setText("statTotalRegistrations", Number(stats.total_registrations || 0));
  setText("statProofSubmitted", Number(stats.proof_submitted || 0));
  setText("statTotalTestimonies", Number(stats.total_testimonies || currentTestimonies.length));
  setText("statPhysical", Number(stats.physical_students || 0));
  setText("statOnline", Number(stats.online_students || 0));
  applyStatsToDashboard(stats);

  const rowsByCourse = {};
  (Array.isArray(stats.per_course) ? stats.per_course : []).forEach(function (row) {
    if (row && row.course_name) rowsByCourse[row.course_name] = row;
  });

  const courseRows = Object.values(COURSES).map(function (course) {
    const row = rowsByCourse[course.name] || {};
    return {
      name: course.name,
      registrations: Number(row.registrations || row.total_registrations || 0),
      students: Number(row.students || row.total_students || row.accepted_students || 0)
    };
  });
  const maxValue = Math.max(1, ...courseRows.map(function (row) {
    return Math.max(row.registrations, row.students);
  }));

  const list = el("courseStatsList");
  if (list) {
    list.innerHTML = "";
    courseRows.forEach(function (row) {
      const wrap = document.createElement("div");
      wrap.className = "course-stat-row";
      const percent = Math.round((Math.max(row.registrations, row.students) / maxValue) * 100);
      wrap.innerHTML =
        "<div class='course-stat-name'></div>" +
        "<div class='course-stat-track'><div class='course-stat-fill'></div></div>" +
        "<div class='course-stat-count'></div>";
      wrap.querySelector(".course-stat-name").textContent = row.name;
      wrap.querySelector(".course-stat-fill").style.width = percent + "%";
      wrap.querySelector(".course-stat-count").textContent =
        row.students + " students • " + row.registrations + " registrations";
      list.appendChild(wrap);
    });
  }

  setText("statsUpdatedText", "Live dashboard updated: " + new Date().toLocaleTimeString());
}

async function loadLiveDashboard() {
  try {
    const data = await rpc("get_dashboard_stats");
    renderLiveDashboard(Array.isArray(data) ? data[0] : data);
  } catch (error) {
    renderLiveDashboard(fallbackStats());
    setText("statsUpdatedText", "Live dashboard is showing saved website numbers. Refresh to try Supabase again.");
  }
}
window.loadLiveDashboard = loadLiveDashboard;

function normalizeTestimony(item) {
  return {
    name: item.name || item.student_name || item.full_name || "Verified Student",
    course_name: item.course_name || item.course || "ChideraTechLab Course",
    rating: Math.min(5, Math.max(1, Number(item.rating || 5))),
    text: item.text || item.testimony || item.message || ""
  };
}

function getVisibleTestimonyCount() {
  if (window.innerWidth <= 640) return 1;
  if (window.innerWidth <= 980) return 2;
  return 3;
}
function visibleTestimonyCards() {
  const track = el("testimonyList");
  if (!track) return [];
  return Array.from(track.children).filter(function (card) {
    return !card.classList.contains("hidden");
  });
}
function getMaxTestimonyIndex() {
  return Math.max(0, visibleTestimonyCards().length - getVisibleTestimonyCount());
}
function updateTestimonySlider() {
  const track = el("testimonyList");
  const dotsBox = el("testimonyDots");
  const prevBtn = el("testimonyPrevBtn");
  const nextBtn = el("testimonyNextBtn");
  if (!track || !dotsBox) return;

  const maxIndex = getMaxTestimonyIndex();
  testimonyIndex = Math.min(Math.max(testimonyIndex, 0), maxIndex);
  const firstCard = visibleTestimonyCards()[0];
  const cardWidth = firstCard ? firstCard.offsetWidth : 0;
  track.style.transform = "translateX(-" + testimonyIndex * (cardWidth + 20) + "px)";

  const showControls = maxIndex > 0;
  if (prevBtn) prevBtn.classList.toggle("hidden", !showControls);
  if (nextBtn) nextBtn.classList.toggle("hidden", !showControls);

  dotsBox.innerHTML = "";
  if (!showControls) return;
  for (let i = 0; i <= maxIndex; i++) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "testimony-dot" + (i === testimonyIndex ? " active" : "");
    dot.setAttribute("aria-label", "Go to testimony slide " + (i + 1));
    dot.addEventListener("click", function () {
      testimonyIndex = i;
      updateTestimonySlider();
      restartTestimonyAutoSlide();
    });
    dotsBox.appendChild(dot);
  }
}
function nextTestimony() {
  const maxIndex = getMaxTestimonyIndex();
  testimonyIndex = testimonyIndex >= maxIndex ? 0 : testimonyIndex + 1;
  updateTestimonySlider();
}
function prevTestimony() {
  const maxIndex = getMaxTestimonyIndex();
  testimonyIndex = testimonyIndex <= 0 ? maxIndex : testimonyIndex - 1;
  updateTestimonySlider();
}
function stopTestimonyAutoSlide() {
  if (testimonyTimer) {
    clearInterval(testimonyTimer);
    testimonyTimer = null;
  }
}
function startTestimonyAutoSlide() {
  stopTestimonyAutoSlide();
  const filter = el("ctlTestimonyFilter");
  if (filter && filter.value !== "All Courses") return;
  if (getMaxTestimonyIndex() <= 0) return;
  testimonyTimer = setInterval(nextTestimony, 4000);
}
function restartTestimonyAutoSlide() { startTestimonyAutoSlide(); }
window.updateTestimonySlider = updateTestimonySlider;
window.startTestimonyAutoSlide = startTestimonyAutoSlide;
window.stopTestimonyAutoSlide = stopTestimonyAutoSlide;

function renderTestimonies(items) {
  const list = el("testimonyList");
  if (!list) return;
  const testimonies = (Array.isArray(items) && items.length ? items : defaultTestimonies)
    .map(normalizeTestimony)
    .filter(function (item) { return item.text; });
  currentTestimonies = testimonies.length ? testimonies : defaultTestimonies.slice();

  list.innerHTML = "";
  currentTestimonies.forEach(function (item) {
    const card = document.createElement("article");
    card.className = "card testimony";
    card.innerHTML =
      "<span class='verified-badge'>✓ Verified Student</span>" +
      "<div class='stars'></div><h3></h3>" +
      "<p class='note'></p><p class='testimony-text'></p>";
    card.querySelector(".stars").textContent = "★".repeat(item.rating);
    card.querySelector("h3").textContent = item.name;
    card.querySelector(".note").textContent = item.course_name;
    card.querySelector(".testimony-text").textContent = item.text;
    list.appendChild(card);
  });

  testimonyIndex = 0;
  updateTestimonySlider();
  startTestimonyAutoSlide();
}

async function loadTestimonies() {
  try {
    const data = await rpc("get_testimonies");
    const rows = Array.isArray(data) ? data : (data && Array.isArray(data.testimonies) ? data.testimonies : []);
    renderTestimonies(rows.length ? rows : defaultTestimonies);
  } catch (error) {
    renderTestimonies(defaultTestimonies);
  }
}
window.loadTestimonies = loadTestimonies;

async function refreshCurrentUser() {
  const user = getCurrentUser();
  if (!user || !db) return;
  try {
    const data = await rpcVariants("get_student_approval", [
      { p_email: user.email, p_course_key: user.course_key },
      { p_email: user.email, p_course: user.course_key }
    ]);
    const fresh = Array.isArray(data) ? data[0] : data;
    if (fresh && typeof fresh === "object") {
      const updated = saveCurrentUser(Object.assign({}, user, fresh));
      showStudentArea(updated);
    }
  } catch (error) {}
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
    return true;
  }
}

function setupProofPreview() {
  const input = el("transferProofFile");
  const preview = el("transferProofPreview");
  if (!input || !preview) return;
  input.addEventListener("change", function (event) {
    const file = event.target.files[0];
    if (file && file.type.startsWith("image/")) {
      preview.src = URL.createObjectURL(file);
      preview.classList.remove("hidden");
    } else {
      preview.classList.add("hidden");
    }
  });
}

async function convertImageToPngBlob(file) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d").drawImage(bitmap, 0, 0);
  return new Promise(function (resolve, reject) {
    canvas.toBlob(function (blob) {
      if (blob) resolve(blob);
      else reject(new Error("Image copy failed."));
    }, "image/png");
  });
}
async function copyProofImageToClipboard(file) {
  if (!navigator.clipboard || !window.ClipboardItem) return false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": convertImageToPngBlob(file) })]);
    return true;
  } catch (error) {
    try {
      if (file.type === "image/png") {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": file })]);
        return true;
      }
    } catch (secondError) { return false; }
    return false;
  }
}
function buildWhatsAppProofMessage(user, reference, amountText, file) {
  const course = COURSES[user.course_key];
  return [
    "Hello ChideraTechLab, I have made payment for my course.",
    "",
    "*PAYMENT PROOF*",
    "Name: " + user.full_name,
    "Email: " + user.email,
    "Phone Number: " + (user.phone || ""),
    "Course: " + course.name,
    "Course Fee: " + money(course.amount),
    "Learning Mode: " + (user.learning_mode || ""),
    "Preferred Start: " + (user.preferred_start || ""),
    "Payment Method: Bank Transfer",
    "Amount Paid: " + amountText,
    "Payment Reference: " + reference,
    "Proof File: " + (file ? file.name : ""),
    "",
    "Please confirm my payment. My payment proof image is attached.",
    "Thank you."
  ].join("\n");
}
function createProofFile(file, user, reference) {
  const nameParts = file.name.split(".");
  let extension = nameParts.length > 1 ? nameParts.pop().toLowerCase() : "";
  if (!extension || extension.length > 5) {
    extension = file.type === "application/pdf" ? "pdf" : (file.type.split("/")[1] || "jpg");
  }
  const safeName = user.full_name.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "");
  return new File([file], "ChideraTechLab-Payment-Proof-" + safeName + "-" + reference + "." + extension, {
    type: file.type || "application/octet-stream"
  });
}
async function saveProofSubmission(user, reference, amount) {
  let updated = Object.assign({}, user, {
    payment_status: "Proof submitted pending confirmation",
    payment_reference: reference,
    payment_amount: amount,
    proof_submitted_at: user.proof_submitted_at || new Date().toISOString(),
    approval_status: isAccepted(user) ? "accepted" : "pending"
  });

  try {
    const data = await rpcVariants("mark_payment_proof", [
      { p_email: user.email, p_course_key: user.course_key, p_reference: reference, p_amount: amount },
      { p_email: user.email, p_course_key: user.course_key, p_payment_reference: reference, p_payment_amount: amount }
    ]);
    const fresh = Array.isArray(data) ? data[0] : data;
    if (fresh && typeof fresh === "object") updated = Object.assign({}, updated, fresh);
  } catch (error) {}

  updated = saveCurrentUser(updated);
  showStudentArea(updated);
  loadLiveDashboard();
  return updated;
}
async function sendProofOnWhatsApp(file, message) {
  const user = getCurrentUser();
  if (!user) { showMessage(message, "Please register or login first.", true); return; }
  if (!file) { showMessage(message, "Select your payment proof image or PDF first.", true); return; }
  if (file.size > 10 * 1024 * 1024) {
    showMessage(message, "Proof file is too large. Select a file smaller than 10MB.", true);
    return;
  }

  const course = COURSES[user.course_key];
  const reference = (el("transferReference") && el("transferReference").textContent.trim()) ||
    user.payment_reference || uniqueReference();
  const amountText = money(course.amount);
  const shareFile = createProofFile(file, user, reference);
  const whatsappMessage = buildWhatsAppProofMessage(user, reference, amountText, shareFile);
  const canShareFile = navigator.share && navigator.canShare && navigator.canShare({ files: [shareFile] });

  if (canShareFile) {
    try {
      await navigator.share({ title: "ChideraTechLab Payment Proof", text: whatsappMessage, files: [shareFile] });
      await saveProofSubmission(user, reference, course.amount);
      showMessage(message, "Proof image shared successfully. Make sure you selected WhatsApp and ChideraTechLab ICT (+234 814 618 0433). Your dashboard is now waiting for admin approval.");
      return;
    } catch (error) {
      if (error && error.name === "AbortError") {
        showMessage(message, "Sharing was cancelled. Tap Send Proof Image on WhatsApp again, choose WhatsApp, then choose ChideraTechLab ICT (+234 814 618 0433).", true);
        return;
      }
    }
  }

  const whatsappWindow = window.open("", "_blank");
  await saveProofSubmission(user, reference, course.amount);
  let copied = false;
  if (file.type.startsWith("image/")) copied = await copyProofImageToClipboard(file);

  const whatsappUrl = "https://wa.me/" + ICT_WHATSAPP_NUMBER + "?text=" + encodeURIComponent(whatsappMessage);
  if (whatsappWindow) whatsappWindow.location.href = whatsappUrl;
  else window.location.href = whatsappUrl;

  if (copied) {
    showMessage(message, "【entity-WhatsApp¦canonical_name=WhatsApp】 opened with ICT number +234 814 618 0433. Your proof image was copied. Press Ctrl + V inside WhatsApp to paste the image, then press Send.");
  } else if (file.type.startsWith("image/")) {
    showMessage(message, "WhatsApp opened with ICT number +234 814 618 0433. Attach your proof image inside WhatsApp, then press Send.");
  } else {
    showMessage(message, "WhatsApp opened with ICT number +234 814 618 0433. Attach your proof PDF inside 【entity-WhatsApp¦canonical_name=WhatsApp】, then press Send.");
  }
}

if (el("menuBtn")) {
  el("menuBtn").addEventListener("click", function () {
    if (el("navLinks")) el("navLinks").classList.toggle("open");
  });
}
document.querySelectorAll(".nav-links a").forEach(function (link) {
  link.addEventListener("click", function () {
    if (el("navLinks")) el("navLinks").classList.remove("open");
  });
});
if (el("togglePassword")) {
  el("togglePassword").addEventListener("click", function () {
    const passwordInput = el("regPassword");
    const isHidden = passwordInput.type === "password";
    passwordInput.type = isHidden ? "text" : "password";
    this.textContent = isHidden ? "🙈" : "👁";
    this.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
  });
}
document.querySelectorAll(".register-btn").forEach(function (button) {
  button.addEventListener("click", function () {
    if (el("regCourse")) el("regCourse").value = button.dataset.course;
    if (el("register")) el("register").scrollIntoView({ behavior: "smooth" });
  });
});

if (el("registerForm")) {
  el("registerForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const name = el("regName").value.trim();
    const email = el("regEmail").value.trim().toLowerCase();
    const phone = el("regPhone").value.trim();
    const password = el("regPassword").value;
    const confirmPassword = el("regConfirmPassword").value;
    const courseKey = el("regCourse").value;
    const modeInput = document.querySelector('input[name="learningMode"]:checked');
    const learningMode = modeInput ? modeInput.value : "Physical";
    const preferredStart = el("preferredStart").value;
    const messageText = el("regMessageInput").value.trim();
    const message = el("registerMessage");
    const button = el("registerSubmitBtn");

    if (name.length < 3) { showMessage(message, "Enter your full name.", true); return; }
    if (!validEmail(email)) { showMessage(message, "Enter a correct email address.", true); return; }
    if (phone.length < 7) { showMessage(message, "Enter your correct phone number.", true); return; }
    if (password.length < 6) { showMessage(message, "Password must be at least 6 characters.", true); return; }
    if (password !== confirmPassword) { showMessage(message, "Password and confirm password do not match.", true); return; }
    if (!courseKey || !COURSES[courseKey]) { showMessage(message, "Please choose a course.", true); return; }

    button.disabled = true;
    button.textContent = "Registering...";
    try {
      const data = await rpc("register_student", {
        p_full_name: name,
        p_email: email,
        p_phone: phone,
        p_password_hash: await hashPassword(password),
        p_course_key: courseKey,
        p_course_name: COURSES[courseKey].name,
        p_course_amount: COURSES[courseKey].amount,
        p_learning_mode: learningMode,
        p_preferred_start: preferredStart,
        p_message: messageText,
        p_payment_reference: uniqueReference()
      });
      const user = saveCurrentUser(data);
      showMessage(message, "Registration successful. Your student dashboard is open below. Complete payment and send proof image on WhatsApp.");
      showStudentArea(user);
      loadLiveDashboard();
      if (el("dashboardSection")) el("dashboardSection").scrollIntoView({ behavior: "smooth" });
    } catch (error) {
      showMessage(message, error.message || "Registration failed. Check your internet and try again.", true);
    } finally {
      button.disabled = false;
      button.innerHTML = "Submit Registration&nbsp; →";
    }
  });
}

if (el("loginForm")) {
  el("loginForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const email = el("loginEmail").value.trim().toLowerCase();
    const password = el("loginPassword").value;
    const message = el("loginMessage");
    const button = el("loginSubmitBtn");
    button.disabled = true;
    button.textContent = "Logging in...";
    try {
      const data = await rpc("login_student", {
        p_email: email,
        p_password_hash: await hashPassword(password)
      });
      const user = saveCurrentUser(data);
      if (!user || !user.email) throw new Error("Wrong email or wrong password. Check and try again.");
      showMessage(message, "Login successful.");
      showStudentArea(user);
      loadLiveDashboard();
      if (el("dashboardSection")) el("dashboardSection").scrollIntoView({ behavior: "smooth" });
    } catch (error) {
      showMessage(message, error.message || "Wrong email or wrong password. Check and try again.", true);
    } finally {
      button.disabled = false;
      button.textContent = "Login";
    }
  });
}

function logout() {
  localStorage.removeItem("ctl_current_user");
  localStorage.removeItem("ctl_current_email");
  hideStudentArea();
  showMessage(el("loginMessage"), "You have logged out.");
}
if (el("logoutBtn")) el("logoutBtn").addEventListener("click", logout);
if (el("dashLogoutBtn")) el("dashLogoutBtn").addEventListener("click", logout);

if (el("copyAccountBtn")) {
  el("copyAccountBtn").addEventListener("click", async function () {
    const user = getCurrentUser();
    if (!user) return;
    const course = COURSES[user.course_key];
    const reference = el("transferReference").textContent.trim();
    const text = [
      "Account Number: 2048824327",
      "Account Name: Chideratechlab Hub",
      "Bank Name: First Bank",
      "Course: " + course.name,
      "Amount: " + money(course.amount),
      "Narration / Remark: " + reference
    ].join("\n");
    const copied = await copyText(text);
    showMessage(el("transferMessage"),
      copied ? "Account details copied. Paste it in your bank app." : "Copy failed. Copy the account details manually.",
      !copied);
  });
}

setupProofPreview();
if (el("transferWhatsAppBtn")) {
  el("transferWhatsAppBtn").addEventListener("click", async function () {
    const file = el("transferProofFile").files[0];
    await sendProofOnWhatsApp(file, el("transferMessage"));
  });
}

if (el("testimonyNextBtn")) {
  el("testimonyNextBtn").addEventListener("click", function () {
    nextTestimony();
    restartTestimonyAutoSlide();
  });
}
if (el("testimonyPrevBtn")) {
  el("testimonyPrevBtn").addEventListener("click", function () {
    prevTestimony();
    restartTestimonyAutoSlide();
  });
}
if (el("testimonySlider")) {
  el("testimonySlider").addEventListener("mouseenter", stopTestimonyAutoSlide);
  el("testimonySlider").addEventListener("mouseleave", startTestimonyAutoSlide);
  el("testimonySlider").addEventListener("touchstart", stopTestimonyAutoSlide, { passive: true });
  el("testimonySlider").addEventListener("touchend", function () {
    setTimeout(startTestimonyAutoSlide, 2500);
  }, { passive: true });
}
window.addEventListener("resize", updateTestimonySlider);

if (el("testimonyForm")) {
  el("testimonyForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const user = getCurrentUser();
    const message = el("testimonyMessage");
    const button = el("testimonySubmitBtn");
    if (!canShareTestimony(user)) {
      updateTestimonyAccess(user);
      showMessage(message, "Only accepted students can share testimony.", true);
      return;
    }
    const text = el("testimonyText").value.trim();
    const rating = Number(el("testimonyRating").value);
    if (!text) { showMessage(message, "Write your testimony first.", true); return; }

    button.disabled = true;
    button.textContent = "Submitting...";
    try {
      await rpcVariants("add_testimony", [
        { p_email: user.email, p_course_key: user.course_key, p_name: user.full_name, p_course_name: user.course_name, p_rating: rating, p_text: text },
        { p_email: user.email, p_course_key: user.course_key, p_student_name: user.full_name, p_course_name: user.course_name, p_rating: rating, p_text: text },
        { p_email: user.email, p_course_key: user.course_key, p_full_name: user.full_name, p_course_name: user.course_name, p_rating: rating, p_testimony: text }
      ]);
      saveCurrentUser(Object.assign({}, user, { testimony_submitted: true }));
      el("testimonyText").value = "";
      showMessage(message, "Thank you. Your testimony is now showing in the sliding testimonies above.");
      await loadTestimonies();
      loadLiveDashboard();
      if (el("testimonies")) el("testimonies").scrollIntoView({ behavior: "smooth" });
    } catch (error) {
      showMessage(message, error.message || "Testimony could not be saved. Try again.", true);
    } finally {
      button.disabled = false;
      button.textContent = "Submit Testimony";
    }
  });
}

renderTestimonies(defaultTestimonies);
renderLiveDashboard(fallbackStats());
loadTestimonies();
loadLiveDashboard();

const savedUser = getCurrentUser();
if (savedUser) {
  showStudentArea(savedUser);
  refreshCurrentUser();
} else {
  hideStudentArea();
}

setInterval(loadLiveDashboard, 15000);
setInterval(loadTestimonies, 30000);
setInterval(refreshCurrentUser, 20000);