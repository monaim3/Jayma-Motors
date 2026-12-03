"use client";

import { Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { SERVICE_ICONS } from "@/components/features/services/service-icons";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { FormField } from "@/components/ui/FormField";
import { Input, Textarea } from "@/components/ui/Input";
import { api, ensureCsrfCookie } from "@/lib/api/browser-client";
import { htmlToText } from "@/lib/site";
import { cn } from "@/lib/utils";
import { ListEditor } from "./ListEditor";

const EMPTY = {
  name: "",
  slug: "",
  status: "draft",
  is_bookable: true,
  short_description: "",
  headline: "",
  description: "",
  icon: "Wrench",
  duration: "",
  included: [],
  signs: [],
  faqs: [],
  meta_title: "",
  meta_description: "",
};

/** Stored HTML paragraphs → plain text with blank lines between paragraphs. */
function htmlToParagraphs(html) {
  return (html ?? "").split(/<\/p>/i).map(htmlToText).filter(Boolean).join("\n\n");
}

const escapeHtml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Plain text → <p> paragraphs (blank line = new paragraph). The API cleans it again. */
function paragraphsToHtml(text) {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/**
 * Create or edit a service (POST/PATCH /admin/services). Plain text everywhere —
 * the description becomes paragraphs. Photos are managed by the developer for now.
 */
export function ServiceEditor({ service }) {
  const router = useRouter();
  const creating = !service;
  const [values, setValues] = useState(() =>
    creating
      ? EMPTY
      : {
          ...EMPTY,
          ...Object.fromEntries(Object.entries(service).map(([key, value]) => [key, value ?? EMPTY[key] ?? ""])),
          description: htmlToParagraphs(service.description),
        },
  );
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null); // "save" | "delete"

  const set = (key) => (value) => setValues((current) => ({ ...current, [key]: value }));
  const field = (key) => ({ value: values[key] ?? "", onChange: (event) => set(key)(event.target.value) });

  const save = async (event) => {
    event.preventDefault();
    setBusy("save");
    setErrors({});
    const payload = {
      name: values.name,
      slug: values.slug || null,
      status: values.status,
      is_bookable: values.is_bookable,
      short_description: values.short_description || null,
      headline: values.headline || null,
      description: values.description.trim() ? paragraphsToHtml(values.description) : null,
      icon: values.icon || null,
      duration: values.duration || null,
      included: values.included.filter((item) => item.trim()),
      signs: values.signs.filter((item) => item.trim()),
      faqs: values.faqs.filter((faq) => faq.q.trim() || faq.a.trim()),
      meta_title: values.meta_title || null,
      meta_description: values.meta_description || null,
    };
    try {
      await ensureCsrfCookie();
      if (creating) {
        const { data } = await api.post("/admin/services", payload);
        toast.success(`${data.data.name} created`);
        router.replace(`/admin/services/${data.data.id}`);
      } else {
        await api.patch(`/admin/services/${service.id}`, payload);
        toast.success("Changes saved", { description: "The website shows them within a minute." });
        router.refresh();
      }
    } catch (error) {
      if (error.isValidation) {
        setErrors(error.fieldErrors);
        toast.error("Please check the highlighted fields.");
      } else toast.error(error.message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete ${service.name}? It disappears from the website.`)) return;
    setBusy("delete");
    try {
      await ensureCsrfCookie();
      await api.delete(`/admin/services/${service.id}`);
      toast.success(`${service.name} deleted`);
      router.replace("/admin/services");
      router.refresh();
    } catch (error) {
      // 409: bookings use this service — set it to Draft instead.
      toast.error(error.message);
      setBusy(null);
    }
  };

  return (
    <form onSubmit={save} noValidate className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6">
        <Card>
          <CardHeader title="Basics" />
          <CardBody className="space-y-4">
            <FormField id="service-name" label="Name" required error={errors.name}>
              <Input {...field("name")} maxLength={120} />
            </FormField>
            <FormField
              id="service-short"
              label="Short description"
              hint="One or two lines for the service cards."
              error={errors.short_description}
            >
              <Textarea rows={2} {...field("short_description")} maxLength={300} />
            </FormField>
            <FormField
              id="service-headline"
              label="Page headline (optional)"
              hint="Big line at the top of the service page."
              error={errors.headline}
            >
              <Input {...field("headline")} maxLength={150} />
            </FormField>
            <FormField
              id="service-description"
              label="Description"
              hint="Leave an empty line between paragraphs."
              error={errors.description}
            >
              <Textarea rows={6} {...field("description")} />
            </FormField>
            <FormField
              id="service-duration"
              label="Usual time (optional)"
              hint='e.g. "2–3 hours"'
              error={errors.duration}
            >
              <Input {...field("duration")} maxLength={60} className="max-w-xs" />
            </FormField>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="What's included" description="A short list on the service page." />
          <CardBody>
            <ListEditor
              name="included"
              rows={values.included}
              onChange={set("included")}
              max={20}
              addLabel="Add an item"
              errors={errors}
              fields={[{ key: null, label: "Item", maxLength: 150, placeholder: "e.g. Engine oil and filter change" }]}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Signs your car needs this" />
          <CardBody>
            <ListEditor
              name="signs"
              rows={values.signs}
              onChange={set("signs")}
              max={20}
              addLabel="Add a sign"
              errors={errors}
              fields={[{ key: null, label: "Sign", maxLength: 150, placeholder: "e.g. Squeaking brakes" }]}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Questions and answers" />
          <CardBody>
            <ListEditor
              name="faqs"
              rows={values.faqs}
              onChange={set("faqs")}
              max={15}
              addLabel="Add a question"
              errors={errors}
              fields={[
                { key: "q", label: "Question", maxLength: 200, grow: true },
                { key: "a", label: "Answer", maxLength: 1000, multiline: true, grow: true },
              ]}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Google search text (optional)"
            description="Leave empty to use the name and short description."
          />
          <CardBody className="space-y-4">
            <FormField
              id="service-meta-title"
              label="Title"
              hint={`${values.meta_title.length}/70`}
              error={errors.meta_title}
            >
              <Input {...field("meta_title")} maxLength={70} />
            </FormField>
            <FormField
              id="service-meta-description"
              label="Description"
              hint={`${values.meta_description.length}/170`}
              error={errors.meta_description}
            >
              <Textarea rows={2} {...field("meta_description")} maxLength={170} />
            </FormField>
          </CardBody>
        </Card>
      </div>

      <div className="space-y-6 lg:sticky lg:top-22">
        <Card>
          <CardHeader title="Publishing" />
          <CardBody className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-ink-900">Status</legend>
              {[
                ["published", "Published", "Shown on the website"],
                ["draft", "Draft", "Hidden from visitors"],
              ].map(([value, label, hint]) => (
                <label
                  key={value}
                  className="flex cursor-pointer gap-3 rounded-control border border-zinc-200 p-3 has-checked:border-brand-600 has-checked:bg-brand-50"
                >
                  <input
                    type="radio"
                    name="status"
                    value={value}
                    checked={values.status === value}
                    onChange={() => set("status")(value)}
                    className="mt-1 accent-brand-600"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-ink-950">{label}</span>
                    <span className="block text-xs text-zinc-500">{hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={values.is_bookable}
                onChange={(event) => set("is_bookable")(event.target.checked)}
                className="mt-1 accent-brand-600"
              />
              <span>
                <span className="block font-medium text-ink-950">Can be booked online</span>
                <span className="block text-xs text-zinc-500">Appears in the booking form.</span>
              </span>
            </label>
            <FormField
              id="service-slug"
              label="Web address"
              hint={`/services/${values.slug || "(made from the name)"}`}
              error={errors.slug}
            >
              <Input {...field("slug")} maxLength={140} placeholder="engine-repair" />
            </FormField>
            <Button type="submit" className="w-full" loading={busy === "save"}>
              {busy !== "save" && <Save aria-hidden="true" />}
              {creating ? "Create service" : "Save changes"}
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Icon" />
          <CardBody>
            <div className="grid grid-cols-6 gap-1.5" role="radiogroup" aria-label="Icon">
              {Object.entries(SERVICE_ICONS).map(([name, Icon]) => (
                <button
                  key={name}
                  type="button"
                  role="radio"
                  aria-checked={values.icon === name}
                  aria-label={name}
                  title={name}
                  onClick={() => set("icon")(name)}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-control border",
                    values.icon === name
                      ? "border-brand-600 bg-brand-50 text-brand-700"
                      : "border-zinc-200 text-zinc-600 hover:bg-zinc-50",
                  )}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </button>
              ))}
            </div>
            {errors.icon && <p className="mt-1 text-sm text-danger-600">{errors.icon}</p>}
          </CardBody>
        </Card>

        {!creating && (
          <Card>
            <CardBody className="space-y-2">
              <p className="text-xs text-zinc-500">
                A service with bookings can&apos;t be deleted — set it to Draft instead.
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-danger-600"
                loading={busy === "delete"}
                onClick={remove}
              >
                {busy !== "delete" && <Trash2 aria-hidden="true" />}
                Delete service
              </Button>
            </CardBody>
          </Card>
        )}
      </div>
    </form>
  );
}
