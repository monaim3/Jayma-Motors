import { Check, UserCog } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { InviteStaffForm } from "@/components/features/admin/InviteStaffForm";
import { AccountBadge } from "@/components/features/admin/StaffBadges";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { serverFetch } from "@/lib/api/server-fetch";
import { PERMISSION_LABELS, formatWhen } from "@/lib/staff";

export const metadata = {
  title: "Users",
};

async function StaffTable() {
  const { data } = await serverFetch("/admin/users", { loginPath: "/admin/login", cache: "no-store" });

  if (data.length === 0) {
    return (
      <Card>
        <EmptyState icon={UserCog} title="No staff yet" description="Invite your first team member above." />
      </Card>
    );
  }

  return (
    <Card className="overflow-x-auto">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">
              Name
            </th>
            <th scope="col" className="px-4 py-3">
              Role
            </th>
            <th scope="col" className="px-4 py-3">
              Account
            </th>
            <th scope="col" className="px-4 py-3">
              Last login
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {data.map((user) => (
            <tr key={user.id} className="relative transition-colors hover:bg-zinc-50">
              <td className="px-4 py-3">
                <Link
                  href={`/admin/users/${user.id}`}
                  className="font-medium text-ink-950 after:absolute after:inset-0"
                >
                  {user.name}
                </Link>
                {user.is_me && <span className="ml-2 text-xs text-zinc-500">(you)</span>}
                <span className="block text-xs text-zinc-500">{user.email}</span>
              </td>
              <td className="px-4 py-3">{user.role_label}</td>
              <td className="px-4 py-3">
                <AccountBadge user={user} />
              </td>
              <td className="px-4 py-3 text-zinc-600">{formatWhen(user.last_login_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/** What each role can do (read-only; the roles are fixed in Phase 1). */
async function RolesTable() {
  const { data: roles } = await serverFetch("/admin/roles", { loginPath: "/admin/login", cache: "no-store" });

  return (
    <Card className="overflow-x-auto">
      <CardHeader
        title="What each role can do"
        description="Roles are fixed for now. Change a person's role to change what they can do."
      />
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="border-y border-zinc-200 bg-zinc-50 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
          <tr>
            <th scope="col" className="px-4 py-3">
              Permission
            </th>
            {roles.map((role) => (
              <th key={role.name} scope="col" className="px-4 py-3 text-center">
                {role.label}
                <span className="block font-normal tracking-normal normal-case">
                  {role.users_count} {role.users_count === 1 ? "person" : "people"}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {Object.entries(PERMISSION_LABELS).map(([permission, label]) => (
            <tr key={permission}>
              <th scope="row" className="px-4 py-2.5 font-normal text-zinc-700">
                {label}
              </th>
              {roles.map((role) => (
                <td key={role.name} className="px-4 py-2.5 text-center">
                  {role.permissions.includes(permission) ? (
                    <Check className="mx-auto size-4 text-success-600" aria-label="Yes" />
                  ) : (
                    <span className="text-zinc-300" aria-label="No">
                      —
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/** Super Admin: staff accounts and roles (GET /admin/users, /admin/roles). */
export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Staff who can log in to this admin panel. Customers are not listed here.
          </p>
        </div>
        <Suspense fallback={null}>
          <RequirePermission permission="users.manage" fallback={null}>
            <InviteStaffForm />
          </RequirePermission>
        </Suspense>
      </div>

      <Suspense fallback={<Skeleton className="h-60 w-full" />}>
        <RequirePermission permission="users.manage">
          <StaffTable />
        </RequirePermission>
      </Suspense>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <RequirePermission permission="users.manage" fallback={null}>
          <RolesTable />
        </RequirePermission>
      </Suspense>
    </div>
  );
}
