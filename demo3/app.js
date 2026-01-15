// app.js
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Smooth scroll for in-page anchors
  const smoothScrollTo = (hash) => {
    const el = document.querySelector(hash);
    if (!el) return;
    el.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
  };

  $$('a[href^="#"]').forEach(a => {
    a.addEventListener("click", (e) => {
      const href = a.getAttribute("href");
      if (!href || href === "#") return;
      e.preventDefault();
      history.pushState(null, "", href);
      smoothScrollTo(href);
    });
  });

  // Mobile menu
  const header = $("#siteHeader");
  const mobileToggle = $("#mobileToggle");

  mobileToggle?.addEventListener("click", () => {
    const open = header.getAttribute("data-open") === "true";
    header.setAttribute("data-open", String(!open));
    mobileToggle.setAttribute("aria-expanded", String(!open));
  });

  $("#mobilePanel")?.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    header.setAttribute("data-open", "false");
    mobileToggle?.setAttribute("aria-expanded", "false");
  });

  // Active nav highlighting
  const navLinks = $$("#navList .navlink");
  const sectionEls = ["#tavoite", "#miten", "#saannot", "#tulokset", "#ukk", "#yhteys"]
    .map(id => document.querySelector(id))
    .filter(Boolean);

  const setActive = (id) => {
    navLinks.forEach(a => {
      const isActive = a.getAttribute("href") === id;
      a.setAttribute("aria-current", isActive ? "true" : "false");
    });
  };

  if ("IntersectionObserver" in window && sectionEls.length) {
    const navObs = new IntersectionObserver((entries) => {
      const visible = entries
        .filter(e => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible?.target?.id) setActive("#" + visible.target.id);
    }, { threshold: [0.25, 0.4, 0.6], rootMargin: "-20% 0px -70% 0px" });

    sectionEls.forEach(s => navObs.observe(s));
    setActive("#tavoite");
  }

  // Modal login
  const modal = $("#loginModal");
  const closeModalBtn = $("#closeModal");
  const cancelLoginBtn = $("#cancelLogin");
  const loginForm = $("#loginForm");
  const loginError = $("#loginError");
  const loginSuccess = $("#loginSuccess");
  let lastFocused = null;

  const openModal = () => {
    lastFocused = document.activeElement;
    modal?.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    loginError.style.display = "none";
    loginSuccess.style.display = "none";
    loginForm.reset();

    modal.querySelector("input")?.focus();
  };

  const closeModal = () => {
    modal?.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    lastFocused?.focus?.();
  };

  $$("[data-open-login]").forEach(btn => btn.addEventListener("click", openModal));
  closeModalBtn?.addEventListener("click", closeModal);
  cancelLoginBtn?.addEventListener("click", closeModal);

  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (!modal || modal.getAttribute("aria-hidden") !== "false") return;

    if (e.key === "Escape") closeModal();

    // Focus trap
    if (e.key === "Tab") {
      const focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', modal)
        .filter(el => !el.hasAttribute("disabled"));
      if (!focusables.length) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];

      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  loginForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    loginError.style.display = "none";
    loginSuccess.style.display = "none";

    const data = new FormData(loginForm);
    const team = String(data.get("team") || "").trim();
    const password = String(data.get("password") || "").trim();

    if (team.length < 4 || password.length < 4) {
      loginError.textContent = "Täytä joukkuekoodi ja salasana (vähintään 4 merkkiä).";
      loginError.style.display = "block";
      return;
    }

    loginSuccess.textContent = "Demo: kirjautuminen onnistui (ei oikeaa autentikointia). Tuotannossa ohjaus /Account/Login.";
    loginSuccess.style.display = "block";

    setTimeout(closeModal, 1200);
  });

  // Results table (demo data + sorting)
  const demoRows = [
    { team: "Kevätkipinä", points: 42, target: "12/14", updated: "2026-01-14 09:12" },
    { team: "Askelvoima", points: 39, target: "10/12", updated: "2026-01-13 18:40" },
    { team: "Hyvä Fiilis", points: 44, target: "14/16", updated: "2026-01-14 07:55" },
    { team: "Sisu Sprint", points: 33, target: "8/11", updated: "2026-01-12 16:05" },
    { team: "Liike & Ilo", points: 36, target: "9/13", updated: "2026-01-13 11:27" }
  ];

  const tbody = $("#resultsBody");
  const leaderBadge = $("#leaderBadge");
  let sortState = { key: null, dir: "desc" };

  const parseDate = (s) => {
    const [d, t] = s.split(" ");
    const [Y, M, D] = d.split("-").map(Number);
    const [h, m] = t.split(":").map(Number);
    return new Date(Y, (M - 1), D, h, m, 0, 0).getTime();
  };

  const escapeHtml = (str) => String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

  const renderTable = (rows) => {
    tbody.innerHTML = rows.map(r => `
      <tr>
        <td>${escapeHtml(r.team)} ${r.__leader ? '<span style="margin-left:10px;">⭐</span>' : ""}</td>
        <td><strong>${r.points}</strong></td>
        <td>${escapeHtml(r.target)}</td>
        <td>${escapeHtml(r.updated)}</td>
      </tr>
    `).join("");

    const leader = rows.slice().sort((a, b) => b.points - a.points)[0];
    leaderBadge.textContent = `🏆 Johtaa: ${leader.team}`;
  };

  const applyLeaderFlag = (rows) => {
    const max = Math.max(...rows.map(r => r.points));
    return rows.map(r => ({ ...r, __leader: r.points === max }));
  };

  const sortRows = (key) => {
    const dir = (sortState.key === key && sortState.dir === "desc") ? "asc" : "desc";
    sortState = { key, dir };

    const sorted = demoRows.slice().sort((a, b) => {
      let av, bv;
      if (key === "points") { av = a.points; bv = b.points; }
      else if (key === "updated") { av = parseDate(a.updated); bv = parseDate(b.updated); }
      else { av = a.team.localeCompare(b.team, "fi"); bv = 0; }

      const cmp = (av > bv) ? 1 : (av < bv ? -1 : 0);
      return dir === "asc" ? cmp : -cmp;
    });

    $$("th[data-sort]").forEach(th => th.setAttribute("aria-sort", "none"));
    const th = $(`th[data-sort="${key}"]`);
    if (th) th.setAttribute("aria-sort", dir === "asc" ? "ascending" : "descending");

    renderTable(applyLeaderFlag(sorted));
  };

  // init table default sort by points
  sortRows("points");

  $$("th.sortable").forEach(th => {
    th.setAttribute("tabindex", "0");
    th.setAttribute("role", "button");
    th.setAttribute("aria-label", th.textContent.trim() + " (lajittele)");

    th.addEventListener("click", () => sortRows(th.getAttribute("data-sort")));
    th.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        sortRows(th.getAttribute("data-sort"));
      }
    });
  });

  // KPI count-up
  const kpiEls = $$("[data-kpi]");
  const countUp = (el) => {
    const valEl = el.querySelector("[data-count-to]");
    if (!valEl || valEl.dataset.done === "true") return;

    const to = Number(valEl.getAttribute("data-count-to"));
    const decimals = Number(valEl.getAttribute("data-decimals") || "0");
    const prefix = valEl.getAttribute("data-prefix") || "";
    const suffix = valEl.getAttribute("data-suffix") || "";
    const duration = prefersReducedMotion ? 1 : 900;

    const start = performance.now();
    const from = 0;

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = from + (to - from) * eased;
      valEl.textContent = `${prefix}${current.toFixed(decimals)}${suffix}`;
      if (t < 1) requestAnimationFrame(tick);
      else {
        valEl.textContent = `${prefix}${to.toFixed(decimals)}${suffix}`;
        valEl.dataset.done = "true";
      }
    };
    requestAnimationFrame(tick);
  };

  if ("IntersectionObserver" in window) {
    const kpiObs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) countUp(entry.target);
      });
    }, { threshold: 0.35 });
    kpiEls.forEach(el => kpiObs.observe(el));
  } else {
    kpiEls.forEach(countUp);
  }
})();
