/* One temperature scale for the whole UI: the Thermal card, temperature rows in other cards, and the host panel's
   tiles on the LCD all read colour and state from here, so the same reading always looks the same.

   Each sensor has a limit (warn) and a critical point (crit). The colour comes from the heat ramp by where the reading
   sits against those, not against an absolute number, so "yellow" always means "at its limit" whatever the part:
     below the limit      light blue → green → yellow-green   (0 – 0.55 of the ramp)
     limit → critical     yellow → orange                      (0.55 – 0.85)
     past critical        orange-red → red                     (0.85 – 1)
   States: normal; watch = within WATCH_MARGIN of its limit; high = over its limit; critical = over its critical point.

   The limits below are placeholders. On the SMC they should come from each sensor's IPMI thresholds
   (upper non-critical → warn, upper critical → crit), which the BMC already reports. */

window.TEMP = (function () {
  const WATCH_MARGIN = 5;  // °C below a limit at which a sensor is worth watching, unless the sensor sets its own (watch)
  const LIMITS = {
    "Inlet":   { lo: 15, warn: 27, crit: 35, hi: 45, watch: 2, note: "room or rack air is too warm" },  // 27 °C: top of the ASHRAE recommended inlet range
    "CPU 1":   { lo: 30, warn: 80, crit: 95, hi: 100, note: "the CPU will throttle" },
    "CPU 2":   { lo: 30, warn: 80, crit: 95, hi: 100, note: "the CPU will throttle" },
    "GPU":     { lo: 30, warn: 80, crit: 90, hi: 95, note: "the GPU will throttle and playback can drop frames" },
    "Exhaust": { lo: 20, warn: 50, crit: 60, hi: 65, note: "airflow through the chassis is restricted" },
    "PCH":     { lo: 30, warn: 70, crit: 85, hi: 95, note: "the board chipset is running hot" },
  };
  const DEFAULT = { lo: 20, warn: 70, crit: 85, hi: 95, note: "the part is running hot" };

  // The heat ramp, sampled from the reference scale: light blue (cool) to red (hot).
  const HEAT = ["#34B7F9", "#5AC5D1", "#7FD1A8", "#A5E081", "#C6EB5B", "#EAF735", "#E7CE31", "#E4A82D", "#E07E29", "#DD5525", "#DA2F21"];
  const RAMP_CSS = `linear-gradient(to right, ${HEAT.map((c, i) => `${c} ${i * 10}%`).join(", ")})`;
  function heat(f) {
    f = Math.max(0, Math.min(1, f)) * (HEAT.length - 1);
    const i = Math.min(HEAT.length - 2, Math.floor(f)), u = f - i;
    const a = HEAT[i].match(/\w\w/g).map(h => parseInt(h, 16)), b = HEAT[i + 1].match(/\w\w/g).map(h => parseInt(h, 16));
    return `rgb(${a.map((c, k) => Math.round(c + (b[k] - c) * u)).join(",")})`;
  }

  const POS_WARN = 0.55, POS_CRIT = 0.85;
  function position(t, L) {
    if (t <= L.warn) return POS_WARN * Math.pow(Math.max(0, (t - L.lo) / (L.warn - L.lo)), 1.6);
    if (t <= L.crit) return POS_WARN + (POS_CRIT - POS_WARN) * (t - L.warn) / (L.crit - L.warn);
    return Math.min(1, POS_CRIT + (1 - POS_CRIT) * (t - L.crit) / Math.max(1, L.hi - L.crit));
  }

  const LABEL = { normal: "Normal", watch: "Watch", high: "High", critical: "Critical" };
  function assess(name, t) {
    const L = LIMITS[name] || DEFAULT, pos = position(t, L);
    const state = t >= L.crit ? "critical" : t >= L.warn ? "high" : t >= L.warn - (L.watch != null ? L.watch : WATCH_MARGIN) ? "watch" : "normal";
    const gap = Math.round(L.warn - t), over = Math.round(t - L.warn);
    const advice = {
      normal: "",
      watch: `${gap > 0 ? gap + " °C below" : "at"} its ${L.warn} °C limit`,
      high: `${over} °C over its ${L.warn} °C limit — ${L.note}`,
      critical: `past its ${L.crit} °C critical point — ${L.note}; act now`,
    }[state];
    return { name, t, limits: L, pos, colour: heat(pos), stateColour: STATE[state] || null, state, label: LABEL[state], advice };
  }

  // State colours, shared with the stylesheet's --st-watch / --st-high / --st-crit: the ramp near, over and past a limit.
  const STATE = { watch: "#E8E233", high: "#E3A02C", critical: "#DC4223" };

  return { STATE, LIMITS, WATCH_MARGIN, HEAT, RAMP_CSS, POS_WARN, POS_CRIT, heat, position, assess };
})();
