"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  Search,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  X,
  Printer,
  Truck,
  CheckCircle2,
} from "lucide-react";
import { formatINR } from "@/lib/utils/currency";
import { toast } from "sonner";

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  amount: number;
  date: string;
  status: "New" | "Processing" | "Shipped" | "Delivered" | "Cancelled";
  paymentMethod: string;
  shippingAddress: string;
  trackingNumber?: string;
  courier?: string;
}

const INITIAL_ORDERS: AdminOrder[] = [
  {
    id: "ord-1",
    orderNumber: "#10482",
    customerName: "Rahul Mehta",
    customerEmail: "rahul.mehta@example.com",
    amount: 167000,
    date: "12 Oct 2024",
    status: "Delivered",
    paymentMethod: "Razorpay (UPI)",
    shippingAddress: "Flat 402, Signature Towers, Mumbai 400050",
    trackingNumber: "BLRD-8942019",
    courier: "BlueDart Express",
  },
  {
    id: "ord-2",
    orderNumber: "#10481",
    customerName: "Priya Shah",
    customerEmail: "priya.shah@example.com",
    amount: 62000,
    date: "12 Oct 2024",
    status: "Shipped",
    paymentMethod: "Razorpay (Card)",
    shippingAddress: "7A, Marine Drive Residences, Mumbai 400020",
    trackingNumber: "DELH-441209",
    courier: "Delhivery Surface",
  },
  {
    id: "ord-3",
    orderNumber: "#10480",
    customerName: "Arjun Desai",
    customerEmail: "arjun.desai@example.com",
    amount: 45000,
    date: "11 Oct 2024",
    status: "Processing",
    paymentMethod: "Razorpay (NetBanking)",
    shippingAddress: "12, Indiranagar 100ft Road, Bengaluru 560038",
  },
  {
    id: "ord-4",
    orderNumber: "#10479",
    customerName: "Neha Kapoor",
    customerEmail: "neha.k@example.com",
    amount: 28000,
    date: "10 Oct 2024",
    status: "New",
    paymentMethod: "Cash on Delivery",
    shippingAddress: "B-24, Vasant Vihar, New Delhi 110057",
  },
  {
    id: "ord-5",
    orderNumber: "#10478",
    customerName: "Karan Mehta",
    customerEmail: "karan.m@example.com",
    amount: 110000,
    date: "09 Oct 2024",
    status: "Delivered",
    paymentMethod: "Razorpay (UPI)",
    shippingAddress: "501, Koregaon Park, Pune 411001",
    trackingNumber: "BLRD-773192",
    courier: "BlueDart Air",
  },
  {
    id: "ord-6",
    orderNumber: "#10477",
    customerName: "Vikram Singhania",
    customerEmail: "vikram.s@example.com",
    amount: 245000,
    date: "08 Oct 2024",
    status: "Processing",
    paymentMethod: "Razorpay (Card)",
    shippingAddress: "Penthouse 3, Alipore, Kolkata 700027",
  },
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>(INITIAL_ORDERS);
  const [activeTab, setActiveTab] = useState<"All" | "New" | "Processing" | "Shipped" | "Delivered">("All");
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [newStatus, setNewStatus] = useState<AdminOrder["status"]>("Processing");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [courier, setCourier] = useState("BlueDart Express");

  const getStatusBadge = (status: AdminOrder["status"]) => {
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

  const filteredOrders = orders.filter((o) => {
    if (activeTab === "All") return true;
    return o.status === activeTab;
  });

  const handleUpdateStatus = () => {
    if (!selectedOrder) return;
    setOrders((prev) =>
      prev.map((o) =>
        o.id === selectedOrder.id
          ? { ...o, status: newStatus, trackingNumber: trackingNumber || o.trackingNumber, courier }
          : o
      )
    );
    toast.success(`Order ${selectedOrder.orderNumber} updated to ${newStatus}`);
    setSelectedOrder(null);
  };

  const handleExportCSV = () => {
    const csvContent =
      "Order ID,Customer,Amount,Date,Status,Payment Method\n" +
      orders.map((o) => `${o.orderNumber},${o.customerName},${o.amount},${o.date},${o.status},${o.paymentMethod}`).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "viola_orders_export.csv";
    link.click();
    toast.success("Orders CSV exported");
  };

  return (
    <div className="space-y-6">
      {/* Top Header matching Image 4 top right */}
      <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/dashboard"
            className="p-1.5 rounded-full hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#111111]"
          >
            <ArrowLeft className="w-5 h-5 stroke-[1.5]" />
          </Link>
          <h1 className="text-xl sm:text-2xl font-medium text-[#111111]">
            Orders
          </h1>
        </div>

        <button
          onClick={handleExportCSV}
          className="h-10 px-5 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium inline-flex items-center gap-2 transition-all"
        >
          <Download className="w-3.5 h-3.5 stroke-[1.5]" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Tabs with Live Counts matching Image 4 */}
      <div className="flex items-center gap-2 border-b border-[#E5E7EB] overflow-x-auto pb-1 text-xs sm:text-sm font-medium">
        {(["All", "New", "Processing", "Shipped", "Delivered"] as const).map((tab) => {
          const count =
            tab === "All"
              ? orders.length
              : orders.filter((o) => o.status === tab).length;
          const isActive = activeTab === tab;

          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-3 px-3 border-b-2 transition-colors whitespace-nowrap ${
                isActive
                  ? "border-[#111111] text-[#111111]"
                  : "border-transparent text-[#6B7280] hover:text-[#111111]"
              }`}
            >
              {tab} ({count})
            </button>
          );
        })}
      </div>

      {/* Orders TanStack Table matching Image 4 */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden shadow-subtle">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#FAFAFA] text-[#6B7280]">
                <th className="py-3 px-4 w-10">
                  <input type="checkbox" className="rounded text-[#111111] accent-[#111111]" />
                </th>
                <th className="py-3 px-4 font-medium">Order ID</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Amount</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6]">
              {filteredOrders.map((order) => (
                <tr key={order.id} className="hover:bg-[#F9FAFB] transition-colors">
                  <td className="py-3.5 px-4">
                    <input type="checkbox" className="rounded text-[#111111] accent-[#111111]" />
                  </td>
                  <td className="py-3.5 px-4 font-medium text-[#111111]">
                    {order.orderNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-[#111111]">{order.customerName}</div>
                    <div className="text-[11px] text-[#9CA3AF]">{order.customerEmail}</div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-[#111111]">
                    {formatINR(order.amount)}
                  </td>
                  <td className="py-3.5 px-4 text-[#6B7280]">{order.date}</td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-medium ${getStatusBadge(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => {
                        setSelectedOrder(order);
                        setNewStatus(order.status);
                        setTrackingNumber(order.trackingNumber || "");
                      }}
                      className="p-1.5 text-[#6B7280] hover:text-[#111111] rounded-lg hover:bg-[#F3F4F6] transition-colors"
                      aria-label="View order details"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination bar matching Image 4 */}
        <div className="flex items-center justify-between p-4 border-t border-[#E5E7EB] text-xs text-[#6B7280]">
          <span>Showing 1 to {filteredOrders.length} of {filteredOrders.length} orders</span>
          <div className="flex items-center gap-1.5">
            <button className="p-1 rounded hover:bg-[#F3F4F6] disabled:opacity-50">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="w-6 h-6 rounded-full bg-[#111111] text-white flex items-center justify-center font-medium">
              1
            </span>
            <span className="w-6 h-6 rounded-full hover:bg-[#F3F4F6] flex items-center justify-center cursor-pointer">
              2
            </span>
            <span className="w-6 h-6 rounded-full hover:bg-[#F3F4F6] flex items-center justify-center cursor-pointer">
              3
            </span>
            <span>...</span>
            <span className="w-6 h-6 rounded-full hover:bg-[#F3F4F6] flex items-center justify-center cursor-pointer">
              24
            </span>
            <button className="p-1 rounded hover:bg-[#F3F4F6]">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Order Detail & Status Update Drawer / Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div>
                <h3 className="text-base font-semibold text-[#111111]">
                  Order {selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#6B7280]">Placed on {selectedOrder.date}</p>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1 text-[#6B7280] hover:text-[#111111]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 bg-[#F3F4F6] rounded-xl space-y-1.5">
                <p className="font-semibold text-[#111111]">Customer Information</p>
                <p className="text-[#4B5563]">Name: {selectedOrder.customerName}</p>
                <p className="text-[#4B5563]">Email: {selectedOrder.customerEmail}</p>
                <p className="text-[#4B5563]">Address: {selectedOrder.shippingAddress}</p>
              </div>

              <div className="p-3.5 bg-[#F3F4F6] rounded-xl space-y-1.5">
                <p className="font-semibold text-[#111111]">Payment Summary</p>
                <p className="text-[#4B5563]">Amount Paid: {formatINR(selectedOrder.amount)}</p>
                <p className="text-[#4B5563]">Method: {selectedOrder.paymentMethod}</p>
              </div>

              {/* Status Update Form */}
              <div className="space-y-3 pt-2">
                <label className="block font-semibold text-[#111111]">
                  Update Order Fulfillment Status
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as any)}
                  className="w-full h-10 px-3 border border-[#E5E7EB] rounded-xl text-xs focus:border-[#111111] focus:outline-none"
                >
                  <option value="New">New</option>
                  <option value="Processing">Processing (Packed)</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>

                {newStatus === "Shipped" && (
                  <div className="space-y-2 pt-1 animate-in fade-in">
                    <div>
                      <label className="block text-[11px] text-[#6B7280] mb-1">
                        Courier Name
                      </label>
                      <input
                        type="text"
                        value={courier}
                        onChange={(e) => setCourier(e.target.value)}
                        placeholder="BlueDart Express"
                        className="w-full h-9 px-3 border border-[#E5E7EB] rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#6B7280] mb-1">
                        Tracking AWB Number
                      </label>
                      <input
                        type="text"
                        value={trackingNumber}
                        onChange={(e) => setTrackingNumber(e.target.value)}
                        placeholder="e.g. BLRD-8849201"
                        className="w-full h-9 px-3 border border-[#E5E7EB] rounded-xl text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-[#E5E7EB]">
              <button
                onClick={() => window.open(`/api/orders/${selectedOrder.orderNumber.replace("#", "")}/invoice`, "_blank")}
                className="h-9 px-4 border border-[#E5E7EB] hover:border-[#111111] rounded-full text-xs font-medium text-[#111111] inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Invoice</span>
              </button>

              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="px-4 py-2 border border-[#E5E7EB] rounded-full text-xs font-medium text-[#111111]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateStatus}
                  className="px-5 py-2 bg-[#111111] text-white rounded-full text-xs font-medium hover:bg-[#222222]"
                >
                  Save Status
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
