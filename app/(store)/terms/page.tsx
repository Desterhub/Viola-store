import React from "react";
import { Metadata } from "next";
import { ContentPageShell } from "@/components/store/ContentPageShell";

export const metadata: Metadata = {
  title: "Terms & Conditions | VIOLA Audio",
  description: "Terms and conditions governing the purchase and use of the VIOLA platform.",
};

export default function TermsPage() {
  return (
    <ContentPageShell
      title="Terms & Conditions"
      subtitle="Guidelines and legal agreements governing the use of the VIOLA platform."
    >
      <h2 className="text-lg font-medium text-[#111111]">1. Agreement to Terms</h2>
      <p>
        By accessing or using the VIOLA platform (violaaudio.in), you agree to be bound by these Terms and Conditions and our Privacy Policy.
      </p>

      <h2 className="text-lg font-medium text-[#111111] pt-3">2. Pricing and Availability</h2>
      <p>
        All prices displayed on VIOLA are in Indian Rupees (INR) and inclusive of applicable Goods and Services Tax (GST). We reserve the right to correct pricing typographical errors prior to order dispatch.
      </p>

      <h2 className="text-lg font-medium text-[#111111] pt-3">3. Genuine Products Guarantee</h2>
      <p>
        VIOLA guarantees that all audio components sold are 100% genuine, new in factory boxes, and sourced through official Indian distributors.
      </p>
    </ContentPageShell>
  );
}
