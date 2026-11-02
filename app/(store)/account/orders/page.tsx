"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  Download,
  Headphones,
  Check,
  ArrowLeft,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { toast } from "sonner";

interface OrderItem {
  id: string;
  name: string;
  variant?: string;
  price: number;
  qty: number;
  image: string;
}

interface Step {
  label: string;
  date: string;
  completed: boolean;
}

interface OrderData {
  id: string;
  orderNumber: string;
  placedDate: string;
  status: "Delivered" | "Shipped" | "Processing" | "New" | "Cancelled";
  total: number;
  subtotal: number;
  shipping: number;
  discount: number;
  steps: Step[];
  items: OrderItem[];
}

const DEMO_ORDERS: OrderData[] = [
  {
    id: "ord-10482",
    orderNumber: "10482",
    placedDate: "12 Oct 2024",
    status: "Delivered",
    total: 167000,
    subtotal: 167000,
    shipping: 0,
    discount: 0,
    steps: [
      { label: "Ordered", date: "12 Oct, 2024", completed: true },
      { label: "Packed", date: "13 Oct, 2024", completed: true },
      { label: "Shipped", date: "14 Oct, 2024", completed: true },
      { label: "Out for Delivery", date: "16 Oct, 2024", completed: true },
      { label: "Delivered", date: "17 Oct, 2024", completed: true },
    ],
    items: [
      {
        id: "item-1",
        name: "Pro-Ject Debut Carbon EVO Turntable",
        variant: "Walnut Finish",
        price: 62000,
        qty: 1,
        image: "/images/demo/project-debut-carbon.jpg",
      },
      {
        id: "item-2",
        name: "KEF Q350 Bookshelf Speakers",
        variant: "Black",
        price: 105000,
        qty: 1,
        image: "/images/demo/kef-q350.jpg",
      },
    ],
  },
  {
    id: "ord-10411",
    orderNumber: "10411",
    placedDate: "04 Oct 2024",
    status: "Shipped",
    total: 72000,
    subtotal: 72000,
    shipping: 0,
    discount: 0,
    steps: [
      { label: "Ordered", date: "04 Oct, 2024", completed: true },
      { label: "Packed", date: "05 Oct, 2024", completed: true },
      { label: "Shipped", date: "06 Oct, 2024", completed: true },
      { label: "Out for Delivery", date: "Pending", completed: false },
      { label: "Delivered", date: "Pending", completed: false },
    ],
    items: [
      {
        id: "item-3",
        name: "Klipsch RP-600M II Bookshelf Speakers",
        variant: "Ebony",
        price: 72000,
        qty: 1,
        image: "/images/demo/klipsch-rp600m.jpg",
      },
    ],
  },
  {
    id: "ord-10367",
    orderNumber: "10367",
    placedDate: "28 Sep 2024",
    status: "Processing",
    total: 75000,
    subtotal: 75000,
    shipping: 0,
    discount: 0,
    steps: [
      { label: "Ordered", date: "28 Sep, 2024", completed: true },
      { label: "Packed", date: "29 Sep, 2024", completed: true },
      { label: "Shipped", date: "Pending", completed: false },
      { label: "Out for Delivery", date: "Pending", completed: false },
      { label: "Delivered", date: "Pending", completed: false },
    ],
    items: [
      {
        id: "item-4",
        name: "SVS SB-1000 Pro Subwoofer",
        variant: "Black Ash",
        price: 75000,
        qty: 1,
        image: "/images/demo/svs-sb1000-pro.jpg",
      },
    ],
  },
];

