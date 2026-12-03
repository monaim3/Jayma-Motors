import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { ServiceEditor } from "@/components/features/admin/ServiceEditor";
import { Skeleton } from "@/components/ui/Skeleton";
import { serverFetch } from "@/lib/api/server-fetch";

export const metadata = {
  title: "Edit service",
};

async function EditService({ params }) {
  const { id } = await params;
  const { data: service } = await serverFetch(`/admin/services/${encodeURIComponent(id)}`, {
    loginPath: "/admin/login",
    cache: "no-store",
  });

  return (
    <>
      <h1 className="text-2xl font-bold">{service.name}</h1>
      <ServiceEditor key={service.updated_at} service={service} />
    </>
  );
}

/** Manager / Super Admin: edit one service (GET/PATCH/DELETE /admin/services/{id}). */
export default function AdminEditServicePage({ params }) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/services"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-ink-950"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All services
      </Link>
      <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
        <RequirePermission permission="content.manage">
          <EditService params={params} />
        </RequirePermission>
      </Suspense>
    </div>
  );
}
