"use client";

import React, { useState, useEffect } from "react";
import { Plus, Trash2, CheckCircle2, MapPin, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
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
  is_default: boolean;
}

export default function AddressesPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const supabase = createClient();

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    line1: "",
    line2: "",
    city: "Mumbai",
    state: "Maharashtra",
    pincode: "",
  });

  const fetchAddresses = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false });

      if (data) {
        setAddresses(data);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const setDefault = async (id: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
      await supabase.from("addresses").update({ is_default: true }).eq("id", id);

      setAddresses((prev) =>
        prev.map((a) => ({ ...a, is_default: a.id === id }))
      );
      toast.success("Default delivery address updated");
    } catch {
      toast.error("Failed to update default address");
    }
  };

  const removeAddress = async (id: string) => {
    try {
      await supabase.from("addresses").delete().eq("id", id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      toast.info("Address removed");
    } catch {
      toast.error("Failed to remove address");
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.line1 || !formData.pincode) {
      toast.error("Please fill in required address fields");
      return;
    }

    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const isFirst = addresses.length === 0;
      const { data, error } = await supabase
        .from("addresses")
        .insert({
          user_id: user.id,
          name: formData.name.trim(),
          phone: formData.phone.trim(),
          line1: formData.line1.trim(),
          line2: formData.line2 ? formData.line2.trim() : null,
          city: formData.city.trim(),
          state: formData.state.trim(),
          pincode: formData.pincode.trim(),
          is_default: isFirst,
        })
        .select()
        .single();

      if (error) throw error;

      if (data) {
        setAddresses([data, ...addresses]);
      }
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
    } catch (err: any) {
      toast.error(err.message || "Failed to add address");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-xs text-[#736E67]">Loading addresses...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium text-[#181614]">
            Saved Addresses
          </h1>
          <p className="text-xs sm:text-sm text-[#736E67] mt-1">
            Manage your delivery destinations.
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="h-10 px-4 bg-[#181614] text-white hover:bg-black rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add New Address</span>
        </button>
      </div>

      {addresses.length === 0 ? (
        <div className="bg-[#F9F7F3] rounded-3xl p-10 text-center border border-[#EBE5DB] max-w-lg mx-auto space-y-3">
          <div className="w-12 h-12 rounded-full bg-white border border-[#EBE5DB] flex items-center justify-center mx-auto text-[#736E67]">
            <MapPin className="w-5 h-5" />
          </div>
          <h3 className="text-base font-medium text-[#181614]">No saved addresses yet</h3>
          <p className="text-xs text-[#736E67] leading-relaxed">
            Add your primary shipping destination for expedited checkout on all orders.
          </p>
          <div className="pt-2">
            <button
              onClick={() => setShowAddModal(true)}
              className="h-9 px-5 bg-[#181614] text-white hover:bg-black rounded-full text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Your First Address</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`bg-[#F9F7F3] rounded-3xl p-6 flex flex-col justify-between relative border ${
                addr.is_default ? "border-[#C9A227]" : "border-[#EBE5DB]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-[#181614]">
                    {addr.name}
                  </span>
                  {addr.is_default && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-[#181614] text-white">
                      Default
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#736E67] leading-relaxed">
                  {addr.line1}
                  {addr.line2 && <>, {addr.line2}</>}
                  <br />
                  {addr.city}, {addr.state} – {addr.pincode}
                </p>
                <p className="text-xs text-[#181614] mt-2 font-medium">
                  Phone: {addr.phone}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 mt-4 border-t border-[#EBE5DB]">
                {!addr.is_default ? (
                  <button
                    onClick={() => setDefault(addr.id)}
                    className="text-xs font-medium text-[#736E67] hover:text-[#181614]"
                  >
                    Set as Default
                  </button>
                ) : (
                  <span className="text-xs text-[#C9A227] flex items-center gap-1 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Primary Address
                  </span>
                )}

                <button
                  onClick={() => removeAddress(addr.id)}
                  className="p-1.5 text-[#9CA3AF] hover:text-[#DC2626] rounded-full hover:bg-white transition-colors"
                  aria-label="Remove address"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Address Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-floating border border-[#EBE5DB]">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-medium text-[#181614]">
                Add New Delivery Address
              </h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-[#736E67] hover:text-[#181614] rounded-full hover:bg-[#F9F7F3]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-medium text-[#181614] mb-1">
                  Recipient Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter full name"
                  className="w-full h-10 px-3.5 bg-[#F9F7F3] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#C9A227]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="10-digit mobile number"
                  className="w-full h-10 px-3.5 bg-[#F9F7F3] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#C9A227]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">
                  Flat, Suite, Building *
                </label>
                <input
                  type="text"
                  required
                  value={formData.line1}
                  onChange={(e) => setFormData({ ...formData, line1: e.target.value })}
                  placeholder="e.g. Apartment 402"
                  className="w-full h-10 px-3.5 bg-[#F9F7F3] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#C9A227]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#181614] mb-1">
                  Street / Area
                </label>
                <input
                  type="text"
                  value={formData.line2}
                  onChange={(e) => setFormData({ ...formData, line2: e.target.value })}
                  placeholder="e.g. Near Central Library"
                  className="w-full h-10 px-3.5 bg-[#F9F7F3] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#C9A227]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#181614] mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full h-10 px-3.5 bg-[#F9F7F3] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#C9A227]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-[#181614] mb-1">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    placeholder="6 digits"
                    className="w-full h-10 px-3.5 bg-[#F9F7F3] border border-[#EBE5DB] rounded-xl text-[#181614] focus:outline-none focus:border-[#C9A227]"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="h-10 px-4 rounded-full border border-[#EBE5DB] text-[#736E67] hover:bg-[#F9F7F3]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-10 px-5 rounded-full bg-[#181614] text-white hover:bg-black font-medium disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Save Address"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
