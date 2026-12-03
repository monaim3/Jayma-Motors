import { ChevronLeft, ChevronRight, Plus, Search, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { serverFetch } from "@/lib/api/server-fetch";
import { formatAppointmentDate } from "@/lib/appointments";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Customers",
};

const TABS = [
  { value: "", label: "All" },
  { value: "online", label: "Online account" },
  { value: "walkin", label: "Walk-in" },
  { value: "match", label: "Possible match" },
];

function listHref(params, changes) {
  const next = new URLSearchParams({ ...params, ...changes });
  for (const [key, value] of [...next.entries()]) if (!value) next.delete(key);
  if (!("page" in changes)) next.delete("page");
  const query = next.toString();
  return `/admin/customers${query ? `?${query}` : ""}`;
}

async function CustomerTable({ searchParams }) {
  const params = Object.fromEntries(
    Object.entries(await searchParams).filter(
      ([key, value]) => ["show", "q", "page"].includes(key) && typeof value === "string",
    ),
  );

  const query = new URLSearchParams({ per_page: "20", page: params.page ?? "1" });
  if (params.show === "online") query.set("filter[has_account]", "1");
  if (params.show === "walkin") query.set("filter[has_account]", "0");
  if (params.show === "match") query.set("filter[possible_match]", "1");
  if (params.q) query.set("filter[search]", params.q);

  const { data, meta } = await serverFetch(`/admin/customers?${query}`, {
    loginPath: "/admin/login",
    cache: "no-store",
  });

  return (
    <div className="space-y-4">
      <nav aria-label="Show" className="flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const active = (params.show ?? "") === tab.value;
          return (
            <Link
              key={tab.value}
              href={listHref(params, { show: tab.value })}
              aria-current={active ? "page" : undefined}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition-colors ring-inset",
                active
                  ? "bg-ink-950 text-white ring-ink-950"
                  : "bg-white text-zinc-600 ring-zinc-300 hover:text-ink-950",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <form action="/admin/customers" className="flex gap-2">
        {params.show && <input type="hidden" name="show" value={params.show} />}
        <label className="relative block flex-1">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
          <Input name="q" defaultValue={params.q} placeholder="Name, phone, email or car number" className="pl-9" />
        </label>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      {data.length === 0 ? (
        <Card>
          <EmptyState icon={Users} title="No customers found" description="Try another search or filter." />
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Customer
                </th>
                <th scope="col" className="px-4 py-3">
                  Phone
                </th>
                <th scope="col" className="px-4 py-3">
                  Account
                </th>
                <th scope="col" className="px-4 py-3 text-center">
                  Cars
                </th>
                <th scope="col" className="px-4 py-3">
                  Last booking
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {data.map((customer) => (
                <tr key={customer.id} className="relative transition-colors hover:bg-zinc-50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/customers/${customer.id}`}
                      className="font-medium text-ink-950 after:absolute after:inset-0"
                    >
                      {customer.name}
                    </Link>
                    {customer.email && <span className="block text-xs text-zinc-500">{customer.email}</span>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{customer.phone_display}</td>
                  <td className="px-4 py-3">
                    <span className="flex flex-wrap gap-1.5">
                      {customer.has_account ? (
                        customer.account?.status === "inactive" ? (
                          <Badge tone="neutral">Login off</Badge>
                        ) : (
                          <Badge tone="info">Online</Badge>
                        )
                      ) : (
                        <Badge tone="outline">Walk-in</Badge>
                      )}
                      {customer.possible_match && <Badge tone="warning">Possible match</Badge>}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">{customer.vehicles_count}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-zinc-600">
                    {customer.last_visit ? formatAppointmentDate(customer.last_visit) : "—"}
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

/** Staff: online customers and walk-in records (GET /admin/customers). */
export default function AdminCustomersPage({ searchParams }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Online accounts and walk-in customers. “Possible match” = same phone or email as another record.
          </p>
        </div>
        <Button href="/admin/customers/new" size="sm">
          <Plus aria-hidden="true" />
          New customer
        </Button>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <RequirePermission permission="customers.manage">
          <CustomerTable searchParams={searchParams} />
        </RequirePermission>
      </Suspense>
    </div>
  );
}
