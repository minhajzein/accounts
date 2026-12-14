import api from "@/lib/axios";

/** Same shape as admin-api dailyReport totals (read-only for accounts). */
export interface DailyReportTotals {
  deliveredOrders: number;
  cancelledOrders: number;
  /** Missing on days calculated before this column existed. */
  refundedOrders?: number;
  totalRevenue: number;
  grossCommission: number;
  refundLoss: number;
  commission: number;
  deliveryMargin: number;
  gstToPlatform: number;
  gstToRestaurants: number;
  payableToRestaurants: number;
  payableToPartners: number;
  partnerBonus: number;
  expenses: number;
  refunded: number;
  finalBalance: number;
  /** Info only: offers + free delivery Pickfoo paid for. */
  offersByPlatform?: number;
  /** Info only: offer discounts restaurants paid for. */
  offersByRestaurants?: number;
  /** Razorpay instant-refund fees, recovered from restaurants. */
  refundFees?: number;
}

export interface DailyReportDay {
  dateKey: string;
  totals: DailyReportTotals;
  lineCount: number;
}

export interface DailyLedgerLine {
  time: string;
  type: string;
  reference: string;
  party: string;
  description: string;
  credit: number;
  debit: number;
}

/** Pickfoo went live on this day: no reports before it. */
export const LAUNCH_DATE_KEY = "2026-08-01";

export async function fetchDailyReportMonth(month: string): Promise<{
  month: string;
  days: DailyReportDay[];
  today: DailyReportDay | null;
}> {
  const { data } = await api.get("/accounts/daily-report", {
    params: { month },
    timeout: 60000,
  });
  return data.data;
}

export async function fetchDailyReportDay(dateKey: string): Promise<{
  dateKey: string;
  totals: DailyReportTotals;
  lines: DailyLedgerLine[];
}> {
  const { data } = await api.get(`/accounts/daily-report/day/${dateKey}`, {
    timeout: 60000,
  });
  return data.data;
}
