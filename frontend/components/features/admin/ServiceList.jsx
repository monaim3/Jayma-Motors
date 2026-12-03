"use client";

import { ArrowDown, ArrowUp, ExternalLink, Wrench } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { api, ensureCsrfCookie } from "@/lib/api/browser-client";

/** Services in display order; arrows move one up or down (POST /admin/services/reorder). */
export function ServiceList({ services: initial }) {
  const router = useRouter();
  const [services, setServices] = useState(initial);
  const [busy, setBusy] = useState(false);

  const move = async (index, by) => {
    const next = [...services];
    [next[index], next[index + by]] = [next[index + by], next[index]];
    const previous = services;
    setServices(next);
    setBusy(true);
    try {
      await ensureCsrfCookie();
      await api.post("/admin/services/reorder", { ids: next.map((service) => service.id) });
      router.refresh();
    } catch (error) {
      setServices(previous);
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  if (services.length === 0) {
    return (
      <Card>
        <EmptyState icon={Wrench} title="No services yet" description="Add the first one with “New service”." />
      </Card>
    );
  }

  return (
    <Card className="divide-y divide-zinc-100">
      {services.map((service, index) => (
        <div key={service.id} className="flex items-center gap-3 px-4 py-3">
          <span className="w-6 text-center text-sm text-zinc-400 tabular-nums">{index + 1}</span>
          <div className="min-w-0 flex-1">
            <Link href={`/admin/services/${service.id}`} className="font-medium text-ink-950 hover:text-brand-600">
              {service.name}
            </Link>
            <p className="truncate text-xs text-zinc-500">{service.short_description || `/services/${service.slug}`}</p>
          </div>
          <div className="hidden shrink-0 gap-1.5 sm:flex">
            {service.status === "published" ? (
              <Badge tone="success">Published</Badge>
            ) : (
              <Badge tone="neutral">Draft</Badge>
            )}
            {service.is_bookable && <Badge tone="info">Bookable</Badge>}
          </div>
          {service.status === "published" && (
            <a
              href={`/services/${service.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`View ${service.name} on the website`}
              className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100"
            >
              <ExternalLink className="size-4" />
            </a>
          )}
          <div className="flex shrink-0">
            <button
              type="button"
              onClick={() => move(index, -1)}
              disabled={busy || index === 0}
              aria-label={`Move ${service.name} up`}
              className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30"
            >
              <ArrowUp className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => move(index, 1)}
              disabled={busy || index === services.length - 1}
              aria-label={`Move ${service.name} down`}
              className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30"
            >
              <ArrowDown className="size-4" />
            </button>
          </div>
        </div>
      ))}
    </Card>
  );
}