export default function MyOrdersPage() {
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>("ord-10482");
  const [supportModalOrder, setSupportModalOrder] = useState<string | null>(null);
  const [supportMessage, setSupportMessage] = useState("");

  const getStatusClass = (status: OrderData["status"]) => {
    switch (status) {
      case "Delivered":
        return "bg-[#DCFCE7] text-[#15803D]";
      case "Shipped":
        return "bg-[#DBEAFE] text-[#1D4ED8]";
      case "Processing":
        return "bg-[#FEF3C7] text-[#92400E]";
      case "New":
        return "bg-[#DBEAFE] text-[#1D4ED8]";
      case "Cancelled":
        return "bg-[#FEE2E2] text-[#B91C1C]";
      default:
        return "bg-[#F3F4F6] text-[#374151]";
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedOrderId(expandedOrderId === id ? null : id);
  };

  const handleDownloadInvoice = (orderNumber: string) => {
    window.open(`/api/orders/${orderNumber}/invoice`, "_blank");
  };

  return (
    <div className="space-y-6">
      {/* Heading matching Image 3 */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-medium text-[#111111]">
          My Orders
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280] mt-1">Hello, Rahul</p>
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {DEMO_ORDERS.map((order) => {
          const isExpanded = expandedOrderId === order.id;

          return (
            <div
              key={order.id}
              className="bg-[#F3F4F6] rounded-2xl p-5 sm:p-6 transition-all"
            >
              {/* Order Header Row */}
              <div
                onClick={() => toggleExpand(order.id)}
                className="flex items-center justify-between cursor-pointer select-none gap-4"
              >
                {/* Left: Order # & Date */}
                <div>
                  <h3 className="text-sm font-semibold text-[#111111]">
                    Order #{order.orderNumber}
                  </h3>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Placed on {order.placedDate}
                  </p>
                </div>

                {/* Thumbnails of items */}
                <div className="hidden sm:flex items-center gap-2">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="relative w-12 h-12 bg-white rounded-lg p-1 overflow-hidden"
                    >
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-contain p-0.5"
                      />
                    </div>
                  ))}
                </div>

                {/* Right: Total, Status Pill, Chevron */}
                <div className="flex items-center gap-4">
                  <span className="text-sm sm:text-base font-semibold text-[#111111]">
                    {formatINR(order.total)}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusClass(
                      order.status
                    )}`}
                  >
                    {order.status}
                  </span>
                  <button
                    aria-label={isExpanded ? "Collapse order" : "Expand order"}
                    className="p-1 text-[#6B7280] hover:text-[#111111]"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 stroke-[1.5]" />
                    ) : (
                      <ChevronDown className="w-5 h-5 stroke-[1.5]" />
                    )}
                  </button>
                </div>
              </div>

              {/* Expanded State: 5-Step Tracker + Items + Price Summary */}
              {isExpanded && (
                <div className="mt-8 pt-6 border-t border-[#E5E7EB] space-y-8 animate-in fade-in duration-200">
                  {/* Desktop 5-Dot Horizontal Progress Line matching Image 3 */}
                  <div className="hidden md:block px-6">
                    <div className="relative flex items-center justify-between">
                      {/* Connecting Line */}
                      <div className="absolute top-2.5 left-0 right-0 h-0.5 bg-[#E5E7EB] -z-0" />
                      <div
                        className="absolute top-2.5 left-0 h-0.5 bg-[#16A34A] -z-0 transition-all duration-500"
                        style={{
                          width: `${
                            (order.steps.filter((s) => s.completed).length - 1) * 25
                          }%`,
                        }}
                      />

                      {/* 5 Dots and Labels */}
                      {order.steps.map((step, idx) => (
                        <div
                          key={idx}
                          className="relative z-10 flex flex-col items-center text-center"
                        >
                          <div
                            className={`w-5 h-5 rounded-full flex items-center justify-center transition-colors ${
                              step.completed
                                ? "bg-[#16A34A] text-white ring-4 ring-[#DCFCE7]"
                                : "bg-[#D1D5DB] text-white"
                            }`}
                          >
                            {step.completed && (
                              <Check className="w-3 h-3 stroke-[3]" />
                            )}
                          </div>
                          <span className="text-xs font-semibold text-[#111111] mt-2">
                            {step.label}
                          </span>
                          <span className="text-[11px] text-[#6B7280]">
                            {step.date}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Mobile Vertical Stepper matching Image 3 Mobile */}
                  <div className="md:hidden space-y-4 pl-2">
                    <div className="border-l-2 border-[#16A34A] ml-2 space-y-4 pl-4">
                      {order.steps.map((step, idx) => (
                        <div key={idx} className="relative">
                          <div
                            className={`absolute -left-[23px] top-0.5 w-3.5 h-3.5 rounded-full ${
                              step.completed ? "bg-[#16A34A]" : "bg-[#D1D5DB]"
                            }`}
                          />
                          <p className="text-xs font-semibold text-[#111111]">
                            {step.label}
                          </p>
                          <p className="text-[11px] text-[#6B7280]">{step.date}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Lower Row: Items on Left, Price Summary on Right */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left: Items list */}
                    <div className="lg:col-span-7 space-y-3">
                      <h4 className="text-xs font-medium text-[#6B7280] uppercase tracking-wider mb-2">
                        Items ({order.items.length})
                      </h4>
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="bg-white rounded-xl p-4 flex items-center gap-4"
                        >
                          <div className="relative w-16 h-16 bg-[#F3F4F6] rounded-lg p-1 overflow-hidden shrink-0">
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              className="object-contain p-1"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h5 className="text-xs sm:text-sm font-medium text-[#111111] truncate">
                              {item.name}
                            </h5>
                            {item.variant && (
                              <p className="text-xs text-[#6B7280]">
                                {item.variant}
                              </p>
                            )}
                            <p className="text-xs text-[#9CA3AF] mt-1">
                              Qty: {item.qty}
                            </p>
                          </div>
                          <div className="text-xs sm:text-sm font-semibold text-[#111111]">
                            {formatINR(item.price)}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Right: Price Summary Card */}
                    <div className="lg:col-span-5 bg-white rounded-xl p-5 space-y-4">
                      <h4 className="text-xs font-medium text-[#6B7280] uppercase tracking-wider">
                        Price Summary
                      </h4>

                      <div className="space-y-2 text-xs text-[#4B5563]">
                        <div className="flex justify-between">
                          <span>Subtotal</span>
                          <span className="font-medium text-[#111111]">
                            {formatINR(order.subtotal)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Shipping</span>
                          <span className="font-medium text-[#111111]">
                            {formatINR(order.shipping)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span>Discount</span>
                          <span className="font-medium text-[#111111]">
                            - {formatINR(order.discount)}
                          </span>
                        </div>
                        <div className="border-t border-[#E5E7EB] pt-2 flex justify-between text-sm font-semibold text-[#111111]">
                          <span>Total Paid</span>
                          <span>{formatINR(order.total)}</span>
                        </div>
                      </div>

                      {/* Action buttons matching Image 3 */}
                      <div className="pt-2 space-y-2.5">
                        <button
                          onClick={() => handleDownloadInvoice(order.orderNumber)}
                          className="w-full h-10 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                        >
                          <Download className="w-3.5 h-3.5 stroke-[1.5]" />
                          <span>Download Invoice</span>
                        </button>

                        <button
                          onClick={() => setSupportModalOrder(order.orderNumber)}
                          className="w-full h-10 bg-white text-[#111111] border border-[#111111] hover:bg-[#F9FAFB] rounded-full text-xs font-medium flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                        >
                          <Headphones className="w-3.5 h-3.5 stroke-[1.5]" />
                          <span>Need Help?</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Support / Need Help Modal */}
      {supportModalOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-2 border-b border-[#E5E7EB]">
              <h3 className="text-base font-medium text-[#111111]">
                Support for Order #{supportModalOrder}
              </h3>
              <button
                onClick={() => setSupportModalOrder(null)}
                className="p-1 text-[#6B7280] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#6B7280]">
              Our concierge audio team is here to assist with tracking, returns, or technical setup.
            </p>

            <textarea
              rows={4}
              value={supportMessage}
              onChange={(e) => setSupportMessage(e.target.value)}
              placeholder="Describe your issue or question..."
              className="w-full p-3 border border-[#E5E7EB] rounded-xl text-xs text-[#111111] focus:border-[#111111] focus:outline-none"
            />

            <div className="flex gap-2 justify-end pt-2">
              <button
                onClick={() => setSupportModalOrder(null)}
                className="px-4 py-2 border border-[#E5E7EB] rounded-full text-xs font-medium text-[#111111]"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  toast.success("Support ticket created. Our team will contact you within 2 hours.");
                  setSupportModalOrder(null);
                  setSupportMessage("");
                }}
                className="px-5 py-2 bg-[#111111] text-white rounded-full text-xs font-medium hover:bg-[#222222]"
              >
                Submit Ticket
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
