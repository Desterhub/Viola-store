"use client";

import React, { useState } from "react";
import { Mail, Phone, MapPin, Clock, Send } from "lucide-react";
import { toast } from "sonner";

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    orderId: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      toast.error("Please fill in required fields");
      return;
    }
    setLoading(true);
    // Simulate inquiry recording
    setTimeout(() => {
      setLoading(false);
      toast.success("Thank you! Our acoustic specialists will respond within 4 business hours.");
      setFormData({ name: "", email: "", phone: "", orderId: "", message: "" });
    }, 600);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 sm:py-14">
      <div className="text-center max-w-xl mx-auto mb-12">
        <h1 className="text-3xl sm:text-4xl font-normal text-[#111111] mb-2">
          Contact Our Concierge Team
        </h1>
        <p className="text-xs sm:text-sm text-[#6B7280]">
          Whether you need advice on matching an amplifier to your room dimensions or need order support, our team is ready to assist.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Contact Information Cards (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#F3F4F6] rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-medium text-[#111111]">Listening Studio & Retail</h2>
            
            <div className="flex items-start gap-3 text-xs sm:text-sm text-[#4B5563]">
              <MapPin className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                <strong>VIOLA Audio Pvt Ltd</strong><br />
                Acoustic Studio, Bandra West<br />
                Mumbai, Maharashtra 400050, India
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#4B5563]">
              <Mail className="w-4 h-4 text-[#111111] shrink-0" strokeWidth={1.5} />
              <a href="mailto:support@violaaudio.in" className="hover:text-[#111111] underline">
                support@violaaudio.in
              </a>
            </div>

            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#4B5563]">
              <Phone className="w-4 h-4 text-[#111111] shrink-0" strokeWidth={1.5} />
              <a href="tel:+919876543210" className="hover:text-[#111111]">
                +91 98765 43210
              </a>
            </div>

            <div className="flex items-start gap-3 text-xs sm:text-sm text-[#4B5563]">
              <Clock className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                Monday – Saturday: 10:30 AM – 7:30 PM<br />
                Sunday: Closed (Private Bookings Only)
              </div>
            </div>
          </div>
        </div>

        {/* Form (7 Cols) */}
        <div className="lg:col-span-7 bg-[#F3F4F6] rounded-2xl p-6 sm:p-8">
          <h2 className="text-base font-medium text-[#111111] mb-5">
            Send Us a Message
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-[#4B5563] mb-1">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Rahul Mehta"
                  className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-[#4B5563] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="rahul@example.com"
                  className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-[#4B5563] mb-1">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-[#4B5563] mb-1">
                  Order ID (If applicable)
                </label>
                <input
                  type="text"
                  value={formData.orderId}
                  onChange={(e) => setFormData({ ...formData, orderId: e.target.value })}
                  placeholder="#10482"
                  className="w-full h-10 px-3.5 bg-white border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#4B5563] mb-1">
                Your Message *
              </label>
              <textarea
                required
                rows={5}
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                placeholder="How can our audio team assist you today?"
                className="w-full p-3.5 bg-white border border-[#E5E7EB] rounded-xl text-[#111111] focus:border-[#111111] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-11 px-7 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium inline-flex items-center gap-2 transition-all disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{loading ? "Sending..." : "Submit Inquiry"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
