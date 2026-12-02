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
        Because VIOLA is an officially appointed retail partner for Bowers &amp; Wilkins, KEF, Marantz, Audio-Technica, SVS, Klipsch, DALI, and Denon, your purchase is covered by the full authorized manufacturer warranty across India.
      </p>

      <h2 className="text-lg font-medium text-[#111111] pt-3">Standard Warranty Periods</h2>
      <ul>
        <li><strong>Loudspeakers (Passive Floor-standing, Bookshelf, Center):</strong> Up to 5 Years Manufacturer Warranty.</li>
        <li><strong>Integrated Amplifiers, AV Receivers &amp; Phono Stages:</strong> 2 to 3 Years Authorized Warranty.</li>
        <li><strong>Active / Powered Subwoofers:</strong> 2 Years Driver &amp; 2 Years Amplifier Warranty.</li>
        <li><strong>Turntables &amp; Analog Cartridges:</strong> 1 to 2 Years Manufacturer Warranty.</li>
      </ul>

      <h2 className="text-lg font-medium text-[#111111] pt-3">How to Claim Warranty</h2>
      <p>
        Simply contact our concierge team at <a href="mailto:redefineaudio@gmail.com" className="underline">redefineaudio@gmail.com</a> or call <a href="tel:+918424034536" className="underline">+91 84240 34536</a> with your invoice number. Our team will coordinate with the respective national brand service center on your behalf.
      </p>
    </ContentPageShell>
  );
}
