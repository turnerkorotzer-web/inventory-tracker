// Inventory Tracker — seed data for a shooting team / club operation

export const ATHLETES = [
  { id: "ath-roche",      name: "Roche, Benjamin",     short: "B. Roche",      squad: "rifle",  color: "blue"   },
  { id: "ath-vawter",     name: "Vawter, Micah",       short: "M. Vawter",     squad: "rifle",  color: "amber"  },
  { id: "ath-mendel",     name: "Mendel, Levi",        short: "L. Mendel",     squad: "rifle",  color: "purple" },
  { id: "ath-trainor",    name: "Trainor, Clare",      short: "C. Trainor",    squad: "rifle",  color: "green"  },
  { id: "ath-masslich",   name: "Masslich, Zakira",    short: "Z. Masslich",   squad: "rifle",  color: "blue"   },
  { id: "ath-kube",       name: "Kube, Katherine",     short: "K. Kube",       squad: "rifle",  color: "amber"  },
  { id: "ath-giambone",   name: "Giambone, Sofia",     short: "S. Giambone",   squad: "pistol", color: "purple" },
  { id: "ath-golden",     name: "Golden, Jillian",     short: "J. Golden",     squad: "pistol", color: "green"  },
  { id: "ath-bentley",    name: "Bentley, Monica",     short: "M. Bentley",    squad: "pistol", color: "blue"   },
  { id: "ath-kobach",     name: "Kobach, Reagan",      short: "R. Kobach",     squad: "pistol", color: "amber"  },
  { id: "ath-miller",     name: "Miller, Maya",        short: "M. Miller",     squad: "pistol", color: "purple" },
  { id: "ath-woodward",   name: "Woodward, Frederick", short: "F. Woodward",   squad: "pistol", color: "green"  },
  { id: "ath-montgomery", name: "Montgomery, Abigail", short: "A. Montgomery", squad: "pistol", color: "blue"   },
]

export const TEAM = [
  { id: "u1", name: "Maya Chen",      initials: "MC", color: "blue",   role: "Admin",   active: true },
  { id: "u2", name: "Devon Park",     initials: "DP", color: "amber",  role: "Coach",   active: true },
  { id: "u3", name: "Riley Thompson", initials: "RT", color: "purple", role: "Coach",   active: true },
  { id: "u4", name: "Sam Ortiz",      initials: "SO", color: "green",  role: "Armorer", active: true },
]

