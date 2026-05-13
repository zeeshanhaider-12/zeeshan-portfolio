/**
 * Portfolio: motion, scroll UX (default OS cursor). Honors prefers-reduced-motion & coarse pointers.
 */

(function () {
  "use strict";

  var doc = document;
  var win = window;
  var prefersReducedMotion = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isCoarsePointer = win.matchMedia("(pointer: coarse)").matches;

  function debounce(fn, ms) {
    var t;
    return function () {
      var a = arguments;
      clearTimeout(t);
      t = setTimeout(function () {
        fn.apply(null, a);
      }, ms);
    };
  }

  /* ---------- Tech stack orbit dimensions (fallback when container cqw units fail / are zero) ---------- */
  var techVizRoot = doc.querySelector(".tech-stack-viz");
  function syncTechStackOrbits() {
    if (!techVizRoot) return;
    var w = techVizRoot.getBoundingClientRect().width;
    if (!w || w < 48) return;
    /* Match design spec: ring radii ratio 180 : 280 : 380 — scaled to fit container */
    var pad = Math.max(40, Math.round(w * 0.065));
    var rMax = Math.max(72, Math.round(w * 0.5 - pad));
    techVizRoot.style.setProperty("--ts-orbit-r1", Math.round((rMax * 180) / 380) + "px");
    techVizRoot.style.setProperty("--ts-orbit-r2", Math.round((rMax * 280) / 380) + "px");
    techVizRoot.style.setProperty("--ts-orbit-r3", rMax + "px");
    techVizRoot.style.setProperty("--ts-hub", "clamp(104px, 22vw, 128px)");
    var badgeOuter = rMax + Math.round(Math.min(70, w * 0.09));
    var fit = badgeOuter > 0 ? Math.min(1, (w * 0.5 - 10) / badgeOuter) : 1;
    techVizRoot.style.setProperty("--ts-fit-scale", fit.toFixed(4));
  }
  if (techVizRoot) {
    syncTechStackOrbits();
    win.addEventListener("resize", debounce(syncTechStackOrbits, 100), { passive: true });
    if (typeof ResizeObserver !== "undefined") {
      var techResizeObs = new ResizeObserver(syncTechStackOrbits);
      techResizeObs.observe(techVizRoot);
    }
    if (doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(syncTechStackOrbits).catch(function () {});
    }
    win.requestAnimationFrame(syncTechStackOrbits);
  }

  /* ---------- Year ---------- */
  var yearEl = doc.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Reveal delay attrs ---------- */
  doc.querySelectorAll("[data-reveal-delay]").forEach(function (el) {
    var d = el.getAttribute("data-reveal-delay");
    if (d) el.style.setProperty("--reveal-delay", d + "ms");
  });

  /* ---------- Hero boot stagger ---------- */
  var hero = doc.querySelector(".hero");
  if (hero && !prefersReducedMotion) {
    requestAnimationFrame(function () {
      hero.classList.add("is-boot");
    });
  } else if (hero) {
    hero.classList.add("is-boot");
  }

  /* ---------- Scroll-triggered reveals ---------- */
  var revealEls = doc.querySelectorAll("[data-reveal]");
  if (revealEls.length && !prefersReducedMotion) {
    var revealObs = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          obs.unobserve(entry.target);
          entry.target.classList.add("is-visible");
        });
      },
      { root: null, rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
    );
    revealEls.forEach(function (el) {
      revealObs.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ---------- Stat counters (re-run when section scrolls into view again) ---------- */
  function animateValue(el, target, duration, decimals) {
    var gen = (el._countGen = (el._countGen || 0) + 1);
    var start = performance.now();
    var from = 0;
    function frame(now) {
      if (gen !== el._countGen) return;
      var t = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - t, 3);
      var val = from + (target - from) * eased;
      el.textContent = decimals ? val.toFixed(decimals) : String(Math.round(val));
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function resetCountedElements(nodes) {
    nodes.forEach(function (el) {
      var raw = el.getAttribute("data-count");
      if (!raw) return;
      el._countGen = (el._countGen || 0) + 1;
      var decimals = raw.indexOf(".") >= 0 ? 2 : 0;
      el.textContent = decimals ? "0.00" : "0";
    });
  }

  function runStatAnimations(nodes, duration) {
    duration = duration || 1400;
    nodes.forEach(function (el) {
      var raw = el.getAttribute("data-count");
      var num = parseFloat(raw);
      if (Number.isNaN(num)) return;
      var decimals = raw.indexOf(".") >= 0 ? 2 : 0;
      animateValue(el, num, duration, decimals);
    });
  }

  var statBlocks = doc.querySelectorAll(".stat__value[data-count]");
  var aboutSection = doc.getElementById("about");
  if (statBlocks.length && aboutSection && !prefersReducedMotion) {
    var aboutStatsInView = false;
    var aboutStatObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            if (!aboutStatsInView) {
              aboutStatsInView = true;
              resetCountedElements(statBlocks);
              runStatAnimations(statBlocks, 1400);
            }
          } else {
            aboutStatsInView = false;
            resetCountedElements(statBlocks);
          }
        });
      },
      { root: null, rootMargin: "0px", threshold: 0 }
    );
    aboutStatObs.observe(aboutSection);
  } else {
    statBlocks.forEach(function (el) {
      var raw = el.getAttribute("data-count");
      if (raw) el.textContent = raw.indexOf(".") >= 0 ? parseFloat(raw).toFixed(2) : raw;
    });
  }

  /* ---------- Hero metric counters (re-run when hero scrolls into view) ---------- */
  var heroStatNums = doc.querySelectorAll(".hero-stat__num[data-count]");
  var heroSection = doc.getElementById("hero");
  function runHeroStats() {
    runStatAnimations(heroStatNums, 1650);
  }
  if (heroStatNums.length && heroSection && !prefersReducedMotion) {
    var heroStatsInView = false;
    var heroStatObs = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            if (!heroStatsInView) {
              heroStatsInView = true;
              resetCountedElements(heroStatNums);
              win.setTimeout(runHeroStats, 180);
            }
          } else {
            heroStatsInView = false;
            resetCountedElements(heroStatNums);
          }
        });
      },
      { root: null, rootMargin: "0px", threshold: 0 }
    );
    heroStatObs.observe(heroSection);
  } else if (heroStatNums.length) {
    heroStatNums.forEach(function (el) {
      var raw = el.getAttribute("data-count");
      if (raw) el.textContent = raw.indexOf(".") >= 0 ? parseFloat(raw).toFixed(2) : raw;
    });
  }

  /* ---------- Core focus ring gauges ---------- */
  var skillFocus = doc.querySelectorAll(".skill-focus");
  if (skillFocus.length && !prefersReducedMotion) {
    var focusObs = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.25 }
    );
    skillFocus.forEach(function (el) {
      focusObs.observe(el);
    });
  } else {
    skillFocus.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  /* ---------- Timeline line draw ---------- */
  var timelines = doc.querySelectorAll(".timeline");
  if (timelines.length && !prefersReducedMotion) {
    var tlObs = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-drawn");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.15 }
    );
    timelines.forEach(function (el) {
      tlObs.observe(el);
    });
  } else {
    timelines.forEach(function (el) {
      el.classList.add("is-drawn");
    });
  }

  /* ---------- Parallax (all .parallax-wrap) ---------- */
  if (!prefersReducedMotion && !isCoarsePointer) {
    doc.querySelectorAll(".parallax-wrap").forEach(function (parallaxWrap) {
      var parallaxEl = parallaxWrap.querySelector(".parallax");
      if (!parallaxEl) return;
      var depth = parseFloat(parallaxEl.getAttribute("data-depth") || "0.1");
      parallaxWrap.addEventListener(
        "mousemove",
        function (e) {
          var rect = parallaxWrap.getBoundingClientRect();
          var cx = rect.left + rect.width / 2;
          var cy = rect.top + rect.height / 2;
          var dx = (e.clientX - cx) * depth;
          var dy = (e.clientY - cy) * depth;
          parallaxEl.style.transform = "translate3d(" + dx.toFixed(2) + "px, " + dy.toFixed(2) + "px, 0)";
        },
        { passive: true }
      );
      parallaxWrap.addEventListener(
        "mouseleave",
        function () {
          parallaxEl.style.transform = "translate3d(0, 0, 0)";
        },
        { passive: true }
      );
    });
  }

  /* ---------- Card tilt ---------- */
  if (!prefersReducedMotion && !isCoarsePointer) {
    doc.querySelectorAll(".tilt-card").forEach(function (card) {
      card.addEventListener(
        "mousemove",
        function (e) {
          var rect = card.getBoundingClientRect();
          var x = e.clientX - rect.left;
          var y = e.clientY - rect.top;
          var mx = rect.width / 2;
          var my = rect.height / 2;
          var rx = ((y - my) / my) * -6;
          var ry = ((x - mx) / mx) * 6;
          card.style.transform =
            "perspective(900px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) translateZ(0)";
        },
        { passive: true }
      );
      card.addEventListener(
        "mouseleave",
        function () {
          card.style.transform = "";
        },
        { passive: true }
      );
    });
  }

  /* ---------- Cursor spotlight on .interactive-card ---------- */
  if (!prefersReducedMotion) {
    doc.querySelectorAll(".interactive-card").forEach(function (el) {
      el.addEventListener(
        "mousemove",
        function (e) {
          var r = el.getBoundingClientRect();
          var w = r.width || 1;
          var h = r.height || 1;
          var sx = (e.clientX - r.left) / w;
          var sy = (e.clientY - r.top) / h;
          el.style.setProperty("--sx", Math.max(0, Math.min(1, sx)).toFixed(4));
          el.style.setProperty("--sy", Math.max(0, Math.min(1, sy)).toFixed(4));
        },
        { passive: true }
      );
      el.addEventListener(
        "mouseleave",
        function () {
          el.style.removeProperty("--sx");
          el.style.removeProperty("--sy");
        },
        { passive: true }
      );
    });
  }

  /* ---------- Mobile navigation ---------- */
  var navToggle = doc.getElementById("navToggle");
  var navMenu = doc.getElementById("navMenu");
  if (navToggle && navMenu) {
    navToggle.addEventListener("click", function () {
      var open = navMenu.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    navMenu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        navMenu.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.setAttribute("aria-label", "Open menu");
      });
    });
    doc.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !navMenu.classList.contains("is-open")) return;
      navMenu.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.setAttribute("aria-label", "Open menu");
      navToggle.focus();
    });
  }

  /* ---------- Magnetic buttons ---------- */
  var magnetics = doc.querySelectorAll(".magnetic");
  if (magnetics.length && !prefersReducedMotion && !isCoarsePointer) {
    magnetics.forEach(function (el) {
      el.addEventListener(
        "mousemove",
        function (e) {
          var rect = el.getBoundingClientRect();
          var x = e.clientX - rect.left - rect.width / 2;
          var y = e.clientY - rect.top - rect.height / 2;
          var mx = Math.max(-12, Math.min(12, x * 0.15));
          var my = Math.max(-12, Math.min(12, y * 0.15));
          el.style.transform = "translate3d(" + mx + "px, " + my + "px, 0)";
        },
        { passive: true }
      );
      el.addEventListener(
        "mouseleave",
        function () {
          el.style.transform = "";
        },
        { passive: true }
      );
    });
  }

  /* ---------- Scroll progress ---------- */
  var scrollBar = doc.getElementById("scrollProgressBar");
  function updateScrollProgress() {
    if (!scrollBar) return;
    var docEl = doc.documentElement;
    var h = docEl.scrollHeight - win.innerHeight;
    var p = h <= 0 ? 100 : Math.min(100, Math.max(0, (docEl.scrollTop / h) * 100));
    scrollBar.style.setProperty("--scroll-pct", p + "%");
    scrollBar.setAttribute("aria-valuenow", String(Math.round(p)));
  }
  win.addEventListener("scroll", updateScrollProgress, { passive: true });
  updateScrollProgress();

  /* ---------- Header on scroll ---------- */
  var headerEl = doc.querySelector(".site-header");
  function updateHeader() {
    if (!headerEl) return;
    headerEl.classList.toggle("is-scrolled", win.scrollY > 40);
  }
  win.addEventListener("scroll", debounce(updateHeader, 16), { passive: true });
  updateHeader();

  /* ---------- Nav active section ---------- */
  var navLinks = doc.querySelectorAll(".nav__menu a[href^='#']");
  var sectionIds = [
    "hero",
    "about",
    "tech-stack",
    "skills",
    "experience",
    "projects",
    "education",
    "awards",
    "volunteering",
    "contact",
  ];
  var sections = sectionIds
    .map(function (id) {
      return doc.getElementById(id);
    })
    .filter(Boolean);

  function setActiveNav() {
    if (!navLinks.length) return;
    var fromTop = win.scrollY + 110;
    var activeId = "hero";
    for (var i = sections.length - 1; i >= 0; i--) {
      if (sections[i].offsetTop <= fromTop) {
        activeId = sections[i].id;
        break;
      }
    }
    navLinks.forEach(function (a) {
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) !== "#") return;
      a.classList.toggle("is-active", href === "#" + activeId);
    });
  }
  win.addEventListener("scroll", debounce(setActiveNav, 48), { passive: true });
  setActiveNav();

  /* ---------- Back to top (floating control + any link to #top) ---------- */
  function scrollPageToTop() {
    win.scrollTo({
      top: 0,
      left: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }

  var backTop = doc.getElementById("backTop");
  function toggleBackTop() {
    if (!backTop) return;
    backTop.classList.toggle("is-visible", win.scrollY > 520);
  }
  win.addEventListener("scroll", toggleBackTop, { passive: true });
  toggleBackTop();

  doc.querySelectorAll('a[href="#top"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      scrollPageToTop();
    });
  });

  /* ---------- Floating particles ---------- */
  var pCanvas = doc.getElementById("particlesCanvas");
  if (pCanvas && !prefersReducedMotion) {
    var pctx = pCanvas.getContext("2d");
    var particles = [];
    function resizeParticles() {
      pCanvas.width = win.innerWidth;
      pCanvas.height = win.innerHeight;
      particles = [];
      var n = Math.min(55, Math.floor((win.innerWidth * win.innerHeight) / 28000));
      for (var i = 0; i < n; i++) {
        particles.push({
          x: Math.random() * pCanvas.width,
          y: Math.random() * pCanvas.height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          r: Math.random() * 2 + 0.5,
          a: Math.random() * 0.35 + 0.15,
        });
      }
    }
    resizeParticles();
    win.addEventListener("resize", debounce(resizeParticles, 200), { passive: true });

    function particleLoop() {
      pctx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      particles.forEach(function (p) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > pCanvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > pCanvas.height) p.vy *= -1;
        p.a += (Math.random() - 0.5) * 0.02;
        p.a = Math.max(0.08, Math.min(0.45, p.a));
        pctx.beginPath();
        pctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        pctx.fillStyle = "rgba(0, 242, 255, " + p.a + ")";
        pctx.fill();
      });
      requestAnimationFrame(particleLoop);
    }
    particleLoop();
  }

  /* ---------- Character stagger ---------- */
  if (!prefersReducedMotion) {
    doc.querySelectorAll(".js-split-chars").forEach(function (wrap) {
      var text = wrap.textContent;
      wrap.textContent = "";
      text.split("").forEach(function (ch, i) {
        var s = doc.createElement("span");
        s.className = "hero__char";
        s.textContent = ch;
        s.style.animationDelay = 0.06 * i + "s";
        wrap.appendChild(s);
      });
    });
  }

  /* ---------- Hero typewriters (edit phrase arrays below) ---------- */
  /** Suffix only — leading "I" is static in HTML (.hero-typewriter-prefix); gap separates it from this text */
  var HERO_TYPEWRITER_PHRASES = [
    "develop your ideas 💡",
    "develop websites & dashboards 🌐",
    "build APIs & backends ⚙️",
    "ship mobile-ready apps 📱",
    "engineer reliable software 💻",
  ];

  /** Eyebrow — only this line (no rotation to other titles) */
  var HERO_EYEBROW_PHRASES = ["Software Engineer"];

  /**
   * @param {HTMLElement} el
   * @param {string[]} phrases
   * @param {number} [startDelay]
   */
  function runHeroTypewriterCycle(el, phrases, startDelay) {
    if (!el || !phrases.length) return;
    startDelay = startDelay == null ? 360 : startDelay;
    if (prefersReducedMotion) {
      el.textContent = phrases[0];
      return;
    }
    el.textContent = "";
    var phraseIdx = 0;
    var charIdx = 0;

    function typeSpeed() {
      return 30 + Math.floor(Math.random() * 22);
    }

    function deleteSpeed() {
      return 12 + Math.floor(Math.random() * 10);
    }

    function pauseAfterFull() {
      return 650 + Math.floor(Math.random() * 280);
    }

    function pauseBetweenPhrases() {
      return 140 + Math.floor(Math.random() * 100);
    }

    function stepType() {
      var full = phrases[phraseIdx];
      if (charIdx < full.length) {
        charIdx++;
        el.textContent = full.slice(0, charIdx);
        win.setTimeout(stepType, typeSpeed());
      } else if (phrases.length <= 1) {
        /* Single phrase: hold — no delete/retype loop */
        return;
      } else {
        win.setTimeout(stepDelete, pauseAfterFull());
      }
    }

    function stepDelete() {
      var full = phrases[phraseIdx];
      if (charIdx > 0) {
        charIdx--;
        el.textContent = full.slice(0, charIdx);
        win.setTimeout(stepDelete, deleteSpeed());
      } else {
        phraseIdx = (phraseIdx + 1) % phrases.length;
        win.setTimeout(stepType, pauseBetweenPhrases());
      }
    }

    win.setTimeout(stepType, startDelay);
  }

  runHeroTypewriterCycle(doc.getElementById("heroEyebrowTypewriter"), HERO_EYEBROW_PHRASES, 120);
  runHeroTypewriterCycle(doc.getElementById("heroTypewriter"), HERO_TYPEWRITER_PHRASES, 360);

  /* ---------- Button ripple ---------- */
  doc.addEventListener(
    "click",
    function (e) {
      var btn = e.target.closest(".btn");
      if (!btn || prefersReducedMotion) return;
      var ripple = doc.createElement("span");
      ripple.className = "btn__ripple";
      var rect = btn.getBoundingClientRect();
      var size = Math.max(rect.width, rect.height) * 1.2;
      ripple.style.width = ripple.style.height = size + "px";
      ripple.style.left = e.clientX - rect.left - size / 2 + "px";
      ripple.style.top = e.clientY - rect.top - size / 2 + "px";
      btn.style.position = "relative";
      btn.style.overflow = "hidden";
      btn.appendChild(ripple);
      win.setTimeout(function () {
        ripple.remove();
      }, 700);
    },
    true
  );

  /* ---------- Contact form ---------- */
  var form = doc.getElementById("contactForm");
  if (form) {
    var nameInput = doc.getElementById("name");
    var emailInput = doc.getElementById("email");
    var messageInput = doc.getElementById("message");
    var nameErr = doc.getElementById("nameError");
    var emailErr = doc.getElementById("emailError");
    var msgErr = doc.getElementById("messageError");
    var statusEl = doc.getElementById("formStatus");

    function validate() {
      var ok = true;
      nameErr.textContent = "";
      emailErr.textContent = "";
      msgErr.textContent = "";
      if (!nameInput.value.trim()) {
        nameErr.textContent = "Please enter your name.";
        ok = false;
      }
      var em = emailInput.value.trim();
      if (!em) {
        emailErr.textContent = "Please enter your email.";
        ok = false;
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) {
        emailErr.textContent = "Please enter a valid email address.";
        ok = false;
      }
      if (!messageInput.value.trim()) {
        msgErr.textContent = "Please enter a message.";
        ok = false;
      }
      return ok;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      statusEl.textContent = "";
      if (!validate()) return;
      var subject = encodeURIComponent("Portfolio contact from " + nameInput.value.trim());
      var bodyText = encodeURIComponent(
        "Name: " +
          nameInput.value.trim() +
          "\nEmail: " +
          emailInput.value.trim() +
          "\n\n" +
          messageInput.value.trim()
      );
      win.location.href =
        "mailto:rajazeeshanhaider2@gmail.com?subject=" + subject + "&body=" + bodyText;
      statusEl.textContent =
        "Your mail client should open. If nothing happens, email rajazeeshanhaider2@gmail.com directly.";
    });
  }

  /* ---------- Tech stack orbit (hover lines + detail dialog) ---------- */
  var techRotate = doc.querySelector(".tech-stack-viz__rotate");
  var techDetailDialog = doc.getElementById("techDetailDialog");
  var techDetailTitle = doc.getElementById("techDetailTitle");
  var techDetailLevel = doc.getElementById("techDetailLevel");
  var techDetailBody = doc.getElementById("techDetailBody");
  var techDetailClose = doc.getElementById("techDetailClose");

  function setTechLineHover(id) {
    if (!techRotate) return;
    if (id) techRotate.setAttribute("data-hover", id);
    else techRotate.removeAttribute("data-hover");
  }

  doc.querySelectorAll(".tech-stack-badge").forEach(function (btn) {
    function onEnter() {
      setTechLineHover(btn.getAttribute("data-tech") || "");
    }
    function onLeave() {
      setTechLineHover("");
    }
    btn.addEventListener("mouseenter", onEnter);
    btn.addEventListener("mouseleave", onLeave);
    btn.addEventListener("focus", onEnter);
    btn.addEventListener("blur", onLeave);

    btn.addEventListener("click", function () {
      if (!techDetailDialog || !techDetailTitle) return;
      techDetailTitle.textContent = btn.getAttribute("data-tech-name") || "";
      if (techDetailLevel) techDetailLevel.textContent = btn.getAttribute("data-tech-level") || "";
      if (techDetailBody) techDetailBody.textContent = btn.getAttribute("data-tech-detail") || "";
      doc.querySelectorAll(".tech-stack-badge.is-active").forEach(function (b) {
        b.classList.remove("is-active");
      });
      btn.classList.add("is-active");
      if (typeof techDetailDialog.showModal === "function") {
        techDetailDialog.showModal();
      }
    });
  });

  if (techDetailClose && techDetailDialog) {
    techDetailClose.addEventListener("click", function () {
      techDetailDialog.close();
    });
  }
  if (techDetailDialog) {
    techDetailDialog.addEventListener("close", function () {
      doc.querySelectorAll(".tech-stack-badge.is-active").forEach(function (b) {
        b.classList.remove("is-active");
      });
      setTechLineHover("");
    });
  }
})();
