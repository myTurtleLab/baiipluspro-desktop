// profiles.js — default settings (PracCalc Financial 0.1.5).
//
// 'fincalc' keeps FinCalc 1.1.0's defaults, which its own tests check (4 decimals, dates 01-01-2020,
// one-variable statistics). 'pro' is what the app uses: the BA II PLUS PROFESSIONAL defaults from its
// guidebook — 2 decimals (p.4), dates 12-31-1990 (pp. 54, 77), statistics method LIN (p.66).

export const PROFILES = {
  fincalc: {
    decimals: 4, date: { m: 1, d: 1, y: 2020 }, rdt: { m: 1, d: 1, y: 2030 }, statModel: '1-V',
  },
  pro: {
    decimals: 2, date: { m: 12, d: 31, y: 1990 }, rdt: { m: 12, d: 31, y: 1990 }, statModel: 'LIN',
  },
};

export function profileOf(name) {
  return PROFILES[name] || PROFILES.fincalc;
}