export const CATALOG_RAW = [
  ["CC_H&N_.177_.53_4.49",           "Air Pellets",       "Either, Rifle Recommended",   500, 9.30,  9.50, 12.00, "Champion's Choice", "H&N",               ".177", "0.53 g", "4.49 mm", "",              100, 29],
  ["CC_H&N_.177_.53_4.50",           "Air Pellets",       "Either, Rifle Recommended",   500, 9.30,  9.50, 12.00, "Champion's Choice", "H&N",               ".177", "0.53 g", "4.50 mm", "",              100,  9],
  ["RWS_R10_.177_.45_4.49-19",       "Air Pellets",       "Either, Pistol Recommended",  500, 15.10, 15.25, 19.75, "RWS",              "R10",               ".177", "0.45 g", "4.49 mm", "",               50, 37],
  ["RWS_R10_.177_.45_4.50-18",       "Air Pellets",       "Either, Pistol Recommended",  500, 15.10, 15.25, 19.75, "RWS",              "R10",               ".177", "0.45 g", "4.50 mm", "",               50, 24],
  ["RWS_R10_.177_.53_4.49-15",       "Air Pellets",       "Either, Rifle Recommended",   500, 15.10, 15.25, 19.75, "RWS",              "R10",               ".177", "0.53 g", "4.49 mm", "",              150, 44],
  ["RWS_R10_.177_.53_4.50-14",       "Air Pellets",       "Either, Rifle Recommended",   500, 15.10, 15.25, 19.75, "RWS",              "R10",               ".177", "0.53 g", "4.50 mm", "",               50, 41],
  ["RWS_Meisterkugeln_.177_.45_4.50","Air Pellets",       "Either, Pistol Recommended",  500, 10.60, 10.75, 13.75, "RWS",              "Meisterkugeln",     ".177", "0.45 g", "4.50 mm", "",              150, 11],
  ["RWS_Meisterkugeln_.177_.53_4.50","Air Pellets",       "Either, Rifle Recommended",   500, 10.60, 10.75, 13.75, "RWS",              "Meisterkugeln",     ".177", "0.53 g", "4.50 mm", "",              500, 41],
  ["RWS_Hobby_.177_.45_4.50",        "Air Pellets",       "Either",                      300, 5.60,  5.75,  7.50, "RWS",              "Hobby",             ".177", "0.45 g", "4.50 mm", "",              250, 31],
  ["JSB_MatchDiablo_.177_.52_4.49",  "Air Pellets",       "Either, Rifle Recommended",   500, 15.40, 15.50, 20.00, "JSB",              "Match Diablo",      ".177", "0.52 g", "4.49 mm", "",               70, 22],
  ["CCI_GreenTag_.22LR_40_1070",     "Gunpowder Rounds",  "Either, Rifle Recommended",   100, 24.40, 24.50, 31.75, "CCI",              "Green Tag",         ".22LR","40 gr",  "",        "1070 fps",      100, 16],
  ["CCI_PistolMatch_.22LR_40_1070",  "Gunpowder Rounds",  "Pistol Recommended",           50, 13.80, 14.00, 18.00, "CCI",              "Pistol Match",      ".22LR","40 gr",  "",        "1070 fps",       50,  0],
  ["CCI_Standard_.22LR_40_1070",     "Gunpowder Rounds",  "Either",                      100, 11.20, 11.25, 14.75, "CCI",              "Standard Velocity", ".22LR","40 gr",  "",        "1070 fps",       50,  2],
  ["RWS_RifleMatch_.22LR_40_1083",   "Gunpowder Rounds",  "Either, Rifle Recommended",    50, 14.30, 14.50, 18.75, "RWS",              "Rifle Match",       ".22LR","40 gr",  "",        "1083 fps",       30,  7],
  ["SK_StandardPlus_.22LR_40_1073",  "Gunpowder Rounds",  "Either",                       50, 9.60,  9.75, 12.50, "SK",               "Standard Plus",     ".22LR","40 gr",  "",        "1073 fps",       50, 37],
  ["Eley_Target_.22LR_40_1000",      "Gunpowder Rounds",  "Either",                       50, 8.20,  8.25, 10.75, "Eley",             "Target",            ".22LR","40 gr",  "",        "1000-1090 fps",  50, 10],
  ["Eley_Club_.22LR_40_1040",        "Gunpowder Rounds",  "Either",                       50, 9.60,  9.75, 12.50, "Eley",             "Club",              ".22LR","40 gr",  "",        "1040-1085 fps",  50,  0],
  ["Eley_BullseyePistolX_.22LR_40_880","Gunpowder Rounds","Pistol Recommended",           50, 9.60,  9.75, 12.50, "Eley",             "Bullseye Pistol X", ".22LR","40 gr",  "",        "880-959 fps",    50,  1],
  ["Eley_Match_.22LR_40_1040",       "Gunpowder Rounds",  "Either",                       50, 18.60, 18.75, 24.25, "Eley",            "Match",             ".22LR","40 gr",  "",        "1040-1085 fps",  50, 50],
]

const TEAM_DIST = {
  "RWS_R10_.177_.45_4.49-19":        { "ath-vawter": 4, "ath-giambone": 2, "ath-golden": 7, "ath-kobach": 5, "ath-miller": 9, "ath-woodward": 2 },
  "RWS_R10_.177_.45_4.50-18":        { "ath-vawter": 2, "ath-bentley": 3, "ath-kobach": 1, "ath-montgomery": 6 },
  "RWS_R10_.177_.53_4.49-15":        { "ath-roche": 6, "ath-vawter": 2, "ath-mendel": 5, "ath-masslich": 4 },
  "RWS_R10_.177_.53_4.50-14":        { "ath-mendel": 1, "ath-trainor": 5, "ath-masslich": 10, "ath-kube": 5 },
  "JSB_MatchDiablo_.177_.52_4.49":   { "ath-vawter": 4 },
  "CCI_GreenTag_.22LR_40_1070":      { "ath-vawter": 3, "ath-masslich": 1 },
  "CCI_Standard_.22LR_40_1070":      { "ath-vawter": 2 },
  "SK_StandardPlus_.22LR_40_1073":   { "ath-roche": 11, "ath-vawter": 2, "ath-mendel": 4, "ath-masslich": 2 },
  "Eley_Target_.22LR_40_1000":       { "ath-roche": 5, "ath-vawter": 1, "ath-mendel": 1, "ath-trainor": 1, "ath-masslich": 1, "ath-kube": 1 },
  "Eley_BullseyePistolX_.22LR_40_880":{ "ath-golden": 1 },
  "Eley_Match_.22LR_40_1040":        { "ath-roche": 10, "ath-vawter": 10 },
}

