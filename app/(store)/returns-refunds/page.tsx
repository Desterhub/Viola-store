import React from "react";
import { Metadata } from "next";
import { ContentPageShell } from "@/components/store/ContentPageShell";

export const metadata: Metadata = {
  title: "Returns & Refunds Policy | VIOLA Audio",
  description: "Transparent return and refund guidelines for fine audio purchases.",
};

export default function ReturnsRefundsPage() {
  return (
    <ContentPageShell
      title="Returns & Refunds"
      subtitle="Transparent, hassle-free replacement and refund policies."
    >
      <h2 className="text-lg font-medium text-[#111111]">7-Day Transit Damage & Defect Guarantee</h2>
      <p>
        If your audio equipment arrives damaged in transit, with manufacturing defects, or missing accessories, please notify us within 7 calendar days of delivery. We will initiate a complimentary reverse pickup and issue an immediate brand-new replacement or a full refund to your original payment method.
      </p>

      <h2 className="text-lg font-medium text-[#111111] pt-3">Refund Process</h2>
      <p>
        Once returned items are received and inspected at our Mumbai acoustic center, refunds are processed within 2 to 4 business days. Refunds are credited back to the source UPI ID, card, or bank account.
      </p>

      <h2 className="text-lg font-medium text-[#111111] pt-3">Return Eligibility</h2>
      <p>
        To ensure acoustic hygiene and preserve manufacturer warranties, returned units must include all original packaging, internal foam inserts, serial barcodes, manuals, and accessories.
      </p>
    </ContentPageShell>
  );
}
