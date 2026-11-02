"use client";

import React, { useState } from "react";
import { Plus, MapPin, Trash2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface Address {
  id: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

const INITIAL_ADDRESSES: Address[] = [
  {
    id: "addr-1",
    name: "Rahul Mehta",
    phone: "+91 98765 43210",
    line1: "Flat 402, Signature Towers",
    line2: "Opposite Central Park",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400050",
    isDefault: true,
  },
  {
    id: "addr-2",
    name: "Rahul Mehta (Office)",
    phone: "+91 98765 43210",
    line1: "VIOLA Studio, Plot 14, Commercial Zone",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "400051",
    isDefault: false,
  },
];

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>(INITIAL_ADDRESSES);
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    line1: "",
    line2: "",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "",
  });

  const setDefault = (id: string) => {
    setAddresses((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === id }))
    );
    toast.success("Default delivery address updated");
  };

  const removeAddress = (id: string) => {
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    toast.info("Address removed");
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.line1 || !formData.pincode) {
      toast.error("Please fill in required address fields");
      return;
    }
    const newAddr: Address = {
      id: `addr-${Date.now()}`,
      ...formData,
      isDefault: addresses.length === 0,
    };
    setAddresses([...addresses, newAddr]);
    setShowAddModal(false);
    toast.success("New address added");
    setFormData({
      name: "",
      phone: "",
      line1: "",
      line2: "",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium text-[#111111]">
            Saved Addresses
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Manage your delivery destinations.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="h-10 px-4 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Address</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className={`bg-[#F3F4F6] rounded-2xl p-5 flex flex-col justify-between relative border ${
              addr.isDefault ? "border-[#111111]" : "border-transparent"
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-[#111111]">
                  {addr.name}
                </span>
                {addr.isDefault && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[#111111] text-white">
                    Default
                  </span>
                )}
              </div>

              <p className="text-xs text-[#4B5563] leading-relaxed">
                {addr.line1}
                {addr.line2 && <>, {addr.line2}</>}
                <br />
                {addr.city}, {addr.state} – {addr.pincode}
              </p>
              <p className="text-xs text-[#6B7280] mt-2 font-medium">
                Phone: {addr.phone}
              </p>
            </div>

            <div className="pt-4 border-t border-[#E5E7EB] mt-4 flex items-center justify-between text-xs">
              {!addr.isDefault ? (
                <button
                  onClick={() => setDefault(addr.id)}
                  className="text-xs text-[#111111] font-medium hover:underline"
                >
                  Set as Default
                </button>
              ) : (
                <span className="text-xs text-[#16A34A] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Primary
                </span>
              )}

              <button
                onClick={() => removeAddress(addr.id)}
                className="text-[#6B7280] hover:text-red-600 p-1"
                aria-label="Delete address"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Address Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <h3 className="text-base font-medium text-[#111111]">
              Add New Delivery Address
            </h3>

            <form onSubmit={handleAddSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-[#4B5563] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Rahul Mehta"
                  className="w-full h-9 px-3 border border-[#E5E7EB] rounded-xl focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-[#4B5563] mb-1">
                  Phone *
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="9876543210"
                  className="w-full h-9 px-3 border border-[#E5E7EB] rounded-xl focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-[#4B5563] mb-1">
                  Address Line 1 *
                </label>
                <input
                  type="text"
                  required
                  value={formData.line1}
                  onChange={(e) => setFormData({ ...formData, line1: e.target.value })}
                  placeholder="Flat 402, Signature Towers"
                  className="w-full h-9 px-3 border border-[#E5E7EB] rounded-xl focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-[#4B5563] mb-1">
                  Landmark (Optional)
                </label>
                <input
                  type="text"
                  value={formData.line2}
                  onChange={(e) => setFormData({ ...formData, line2: e.target.value })}
                  placeholder="Opposite Central Park"
                  className="w-full h-9 px-3 border border-[#E5E7EB] rounded-xl focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#4B5563] mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full h-9 px-3 border border-[#E5E7EB] rounded-xl focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#4B5563] mb-1">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value.replace(/\D/g, "") })}
                    placeholder="400050"
                    className="w-full h-9 px-3 border border-[#E5E7EB] rounded-xl focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2 justify-end pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-[#E5E7EB] rounded-full text-xs font-medium text-[#111111]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#111111] text-white rounded-full text-xs font-medium hover:bg-[#222222]"
                >
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
