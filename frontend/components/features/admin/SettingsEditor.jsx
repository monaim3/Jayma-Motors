"use client";

import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input, Textarea } from "@/components/ui/Input";
import { api, ensureCsrfCookie } from "@/lib/api/browser-client";
import { displayPhone } from "@/lib/site";
import { ListEditor } from "./ListEditor";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** One settings group = one card with its own Save button (PATCH /admin/settings/{group}). */
function GroupCard({ group, title, description, initial, toPayload, children }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (value) => setValues((current) => ({ ...current, [key]: value }));
  const field = (key) => ({
    value: values[key] ?? "",
    onChange: (event) => set(key)(event.target.value),
  });

  const save = async (event) => {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await ensureCsrfCookie();
      await api.patch(`/admin/settings/${group}`, toPayload ? toPayload(values) : values);
      toast.success(`${title} saved`, { description: "The website shows the change within a minute." });
      router.refresh();
    } catch (error) {
      if (error.isValidation) {
        setErrors(error.fieldErrors);
        toast.error("Please check the highlighted fields.");
      } else toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader title={title} description={description} />
      <CardBody>
        <form onSubmit={save} noValidate className="space-y-4">
          {children({ values, set, field, errors })}
          <Button type="submit" loading={busy}>
            {!busy && <Save aria-hidden="true" />}
            Save
          </Button>
        </form>
      </CardBody>
    </Card>
  );
}

const phoneForInput = (value) => displayPhone(value) ?? "";
const emptyToNull = (value) => (typeof value === "string" && value.trim() === "" ? null : value);

/**
 * Settings screen (Step 7 §11.9): business details, booking rules, alert
 * emails, social links, search snippets and the quick-contact buttons.
 * Every card saves on its own; Laravel validates and normalises each value.
 */
