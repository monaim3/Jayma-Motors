import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { ServiceEditor } from "@/components/features/admin/ServiceEditor";

export const metadata = {
  title: "New service",
};

/** Manager / Super Admin: add a service (POST /admin/services). Starts as a draft. */
export default function AdminNewServicePage() {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/services"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-ink-950"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All services
      </Link>
      <h1 className="text-2xl font-bold">New service</h1>
      <Suspense fallback={null}>
        <RequirePermission permission="content.manage">
          <ServiceEditor />
        </RequirePermission>
      </Suspense>
    </div>
  );
}
