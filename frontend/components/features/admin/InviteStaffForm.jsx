"use client";

import { Send, UserPlus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { api, ensureCsrfCookie } from "@/lib/api/browser-client";
import { STAFF_ROLES } from "@/lib/staff";

/**
 * "Invite staff" button + dialog (POST /admin/users). The person gets an email
 * to set their own password — nobody else ever chooses or sees it.
 */
export function InviteStaffForm() {
  const router = useRouter();
  const dialogRef = useRef(null);
  const formRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});

  const open = () => {
    setErrors({});
    formRef.current?.reset();
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();

  const submit = async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setErrors({});
    try {
      await ensureCsrfCookie();
      await api.post("/admin/users", values);
      toast.success(`Invitation sent to ${values.email}`, {
        description: "They set their own password from the email (the link works for 3 days).",
      });
      close();
      router.refresh();
    } catch (error) {
      if (error.isValidation) setErrors(error.fieldErrors);
      else toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button size="sm" onClick={open}>
        <UserPlus aria-hidden="true" />
        Invite staff
      </Button>

      <dialog
        ref={dialogRef}
        aria-labelledby="invite-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-card bg-white p-0 shadow-2xl backdrop:bg-ink-950/60"
      >
        <form ref={formRef} onSubmit={submit} noValidate className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id="invite-title" className="text-lg font-bold">
                Invite a staff member
              </h2>
              <p className="mt-1 text-sm text-zinc-500">They get an email to set their password.</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="rounded-control p-1.5 text-zinc-500 hover:bg-zinc-100"
            >
              <X className="size-5" />
            </button>
          </div>

          <FormField id="invite-name" label="Full name" required error={errors.name}>
            <Input name="name" required maxLength={100} autoComplete="off" />
          </FormField>
          <FormField id="invite-email" label="Email" required hint="This is their login." error={errors.email}>
            <Input type="email" name="email" required maxLength={191} autoComplete="off" />
          </FormField>
          <FormField id="invite-phone" label="Mobile (optional)" error={errors.phone}>
            <Input type="tel" name="phone" placeholder="01711-949110" autoComplete="off" />
          </FormField>

          <fieldset>
            <legend className="text-sm font-medium text-ink-900">
              Role <span className="text-brand-600">*</span>
            </legend>
            <div className="mt-2 space-y-2">
              {STAFF_ROLES.map((role) => (
                <label
                  key={role.value}
                  className="flex cursor-pointer gap-3 rounded-control border border-zinc-200 p-3 has-checked:border-brand-600 has-checked:bg-brand-50"
                >
                  <input
                    type="radio"
                    name="role"
                    value={role.value}
                    defaultChecked={role.value === "service-advisor"}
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

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={close}>
              Cancel
            </Button>
            <Button type="submit" loading={busy}>
              {!busy && <Send aria-hidden="true" />}
              Send invitation
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
