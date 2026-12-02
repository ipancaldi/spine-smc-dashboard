# SMC Remote Manager — BrandOS prototype

A clickable, static prototype of the SMC web UI (`remora_server_git/app/templates/v2`) restyled in Disguise BrandOS.
No build step, no dependencies, mock data only. Open `index.html` through any static server, or host it on GitHub Pages.

## Run it

```sh
cd spine-smc-dashboard          # the repo root, where index.html lives
python3 -m http.server 8000     # then open http://localhost:8000
```

### GitHub Pages

1. Push this folder to a repo (as the repo root, or as `/docs`).
2. Settings → Pages → Deploy from a branch → pick the branch and `/ (root)` or `/docs`.
3. The site is served at `https://<org>.github.io/<repo>/`. All paths are relative, so it works from a sub-path.

## What's in it

| Route | Mirrors | Try |
|---|---|---|
| `#status` | `v2/status.html` | Press and hold Power cycle; Blink This Server; Blink All (confirm dialog) |
| `#stats` | `v2/stats.html` | Live power sparkline; Enable Network Power (confirm dialog → fleet table) |
| `#smc` | `v2/smc.html` | View log, filter lines, switch log; Rear LED colour; Show credentials; reboot confirms |
| `#display`, `#display-live`, `#display-panels` | `v2/lcd.html` | Drag the glass to pan; Screensaver; move panels ← →; resize pu; On/Off |
| `#login`, `#signup`, `#about`, `#help` | the matching `v2/*.html` | Log in/out from the header menu — signed out, every control locks |

`screensaver.html` is the screensaver lab: the live glass running a browser port of the SMC's hyphal screensaver
(`remora_bins/smc_display/smc_genetic.cpp`) with BrandOS colours, speed, halo and seed controls, a readout of colonies, tips and
how much of the disguise mark has formed, and touch-to-wake. The same simulation runs in `#display-live` from the Screensaver button.

The host panel's temperature modules sit on Gray 900 with a heat aura behind the reading. Cool, the aura is a small blue
pool welling up from the bottom edge; as the reading climbs it brightens, rises, spreads and leans to one side, through green
and yellow to a wide red-orange aura when hot. The aura shows through a dotted grid (2 px dots on a 4 px pitch, the BrandOS Dots). It is five blurred lobes (core, halo, trailing wisp, plume, and a tongue that
only shows when hot), each sensor leans its own way, and the lobes drift out of step (they hold still when the system asks
for reduced motion). Each sensor has its own range
(CPU 30–100 °C, GPU 30–95 °C, inlet 15–45 °C), set in `TEMPS` in `js/lcd.js`.

Header: BMC / d3 / SMC link menus, identity menu, theme switch (dark ↔ light, remembered per browser).

## Temperature colour coding

Every temperature in the UI uses one scale, set in `js/temps.js`: the Thermal card, temperature rows in other cards (PCH
in Other Sensors) and the host panel's LCD tiles. Each sensor has a limit and a critical point; its colour comes from
where the reading sits against them, so yellow always means "at its limit" and red "past critical", whatever the part.

- States: Normal; Watch (close to its limit: 5 °C, or 2 °C for inlet air); High (over its limit); Critical (past its critical point).
- Each reading shows a heat-coloured dot, a level bar marked at the limit and critical point, and a state tag once it needs attention.
- The Thermal card lists what to keep an eye on first, with how far each reading is from its limit, what happens if it goes
  further, and a likely cause when one is visible (a stopped fan).
- The limits in `js/temps.js` are placeholders. On the SMC they should come from each sensor's IPMI thresholds
  (upper non-critical as the limit, upper critical as the critical point), which the BMC already reports.

## Files

```
index.html            shell: header, side nav, modal, toast (same markup as v2/base.html)
css/smc-v2.css        the production stylesheet — identical to app/static/css/smc-v2.css
css/inter.css         Inter embedded as a data URI, so the font renders on hosts that block font files
css/prototype.css     prototype-only: toast, nav badge, and the mock LCD surfaces (.lc-*)
js/temps.js           the one temperature scale: limits, states, heat colours
js/data.js            all mock data, shaped like the view models in routes.py / ui.py
js/pages.js           one renderer per template; UI.* mirror the ui.py macros (status, stat, bar, table, hold_button)
js/screensaver.js     the screensaver simulation (hyphal growth, runners filling the mark, decay, surges)
screensaver.html      the screensaver lab page
js/lcd.js             mock LCD panels at native size (295 px per pu × 280 px) and the 1424 × 280 live strip
js/app.js             hash router, theme, auth state, and every interaction
fonts/inter/          Inter variable (SIL OFL 1.1), bundled so nothing loads from the internet
```

## Implementing it in the firmware

Everything visual lives in `css/smc-v2.css`, which is already the file in the server
(`remora_server_git/app/static/css/smc-v2.css`, with `static/fonts/inter/`). Markup in `pages.js` matches the Jinja
templates class for class, so a change made here carries over by copying the CSS and the equivalent template lines.

What the server does differently from the prototype:

- **LCD previews** are PNGs rendered by `smc_display` (`/api/lcd/content/<id>/render.png`), drawn in the LCD's own theme
  (`/data/lcd-theme`, palette in `app/interfaces/tokens.py`). The prototype draws them as live HTML that follows the web theme.
  To get light previews on the device, the LCD's Light theme in `tokens.py` needs the same BrandOS values.
- **Theme** is a cookie (`smc_ui_theme`) read by `views.py`; the prototype uses localStorage.
- **Colour tokens**: `tokens.web_css()` injects the old palette first; `smc-v2.css` re-points those names to BrandOS.

## BrandOS rules applied

- Neutrals build structure: Gray 900 / 800 / 700 in dark, Gray 50 / white / Gray 200 in light.
- Accents carry state only: Green = ok/live, Yellow = warning, Orange = fault, Magenta Light (dark) / Purple (light) = selection and focus.
- On white, Green / Yellow / Orange never carry text (under 3:1): words stay Gray 900 and the accent rides on a dot or tint.
- One radius (4 px), a 4 px spacing rhythm, Inter only, no glows or gradients.
- The logomark is the official vector from the 2023 logo pack, filled with `currentColor`.
