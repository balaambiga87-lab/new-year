import AdminDashboard from "@/components/admin/AdminDashboard";
import { readSiteContent } from "@/lib/content-store";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const content = await readSiteContent();
  return <AdminDashboard initialContent={content} username="admin" />;
}
