import React from "react";
import { Metadata } from "next";
import { ContentPageShell } from "@/components/store/ContentPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy | VIOLA Audio",
  description: "How VIOLA protects and manages your personal and payment data.",
};

export default function PrivacyPage() {
  return (
    <ContentPageShell
      title="Privacy Policy"
      subtitle="Our commitment to safeguarding your personal data and privacy."
    >
      <h2 className="text-lg font-medium text-[#111111]">1. Data We Collect</h2>
      <p>
        We collect only the information necessary to fulfill your orders, provide audio consultation, and deliver customer care: your name, shipping address, contact email, and telephone number.
      </p>

      <h2 className="text-lg font-medium text-[#111111] pt-3">2. Payment Security</h2>
      <p>
        VIOLA never stores your credit/debit card numbers or UPI PINs. All online payments are handled directly by Razorpay using PCI-DSS Level 1 compliant bank-grade encryption.
      </p>

      <h2 className="text-lg font-medium text-[#111111] pt-3">3. No Third-Party Data Sharing</h2>
      <p>
        We do not sell, rent, or trade your contact information with external marketing agencies. Your data is used exclusively to facilitate your listening journey with VIOLA.
      </p>
    </ContentPageShell>
  );
}
