/* Page renderers. Each function returns the markup the matching Jinja template produces
   (templates/v2/<page>.html with the ui.py macros), filled from DATA. */

window.UI = (function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ui.status()
  const status = (name, tone, detail) =>
    `<span class="ui-status ${tone || ""}"><i class="status-dot"></i><b>${esc(name)}</b>${detail ? `<span class="status-detail">${esc(detail)}</span>` : ""}</span>`;

  // ui.stat()
  const stat = (value, unit, qual, tone) =>
    `<div class="metric ui-stat ${tone || ""}"><span class="hero">${esc(value)}</span>${unit ? `<span class="unit sym">${esc(unit)}</span>` : ""}</div>${qual ? `<div class="qual">${esc(qual)}</div>` : ""}`;

  // ui.bar()
  const bar = (f, tone) => `<span class="ib ${tone || ""}"><i style="width:${Math.round(48 * Math.max(0, Math.min(1, f)))}px"></i></span>`;

  // ui.table() inside ui.render_table()
  function table(t) {
    if (!t || !t.rows || !t.rows.length) return `<div class="empty">${esc((t && t.note) || "Nothing to report")}</div>`;
    const cols = t.columns, header = t.header !== false;
    const cell = (v, cls, unit) => `<span role="cell" class="${cls}">${v}${unit ? ` <span class="u">${esc(unit)}</span>` : ""}</span>`;
    let out = "";
    if (header) out += `<div role="row" class="tr hd">${cols.map(c => cell(esc(c.label), c.align === "right" ? "c num" : "c")).join("")}</div>`;
    for (const r of t.rows) {
      const cells = r.cells.map((raw, i) => {
        const v = typeof raw === "object" ? raw : { value: raw };
        const absent = v.value === "" || v.value == null;
        let tone = (absent ? "none ghost " : "") + (v.tone || "");
        if (r.state === "off" && !v.tone) tone += " dim";
        let content = absent ? esc(v.absent || cols[i].absent || "unknown") : esc(v.value);
        if (v.kind === "bar") content = bar(v.fraction, v.tone) + content;
        const right = (v.align || cols[i].align) === "right";
        return cell(content, `${i === 0 ? "k" : "c"} ${tone}${right ? " num" : ""}`, absent ? "" : v.unit || cols[i].unit || "");
      }).join("");
      const cls = [r.me && "me", r.total && "tot total"].filter(Boolean).join(" ");
      out += `<div role="row" class="tr ${cls}">${cells}</div>`;
    }
    return `<div class="card-body tablewrap"><div role="table" class="tbl ui-table">${out}</div></div>`;
  }

  // ui.hold_button()
  const hold = (action, label, off) =>
    `<button type="button" class="btn hold ui-hold${off ? " off" : ""}" data-hold data-action="${action}"${off ? " disabled aria-disabled=\"true\"" : ""}><span class="t">${esc(label)}</span></button>`;

  const card = (title, body, cls = "card-narrow", tag = "") =>
    `<div class="card ${cls}"><div class="card-head"><span class="card-title">${title}</span>${tag ? `<span class="card-tag">${tag}</span>` : ""}</div>${body}</div>`;

  const sel = (id, opts, value) =>
    `<span class="selwrap"><select id="${id}">${opts.map(o => `<option${o === value ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></span>`;

  const epfoot = links => links.length === 1
    ? `<div class="eprow"><a class="eplink" href="#api">${esc(links[0])}</a></div>`
    : `<details class="epfoot"><summary>${links.length} endpoints</summary><div class="eprow">${links.map(l => `<a class="eplink" href="#api">${esc(l)}</a>`).join("")}</div></details>`;

  /* Temperature rows use the same row states as every other table (Watch, High, Critical); the stylesheet adds the
     dot, wash, emphasis and tag. Only the level bar carries the heat colour, with the limit and critical point marked. */
  const tdot = a => `<i class="tdot" style="--c:${a.stateColour || a.colour}"></i>`;
  const tlevel = a => `<span class="tlevel" title="limit ${a.limits.warn} °C · critical ${a.limits.crit} °C"><b style="width:${(a.pos * 100).toFixed(1)}%;--c:${a.colour}"></b><i class="lim"></i><i class="crit"></i></span>`;
  const treading = a => `${a.t} <span class="u">°C</span>`;
  const trow = (a, withLevel) => `<div role="row" class="tr trow ${a.state === "normal" ? "" : a.state}">
      <span role="cell" class="k">${esc(a.name)}</span>
      ${withLevel ? `<span role="cell" class="c">${tlevel(a)}</span>` : ""}
      <span role="cell" class="c num">${treading(a)}</span></div>`;

  return { esc, status, stat, bar, table, hold, card, sel, epfoot, tlevel, treading, trow, tdot };
})();

window.PAGES = (function () {
  const { esc, stat, table, hold, card, sel, epfoot } = UI;
  const D = DATA;
  const signedIn = () => document.documentElement.classList.contains("signed-in");

  /* ── Status (status.html) ─────────────────────────────────────────── */
  function status() {
    const h = D.host.state;
    const hero = { up: "ON", down: "OFF" }[h] || h.toUpperCase();
    const busy = ["starting", "stopping", "restarting"].includes(h);
    return `<div class="grid panel-grid">
      ${card("Front Screen", `<div class="card-body">
          <div class="field"><label for="left_side_mode">Left Side</label>${sel("left_side_mode", ["Default", "Host Name", "IP Address", "System Temps"], "Default")}</div>
          <div class="field"><label for="right_side_mode">Right Side</label>${sel("right_side_mode", ["Default", "System Temps", "Power", "Fans"], "System Temps")}</div>
          <div class="stack" style="margin-top:16px"><button class="btn block" data-toast="Front screen updated">Update</button></div></div>`)}
      ${card("Easy Identify", `<div class="card-body"><button class="btn block" data-blink>Blink This Server</button></div>`)}
      <div class="card card-wide">
        <div class="strip">
          <div class="strip-zone" style="width:300px">
            <div class="card-head" style="padding:0"><span class="card-title">Power Control</span></div>
            ${stat(hero, "", { stopping: "powering off", starting: "powering on", restarting: "power cycle in progress" }[h] || "host power", busy ? "live" : "")}
            <div class="foot"><span>${esc(D.host.polled)} polled over IPMI</span></div>
          </div>
          <div class="strip-zone strip-grow" style="display:flex;flex-direction:column;justify-content:center;gap:14px">
            <div style="display:flex;flex-wrap:wrap;gap:10px">
              ${hold("host.power:on", "Power on", h === "up" || busy || !signedIn())}
              ${hold("host.power:cycle", "Power cycle", h !== "up" || !signedIn())}
              ${hold("host.power:off", "Power off", h !== "up" || !signedIn())}
            </div>
            <div class="help">${signedIn() ? "Press and hold to confirm." : "Log in to control host power."}</div>
          </div>
        </div>
        <div role="table" class="tbl ui-table">
          ${D.powerFaults.map(([k, v, t]) => `<div role="row" class="tr"><span role="cell" class="k">${k}</span><span role="cell" class="v n num ${t}">${v}</span></div>`).join("")}
          <a role="row" class="tr more" href="#stats"><span role="cell" class="k">2 more on Stats</span><span role="cell" class="v n">&#8250;</span></a>
        </div>
      </div>
      ${card("Network Config", table(D.hostNics), "card-wide hostdep")}
      ${card("Servers on Network", table(D.peers) + `<div class="card-actions"><span class="a-note">Every SMC answering on eth_mgmt</span><button class="btn" data-confirm="blinkall">Blink All Servers</button></div>`, "card-wide", `${D.peers.rows.length} servers`)}
    </div>`;
  }

  /* ── Stats (stats.html) ───────────────────────────────────────────── */
  function stats() {
    return `<div class="grid panel-grid">
      <div class="card card-wide hostdep">
        <div class="strip">
          <div class="strip-zone" style="width:250px">
            <div class="card-head" style="padding:0"><span class="card-title">Power</span></div>
            <div class="hero"><span class="h" id="power-in">${D.power.inW}</span><span class="u">W in</span></div>
          </div>
          <div class="strip-zone strip-grow" style="padding-top:20px">
            <div class="spark" id="spark">
              <svg viewBox="0 0 520 64" preserveAspectRatio="none" role="img" aria-label="Power history">
                <polyline class="in-line" id="spark-in" points=""/><polyline class="out-line" id="spark-out" points=""/>
              </svg>
              <span class="lbl-end" style="top:30%">in</span><span class="lbl-end" style="top:62%">out</span>
            </div>
            <div class="spark-legend" id="spark-legend">last 10 minutes · 1 sample / 2 s</div>
          </div>
        </div>
        ${table(D.powerDerived)}
        ${table(D.psus)}
        <div class="card-actions"><span class="a-note">Carbon rate: 124 gCO2/kWh — UK grid average 2025 (NESO)</span><button class="btn" data-toast="power.csv downloaded (mock)">Export CSV</button></div>
      </div>
      ${thermalCard()}
      ${card("Fans", table(D.fans), "card-narrow hostdep")}
      ${card("Energy", table(D.energy))}
      ${card("Power Sensors", table(D.rails), "card-narrow hostdep")}
      ${card("Other Sensors", otherSensors(), "card-narrow hostdep")}
      ${card("Chassis Status", table(Object.assign({}, D.chassis, { rows: D.chassis.rows.map(r => r.cells[0] === "System power"
          ? { cells: ["System power", { up: "on", down: "off" }[D.host.state] || D.host.state] } : r) })))}
      <div class="card ${D.networkPower ? "card-wide" : "card-narrow"}">
        <div class="card-head"><span class="card-title">Network Power</span></div>
        ${D.networkPower ? table(D.fleet) : `<div class="empty">4 compatible peers found. Aggregation is off.</div>`}
        <div class="card-actions" style="justify-content:flex-end">
          <button class="btn ${D.networkPower ? "warn" : ""}" data-confirm="netpower" style="flex:none">${D.networkPower ? "Disable" : "Enable"} Network Power</button>
        </div>
      </div>
    </div>`;
  }

  /* Thermal: every temperature sensor on the shared scale, with what to keep an eye on called out first. */
  const THERMAL = ["Inlet", "CPU 1", "CPU 2", "GPU", "Exhaust"];
  function thermalCard() {
    const all = THERMAL.map(n => D.temps.find(x => x.name === n)).filter(Boolean).map(x => TEMP.assess(x.name, x.t));
    const order = { critical: 0, high: 1, watch: 2 };
    const flagged = all.filter(a => a.state !== "normal").sort((a, b) => order[a.state] - order[b.state] || b.pos - a.pos);
    const stopped = D.fans.rows.filter(r => typeof r.cells[2] === "object" && r.cells[2].value === "0").map(r => r.cells[0]);
    const tag = flagged.length ? `${flagged.length} to watch` : "All normal";
    const watch = flagged.length ? `<div class="twatch ${flagged[0].state}" style="--c:${flagged[0].stateColour}">
        <div class="tw-h">Keep an eye on</div>
        ${flagged.map(a => `<div class="tw-row"><i class="sicon ${a.state}" title="${a.label}"></i><b>${esc(a.name)} · ${a.t} °C</b><span>${esc(a.advice)}</span></div>`).join("")}
        ${stopped.length ? `<div class="tw-why">${stopped.join(", ")} ${stopped.length > 1 ? "have" : "has"} stopped, so the other fans are carrying the load. <a href="#stats" data-toast="Fans card: FAN2 0 RPM">See Fans</a></div>` : ""}
      </div>` : "";
    const rows = `<div role="row" class="tr hd"><span role="cell" class="c">Sensor</span><span role="cell" class="c">Level</span><span role="cell" class="c num">Reading</span></div>`
      + all.map(a => UI.trow(a, true)).join("");
    const legend = `<div class="tlegend"><span class="ramp"><i class="lim"></i><i class="crit"></i></span>
      <span>Cool</span><span class="sep">·</span><span>limit</span><span class="sep">·</span><span>critical</span>
      <span class="grow"></span><span>Watch: close to its limit</span></div>`;
    return `<div class="card card-narrow thermal hostdep">
      <div class="card-head"><span class="card-title">Thermal</span><span class="card-tag ${flagged.length ? "flag" : ""}">${tag}</span></div>
      ${watch}
      <div class="card-body tablewrap"><div role="table" class="tbl ui-table">${rows}</div></div>
      <div class="card-actions">${legend}</div>
    </div>`;
  }

  function otherSensors() {
    const temps = D.temps.filter(x => !THERMAL.includes(x.name)).map(x => TEMP.assess(x.name, x.t));
    const base = UI.table(D.other);
    const at = base.lastIndexOf("</div></div>");                   // add the temperature rows inside the same table
    return base.slice(0, at) + temps.map(a => UI.trow(a, false)).join("") + base.slice(at);
  }

  /* ── SMC (smc.html) ───────────────────────────────────────────────── */
  function smc() {
    const s = D.smc, dhcp = s.mode === "dhcp";
    const kv = (k, v) => `<div role="row" class="tr"><span role="cell" class="k">${k}</span><span role="cell" class="v">${esc(v)}</span></div>`;
    return `<div class="grid panel-grid">
      <div class="card card-wide">
        <div class="card-head"><span class="card-title">Management IP</span></div>
        <div class="card-body">
          <div style="display:flex;gap:8px;margin-bottom:16px;align-items:center" id="netbadges">
            <span class="chip ${dhcp ? "blue" : "green"}">${dhcp ? "DHCP mode" : "Static mode"}</span>
            <span class="help" style="margin:0">Address ${esc(s.ip)} on eth_mgmt</span>
          </div>
          <div class="field"><label for="static_ip">Static IP (format: 192.168.1.100/24)</label><input type="text" id="static_ip" value="${esc(s.ip)}"></div>
          <div class="field"><label for="gateway">Default Gateway</label><input type="text" id="gateway" placeholder="e.g. 192.168.1.1" value="${esc(s.gateway)}">
            <div class="help">Only required if you need to route traffic outside this subnet.</div></div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:16px">
            <button class="btn ok" data-confirm="reboot-save">Save Settings</button>
            <button class="btn" data-confirm="reboot-mode">Switch to ${dhcp ? "Static IP" : "DHCP"}</button>
            <button class="btn warn" data-confirm="reset">Reset to Defaults</button>
          </div>
          <div class="help" style="margin-top:12px">The system reboots when switching between static and DHCP modes, and when saving a static address.</div>
        </div>
      </div>
      <div class="card card-narrow">
        <div class="card-head"><span class="card-title">SMC</span></div>
        <div class="card-body tablewrap"><div role="table" class="tbl ui-table">
          ${kv("Firmware Version", s.firmware)}${kv("Hardware Version", s.hardware)}${kv("Hardware Platform", s.platform)}${kv("API Version", s.api)}
        </div></div>
        <div class="card-body" style="padding-top:0">
          <div class="kv" style="align-items:flex-start"><span class="k">Capabilities</span>
            <span class="capsrow">${s.capabilities.map(([n, v]) => `<span class="chip cap">${v === "true" ? '<span class="capdot"></span>' : ""}${n}${v ? ` <span class="ghost" style="margin-left:6px">${v}</span>` : ""}</span>`).join("")}</span></div>
        </div>
      </div>
      <div class="card card-wide">
        <div class="card-head"><span class="card-title">Logs</span></div>
        <div class="card-body">
          <div class="log-find">${sel("logsel", Object.keys(D.logs), Object.keys(D.logs)[0])}<input type="text" id="logfilter" placeholder="Filter lines"></div>
          <div class="log-actions"><button class="btn" data-viewlog>View log</button><button class="btn" data-toast="Log downloaded (mock)">Download</button><span class="log-count" id="logcount"></span></div>
          <pre class="log-text" id="logtext" hidden></pre>
        </div>
      </div>
      <div class="card card-narrow">
        <div class="card-head"><span class="card-title">Rear LED</span></div>
        <div class="card-body">
          <div class="field"><label for="ledmode">Mode</label>${sel("ledmode", ["Static", "Breathing", "Off", "Follow status"], s.led.mode)}</div>
          <div class="field"><label>Colour</label>
            <div class="colorctl"><input type="color" id="ledcolour" value="${s.led.colour}" aria-label="Rear LED colour"><input type="text" id="ledhex" value="${hexToRgb(s.led.colour)}" readonly aria-label="Rear LED colour value"></div></div>
          <div class="stack" style="margin-top:16px"><button class="btn block" data-toast="Rear LED updated">Update</button></div>
        </div>
      </div>
      <div class="card card-narrow">
        <div class="card-head"><span class="card-title">Update SMC</span></div>
        <div class="card-body"><a class="btn block" href="#smc" data-toast="Opens the field updater (mock)">Go to Update Page</a>
          <div class="help" style="margin-top:12px">Loads the field updater to install a new .swu file.</div></div>
      </div>
      <div class="card card-narrow">
        <div class="card-head"><span class="card-title">BMC Management</span><span class="card-tag">${esc(s.bmc.address)}</span></div>
        <div class="card-body">
          <div id="bmcState" class="ui-status ok" style="margin-bottom:14px"><i class="status-dot"></i><b>Reachable</b><span class="status-detail" style="margin-left:6px">IPMI answering</span></div>
          <a class="btn block" href="#smc" data-toast="Opens the BMC web UI (mock)">Open BMC</a>
          <a class="btn block" href="#smc" style="margin-top:10px" data-toast="Opens the KVM console (mock)">Open KVM</a>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px">
            <span class="note" style="font-size:12px">BMC login credentials:</span>
            <button class="btn sm" data-creds>Show Credentials</button>
          </div>
          <div class="help" id="bmcCreds" hidden>user ${esc(s.bmc.user)} · password ${esc(s.bmc.password)}</div>
        </div>
      </div>
    </div>`;
  }

  /* ── Display (lcd.html) ───────────────────────────────────────────── */
  function lcd(section) {
    const live = section !== "panels", panels = section !== "live";
    let out = '<div class="pagestack">';
    if (live) out += `
      <div class="card full">
        <div class="card-head"><span class="card-title">Live Panel (touch simulator)</span><span class="card-tag" id="pan-tag"></span></div>
        <div class="card-body">
          <div class="glass pannable" id="glass"><div class="lcdbox" id="preview">${LCD.strip(D.panels)}</div></div>
          <div class="hitline">Drag the glass to pan the strip, as a finger would on the panel.</div>
        </div>
        <div class="card-actions">
          <span style="display:flex;gap:10px;align-items:center">${signedIn() ? '<button type="button" class="btn" data-screensaver>Screensaver</button>' : '<span class="a-note">Log in to drive the panel.</span>'}
          <a class="btn" href="screensaver.html">Screensaver lab</a></span>
          ${epfoot(["GET /api/lcd/display"])}
        </div>
      </div>`;
    if (panels) out += `
      <div class="panelsec">
        <div class="lgrid">${D.panels.map((p, i) => panelCard(p, i)).join("")}</div>
        <div class="secfoot">${epfoot(["GET /api/lcd/content/<id>/render.png", "GET /api/lcd/content/<id>/preview.html", "GET /api/lcd/content?overflow=1",
                                        "POST /api/lcd/display/layout", "POST /api/lcd/display/panel", "GET /api/lcd/registry"])}</div>
      </div>
      <div class="card full">
        <div class="card-head"><span class="card-title">Contributing</span></div>
        <div class="card-body"><div class="eprow"><span><span class="epm">${D.panels.filter(p => p.on && !p.pinned).map(p => p.id + ":" + p.pu).join(",") || "—"}</span> <span class="dim">at pan x</span> <span class="epm">40</span><span class="dim">/40</span></span></div></div>
        <div class="card-actions">${epfoot(["GET /api/lcd/content/<id>", "POST /api/lcd/content/<id>"])}</div>
      </div>`;
    return out + "</div>";
  }

  function panelCard(p, i) {
    const off = p.on === false;
    const first = i === 0 || D.panels[i - 1].pinned, last = i === D.panels.length - 1;
    const auth = signedIn();
    const sizes = Array.from({ length: D.panelUnitsTotal }, (_, k) => k + 1);
    return `<div class="lcard${off ? " is-off" : ""}" style="--pu:${p.pu}" data-id="${p.id}">
      ${off ? '<div class="lplate nofile"></div>'
            : `<div class="lplate" data-fit>${LCD.surface(p)}</div>`}
      <div class="lmeta">
        <div class="lm-id">${p.id}</div>
        <div class="lm-file">${p.file}<span class="sp">${p.pu} pu</span><span class="sp">${p.pu * LCD.PU_W} px</span></div>
        <div class="lm-chips">${off ? '<span class="chip">off screen</span>' : '<span class="chip green">on glass</span>'}${p.pinned ? '<span class="chip">pinned</span>' : ""}</div>
        ${p.pinned ? "" : `<div class="lm-chips">
          <button class="btn sm" type="button" data-move="-1" title="Move left along the strip"${first || !auth ? " disabled" : ""}>←</button>
          <button class="btn sm" type="button" data-move="1" title="Move right along the strip"${last || !auth ? " disabled" : ""}>→</button>
          <span class="selwrap" style="display:inline-block"><select data-resize style="width:auto;height:32px;padding:0 28px 0 12px;font-size:12px"${!auth ? " disabled" : ""}>
            ${sizes.map(s => `<option value="${s}"${s === p.pu ? " selected" : ""}>${s} pu</option>`).join("")}</select></span>
          ${[["true", "On"], ["false", "Off"]].map(([v, w]) => `<button class="btn sm${(v === "true") === p.on ? " sel" : ""}" type="button" data-panel-on="${p.id}" data-value="${v}"${!auth ? " disabled" : ""}>${w}</button>`).join("")}
        </div>`}
        <div class="lm-ghost">${p.bytes} bytes<span class="sp">${p.mtime}</span>${`<a class="lm-eye" href="panel.html#${encodeURIComponent(p.id)}" target="_blank" rel="noopener" title="Open ${p.id} on its own, as it appears on the LCD" aria-label="Open ${p.id} on its own">${ICONS.svg("eye")}</a>`}</div>
      </div>
    </div>`;
  }

  /* ── Auth and info pages ──────────────────────────────────────────── */
  const login = () => `<h1>Log In</h1><div class="grid">
    ${card("Credentials", `<form class="card-body" id="loginform">
      <div class="field"><label for="username">Username</label><input type="text" id="username" autocomplete="username" value="igor"></div>
      <div class="field"><label for="password">Password</label><input type="password" id="password" autocomplete="current-password" placeholder="Any password works in the prototype"></div>
      <div class="stack" style="margin-top:16px"><button class="btn block" type="submit">Log In</button>
        <a class="btn block" href="#signup">Create an account</a></div></form>`, "")}</div>`;

  const signup = () => `<h1>Sign Up</h1><div class="grid">
    ${card("New account", `<form class="card-body" id="signupform">
      <div class="field"><label for="su-user">Username</label><input type="text" id="su-user"></div>
      <div class="field"><label for="su-pass">Password</label><input type="password" id="su-pass"></div>
      <div class="field"><label for="su-code">Sign-up code</label><input type="text" id="su-code" placeholder="Shown on the front LCD">
        <div class="help">Touch Settings › Sign-up on the SMC's front panel to show a one-time code.</div></div>
      <div class="stack" style="margin-top:16px"><button class="btn block" type="submit">Sign Up</button></div></form>`, "")}</div>`;

  const about = () => `<h1>About</h1><div class="grid panel-grid">
    ${card("Remote Manager", `<div class="card-body tablewrap"><div role="table" class="tbl ui-table">
      ${[["Version", D.smc.firmware], ["API", D.smc.api], ["Platform", D.smc.platform], ["Build", "2026-11-28 rock3a-lcd-display-bringup"]]
        .map(([k, v]) => `<div role="row" class="tr"><span role="cell" class="k">${k}</span><span role="cell" class="v">${v}</span></div>`).join("")}</div></div>`)}
    ${card("Open-source licences", `<div class="card-body"><div class="capsrow" style="justify-content:flex-start">
      ${["Flask", "Jinja2", "litehtml", "SQLAlchemy", "Inter", "Werkzeug"].map(n => `<a class="btn sm" href="#about">${n}</a>`).join("")}</div></div>`)}</div>`;

  const help = () => `<h1>Help</h1><div class="grid">${card("Getting around", `<div class="card-body"><p class="note">
    <b>Status</b> shows host power, faults and the servers this SMC can see. <b>Stats</b> holds every sensor the BMC reports.
    <b>SMC</b> configures this controller. <b>Display</b> mirrors the front LCD and lets you arrange its panels.</p></div>`, "full")}</div>`;

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return `rgb(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255})`;
  }

  return { status, stats, smc, lcd, login, signup, about, help, hexToRgb };
})();
