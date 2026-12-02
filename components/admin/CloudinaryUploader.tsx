"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { UploadCloud, X, Star, Plus } from "lucide-react";
import { ProductImageItem } from "@/lib/validators/product";
import { toast } from "sonner";

interface CloudinaryUploaderProps {
  images: ProductImageItem[];
  onChange: (images: ProductImageItem[]) => void;
}

export function CloudinaryUploader({ images, onChange }: CloudinaryUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [showUrlModal, setShowUrlModal] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Validate size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`File "${file.name}" exceeds 5MB limit`);
        continue;
      }

      // Validate type
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        toast.error(`File "${file.name}" is not a JPG or PNG`);
        continue;
      }

      // Convert to base64 preview or upload to Cloudinary
      const reader = new FileReader();
      reader.onload = (event) => {
        const previewUrl = event.target?.result as string;
        const newImg: ProductImageItem = {
          id: `temp-${Date.now()}-${i}`,
          url: previewUrl,
          public_id: `viola_${Date.now()}`,
          is_main: images.length === 0 && i === 0,
          sort_order: images.length + i,
        };
        onChange([...images, newImg]);
      };
      reader.readAsDataURL(file);
    }

    if (fileInputRef.current) fileInputRef.current.value = "";
    toast.success("Images added to preview");
  };

  const handleAddUrl = () => {
    if (!urlInput.trim()) return;
    const newImg: ProductImageItem = {
      id: `url-${Date.now()}`,
      url: urlInput.trim(),
      public_id: `external_${Date.now()}`,
      is_main: images.length === 0,
      sort_order: images.length,
    };
    onChange([...images, newImg]);
    setUrlInput("");
    setShowUrlModal(false);
    toast.success("Image URL added");
  };

  const removeImage = (index: number) => {
    const updated = images.filter((_, i) => i !== index);
    if (updated.length > 0 && !updated.some((img) => img.is_main)) {
      updated[0].is_main = true;
    }
    onChange(updated);
  };

  const setMainImage = (index: number) => {
    const updated = images.map((img, i) => ({
      ...img,
      is_main: i === index,
    }));
    onChange(updated);
  };

  return (
    <div className="space-y-4">
      {/* Upload Zone matching Image 4 */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className="border-2 border-dashed border-[#D1D5DB] rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-[#F9FAFB] hover:border-[#111111] transition-all duration-200"
      >
        <div className="w-10 h-10 rounded-full bg-[#F3F4F6] flex items-center justify-center mb-3 text-[#111111]">
          <UploadCloud className="w-5 h-5" strokeWidth={1.5} />
        </div>
        <p className="text-xs font-medium text-[#111111]">
          Drag & drop or <span className="underline">click to upload</span>
        </p>
        <p className="text-[11px] text-[#9CA3AF] mt-1">
          JPG, PNG, WebP (Max 5MB) • Recommended min 1200×1200 on white or transparent background
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Or Paste Direct Image URL */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowUrlModal(!showUrlModal)}
          className="text-xs text-[#6B7280] hover:text-[#111111] underline"
        >
          {showUrlModal ? "Cancel" : "+ Add image via direct URL"}
        </button>
      </div>

      {showUrlModal && (
        <div className="flex gap-2 p-3 bg-[#F3F4F6] rounded-xl animate-in fade-in">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://res.cloudinary.com/... or https://images.unsplash.com/..."
            className="flex-1 h-9 px-3 bg-white border border-[#E5E7EB] rounded-lg text-xs"
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="px-4 h-9 bg-[#111111] text-white rounded-lg text-xs font-medium"
          >
            Add
          </button>
        </div>
      )}

      {/* Thumbnail Strip with reorder/delete/main badge matching Image 4 */}
      {images.length > 0 && (
        <div className="flex flex-wrap gap-3 pt-2">
          {images.map((img, index) => (
            <div
              key={img.id || index}
              className={`relative w-24 h-24 rounded-xl border bg-white overflow-hidden p-1 group transition-all ${
                img.is_main ? "border-2 border-gold ring-2 ring-gold/20" : "border-[#E5E7EB]"
              }`}
            >
              <div className="relative w-full h-full">
                <Image
                  src={img.url}
                  alt={img.alt || `Product image ${index + 1}`}
                  fill
                  unoptimized={img.url.startsWith("data:") || img.url.startsWith("http")}
                  className="object-contain"
                />
              </div>

              {/* Set as Main button */}
              <button
                type="button"
                onClick={() => setMainImage(index)}
                className={`absolute bottom-1 left-1 p-1 rounded-md text-[10px] font-medium transition-colors ${
                  img.is_main
                    ? "bg-gold text-white"
                    : "bg-white/90 text-[#6B7280] opacity-0 group-hover:opacity-100 hover:text-gold"
                }`}
                title={img.is_main ? "Main image" : "Set as main image"}
              >
                <Star className="w-3 h-3 fill-current" />
              </button>

              {/* Remove button */}
              <button
                type="button"
                onClick={() => removeImage(index)}
                className="absolute top-1 right-1 p-1 bg-white/90 text-[#DC2626] rounded-md opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white"
                title="Remove image"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}

          {/* Plus tile */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-24 h-24 rounded-xl border-2 border-dashed border-[#D1D5DB] flex flex-col items-center justify-center text-[#9CA3AF] hover:text-[#111111] hover:border-[#111111] transition-colors"
          >
            <Plus className="w-5 h-5 mb-1" />
            <span className="text-[10px]">Add more</span>
          </button>
        </div>
      )}
    </div>
  );
}
