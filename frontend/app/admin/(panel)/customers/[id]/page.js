import { ArrowLeft, CalendarDays } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CustomerAccountPanel } from "@/components/features/admin/CustomerAccountPanel";
import { CustomerCars } from "@/components/features/admin/CustomerCars";
import { CustomerForm } from "@/components/features/admin/CustomerForm";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { serverFetch } from "@/lib/api/server-fetch";
import { formatAppointmentDate } from "@/lib/appointments";

export const metadata = {
  title: "Customer",
};

async function CustomerDetail({ params }) {
  const { id } = await params;
  const options = { loginPath: "/admin/login", cache: "no-store" };
  const [{ data: customer }, { data: brands }] = await Promise.all([
    serverFetch(`/admin/customers/${encodeURIComponent(id)}`, options),
    serverFetch("/vehicle-brands", options),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{customer.name}</h1>
        {customer.has_account ? <Badge tone="info">Online account</Badge> : <Badge tone="outline">Walk-in</Badge>}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Details" />
            <CardBody>
              <CustomerForm key={customer.phone + customer.name} customer={customer} />
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Bookings" description="The 20 most recent." />
            <CardBody>
              {customer.appointments.length === 0 ? (
                <p className="flex items-center gap-2 text-sm text-zinc-500">
                  <CalendarDays className="size-4" aria-hidden="true" />
                  No bookings yet.
                </p>
              ) : (
                <ul className="divide-y divide-zinc-100 rounded-control border border-zinc-200">
                  {customer.appointments.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/admin/appointments/${item.id}`}
                        className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2.5 text-sm hover:bg-zinc-50"
                      >
                        <span className="w-32 font-medium text-ink-950">
                          {formatAppointmentDate(item.preferred_date)}
                        </span>
                        <span className="min-w-0 flex-1 text-zinc-600">
                          {item.service ?? "—"} · {item.vehicle} ({item.registration_number})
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
            <CardHeader title="Online account" />
            <CardBody>
              <CustomerAccountPanel customer={customer} />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Cars" />
            <CardBody>
              <CustomerCars customer={customer} brands={brands} />
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}

/** Staff: one customer — details, online account, cars, bookings (GET /admin/customers/{id}). */
export default function AdminCustomerPage({ params }) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/customers"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-ink-950"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All customers
      </Link>
      <Suspense fallback={<Skeleton className="h-[36rem] w-full" />}>
        <RequirePermission permission="customers.manage">
          <CustomerDetail params={params} />
        </RequirePermission>
      </Suspense>
    </div>
  );
}
