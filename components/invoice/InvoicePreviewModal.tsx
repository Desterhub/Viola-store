"use client";

import React, { useState, useEffect } from "react";
import { X, Printer } from "lucide-react";
import {
  DEFAULT_INVOICE_CONFIG,
  InvoiceCustomizationConfig,
  mergeInvoiceConfig,
} from "@/lib/constants/invoiceConfig";
import { ViolaTaxInvoice } from "./ViolaTaxInvoice";

export interface InvoiceModalProps {
  order: any;
  isOpen: boolean;
  onClose: () => void;
  customConfig?: InvoiceCustomizationConfig;
}

export function InvoicePreviewModal({ order, isOpen, onClose, customConfig }: InvoiceModalProps) {
  const [config, setConfig] = useState<InvoiceCustomizationConfig>(
    customConfig || DEFAULT_INVOICE_CONFIG
  );

  useEffect(() => {
    if (customConfig) {
      setConfig(customConfig);
      return;
    }

    // Try localStorage cache first for instant synchronous render
    try {
      const cached = localStorage.getItem("viola_invoice_config");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object") {
          setConfig(mergeInvoiceConfig(parsed));
        }
      }
    } catch {}

    // Fetch live admin customization settings
    async function loadSettings() {
      try {
        const res = await fetch("/api/admin/settings/invoice");
        if (res.ok) {
          const json = await res.json();
          if (json.config) setConfig(mergeInvoiceConfig(json.config));
        }
      } catch {
        // Fallback to default
      }
    }
    loadSettings();
  }, [customConfig]);

  if (!isOpen || !order) return null;

  const handlePrint = () => {
    // Print in-page without navigating away or opening new browser tabs
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.src = `/api/orders/${order.order_number || order.id}/invoice`;
    document.body.appendChild(iframe);
    iframe.onload = () => {
      setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
          document.body.removeChild(iframe);
        }, 1500);
      }, 300);
    };
  };

  const orderNum = order.order_number || order.id?.slice(0, 8) || "53348";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/60 backdrop-blur-xs overflow-y-auto animate-in fade-in duration-200">
      {/* Modal Dialog Card */}
      <div className="bg-[#EEF0F3] rounded-3xl w-full max-w-4xl max-h-[94vh] flex flex-col shadow-2xl border border-[#D1D5DB] overflow-hidden my-auto">
        
        {/* Modal Toolbar Header */}
        <div className="bg-[#111111] text-white px-5 sm:px-7 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold tracking-wide">
              Tax Invoice #{config.numbering?.prefix || "VLA-"}{orderNum}
            </span>
            <span className="text-[11px] font-medium bg-[#DCFCE7] text-[#15803D] px-2.5 py-0.5 rounded-full capitalize">
              {order.payment_status?.toUpperCase() || "PAID"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="h-8 px-4 bg-white text-[#111111] hover:bg-[#F3F4F6] rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              title="Print or Save as PDF directly in this tab"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-[#9CA3AF] hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close invoice preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Canvas containing exact ViolaTaxInvoice sheet */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 flex justify-center bg-[#EEF0F3]">
          <ViolaTaxInvoice order={order} config={config} />
        </div>
      </div>
    </div>
  );
}
