"use client";

import { Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FUEL_TYPES, VehicleForm } from "@/components/features/vehicles/VehicleForm";
import { Button } from "@/components/ui/Button";

/** A car's details with an Edit form (PATCH /admin/vehicles/{id}). */
export function VehicleDetails({ vehicle, brands }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <VehicleForm
        brands={brands}
        vehicle={vehicle}
        basePath="/admin/vehicles"
        onCancel={() => setEditing(false)}
        onDone={() => {
          setEditing(false);
          router.refresh();
        }}
      />
    );
  }

  const rows = [
    ["Car number", vehicle.registration_number],
    ["Brand", vehicle.brand_name],
    ["Model", vehicle.model],
    ["Year", vehicle.year],
    ["Fuel", FUEL_TYPES.find(([value]) => value === vehicle.fuel_type)?.[1]],
    ["Colour", vehicle.color],
    ["Chassis number", vehicle.chassis_number],
  ];

  return (
    <div className="space-y-4">
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-medium text-zinc-500">{label}</dt>
            <dd className="text-ink-950">{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
        <Pencil aria-hidden="true" />
        Edit details
      </Button>
    </div>
  );
}