function buildCatalog() {
  return CATALOG_RAW.map(([sku, type, gun, qtyPerUnit, cost, wholesale, retail, brand, variety, caliber, weight, diameter, speed, origNimrod, soldNimrod]) => {
    const dist = TEAM_DIST[sku] || {}
    const totalDistributed = Object.values(dist).reduce((a, b) => a + b, 0)
    const teamInitial = Math.max(0, totalDistributed + (totalDistributed > 0 ? Math.ceil(totalDistributed * 0.35) : 0))
    const teamQty = teamInitial - totalDistributed
    return {
      sku, type, gun, brand, variety, caliber, weight, diameter, speed,
      qtyPerUnit, cost, wholesale, retail,
      barcode: "",
      name: `${brand} ${variety}`,
      nimrodQty:      origNimrod - soldNimrod,
      nimrodPar:      Math.max(20, Math.ceil(origNimrod * 0.35)),
      nimrodOriginal: origNimrod,
      teamQty,
      teamPar:        Math.max(2, Math.ceil(totalDistributed * 0.5)),
      teamInitial,
    }
  })
}

export const ITEMS_SEED = buildCatalog()

function rng(seed) {
  const x = Math.sin(seed * 9999 + 1) * 10000
  return x - Math.floor(x)
}

export function seedTransactions() {
  const txs = []
  const now = Date.now()
  const DAY = 86400000
  let id = 1
  const mkId = () => "t" + (id++).toString(36)

  CATALOG_RAW.forEach((row, idx) => {
    const sku = row[0]
    const orig = row[13]
    txs.push({
      id: mkId(), time: now - (120 * DAY) + idx * 60_000,
      ledger: "nimrod", type: "in",
      sku, name: row[7] + " " + row[8],
      qty: orig, user: "u4",
      note: "Initial stock — season opening",
    })
  })

  CATALOG_RAW.forEach((row, idx) => {
    const [sku, , , , , , , brand, variety] = row
    let remaining = row[14]
    let attempts = 0
    while (remaining > 0 && attempts < 200) {
      attempts++
      const r = rng(idx * 17 + attempts)
      const bucket = rng(idx * 13 + attempts * 3)
      let day
      if (bucket < 0.55)      day = Math.floor(rng(idx + attempts * 5) * 14)
      else if (bucket < 0.85) day = 14 + Math.floor(rng(idx + attempts * 7) * 31)
      else                    day = 45 + Math.floor(rng(idx + attempts * 11) * 35)
      const take = Math.min(remaining, 1 + Math.floor(r * 4))
      txs.push({
        id: mkId(),
        time: now - day * DAY + Math.floor(rng(idx + day + attempts) * DAY),
        ledger: "nimrod", type: "out",
        sku, name: brand + " " + variety,
        qty: -take,
        user: TEAM[Math.floor(rng(idx + day + 1) * TEAM.length)].id,
        note: "Retail sale",
      })
      remaining -= take
    }
  })

  Object.entries(TEAM_DIST).forEach(([sku, dist], si) => {
    const meta = CATALOG_RAW.find(r => r[0] === sku)
    const name = meta ? meta[7] + " " + meta[8] : sku
    const teamInit = Object.values(dist).reduce((a, b) => a + b, 0)
    const buffer = Math.ceil(teamInit * 0.35)
    if (teamInit + buffer > 0) {
      txs.push({
        id: mkId(), time: now - 100 * DAY + si * 90_000,
        ledger: "team", type: "in",
        sku, name, qty: teamInit + buffer,
        user: "u2", note: "Team pool stocked from Nimrod",
      })
    }
    Object.entries(dist).forEach(([athId, count], ai) => {
      let left = count
      let attempts = 0
      while (left > 0 && attempts < 60) {
        attempts++
        const bucket = rng(si * 23 + ai * 7 + attempts * 3)
        let day
        if (bucket < 0.5)       day = Math.floor(rng(si + ai + attempts) * 14)
        else if (bucket < 0.8)  day = 14 + Math.floor(rng(si + ai * 3 + attempts) * 31)
        else                    day = 45 + Math.floor(rng(si + ai * 5 + attempts) * 45)
        const take = Math.min(left, 1 + Math.floor(rng(si + ai + attempts + 1) * 3))
        txs.push({
          id: mkId(),
          time: now - day * DAY + Math.floor(rng(si + ai + day + attempts) * DAY),
          ledger: "team", type: "out",
          sku, name, qty: -take,
          athlete: athId, user: "u2",
          note: "Distributed to athlete",
        })
        left -= take
      }
    })
  })

  txs.push({
    id: mkId(), time: now - 9 * DAY,
    ledger: "nimrod", type: "audit",
    sku: "Eley_Match_.22LR_40_1040", name: "Eley Match",
    qty: 0, user: "u1", note: "Cycle count — match",
  })
  txs.push({
    id: mkId(), time: now - 4 * DAY,
    ledger: "team", type: "audit",
    sku: "SK_StandardPlus_.22LR_40_1073", name: "SK Standard Plus",
    qty: 0, user: "u2", note: "Pre-match audit",
  })

  return txs.sort((a, b) => b.time - a.time)
}

