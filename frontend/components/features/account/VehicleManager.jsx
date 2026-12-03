"use client";

import { Car, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField } from "@/components/ui/FormField";
import { Input, Select } from "@/components/ui/Input";
import { api, ensureCsrfCookie } from "@/lib/api/browser-client";
import { FUEL_TYPES, VehicleForm } from "@/components/features/vehicles/VehicleForm";

/** Customer portal: my cars — list, add, edit, remove. */
export function VehicleManager({ vehicles, brands }) {
  const router = useRouter();
  const [editing, setEditing] = useState(null); // "new" | vehicle id

  const done = () => {
    setEditing(null);
    router.refresh();
  };

  const remove = async (vehicle) => {
    if (!window.confirm(`Remove ${vehicle.brand_name} ${vehicle.model} (${vehicle.registration_number})?`)) return;
    try {
      await ensureCsrfCookie();
      await api.delete(`/me/vehicles/${vehicle.id}`);
      toast.success("Car removed", { description: "Its service history is kept at the workshop." });
      router.refresh();
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <div className="space-y-4">
      {vehicles.length === 0 && editing !== "new" && (
        <Card>
          <EmptyState
            icon={Car}
            title="No cars yet"
            description="Add your car once and pick it next time you book."
            action={
              <Button size="sm" onClick={() => setEditing("new")}>
                <Plus aria-hidden="true" />
                Add a car
              </Button>
            }
          />
        </Card>
      )}

      <ul className="grid gap-4 md:grid-cols-2">
        {vehicles.map((vehicle) => (
          <li key={vehicle.id}>
            <Card className="h-full p-5">
              {editing === vehicle.id ? (
                <VehicleForm brands={brands} vehicle={vehicle} onDone={done} onCancel={() => setEditing(null)} />
              ) : (
                <div className="flex items-start gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                    <Car className="size-6" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink-950">
                      {vehicle.brand_name} {vehicle.model}
                      {vehicle.year && <span className="font-normal text-zinc-500"> · {vehicle.year}</span>}
                    </p>
                    <p className="mt-0.5 text-sm text-zinc-600">{vehicle.registration_number}</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      {[vehicle.color, FUEL_TYPES.find(([value]) => value === vehicle.fuel_type)?.[1]]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => setEditing(vehicle.id)}
                      aria-label={`Edit ${vehicle.registration_number}`}
                      className="rounded-control p-2 text-zinc-500 hover:bg-zinc-100 hover:text-ink-950"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(vehicle)}
                      aria-label={`Remove ${vehicle.registration_number}`}
                      className="rounded-control p-2 text-zinc-500 hover:bg-danger-50 hover:text-danger-700"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>

      {editing === "new" ? (
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-ink-950">Add a car</h2>
          <VehicleForm brands={brands} onDone={done} onCancel={() => setEditing(null)} />
        </Card>
      ) : (
        vehicles.length > 0 && (
          <Button size="sm" variant="outline" onClick={() => setEditing("new")}>
            <Plus aria-hidden="true" />
            Add another car
          </Button>
        )
      )}
    </div>
  );
}
