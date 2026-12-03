import { Suspense } from "react";
import { HolidaysEditor } from "@/components/features/admin/HolidaysEditor";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { SettingsEditor } from "@/components/features/admin/SettingsEditor";
import { Skeleton } from "@/components/ui/Skeleton";
import { serverFetch } from "@/lib/api/server-fetch";

export const metadata = {
  title: "Settings",
};

async function SettingsContent() {
  const options = { loginPath: "/admin/login", cache: "no-store" };
  const [{ data: settings }, { data: holidays }] = await Promise.all([
    serverFetch("/admin/settings", options),
    serverFetch("/admin/holidays?filter[upcoming]=1", options),
  ]);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <SettingsEditor settings={settings} />
      <div className="xl:sticky xl:top-22">
        <HolidaysEditor holidays={holidays} />
      </div>
    </div>
  );
}

/** Manager / Super Admin: site settings and holidays (GET /admin/settings, /admin/holidays). */
export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="mt-1 text-sm text-zinc-500">Contact details, opening hours, booking rules and holidays.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-[40rem] w-full" />}>
        <RequirePermission permission="settings.manage">
          <SettingsContent />
        </RequirePermission>
      </Suspense>
    </div>
  );
}
