/* Mock LCD content. On the SMC these surfaces are HTML documents rendered by smc_display and served as
   /api/lcd/content/<id>/render.png; here they are drawn as HTML at the panel's native size (295 px per pu × 280 px)
   and scaled to fit, so the prototype stays live and themeable. */

window.LCD = (function () {
  const PU_W = 295, H = 280, RAIL_W = 72, GLASS_W = 1424;

  const chev = '<span class="lc-chev">›</span>';
  const list = (head, rows, more, foot) => `
    <div class="lc-list">
      <div class="lc-hd">${head}</div>
      ${rows.map(r => `<div class="lc-row${r.fault ? " fault" : ""}"><span class="lc-k">${r.k}</span>${r.v ? `<span class="lc-v">${r.v}</span>` : ""}${chev}</div>`).join("")}
      ${more ? `<div class="lc-more">${more}</div>` : ""}
      <div class="lc-foot"><span>${foot}</span><span class="lc-pager"><i class="on"></i><i></i><i class="bar"></i></span></div>
    </div>`;

  const content = {
    banner: () => `
      <div class="lc-pad">
        <div class="lc-h">${DATA.identity.ip}</div>
        <dl class="lc-kv"><dt>serial</dt><dd class="na">unknown</dd><dt>mgmt</dt><dd>${DATA.identity.ip}</dd><dt>d3net</dt><dd class="na">unknown</dd></dl>
        <div class="lc-actions">
          <span class="pw"><svg width="24" height="24" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M480-74.02q-83.43 0-157.51-31.86-74.08-31.86-129.41-87.2-55.34-55.33-87.2-129.41T74.02-480q0-74.76 25.28-141.4 25.29-66.64 70.33-119.88 9.96-12.68 23.63-12.54 13.67.15 23.11 8.74 9.43 8.6 12.53 22.28 3.1 13.67-8.86 27.34-36.56 44.29-57.22 98.97Q142.15-541.8 142.15-480q0 140.28 98.78 239.07 98.79 98.78 239.07 98.78 141.04 0 239.45-98.78 98.4-98.79 98.4-239.07 0-61.8-20.17-116.49-20.16-54.68-56.72-98.97-11.96-13.67-9.36-27.22 2.6-13.56 12.15-22.16 9.55-8.59 23.11-8.86 13.55-.26 23.75 12.66 45.04 53.24 70.32 119.76 25.29 66.52 25.29 141.28 0 83.43-31.98 157.51-31.98 74.08-86.82 129.41-54.83 55.34-128.91 87.2T480-74.02Zm-24.37-371.61q-9.7-9.7-9.7-24.37v-381.91q0-14.68 9.7-24.49 9.7-9.82 24.37-9.82 14.67 0 24.37 9.82 9.7 9.81 9.7 24.49V-470q0 14.67-9.7 24.37-9.7 9.7-24.37 9.7-14.67 0-24.37-9.7Z"/></svg></span>
          <span><svg width="22" height="22" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M222.15-74.5q-28.1 0-48.12-20.01-20.01-20.02-20.01-48.12v-429.7q0-28.2 20.01-48.28 20.02-20.09 48.12-20.09h65.22v-90.73q0-80.37 56.27-136.86 56.26-56.49 136.41-56.49t136.36 56.49q56.22 56.49 56.22 136.86v90.73h65.22q28.2 0 48.28 20.09 20.09 20.08 20.09 48.28v429.7q0 28.1-20.09 48.12-20.08 20.01-48.28 20.01h-515.7Zm0-68.13h515.7v-429.7h-515.7v429.7ZM534.5-302.51q22.5-22.03 22.5-52.97 0-30-22.67-54.5t-54.5-24.5q-31.83 0-54.33 24.5t-22.5 55q0 30.5 22.67 52.5t54.5 22q31.83 0 54.33-22.03Zm-179-338.19h249v-90.68q0-52.39-36.15-88.71-36.15-36.32-88.18-36.32-52.02 0-88.34 36.32-36.33 36.32-36.33 88.71v90.68ZM222.15-142.63v-429.7 429.7Z"/></svg></span>
          <span><svg width="22" height="22" viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true"><path d="M417.65-74.02q-14.95 0-26.55-9.36-11.6-9.36-13.6-24.32l-15-94.23q-17.57-6.29-37.49-17.69-19.92-11.4-34.73-23.45l-85.76 40q-14.72 6.24-29.67 1.62-14.96-4.62-23.2-18.57L90.3-330.24q-8.47-13.48-4.85-28.31 3.62-14.84 16.33-24.32l79.76-59q-1.76-8.28-2.26-19.06-.5-10.79-.5-19.07 0-8.28.5-19.07.5-10.78 2.26-19.06l-79.76-58.76q-12.95-9.48-16.45-24.32-3.5-14.83 4.97-28.55l61.35-110.22q8.24-13.48 23.08-18.34 14.84-4.85 29.55 1.39l86.48 40q14.57-11.81 34.37-23.09 19.8-11.28 37.37-16.81l15-95.24q2-15.19 13.6-24.67 11.6-9.48 26.55-9.48h124.7q14.95 0 26.55 9.48 11.6 9.48 13.6 24.67l15 94.24q17.57 6.53 37.87 17.31 20.3 10.78 34.35 23.59l85.76-40q14.72-6.24 29.17-1.39 14.46 4.86 22.7 18.34l62.58 110.22q8.24 13.72 4.74 29.05-3.5 15.34-16.45 23.82l-80 56.76q1.76 9.28 2.38 20.06.62 10.79.62 20.07 0 9.28-.62 19.57-.62 10.28-2.38 19.56l80 57.76q12.95 8.48 16.45 23.82 3.5 15.33-4.74 29.05l-61.58 110.22q-8.24 13.72-23.08 18.45-14.84 4.74-29.55-1.5l-86.24-40q-14.81 12.05-34.11 23.83-19.3 11.78-37.87 17.31l-15 94.23q-2 14.96-13.6 24.32t-26.55 9.36h-124.7Zm20.26-68.13h83.94l14.24-111.76q33.24-8 63.09-25 29.86-17 53.86-41.72l106 46 37.85-68.89-93.52-68.52q4-17.24 6.62-33.98t2.62-33.98q0-17.24-2.12-33.98t-7.12-33.98l93.76-68.52-38.09-68.89-105.76 46q-23-26.48-52.48-44.34-29.47-17.86-64.71-22.62l-14-111.52h-84.18l-13.76 111.52q-34.48 6.76-64.45 24.12-29.98 17.36-53.22 42.84l-105.52-46-38.09 68.89 93.28 68.28q-4 17.24-6.62 34.1-2.62 16.86-2.62 34.1 0 17.24 2.62 34.22t6.62 33.98l-93.28 68.28 38.09 68.89 105.52-46q24.24 24.48 54.22 41.72 29.97 17.24 63.45 25.24l13.76 111.52ZM479.52-350q54 0 92-38t38-92q0-54-38-92t-92-38q-54 0-92 38t-38 92q0 54 38 92t92 38Zm.48-130Z"/></svg></span>
        </div>
        <div class="lc-status"><span class="bad"><i class="d err"></i>BMC fan fault</span><span><i class="d off"></i>d3</span></div>
      </div>`,
    net: () => list("4 adapters", [{ k: "eth_mgmt", v: "1G" }, { k: "media A", v: "100G" }, { k: "d3net", v: "down", fault: true }], "+1 more", "SMC"),
    mesh: () => list("6 peers", [{ k: "WIN-01010", v: "EX 2" }, { k: "gx3-33198", v: "GX 3" }, { k: "gx3-33164", v: "GX 3" }], "+3 more", "SMC"),
    parts: () => list("11 parts", [{ k: "PSU 1", fault: true }, { k: "Fans", fault: true }, { k: "Board" }], "+8 more", "BMC · now"),
    power: () => `
      <div class="lc-pad">
        <div class="lc-lbl">Power in</div>
        <div class="lc-hero">${DATA.power.inW}<small>W</small></div>
        <div class="lc-bars"><div><span>PSU 1</span><i class="t"><b style="width:0"></b></i><em class="bad">0 W</em></div>
          <div><span>PSU 2</span><i class="t"><b style="width:82%"></b></i><em>412 W</em></div></div>
        <div class="lc-status"><span class="bad"><i class="d err"></i>Running on one supply</span></div>
      </div>`,
    fan2: () => `
      <div class="lc-pad">
        <div class="lc-lbl">Fan 2</div>
        <div class="lc-hero bad">0<small>RPM</small></div>
        <div class="lc-bars"><div><span>FAN1</span><i class="t"><b style="width:62%"></b></i><em>62%</em></div>
          <div><span>FAN3</span><i class="t"><b style="width:64%"></b></i><em>64%</em></div>
          <div><span>FAN4</span><i class="t"><b style="width:88%"></b></i><em>88%</em></div></div>
      </div>`,
    host: () => `
      <div class="lc-pad lc-two">
        <div><div class="lc-lbl">Host</div><div class="lc-hero">${{ up: "ON", down: "OFF" }[DATA.host.state] || DATA.host.state.toUpperCase()}</div><div class="lc-sub">gx3-33201 · ${DATA.host.state === "up" ? "6 d 4 h" : "—"}</div></div>
        <div class="lc-grid hostdep">${TEMPS().map((t, i) => tempTile(t, i)).join("")}</div>
      </div>`,
  };

  /* The host panel shows four of the shared temperature readings (js/temps.js sets their limits and colours). */
  const TILE_SENSORS = ["CPU 1", "CPU 2", "GPU", "Inlet"];
  const TEMPS = () => TILE_SENSORS.map(n => DATA.temps.find(x => x.name === n)).filter(Boolean);
  const heat = TEMP.heat;
  /* A temperature module: label and reading over an aura that behaves like heat. Cool, it is a small, dim pool low in
     the tile; as the reading climbs it brightens, grows, rises and leans to one side, until a hot part is a wide red-orange
     aura that fills most of the tile. Each sensor leans its own way and its lobes drift out of step, so no two match. */
  function hash(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; }
  function tempTile(s, i) {
    const a = TEMP.assess(s.name, s.t), f = a.pos;                 // the same position and colour the Thermal card uses
    const r = hash(s.name), r2 = hash(s.name + "#"), lean = r < 0.5 ? -1 : 1, tilt = (r * 2 - 1) * 34;
    // It wells up from below the tile's bottom edge, then rises, spreads and leans to one side as it heats.
    const cx = 50 + lean * (6 + 26 * f * f) * (0.6 + r2 * 0.8), cy = 112 - f * 52;
    const w = 46 + 110 * f, h = 40 + 100 * f;
    const core = heat(Math.max(0, f - 0.12)), mid = heat(Math.max(0, f - 0.04)), fringe = heat(Math.min(1, f + 0.04));
    const lobes = [
      { x: cx, y: cy + h * 0.08, w: w * 0.55, h: h * 0.5, rot: tilt * f, c: core, o: 1 },                               // the core
      { x: cx - lean * w * 0.06, y: cy, w: w * 1.1, h: h * 0.95, rot: tilt * 0.6, c: mid, o: 0.85 },                   // its halo
      { x: cx - lean * w * (0.28 + r2 * 0.12), y: cy + h * 0.2, w: w * 0.75, h: h * 0.5, rot: tilt - 30, c: fringe, o: 0.7 },  // a wisp trailing
      { x: cx + lean * w * (0.22 + r * 0.1), y: cy - h * 0.22, w: w * 0.55, h: h * 0.7, rot: tilt + 40, c: fringe, o: 0.25 + 0.5 * f }, // a plume ahead
      { x: cx + lean * w * 0.05, y: cy - h * 0.38, w: w * 0.4, h: h * 0.45, rot: -tilt, c: fringe, o: 0.45 * f * f },  // a tongue, hot only
    ];
    const glow = lobes.map((l, k) => `<i style="--x:${l.x.toFixed(1)}%;--y:${l.y.toFixed(1)}%;--w:${l.w.toFixed(1)}%;--h:${l.h.toFixed(1)}%;--r:${l.rot.toFixed(1)}deg;--c:${l.c};--o:${l.o.toFixed(2)};--t:${(7 + k * 2.3 + r * 3).toFixed(1)}s;--d:${(-i * 1.9 - k * 1.3).toFixed(1)}s"></i>`).join("");
    return `<div class="lc-temp" style="--heat:${fringe};--power:${(0.72 + 0.28 * f).toFixed(2)}" title="${s.name}: ${s.t} °C, limit ${a.limits.warn} °C">
      <i class="lc-glow">${glow}</i>
      <span>${s.name}</span><b>${s.t}°</b>
      ${a.state === "normal" ? "" : `<em class="lc-tstate ${a.state}" title="${a.label}: limit ${a.limits.warn} °C, critical ${a.limits.crit} °C"><i class="sicon ${a.state}"></i>${
        a.state === "critical" ? `&gt; ${a.limits.crit}°` : a.state === "high" ? `&gt; ${a.limits.warn}°` : `→ ${a.limits.warn}°`}</em>`}
    </div>`;
  }

  function surface(panel) {
    const html = (content[panel.id] || (() => `<div class="lc-pad"><div class="lc-lbl">${panel.id}</div></div>`))();
    return `<div class="lcdc" style="width:${panel.pu * PU_W}px;height:${H}px">${html}</div>`;
  }

  // A plate scales a native-size surface to the card's width.
  function fit(root) {
    root.querySelectorAll("[data-fit]").forEach(box => {
      const inner = box.firstElementChild;
      if (!inner) return;
      const scale = box.clientWidth / inner.offsetWidth;
      inner.style.transform = `scale(${scale})`;
    });
  }

  const rail = () => `
    <div class="lcdc lc-rail" style="width:${RAIL_W}px;height:${H}px">
      ${["home", "panels", "power", "settings"].map((n, i) => `<span class="${i === 1 ? "on" : ""}"><i></i></span>`).join("")}
    </div>`;

  function strip(panels) {
    const on = panels.filter(p => p.on || p.pinned);
    return `<div class="lc-strip" style="height:${H}px">${rail()}<div class="lc-win" id="lc-win" style="width:${GLASS_W - RAIL_W}px">
      <div class="lc-track" id="lc-track">${on.map(p => `<div class="lc-cell" style="width:${p.pu * PU_W}px">${surface(p)}</div>`).join("")}
      <div class="lcdc lc-end" style="width:204px;height:${H}px" title="End of strip"></div></div></div></div>`;
  }

  return { surface, fit, strip, heat, TEMPS, tile: tempTile, PU_W, H, RAIL_W, GLASS_W };
})();
