export type CurrencyCode = "USD" | "THB" | "JPY" | "HKD" | "EUR" | "INR";
export type MarketRegion = "US" | "TH" | "EU" | "JP" | "CN" | "IN";
export type StrategyGroup = "เติบโต (Growth)" | "ปันผล (Dividend)" | "สมดุล/อื่นๆ (Core)" | "Magnificent Growth" | "Cash Flow Machine";
export type PayoutFreq = "Monthly" | "Quarterly" | "Semi-Annual" | "Annual" | "None";

export interface StockHolding {
  sym: string;
  yahooSym: string; // e.g., NVDA, PTT.BK, 9983.T, 0700.HK, MC.PA, RELIANCE.NS
  name: string;
  market: MarketRegion;
  exchange: string;
  ccy: CurrencyCode;
  group: StrategyGroup;
  shares: number;
  cost: number;
  price: number;
  dayChg: number;
  mktCap: string;
  eps: number;
  pe: number;
  high52: number;
  low52: number;
  yield: number;
  freq: PayoutFreq;
  beta: number;
  rateSens: number;
  stance?: string;
  bull?: string;
  bear?: string;
}

export interface WatchlistItem {
  sym: string;
  yahooSym: string;
  name: string;
  market: MarketRegion;
  exchange: string;
  ccy: CurrencyCode;
  group: StrategyGroup;
  price: number;
  dayChg: number;
  mktCap: string;
  eps: number;
  pe: number;
  fwdPe?: number;
  high52: number;
  low52: number;
  yield: number;
  freq: PayoutFreq;
  beta: number;
  targetEntry: number;
  note: string;
  catalyst: string;
}

export interface MacroEvent {
  id: string;
  title: string;
  date: string;
  cat: "AI & Tech" | "Macro / Fed" | "Defensive";
  impact: number; // -10 to +10
  prob: number;   // 0 to 100
  affected: string[];
  summary: string;
  action: string;
  sourceLabel: string;
  sourceUrl: string;
}

export interface FxRates {
  USD: number;
  THB: number;
  JPY: number;
  HKD: number;
  EUR: number;
  INR: number;
}
