import React from "react";
import { Metadata } from "next";
import { ContentPageShell } from "@/components/store/ContentPageShell";

export const metadata: Metadata = {
  title: "Shipping & Delivery Policy | VIOLA Audio",
  description: "Learn about our complimentary insured pan-India delivery procedures.",
};

export default function ShippingDeliveryPage() {
  return (
    <ContentPageShell
      title="Shipping & Delivery"
      subtitle="Complimentary, insured, pan-India white-glove transport for fine audio instruments."
    >
      <h2 className="text-lg font-medium text-[#111111]">Complimentary Pan-India Shipping</h2>
      <p>
        At VIOLA, all orders qualify for complimentary pan-India delivery with zero hidden freight surcharges. Every consignment is 100% insured against loss or damage during transit.
      </p>

      <h2 className="text-lg font-medium text-[#111111] pt-3">Delivery Timelines</h2>
      <ul>
        <li><strong>Metro Cities (Mumbai, Delhi NCR, Bengaluru, Chennai, Kolkata, Hyderabad):</strong> 2 to 4 business days.</li>
        <li><strong>Tier 2 & Other Serviceable Indian Pincodes:</strong> 4 to 6 business days.</li>
        <li><strong>Remote or North-East Territories:</strong> 6 to 8 business days.</li>
      </ul>

      <h2 className="text-lg font-medium text-[#111111] pt-3">Specialist Acoustic Handling</h2>
      <p>
        High-end audio equipment requires meticulous care. Heavy tower speakers and delicate analog cartridges are dispatched with double-walled impact-absorbing outer cartons and shock indicators.
      </p>
    </ContentPageShell>
  );
}