export function SettingsEditor({ settings }) {
  const { business, appointments, notifications, social, seo, quick_buttons: quick } = settings;

  return (
    <div className="space-y-6">
      <GroupCard
        group="business"
        title="Business details"
        description="Shown in the header, footer, contact page and Google listing data."
        initial={{
          ...business,
          phones: business.phones.map((row) => ({ ...row, number: phoneForInput(row.number) })),
          whatsapp: phoneForInput(business.whatsapp),
        }}
        toPayload={(values) => ({ ...values, google_maps_url: emptyToNull(values.google_maps_url) })}
      >
        {({ values, set, field, errors }) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="business-name" label="Business name" required error={errors.name}>
                <Input {...field("name")} maxLength={100} />
              </FormField>
              <FormField id="business-email" label="Email" required error={errors.email}>
                <Input type="email" {...field("email")} maxLength={191} />
              </FormField>
            </div>
            <FormField id="business-address" label="Address" required error={errors.address}>
              <Textarea rows={2} {...field("address")} maxLength={255} />
            </FormField>
            <div>
              <p className="mb-2 text-sm font-medium text-ink-900">Phone numbers</p>
              <ListEditor
                name="phones"
                rows={values.phones}
                onChange={set("phones")}
                max={5}
                addLabel="Add a number"
                errors={errors}
                fields={[
                  { key: "label", label: "Label", placeholder: "e.g. Hotline", maxLength: 30 },
                  { key: "number", label: "Number", placeholder: "01711-949110", type: "tel" },
                ]}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="business-whatsapp" label="WhatsApp number" required error={errors.whatsapp}>
                <Input type="tel" {...field("whatsapp")} />
              </FormField>
              <FormField
                id="business-maps"
                label="Google Maps link"
                hint="The “Get directions” button opens this."
                error={errors.google_maps_url}
              >
                <Input type="url" {...field("google_maps_url")} placeholder="https://www.google.com/maps/…" />
              </FormField>
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-ink-900">Opening hours</p>
              <ListEditor
                name="opening_hours"
                rows={values.opening_hours}
                onChange={set("opening_hours")}
                max={7}
                addLabel="Add a line"
                errors={errors}
                fields={[
                  { key: "days", label: "Days", placeholder: "e.g. Saturday – Thursday", maxLength: 60 },
                  { key: "time", label: "Time", placeholder: "e.g. 9:00 AM – 9:00 PM", maxLength: 60 },
                ]}
              />
            </div>
          </>
        )}
      </GroupCard>

      <GroupCard
        group="appointments"
        title="Booking rules"
        description="What customers can pick in the booking form."
        initial={{ ...appointments, daily_limit: appointments.daily_limit ?? "" }}
        toPayload={(values) => ({
          booking_window_days: Number(values.booking_window_days),
          closed_weekdays: values.closed_weekdays,
          daily_limit: values.daily_limit === "" ? null : Number(values.daily_limit),
        })}
      >
        {({ values, set, field, errors }) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="booking-window"
                label="How far ahead (days)"
                required
                hint="Customers can book up to this many days from today."
                error={errors.booking_window_days}
              >
                <Input type="number" min={1} max={365} {...field("booking_window_days")} />
              </FormField>
              <FormField
                id="booking-limit"
                label="Bookings per day (optional)"
                hint="When a day reaches this number it shows as full. Empty = no limit."
                error={errors.daily_limit}
              >
                <Input type="number" min={1} max={500} {...field("daily_limit")} />
              </FormField>
            </div>
            <fieldset>
              <legend className="text-sm font-medium text-ink-900">Closed every week on</legend>
              <p className="text-xs text-zinc-500">Leave all unticked if the workshop is open every day.</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {WEEKDAYS.map((day, index) => {
                  const checked = values.closed_weekdays.includes(index);
                  return (
                    <label
                      key={day}
                      className="flex cursor-pointer items-center gap-2 rounded-full border border-zinc-300 px-3 py-1.5 text-sm has-checked:border-brand-600 has-checked:bg-brand-50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          set("closed_weekdays")(
                            checked
                              ? values.closed_weekdays.filter((d) => d !== index)
                              : [...values.closed_weekdays, index].sort(),
                          )
                        }
                        className="accent-brand-600"
                      />
                      {day}
                    </label>
                  );
                })}
              </div>
              {errors.closed_weekdays && <p className="mt-1 text-sm text-danger-600">{errors.closed_weekdays}</p>}
            </fieldset>
          </>
        )}
      </GroupCard>

      <GroupCard
        group="notifications"
        title="Booking alert emails"
        description="Every new or cancelled booking is emailed to these addresses."
        initial={notifications}
      >
        {({ values, set, errors }) => (
          <ListEditor
            name="recipient_emails"
            rows={values.recipient_emails}
            onChange={set("recipient_emails")}
            max={5}
            addLabel="Add an email"
            errors={errors}
            fields={[{ key: null, label: "Email", type: "email", placeholder: "name@example.com" }]}
          />
        )}
      </GroupCard>

      <GroupCard
        group="quick_buttons"
        title="Quick contact buttons"
        description="The “Emergency service” call button and the “Pick & drop” WhatsApp button."
        initial={{
          emergency_phone: phoneForInput(quick.emergency_phone),
          pick_drop_whatsapp: phoneForInput(quick.pick_drop_whatsapp),
        }}
      >
        {({ field, errors }) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="quick-emergency" label="Emergency phone" required error={errors.emergency_phone}>
              <Input type="tel" {...field("emergency_phone")} />
            </FormField>
            <FormField id="quick-pickdrop" label="Pick & drop WhatsApp" required error={errors.pick_drop_whatsapp}>
              <Input type="tel" {...field("pick_drop_whatsapp")} />
            </FormField>
          </div>
        )}
      </GroupCard>

      <GroupCard
        group="social"
        title="Social media links"
        description="Leave empty to hide an icon."
        initial={social}
        toPayload={(values) => Object.fromEntries(Object.entries(values).map(([k, v]) => [k, emptyToNull(v)]))}
      >
        {({ field, errors }) => (
          <div className="grid gap-4 sm:grid-cols-2">
            {["facebook", "instagram", "youtube", "linkedin"].map((key) => (
              <FormField key={key} id={`social-${key}`} label={key[0].toUpperCase() + key.slice(1)} error={errors[key]}>
                <Input type="url" {...field(key)} placeholder={`https://www.${key}.com/…`} />
              </FormField>
            ))}
          </div>
        )}
      </GroupCard>

      <GroupCard
        group="seo"
        title="Google search text"
        description="The title and short description Google shows for pages that don't set their own."
        initial={{ default_title: seo.default_title, default_description: seo.default_description }}
      >
        {({ values, field, errors }) => (
          <>
            <FormField
              id="seo-title"
              label="Title"
              required
              hint={`${(values.default_title ?? "").length}/70 characters`}
              error={errors.default_title}
            >
              <Input {...field("default_title")} maxLength={70} />
            </FormField>
            <FormField
              id="seo-description"
              label="Description"
              required
              hint={`${(values.default_description ?? "").length}/200 characters`}
              error={errors.default_description}
            >
              <Textarea rows={3} {...field("default_description")} maxLength={200} />
            </FormField>
          </>
        )}
      </GroupCard>
    </div>
  );
}
