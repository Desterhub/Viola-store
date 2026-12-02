import React from "react";
import { getAllCatalogProducts } from "@/lib/catalog/server";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function AdminProductsPage() {
  const products = await getAllCatalogProducts({ includeDrafts: true });

  return <AdminProductsClient initialProducts={products} />;
}
