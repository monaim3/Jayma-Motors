import { ArrowLeft, CalendarDays } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { VehicleDetails } from "@/components/features/admin/VehicleDetails";
import { VehicleTransfer } from "@/components/features/admin/VehicleTransfer";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { getCurrentUser } from "@/lib/api/session";
import { serverFetch } from "@/lib/api/server-fetch";
import { formatAppointmentDate } from "@/lib/appointments";
import { formatWhen } from "@/lib/staff";

export const metadata = {
  title: "Vehicle",
};

async function VehicleDetail({ params }) {
  const { id } = await params;
  const options = { loginPath: "/admin/login", cache: "no-store" };
  const [{ data: vehicle }, { data: brands }, user] = await Promise.all([
    serverFetch(`/admin/vehicles/${encodeURIComponent(id)}`, options),
    serverFetch("/vehicle-brands", options),
    getCurrentUser("/admin/login"),
  ]);
  const canTransfer = user.permissions.includes("vehicles.transfer");

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">
          {vehicle.brand_name} {vehicle.model}
        </h1>
        <span className="rounded-control bg-white px-2.5 py-1 font-mono text-sm ring-1 ring-zinc-300">
          {vehicle.registration_number}
        </span>
        {vehicle.archived && <Badge tone="neutral">Removed by the customer</Badge>}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Details" />
            <CardBody>
              <VehicleDetails key={vehicle.registration_number + vehicle.model} vehicle={vehicle} brands={brands} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Bookings" description="The 20 most recent." />
            <CardBody>
              {vehicle.appointments.length === 0 ? (
                <p className="flex items-center gap-2 text-sm text-zinc-500">
                  <CalendarDays className="size-4" aria-hidden="true" />
                  No bookings yet.
                </p>
              ) : (
                <ul className="divide-y divide-zinc-100 rounded-control border border-zinc-200">
                  {vehicle.appointments.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/admin/appointments/${item.id}`}
                        className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2.5 text-sm hover:bg-zinc-50"
                      >
                        <span className="w-32 font-medium text-ink-950">
                          {formatAppointmentDate(item.preferred_date)}
                        </span>
                        <span className="min-w-0 flex-1 text-zinc-600">
                          {item.service ?? "—"} · {item.contact_name}
                        </span>
                        <StatusBadge status={item.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Owner" />
            <CardBody className="space-y-4">
              {vehicle.customer ? (
                <Link href={`/admin/customers/${vehicle.customer.id}`} className="block text-sm hover:text-brand-600">
                  <span className="block font-medium text-ink-950">{vehicle.customer.name}</span>
                  <span className="text-zinc-500">
                    {vehicle.customer.phone_display} · {vehicle.customer.has_account ? "Online account" : "Walk-in"}
                  </span>
                </Link>
              ) : (
                <p className="text-sm text-zinc-500">No owner.</p>
              )}
              {canTransfer && <VehicleTransfer vehicle={vehicle} />}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Ownership history" />
            <CardBody>
              <ol className="space-y-3">
                {vehicle.ownerships.map((ownership, index) => (
                  // Ownership periods have no id in the response; order is stable (newest first).
                  <li key={`${ownership.started_at}-${index}`} className="text-sm">
                    <p className="font-medium text-ink-950">
                      {ownership.customer?.name ?? "Unknown"}
                      {!ownership.ended_at && (
                        <span className="ml-2 text-xs font-normal text-success-700">current</span>
                      )}
                    </p>
                    <p className="text-xs text-zinc-500">
                      From {formatWhen(ownership.started_at)}
                      {ownership.ended_at ? ` to ${formatWhen(ownership.ended_at)}` : ""}
                      {ownership.transferred_by ? ` · moved by ${ownership.transferred_by}` : ""}
                    </p>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}

/** Staff: one car — details, owner, ownership history, bookings (GET /admin/vehicles/{id}). */
export default function AdminVehiclePage({ params }) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/vehicles"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-ink-950"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All vehicles
      </Link>
      <Suspense fallback={<Skeleton className="h-[36rem] w-full" />}>
        <RequirePermission permission="vehicles.manage">
          <VehicleDetail params={params} />
        </RequirePermission>
      </Suspense>
    </div>
  );
}
