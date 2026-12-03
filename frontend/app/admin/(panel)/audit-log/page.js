import { ChevronLeft, ChevronRight, History } from "lucide-react";
import { Suspense } from "react";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { serverFetch } from "@/lib/api/server-fetch";
import { auditEventLabel, formatWhen } from "@/lib/staff";

export const metadata = {
  title: "Audit Log",
};

const FILTERS = ["event", "type", "user", "from", "to", "page"];

function listHref(params, changes) {
  const next = new URLSearchParams({ ...params, ...changes });
  for (const [key, value] of [...next.entries()]) if (!value) next.delete(key);
  const query = next.toString();
  return `/admin/audit-log${query ? `?${query}` : ""}`;
}

/** A stored value as short readable text. */
function show(value) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

/** Old → new, one line per field. */
function Changes({ entry }) {
  const keys = [...new Set([...Object.keys(entry.old_values ?? {}), ...Object.keys(entry.new_values ?? {})])];
  if (keys.length === 0 && !entry.note) return <p className="text-zinc-500">No details recorded.</p>;

  return (
    <div className="space-y-2">
      {keys.length > 0 && (
        <table className="w-full text-xs">
          <thead className="text-left text-zinc-500">
            <tr>
              <th scope="col" className="py-1 pr-3 font-medium">
                Field
              </th>
              <th scope="col" className="py-1 pr-3 font-medium">
                Before
              </th>
              <th scope="col" className="py-1 font-medium">
                After
              </th>
            </tr>
          </thead>
          <tbody className="align-top">
            {keys.map((key) => (
              <tr key={key}>
                <td className="py-1 pr-3 font-mono text-zinc-600">{key}</td>
                <td className="py-1 pr-3 break-all text-danger-700">{show(entry.old_values?.[key])}</td>
                <td className="py-1 break-all text-success-700">{show(entry.new_values?.[key])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {entry.note && <p className="text-zinc-600">Note: “{entry.note}”</p>}
      {entry.ip_address && <p className="text-zinc-400">IP {entry.ip_address}</p>}
    </div>
  );
}

async function AuditTable({ searchParams }) {
  const params = Object.fromEntries(
    Object.entries(await searchParams).filter(([key, value]) => FILTERS.includes(key) && typeof value === "string"),
  );

  const query = new URLSearchParams({ per_page: "30", page: params.page ?? "1" });
  if (params.event) query.set("filter[event]", params.event);
  if (params.type) query.set("filter[auditable_type]", params.type);
  if (params.user) query.set("filter[user_id]", params.user);
  if (params.from) query.set("filter[date_from]", params.from);
  if (params.to) query.set("filter[date_to]", params.to);

  const { data, meta } = await serverFetch(`/admin/audit-logs?${query}`, {
    loginPath: "/admin/login",
    cache: "no-store",
  });
  const { filters } = meta;

  return (
    <div className="space-y-4">
      {/* Plain GET form: filters live in the URL. */}
      <form
        action="/admin/audit-log"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto_auto_auto_auto]"
      >
        <Select name="event" defaultValue={params.event ?? ""} aria-label="What happened">
          <option value="">Every change</option>
          {filters.events.map((event) => (
            <option key={event} value={event}>
              {auditEventLabel(event)}
            </option>
          ))}
        </Select>
        <Select name="type" defaultValue={params.type ?? ""} aria-label="Record type">
          <option value="">Every record type</option>
          {filters.types.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
        <Select name="user" defaultValue={params.user ?? ""} aria-label="Who">
          <option value="">Everyone</option>
          {filters.users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </Select>
        <label className="flex items-center gap-2 text-sm text-zinc-600">
          From
          <Input type="date" name="from" defaultValue={params.from} className="w-auto" />
        </label>
        <label className="flex items-center gap-2 text-sm text-zinc-600">
          To
          <Input type="date" name="to" defaultValue={params.to} className="w-auto" />
        </label>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
        <Button href="/admin/audit-log" variant="ghost">
          Clear
        </Button>
      </form>

      {data.length === 0 ? (
        <Card>
          <EmptyState icon={History} title="Nothing recorded" description="Try another filter or date range." />
        </Card>
      ) : (
        <Card className="divide-y divide-zinc-100">
          {data.map((entry) => (
            <details key={entry.id} className="group px-4 py-3 open:bg-zinc-50">
              <summary className="grid cursor-pointer list-none grid-cols-1 gap-1 sm:grid-cols-[11rem_minmax(0,1fr)_auto] sm:items-center sm:gap-4">
                <span className="text-xs text-zinc-500">{formatWhen(entry.created_at)}</span>
                <span className="text-sm">
                  <span className="font-medium text-ink-950">{auditEventLabel(entry.event)}</span>
                  <span className="text-zinc-500">
                    {" "}
                    · {entry.subject.type} #{entry.subject.id}
                  </span>
                </span>
                <span className="text-sm text-zinc-600">{entry.user?.name ?? "Website / system"}</span>
              </summary>
              <div className="mt-3 text-sm sm:pl-[12rem]">
                <Changes entry={entry} />
              </div>
            </details>
          ))}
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
                Newer
              </Button>
            )}
            {meta.current_page < meta.last_page && (
              <Button href={listHref(params, { page: String(meta.current_page + 1) })} variant="outline" size="sm">
                Older
                <ChevronRight aria-hidden="true" />
              </Button>
            )}
          </span>
        </nav>
      )}
    </div>
  );
}

/** Super Admin: who changed what, newest first (GET /admin/audit-logs). Click a row for old → new. */
export default function AdminAuditLogPage({ searchParams }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Audit Log</h1>
        <p className="mt-1 text-sm text-zinc-500">Every important change: who made it, when, and what changed.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <RequirePermission permission="audit-logs.view">
          <AuditTable searchParams={searchParams} />
        </RequirePermission>
      </Suspense>
    </div>
  );
}
