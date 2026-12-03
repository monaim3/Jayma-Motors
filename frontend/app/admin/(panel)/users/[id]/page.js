import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { AccountBadge } from "@/components/features/admin/StaffBadges";
import { StaffUserEditor } from "@/components/features/admin/StaffUserEditor";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { serverFetch } from "@/lib/api/server-fetch";
import { auditEventLabel, formatWhen } from "@/lib/staff";

export const metadata = {
  title: "Staff member",
};

async function StaffDetail({ params }) {
  const { id } = await params;
  const path = encodeURIComponent(id);
  const [{ data: user }, { data: history }] = await Promise.all([
    serverFetch(`/admin/users/${path}`, { loginPath: "/admin/login", cache: "no-store" }),
    serverFetch(`/admin/audit-logs?per_page=20&filter[auditable_type]=User&filter[auditable_id]=${path}`, {
      loginPath: "/admin/login",
      cache: "no-store",
    }),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{user.name}</h1>
        <AccountBadge user={user} />
        {user.is_me && <span className="text-sm text-zinc-500">This is you</span>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <StaffUserEditor user={user} />

        <div className="space-y-6">
          <Card>
            <CardHeader title="Account" />
            <CardBody>
              <dl className="space-y-3 text-sm">
                <div>
                  <dt className="text-xs font-medium text-zinc-500">Login email</dt>
                  <dd className="break-all text-ink-950">{user.email}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-zinc-500">Last login</dt>
                  <dd className="text-ink-950">{formatWhen(user.last_login_at)}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-zinc-500">Added</dt>
                  <dd className="text-ink-950">{formatWhen(user.created_at)}</dd>
                </div>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="History" />
            <CardBody>
              {history.length === 0 ? (
                <p className="text-sm text-zinc-500">No changes recorded yet.</p>
              ) : (
                <ol className="space-y-3">
                  {history.map((entry) => (
                    <li key={entry.id} className="text-sm">
                      <p className="font-medium text-ink-950">{auditEventLabel(entry.event)}</p>
                      <p className="text-xs text-zinc-500">
                        {entry.user ? `by ${entry.user.name}, ` : ""}
                        {formatWhen(entry.created_at)}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </>
  );
}

/** Super Admin: one staff account — edit, change role, deactivate (Step 7 §11.10). */
export default function AdminStaffPage({ params }) {
  return (
    <div className="space-y-6">
      <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-ink-950">
        <ArrowLeft className="size-4" aria-hidden="true" />
        All users
      </Link>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <RequirePermission permission="users.manage">
          <StaffDetail params={params} />
        </RequirePermission>
      </Suspense>
    </div>
  );
}
