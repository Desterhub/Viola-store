import React from "react";
import { Metadata } from "next";
import { ContentPageShell } from "@/components/store/ContentPageShell";

export const metadata: Metadata = {
  title: "Warranty Policy | VIOLA Audio",
  description: "Official authorized brand warranty information across all audio categories.",
};

export default function WarrantyPage() {
  return (
    <ContentPageShell
      title="Authorized Brand Warranty"
      subtitle="Complete peace of mind with 100% genuine Indian brand warranties."
    >
      <h2 className="text-lg font-medium text-[#111111]">100% Authorized Manufacturer Coverage</h2>
      <p>
        Because VIOLA is an officially appointed retail partner for Bowers & Wilkins, KEF, Marantz, Pro-Ject, SVS, Klipsch, DALI, and Yamaha, your purchase is covered by the full authorized manufacturer warranty across India.
      </p>

      <h2 className="text-lg font-medium text-[#111111] pt-3">Standard Warranty Periods</h2>
      <ul>
        <li><strong>Loudspeakers (Passive Floor-standing, Bookshelf, Center):</strong> Up to 5 Years Manufacturer Warranty.</li>
        <li><strong>Integrated Amplifiers, AV Receivers & Phono Stages:</strong> 2 to 3 Years Authorized Warranty.</li>
        <li><strong>Active / Powered Subwoofers:</strong> 2 Years Driver & 2 Years Amplifier Warranty.</li>
        <li><strong>Turntables & Analog Cartridges:</strong> 1 to 2 Years Manufacturer Warranty.</li>
      </ul>

      <h2 className="text-lg font-medium text-[#111111] pt-3">How to Claim Warranty</h2>
      <p>
        Simply contact our concierge team at <a href="mailto:support@violaaudio.in" className="underline">support@violaaudio.in</a> with your invoice number. Our team will coordinate with the respective national brand service center on your behalf.
      </p>
    </ContentPageShell>
  );
}
