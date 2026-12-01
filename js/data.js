/* Mock data for the prototype. Shapes follow the view models in app/main/routes.py and app/interfaces/ui.py:
   tables are {columns:[{label, align, unit}], rows:[{cells:[value | {value, tone, unit, kind, fraction}], state, me, total}]}. */

window.DATA = {
  identity: { name: "gx3-33201", ip: "10.105.1.3", user: "igor" },

  // Header link indicators: state is ok | warn | bad | absent (base.html, link.state).
  comms: [
    { key: "bmc", name: "BMC", state: "bad", detail: "fan fault",
      rows: [["Address", "10.105.1.4", false], ["IPMI", "answering", false], ["Fans", "FAN2 stopped", true], ["PSU 1", "no input", true]] },
    { key: "d3", name: "d3", state: "absent", detail: "not found",
      rows: [["Host agent", "not heard from", true], ["Last contact", "never", false]] },
    { key: "smc", name: "SMC", state: "ok", detail: "touch",
      rows: [["Firmware", "3.4.0-rc2", false], ["Uptime", "6 d 4 h", false], ["Touch", "connected", false]] },
  ],

  host: { state: "up", polled: "2 s ago" },

  powerFaults: [
    ["PSU 1", "no input", "dang"],
    ["FAN2", "0 RPM", "dang"],
    ["CPU1 VR", "1.82 V", "warn"],
  ],

  hostNics: {
    columns: [{ label: "Adapter" }, { label: "Address" }, { label: "Link" }, { label: "Speed", align: "right" }],
    rows: [
      { cells: ["eth_mgmt", "10.105.1.3", { value: "up" }, { value: "1", unit: "Gb/s" }] },
      { cells: ["d3net", { value: "", absent: "unknown" }, { value: "down", tone: "warn" }, { value: "" , absent: "—"}] },
      { cells: ["media A", "10.20.0.31", "up", { value: "100", unit: "Gb/s" }] },
      { cells: ["media B", "10.21.0.31", "up", { value: "100", unit: "Gb/s" }] },
    ],
  },

  peers: {
    columns: [{ label: "Name" }, { label: "Model" }, { label: "Address" }, { label: "Seen", align: "right" }],
    rows: [
      { me: true, cells: ["gx3-33201", "GX 3", "10.105.1.3", "this SMC"] },
      { cells: ["WIN-01010", "EX 2", "10.105.1.11", "now"] },
      { cells: ["gx3-33198", "GX 3", "10.105.1.7", "now"] },
      { cells: ["gx3-33164", "GX 3", "10.105.1.9", "10 s ago"] },
      { cells: ["vx4-20871", "VX 4", "10.105.1.21", "now"] },
      { cells: ["rx3-10442", "RX 3", "10.105.1.30", "2 min ago"], state: "off" },
    ],
  },

  power: { inW: 412, outW: 386 },
  powerDerived: {
    columns: [{ label: "" }, { label: "", align: "right" }],
    header: false,
    rows: [
      { cells: ["Efficiency", { value: "93.7", unit: "%" }] },
      { cells: ["Heat to room", { value: "88", unit: "BTU/h" }] },
      { cells: ["Carbon, today", { value: "1.21", unit: "kg" }] },
    ],
  },
  psus: {
    columns: [{ label: "Supply" }, { label: "State" }, { label: "In", align: "right" }, { label: "Out", align: "right" }],
    rows: [
      { cells: ["PSU 1", { value: "no input", tone: "dang" }, { value: "0", unit: "W" }, { value: "0", unit: "W" }] },
      { cells: ["PSU 2", "ok", { value: "412", unit: "W" }, { value: "386", unit: "W" }] },
    ],
  },
  // Every temperature reading, in one place: the Thermal card, Other Sensors and the host LCD tiles all read these.
  temps: [
    { name: "Inlet", t: 24 }, { name: "CPU 1", t: 61 }, { name: "CPU 2", t: 58 },
    { name: "GPU", t: 79 }, { name: "Exhaust", t: 41 }, { name: "PCH", t: 52 },
  ],
  thermal: {
    columns: [{ label: "Sensor" }, { label: "Reading", align: "right" }],
    rows: [
      { cells: ["Inlet", { value: "24", unit: "°C" }] },
      { cells: ["CPU 1", { value: "61", unit: "°C" }] },
      { cells: ["CPU 2", { value: "58", unit: "°C" }] },
      { cells: ["GPU", { value: "79", unit: "°C", tone: "warn" }] },
      { cells: ["Exhaust", { value: "41", unit: "°C" }] },
    ],
  },
  fans: {
    columns: [{ label: "Fan" }, { label: "Duty" }, { label: "Speed", align: "right" }],
    rows: [
      { cells: ["FAN1", { value: "62%", kind: "bar", fraction: 0.62 }, { value: "8 400", unit: "RPM" }] },
      { cells: ["FAN2", { value: "0%", kind: "bar", fraction: 0, tone: "dang" }, { value: "0", unit: "RPM", tone: "dang" }] },
      { cells: ["FAN3", { value: "64%", kind: "bar", fraction: 0.64 }, { value: "8 520", unit: "RPM" }] },
      { cells: ["FAN4", { value: "88%", kind: "bar", fraction: 0.88, tone: "warn" }, { value: "11 900", unit: "RPM" }] },
    ],
  },
  energy: {
    columns: [{ label: "Period" }, { label: "Energy", align: "right" }],
    rows: [
      { cells: ["Last hour", { value: "0.41", unit: "kWh" }] },
      { cells: ["Today", { value: "6.83", unit: "kWh" }] },
      { cells: ["This month", { value: "271", unit: "kWh" }] },
    ],
  },
  rails: {
    columns: [{ label: "Rail" }, { label: "Reading", align: "right" }],
    rows: [
      { cells: ["12 V", { value: "12.06", unit: "V" }] },
      { cells: ["5 V", { value: "5.02", unit: "V" }] },
      { cells: ["3.3 V", { value: "3.31", unit: "V" }] },
      { cells: ["CPU1 VR", { value: "1.82", unit: "V", tone: "warn" }] },
    ],
  },
  other: {
    columns: [{ label: "Sensor" }, { label: "Reading", align: "right" }],
    rows: [
      { cells: ["Intrusion", "closed"] },
      { cells: ["Battery", { value: "3.02", unit: "V" }] },
    ],
  },
  chassis: {
    columns: [{ label: "" }, { label: "", align: "right" }],
    header: false,
    rows: [
      { cells: ["System power", "on"] },
      { cells: ["Power fault", { value: "PSU 1", tone: "dang" }] },
      { cells: ["Cooling fault", { value: "FAN2", tone: "dang" }] },
      { cells: ["Front panel lockout", "inactive"] },
      { cells: ["Identify LED", "off"] },
    ],
  },
  fleet: {
    columns: [{ label: "Server" }, { label: "Model" }, { label: "Draw", align: "right" }],
    rows: [
      { me: true, cells: ["gx3-33201", "GX 3", { value: "412", unit: "W" }] },
      { cells: ["gx3-33198", "GX 3", { value: "398", unit: "W" }] },
      { cells: ["gx3-33164", "GX 3", { value: "405", unit: "W" }] },
      { cells: ["vx4-20871", "VX 4", { value: "611", unit: "W" }] },
      { total: true, cells: ["Total", "4 servers", { value: "1 826", unit: "W" }] },
    ],
  },

  smc: {
    mode: "dhcp", ip: "10.105.1.3/24", gateway: "",
    firmware: "3.4.0-rc2", hardware: "rock3a rev B", platform: "MK2", api: "3.0.0",
    capabilities: [["has_lcd", "true"], ["has_touch", "true"], ["lan_leds", ""], ["machine", "true"], ["operations", "true"],
                   ["set_lcd_content", "true"], ["status", "true"], ["update", "true"]],
    led: { mode: "Static", colour: "#6BFFDC" },
    bmc: { reachable: true, address: "10.105.1.4", user: "ADMIN", password: "•••• (shown on the server)" },
  },

  logs: {
    "Startup Log (syslog)": [
      "Nov 30 06:21:58 smc kernel: Booting Linux on physical CPU 0x0",
      "Nov 30 06:21:59 smc systemd[1]: Started smc_display.service - SMC LCD compositor.",
      "Nov 30 06:22:01 smc smc_touchd[311]: touch controller ready (raystar rfb4700c9)",
      "Nov 30 06:22:03 smc remora_server[402]: listening on 0.0.0.0:80",
      "Nov 30 06:22:07 smc smc_paneld[415]: published panel mesh (1404 bytes)",
      "Nov 30 06:22:09 smc ipmi[402]: FAN2 reading 0 RPM — below lower critical",
      "Nov 30 06:22:09 smc ipmi[402]: PSU1 status: AC lost",
    ],
    "Remote Manager (remora_server.log)": [
      "2026-11-30 06:22:03 INFO  remora_server: Remote Manager 3.4.0-rc2 starting",
      "2026-11-30 06:22:04 INFO  mesh: 6 peers discovered on eth_mgmt",
      "2026-11-30 06:24:41 WARN  fan_guard: FAN2 stalled, raising remaining fans to 88%",
      "2026-11-30 06:30:00 INFO  lcd: layout banner,net,mesh,power,fan2,host,parts",
    ],
  },

  // Panel store (lcd.html). pu = panel units (295 px each); on = null means the panel has no on/off switch.
  panels: [
    { id: "banner", file: "banner.html", pu: 1, pinned: true, on: true, bytes: 1167, mtime: "2026-11-30 04:55:26" },
    { id: "net",    file: "panel-network.html", pu: 1, on: false, bytes: 1302, mtime: "2026-11-30 04:55:30" },
    { id: "mesh",   file: "panel-mesh.html",    pu: 1, on: true,  bytes: 1404, mtime: "2026-11-30 06:22:07" },
    { id: "power",  file: "panel-power.html",   pu: 1, on: false, bytes: 1288, mtime: "2026-11-30 04:55:31" },
    { id: "fan2",   file: "panel-fan2.html",    pu: 1, on: false, bytes: 990,  mtime: "2026-11-30 06:24:41" },
    { id: "host",   file: "panel-host.html",    pu: 2, on: true,  bytes: 2210, mtime: "2026-11-30 04:55:33" },
    { id: "parts",  file: "panel-parts.html",   pu: 1, on: true,  bytes: 1214, mtime: "2026-11-30 04:54:12" },
  ],
  panelUnitsTotal: 4,
};