export const EXTERNAL_API = {
  "4014886100143": { sku: "Lapua_Center-X_.22LR_40_1073",      brand: "Lapua", variety: "Center-X",      caliber: ".22LR", weight: "40 gr",   diameter: "",        speed: "1073 fps",  type: "Gunpowder Rounds", gun: "Either, Rifle Recommended",  qtyPerUnit: 50,  cost: 21.0, wholesale: 21.5, retail: 27.5 },
  "4014886101140": { sku: "Lapua_Polar_Biathlon_.22LR_40_1066", brand: "Lapua", variety: "Polar Biathlon", caliber: ".22LR", weight: "40 gr",   diameter: "",        speed: "1066 fps",  type: "Gunpowder Rounds", gun: "Either, Rifle Recommended",  qtyPerUnit: 50,  cost: 23.0, wholesale: 23.5, retail: 29.5 },
  "4022842043115": { sku: "RWS_R10_.177_.45_4.51",             brand: "RWS",   variety: "R10",            caliber: ".177",  weight: "0.45 g",  diameter: "4.51 mm", speed: "",          type: "Air Pellets",      gun: "Either, Pistol Recommended", qtyPerUnit: 500, cost: 15.1, wholesale: 15.25, retail: 19.75 },
  "9415080001157": { sku: "JSB_Exact_.177_.547_4.52",          brand: "JSB",   variety: "Exact",          caliber: ".177",  weight: "0.547 g", diameter: "4.52 mm", speed: "",          type: "Air Pellets",      gun: "Either, Rifle Recommended",  qtyPerUnit: 500, cost: 14.0, wholesale: 14.25, retail: 18.50 },
}

export function lookupBarcode(barcode) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const hit = EXTERNAL_API[barcode]
      if (hit) resolve({ ...hit, barcode })
      else reject(new Error("Not found"))
    }, 650 + Math.random() * 500)
  })
}

export function fmtTime(ts)     { return new Date(ts).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false }) }
export function fmtDate(ts)     { return new Date(ts).toLocaleDateString([], { month: "short", day: "numeric" }) }
export function fmtDateTime(ts) { return fmtDate(ts) + " " + fmtTime(ts) }
export function fmtRelative(ts) {
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return s + "s ago"
  const m = Math.floor(s / 60); if (m < 60) return m + "m ago"
  const h = Math.floor(m / 60); if (h < 24) return h + "h ago"
  const d = Math.floor(h / 24); if (d < 7)  return d + "d ago"
  return fmtDate(ts)
}

export function userById(id, users) {
  const list = users || TEAM
  return list.find(u => u.id === id) || list[0] || TEAM[0]
}

export function athleteById(id, athletes) {
  const list = athletes || ATHLETES
  return list.find(a => a.id === id)
}

export function getQty(item, ledger) {
  if (ledger === "nimrod") return item.nimrodQty
  if (ledger === "team")   return item.teamQty
  return item.nimrodQty + item.teamQty
}

export function getPar(item, ledger) {
  if (ledger === "nimrod") return item.nimrodPar
  if (ledger === "team")   return item.teamPar
  return item.nimrodPar + item.teamPar
}

export function stockLevel(item, ledger) {
  const qty = getQty(item, ledger)
  const par = getPar(item, ledger)
  if (qty <= 0) return "out"
  if (qty < par * 0.3) return "low"
  if (qty < par * 0.7) return "mid"
  return "ok"
}

export const LEDGER_LABELS = {
  nimrod: { label: "Nimrod",  sub: "Retail / shelf stock",  accent: "#22c55e", short: "N" },
  team:   { label: "Team",    sub: "Athlete pool",          accent: "#3b82f6", short: "T" },
  all:    { label: "All",     sub: "Combined totals",       accent: "#a855f7", short: "A" },
}

export function startOfDay(ts) { const d = new Date(ts); d.setHours(0,0,0,0); return d.getTime() }
export function endOfDay(ts)   { const d = new Date(ts); d.setHours(23,59,59,999); return d.getTime() }
export function toInput(ts)    { const d = new Date(ts); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0") }
export function fromInput(s)   { if (!s) return null; const [y,m,d] = s.split("-").map(Number); return new Date(y, m-1, d).getTime() }

export function findItem(items, code) {
  if (!code) return null
  const c = code.trim()
  return items.find(i => i.sku === c) || items.find(i => i.barcode && i.barcode === c) || null
}
