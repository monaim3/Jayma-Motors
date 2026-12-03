import { Car, ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { serverFetch } from "@/lib/api/server-fetch";
import { formatAppointmentDate } from "@/lib/appointments";

export const metadata = {
  title: "Vehicles",
};

function listHref(params, changes) {
  const next = new URLSearchParams({ ...params, ...changes });
  for (const [key, value] of [...next.entries()]) if (!value) next.delete(key);
  const query = next.toString();
  return `/admin/vehicles${query ? `?${query}` : ""}`;
}

async function VehicleTable({ searchParams }) {
  const params = Object.fromEntries(
    Object.entries(await searchParams).filter(
      ([key, value]) => ["q", "brand", "archived", "page"].includes(key) && typeof value === "string",
    ),
  );

  const query = new URLSearchParams({ per_page: "20", page: params.page ?? "1" });
  if (params.q) query.set("filter[search]", params.q);
  if (params.brand) query.set("filter[brand]", params.brand);
  if (params.archived) query.set("filter[archived]", "1");

  const { data, meta } = await serverFetch(`/admin/vehicles?${query}`, {
    loginPath: "/admin/login",
    cache: "no-store",
  });

  return (
    <div className="space-y-4">
      <form action="/admin/vehicles" className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto_auto]">
        <label className="relative block">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
          <Input
            name="q"
            defaultValue={params.q}
            placeholder="Car number, model, chassis, owner name or phone"
            className="pl-9"
          />
        </label>
        <Select name="brand" defaultValue={params.brand ?? ""} aria-label="Brand">
          <option value="">Every brand</option>
          {meta.brands.map((brand) => (
            <option key={brand} value={brand}>
              {brand}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm text-zinc-600">
          <input
            type="checkbox"
            name="archived"
            value="1"
            defaultChecked={!!params.archived}
            className="accent-brand-600"
          />
          Removed only
        </label>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {data.length === 0 ? (
        <Card>
          <EmptyState
            icon={Car}
            title="No cars found"
            description="Cars are added from a customer's page, or when a customer books or adds one."
          />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Car number
                </th>
                <th scope="col" className="px-4 py-3">
                  Car
                </th>
                <th scope="col" className="px-4 py-3">
                  Owner
                </th>
                <th scope="col" className="px-4 py-3">
                  Last booking
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {data.map((vehicle) => (
                <tr key={vehicle.id} className="relative transition-colors hover:bg-zinc-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/vehicles/${vehicle.id}`}
                      className="font-medium text-ink-950 after:absolute after:inset-0"
                    >
                      {vehicle.registration_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {vehicle.brand_name} {vehicle.model}
                    {vehicle.year && <span className="text-zinc-500"> · {vehicle.year}</span>}
                  </td>
                  <td className="px-4 py-3">
                    {vehicle.customer ? (
                      <>
                        <span className="block">{vehicle.customer.name}</span>
                        <span className="text-xs text-zinc-500">{vehicle.customer.phone_display}</span>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-zinc-600">
                    {vehicle.last_visit ? formatAppointmentDate(vehicle.last_visit) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {meta.last_page > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between text-sm text-zinc-600">
          <span>
            {meta.from}–{meta.to} of {meta.total}
          </span>
          <span className="flex gap-2">
            {meta.current_page > 1 && (
              <Button href={listHref(params, { page: String(meta.current_page - 1) })} variant="outline" size="sm">
                <ChevronLeft aria-hidden="true" />
                Previous
              </Button>
            )}
            {meta.current_page < meta.last_page && (
              <Button href={listHref(params, { page: String(meta.current_page + 1) })} variant="outline" size="sm">
                Next
                <ChevronRight aria-hidden="true" />
              </Button>
            )}
          </span>
        </nav>
      )}
    </div>
  );
}

/** Staff: every car in the system with its current owner (GET /admin/vehicles). */
export default function AdminVehiclesPage({ searchParams }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Vehicles</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Every car number is unique. To add a car, open the owner on the Customers page.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <RequirePermission permission="vehicles.manage">
          <VehicleTable searchParams={searchParams} />
        </RequirePermission>
      </Suspense>
    </div>
  );
}
