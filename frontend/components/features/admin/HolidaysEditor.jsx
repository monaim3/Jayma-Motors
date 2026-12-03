"use client";

import { CalendarX2, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input } from "@/components/ui/Input";
import { api, ensureCsrfCookie } from "@/lib/api/browser-client";
import { formatAppointmentDate } from "@/lib/appointments";

/**
 * Closed dates (Eid, Victory Day …): customers can't book them
 * (GET/POST/DELETE /admin/holidays). Only upcoming dates are listed.
 */
export function HolidaysEditor({ holidays }) {
  const router = useRouter();
  const [busy, setBusy] = useState(null); // "add" | holiday id
  const [errors, setErrors] = useState({});

  const add = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setBusy("add");
    setErrors({});
    try {
      await ensureCsrfCookie();
      await api.post("/admin/holidays", values);
      toast.success(`${values.name} added`, { description: "Customers can no longer book that day." });
      form.reset();
      router.refresh();
    } catch (error) {
      if (error.isValidation) setErrors(error.fieldErrors);
      else toast.error(error.message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async (holiday) => {
    if (!window.confirm(`Remove ${holiday.name}? Customers will be able to book that day again.`)) return;
    setBusy(holiday.id);
    try {
      await ensureCsrfCookie();
      await api.delete(`/admin/holidays/${holiday.id}`);
      toast.success(`${holiday.name} removed`);
      router.refresh();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card>
      <CardHeader title="Holidays" description="Days the workshop is closed. These dates can't be booked." />
      <CardBody className="space-y-5">
        <form onSubmit={add} noValidate className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
          <FormField id="holiday-date" label="Date" required error={errors.date}>
            <Input type="date" name="date" required />
          </FormField>
          <FormField id="holiday-name" label="Name" required error={errors.name}>
            <Input name="name" required maxLength={100} placeholder="e.g. Eid-ul-Fitr" />
          </FormField>
          <Button type="submit" variant="secondary" loading={busy === "add"} className="sm:col-span-2 xl:col-span-1">
            {busy !== "add" && <Plus aria-hidden="true" />}
            Add
          </Button>
        </form>

        {holidays.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-zinc-500">
            <CalendarX2 className="size-4" aria-hidden="true" />
            No upcoming holidays.
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 rounded-control border border-zinc-200">
            {holidays.map((holiday) => (
              <li key={holiday.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="text-sm">
                  <span className="font-medium text-ink-950">{formatAppointmentDate(holiday.date)}</span>
                  <span className="text-zinc-600"> · {holiday.name}</span>
                </span>
                <button
                  type="button"
                  onClick={() => remove(holiday)}
                  disabled={busy === holiday.id}
                  aria-label={`Remove ${holiday.name}`}
                  className="rounded p-1.5 text-zinc-500 hover:bg-red-50 hover:text-danger-600 disabled:opacity-40"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
