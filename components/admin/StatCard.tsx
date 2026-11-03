import React from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface StatCardProps {
  title: string;
  value: string;
  delta?: number;
  deltaLabel?: string;
  isAlert?: boolean;
  alertText?: string;
  icon?: React.ReactNode;
}

export function StatCard({
  title,
  value,
  delta,
  deltaLabel = "from last month",
  isAlert = false,
  alertText,
  icon,
}: StatCardProps) {
  const isPositive = delta !== undefined && delta >= 0;

  return (
    <div className="bg-white rounded-2xl p-4 sm:p-5 lg:p-6 border border-[#E5E7EB] flex flex-col justify-between shadow-xs min-w-0">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="text-xs font-normal text-[#6B7280] truncate">{title}</span>
        {icon && (
          <div className="w-8 h-8 rounded-full bg-[#F3F4F6] flex items-center justify-center text-[#111111] shrink-0">
            {icon}
          </div>
        )}
      </div>

      <div className="space-y-1.5 min-w-0">
        <h3 className="text-xl sm:text-2xl font-semibold text-[#111111] tracking-tight truncate">
          {value}
        </h3>

        {isAlert ? (
          <div className="flex items-center gap-1.5 text-xs text-[#DC2626]">
            <span className="w-2 h-2 rounded-full bg-[#DC2626] shrink-0" />
            <span className="truncate">{alertText || "Items need restocking"}</span>
          </div>
        ) : delta !== undefined ? (
          <div className="flex items-center gap-1 text-xs flex-wrap">
            <span
              className={cn(
                "inline-flex items-center font-medium shrink-0",
                isPositive ? "text-[#15803D]" : "text-[#B91C1C]"
              )}
            >
              {isPositive ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              {Math.abs(delta)}%
            </span>
            <span className="text-[#9CA3AF] text-[11px] truncate">{deltaLabel}</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
