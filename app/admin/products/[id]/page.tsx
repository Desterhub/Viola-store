import { redirect } from "next/navigation";

export default function AdminProductViewPage({ params }: { params: { id: string } }) {
  redirect(`/admin/products/${params.id}/edit`);
}
