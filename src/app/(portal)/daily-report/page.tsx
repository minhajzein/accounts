"use client";

import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Loader2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ExportExcelButton } from "@/components/ExportExcelButton";
import { downloadExcel } from "@/lib/export-excel";
import {
  fetchDailyReportDay,
  fetchDailyReportMonth,
  LAUNCH_DATE_KEY,
  type DailyReportDay,
  type DailyReportTotals,
} from "@/lib/api/daily-report";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});
const fmt = (n?: number | null) =>
  n == null || !Number.isFinite(n) ? "—" : money.format(n);

function istToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
}

/** "Mon, 01 Dec" */
function fmtDay(dateKey: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    weekday: "short",
    timeZone: "UTC",
  });
}

/** "01 Dec 2026" for Excel */
function fmtDate(dateKey: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

const COLUMNS: Array<{
  key: keyof DailyReportTotals;
  label: string;
  count?: boolean;
  strong?: boolean;
}> = [
  { key: "deliveredOrders", label: "Delivered", count: true },
  { key: "cancelledOrders", label: "Cancelled", count: true },
  { key: "refundedOrders", label: "Refunded orders", count: true },
  { key: "totalRevenue", label: "Total revenue" },
  { key: "commission", label: "Commission (net)" },
  { key: "deliveryMargin", label: "Delivery margin" },
  { key: "gstToPlatform", label: "GST to platform" },
  { key: "gstToRestaurants", label: "GST to restaurants" },
  { key: "payableToRestaurants", label: "Payable restaurants (ex GST)" },
  { key: "payableToPartners", label: "Payable partners (ex bonus)" },
  { key: "partnerBonus", label: "Partner bonus" },
  { key: "expenses", label: "Expenses" },
  { key: "refunded", label: "Refunded" },
  { key: "offersByPlatform", label: "Offers by Pickfoo (info)" },
  { key: "offersByRestaurants", label: "Offers by restaurants (info)" },
  { key: "refundFees", label: "Refund fees (recovered, info)" },
  { key: "finalBalance", label: "Final balance", strong: true },
];

export default function DailyReportPage() {
  const [month, setMonth] = useState(istToday().slice(0, 7));
  const [openDay, setOpenDay] = useState<string | null>(null);
  const minMonth = LAUNCH_DATE_KEY.slice(0, 7);

  const monthQuery = useQuery({
    queryKey: ["accounts-daily-report-month", month],
    queryFn: () => fetchDailyReportMonth(month),
    placeholderData: keepPreviousData,
  });

  const dayQuery = useQuery({
    queryKey: ["accounts-daily-report-day", openDay],
    queryFn: () => fetchDailyReportDay(openDay!),
    enabled: Boolean(openDay),
  });

  const rows: Array<DailyReportDay & { live?: boolean }> = useMemo(() => {
    const days = monthQuery.data?.days ?? [];
    const today = monthQuery.data?.today;
    return today ? [...days, { ...today, live: true }] : days;
  }, [monthQuery.data]);

  // Closed days only: today is still running.
  const closedRows = rows.filter((r) => !r.live);
  const totals = useMemo(() => {
    const t: Partial<Record<keyof DailyReportTotals, number>> = {};
    for (const r of closedRows) {
      for (const c of COLUMNS) t[c.key] = (t[c.key] ?? 0) + (r.totals[c.key] ?? 0);
    }
    return t;
  }, [closedRows]);

  const exportMonth = () =>
    downloadExcel({
      filename: `pickfoo-daily-report-${month}`,
      sheetName: "Daily report",
      sortByDate: (r) => r.dateKey,
      columns: [
        { header: "Date", value: (r) => fmtDate(r.dateKey) },
        ...COLUMNS.map((c) => ({
          header: c.label,
          value: (r: DailyReportDay) => r.totals[c.key] ?? 0,
        })),
      ],
      rows: closedRows,
    });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Daily report</h2>
        <p className="text-sm text-white/50">
          Each IST day is closed at 24:00. Click a day to see every credit and
          debit.
        </p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Label className="text-[11px] text-white/40">Month</Label>
          <Input
            type="month"
            value={month}
            min={minMonth}
            max={istToday().slice(0, 7)}
            onChange={(e) => {
              if (!e.target.value) return;
              setMonth(e.target.value < minMonth ? minMonth : e.target.value);
              setOpenDay(null);
            }}
            className="h-8 w-44 border-white/15 bg-black/20 text-white"
          />
        </div>
        <ExportExcelButton
          onClick={exportMonth}
          disabled={closedRows.length === 0}
        />
      </div>

      <Card className="overflow-hidden border-white/5 bg-[#002833] text-white">
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader className="bg-white/5">
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead className="whitespace-nowrap text-white/60">
                  Date
                </TableHead>
                {COLUMNS.map((c) => (
                  <TableHead
                    key={c.key}
                    className="whitespace-nowrap text-right text-white/60"
                  >
                    {c.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {monthQuery.isLoading ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMNS.length + 1}
                    className="py-8 text-center text-white/40"
                  >
                    Loading…
                  </TableCell>
                </TableRow>
              ) : monthQuery.isError ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMNS.length + 1}
                    className="py-8 text-center text-red-300"
                  >
                    Could not load the daily report.
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={COLUMNS.length + 1}
                    className="py-8 text-center text-white/40"
                  >
                    No days calculated for this month yet.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => (
                  <TableRow
                    key={r.dateKey}
                    className={`cursor-pointer border-white/5 hover:bg-white/5 ${
                      r.live ? "italic text-white/60" : ""
                    } ${openDay === r.dateKey ? "bg-white/10" : ""}`}
                    onClick={() => setOpenDay(r.dateKey)}
                  >
                    <TableCell className="whitespace-nowrap font-medium">
                      {fmtDay(r.dateKey)}
                      {r.live ? (
                        <Badge className="ml-2 bg-sky-500/20 text-sky-200">
                          live
                        </Badge>
                      ) : null}
                    </TableCell>
                    {COLUMNS.map((c) => (
                      <TableCell
                        key={c.key}
                        className={`whitespace-nowrap text-right tabular-nums ${
                          c.strong ? "font-semibold text-[#98E32F]" : ""
                        } ${
                          !c.count && (r.totals[c.key] ?? 0) < 0
                            ? "text-red-400"
                            : ""
                        }`}
                      >
                        {c.count
                          ? (r.totals[c.key] ?? "—")
                          : fmt(r.totals[c.key])}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
              {closedRows.length > 0 ? (
                <TableRow className="border-white/5 bg-white/5 font-semibold hover:bg-white/5">
                  <TableCell>Total</TableCell>
                  {COLUMNS.map((c) => (
                    <TableCell
                      key={c.key}
                      className={`whitespace-nowrap text-right tabular-nums ${
                        c.strong ? "text-[#98E32F]" : ""
                      }`}
                    >
                      {c.count ? (totals[c.key] ?? 0) : fmt(totals[c.key] ?? 0)}
                    </TableCell>
                  ))}
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {openDay ? (
        <Card className="border-white/5 bg-[#002833] text-white">
          <CardContent className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">
                Credits &amp; debits · {fmtDay(openDay)}
              </h3>
              <Button
                size="sm"
                variant="ghost"
                className="text-white/60 hover:bg-white/10 hover:text-white"
                onClick={() => setOpenDay(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            {dayQuery.isLoading ? (
              <div className="py-8 text-center text-white/40">
                <Loader2 className="mx-auto h-5 w-5 animate-spin" />
              </div>
            ) : dayQuery.isError ? (
              <div className="py-8 text-center text-red-300">
                Could not load this day.
              </div>
            ) : dayQuery.data ? (
              <>
                <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-3 lg:grid-cols-6">
                  {(
                    [
                      ["Commission before refunds", dayQuery.data.totals.grossCommission],
                      ["Refund loss (Pickfoo)", dayQuery.data.totals.refundLoss],
                      ["Commission (net)", dayQuery.data.totals.commission],
                      ["Final balance", dayQuery.data.totals.finalBalance],
                      ["Offers paid by Pickfoo (info)", dayQuery.data.totals.offersByPlatform],
                      ["Offers paid by restaurants (info)", dayQuery.data.totals.offersByRestaurants],
                    ] as Array<[string, number | undefined]>
                  ).map(([label, v]) => (
                    <div key={label} className="rounded-md bg-white/5 p-2">
                      <div className="text-white/50">{label}</div>
                      <div className="font-semibold">{fmt(v)}</div>
                    </div>
                  ))}
                </div>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/5 hover:bg-transparent">
                        <TableHead className="text-white/60">Time</TableHead>
                        <TableHead className="text-white/60">Type</TableHead>
                        <TableHead className="text-white/60">Ref</TableHead>
                        <TableHead className="text-white/60">Party</TableHead>
                        <TableHead className="text-white/60">Description</TableHead>
                        <TableHead className="text-right text-white/60">Credit</TableHead>
                        <TableHead className="text-right text-white/60">Debit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dayQuery.data.lines.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="py-6 text-center text-white/40">
                            No credits or debits on this day.
                          </TableCell>
                        </TableRow>
                      ) : (
                        dayQuery.data.lines.map((l, i) => (
                          <TableRow key={i} className="border-white/5 text-xs">
                            <TableCell className="whitespace-nowrap">{l.time}</TableCell>
                            <TableCell className="whitespace-nowrap">{l.type}</TableCell>
                            <TableCell className="whitespace-nowrap font-mono">{l.reference}</TableCell>
                            <TableCell>{l.party}</TableCell>
                            <TableCell className="text-white/60">{l.description}</TableCell>
                            <TableCell className="text-right tabular-nums text-[#98E32F]">
                              {l.credit ? fmt(l.credit) : ""}
                            </TableCell>
                            <TableCell className="text-right tabular-nums text-red-300">
                              {l.debit ? fmt(l.debit) : ""}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
