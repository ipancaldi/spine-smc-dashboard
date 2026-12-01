/* Prototype shell: hash routing, header, theme, and every interaction the real pages have. */
(function () {
  const D = DATA, html = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
                  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

  const ROUTES = {
    status: ["status"], stats: ["stats"], smc: ["smc"], display: ["lcd", null],
    "display-live": ["lcd", "live"], "display-panels": ["lcd", "panels"],
    login: ["login"], signup: ["signup"], about: ["about"], help: ["help"],
  };

  /* ── Theme (html.light, as base.html sets from the smc_ui_theme cookie) ── */
  function setTheme(t) { html.classList.toggle("light", t === "light"); store.set("smc_ui_theme", t); requestAnimationFrame(() => LCD.fit(document)); }
  setTheme(store.get("smc_ui_theme") || "dark");
  $("#themebtn").onclick = () => setTheme(html.classList.contains("light") ? "dark" : "light");

  /* ── Signed-in state ── */
  function setAuth(on) { html.classList.toggle("signed-in", on); store.set("smc_proto_auth", on ? "1" : "0"); header(); }
  html.classList.toggle("signed-in", store.get("smc_proto_auth") !== "0");

  /* ── Header (base.html) ── */
  function header() {
    const auth = html.classList.contains("signed-in");
    $("#who-name").textContent = D.identity.name;
    $("#who-ip").textContent = D.identity.ip;
    $("#who-as").innerHTML = auth ? `<span class="as">as</span> ${D.identity.user}` : '<span class="as">not signed in</span>';
    $("#who-menu").innerHTML = (auth ? '<a href="#signup">Sign Up</a><hr><a href="#about">About</a><a href="#help">Help</a><a href="#" data-logout>Log Out</a>'
                                     : '<a href="#login">Log In</a><a href="#signup">Sign Up</a><hr><a href="#about">About</a><a href="#help">Help</a>');
    const tone = { bad: "dang", absent: "off", warn: "warn", ok: "ok" };
    $("#comms").innerHTML = D.comms.map(l => `
      <details class="c ${l.state}" data-term="${l.key}">
        <summary>${UI.status(l.name, tone[l.state], l.detail)}<svg class="cv" viewBox="0 0 7 7" fill="none" aria-hidden="true"><path d="M1 2.2 3.5 4.7 6 2.2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg></summary>
        <div class="menu">${l.rows.map(([k, v, bad]) => `<a class="cr" href="#${l.key === "bmc" ? "stats" : "status"}"><span class="k">${k}</span><span class="v${bad ? " bad" : ""}">${v}</span><span class="ar">&#8250;</span></a>`).join("")}
          <hr><a href="#smc" data-openlog>System log<span class="ar">&#8250;</span></a></div>
      </details>`).join("");
  }

  /* ── Router ── */
  function route() {
    const key = (location.hash || "#status").slice(1);
    const [page, section] = ROUTES[key] || ROUTES.status;
    const main = $("main");
    main.id = "page-" + page;
    $("#view").innerHTML = page === "lcd" ? PAGES.lcd(section) : PAGES[page]();
    $$("#navlist a").forEach(a => {
      a.classList.toggle("active", a.dataset.page === page);
      if (a.classList.contains("sub")) a.classList.toggle("on", page === "lcd" && a.dataset.section === section);
    });
    $$("details[open]").forEach(d => d.open = false);
    document.title = ({ lcd: "DISPLAY", smc: "SMC" }[page] || page[0].toUpperCase() + page.slice(1)) + " - Remote Manager";
    icons();
    after(page);
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  // Every card title and panel name gets its icon, as the server's templates do with the v2/_icons.html macros.
  function icons() {
    $$(".card-title").forEach(t => { if (!t.querySelector(".ico")) t.insertAdjacentHTML("afterbegin", ICONS.forTitle(t.textContent.trim())); });
    $$(".lm-id").forEach(t => { if (!t.querySelector(".ico")) t.insertAdjacentHTML("afterbegin", ICONS.forPanel(t.textContent.trim())); });
  }

  function after(page) {
    LCD.fit(document);
    if (page === "stats") spark();
    if (page === "lcd") glass();
  }
  window.addEventListener("resize", () => LCD.fit(document));

  /* ── Menus: one <details> open at a time, close on outside click ── */
  document.addEventListener("click", e => {
    $$("header details[open]").forEach(d => { if (!d.contains(e.target) || e.target.closest(".menu a")) d.open = false; });
  });
  document.addEventListener("toggle", e => {
    if (e.target.open && e.target.closest("header")) $$("header details[open]").forEach(d => d !== e.target && (d.open = false));
  }, true);

  /* ── Toast and flash ── */
  let toastT;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600);
  }

  /* ── Confirm modal (stats.html / smc.html scrims) ── */
  const CONFIRMS = {
    netpower: () => ({ title: `${D.networkPower ? "Stop" : "Start"} network-wide aggregation`,
      q: `This is not a local setting: it ${D.networkPower ? "stops" : "starts"} aggregation polling against every compatible SMC on this network.`,
      ok: D.networkPower ? "Disable" : "Enable", run: () => { D.networkPower = !D.networkPower; route(); toast(`Network Power ${D.networkPower ? "enabled" : "disabled"}`); } }),
    blinkall: () => ({ title: "Blink every server", q: `Flashes the identify LED on all ${D.peers.rows.length} servers on this network for 60 seconds.`, ok: "Blink all",
      run: () => toast("Identify sent to 6 servers") }),
    "reboot-save": () => ({ title: "Save and reboot", q: "Saving a static address reboots the SMC. The web UI is unreachable for about a minute.",
      warn: "<b>The host keeps running.</b> Only the SMC restarts.", ok: "Save and reboot", run: () => toast("SMC rebooting (mock)") }),
    "reboot-mode": () => ({ title: `Switch to ${D.smc.mode === "dhcp" ? "a static address" : "DHCP"}`, q: "Changing addressing mode reboots the SMC.",
      warn: "<b>Check the address first.</b> A wrong static address leaves the SMC reachable only from the front panel.", ok: "Switch and reboot",
      run: () => { D.smc.mode = D.smc.mode === "dhcp" ? "static" : "dhcp"; route(); toast("Mode switched (mock)"); } }),
    reset: () => ({ title: "Reset to defaults", q: "Clears the management address, gateway and LED settings, then reboots.", ok: "Reset", run: () => toast("Defaults restored (mock)") }),
  };
  function confirm(key) {
    const c = CONFIRMS[key](); const s = $("#scrim");
    $("#m-title").textContent = c.title; $("#m-q").textContent = c.q;
    const w = $("#m-warn"); w.hidden = !c.warn; w.innerHTML = c.warn || "";
    $("#m-ok").textContent = c.ok; $("#m-ok").onclick = () => { close(); c.run(); };
    html.classList.add("confirming"); $("#m-ok").focus();
  }
  function close() { html.classList.remove("confirming"); }
  $("#scrim").addEventListener("click", e => { if (e.target.id === "scrim" || e.target.closest("[data-close]")) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });

  /* ── Delegated clicks ── */
  document.addEventListener("click", e => {
    const t = e.target.closest("button, a"); if (!t) return;
    if (t.matches("[data-logout]")) { e.preventDefault(); setAuth(false); toast("Logged out"); route(); }
    else if (t.dataset.toast) { e.preventDefault(); toast(t.dataset.toast); }
    else if (t.dataset.confirm) confirm(t.dataset.confirm);
    else if (t.matches("[data-blink]")) { t.disabled = true; t.textContent = "Blinking… 60 s"; toast("Identify LED on for 60 s"); setTimeout(() => { t.disabled = false; t.textContent = "Blink This Server"; }, 4000); }
    else if (t.matches("[data-creds]")) { const c = $("#bmcCreds"); c.hidden = !c.hidden; t.textContent = c.hidden ? "Show Credentials" : "Hide Credentials"; }
    else if (t.matches("[data-viewlog]")) showLog();
    else if (t.matches("[data-openlog]")) { e.preventDefault(); location.hash = "#smc"; setTimeout(showLog, 0); }
    else if (t.matches("[data-screensaver]")) startSaver();
    else if (t.dataset.move) movePanel(t.closest(".lcard").dataset.id, +t.dataset.move);
    else if (t.dataset.panelOn) setPanelOn(t.dataset.panelOn, t.dataset.value === "true");
  });

  document.addEventListener("change", e => {
    if (e.target.matches("[data-resize]")) {
      const p = D.panels.find(x => x.id === e.target.closest(".lcard").dataset.id); p.pu = +e.target.value;
      route(); toast(`${p.id} is now ${p.pu} pu (${p.pu * LCD.PU_W} px)`);
    }
    if (e.target.id === "ledcolour") $("#ledhex").value = PAGES.hexToRgb(e.target.value);
    if (e.target.id === "logsel") showLog();
  });
  document.addEventListener("input", e => { if (e.target.id === "logfilter") showLog(); });

  document.addEventListener("submit", e => {
    e.preventDefault();
    if (e.target.id === "loginform") { setAuth(true); toast(`Signed in as ${D.identity.user}`); location.hash = "#status"; }
    if (e.target.id === "signupform") { toast("Account created — log in to continue"); location.hash = "#login"; }
  });

  /* ── Panel store actions (POST /api/lcd/display/layout and /panel) ── */
  function movePanel(id, dir) {
    const i = D.panels.findIndex(p => p.id === id), j = i + dir;
    if (j < 0 || j >= D.panels.length || D.panels[j].pinned) return;
    [D.panels[i], D.panels[j]] = [D.panels[j], D.panels[i]];
    route(); toast(`Moved ${id} ${dir < 0 ? "left" : "right"}`);
  }
  function setPanelOn(id, on) {
    const p = D.panels.find(x => x.id === id); if (p.on === on) return;
    p.on = on; route(); toast(`${id} ${on ? "is on the glass" : "taken off the glass"}`);
  }

  /* ── Logs ── */
  function showLog() {
    const pre = $("#logtext"); if (!pre) return;
    const lines = D.logs[$("#logsel").value] || [];
    const f = ($("#logfilter").value || "").toLowerCase();
    const shown = f ? lines.filter(l => l.toLowerCase().includes(f)) : lines;
    pre.hidden = false; pre.textContent = shown.join("\n") || "No lines match.";
    $("#logcount").textContent = f ? `${shown.length} of ${lines.length} lines` : `${lines.length} lines`;
  }

  /* ── Hold-to-confirm power buttons (ui.hold_button, data-action-hold-ms) ── */
  const HOLD_MS = +document.body.dataset.actionHoldMs || 1200;
  document.addEventListener("pointerdown", e => {
    const b = e.target.closest("[data-hold]"); if (!b || b.disabled) return;
    const t0 = performance.now(); let raf;
    const step = now => {
      const f = Math.min(1, (now - t0) / HOLD_MS); b.style.setProperty("--held", (f * 100).toFixed(1) + "%");
      if (f < 1) raf = requestAnimationFrame(step); else done();
    };
    const stop = () => { cancelAnimationFrame(raf); b.style.removeProperty("--held"); off(); };
    const done = () => { off(); b.style.removeProperty("--held"); power(b.dataset.action.split(":")[1]); };
    const off = () => { removeEventListener("pointerup", stop); removeEventListener("pointercancel", stop); b.removeEventListener("pointerleave", stop); };
    addEventListener("pointerup", stop); addEventListener("pointercancel", stop); b.addEventListener("pointerleave", stop);
    raf = requestAnimationFrame(step);
  });
  /* Host power. While the host powers down, the cards that report from it fade to grey over the same few seconds; they
     stay grey while it is off, and come back as it starts. A power cycle greys them and brings them back. */
  function hostLook(state) {
    html.classList.toggle("host-going", state === "stopping" || state === "restarting");
    html.classList.toggle("host-off", state === "down");
  }
  function power(verb) {
    const next = { on: ["starting", "up"], off: ["stopping", "down"], cycle: ["restarting", "up"] }[verb];
    D.host.state = next[0]; hostLook(D.host.state); route(); toast(`Host power ${verb} sent over IPMI`);
    setTimeout(() => {
      D.host.state = next[1]; D.host.polled = "now"; hostLook(D.host.state);
      if (location.hash === "#status" || !location.hash) route();
    }, 3000);
  }
  hostLook(D.host.state);

  /* ── Stats sparkline ── */
  const hist = { in: [], out: [] };
  for (let i = 0; i < 60; i++) { const v = 405 + Math.sin(i / 5) * 9 + Math.random() * 6; hist.in.push(v); hist.out.push(v * 0.937); }
  function spark() {
    const draw = () => {
      const w = 520, h = 64, lo = 0, hi = 440;
      const pts = a => a.map((v, i) => `${(i / (a.length - 1) * w).toFixed(1)},${(h - (v - lo) / (hi - lo) * h).toFixed(1)}`).join(" ");
      const a = $("#spark-in"), b = $("#spark-out"); if (!a) return false;
      a.setAttribute("points", pts(hist.in)); b.setAttribute("points", pts(hist.out));
      $("#power-in").textContent = Math.round(hist.in[hist.in.length - 1]);
      return true;
    };
    draw();
    clearInterval(spark.t);
    spark.t = setInterval(() => {
      const last = hist.in[hist.in.length - 1], up = D.host.state === "up" || D.host.state === "starting";
      const v = up ? Math.max(380, Math.min(432, last + (Math.random() - 0.5) * 10)) : Math.max(14, last * 0.55);
      hist.in.push(v); hist.out.push(v * 0.937); hist.in.shift(); hist.out.shift();
      if (!draw()) clearInterval(spark.t);
    }, 2000);
  }

  /* ── Screensaver on the live glass (js/screensaver.js); touching the glass wakes it ── */
  let saver = null;
  function startSaver() {
    const g = $("#glass"); if (!g || saver) return;
    g.classList.remove("pannable"); g.onpointerdown = null;
    saver = Screensaver.mount(g, { identity: D.identity.ip, status: [["BMC", "lost", "bad"], ["d3", "host unknown", "off"]],
      onWake: () => { saver.stop(); saver = null; route(); toast("Panel woken by touch"); } });
    toast("Screensaver started — touch the glass to wake");
  }
  window.addEventListener("hashchange", () => { if (saver) { saver.stop(); saver = null; } });

  /* ── Live glass: scale the 1424×280 strip, pan by dragging, wake from screensaver ── */
  function glass() {
    const g = $("#glass"); if (!g) return;
    const box = $("#preview"), track = $("#lc-track"), win = $("#lc-win");
    const fit = () => { box.style.width = LCD.GLASS_W + "px"; box.style.height = LCD.H + "px"; box.style.transform = `scale(${g.clientWidth / LCD.GLASS_W})`; };
    fit(); new ResizeObserver(fit).observe(g);
    const max = Math.max(0, track.scrollWidth - win.clientWidth);
    let x = Math.min(40, max), sx = 0, x0 = 0, drag = false;
    const set = v => { x = Math.max(0, Math.min(max, v)); track.style.transform = `translateX(${-x}px)`; $("#pan-tag").textContent = `pan x ${Math.round(x)} / ${Math.round(max)}`; };
    set(x);
    g.onpointerdown = e => { drag = true; sx = e.clientX; x0 = x; g.setPointerCapture(e.pointerId); };
    g.onpointermove = e => { if (drag) set(x0 - (e.clientX - sx) * LCD.GLASS_W / g.clientWidth); };
    g.onpointerup = g.onpointercancel = () => { drag = false; };
  }

  $("#year").textContent = new Date().getFullYear();
  header();
  route();
})();
