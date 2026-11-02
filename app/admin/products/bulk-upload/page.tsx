"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Upload, Download, CheckCircle2, AlertCircle, FileText } from "lucide-react";
import Papa from "papaparse";
import { toast } from "sonner";

interface ParsedProduct {
  name: string;
  sku: string;
  category: string;
  brand: string;
  price_mrp: number;
  price_discounted?: number;
  stock_qty: number;
  specs?: Record<string, string>;
  isValid: boolean;
  errors: string[];
}

export default function BulkUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedProduct[]>([]);
  const [importing, setImporting] = useState(false);
  const [importDone, setImportDone] = useState(false);

  const downloadTemplate = () => {
    const csvContent =
      "name,sku,category,brand,price_mrp,price_discounted,stock_qty,short_description,spec:Type,spec:Impedance,spec:Power Handling\n" +
      "603 S3 Floor-standing Speakers,BW-603-S3-WNT,speakers,Bowers & Wilkins,210000,185000,10,Premium 3-way floor-standing tower speakers,Floor-standing,8 Ohms,30 - 200 W\n" +
      "Q350 Bookshelf Speakers,KEF-Q350-BLK,speakers,KEF,48000,42000,15,Uni-Q driver array bookshelf speakers,Bookshelf,8 Ohms,15 - 120 W\n";

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "viola_products_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFile = e.target.files?.[0];
    if (!uploadedFile) return;

    setFile(uploadedFile);

    Papa.parse(uploadedFile, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows: ParsedProduct[] = results.data.map((row: any) => {
          const errors: string[] = [];

          if (!row.name?.trim()) errors.push("Missing name");
          if (!row.sku?.trim()) errors.push("Missing SKU");
          if (!row.price_mrp || isNaN(Number(row.price_mrp))) errors.push("Invalid price_mrp");

          const specs: Record<string, string> = {};
          Object.keys(row).forEach((k) => {
            if (k.startsWith("spec:")) {
              const specName = k.replace("spec:", "");
              if (row[k]) specs[specName] = row[k];
            }
          });

          return {
            name: row.name || "",
            sku: row.sku || "",
            category: row.category || "",
            brand: row.brand || "",
            price_mrp: Number(row.price_mrp) || 0,
            price_discounted: row.price_discounted ? Number(row.price_discounted) : undefined,
            stock_qty: Number(row.stock_qty) || 0,
            specs,
            isValid: errors.length === 0,
            errors,
          };
        });

        setParsedRows(rows);
        toast.info(`Parsed ${rows.length} rows from CSV`);
      },
      error: () => {
        toast.error("Failed to parse CSV file");
      },
    });
  };

  const handleConfirmImport = async () => {
    setImporting(true);
    // Simulate upserting
    setTimeout(() => {
      setImporting(false);
      setImportDone(true);
      toast.success(`Successfully imported and upserted ${parsedRows.filter((r) => r.isValid).length} products!`);
    }, 1200);
  };

  const validCount = parsedRows.filter((r) => r.isValid).length;
  const errorCount = parsedRows.filter((r) => !r.isValid).length;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header with Back Arrow */}
      <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="p-1.5 rounded-full hover:bg-[#F3F4F6] text-[#6B7280] hover:text-[#111111] transition-colors"
          >
            <ArrowLeft className="w-5 h-5 stroke-[1.5]" />
          </Link>
          <div>
            <h1 className="text-xl font-medium text-[#111111]">Bulk Upload CSV</h1>
            <p className="text-xs text-[#6B7280]">
              Upload audio equipment catalog items in bulk via standardized CSV format.
            </p>
          </div>
        </div>

        <button
          onClick={downloadTemplate}
          className="h-9 px-4 bg-white border border-[#E5E7EB] hover:border-[#111111] rounded-full text-xs font-medium text-[#111111] inline-flex items-center gap-2 transition-colors"
        >
          <Download className="w-3.5 h-3.5 stroke-[1.5]" />
          <span>Download Template CSV</span>
        </button>
      </div>

      {/* Upload Zone */}
      {!importDone && (
        <div className="bg-white rounded-2xl border-2 border-dashed border-[#E5E7EB] hover:border-[#111111] p-10 text-center transition-colors">
          <input
            type="file"
            accept=".csv"
            id="csv-file-input"
            onChange={handleFileUpload}
            className="hidden"
          />
          <label htmlFor="csv-file-input" className="cursor-pointer flex flex-col items-center">
            <div className="w-12 h-12 rounded-full bg-[#F3F4F6] flex items-center justify-center mb-3 text-[#111111]">
              <Upload className="w-6 h-6 stroke-[1.25]" />
            </div>
            <p className="text-sm font-medium text-[#111111] mb-1">
              {file ? file.name : "Click to select or drag and drop CSV file"}
            </p>
            <p className="text-xs text-[#6B7280]">
              Must use comma separation with headers: name, sku, category, brand, price_mrp...
            </p>
          </label>
        </div>
      )}

      {/* Preview Table */}
      {parsedRows.length > 0 && !importDone && (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-medium text-[#111111]">
                Total Rows: {parsedRows.length}
              </span>
              <span className="text-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 rounded-full font-medium">
                {validCount} Valid
              </span>
              {errorCount > 0 && (
                <span className="text-[#B91C1C] bg-[#FEE2E2] px-2 py-0.5 rounded-full font-medium">
                  {errorCount} Errors
                </span>
              )}
            </div>

            <button
              onClick={handleConfirmImport}
              disabled={importing || validCount === 0}
              className="h-10 px-6 bg-[#111111] text-white hover:bg-[#222222] rounded-full text-xs font-medium transition-all disabled:opacity-50"
            >
              {importing ? "Importing..." : `Confirm Import (${validCount} Products)`}
            </button>
          </div>

          <div className="overflow-x-auto max-h-80">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[#6B7280]">
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">SKU</th>
                  <th className="pb-2 font-medium">Name</th>
                  <th className="pb-2 font-medium">Category</th>
                  <th className="pb-2 font-medium">Brand</th>
                  <th className="pb-2 font-medium">MRP (₹)</th>
                  <th className="pb-2 font-medium">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {parsedRows.map((r, i) => (
                  <tr key={i} className="hover:bg-[#F9FAFB]">
                    <td className="py-2.5">
                      {r.isValid ? (
                        <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                      ) : (
                        <div className="flex items-center gap-1 text-red-600">
                          <AlertCircle className="w-4 h-4" />
                          <span className="text-[10px]">{r.errors.join(", ")}</span>
                        </div>
                      )}
                    </td>
                    <td className="font-mono text-[11px] text-[#4B5563]">{r.sku}</td>
                    <td className="font-medium text-[#111111]">{r.name}</td>
                    <td className="text-[#6B7280]">{r.category}</td>
                    <td className="text-[#6B7280]">{r.brand}</td>
                    <td className="font-semibold text-[#111111]">₹ {r.price_mrp.toLocaleString("en-IN")}</td>
                    <td className="text-[#111111]">{r.stock_qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {importDone && (
        <div className="bg-[#DCFCE7] rounded-2xl p-8 text-center space-y-3">
          <CheckCircle2 className="w-10 h-10 text-[#15803D] mx-auto" />
          <h2 className="text-base font-semibold text-[#15803D]">
            Bulk Import Completed Successfully
          </h2>
          <p className="text-xs text-[#166534]">
            {validCount} audio equipment items have been upserted into the database catalog.
          </p>
          <div className="pt-2">
            <Link
              href="/admin/products"
              className="px-6 py-2 bg-[#111111] text-white rounded-full text-xs font-medium hover:bg-[#222222] inline-block"
            >
              Return to Products
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
