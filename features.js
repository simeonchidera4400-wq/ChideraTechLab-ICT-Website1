(function () {
  "use strict";

  const FEATURE_SUPABASE_URL = "https://iagievvxkmmyxjzrehga.supabase.co";
  const FEATURE_SUPABASE_ANON_KEY = "sb_publishable_8muA03jKlmNHM8AW5CHG8g_7E44ITZ1";
  const featureDb = window.supabase
    ? window.supabase.createClient(FEATURE_SUPABASE_URL, FEATURE_SUPABASE_ANON_KEY)
    : null;

  const ICT_WHATSAPP_NUMBER = "2348146180433";

  const FEATURE_COURSES = {
    data: "Data Analysis",
    web: "Web Development",
    excel: "Excel",
    cyber: "Cyber Security",
    affiliate: "Affiliate Marketing",
    software: "Software Development"
  };

  const COURSE_RESOURCES = {
    data: [
      { title: "Kaggle Learn: Data Courses", url: "https://www.kaggle.com/learn" },
      { title: "Microsoft Power BI Learning", url: "https://learn.microsoft.com/en-us/power-bi/" },
      { title: "Microsoft Excel Help and Training", url: "https://support.microsoft.com/en-us/excel" }
    ],
    web: [
      { title: "MDN Web Docs", url: "https://developer.mozilla.org/en-US/docs/Web" },
      { title: "freeCodeCamp", url: "https://www.freecodecamp.org/learn/" },
      { title: "W3Schools", url: "https://www.w3schools.com/" }
    ],
    excel: [
      { title: "Microsoft Excel Help and Training", url: "https://support.microsoft.com/en-us/excel" },
      { title: "Excel Easy Tutorials", url: "https://www.excel-easy.com/" },
      { title: "Microsoft 365 Training", url: "https://support.microsoft.com/en-us/training" }
    ],
    cyber: [
      { title: "Cisco Skills for All", url: "https://skillsforall.com/" },
      { title: "TryHackMe", url: "https://tryhackme.com/" },
      { title: "OWASP Foundation", url: "https://owasp.org/" }
    ],
    affiliate: [
      { title: "Google Digital Garage", url: "https://grow.google/intl/en_in/courses-and-tools/" },
      { title: "Meta Blueprint", url: "https://www.facebook.com/business/learn" },
      { title: "Google Analytics Academy", url: "https://skillshop.exceedlms.com/student/catalog/list?category_ids=6431-google-analytics" }
    ],
    software: [
      { title: "freeCodeCamp", url: "https://www.freecodecamp.org/learn/" },
      { title: "GitHub Skills", url: "https://skills.github.com/" },
      { title: "CS50 Introduction to Computer Science", url: "https://cs50.harvard.edu/x/" }
    ]
  };

  let testimonyFilterValue = "All Courses";
  let lastDashboardSignature = "";
  let lastAnnouncementUserKey = "";
  let originalLoadTestimonies = null;
  let mediaTestimoniesLoaded = false;
  let adminStudentsCache = [];
  let lastStudentPayment = null;
  let certificateUnlocked = false;

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function currentUser() {
    try {
      return JSON.parse(localStorage.getItem("ctl_current_user") || "null");
    } catch (error) {
      return null;
    }
  }

  function approvalStatus(user) {
    return String((user && user.approval_status) || "pending").toLowerCase();
  }

  function isAccepted(user) {
    return approvalStatus(user) === "accepted";
  }

  function isRejected(user) {
    return approvalStatus(user) === "rejected";
  }

  function hasSentProof(user) {
    return Boolean(user && user.proof_submitted_at);
  }

  function displayStatus(user) {
    if (isAccepted(user)) return "Registration Confirmed";
    if (isRejected(user)) return "Registration Rejected";
    if (hasSentProof(user)) return "Waiting for Admin Approval";
    return "Payment Pending";
  }

  async function hashPassword(password) {
    if (window.crypto && crypto.subtle && window.isSecureContext) {
      const data = new TextEncoder().encode(password);
      const hashBuffer = await crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(hashBuffer))
        .map(function (b) { return b.toString(16).padStart(2, "0"); })
        .join("");
    }

    let hash = 5381;
    for (let i = 0; i < password.length; i++) {
      hash = ((hash << 5) + hash + password.charCodeAt(i)) >>> 0;
    }
    return "fallback-" + hash.toString(16);
  }

  function addAnnouncementBar() {
    if (document.getElementById("ctlAnnouncementBar")) return;

    const bar = document.createElement("div");
    bar.id = "ctlAnnouncementBar";
    bar.className = "ctl-announcement-bar";
    bar.innerHTML =
      "<strong>Welcome to ChideraTechLab</strong>" +
      "<span>Registration is open. Choose your course and register today.</span>";

    document.body.prepend(bar);
  }

  function announcementAudienceLabel(audience) {
    if (audience === "registered") return "Registered Students";
    if (audience === "accepted") return "Accepted Students";
    return "Everyone";
  }

  async function loadAnnouncements() {
    const bar = document.getElementById("ctlAnnouncementBar");
    if (!bar || !featureDb) return;

    const user = currentUser();

    try {
      const { data, error } = await featureDb.rpc("get_announcements", {
        p_email: user && user.email ? user.email : null,
        p_course_key: user && user.course_key ? user.course_key : null
      });

      if (error) return;

      if (!Array.isArray(data) || data.length === 0) {
        bar.style.display = "none";
        return;
      }

      const announcement = data[0];
      bar.style.display = "";
      bar.innerHTML =
        "<strong>" + escapeHtml(announcement.title) + "</strong>" +
        "<span>" + escapeHtml(announcement.message) + "</span>" +
        "<small style='display:inline-block;margin-left:8px;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.18);font-size:12px;font-weight:700;'>" +
          escapeHtml(announcementAudienceLabel(announcement.audience)) +
        "</small>";
    } catch (error) {
      return;
    }
  }

  function addFloatingButtons() {
    if (!document.getElementById("ctlWhatsappFloat")) {
      const whatsapp = document.createElement("a");
      whatsapp.id = "ctlWhatsappFloat";
      whatsapp.className = "ctl-whatsapp-float";
      whatsapp.href =
        "https://wa.me/" + ICT_WHATSAPP_NUMBER +
        "?text=" + encodeURIComponent("Hello ChideraTechLab, I need information about your ICT courses.");
      whatsapp.target = "_blank";
      whatsapp.rel = "noopener";
      whatsapp.textContent = "💬 WhatsApp";
      document.body.appendChild(whatsapp);
    }

    if (!document.getElementById("ctlBackTop")) {
      const backTop = document.createElement("button");
      backTop.id = "ctlBackTop";
      backTop.className = "ctl-back-top";
      backTop.type = "button";
      backTop.textContent = "↑";
      backTop.setAttribute("aria-label", "Back to top");

      backTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });

      window.addEventListener("scroll", function () {
        backTop.classList.toggle("show", window.scrollY > 500);
      });

      document.body.appendChild(backTop);
    }
  }

  function getCourseCards() {
    let cards = Array.from(document.querySelectorAll(".course-card"));

    if (cards.length === 0) {
      cards = Array.from(document.querySelectorAll(".register-btn")).map(function (button) {
        return button.closest(".card") || button.closest("article") || button.parentElement;
      }).filter(Boolean);
    }

    return Array.from(new Set(cards));
  }

  function addCourseSearch() {
    if (document.getElementById("ctlCourseSearch")) return;

    const cards = getCourseCards();
    if (cards.length === 0) return;

    const grid = document.querySelector(".courses-grid") || cards[0].parentElement;
    if (!grid || !grid.parentElement) return;

    const wrap = document.createElement("div");
    wrap.className = "ctl-course-search-wrap";
    wrap.innerHTML =
      "<label for='ctlCourseSearch'>Search for a course</label>" +
      "<input id='ctlCourseSearch' class='ctl-course-search-input' type='search' placeholder='Example: Excel, Web Development, Cyber Security...'>" +
      "<p id='ctlCourseNoResult' class='ctl-course-no-result'>No course found. Try another course name.</p>";

    grid.parentElement.insertBefore(wrap, grid);

    const input = wrap.querySelector("#ctlCourseSearch");
    const noResult = wrap.querySelector("#ctlCourseNoResult");

    input.addEventListener("input", function () {
      const query = input.value.trim().toLowerCase();
      let visibleCount = 0;

      getCourseCards().forEach(function (card) {
        const match = card.textContent.toLowerCase().includes(query);
        card.style.display = match ? "" : "none";
        if (match) visibleCount++;
      });

      noResult.style.display = visibleCount === 0 ? "block" : "none";
    });
  }

  async function loadSeatBadges() {
    if (!featureDb) return;

    const cards = getCourseCards();
    if (cards.length === 0) return;

    try {
      const settingsResult = await featureDb.rpc("get_feature_settings");
      const statsResult = await featureDb.rpc("get_dashboard_stats");

      const capacity = Number(
        settingsResult.data && settingsResult.data.course_capacity
      ) || 100;

      const perCourse = {};
      const rows = statsResult.data && Array.isArray(statsResult.data.per_course)
        ? statsResult.data.per_course
        : [];

      rows.forEach(function (row) {
        perCourse[row.course_name] = row;
      });

      cards.forEach(function (card) {
        const oldBadge = card.querySelector(".ctl-seat-badge");
        if (oldBadge) oldBadge.remove();

        const courseName = Object.values(FEATURE_COURSES).find(function (name) {
          return card.textContent.includes(name);
        });

        if (!courseName) return;

        const row = perCourse[courseName] || {};
        const registrations = Number(row.registrations || 0);
        const seatsLeft = Math.max(capacity - registrations, 0);

        const badge = document.createElement("p");
        badge.className = "ctl-seat-badge" + (seatsLeft === 0 ? " full" : "");
        badge.textContent = seatsLeft === 0
          ? "This batch is full. Register to join the waiting list."
          : seatsLeft + " seats left in this batch";

        const button = card.querySelector(".register-btn");
        if (button && button.parentElement) {
          button.parentElement.insertBefore(badge, button);
        } else {
          card.appendChild(badge);
        }
      });
    } catch (error) {
      return;
    }
  }

  function addFaq() {
    if (document.getElementById("ctlFaqSection")) return;

    const faqs = [
      {
        question: "How do I register for a course?",
        answer: "Choose your course, click Register, fill your full name, correct email, phone number, password, course, learning mode, and preferred start time. After registration, your student dashboard will open."
      },
      {
        question: "How do I pay for my course?",
        answer: "Payment is by bank transfer. After registration, the payment section will show the First Bank account details, your course amount, and your payment reference. Use the payment reference as your transfer narration or remark."
      },
      {
        question: "How do I send payment proof?",
        answer: "After payment, select your payment proof image or PDF, then click Send Proof Image on WhatsApp. Choose WhatsApp and send it to ChideraTechLab ICT."
      },
      {
        question: "Why is my dashboard showing Waiting for Approval?",
        answer: "After you send proof, admin must check your proof and click Accept in Supabase. When admin accepts, your dashboard will change to Registration Confirmed and testimony sharing will unlock."
      },
      {
        question: "What happens if my registration is rejected?",
        answer: "If admin clicks Reject, your dashboard will show Registration Rejected and testimony will remain locked. Check your payment proof and send correct proof again on WhatsApp."
      },
      {
        question: "Can I learn online or physical?",
        answer: "Yes. During registration, you can choose Physical or Online learning mode."
      },
      {
        question: "Who can share testimony?",
        answer: "Only students whose registration has been accepted by admin can share testimony. Everybody can view testimonies, but only accepted students can add testimony."
      },
      {
        question: "I forgot my password. What should I do?",
        answer: "Go to the Login section and click Forgot password. It will open WhatsApp so you can message ChideraTechLab ICT for password reset help."
      }
    ];

    const section = document.createElement("section");
    section.id = "ctlFaqSection";
    section.className = "ctl-faq-section";

    section.innerHTML =
      "<div class='ctl-feature-container'>" +
        "<div class='ctl-faq-heading'>" +
          "<h2>Frequently Asked Questions</h2>" +
          "<p>Quick answers about registration, payment, approval, and testimony.</p>" +
        "</div>" +
        "<div class='ctl-faq-list'>" +
          faqs.map(function (faq) {
            return (
              "<div class='ctl-faq-item'>" +
                "<button class='ctl-faq-question' type='button' aria-expanded='false'>" +
                  "<span>" + escapeHtml(faq.question) + "</span>" +
                  "<span class='ctl-faq-icon'>+</span>" +
                "</button>" +
                "<div class='ctl-faq-answer'>" + escapeHtml(faq.answer) + "</div>" +
              "</div>"
            );
          }).join("") +
        "</div>" +
      "</div>";

    const testimonies = document.getElementById("testimonies");
    const footer = document.querySelector("footer");

    if (testimonies && testimonies.parentElement) {
      testimonies.parentElement.insertBefore(section, testimonies);
    } else if (footer && footer.parentElement) {
      footer.parentElement.insertBefore(section, footer);
    } else {
      document.body.appendChild(section);
    }

    section.querySelectorAll(".ctl-faq-question").forEach(function (button) {
      button.addEventListener("click", function () {
        const item = button.closest(".ctl-faq-item");
        const isOpen = item.classList.contains("open");

        section.querySelectorAll(".ctl-faq-item").forEach(function (faqItem) {
          faqItem.classList.remove("open");
          faqItem.querySelector(".ctl-faq-question").setAttribute("aria-expanded", "false");
          faqItem.querySelector(".ctl-faq-icon").textContent = "+";
        });

        if (!isOpen) {
          item.classList.add("open");
          button.setAttribute("aria-expanded", "true");
          item.querySelector(".ctl-faq-icon").textContent = "−";
        }
      });
    });
  }

  function applyTestimonyFilter() {
    const track = document.getElementById("testimonyList");
    if (!track) return;

    const cards = Array.from(track.querySelectorAll(".testimony"));

    cards.forEach(function (card) {
      const note = card.querySelector(".note");
      const courseName = note ? note.textContent.trim() : "";
      const match =
        testimonyFilterValue === "All Courses" ||
        courseName === testimonyFilterValue;

      card.classList.toggle("hidden", !match);
    });

    track.style.transform = "translateX(0)";

    const dots = document.getElementById("testimonyDots");
    if (dots) {
      dots.style.display = testimonyFilterValue === "All Courses" ? "" : "none";
    }

    if (testimonyFilterValue !== "All Courses") {
      if (typeof window.stopTestimonyAutoSlide === "function") {
        window.stopTestimonyAutoSlide();
      }
    } else {
      if (typeof window.updateTestimonySlider === "function") {
        window.updateTestimonySlider();
      }
      if (typeof window.startTestimonyAutoSlide === "function") {
        window.startTestimonyAutoSlide();
      }
    }
  }

  function addTestimonyFilter() {
    if (document.getElementById("ctlTestimonyFilter")) return;

    const slider = document.getElementById("testimonySlider");
    const track = document.getElementById("testimonyList");
    if (!slider || !slider.parentElement || !track) return;

    const wrap = document.createElement("div");
    wrap.className = "ctl-testimony-filter-wrap";
    wrap.innerHTML =
      "<label for='ctlTestimonyFilter'>Filter testimonies by course</label>" +
      "<select id='ctlTestimonyFilter' class='ctl-testimony-filter'>" +
        "<option>All Courses</option>" +
        Object.values(FEATURE_COURSES).map(function (course) {
          return "<option>" + escapeHtml(course) + "</option>";
        }).join("") +
      "</select>";

    slider.parentElement.insertBefore(wrap, slider);

    wrap.querySelector("#ctlTestimonyFilter").addEventListener("change", function () {
      testimonyFilterValue = this.value;
      applyTestimonyFilter();
    });

    const observer = new MutationObserver(function () {
      applyTestimonyFilter();
    });

    observer.observe(track, { childList: true });
  }

  function addForgotPasswordButton() {
    const loginForm = document.getElementById("loginForm");
    if (!loginForm || document.getElementById("ctlForgotPasswordBtn")) return;

    const button = document.createElement("button");
    button.id = "ctlForgotPasswordBtn";
    button.className = "ctl-forgot-password-btn";
    button.type = "button";
    button.textContent = "Forgot password? Message ICT on WhatsApp";

    button.addEventListener("click", function () {
      const emailInput = document.getElementById("loginEmail");
      const email = emailInput ? emailInput.value.trim() : "";

      const message = [
        "Hello ChideraTechLab, I forgot my student dashboard password.",
        "",
        "My registered email is: " + (email || "Please type your email here"),
        "",
        "Please help me reset my password."
      ].join("\n");

      window.open(
        "https://wa.me/" + ICT_WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message),
        "_blank"
      );
    });

    loginForm.appendChild(button);
  }

  function studentId(user) {
    const year = user.created_at
      ? new Date(user.created_at).getFullYear()
      : new Date().getFullYear();

    const courseCode = String(user.course_key || "course").toUpperCase();
    const email = String(user.email || "");
    let hash = 0;

    for (let i = 0; i < email.length; i++) {
      hash = ((hash << 5) - hash + email.charCodeAt(i)) >>> 0;
    }

    return "CTL-" + year + "-" + courseCode + "-" +
      String(hash % 10000).padStart(4, "0");
  }

  function ensureDashboardPanel() {
    const section = document.getElementById("dashboardSection");
    if (!section) return null;

    let panel = document.getElementById("ctlFeatureDashboard");
    if (panel) return panel;

    panel = document.createElement("div");
    panel.id = "ctlFeatureDashboard";
    panel.className = "ctl-feature-dashboard hidden";

    const container = section.querySelector(".container") || section;
    container.appendChild(panel);

    panel.addEventListener("click", async function (event) {
      const completeButton = event.target.closest("[data-action='complete-lesson']");
      if (completeButton) {
        const lessonUser = currentUser();
        if (!lessonUser || !featureDb) return;
        completeButton.disabled = true;
        completeButton.textContent = "Saving...";
        await featureDb.rpc("mark_lesson_complete", {
          p_email: lessonUser.email,
          p_course_key: lessonUser.course_key,
          p_lesson_id: Number(completeButton.dataset.lessonId)
        });
        loadStudentExtras(lessonUser);
        return;
      }

      const quizButton = event.target.closest("[data-action='submit-quiz']");
      if (quizButton) {
        const quizUser = currentUser();
        if (!quizUser || !featureDb) return;
        const questionEls = Array.from(document.querySelectorAll("[data-quiz-question]"));
        const answers = [];
        let missing = false;
        questionEls.forEach(function (el) {
          const checked = el.querySelector("input[type='radio']:checked");
          if (!checked) missing = true;
          else answers.push({ question_id: Number(el.dataset.quizQuestion), selected_option: checked.value });
        });
        const resultBox = document.getElementById("ctlQuizResult");
        if (missing) {
          if (resultBox) resultBox.innerHTML = "<p class='ctl-error-text'>Please answer all questions before submitting.</p>";
          return;
        }
        quizButton.disabled = true;
        quizButton.textContent = "Marking...";
        const quizResult = await featureDb.rpc("submit_quiz_attempt", {
          p_email: quizUser.email,
          p_course_key: quizUser.course_key,
          p_answers: answers
        });
        quizButton.disabled = false;
        quizButton.textContent = "Submit Quiz";
        if (quizResult.error) {
          if (resultBox) resultBox.innerHTML = "<p class='ctl-error-text'>" + escapeHtml(quizResult.error.message || "Quiz failed. Run the new SQL first.") + "</p>";
          return;
        }
        const r = quizResult.data || {};
        if (resultBox) {
          resultBox.innerHTML =
            "<div class='ctl-quiz-score " + (r.passed ? "ctl-pass" : "ctl-fail") + "'>" +
              "<strong>Your Score: " + escapeHtml(r.score) + " / " + escapeHtml(r.total) + " (" + escapeHtml(r.percent) + "%)</strong>" +
              "<span>" + (r.passed ? "Passed ✓ Well done!" : "Not passed yet. Review lessons and try again.") + "</span>" +
            "</div>" +
            (Array.isArray(r.review) ? r.review.map(function (item) {
              return "<div class='ctl-quiz-review'><strong>" + escapeHtml(item.question) + "</strong>" +
                "<span>Your answer: " + escapeHtml(item.selected_option) + " • Correct answer: " + escapeHtml(item.correct_option) + "</span>" +
                (item.explanation ? "<p>" + escapeHtml(item.explanation) + "</p>" : "") + "</div>";
            }).join("") : "");
        }
        return;
      }

      const assignmentButton = event.target.closest("[data-action='submit-assignment']");
      if (assignmentButton) {
        const assignmentUser = currentUser();
        if (!assignmentUser || !featureDb) return;
        const card = assignmentButton.closest("[data-assignment-card]");
        const link = card.querySelector("[name='assignmentLink']").value.trim();
        const note = card.querySelector("[name='assignmentNote']").value.trim();
        const file = card.querySelector("[name='assignmentFile']").files[0] || null;
        if (!link && !file) { alert("Please upload assignment file or paste assignment link."); return; }
        if (file && file.size > 50 * 1024 * 1024) { alert("Assignment file is too large. Use file below 50MB or paste link."); return; }
        assignmentButton.disabled = true;
        assignmentButton.textContent = file ? "Uploading..." : "Submitting...";
        try {
          let submissionUrl = link;
          if (file) {
            const ext = (file.name.split(".").pop() || "file").toLowerCase().replace(/[^a-z0-9]/g, "");
            const safeEmail = String(assignmentUser.email || "student").toLowerCase().replace(/[^a-z0-9]+/g, "-");
            const path = assignmentUser.course_key + "/" + safeEmail + "-assignment-" + assignmentButton.dataset.assignmentId + "-" + Date.now() + "." + ext;
            const upload = await featureDb.storage.from("ctl-assignments").upload(path, file, { contentType: file.type, upsert: false });
            if (upload.error) throw upload.error;
            submissionUrl = featureDb.storage.from("ctl-assignments").getPublicUrl(path).data.publicUrl;
          }
          const submitResult = await featureDb.rpc("submit_assignment", {
            p_email: assignmentUser.email,
            p_course_key: assignmentUser.course_key,
            p_assignment_id: Number(assignmentButton.dataset.assignmentId),
            p_submission_url: submissionUrl,
            p_note: note
          });
          if (submitResult.error) throw submitResult.error;
          alert("Assignment submitted successfully.");
          loadStudentExtras(assignmentUser);
        } catch (error) {
          alert((error && error.message) || "Assignment failed. Run the new SQL first.");
          assignmentButton.disabled = false;
          assignmentButton.textContent = "Submit Assignment";
        }
        return;
      }

      const receiptButton = event.target.closest("[data-action='print-receipt']");
      if (receiptButton) {
        const receiptUser = currentUser();
        if (receiptUser) printReceipt(receiptUser, lastStudentPayment || {});
        return;
      }

      const idButton = event.target.closest("[data-action='print-student-id']");
      if (idButton) {
        const idUser = currentUser();
        if (idUser) printStudentId(idUser);
        return;
      }

      const printButton = event.target.closest("[data-action='print-certificate']");
      if (printButton) {
        const certUser = currentUser();
        if (certUser && isAccepted(certUser) && certificateUnlocked) printCertificate(certUser);
        else alert("Complete 100% of your lessons to unlock your completion certificate.");
        return;
      }

      const copyButton = event.target.closest("[data-action='copy-admission']");
      if (!copyButton) return;

      const user = currentUser();
      if (!user) return;

      const text = [
        "ChideraTechLab Admission Details",
        "Student ID: " + studentId(user),
        "Name: " + user.full_name,
        "Email: " + user.email,
        "Phone: " + (user.phone || ""),
        "Course: " + (FEATURE_COURSES[user.course_key] || user.course_name || ""),
        "Learning Mode: " + (user.learning_mode || ""),
        "Preferred Start: " + (user.preferred_start || ""),
        "Status: " + displayStatus(user),
        "Payment Reference: " + (user.payment_reference || "")
      ].join("\n");

      try {
        await navigator.clipboard.writeText(text);
        copyButton.textContent = "Copied ✓";
        setTimeout(function () {
          copyButton.textContent = "Copy Admission Details";
        }, 1800);
      } catch (error) {
        alert(text);
      }
    });

    panel.addEventListener("submit", async function (event) {
      event.preventDefault();

      const user = currentUser();
      if (!user || !featureDb) return;

      if (event.target.id === "ctlUpdatePhoneForm") {
        const form = event.target;
        const message = form.querySelector(".ctl-feature-message");
        const button = form.querySelector("button[type='submit']");
        const newPhone = form.querySelector("[name='newPhone']").value.trim();
        const password = form.querySelector("[name='currentPassword']").value;

        if (newPhone.length < 7) {
          message.textContent = "Enter your correct new phone number.";
          message.style.color = "#b42318";
          return;
        }

        button.disabled = true;
        button.textContent = "Updating...";

        try {
          const { data, error } = await featureDb.rpc("update_student_phone", {
            p_email: user.email,
            p_course_key: user.course_key,
            p_password_hash: await hashPassword(password),
            p_phone: newPhone
          });

          if (error) throw error;

          const updatedUser = Object.assign({}, user, data);
          localStorage.setItem("ctl_current_user", JSON.stringify(updatedUser));

          if (typeof window.showStudentArea === "function") {
            window.showStudentArea(updatedUser);
          }

          lastDashboardSignature = "";
          renderDashboardFeatures();

          const newMessage = document.querySelector("#ctlUpdatePhoneForm .ctl-feature-message");
          if (newMessage) {
            newMessage.textContent = "Phone number updated successfully.";
            newMessage.style.color = "#07875f";
          }
        } catch (error) {
          message.textContent = error.message || "Phone update failed. Try again.";
          message.style.color = "#b42318";
        } finally {
          button.disabled = false;
          button.textContent = "Update Phone Number";
        }
      }

      if (event.target.id === "ctlChangePasswordForm") {
        const form = event.target;
        const message = form.querySelector(".ctl-feature-message");
        const button = form.querySelector("button[type='submit']");
        const currentPassword = form.querySelector("[name='currentPassword']").value;
        const newPassword = form.querySelector("[name='newPassword']").value;
        const confirmPassword = form.querySelector("[name='confirmPassword']").value;

        if (newPassword.length < 6) {
          message.textContent = "New password must be at least 6 characters.";
          message.style.color = "#b42318";
          return;
        }

        if (newPassword !== confirmPassword) {
          message.textContent = "New password and confirm password do not match.";
          message.style.color = "#b42318";
          return;
        }

        button.disabled = true;
        button.textContent = "Changing...";

        try {
          const { error } = await featureDb.rpc("change_student_password", {
            p_email: user.email,
            p_course_key: user.course_key,
            p_current_password_hash: await hashPassword(currentPassword),
            p_new_password_hash: await hashPassword(newPassword)
          });

          if (error) throw error;

          form.reset();
          message.textContent = "Password changed successfully. Use the new password next time you login.";
          message.style.color = "#07875f";
        } catch (error) {
          message.textContent = error.message || "Password change failed. Try again.";
          message.style.color = "#b42318";
        } finally {
          button.disabled = false;
          button.textContent = "Change Password";
        }
      }
    });

    return panel;
  }

  function renderDashboardFeatures() {
    const panel = ensureDashboardPanel();
    if (!panel) return;

    const user = currentUser();

    if (!user) {
      panel.classList.add("hidden");
      lastDashboardSignature = "";
      return;
    }

    const signature = [
      user.email,
      user.course_key,
      approvalStatus(user),
      user.phone || "",
      user.proof_submitted_at || "",
      user.testimony_submitted ? "yes" : "no"
    ].join("|");

    if (signature === lastDashboardSignature) return;
    lastDashboardSignature = signature;

    const courseName = FEATURE_COURSES[user.course_key] || user.course_name || "Your Course";
    const resources = COURSE_RESOURCES[user.course_key] || COURSE_RESOURCES.web;
    const accepted = isAccepted(user);
    const rejected = isRejected(user);
    const pending = hasSentProof(user) && approvalStatus(user) === "pending";

    let classUpdate = "";

    if (accepted) {
      classUpdate =
        "Your registration is confirmed. Admin will send your exact class timetable, class location or online class link, and learning materials through WhatsApp or email.";
    } else if (rejected) {
      classUpdate =
        "Your registration was rejected. Please send correct payment proof again on WhatsApp so admin can check and Accept or Reject again.";
    } else if (pending) {
      classUpdate =
        "Your payment proof is waiting for admin approval. After admin clicks Accept in Supabase, your class update and learning resources will unlock here.";
    } else {
      classUpdate =
        "Complete your bank transfer payment and send proof on WhatsApp. After admin approval, your class update will show here.";
    }

    const resourcesHtml = accepted
      ? "<ul class='ctl-resource-list'>" +
          resources.map(function (resource) {
            return (
              "<li><a href='" + escapeHtml(resource.url) +
              "' target='_blank' rel='noopener'>" +
              escapeHtml(resource.title) + " →</a></li>"
            );
          }).join("") +
        "</ul>"
      : "<div class='ctl-locked-resources'>🔒 Learning resources are locked. They will unlock after admin clicks Accept in Supabase.</div>";

    panel.innerHTML =
      "<h3>Student Tools and Learning Resources</h3>" +
      "<p>Use this area to copy your admission details, open learning resources after approval, update your phone number, and change your password.</p>" +

      "<div class='ctl-feature-grid'>" +

        "<div class='ctl-feature-card'>" +
          "<h4>Student ID Card</h4>" +
          "<span class='ctl-student-id'>" + escapeHtml(studentId(user)) + "</span>" +
          "<p><strong>Name:</strong> " + escapeHtml(user.full_name) + "</p>" +
          "<p><strong>Course:</strong> " + escapeHtml(courseName) + "</p>" +
          "<p><strong>Status:</strong> " + escapeHtml(displayStatus(user)) + "</p>" +
          "<button class='ctl-feature-btn' type='button' data-action='copy-admission'>Copy Admission Details</button>" +
        "</div>" +

        "<div class='ctl-feature-card'>" +
          "<h4>Learning Resources</h4>" +
          resourcesHtml +
        "</div>" +

        "<div class='ctl-feature-card'>" +
          "<h4>Class Update</h4>" +
          "<p>" + escapeHtml(classUpdate) + "</p>" +
          "<p><strong>Learning Mode:</strong> " + escapeHtml(user.learning_mode || "Physical") + "</p>" +
          "<p><strong>Preferred Start:</strong> " + escapeHtml(user.preferred_start || "") + "</p>" +
        "</div>" +

        "<div class='ctl-feature-card'>" +
          "<h4>Update Phone Number</h4>" +
          "<form id='ctlUpdatePhoneForm' class='ctl-feature-form'>" +
            "<label>New Phone Number</label>" +
            "<input name='newPhone' type='tel' value='" + escapeHtml(user.phone || "") + "' required>" +
            "<label>Current Password</label>" +
            "<input name='currentPassword' type='password' autocomplete='current-password' required>" +
            "<button class='ctl-feature-btn' type='submit'>Update Phone Number</button>" +
            "<div class='ctl-feature-message'></div>" +
          "</form>" +
        "</div>" +

        "<div class='ctl-feature-card'>" +
          "<h4>Change Password</h4>" +
          "<form id='ctlChangePasswordForm' class='ctl-feature-form'>" +
            "<label>Current Password</label>" +
            "<input name='currentPassword' type='password' autocomplete='current-password' required>" +
            "<label>New Password</label>" +
            "<input name='newPassword' type='password' autocomplete='new-password' required>" +
            "<label>Confirm New Password</label>" +
            "<input name='confirmPassword' type='password' autocomplete='new-password' required>" +
            "<button class='ctl-feature-btn' type='submit'>Change Password</button>" +
            "<div class='ctl-feature-message'></div>" +
          "</form>" +
        "</div>" +

      "</div>" +
      studentExtrasHtml(user, accepted);

    panel.classList.remove("hidden");
    loadStudentExtras(user);
  }


  function certificateId(user) {
    return "CERT-" + studentId(user).replace("CTL-", "") + "-" +
      String(user.course_key || "course").toUpperCase();
  }

  function studentExtrasHtml(user, accepted) {
    if (!accepted) {
      return (
        "<div class='ctl-feature-grid ctl-extras-grid'>" +
          "<div class='ctl-feature-card'><h4>My Lessons</h4><div class='ctl-locked-resources'>🔒 Lessons will unlock after admin clicks Accept.</div></div>" +
          "<div class='ctl-feature-card'><h4>Class Timetable</h4><div class='ctl-locked-resources'>🔒 Timetable will unlock after admin clicks Accept.</div></div>" +
          "<div class='ctl-feature-card'><h4>Course Materials</h4><div class='ctl-locked-resources'>🔒 Course materials are for accepted students only.</div></div>" +
          "<div class='ctl-feature-card'><h4>Quiz / Exam</h4><div class='ctl-locked-resources'>🔒 Quiz will unlock after admin accepts you.</div></div>" +
          "<div class='ctl-feature-card'><h4>Assignments</h4><div class='ctl-locked-resources'>🔒 Assignments will unlock after admin accepts you.</div></div>" +
          "<div class='ctl-feature-card'><h4>Completion Certificate</h4><div class='ctl-locked-resources'>🔒 Certificate unlocks after acceptance and 100% lesson progress.</div></div>" +
        "</div>"
      );
    }

    const courseName = FEATURE_COURSES[user.course_key] || user.course_name || "Your Course";

    return (
      "<div class='ctl-feature-grid ctl-extras-grid'>" +
        "<div class='ctl-feature-card ctl-wide-card'>" +
          "<h4>My Lessons</h4>" +
          "<div id='ctlLessonsBox'><p>Loading lessons...</p></div>" +
        "</div>" +
        "<div class='ctl-feature-card ctl-wide-card'>" +
          "<h4>Quiz / Exam</h4>" +
          "<div id='ctlQuizBox'><p>Loading quiz...</p></div>" +
        "</div>" +
        "<div class='ctl-feature-card ctl-wide-card'>" +
          "<h4>Assignments</h4>" +
          "<div id='ctlAssignmentsBox'><p>Loading assignments...</p></div>" +
        "</div>" +
        "<div class='ctl-feature-card ctl-wide-card'>" +
          "<h4>Class Timetable</h4>" +
          "<div id='ctlTimetableBox'><p>Loading timetable...</p></div>" +
        "</div>" +
        "<div class='ctl-feature-card ctl-wide-card'>" +
          "<h4>Course Materials</h4>" +
          "<div id='ctlMaterialsBox'><p>Loading course materials...</p></div>" +
        "</div>" +
        "<div class='ctl-feature-card ctl-wide-card'>" +
          "<h4>Attendance</h4>" +
          "<div id='ctlAttendanceBox'><p>Loading attendance...</p></div>" +
        "</div>" +
        "<div class='ctl-feature-card ctl-wide-card'>" +
          "<h4>Payment Receipt & Balance</h4>" +
          "<div id='ctlReceiptBox'><p>Loading payment record...</p></div>" +
        "</div>" +
        "<div class='ctl-feature-card ctl-wide-card'>" +
          "<h4>Student ID Card</h4>" +
          "<div class='ctl-student-id-card'>" +
            "<p>ChideraTechLab ICT Training Centre</p>" +
            "<strong>" + escapeHtml(user.full_name) + "</strong>" +
            "<span>" + escapeHtml(courseName) + "</span>" +
            "<span>Student ID: " + escapeHtml(studentId(user)) + "</span>" +
            "<span>" + escapeHtml(user.email) + "</span>" +
          "</div>" +
          "<button class='ctl-feature-btn' type='button' data-action='print-student-id'>Print / Save Student ID</button>" +
        "</div>" +
        "<div class='ctl-feature-card ctl-wide-card'>" +
          "<h4>Completion Certificate</h4>" +
          "<div id='ctlCertificateBox'><p>Checking lesson progress...</p></div>" +
        "</div>" +
      "</div>"
    );
  }

  function youtubeEmbedUrl(url) {
    const text = String(url || "");
    const match = text.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    return match ? "https://www.youtube.com/embed/" + match[1] : "";
  }

  function lessonHtml(lesson) {
    const embed = youtubeEmbedUrl(lesson.video_url);
    const video = embed
      ? "<div class='ctl-video-wrap'><iframe src='" + escapeHtml(embed) + "' title='" + escapeHtml(lesson.title) + "' allowfullscreen loading='lazy'></iframe></div>"
      : (lesson.video_url ? "<p><a class='ctl-material-item' href='" + escapeHtml(lesson.video_url) + "' target='_blank' rel='noopener'><strong>Watch Video Lesson</strong><span>Open video</span></a></p>" : "");

    const note = lesson.material_url
      ? "<a class='ctl-feature-btn ctl-btn-secondary' href='" + escapeHtml(lesson.material_url) + "' target='_blank' rel='noopener'>Open Note / PDF</a>"
      : "";

    const complete = lesson.completed
      ? "<span class='ctl-status-pill ctl-status-accepted'>Completed ✓</span>"
      : "<button class='ctl-feature-btn' type='button' data-action='complete-lesson' data-lesson-id='" + escapeHtml(lesson.id) + "'>Mark as Complete</button>";

    return (
      "<article class='ctl-lesson-card'>" +
        "<p class='ctl-lesson-module'>" + escapeHtml(lesson.module_title || "Lesson") + "</p>" +
        "<h5>" + escapeHtml(lesson.title) + "</h5>" +
        (lesson.description ? "<p>" + escapeHtml(lesson.description) + "</p>" : "") +
        video +
        "<div class='ctl-lesson-actions'>" + note + complete + "</div>" +
      "</article>"
    );
  }


  function money(amount) {
    return "₦" + Number(amount || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 });
  }

  async function renderCertificateBox(user, lessons) {
    const box = document.getElementById("ctlCertificateBox");
    if (!box) return;
    const total = lessons.length;
    const completed = lessons.filter(function (lesson) { return lesson.completed; }).length;
    const percent = total ? Math.round((completed / total) * 100) : 0;
    certificateUnlocked = total > 0 && completed === total;

    if (!certificateUnlocked) {
      box.innerHTML =
        "<div class='ctl-locked-resources'>🔒 Complete 100% of your lessons to unlock certificate.<br>" +
        "<strong>Current progress: " + completed + " of " + total + " lessons (" + percent + "%)</strong></div>";
      return;
    }

    const claim = await featureDb.rpc("claim_completion_certificate", {
      p_email: user.email,
      p_course_key: user.course_key,
      p_certificate_id: certificateId(user)
    });

    if (claim.error) {
      box.innerHTML = "<p>Lessons completed. Run the new SQL to activate certificate verification.</p>";
      return;
    }

    const courseName = FEATURE_COURSES[user.course_key] || user.course_name || "Your Course";
    box.innerHTML =
      "<div class='ctl-certificate-preview'>" +
        "<p class='ctl-cert-small'>ChideraTechLab ICT Training Centre</p>" +
        "<h5>Certificate of Completion</h5>" +
        "<p>This is to certify that</p>" +
        "<strong>" + escapeHtml(user.full_name) + "</strong>" +
        "<p>has completed <b>" + escapeHtml(courseName) + "</b></p>" +
        "<p>Student ID: " + escapeHtml(studentId(user)) + " | Certificate ID: " + escapeHtml(certificateId(user)) + "</p>" +
      "</div>" +
      "<button class='ctl-feature-btn' type='button' data-action='print-certificate'>Print / Save Completion Certificate</button>";
  }

  function printReceipt(user, payment) {
    const courseName = FEATURE_COURSES[user.course_key] || user.course_name || "Your Course";
    const win = window.open("", "_blank");
    if (!win) { alert("Please allow pop-ups to print receipt."); return; }
    win.document.write(
      "<!DOCTYPE html><html><head><title>ChideraTechLab Receipt</title><style>" +
      "body{font-family:Arial,sans-serif;background:#eef6f1;margin:0;padding:30px;color:#063b2e}.receipt{max-width:700px;margin:auto;background:#fff;border-radius:18px;padding:35px;box-shadow:0 20px 50px rgba(0,0,0,.12)}h1{margin:0;color:#07875f}.row{display:flex;justify-content:space-between;border-bottom:1px solid #e3efe8;padding:13px 0}.total{font-size:20px;font-weight:bold}@media print{body{background:#fff;padding:0}.receipt{box-shadow:none}}" +
      "</style></head><body><div class='receipt'>" +
      "<h1>ChideraTechLab ICT</h1><p>Payment Receipt</p>" +
      "<div class='row'><span>Student</span><strong>" + escapeHtml(user.full_name) + "</strong></div>" +
      "<div class='row'><span>Student ID</span><strong>" + escapeHtml(studentId(user)) + "</strong></div>" +
      "<div class='row'><span>Course</span><strong>" + escapeHtml(courseName) + "</strong></div>" +
      "<div class='row'><span>Payment Reference</span><strong>" + escapeHtml(payment.payment_reference || user.payment_reference || "") + "</strong></div>" +
      "<div class='row'><span>Total Fee</span><strong>" + money(payment.total_fee) + "</strong></div>" +
      "<div class='row'><span>Amount Paid</span><strong>" + money(payment.amount_paid) + "</strong></div>" +
      "<div class='row total'><span>Balance</span><strong>" + money(payment.balance) + "</strong></div>" +
      "<p>68 Nwazik, Awada, Obosi, Anambra State • chideratechlab93@gmail.com</p>" +
      "</div><script>window.print()<\/script></body></html>"
    );
    win.document.close();
  }

  function printStudentId(user) {
    const courseName = FEATURE_COURSES[user.course_key] || user.course_name || "Your Course";
    const win = window.open("", "_blank");
    if (!win) { alert("Please allow pop-ups to print student ID."); return; }
    win.document.write(
      "<!DOCTYPE html><html><head><title>Student ID Card</title><style>" +
      "body{font-family:Arial,sans-serif;background:#eef6f1;margin:0;padding:30px}.id{max-width:520px;margin:auto;background:linear-gradient(135deg,#063b2e,#07875f);color:#fff;border-radius:22px;padding:30px}.id p{letter-spacing:2px;text-transform:uppercase}.id h1{margin:10px 0}.id span{display:block;margin:7px 0}@media print{body{background:#fff;padding:0}}" +
      "</style></head><body><div class='id'><p>ChideraTechLab ICT Training Centre</p><h1>" + escapeHtml(user.full_name) + "</h1>" +
      "<span><b>Course:</b> " + escapeHtml(courseName) + "</span>" +
      "<span><b>Student ID:</b> " + escapeHtml(studentId(user)) + "</span>" +
      "<span><b>Email:</b> " + escapeHtml(user.email) + "</span>" +
      "<span><b>Phone:</b> " + escapeHtml(user.phone || "") + "</span>" +
      "</div><script>window.print()<\/script></body></html>"
    );
    win.document.close();
  }

  async function loadStudentExtras(user) {
    if (!user || !featureDb || !isAccepted(user)) return;

    const lessonsBox = document.getElementById("ctlLessonsBox");
    const quizBox = document.getElementById("ctlQuizBox");
    const assignmentsBox = document.getElementById("ctlAssignmentsBox");
    const timetableBox = document.getElementById("ctlTimetableBox");
    const materialsBox = document.getElementById("ctlMaterialsBox");
    const attendanceBox = document.getElementById("ctlAttendanceBox");
    const receiptBox = document.getElementById("ctlReceiptBox");
    if (!lessonsBox && !quizBox && !assignmentsBox && !timetableBox && !materialsBox) return;

    try {
      if (lessonsBox) {
        const lessonsResult = await featureDb.rpc("get_lessons", {
          p_email: user.email,
          p_course_key: user.course_key
        });
        const lessons = Array.isArray(lessonsResult.data) ? lessonsResult.data : [];
        const completedCount = lessons.filter(function (lesson) { return lesson.completed; }).length;
        const percent = lessons.length ? Math.round((completedCount / lessons.length) * 100) : 0;

        lessonsBox.innerHTML = lessons.length
          ? "<div class='ctl-progress-wrap'><div class='ctl-progress-bar' style='width:" + percent + "%'></div></div>" +
            "<p><strong>Progress: " + completedCount + " of " + lessons.length + " lessons completed (" + percent + "%)</strong></p>" +
            "<div class='ctl-lesson-list'>" + lessons.map(lessonHtml).join("") + "</div>"
          : "<p>No lessons added yet for your course. Admin will add lessons from the Admin Page.</p>";
      }

      if (lessonsBox) {
        const lessonsForCert = await featureDb.rpc("get_lessons", { p_email: user.email, p_course_key: user.course_key });
        renderCertificateBox(user, Array.isArray(lessonsForCert.data) ? lessonsForCert.data : []);
      }

      if (quizBox) {
        const quizResult = await featureDb.rpc("get_quiz_questions", { p_email: user.email, p_course_key: user.course_key });
        const quizData = quizResult.data || {};
        const questions = Array.isArray(quizData.questions) ? quizData.questions : [];
        const latest = quizData.latest_attempt;
        quizBox.innerHTML = questions.length
          ? (latest ? "<p><strong>Latest score: " + escapeHtml(latest.score) + " / " + escapeHtml(latest.total) + " (" + escapeHtml(latest.percent) + "%) " + (latest.passed ? "• Passed ✓" : "• Not passed yet") + "</strong></p>" : "") +
            questions.map(function (q, index) {
              const options = [["A", q.option_a], ["B", q.option_b], ["C", q.option_c], ["D", q.option_d]];
              return "<div class='ctl-quiz-question' data-quiz-question='" + escapeHtml(q.id) + "'><strong>" + (index + 1) + ". " + escapeHtml(q.question) + "</strong>" +
                options.map(function (opt) {
                  return "<label class='ctl-quiz-option'><input type='radio' name='quiz-" + escapeHtml(q.id) + "' value='" + opt[0] + "'> <b>" + opt[0] + ".</b> " + escapeHtml(opt[1]) + "</label>";
                }).join("") + "</div>";
            }).join("") +
            "<button class='ctl-feature-btn' type='button' data-action='submit-quiz'>Submit Quiz</button><div id='ctlQuizResult'></div>"
          : "<p>No quiz questions added yet for your course. Admin will add questions from Admin Page.</p>";
      }

      if (assignmentsBox) {
        const assignmentsResult = await featureDb.rpc("get_assignments", { p_email: user.email, p_course_key: user.course_key });
        const assignments = Array.isArray(assignmentsResult.data) ? assignmentsResult.data : [];
        assignmentsBox.innerHTML = assignments.length ? assignments.map(function (item) {
          const status = String(item.submission_status || "not submitted").replace(/_/g, " ");
          return "<article class='ctl-assignment-card' data-assignment-card>" +
            "<h5>" + escapeHtml(item.title) + "</h5>" +
            "<p>" + escapeHtml(item.instructions || "") + "</p>" +
            "<p><strong>Due:</strong> " + escapeHtml(item.due_date || "No due date") + " • <strong>Max score:</strong> " + escapeHtml(item.max_score || 100) + "</p>" +
            "<p><strong>Status:</strong> <span class='ctl-status-pill'>" + escapeHtml(status) + "</span>" +
            (item.score !== null && item.score !== undefined ? " <strong>Score:</strong> " + escapeHtml(item.score) : "") + "</p>" +
            (item.feedback ? "<p><strong>Admin feedback:</strong> " + escapeHtml(item.feedback) + "</p>" : "") +
            (item.submission_url ? "<p><a href='" + escapeHtml(item.submission_url) + "' target='_blank' rel='noopener'>Open submitted assignment</a></p>" : "") +
            "<label>Upload Assignment File</label><input name='assignmentFile' type='file'>" +
            "<label>Or Paste Assignment Link</label><input name='assignmentLink' type='url' placeholder='Google Drive, GitHub, or project link'>" +
            "<label>Note to Admin</label><input name='assignmentNote' type='text' placeholder='Short note'>" +
            "<button class='ctl-feature-btn' type='button' data-action='submit-assignment' data-assignment-id='" + escapeHtml(item.id) + "'>Submit Assignment</button>" +
          "</article>";
        }).join("") : "<p>No assignments added yet for your course.</p>";
      }

      if (attendanceBox) {
        const attendanceResult = await featureDb.rpc("get_attendance", { p_email: user.email, p_course_key: user.course_key });
        const rows = Array.isArray(attendanceResult.data) ? attendanceResult.data : [];
        const present = rows.filter(function (r) { return r.status === "present"; }).length;
        const absent = rows.filter(function (r) { return r.status === "absent"; }).length;
        const late = rows.filter(function (r) { return r.status === "late"; }).length;
        attendanceBox.innerHTML =
          "<div class='ctl-attendance-summary'><span>Present: <b>" + present + "</b></span><span>Absent: <b>" + absent + "</b></span><span>Late: <b>" + late + "</b></span></div>" +
          (rows.length ? "<div class='ctl-table-wrap'><table class='ctl-table'><thead><tr><th>Date</th><th>Status</th><th>Mode</th><th>Note</th></tr></thead><tbody>" +
            rows.map(function (r) { return "<tr><td>" + escapeHtml(r.attendance_date) + "</td><td>" + escapeHtml(r.status) + "</td><td>" + escapeHtml(r.learning_mode || "") + "</td><td>" + escapeHtml(r.note || "") + "</td></tr>"; }).join("") +
            "</tbody></table></div>" : "<p>No attendance marked yet.</p>");
      }

      if (receiptBox) {
        const paymentResult = await featureDb.rpc("get_student_payment", { p_email: user.email, p_course_key: user.course_key });
        lastStudentPayment = paymentResult.data || {};
        receiptBox.innerHTML =
          "<div class='ctl-receipt-grid'>" +
            "<span>Total Fee<strong>" + money(lastStudentPayment.total_fee) + "</strong></span>" +
            "<span>Amount Paid<strong>" + money(lastStudentPayment.amount_paid) + "</strong></span>" +
            "<span>Balance<strong>" + money(lastStudentPayment.balance) + "</strong></span>" +
            "<span>Payment Ref<strong>" + escapeHtml(lastStudentPayment.payment_reference || user.payment_reference || "") + "</strong></span>" +
          "</div>" +
          "<button class='ctl-feature-btn' type='button' data-action='print-receipt'>Print / Save Receipt</button>";
      }

      const timetableResult = await featureDb.rpc("get_timetable", {
        p_email: user.email,
        p_course_key: user.course_key
      });

      if (timetableBox) {
        const rows = Array.isArray(timetableResult.data) ? timetableResult.data : [];
        timetableBox.innerHTML = rows.length
          ? "<div class='ctl-table-wrap'><table class='ctl-table'><thead><tr><th>Day</th><th>Time</th><th>Mode</th><th>Location / Link</th><th>Tutor</th></tr></thead><tbody>" +
              rows.map(function (row) {
                return "<tr><td>" + escapeHtml(row.day_of_week) + "</td><td>" +
                  escapeHtml(String(row.start_time || "").slice(0, 5)) + " - " +
                  escapeHtml(String(row.end_time || "").slice(0, 5)) + "</td><td>" +
                  escapeHtml(row.learning_mode) + "</td><td>" +
                  escapeHtml(row.location_or_link) + "</td><td>" +
                  escapeHtml(row.tutor_name || "") + "</td></tr>";
              }).join("") +
            "</tbody></table></div>"
          : "<p>No timetable added yet for your course. Admin will add it from the Admin Page.</p>";
      }

      const materialsResult = await featureDb.rpc("get_course_materials", {
        p_email: user.email,
        p_course_key: user.course_key
      });

      if (materialsBox) {
        const materials = Array.isArray(materialsResult.data) ? materialsResult.data : [];
        materialsBox.innerHTML = materials.length
          ? "<div class='ctl-material-list'>" + materials.map(function (item) {
              return "<a class='ctl-material-item' href='" + escapeHtml(item.material_url) +
                "' target='_blank' rel='noopener'><strong>" + escapeHtml(item.title) +
                "</strong><span>" + escapeHtml(item.material_type || "Material") + " • " +
                escapeHtml(item.description || "Open material") + "</span></a>";
            }).join("") + "</div>"
          : "<p>No course materials added yet for your course. Admin will add materials from the Admin Page.</p>";
      }
    } catch (error) {
      return;
    }
  }

  function printCertificate(user) {
    const courseName = FEATURE_COURSES[user.course_key] || user.course_name || "Your Course";
    const today = new Date().toLocaleDateString("en-GB", {
      day: "numeric", month: "long", year: "numeric"
    });

    const win = window.open("", "_blank");
    if (!win) {
      alert("Please allow pop-ups to print your certificate.");
      return;
    }

    win.document.write(
      "<!DOCTYPE html><html><head><title>ChideraTechLab Certificate</title>" +
      "<style>" +
      "body{font-family:Georgia,serif;background:#eef6f1;margin:0;padding:30px;color:#063b2e}" +
      ".cert{max-width:900px;margin:auto;background:#fff;border:12px double #07875f;border-radius:18px;padding:55px 45px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,.15)}" +
      ".small{letter-spacing:3px;text-transform:uppercase;color:#0b5cad;font-weight:bold}" +
      "h1{font-size:46px;margin:15px 0;color:#063b2e}" +
      ".name{font-size:38px;font-weight:bold;border-bottom:2px solid #d7e6de;display:inline-block;padding:0 35px 8px;margin:18px 0}" +
      ".course{font-size:28px;color:#07875f;font-weight:bold}" +
      ".meta{margin-top:35px;display:flex;justify-content:space-between;gap:20px;font-size:15px;text-align:left}" +
      ".sign{border-top:1px solid #063b2e;padding-top:8px;min-width:220px;text-align:center}" +
      "@media print{body{background:#fff;padding:0}.cert{box-shadow:none}}" +
      "</style></head><body><div class='cert'>" +
      "<p class='small'>ChideraTechLab ICT Training Centre</p>" +
      "<h1>Certificate of Completion</h1>" +
      "<p>This is to certify that</p>" +
      "<div class='name'>" + escapeHtml(user.full_name) + "</div>" +
      "<p>has successfully completed</p>" +
      "<p class='course'>" + escapeHtml(courseName) + "</p>" +
      "<p>Learning Mode: " + escapeHtml(user.learning_mode || "Physical") + "</p>" +
      "<div class='meta'><div>Student ID: <b>" + escapeHtml(studentId(user)) + "</b><br>Certificate ID: <b>" + escapeHtml(certificateId(user)) + "</b><br>Date: <b>" + escapeHtml(today) + "</b></div>" +
      "<div class='sign'>Admin Signature<br>ChideraTechLab ICT<br>68 Nwazik, Awada, Obosi, Anambra State</div></div>" +
      "</div><script>window.onload=function(){window.print();};<\/script></body></html>"
    );
    win.document.close();
  }

  function adminPasswordHash() {
    return sessionStorage.getItem("ctl_admin_hash") || "";
  }

  function setAdminMessage(text, ok) {
    const box = document.getElementById("ctlAdminMessage");
    if (!box) return;
    box.textContent = text || "";
    box.style.color = ok ? "#07875f" : "#b42318";
  }

  function courseOptions() {
    return Object.keys(FEATURE_COURSES).map(function (key) {
      return "<option value='" + key + "'>" + escapeHtml(FEATURE_COURSES[key]) + "</option>";
    }).join("");
  }

  function addAdminPanel() {
    if (document.getElementById("ctlAdminSection")) return;

    const section = document.createElement("section");
    section.id = "ctlAdminSection";
    section.className = "ctl-admin-section";
    section.innerHTML =
      "<div class='ctl-feature-container'>" +
        "<div class='ctl-admin-heading'>" +
          "<h2>Admin Page</h2>" +
          "<p>Admin only. Manage students, payments, attendance, lessons, quiz, assignments, testimonies, timetable, materials, and announcements.</p>" +
        "</div>" +

        "<form id='ctlAdminLoginForm' class='ctl-admin-card ctl-feature-form'>" +
          "<label>Admin Password</label>" +
          "<input name='adminPassword' type='password' autocomplete='current-password' placeholder='Enter admin password' required>" +
          "<button class='ctl-feature-btn' type='submit'>Open Admin Page</button>" +
          "<div id='ctlAdminMessage' class='ctl-feature-message'></div>" +
        "</form>" +

        "<div id='ctlAdminContent' class='hidden'>" +
          "<div class='ctl-admin-toolbar'>" +
            "<input id='ctlAdminStudentSearch' type='search' placeholder='Search student name, email, phone, course...'>" +
            "<button class='ctl-feature-btn' type='button' id='ctlAdminRefreshBtn'>Refresh</button>" +
            "<button class='ctl-feature-btn ctl-btn-secondary' type='button' id='ctlAdminExportBtn'>Export Students CSV</button>" +
            "<button class='ctl-feature-btn ctl-btn-secondary' type='button' id='ctlAdminLogoutBtn'>Close Admin Page</button>" +
          "</div>" +

          "<div class='ctl-admin-card'>" +
            "<h3>Student Registrations</h3>" +
            "<div id='ctlAdminStudents'><p>Loading students...</p></div>" +
          "</div>" +

          "<div class='ctl-admin-card'>" +
            "<div class='ctl-admin-card-head'>" +
              "<div><h3>Manage Testimonies</h3><p>Delete wrong text, picture, or video testimony.</p></div>" +
              "<button class='ctl-feature-btn ctl-btn-secondary' type='button' id='ctlAdminRefreshTestimoniesBtn'>Refresh Testimonies</button>" +
            "</div>" +
            "<div id='ctlAdminTestimonies'><p>Loading testimonies...</p></div>" +
          "</div>" +

          "<div class='ctl-admin-card'>" +
            "<div class='ctl-admin-card-head'><div><h3>Assignment Submissions</h3><p>Mark student assignments as Passed or Need Correction.</p></div>" +
            "<button class='ctl-feature-btn ctl-btn-secondary' type='button' id='ctlAdminRefreshSubmissionsBtn'>Refresh Submissions</button></div>" +
            "<div id='ctlAdminSubmissions'><p>Loading submissions...</p></div>" +
          "</div>" +

          "<div class='ctl-admin-card'>" +
            "<div class='ctl-admin-card-head'><div><h3>Attendance</h3><p>Mark accepted students present, absent, or late.</p></div></div>" +
            "<label class='ctl-admin-label'>Attendance Date</label>" +
            "<input id='ctlAttendanceDate' class='ctl-admin-date' type='date'>" +
            "<div id='ctlAdminAttendance'><p>Loading accepted students...</p></div>" +
            "<button class='ctl-feature-btn' type='button' id='ctlAdminSaveAttendanceBtn'>Save Attendance</button>" +
          "</div>" +

          "<div class='ctl-admin-card'>" +
            "<div class='ctl-admin-card-head'><div><h3>Manage Content</h3><p>Edit or delete lessons, timetable, materials, announcements, quiz questions, and assignments.</p></div>" +
            "<button class='ctl-feature-btn ctl-btn-secondary' type='button' id='ctlAdminRefreshContentBtn'>Refresh Content</button></div>" +
            "<div id='ctlAdminContentList'><p>Loading content...</p></div>" +
          "</div>" +

          "<div class='ctl-admin-grid'>" +
            "<form id='ctlAdminLessonForm' class='ctl-admin-card ctl-feature-form'>" +
              "<h3>Add Lesson</h3>" +
              "<label>Course</label><select name='courseKey'>" + courseOptions() + "</select>" +
              "<label>Module Title</label><input name='moduleTitle' type='text' placeholder='Example: Module 1 - HTML Basics' required>" +
              "<label>Lesson Title</label><input name='title' type='text' placeholder='Example: Introduction to HTML' required>" +
              "<label>Description</label><input name='description' type='text' placeholder='What will student learn?'>" +
              "<label>Video Link</label><input name='videoUrl' type='url' placeholder='YouTube video link'>" +
              "<label>Note / PDF Link</label><input name='materialUrl' type='url' placeholder='Google Drive PDF link'>" +
              "<label>Lesson Order</label><input name='lessonOrder' type='number' min='1' value='1' required>" +
              "<button class='ctl-feature-btn' type='submit'>Add Lesson</button>" +
            "</form>" +

            "<form id='ctlAdminTimetableForm' class='ctl-admin-card ctl-feature-form'>" +
              "<h3>Add Class Timetable</h3>" +
              "<label>Course</label><select name='courseKey'>" + courseOptions() + "</select>" +
              "<label>Day</label><select name='dayOfWeek'><option>Monday</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option><option>Friday</option><option>Saturday</option><option>Sunday</option></select>" +
              "<label>Start Time</label><input name='startTime' type='time' required>" +
              "<label>End Time</label><input name='endTime' type='time' required>" +
              "<label>Learning Mode</label><select name='learningMode'><option>Physical</option><option>Online</option><option>Physical and Online</option></select>" +
              "<label>Location or Online Link</label><input name='locationOrLink' type='text' placeholder='Example: ICT Centre, Awada or Zoom link' required>" +
              "<label>Tutor Name</label><input name='tutorName' type='text' placeholder='Tutor name'>" +
              "<button class='ctl-feature-btn' type='submit'>Add Timetable</button>" +
            "</form>" +

            "<form id='ctlAdminMaterialForm' class='ctl-admin-card ctl-feature-form'>" +
              "<h3>Add Course Material</h3>" +
              "<label>Course</label><select name='courseKey'>" + courseOptions() + "</select>" +
              "<label>Material Title</label><input name='title' type='text' placeholder='Example: Week 1 PDF Note' required>" +
              "<label>Description</label><input name='description' type='text' placeholder='Short description'>" +
              "<label>Material Link</label><input name='materialUrl' type='url' placeholder='https://...' required>" +
              "<label>Material Type</label><select name='materialType'><option>PDF</option><option>Video</option><option>Link</option><option>Assignment</option><option>Project</option></select>" +
              "<button class='ctl-feature-btn' type='submit'>Add Material</button>" +
            "</form>" +

            "<form id='ctlAdminQuizForm' class='ctl-admin-card ctl-feature-form'>" +
              "<h3>Add Quiz Question</h3>" +
              "<label>Course</label><select name='courseKey'>" + courseOptions() + "</select>" +
              "<label>Question</label><input name='question' type='text' placeholder='Example: What does HTML stand for?' required>" +
              "<label>Option A</label><input name='optionA' type='text' required>" +
              "<label>Option B</label><input name='optionB' type='text' required>" +
              "<label>Option C</label><input name='optionC' type='text' required>" +
              "<label>Option D</label><input name='optionD' type='text' required>" +
              "<label>Correct Answer</label><select name='correctOption'><option>A</option><option>B</option><option>C</option><option>D</option></select>" +
              "<label>Explanation</label><input name='explanation' type='text' placeholder='Why is this answer correct?'>" +
              "<label>Question Order</label><input name='questionOrder' type='number' min='1' value='1' required>" +
              "<button class='ctl-feature-btn' type='submit'>Add Quiz Question</button>" +
            "</form>" +

            "<form id='ctlAdminAssignmentForm' class='ctl-admin-card ctl-feature-form'>" +
              "<h3>Add Assignment</h3>" +
              "<label>Course</label><select name='courseKey'>" + courseOptions() + "</select>" +
              "<label>Assignment Title</label><input name='title' type='text' placeholder='Example: Build a calculator page' required>" +
              "<label>Instructions</label><input name='instructions' type='text' placeholder='What should student do?' required>" +
              "<label>Due Date</label><input name='dueDate' type='date'>" +
              "<label>Max Score</label><input name='maxScore' type='number' min='1' value='100' required>" +
              "<button class='ctl-feature-btn' type='submit'>Add Assignment</button>" +
            "</form>" +

            "<form id='ctlAdminAnnouncementForm' class='ctl-admin-card ctl-feature-form'>" +
              "<h3>Add Announcement</h3>" +
              "<label>Title</label><input name='title' type='text' placeholder='Announcement title' required>" +
              "<label>Message</label><input name='message' type='text' placeholder='Announcement message' required>" +
              "<label>Who can see it?</label><select name='audience'><option value='everyone'>Everyone</option><option value='registered'>Registered students only</option><option value='accepted'>Accepted students only</option></select>" +
              "<button class='ctl-feature-btn' type='submit'>Post Announcement</button>" +
            "</form>" +
          "</div>" +
        "</div>" +
      "</div>";

    const footer = document.querySelector("footer");
    if (footer && footer.parentElement) {
      footer.parentElement.insertBefore(section, footer);
    } else {
      document.body.appendChild(section);
    }

    section.querySelector("#ctlAdminLoginForm").addEventListener("submit", async function (event) {
      event.preventDefault();
      if (!featureDb) return;

      const password = event.target.querySelector("[name='adminPassword']").value;
      const hash = await hashPassword(password);

      const { error } = await featureDb.rpc("admin_get_students", {
        p_admin_password_hash: hash
      });

      if (error) {
        setAdminMessage("Wrong admin password, or admin SQL has not been run yet.", false);
        return;
      }

      sessionStorage.setItem("ctl_admin_hash", hash);
      showAdminContent();
      setAdminMessage("Admin page opened successfully.", true);
    });

    section.querySelector("#ctlAdminRefreshBtn").addEventListener("click", function () {
      loadAdminStudents();
      loadAdminTestimonies();
      loadAdminSubmissions();
      loadAdminContent();
    });

    section.querySelector("#ctlAdminStudentSearch").addEventListener("input", function () {
      const term = this.value.trim().toLowerCase();
      section.querySelectorAll(".ctl-admin-student").forEach(function (row) {
        row.style.display = !term || row.textContent.toLowerCase().includes(term) ? "" : "none";
      });
    });

    section.querySelector("#ctlAdminExportBtn").addEventListener("click", exportStudentsCsv);
    section.querySelector("#ctlAdminRefreshSubmissionsBtn").addEventListener("click", loadAdminSubmissions);
    section.querySelector("#ctlAdminRefreshContentBtn").addEventListener("click", loadAdminContent);
    section.querySelector("#ctlAdminSaveAttendanceBtn").addEventListener("click", saveAdminAttendance);

    section.querySelector("#ctlAdminRefreshTestimoniesBtn").addEventListener("click", loadAdminTestimonies);

    section.querySelector("#ctlAdminTestimonies").addEventListener("click", async function (event) {
      const button = event.target.closest("[data-delete-testimony]");
      if (!button || !featureDb) return;

      const studentName = button.dataset.studentName || "this student";
      const confirmed = window.confirm(
        "Delete testimony from " + studentName + "? This will remove it from the website."
      );
      if (!confirmed) return;

      button.disabled = true;
      button.textContent = "Deleting...";

      const { error } = await featureDb.rpc("admin_delete_testimony", {
        p_admin_password_hash: adminPasswordHash(),
        p_testimony_id: Number(button.dataset.deleteTestimony)
      });

      if (error) {
        setAdminMessage(error.message || "Delete testimony failed. Make sure delete testimony SQL has been run.", false);
        button.disabled = false;
        button.textContent = "Delete Testimony";
        return;
      }

      setAdminMessage("Testimony deleted successfully.", true);
      loadAdminTestimonies();
      loadMediaTestimonies();
    });

    section.querySelector("#ctlAdminLogoutBtn").addEventListener("click", function () {
      sessionStorage.removeItem("ctl_admin_hash");
      document.getElementById("ctlAdminContent").classList.add("hidden");
      document.getElementById("ctlAdminLoginForm").classList.remove("hidden");
      setAdminMessage("Admin page closed.", true);
    });

    section.querySelector("#ctlAdminStudents").addEventListener("click", async function (event) {
      const paymentButton = event.target.closest("[data-payment-student]");
      if (paymentButton && featureDb) {
        const totalFee = window.prompt("Enter total course fee for " + paymentButton.dataset.studentName, paymentButton.dataset.totalFee || "");
        if (totalFee === null) return;
        const amountPaid = window.prompt("Enter amount paid by " + paymentButton.dataset.studentName, paymentButton.dataset.amountPaid || "");
        if (amountPaid === null) return;
        const paymentResult = await featureDb.rpc("admin_update_payment", {
          p_admin_password_hash: adminPasswordHash(),
          p_email: paymentButton.dataset.email,
          p_course_key: paymentButton.dataset.course,
          p_total_fee: Number(totalFee || 0),
          p_amount_paid: Number(amountPaid || 0)
        });
        if (paymentResult.error) {
          setAdminMessage(paymentResult.error.message || "Payment update failed. Run the new SQL first.", false);
          return;
        }
        setAdminMessage("Payment / balance updated successfully.", true);
        loadAdminStudents();
        loadStudentExtras(currentUser());
        return;
      }

      const button = event.target.closest("[data-admin-action]");
      if (!button || !featureDb) return;

      button.disabled = true;
      button.textContent = "Please wait...";

      const { error } = await featureDb.rpc("admin_set_approval", {
        p_admin_password_hash: adminPasswordHash(),
        p_email: button.dataset.email,
        p_course_key: button.dataset.course,
        p_status: button.dataset.adminAction
      });

      if (error) {
        setAdminMessage(error.message || "Approval update failed.", false);
        button.disabled = false;
        return;
      }

      setAdminMessage("Student status updated successfully.", true);
      loadAdminStudents();
      loadAnnouncements();
      loadSeatBadges();
    });

    section.querySelector("#ctlAdminSubmissions").addEventListener("click", async function (event) {
      const button = event.target.closest("[data-mark-submission]");
      if (!button || !featureDb) return;
      const status = button.dataset.markStatus;
      const score = window.prompt("Enter score for this assignment", status === "passed" ? "80" : "40");
      if (score === null) return;
      const feedback = window.prompt("Enter feedback for student", status === "passed" ? "Good work. Passed." : "Please correct and resubmit.");
      if (feedback === null) return;
      button.disabled = true;
      const markResult = await featureDb.rpc("admin_mark_assignment", {
        p_admin_password_hash: adminPasswordHash(),
        p_submission_id: Number(button.dataset.markSubmission),
        p_status: status,
        p_score: Number(score || 0),
        p_feedback: feedback
      });
      if (markResult.error) {
        setAdminMessage(markResult.error.message || "Marking failed.", false);
        button.disabled = false;
        return;
      }
      setAdminMessage("Assignment marked successfully.", true);
      loadAdminSubmissions();
      loadStudentExtras(currentUser());
    });

    section.querySelector("#ctlAdminContentList").addEventListener("click", async function (event) {
      const deleteButton = event.target.closest("[data-delete-content]");
      const editButton = event.target.closest("[data-edit-content]");
      if (!featureDb) return;

      if (deleteButton) {
        if (!window.confirm("Delete this " + deleteButton.dataset.contentType + "?")) return;
        deleteButton.disabled = true;
        const deleteResult = await featureDb.rpc("admin_delete_content", {
          p_admin_password_hash: adminPasswordHash(),
          p_content_type: deleteButton.dataset.contentType,
          p_id: Number(deleteButton.dataset.deleteContent)
        });
        if (deleteResult.error) {
          setAdminMessage(deleteResult.error.message || "Delete failed.", false);
          deleteButton.disabled = false;
          return;
        }
        setAdminMessage("Content deleted successfully.", true);
        loadAdminContent();
        loadStudentExtras(currentUser());
        loadAnnouncements();
        return;
      }

      if (editButton) {
        const title = window.prompt(editButton.dataset.titleLabel || "Title", editButton.dataset.title || "");
        if (title === null) return;
        const description = window.prompt(editButton.dataset.descriptionLabel || "Description", editButton.dataset.description || "");
        if (description === null) return;
        editButton.disabled = true;
        const editResult = await featureDb.rpc("admin_update_content", {
          p_admin_password_hash: adminPasswordHash(),
          p_content_type: editButton.dataset.contentType,
          p_id: Number(editButton.dataset.editContent),
          p_title: title,
          p_description: description
        });
        if (editResult.error) {
          setAdminMessage(editResult.error.message || "Edit failed.", false);
          editButton.disabled = false;
          return;
        }
        setAdminMessage("Content updated successfully.", true);
        loadAdminContent();
        loadStudentExtras(currentUser());
        loadAnnouncements();
      }
    });

    section.querySelector("#ctlAdminQuizForm").addEventListener("submit", async function (event) {
      event.preventDefault();
      const form = event.target;
      const { error } = await featureDb.rpc("admin_add_quiz_question", {
        p_admin_password_hash: adminPasswordHash(),
        p_course_key: form.courseKey.value,
        p_question: form.question.value.trim(),
        p_option_a: form.optionA.value.trim(),
        p_option_b: form.optionB.value.trim(),
        p_option_c: form.optionC.value.trim(),
        p_option_d: form.optionD.value.trim(),
        p_correct_option: form.correctOption.value,
        p_explanation: form.explanation.value.trim(),
        p_question_order: Number(form.questionOrder.value || 1)
      });
      if (error) return setAdminMessage(error.message || "Quiz question failed. Run the new SQL first.", false);
      form.reset();
      form.questionOrder.value = 1;
      setAdminMessage("Quiz question added successfully.", true);
      loadAdminContent();
      loadStudentExtras(currentUser());
    });

    section.querySelector("#ctlAdminAssignmentForm").addEventListener("submit", async function (event) {
      event.preventDefault();
      const form = event.target;
      const { error } = await featureDb.rpc("admin_add_assignment", {
        p_admin_password_hash: adminPasswordHash(),
        p_course_key: form.courseKey.value,
        p_title: form.title.value.trim(),
        p_instructions: form.instructions.value.trim(),
        p_due_date: form.dueDate.value || null,
        p_max_score: Number(form.maxScore.value || 100)
      });
      if (error) return setAdminMessage(error.message || "Assignment failed. Run the new SQL first.", false);
      form.reset();
      form.maxScore.value = 100;
      setAdminMessage("Assignment added successfully.", true);
      loadAdminContent();
      loadStudentExtras(currentUser());
    });

    section.querySelector("#ctlAdminLessonForm").addEventListener("submit", async function (event) {
      event.preventDefault();
      const form = event.target;

      const { error } = await featureDb.rpc("admin_add_lesson", {
        p_admin_password_hash: adminPasswordHash(),
        p_course_key: form.courseKey.value,
        p_module_title: form.moduleTitle.value.trim(),
        p_title: form.title.value.trim(),
        p_description: form.description.value.trim(),
        p_video_url: form.videoUrl.value.trim(),
        p_material_url: form.materialUrl.value.trim(),
        p_lesson_order: Number(form.lessonOrder.value || 1)
      });

      if (error) return setAdminMessage(error.message || "Lesson failed.", false);
      form.reset();
      form.lessonOrder.value = 1;
      setAdminMessage("Lesson added successfully.", true);
      loadAdminContent();
      loadStudentExtras(currentUser());
    });

    section.querySelector("#ctlAdminTimetableForm").addEventListener("submit", async function (event) {
      event.preventDefault();
      const form = event.target;

      const { error } = await featureDb.rpc("admin_add_timetable", {
        p_admin_password_hash: adminPasswordHash(),
        p_course_key: form.courseKey.value,
        p_day_of_week: form.dayOfWeek.value,
        p_start_time: form.startTime.value,
        p_end_time: form.endTime.value,
        p_learning_mode: form.learningMode.value,
        p_location_or_link: form.locationOrLink.value.trim(),
        p_tutor_name: form.tutorName.value.trim()
      });

      if (error) return setAdminMessage(error.message || "Timetable failed.", false);
      form.reset();
      setAdminMessage("Timetable added successfully.", true);
      loadAdminContent();
      loadStudentExtras(currentUser());
    });

    section.querySelector("#ctlAdminMaterialForm").addEventListener("submit", async function (event) {
      event.preventDefault();
      const form = event.target;

      const { error } = await featureDb.rpc("admin_add_material", {
        p_admin_password_hash: adminPasswordHash(),
        p_course_key: form.courseKey.value,
        p_title: form.title.value.trim(),
        p_description: form.description.value.trim(),
        p_material_url: form.materialUrl.value.trim(),
        p_material_type: form.materialType.value
      });

      if (error) return setAdminMessage(error.message || "Material failed.", false);
      form.reset();
      setAdminMessage("Course material added successfully.", true);
      loadAdminContent();
      loadStudentExtras(currentUser());
    });

    section.querySelector("#ctlAdminAnnouncementForm").addEventListener("submit", async function (event) {
      event.preventDefault();
      const form = event.target;

      const { error } = await featureDb.rpc("admin_add_announcement", {
        p_admin_password_hash: adminPasswordHash(),
        p_title: form.title.value.trim(),
        p_message: form.message.value.trim(),
        p_audience: form.audience.value
      });

      if (error) return setAdminMessage(error.message || "Announcement failed.", false);
      form.reset();
      setAdminMessage("Announcement posted successfully.", true);
      loadAdminContent();
      loadAnnouncements();
    });

    if (adminPasswordHash()) showAdminContent();
  }

  function showAdminContent() {
    const login = document.getElementById("ctlAdminLoginForm");
    const content = document.getElementById("ctlAdminContent");
    if (login) login.classList.add("hidden");
    if (content) content.classList.remove("hidden");
    const dateInput = document.getElementById("ctlAttendanceDate");
    if (dateInput && !dateInput.value) dateInput.value = new Date().toISOString().slice(0, 10);
    loadAdminStudents();
    loadAdminTestimonies();
    loadAdminSubmissions();
    loadAdminContent();
  }

  async function loadAdminStudents() {
    const box = document.getElementById("ctlAdminStudents");
    if (!box || !featureDb || !adminPasswordHash()) return;

    box.innerHTML = "<p>Loading students...</p>";

    const { data, error } = await featureDb.rpc("admin_get_students", {
      p_admin_password_hash: adminPasswordHash()
    });

    if (error) {
      box.innerHTML = "<p>Could not load students. Check admin password and SQL.</p>";
      return;
    }

    const students = Array.isArray(data) ? data : [];
    adminStudentsCache = students;
    renderAdminAttendanceRows();
    if (!students.length) {
      box.innerHTML = "<p>No student registration yet.</p>";
      return;
    }

    box.innerHTML = students.map(function (student) {
      const status = String(student.approval_status || "pending").toLowerCase();
      return (
        "<div class='ctl-admin-student'>" +
          "<div>" +
            "<strong>" + escapeHtml(student.full_name) + "</strong>" +
            "<span>" + escapeHtml(student.email) + " • " + escapeHtml(student.phone || "") + "</span>" +
            "<span>" + escapeHtml(student.course_name || FEATURE_COURSES[student.course_key] || student.course_key) +
              " • " + escapeHtml(student.learning_mode || "") +
              " • " + escapeHtml(student.preferred_start || "") + "</span>" +
            "<span>Payment Ref: " + escapeHtml(student.payment_reference || "") +
              " • Proof: " + (student.proof_submitted_at ? "Submitted" : "Not submitted") + "</span>" +
            "<span>Total Fee: " + money(student.total_fee) + " • Paid: " + money(student.amount_paid) + " • Balance: " + money(student.balance) + "</span>" +
          "</div>" +
          "<div class='ctl-admin-actions'>" +
            "<span class='ctl-status-pill ctl-status-" + escapeHtml(status) + "'>" + escapeHtml(status) + "</span>" +
            "<button class='ctl-feature-btn' type='button' data-admin-action='accepted' data-email='" + escapeHtml(student.email) + "' data-course='" + escapeHtml(student.course_key) + "'>Accept</button>" +
            "<button class='ctl-feature-btn ctl-btn-danger' type='button' data-admin-action='rejected' data-email='" + escapeHtml(student.email) + "' data-course='" + escapeHtml(student.course_key) + "'>Reject</button>" +
            "<button class='ctl-feature-btn ctl-btn-secondary' type='button' data-payment-student='true' data-email='" + escapeHtml(student.email) + "' data-course='" + escapeHtml(student.course_key) + "' data-student-name='" + escapeHtml(student.full_name) + "' data-total-fee='" + escapeHtml(student.total_fee || "") + "' data-amount-paid='" + escapeHtml(student.amount_paid || "") + "'>Payment / Balance</button>" +
          "</div>" +
        "</div>"
      );
    }).join("");
  }


  function selectedTestimonyType() {
    const checked = document.querySelector("input[name='ctlTestimonyType']:checked");
    return checked ? checked.value : "text";
  }

  function driveImageUrl(url) {
    const text = String(url || "");
    const match = text.match(/drive\.google\.com\/file\/d\/([^/]+)/) || text.match(/[?&]id=([^&]+)/);
    return match && text.includes("drive.google.com")
      ? "https://drive.google.com/thumbnail?id=" + match[1] + "&sz=w1200"
      : text;
  }

  function testimonyMediaHtml(item) {
    const type = String(item.testimony_type || "text").toLowerCase();
    const url = String(item.media_url || "");
    if (!url || type === "text") return "";

    if (type === "picture") {
      return "<div class='ctl-testimony-media'><img src='" + escapeHtml(driveImageUrl(url)) + "' alt='Student picture testimony' loading='lazy'></div>";
    }

    if (type === "video") {
      const embed = youtubeEmbedUrl(url);
      if (embed) {
        return "<div class='ctl-testimony-media ctl-testimony-video'><iframe src='" + escapeHtml(embed) + "' title='Student video testimony' allowfullscreen loading='lazy'></iframe></div>";
      }
      if (/\.(mp4|webm|mov)(\?|$)/i.test(url) || url.includes("/storage/v1/object/public/ctl-testimonies/")) {
        return "<div class='ctl-testimony-media'><video src='" + escapeHtml(url) + "' controls preload='metadata'></video></div>";
      }
      return "<div class='ctl-testimony-media ctl-testimony-link'><a href='" + escapeHtml(url) + "' target='_blank' rel='noopener'>▶ Watch Video Testimony</a></div>";
    }

    return "";
  }

  async function loadMediaTestimonies() {
    const list = document.getElementById("testimonyList");
    if (!list || !featureDb) return;

    const { data, error } = await featureDb.rpc("get_testimonies_v2");
    if (error || !Array.isArray(data)) {
      if (!mediaTestimoniesLoaded && originalLoadTestimonies) {
        originalLoadTestimonies();
      }
      return;
    }

    mediaTestimoniesLoaded = true;

    if (!data.length) {
      list.innerHTML = "<article class='card testimony ctl-media-testimony'><h3>No testimonies yet</h3><p>Verified student testimonies will show here.</p><p class='note'>All Courses</p></article>";
      return;
    }

    list.innerHTML = data.map(function (item) {
      const rating = Math.max(1, Math.min(5, Number(item.rating || 5)));
      const type = String(item.testimony_type || "text").toLowerCase();
      const typeLabel = type === "picture" ? "Picture Testimony" : type === "video" ? "Video Testimony" : "Text Testimony";

      return (
        "<article class='card testimony ctl-media-testimony' data-course='" + escapeHtml(item.course_name) + "'>" +
          testimonyMediaHtml(item) +
          "<span class='ctl-testimony-type-badge'>" + escapeHtml(typeLabel) + "</span>" +
          "<div class='ctl-testimony-stars'>" + "★".repeat(rating) + "☆".repeat(5 - rating) + "</div>" +
          "<p class='ctl-testimony-description'>" + escapeHtml(item.text) + "</p>" +
          "<h3>" + escapeHtml(item.name) + "</h3>" +
          "<p class='note'>" + escapeHtml(item.course_name) + "</p>" +
        "</article>"
      );
    }).join("");

    applyTestimonyFilter();
  }

  function setTestimonyMessage(text, ok) {
    const box = document.getElementById("testimonyMessage");
    if (!box) return;
    box.textContent = text || "";
    box.style.color = ok ? "#07875f" : "#b42318";
    box.style.fontWeight = "700";
  }

  function updateTestimonyTypeUI() {
    const type = selectedTestimonyType();
    const pictureField = document.getElementById("ctlPictureTestimonyField");
    const videoField = document.getElementById("ctlVideoTestimonyField");
    const label = document.querySelector("label[for='testimonyText']");
    const textarea = document.getElementById("testimonyText");
    const button = document.querySelector("#testimonyForm button[type='submit']");

    if (pictureField) pictureField.classList.toggle("hidden", type !== "picture");
    if (videoField) videoField.classList.toggle("hidden", type !== "video");

    if (label) {
      label.textContent = type === "picture" ? "Picture Description" : type === "video" ? "Video Description" : "Your Testimony";
    }
    if (textarea) {
      textarea.placeholder = type === "picture"
        ? "Write a description for your picture testimony"
        : type === "video"
          ? "Write a description for your video testimony"
          : "Write your testimony here";
    }
    if (button) {
      button.textContent = type === "picture" ? "Submit Picture Testimony" : type === "video" ? "Submit Video Testimony" : "Submit Text Testimony";
    }
  }

  function previewTestimonyFile(input, previewId, type) {
    const preview = document.getElementById(previewId);
    if (!preview || !input.files || !input.files[0]) return;
    const url = URL.createObjectURL(input.files[0]);
    preview.innerHTML = type === "picture"
      ? "<img src='" + url + "' alt='Selected picture preview'>"
      : "<video src='" + url + "' controls></video>";
  }

  async function uploadTestimonyMedia(user, type, file) {
    const ext = (file.name.split(".").pop() || (type === "picture" ? "jpg" : "mp4")).toLowerCase().replace(/[^a-z0-9]/g, "");
    const safeEmail = String(user.email || "student").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const path = user.course_key + "/" + safeEmail + "-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext;

    const upload = await featureDb.storage
      .from("ctl-testimonies")
      .upload(path, file, { contentType: file.type, upsert: false });

    if (upload.error) throw upload.error;

    const publicUrl = featureDb.storage.from("ctl-testimonies").getPublicUrl(path);
    return publicUrl.data.publicUrl;
  }

  async function handleMediaTestimonySubmit(event) {
    const form = event.target;
    if (!form || form.id !== "testimonyForm") return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    const user = currentUser();
    if (!user || !isAccepted(user)) {
      setTestimonyMessage("Only accepted students can share testimony. Please login after admin accepts your registration.", false);
      return;
    }
    if (!featureDb) return;

    const type = selectedTestimonyType();
    const rating = Number(document.getElementById("testimonyRating").value || 5);
    const description = document.getElementById("testimonyText").value.trim();
    const button = form.querySelector("button[type='submit']");

    if (!description) {
      setTestimonyMessage("Please write your testimony description.", false);
      return;
    }

    let mediaUrl = "";
    let file = null;

    if (type === "picture") {
      file = document.getElementById("ctlTestimonyPictureFile").files[0] || null;
      mediaUrl = document.getElementById("ctlTestimonyPictureLink").value.trim();
      if (file && file.size > 10 * 1024 * 1024) {
        setTestimonyMessage("Picture is too large. Please use a picture below 10MB.", false);
        return;
      }
    }

    if (type === "video") {
      file = document.getElementById("ctlTestimonyVideoFile").files[0] || null;
      mediaUrl = document.getElementById("ctlTestimonyVideoLink").value.trim();
      if (file && file.size > 50 * 1024 * 1024) {
        setTestimonyMessage("Video is too large. Please use a video below 50MB or paste a YouTube/Facebook/TikTok link.", false);
        return;
      }
    }

    if ((type === "picture" || type === "video") && !file && !mediaUrl) {
      setTestimonyMessage(type === "picture" ? "Please upload a picture or paste picture link." : "Please upload a video or paste video link.", false);
      return;
    }

    if (button) {
      button.disabled = true;
      button.textContent = file ? "Uploading..." : "Submitting...";
    }
    setTestimonyMessage(file ? "Uploading your " + type + ", please wait..." : "Submitting testimony...", true);

    try {
      if (file) mediaUrl = await uploadTestimonyMedia(user, type, file);

      const { error } = await featureDb.rpc("submit_media_testimony", {
        p_email: user.email,
        p_course_key: user.course_key,
        p_rating: rating,
        p_text: description,
        p_testimony_type: type,
        p_media_url: mediaUrl || null
      });

      if (error) throw error;

      const updatedUser = Object.assign({}, user, { testimony_submitted: true });
      localStorage.setItem("ctl_current_user", JSON.stringify(updatedUser));

      form.reset();
      const textRadio = document.querySelector("input[name='ctlTestimonyType'][value='text']");
      if (textRadio) textRadio.checked = true;
      document.getElementById("ctlPicturePreview").innerHTML = "";
      document.getElementById("ctlVideoPreview").innerHTML = "";
      updateTestimonyTypeUI();
      setTestimonyMessage("Thank you. Your " + type + " testimony is now showing in the sliding testimonies.", true);
      loadMediaTestimonies();
      renderDashboardFeatures();
    } catch (error) {
      setTestimonyMessage((error && error.message) || "Testimony failed. Make sure the new testimony SQL has been run in Supabase.", false);
    } finally {
      if (button) button.disabled = false;
      updateTestimonyTypeUI();
    }
  }

  function upgradeTestimonyForm() {
    const form = document.getElementById("testimonyForm");
    if (!form || document.getElementById("ctlTestimonyTypeWrap")) return;

    const note = form.querySelector(".note");
    if (note) note.textContent = "Choose text, picture, or video. Your testimony will show immediately in the sliding testimonies above.";

    const wrap = document.createElement("div");
    wrap.id = "ctlTestimonyTypeWrap";
    wrap.innerHTML =
      "<p class='ctl-testimony-type-title'>Choose Testimony Type</p>" +
      "<div class='ctl-testimony-type-grid'>" +
        "<label class='ctl-testimony-type-card'>" +
          "<input type='radio' name='ctlTestimonyType' value='text' checked>" +
          "<span class='ctl-testimony-type-icon'>✍️</span>" +
          "<strong>Text Testimony</strong>" +
          "<small>Write your experience in words. Best if you want to explain what you learned.</small>" +
        "</label>" +
        "<label class='ctl-testimony-type-card'>" +
          "<input type='radio' name='ctlTestimonyType' value='picture'>" +
          "<span class='ctl-testimony-type-icon'>🖼️</span>" +
          "<strong>Picture Testimony</strong>" +
          "<small>Upload your picture or class picture, then write description under it.</small>" +
        "</label>" +
        "<label class='ctl-testimony-type-card'>" +
          "<input type='radio' name='ctlTestimonyType' value='video'>" +
          "<span class='ctl-testimony-type-icon'>🎥</span>" +
          "<strong>Video Testimony</strong>" +
          "<small>Upload a short video or paste YouTube/Facebook/TikTok link, then add description.</small>" +
        "</label>" +
      "</div>" +

      "<div id='ctlPictureTestimonyField' class='ctl-testimony-media-field hidden'>" +
        "<label for='ctlTestimonyPictureFile'>Upload Picture</label>" +
        "<input id='ctlTestimonyPictureFile' type='file' accept='image/*'>" +
        "<label for='ctlTestimonyPictureLink'>Or Paste Picture Link</label>" +
        "<input id='ctlTestimonyPictureLink' type='url' placeholder='Google Drive or picture link'>" +
        "<div id='ctlPicturePreview' class='ctl-testimony-preview'></div>" +
      "</div>" +

      "<div id='ctlVideoTestimonyField' class='ctl-testimony-media-field hidden'>" +
        "<label for='ctlTestimonyVideoFile'>Upload Video</label>" +
        "<input id='ctlTestimonyVideoFile' type='file' accept='video/*'>" +
        "<label for='ctlTestimonyVideoLink'>Or Paste Video Link</label>" +
        "<input id='ctlTestimonyVideoLink' type='url' placeholder='YouTube, Facebook, or TikTok video link'>" +
        "<div id='ctlVideoPreview' class='ctl-testimony-preview'></div>" +
      "</div>";

    const ratingLabel = form.querySelector("label[for='testimonyRating']");
    if (ratingLabel) {
      form.insertBefore(wrap, ratingLabel);
    } else {
      form.appendChild(wrap);
    }

    wrap.querySelectorAll("input[name='ctlTestimonyType']").forEach(function (radio) {
      radio.addEventListener("change", updateTestimonyTypeUI);
    });

    document.getElementById("ctlTestimonyPictureFile").addEventListener("change", function () {
      previewTestimonyFile(this, "ctlPicturePreview", "picture");
    });
    document.getElementById("ctlTestimonyVideoFile").addEventListener("change", function () {
      previewTestimonyFile(this, "ctlVideoPreview", "video");
    });

    if (!document.body.dataset.ctlMediaTestimonySubmit) {
      document.body.dataset.ctlMediaTestimonySubmit = "true";
      document.addEventListener("submit", handleMediaTestimonySubmit, true);
    }

    if (typeof window.loadTestimonies === "function" && window.loadTestimonies !== loadMediaTestimonies) {
      originalLoadTestimonies = window.loadTestimonies;
    }
    window.loadTestimonies = loadMediaTestimonies;

    updateTestimonyTypeUI();
    loadMediaTestimonies();
  }


  async function loadAdminTestimonies() {
    const box = document.getElementById("ctlAdminTestimonies");
    if (!box || !featureDb || !adminPasswordHash()) return;

    box.innerHTML = "<p>Loading testimonies...</p>";

    const { data, error } = await featureDb.rpc("admin_get_testimonies", {
      p_admin_password_hash: adminPasswordHash()
    });

    if (error) {
      box.innerHTML = "<p>Could not load testimonies. Make sure delete testimony SQL has been run in Supabase.</p>";
      return;
    }

    const testimonies = Array.isArray(data) ? data : [];
    if (!testimonies.length) {
      box.innerHTML = "<p>No testimony yet.</p>";
      return;
    }

    box.innerHTML = testimonies.map(function (item) {
      const type = String(item.testimony_type || "text").toLowerCase();
      const typeLabel = type === "picture" ? "Picture" : type === "video" ? "Video" : "Text";
      const rating = Math.max(1, Math.min(5, Number(item.rating || 5)));

      return (
        "<div class='ctl-admin-testimony'>" +
          "<div class='ctl-admin-testimony-media'>" +
            (testimonyMediaHtml(item) || "<div class='ctl-admin-text-media'>✍️</div>") +
          "</div>" +
          "<div class='ctl-admin-testimony-body'>" +
            "<strong>" + escapeHtml(item.name) + "</strong>" +
            "<span>" + escapeHtml(item.student_email || "") + "</span>" +
            "<span>" + escapeHtml(item.course_name) + " • " + escapeHtml(typeLabel) + " Testimony • " + "★".repeat(rating) + "</span>" +
            "<p>" + escapeHtml(item.text) + "</p>" +
            (item.media_url ? "<a href='" + escapeHtml(item.media_url) + "' target='_blank' rel='noopener'>Open media link</a>" : "") +
          "</div>" +
          "<div class='ctl-admin-actions'>" +
            "<span class='ctl-status-pill'>" + escapeHtml(typeLabel) + "</span>" +
            "<button class='ctl-feature-btn ctl-btn-danger' type='button' data-delete-testimony='" + escapeHtml(item.id) + "' data-student-name='" + escapeHtml(item.name) + "'>Delete Testimony</button>" +
          "</div>" +
        "</div>"
      );
    }).join("");
  }


  function exportStudentsCsv() {
    if (!adminStudentsCache.length) {
      setAdminMessage("No students to export yet. Click Refresh first.", false);
      return;
    }
    const headers = ["Full Name", "Email", "Phone", "Course", "Learning Mode", "Preferred Start", "Status", "Payment Reference", "Proof Submitted", "Total Fee", "Amount Paid", "Balance", "Registered At"];
    const rows = adminStudentsCache.map(function (s) {
      return [s.full_name, s.email, s.phone, s.course_name || FEATURE_COURSES[s.course_key] || s.course_key, s.learning_mode, s.preferred_start, s.approval_status, s.payment_reference, s.proof_submitted_at ? "Yes" : "No", s.total_fee || 0, s.amount_paid || 0, s.balance || 0, s.created_at || ""];
    });
    const csv = [headers].concat(rows).map(function (row) {
      return row.map(function (cell) { return '"' + String(cell || "").replace(/"/g, '""') + '"'; }).join(",");
    }).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "chideratechlab-students.csv";
    link.click();
    URL.revokeObjectURL(link.href);
    setAdminMessage("Student list exported successfully.", true);
  }

  function renderAdminAttendanceRows() {
    const box = document.getElementById("ctlAdminAttendance");
    if (!box) return;
    const accepted = adminStudentsCache.filter(function (s) {
      return String(s.approval_status || "").toLowerCase() === "accepted";
    });
    box.innerHTML = accepted.length ? accepted.map(function (s) {
      return "<div class='ctl-attendance-row' data-attendance-row data-email='" + escapeHtml(s.email) + "' data-course='" + escapeHtml(s.course_key) + "'>" +
        "<div><strong>" + escapeHtml(s.full_name) + "</strong><span>" + escapeHtml(s.course_name || FEATURE_COURSES[s.course_key] || s.course_key) + " • " + escapeHtml(s.learning_mode || "") + "</span></div>" +
        "<select name='attendanceStatus'><option value='present'>Present</option><option value='absent'>Absent</option><option value='late'>Late</option></select>" +
        "<select name='attendanceMode'><option>Physical</option><option>Online</option></select>" +
      "</div>";
    }).join("") : "<p>No accepted students yet for attendance.</p>";
  }

  async function saveAdminAttendance() {
    if (!featureDb) return;
    const date = document.getElementById("ctlAttendanceDate").value;
    if (!date) { setAdminMessage("Choose attendance date.", false); return; }
    const records = Array.from(document.querySelectorAll("[data-attendance-row]")).map(function (row) {
      return {
        email: row.dataset.email,
        course_key: row.dataset.course,
        status: row.querySelector("[name='attendanceStatus']").value,
        learning_mode: row.querySelector("[name='attendanceMode']").value,
        note: ""
      };
    });
    if (!records.length) { setAdminMessage("No accepted students to mark.", false); return; }
    const { error } = await featureDb.rpc("admin_save_attendance", {
      p_admin_password_hash: adminPasswordHash(),
      p_attendance_date: date,
      p_records: records
    });
    if (error) return setAdminMessage(error.message || "Attendance failed. Run the new SQL first.", false);
    setAdminMessage("Attendance saved successfully.", true);
    loadStudentExtras(currentUser());
  }

  async function loadAdminSubmissions() {
    const box = document.getElementById("ctlAdminSubmissions");
    if (!box || !featureDb || !adminPasswordHash()) return;
    box.innerHTML = "<p>Loading submissions...</p>";
    const { data, error } = await featureDb.rpc("admin_get_assignment_submissions", {
      p_admin_password_hash: adminPasswordHash()
    });
    if (error) {
      box.innerHTML = "<p>Could not load submissions. Run the new SQL first.</p>";
      return;
    }
    const rows = Array.isArray(data) ? data : [];
    box.innerHTML = rows.length ? rows.map(function (item) {
      return "<div class='ctl-admin-submission'>" +
        "<div><strong>" + escapeHtml(item.student_name) + "</strong>" +
        "<span>" + escapeHtml(item.email) + " • " + escapeHtml(item.course_name || FEATURE_COURSES[item.course_key] || item.course_key) + "</span>" +
        "<span>Assignment: " + escapeHtml(item.assignment_title) + " • Status: " + escapeHtml(String(item.status || "").replace(/_/g, " ")) +
        (item.score !== null && item.score !== undefined ? " • Score: " + escapeHtml(item.score) : "") + "</span>" +
        (item.note ? "<p>" + escapeHtml(item.note) + "</p>" : "") +
        (item.feedback ? "<p><b>Feedback:</b> " + escapeHtml(item.feedback) + "</p>" : "") +
        "<a href='" + escapeHtml(item.submission_url) + "' target='_blank' rel='noopener'>Open submitted assignment</a></div>" +
        "<div class='ctl-admin-actions'>" +
          "<button class='ctl-feature-btn' type='button' data-mark-submission='" + escapeHtml(item.id) + "' data-mark-status='passed'>Passed</button>" +
          "<button class='ctl-feature-btn ctl-btn-danger' type='button' data-mark-submission='" + escapeHtml(item.id) + "' data-mark-status='need_correction'>Need Correction</button>" +
        "</div></div>";
    }).join("") : "<p>No assignment submissions yet.</p>";
  }

  async function loadAdminContent() {
    const box = document.getElementById("ctlAdminContentList");
    if (!box || !featureDb || !adminPasswordHash()) return;
    box.innerHTML = "<p>Loading content...</p>";
    const { data, error } = await featureDb.rpc("admin_get_content", {
      p_admin_password_hash: adminPasswordHash()
    });
    if (error) {
      box.innerHTML = "<p>Could not load content. Run the new SQL first.</p>";
      return;
    }
    const content = data || {};
    const groups = [
      { key: "lessons", type: "lesson", label: "Lessons", title: function (i) { return i.title; }, desc: function (i) { return i.description || ""; }, meta: function (i) { return (FEATURE_COURSES[i.course_key] || i.course_key) + " • " + (i.module_title || ""); }, titleLabel: "Lesson title", descLabel: "Lesson description" },
      { key: "timetable", type: "timetable", label: "Timetable", title: function (i) { return i.location_or_link; }, desc: function (i) { return i.tutor_name || ""; }, meta: function (i) { return (FEATURE_COURSES[i.course_key] || i.course_key) + " • " + i.day_of_week + " " + String(i.start_time || "").slice(0, 5) + "-" + String(i.end_time || "").slice(0, 5); }, titleLabel: "Location or online link", descLabel: "Tutor name" },
      { key: "materials", type: "material", label: "Course Materials", title: function (i) { return i.title; }, desc: function (i) { return i.description || ""; }, meta: function (i) { return (FEATURE_COURSES[i.course_key] || i.course_key) + " • " + (i.material_type || "Material"); }, titleLabel: "Material title", descLabel: "Material description" },
      { key: "announcements", type: "announcement", label: "Announcements", title: function (i) { return i.title; }, desc: function (i) { return i.message || ""; }, meta: function (i) { return "Audience: " + (i.audience || "everyone"); }, titleLabel: "Announcement title", descLabel: "Announcement message" },
      { key: "quiz", type: "quiz", label: "Quiz Questions", title: function (i) { return i.question; }, desc: function (i) { return i.explanation || ""; }, meta: function (i) { return (FEATURE_COURSES[i.course_key] || i.course_key) + " • Correct: " + i.correct_option; }, titleLabel: "Quiz question", descLabel: "Explanation" },
      { key: "assignments", type: "assignment", label: "Assignments", title: function (i) { return i.title; }, desc: function (i) { return i.instructions || ""; }, meta: function (i) { return (FEATURE_COURSES[i.course_key] || i.course_key) + " • Due: " + (i.due_date || "No due date"); }, titleLabel: "Assignment title", descLabel: "Assignment instructions" }
    ];

    box.innerHTML = groups.map(function (group) {
      const items = Array.isArray(content[group.key]) ? content[group.key] : [];
      return "<div class='ctl-admin-content-group'><h4>" + escapeHtml(group.label) + " (" + items.length + ")</h4>" +
        (items.length ? items.map(function (item) {
          return "<div class='ctl-admin-content-row'><div><strong>" + escapeHtml(group.title(item)) + "</strong>" +
            "<span>" + escapeHtml(group.meta(item)) + "</span>" +
            (group.desc(item) ? "<p>" + escapeHtml(group.desc(item)) + "</p>" : "") + "</div>" +
            "<div class='ctl-admin-actions'>" +
              "<button class='ctl-feature-btn ctl-btn-secondary' type='button' data-edit-content='" + escapeHtml(item.id) + "' data-content-type='" + group.type + "' data-title='" + escapeHtml(group.title(item)) + "' data-description='" + escapeHtml(group.desc(item)) + "' data-title-label='" + escapeHtml(group.titleLabel) + "' data-description-label='" + escapeHtml(group.descLabel) + "'>Edit</button>" +
              "<button class='ctl-feature-btn ctl-btn-danger' type='button' data-delete-content='" + escapeHtml(item.id) + "' data-content-type='" + group.type + "'>Delete</button>" +
            "</div></div>";
        }).join("") : "<p>No " + escapeHtml(group.label.toLowerCase()) + " yet.</p>") +
      "</div>";
    }).join("");
  }

  function insertPublicSection(section) {
    const admin = document.getElementById("ctlAdminSection");
    const footer = document.querySelector("footer");
    if (admin && admin.parentElement) admin.parentElement.insertBefore(section, admin);
    else if (footer && footer.parentElement) footer.parentElement.insertBefore(section, footer);
    else document.body.appendChild(section);
  }

  const CURRICULUM_FALLBACK = {
    data: ["Excel and data cleaning", "SQL for data analysis", "Python for analysis", "Power BI dashboards", "Data visualization", "Final data project"],
    web: ["HTML basics", "CSS styling and layout", "JavaScript basics", "Responsive website design", "Forms and interactivity", "Final website project"],
    excel: ["Excel interface and formulas", "Formatting and tables", "Charts and dashboards", "PivotTables", "Data cleaning", "Final Excel project"],
    cyber: ["Computer and network basics", "Cyber threats and safety", "Passwords and account security", "Network security", "Ethical hacking introduction", "Final security project"],
    affiliate: ["Affiliate marketing basics", "Choosing profitable products", "Content and social media promotion", "WhatsApp marketing", "Tracking clicks and sales", "Final affiliate campaign"],
    software: ["Programming basics", "JavaScript fundamentals", "Problem solving and logic", "Building web applications", "Git and GitHub", "Final software project"]
  };

  async function loadCurriculumPreview(courseKey) {
    const box = document.getElementById("ctlCurriculumList");
    if (!box) return;
    box.innerHTML = "<p>Loading curriculum...</p>";
    let lessons = [];
    if (featureDb) {
      const result = await featureDb.rpc("get_curriculum_preview", { p_course_key: courseKey });
      if (!result.error && Array.isArray(result.data)) lessons = result.data;
    }
    if (lessons.length) {
      box.innerHTML = lessons.map(function (lesson, index) {
        return "<div class='ctl-curriculum-item'><span>" + (index + 1) + "</span><div><strong>" + escapeHtml(lesson.title) + "</strong><small>" + escapeHtml(lesson.module_title || "") + (lesson.description ? " • " + escapeHtml(lesson.description) : "") + "</small></div></div>";
      }).join("");
      return;
    }
    const outline = CURRICULUM_FALLBACK[courseKey] || [];
    box.innerHTML = outline.map(function (item, index) {
      return "<div class='ctl-curriculum-item'><span>" + (index + 1) + "</span><div><strong>" + escapeHtml(item) + "</strong><small>Part of " + escapeHtml(FEATURE_COURSES[courseKey] || "this course") + " training</small></div></div>";
    }).join("");
  }

  function addCurriculumPreview() {
    if (document.getElementById("ctlCurriculumSection")) return;
    const section = document.createElement("section");
    section.id = "ctlCurriculumSection";
    section.className = "ctl-public-section";
    section.innerHTML =
      "<div class='ctl-feature-container'>" +
        "<p class='ctl-public-label'>COURSE CURRICULUM</p>" +
        "<h2>See what you will learn before you register</h2>" +
        "<p>Choose a course to preview the lesson outline. Full videos, notes, quiz, and assignments unlock after registration and admin acceptance.</p>" +
        "<select id='ctlCurriculumCourse' class='ctl-curriculum-select'>" +
          Object.keys(FEATURE_COURSES).map(function (key) {
            return "<option value='" + key + "'>" + escapeHtml(FEATURE_COURSES[key]) + "</option>";
          }).join("") +
        "</select>" +
        "<div id='ctlCurriculumList' class='ctl-curriculum-list'></div>" +
      "</div>";
    insertPublicSection(section);
    section.querySelector("#ctlCurriculumCourse").addEventListener("change", function () {
      loadCurriculumPreview(this.value);
    });
    loadCurriculumPreview("data");
  }

  function addVerifyCertificate() {
    if (document.getElementById("ctlVerifySection")) return;
    const section = document.createElement("section");
    section.id = "ctlVerifySection";
    section.className = "ctl-public-section ctl-verify-section";
    section.innerHTML =
      "<div class='ctl-feature-container'>" +
        "<p class='ctl-public-label'>CERTIFICATE VERIFICATION</p>" +
        "<h2>Verify a ChideraTechLab certificate</h2>" +
        "<p>Enter the Certificate ID printed on the certificate.</p>" +
        "<form id='ctlVerifyForm' class='ctl-verify-form'>" +
          "<input name='certificateId' type='text' placeholder='Example: CERT-2026-WEB-1234-WEB' required>" +
          "<button class='ctl-feature-btn' type='submit'>Verify Certificate</button>" +
        "</form>" +
        "<div id='ctlVerifyResult'></div>" +
      "</div>";
    insertPublicSection(section);
    section.querySelector("#ctlVerifyForm").addEventListener("submit", async function (event) {
      event.preventDefault();
      const resultBox = document.getElementById("ctlVerifyResult");
      const certificateIdValue = event.target.certificateId.value.trim();
      resultBox.innerHTML = "<p>Checking certificate...</p>";
      const { data, error } = await featureDb.rpc("verify_certificate", {
        p_certificate_id: certificateIdValue
      });
      if (error || !data || !data.valid) {
        resultBox.innerHTML = "<div class='ctl-verify-invalid'>Certificate not found. Check the Certificate ID and try again.</div>";
        return;
      }
      resultBox.innerHTML =
        "<div class='ctl-verify-valid'><strong>Valid Certificate ✓</strong>" +
        "<span>Student: " + escapeHtml(data.student_name) + "</span>" +
        "<span>Course: " + escapeHtml(data.course_name) + "</span>" +
        "<span>Certificate ID: " + escapeHtml(data.certificate_id) + "</span>" +
        "<span>Issued: " + escapeHtml(String(data.issued_at || "").slice(0, 10)) + "</span></div>";
    });
  }

  function addGoogleMap() {
    if (document.getElementById("ctlMapSection")) return;
    const address = "68 Nwazik, Awada, Obosi, Anambra State, Nigeria";
    const section = document.createElement("section");
    section.id = "ctlMapSection";
    section.className = "ctl-public-section";
    section.innerHTML =
      "<div class='ctl-feature-container'>" +
        "<p class='ctl-public-label'>VISIT US</p>" +
        "<h2>ChideraTechLab ICT Training Centre location</h2>" +
        "<p>" + escapeHtml(address) + "</p>" +
        "<div class='ctl-map-wrap'><iframe title='ChideraTechLab Google Map' loading='lazy' src='https://www.google.com/maps?q=" + encodeURIComponent(address) + "&output=embed'></iframe></div>" +
        "<p><a class='ctl-feature-btn ctl-map-btn' href='https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(address) + "' target='_blank' rel='noopener'>Get Directions on Google Maps</a></p>" +
      "</div>";
    insertPublicSection(section);
  }

  function setMeta(name, content, property) {
    const selector = property ? "meta[property='" + name + "']" : "meta[name='" + name + "']";
    let meta = document.head.querySelector(selector);
    if (!meta) {
      meta = document.createElement("meta");
      if (property) meta.setAttribute("property", name);
      else meta.setAttribute("name", name);
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", content);
  }

  function addSeo() {
    const title = "ChideraTechLab ICT Training Centre | Data Analysis, Web Development, Excel, Cyber Security in Obosi";
    const description = "Learn Data Analysis, Web Development, Excel, Cyber Security, Affiliate Marketing, and Software Development at ChideraTechLab ICT Training Centre, 68 Nwazik, Awada, Obosi, Anambra State. Physical and online training with lessons, quiz, assignments, and certificate.";
    document.title = title;
    setMeta("description", description);
    setMeta("keywords", "ChideraTechLab, ICT training Obosi, computer training Awada, data analysis course Anambra, web development course, Excel training, cyber security course, affiliate marketing, software development");
    setMeta("robots", "index, follow");
    setMeta("og:title", title, true);
    setMeta("og:description", description, true);
    setMeta("og:type", "website", true);
    setMeta("og:url", window.location.href.split("#")[0], true);
    setMeta("twitter:card", "summary_large_image");
    setMeta("twitter:title", title);
    setMeta("twitter:description", description);

    let canonical = document.head.querySelector("link[rel='canonical']");
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = window.location.href.split("#")[0];

    if (!document.getElementById("ctlSeoJsonLd")) {
      const script = document.createElement("script");
      script.id = "ctlSeoJsonLd";
      script.type = "application/ld+json";
      script.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "EducationalOrganization",
        "name": "ChideraTechLab ICT Training Centre",
        "email": "chideratechlab93@gmail.com",
        "telephone": "+2348146180433",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "68 Nwazik, Awada",
          "addressLocality": "Obosi",
          "addressRegion": "Anambra State",
          "addressCountry": "NG"
        },
        "url": window.location.href.split("#")[0]
      });
      document.head.appendChild(script);
    }
  }

  function startRealtimeRefresh() {
    if (!featureDb) return;

    featureDb
      .channel("chideratechlab-live")
      .on("broadcast", { event: "refresh" }, function () {
        loadAnnouncements();
        loadSeatBadges();
        renderDashboardFeatures();
        loadStudentExtras(currentUser());
        if (adminPasswordHash()) {
          loadAdminStudents();
          loadAdminTestimonies();
          loadAdminSubmissions();
          loadAdminContent();
        }

        loadMediaTestimonies();
        if (window.loadDashboardStats) window.loadDashboardStats();
        if (window.refreshDashboard) window.refreshDashboard();
      })
      .subscribe();
  }

  function initFeatures() {
    if (document.body.dataset.ctlFeaturesLoaded) return;
    document.body.dataset.ctlFeaturesLoaded = "true";

    addAnnouncementBar();
    addFloatingButtons();
    addCourseSearch();
    addFaq();
    addTestimonyFilter();
    upgradeTestimonyForm();
    addForgotPasswordButton();
    addAdminPanel();
    addCurriculumPreview();
    addVerifyCertificate();
    addGoogleMap();
    addSeo();
    renderDashboardFeatures();
    loadAnnouncements();
    loadSeatBadges();
    startRealtimeRefresh();

    setInterval(function () {
      renderDashboardFeatures();

      const user = currentUser();
      const userKey = user ? String(user.email || "") + "|" + String(user.course_key || "") + "|" + approvalStatus(user) : "";
      if (userKey !== lastAnnouncementUserKey) {
        lastAnnouncementUserKey = userKey;
        loadAnnouncements();
      }
    }, 2000);

    setInterval(function () {
      loadAnnouncements();
      loadSeatBadges();
    }, 30000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initFeatures);
  } else {
    initFeatures();
  }
})();
