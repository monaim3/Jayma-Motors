"use client";

import { MailPlus, Save, UserCheck, UserX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { api, ensureCsrfCookie } from "@/lib/api/browser-client";
import { STAFF_ROLES } from "@/lib/staff";

/**
 * Edit one staff account: name, phone, role; deactivate / reactivate; re-send
 * the invitation. The API refuses (409) anything that would leave the workshop
 * without an active Super Admin, or lock you out of your own account.
 */
export function StaffUserEditor({ user }) {
  const router = useRouter();
  const [busy, setBusy] = useState(null); // "save" | "status" | "invite"
  const [errors, setErrors] = useState({});
  const active = user.status === "active";

  const call = async (kind, request, success) => {
    setBusy(kind);
    setErrors({});
    try {
      await ensureCsrfCookie();
      await request();
      toast.success(success);
      router.refresh();
    } catch (error) {
      if (error.isValidation) setErrors(error.fieldErrors);
      else toast.error(error.message);
    } finally {
      setBusy(null);
    }
  };

  const save = (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    call("save", () => api.patch(`/admin/users/${user.id}`, values), "Changes saved");
  };

  const toggleStatus = () => {
    if (
      active &&
      !window.confirm(`Deactivate ${user.name}? They are signed out straight away and can no longer log in.`)
    )
      return;
    call(
      "status",
      () => api.post(`/admin/users/${user.id}/${active ? "deactivate" : "activate"}`),
      active ? `${user.name} is deactivated` : `${user.name} can log in again`,
    );
  };

  const resendInvite = () =>
    call("invite", () => api.post(`/admin/users/${user.id}/resend-invite`), `New invitation sent to ${user.email}`);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Details and role" />
        <CardBody>
          <form onSubmit={save} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="user-name" label="Full name" required error={errors.name}>
                <Input name="name" defaultValue={user.name} required maxLength={100} />
              </FormField>
              <FormField id="user-phone" label="Mobile (optional)" error={errors.phone}>
                <Input type="tel" name="phone" defaultValue={user.phone_display ?? ""} placeholder="01711-949110" />
              </FormField>
            </div>

            <fieldset disabled={user.is_me}>
              <legend className="text-sm font-medium text-ink-900">Role</legend>
              {user.is_me && (
                <p className="mt-1 text-xs text-zinc-500">
                  You can&apos;t change your own role — ask another Super Admin.
                </p>
              )}
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {STAFF_ROLES.map((role) => (
                  <label
                    key={role.value}
                    className="flex cursor-pointer gap-3 rounded-control border border-zinc-200 p-3 has-checked:border-brand-600 has-checked:bg-brand-50 has-disabled:cursor-not-allowed has-disabled:opacity-70"
                  >
                    <input
                      type="radio"
                      name="role"
                      value={role.value}
                      defaultChecked={role.value === user.role}
                      className="mt-1 accent-brand-600"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-ink-950">{role.label}</span>
                      <span className="block text-xs text-zinc-500">{role.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
              {errors.role && <p className="mt-1 text-sm text-danger-600">{errors.role}</p>}
            </fieldset>

            <Button type="submit" loading={busy === "save"}>
              {busy !== "save" && <Save aria-hidden="true" />}
              Save changes
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Access" />
        <CardBody className="space-y-4">
          {user.invitation_pending && active && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-control bg-warning-50 p-3 text-sm text-warning-700">
              <span>They haven&apos;t set a password yet. Links expire after 3 days.</span>
              <Button size="sm" variant="outline" loading={busy === "invite"} onClick={resendInvite}>
                {busy !== "invite" && <MailPlus aria-hidden="true" />}
                Send a new invitation
              </Button>
            </div>
          )}

          {user.is_me ? (
            <p className="text-sm text-zinc-500">You can&apos;t deactivate your own account.</p>
          ) : active ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-zinc-600">Deactivating signs them out everywhere and blocks their login.</p>
              <Button variant="destructive" size="sm" loading={busy === "status"} onClick={toggleStatus}>
                {busy !== "status" && <UserX aria-hidden="true" />}
                Deactivate
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-zinc-600">This account is deactivated and cannot log in.</p>
              <Button size="sm" loading={busy === "status"} onClick={toggleStatus}>
                {busy !== "status" && <UserCheck aria-hidden="true" />}
                Reactivate
              </Button>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
