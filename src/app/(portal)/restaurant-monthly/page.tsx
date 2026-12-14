"use client";

import { useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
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
  fetchRestaurantMonthlySummary,
  type RestaurantMonthlyRow,
} from "@/lib/api/accounts-entities";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});
const fmt = (n?: number | null) =>
  n == null || !Number.isFinite(n) ? "—" : money.format(n);

const FIRST_MONTH = "2026-08";

function istMonth() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" })
    .format(new Date())
    .slice(0, 7);
}

type MoneyKey = Exclude<
  keyof RestaurantMonthlyRow,
  "restaurantId" | "restaurantName" | "commissionPercent" | "orders"
>;

const MONEY_COLUMNS: Array<{ key: MoneyKey; label: string; strong?: boolean }> = [
  { key: "orderValue", label: "Total order value" },
  { key: "commission", label: "Pickfoo commission" },
  { key: "gstToPickfoo", label: "GST kept by Pickfoo" },
  { key: "amountToRestaurant", label: "Amount to restaurant" },
  { key: "deductions", label: "Deductions" },
  { key: "netToRestaurant", label: "Net to restaurant", strong: true },
];

export default function RestaurantMonthlyPage() {
  const [month, setMonth] = useState(istMonth());
  const [y, m] = month.split("-").map(Number);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["accounts-restaurant-monthly", month],
    queryFn: () => fetchRestaurantMonthlySummary(y, m),
    placeholderData: keepPreviousData,
  });

  const rows = data?.rows ?? [];

  const exportExcel = () =>
    downloadExcel({
      filename: `pickfoo-restaurant-monthly-${month}`,
      sheetName: data?.label || month,
      columns: [
        { header: "Restaurant", value: (r: RestaurantMonthlyRow) => r.restaurantName },
        { header: "Commission %", value: (r) => r.commissionPercent },
        { header: "Orders", value: (r) => r.orders },
        ...MONEY_COLUMNS.map((c) => ({
          header: c.label,
          value: (r: RestaurantMonthlyRow) => r[c.key],
        })),
      ],
      rows: data
        ? [
            ...rows,
            {
              restaurantId: "",
              restaurantName: "Total",
              commissionPercent: "" as unknown as number,
              ...data.totals,
            },
          ]
        : [],
    });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Restaurant monthly</h2>
        <p className="text-sm text-white/50">
          Per restaurant for the month: total order value, Pickfoo commission and
          the amount the restaurant gets. Order value is food (after
          restaurant-paid offers) + packing + GST; delivery fee and tip are not
          included. Only orders credited to the restaurant wallet are counted.
        </p>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Label className="text-[11px] text-white/40">Month</Label>
          <Input
            type="month"
            value={month}
            min={FIRST_MONTH}
            max={istMonth()}
            onChange={(e) =>
              e.target.value &&
              setMonth(e.target.value < FIRST_MONTH ? FIRST_MONTH : e.target.value)
            }
            className="h-8 w-44 border-white/15 bg-black/20 text-white"
          />
        </div>
        <ExportExcelButton onClick={exportExcel} disabled={rows.length === 0} />
      </div>

      <Card className="overflow-hidden border-white/5 bg-[#002833] text-white">
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader className="bg-white/5">
              <TableRow className="border-white/5 hover:bg-transparent">
                <TableHead className="text-white/60">Restaurant</TableHead>
                <TableHead className="text-right text-white/60">Orders</TableHead>
                {MONEY_COLUMNS.map((c) => (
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
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={MONEY_COLUMNS.length + 2} className="py-8 text-center text-white/40">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : isError ? (
                <TableRow>
                  <TableCell colSpan={MONEY_COLUMNS.length + 2} className="py-8 text-center text-red-300">
                    Could not load the monthly summary.
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={MONEY_COLUMNS.length + 2} className="py-8 text-center text-white/40">
                    No restaurant orders credited in this month.
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((r) => (
                  <TableRow key={r.restaurantId} className="border-white/5 hover:bg-white/5">
                    <TableCell className="whitespace-nowrap font-medium">
                      <Link
                        href={`/restaurants/${r.restaurantId}`}
                        className="hover:text-[#98E32F] hover:underline"
                      >
                        {r.restaurantName}
                      </Link>
                      <span className="ml-2 text-xs text-white/40">
                        {r.commissionPercent}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{r.orders}</TableCell>
                    {MONEY_COLUMNS.map((c) => (
                      <TableCell
                        key={c.key}
                        className={`whitespace-nowrap text-right tabular-nums ${
                          c.strong ? "font-semibold text-[#98E32F]" : ""
                        }`}
                      >
                        {fmt(r[c.key])}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
              {data && rows.length > 0 ? (
                <TableRow className="border-white/5 bg-white/5 font-semibold hover:bg-white/5">
                  <TableCell>Total</TableCell>
                  <TableCell className="text-right tabular-nums">{data.totals.orders}</TableCell>
                  {MONEY_COLUMNS.map((c) => (
                    <TableCell
                      key={c.key}
                      className={`whitespace-nowrap text-right tabular-nums ${
                        c.strong ? "text-[#98E32F]" : ""
                      }`}
                    >
                      {fmt(data.totals[c.key])}
                    </TableCell>
                  ))}
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
