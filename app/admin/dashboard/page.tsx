import React from "react";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

// Render instant static shell and hydrate live orders/customers from useAdminStore + /api/admin/sync
// so Dashboard switches in <50ms with zero server DB blocking.
export default function AdminDashboardPage() {
  return (
    <AdminDashboardClient
      initialStats={{
        total_sales: 0,
        total_sales_delta: 12,
        orders_count: 0,
        orders_delta: 8,
        customers_count: 0,
        customers_delta: 15,
        low_stock_count: 0,
        sales_chart: [],
      }}
      initialRecentOrders={[]}
    />
  );
}
