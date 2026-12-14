import { CurrencyCode, FxRates, StockHolding } from "./types";

export const DEFAULT_FX: FxRates = {
  USD: 33.921,
  THB: 1.0,
  JPY: 0.2135,
  HKD: 4.326,
  EUR: 37.182,
  INR: 0.40,
};

export const CCY_SYM: Record<CurrencyCode, string> = {
  USD: "$",
  THB: "฿",
  JPY: "¥",
  HKD: "HK$",
  EUR: "€",
  INR: "₹",
};

export function toThb(amount: number, ccy: CurrencyCode, fx: FxRates = DEFAULT_FX): number {
  return amount * (fx[ccy] ?? fx.USD);
}

export function formatDisplayMoney(thbVal: number, displayCcy: "THB" | "USD", fx: FxRates = DEFAULT_FX): string {
  const val = displayCcy === "THB" ? thbVal : thbVal / fx.USD;
  const prefix = displayCcy === "THB" ? "฿" : "$";
  const dec = displayCcy === "THB" ? 0 : 2;
  const formatted = Math.abs(val).toLocaleString("en-US", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  });
  return `${val < 0 ? "-" : ""}${prefix}${formatted}`;
}

export function formatNativePrice(price: number, ccy: CurrencyCode): string {
  const sym = CCY_SYM[ccy] || "$";
  const dec = ccy === "JPY" ? 0 : 2;
  return sym + Number(price).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

export interface EnrichedHolding extends StockHolding {
  valThb: number;
  costThb: number;
  plThb: number;
  plPct: number;
  divThb: number;
  yoc: number;
  earningsYield: number;
  paybackYears: number | null;
  weightPct: number;
  range52Pct: number;
  distFromHigh52Pct: number;
}

export function computePortfolioSummary(holdings: StockHolding[], fx: FxRates) {
  let totalThb = 0;
  let totalCostThb = 0;
  let annualDivThb = 0;
  let growthThb = 0;
  let cfThb = 0;
  const marketBuckets: Record<string, number> = {};

  // First pass to compute total value
  const rawVals = holdings.map((h) => ({
    h,
    valThb: toThb(h.shares * h.price, h.ccy, fx),
    costThb: toThb(h.shares * h.cost, h.ccy, fx),
  }));
  totalThb = rawVals.reduce((s, x) => s + x.valThb, 0);
  totalCostThb = rawVals.reduce((s, x) => s + x.costThb, 0);

  let weightedBetaSum = 0;
  let weightedRateSensSum = 0;
  let weightedPeSum = 0;
  let peWeightThb = 0;
  let hhiSum = 0;
  let maxWeightPct = 0;
  let topSymbol = "-";

  const enriched: EnrichedHolding[] = rawVals.map(({ h, valThb, costThb }) => {
    const plThb = valThb - costThb;
    const plPct = costThb > 0 ? (plThb / costThb) * 100 : 0;
    const divThb = valThb * ((h.yield || 0) / 100);
    const yoc = h.cost > 0 ? (((h.price * (h.yield || 0)) / 100) / h.cost) * 100 : 0;
    const earningsYield = h.pe > 0 ? 100 / h.pe : 0;
    const paybackYears = (h.yield || 0) > 0 ? 100 / h.yield : null;
    const weightPct = totalThb > 0 ? (valThb / totalThb) * 100 : 0;

    const span52 = (h.high52 || h.price) - (h.low52 || h.price);
    const range52Pct = span52 > 0 ? Math.min(100, Math.max(0, ((h.price - (h.low52 || h.price)) / span52) * 100)) : 50;
    const distFromHigh52Pct = h.high52 > 0 ? ((h.price - h.high52) / h.high52) * 100 : 0;

    annualDivThb += divThb;
    if (h.group === "เติบโต (Growth)" || h.group === "Magnificent Growth") growthThb += valThb;
    else cfThb += valThb;
    marketBuckets[h.market] = (marketBuckets[h.market] || 0) + valThb;

    if (totalThb > 0) {
      const wFrac = valThb / totalThb;
      weightedBetaSum += (h.beta || 1) * wFrac;
      weightedRateSensSum += (h.rateSens ?? -0.5) * wFrac;
      hhiSum += (wFrac * 100) * (wFrac * 100);
      if (weightPct > maxWeightPct) {
        maxWeightPct = weightPct;
        topSymbol = h.sym;
      }
    }
    if (h.pe > 0 && valThb > 0) {
      weightedPeSum += h.pe * valThb;
      peWeightThb += valThb;
    }

    return {
      ...h,
      valThb,
      costThb,
      plThb,
      plPct,
      divThb,
      yoc,
      earningsYield,
      paybackYears,
      weightPct,
      range52Pct,
      distFromHigh52Pct,
    };
  });

  const totalPLThb = totalThb - totalCostThb;
  const totalPLPct = totalCostThb > 0 ? (totalPLThb / totalCostThb) * 100 : 0;
  const portYield = totalThb > 0 ? (annualDivThb / totalThb) * 100 : 0;
  const portYoC = totalCostThb > 0 ? (annualDivThb / totalCostThb) * 100 : 0;
  const growthPct = totalThb > 0 ? (growthThb / totalThb) * 100 : 0;
  const cfPct = totalThb > 0 ? (cfThb / totalThb) * 100 : 0;
  const monthlyDivThb = annualDivThb / 12;
  const portPaybackYears = portYield > 0 ? 100 / portYield : null;
  const portfolioBeta = totalThb > 0 ? weightedBetaSum : 1.0;
  const portfolioRateSens = totalThb > 0 ? weightedRateSensSum : -0.5;
  const portfolioPe = peWeightThb > 0 ? weightedPeSum / peWeightThb : 0;
  const portfolioEarningsYield = portfolioPe > 0 ? 100 / portfolioPe : 0;
  const concentrationHhi = Math.round(hhiSum);

  return {
    enriched,
    totalThb,
    totalCostThb,
    totalPLThb,
    totalPLPct,
    annualDivThb,
    monthlyDivThb,
    portYield,
    portYoC,
    portPaybackYears,
    growthThb,
    cfThb,
    growthPct,
    cfPct,
    marketBuckets,
    portfolioBeta,
    portfolioRateSens,
    portfolioPe,
    portfolioEarningsYield,
    concentrationHhi,
    maxWeightPct,
    topSymbol,
  };
}

export function classifyPriceVsDividend(pe: number, yld: number) {
  if (yld >= 3.0 && pe > 0 && pe <= 20) return { label: "Sweet Spot: ถูก + ปันผลคุ้ม", tone: "pos" as const };
  if (yld >= 4.5 && pe > 20) return { label: "ปันผลสูง (เช็กดอกเบี้ย/P/E)", tone: "amber" as const };
  if (yld >= 2.0 && pe > 25) return { label: "ราคาตึงเมื่อเทียบปันผล", tone: "neg" as const };
  if (pe > 0 && pe <= 22 && yld < 2.0) return { label: "Growth ราคาน่าสะสม", tone: "teal" as const };
  return { label: "เน้นเติบโต (Capital Gain)", tone: "violet" as const };
}
