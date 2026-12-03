import { Plus } from "lucide-react";
import { Suspense } from "react";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { ServiceList } from "@/components/features/admin/ServiceList";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { serverFetch } from "@/lib/api/server-fetch";

export const metadata = {
  title: "Services",
};

async function Services() {
  const { data } = await serverFetch("/admin/services", { loginPath: "/admin/login", cache: "no-store" });
  return <ServiceList services={data} />;
}

/** Manager / Super Admin: the services shown on the website (GET /admin/services). */
export default function AdminServicesPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Services</h1>
          <p className="mt-1 text-sm text-zinc-500">
            What the website lists, in this order. Drafts are hidden from visitors.
          </p>
        </div>
        <Button href="/admin/services/new" size="sm">
          <Plus aria-hidden="true" />
          New service
        </Button>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <RequirePermission permission="content.manage">
          <Services />
        </RequirePermission>
      </Suspense>
    </div>
  );
}
