"use client";

import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input, Textarea } from "@/components/ui/Input";
import { api, ensureCsrfCookie } from "@/lib/api/browser-client";

/**
 * Walk-in customer (POST /admin/customers) or edit (PATCH /admin/customers/{id}).
 * For an online customer, a new phone also becomes their login phone.
 */
export function CustomerForm({ customer }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});

  const submit = async (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setErrors({});
    try {
      await ensureCsrfCookie();
      if (customer) {
        await api.patch(`/admin/customers/${customer.id}`, values);
        toast.success("Changes saved");
        router.refresh();
      } else {
        const { data } = await api.post("/admin/customers", values);
        toast.success(`${data.data.name} added`, { description: "Now add their car." });
        router.replace(`/admin/customers/${data.data.id}`);
      }
    } catch (error) {
      if (error.isValidation) setErrors(error.fieldErrors);
      else toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="customer-name" label="Full name" required error={errors.name}>
          <Input name="name" defaultValue={customer?.name} maxLength={100} />
        </FormField>
        <FormField
          id="customer-phone"
          label="Mobile"
          required
          hint={customer?.has_account ? "Also their login phone." : undefined}
          error={errors.phone}
        >
          <Input type="tel" name="phone" defaultValue={customer?.phone_display} placeholder="01711-949110" />
        </FormField>
        <FormField
          id="customer-email"
          label="Email (optional)"
          hint={customer?.has_account ? "Their login email is shown under Online account." : undefined}
          error={errors.email}
        >
          <Input type="email" name="email" defaultValue={customer?.email ?? ""} maxLength={191} />
        </FormField>
        <FormField id="customer-address" label="Address (optional)" error={errors.address}>
          <Input name="address" defaultValue={customer?.address ?? ""} maxLength={255} />
        </FormField>
      </div>
      <FormField id="customer-notes" label="Staff notes (optional)" hint="Only staff see this." error={errors.notes}>
        <Textarea name="notes" rows={2} defaultValue={customer?.notes ?? ""} maxLength={2000} />
      </FormField>
      <Button type="submit" loading={busy}>
        {!busy && <Save aria-hidden="true" />}
        {customer ? "Save changes" : "Add customer"}
      </Button>
    </form>
  );
}
