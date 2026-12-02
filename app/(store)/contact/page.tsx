"use client";

import React, { useState } from "react";
import { Mail, Phone, MapPin, Clock, Send, MessageCircle } from "lucide-react";
import { toast } from "sonner";

const WHATSAPP_URL =
  "https://wa.me/918424034536?text=Hello%20VIOLA%20Audio%2C%20I%20would%20like%20assistance%20regarding%20your%20audio%20systems.";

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
              <a href="mailto:redefineaudio@gmail.com" className="hover:text-[#111111] underline">
                redefineaudio@gmail.com
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[#4B5563]">
              <MessageCircle className="w-4 h-4 text-[#15803D] shrink-0" strokeWidth={1.5} />
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#15803D] hover:text-[#166534] underline underline-offset-2"
                title="Open WhatsApp chat directly"
              >
                +91 84240 34536 (WhatsApp Chat)
              </a>
              <span className="text-[#D1D5DB]">|</span>
              <a
                href="tel:+918424034536"
                className="inline-flex items-center gap-1 text-xs text-[#4B5563] hover:text-[#111111]"
                title="Call Studio Phone"
              >
                <Phone className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Call</span>
              </a>
            </div>

            <div className="flex items-start gap-3 text-xs sm:text-sm text-[#4B5563]">
              <Clock className="w-4 h-4 text-[#111111] shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                Monday – Saturday: 11:00 AM – 8:40 PM<br />
                Sunday: 11:00 AM – 6:00 PM
              </div>
            </div>

            <div className="pt-2">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full h-10 px-4 bg-[#15803D] hover:bg-[#166534] text-white rounded-full text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Direct WhatsApp Consultation (+91 84240 34536)</span>
              </a>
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
                  placeholder="Your Name"
                  className="w-full h-10 px-3.5 bg-white border border-[#EBE5DB] rounded-xl text-[#181614] focus:border-[#C9A227] focus:outline-none"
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
                  placeholder="+91 84240 34536"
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
