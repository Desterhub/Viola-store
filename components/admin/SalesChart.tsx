"use client";

import React, { useMemo, useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { formatINR } from "@/lib/utils/currency";

interface DataPoint {
  date: string;
  amount: number;
  timestamp?: number;
}

interface SalesChartProps {
  initialData?: DataPoint[];
}

export function SalesChart({ initialData = [] }: SalesChartProps) {
  const [range, setRange] = useState<"7" | "30" | "90" | "monthly">("30");

  const displayData = useMemo(() => {
    const base: DataPoint[] =
      initialData.length > 0
        ? [...initialData].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0))
        : [
            { date: "1 Oct", amount: 20000 },
            { date: "5 Oct", amount: 45000 },
            { date: "10 Oct", amount: 35000 },
            { date: "15 Oct", amount: 112000 },
            { date: "20 Oct", amount: 65000 },
            { date: "25 Oct", amount: 80000 },
            { date: "30 Oct", amount: 95000 },
          ];

    if (range === "monthly") {
      const monthMap = new Map<string, { date: string; amount: number; timestamp: number }>();
      for (const pt of base) {
        const dt = pt.timestamp ? new Date(pt.timestamp) : null;
        const monthKey = dt
          ? dt.toLocaleDateString("en-US", { month: "short", year: "2-digit" })
          : pt.date;
        const monthOrder = dt
          ? new Date(dt.getFullYear(), dt.getMonth(), 1).getTime()
          : 0;
        const prev = monthMap.get(monthKey);
        if (prev) {
          prev.amount += pt.amount;
        } else {
          monthMap.set(monthKey, {
            date: dt ? dt.toLocaleDateString("en-US", { month: "short" }) : pt.date,
            amount: pt.amount,
            timestamp: monthOrder,
          });
        }
      }
      return Array.from(monthMap.values()).sort((a, b) => a.timestamp - b.timestamp);
    }

    const days = Number(range);
    const hasTimestamps = base.some((p) => typeof p.timestamp === "number" && p.timestamp > 0);
    if (!hasTimestamps) return base;

    const latestTs = Math.max(...base.map((p) => p.timestamp || 0));
    const cutoff = latestTs - days * 24 * 60 * 60 * 1000;
    const filtered = base.filter((p) => !p.timestamp || p.timestamp >= cutoff);
    return filtered.length > 0 ? filtered : base;
  }, [initialData, range]);

  return (
    <div className="bg-white rounded-2xl p-6 border border-[#E5E7EB]">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-sm font-medium text-[#111111]">
            {range === "monthly"
              ? "Sales – Monthly (Chronological)"
              : `Sales – Last ${range} Days`}
          </h3>
          <p className="text-xs text-[#6B7280]">
            Revenue performance over the selected timeframe
          </p>
        </div>

        <select
          value={range}
          onChange={(e) => setRange(e.target.value as "7" | "30" | "90" | "monthly")}
          aria-label="Select sales timeframe"
          className="text-xs font-medium text-[#111111] bg-[#F3F4F6] border-0 rounded-full px-3.5 py-1.5 focus:ring-1 focus:ring-[#111111] focus:outline-none cursor-pointer"
        >
          <option value="7">Last 7 Days</option>
          <option value="30">Last 30 Days</option>
          <option value="90">Last 90 Days</option>
          <option value="monthly">Monthly (Jan – Dec)</option>
        </select>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={displayData}
            margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#111111" stopOpacity={0.12} />
                <stop offset="95%" stopColor="#111111" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#9CA3AF" }}
              dy={8}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: "#9CA3AF" }}
              tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
              dx={-8}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  return (
                    <div className="bg-white p-3 rounded-xl border border-[#E5E7EB] shadow-floating text-xs">
                      <p className="text-[#6B7280] mb-0.5">{payload[0].payload.date}</p>
                      <p className="font-semibold text-[#111111]">
                        {formatINR(payload[0].value as number)}
                      </p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="amount"
              stroke="#111111"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#salesGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
