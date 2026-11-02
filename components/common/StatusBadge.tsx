import React from "react";
import { cn } from "@/lib/utils/cn";

export type OrderStatusType =
  | "pending_payment"
  | "new"
  | "processing"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "returned"
  | "refunded"
  | "draft"
  | "published";

interface StatusBadgeProps {
  status: OrderStatusType | string;
  className?: string;
  showDot?: boolean;
}

export function StatusBadge({ status, className, showDot = false }: StatusBadgeProps) {
  const normalized = status.toLowerCase().replace(/\s+/g, "_");

  let label = status;
  let bgClass = "bg-[#F3F4F6]";
  let textClass = "text-[#6B7280]";
  let dotClass = "bg-[#6B7280]";

  switch (normalized) {
    case "delivered":
    case "published":
      label = normalized === "published" ? "Published" : "Delivered";
      bgClass = "bg-[#DCFCE7]";
      textClass = "text-[#15803D]";
      dotClass = "bg-[#15803D]";
      break;

    case "shipped":
    case "out_for_delivery":
      label = normalized === "out_for_delivery" ? "Out for Delivery" : "Shipped";
      bgClass = "bg-[#DBEAFE]";
      textClass = "text-[#1D4ED8]";
      dotClass = "bg-[#1D4ED8]";
      break;

    case "new":
      label = "New";
      bgClass = "bg-[#DBEAFE]";
      textClass = "text-[#1D4ED8]";
      dotClass = "bg-[#1D4ED8]";
      break;

    case "processing":
      label = "Processing";
      bgClass = "bg-[#FEF3C7]";
      textClass = "text-[#92400E]";
      dotClass = "bg-[#92400E]";
      break;

    case "cancelled":
    case "refunded":
    case "returned":
      label = normalized === "refunded" ? "Refunded" : normalized === "returned" ? "Returned" : "Cancelled";
      bgClass = "bg-[#FEE2E2]";
      textClass = "text-[#B91C1C]";
      dotClass = "bg-[#B91C1C]";
      break;

    case "draft":
      label = "Draft";
      bgClass = "bg-[#F3F4F6]";
      textClass = "text-[#6B7280]";
      dotClass = "bg-[#6B7280]";
      break;

    case "pending_payment":
      label = "Pending Payment";
      bgClass = "bg-[#FEF3C7]";
      textClass = "text-[#92400E]";
      dotClass = "bg-[#92400E]";
      break;

    default:
      label = status;
      break;
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium tracking-wide select-none",
        bgClass,
        textClass,
        className
      )}
    >
      {showDot && <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClass)} />}
      <span>{label}</span>
    </span>
  );
}
