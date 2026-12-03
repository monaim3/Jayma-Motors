"use client";

import { Car, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { VehicleForm } from "@/components/features/vehicles/VehicleForm";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

/** A customer's cars in the admin panel, with "Add car" (POST /admin/vehicles). */
export function CustomerCars({ customer, brands }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-3">
      {customer.vehicles.length === 0 && !adding && <p className="text-sm text-zinc-500">No cars yet.</p>}
      {customer.vehicles.length > 0 && (
        <ul className="divide-y divide-zinc-100 rounded-control border border-zinc-200">
          {customer.vehicles.map((vehicle) => (
            <li key={vehicle.id}>
              <Link
                href={`/admin/vehicles/${vehicle.id}`}
                className="flex items-center gap-3 px-3 py-2.5 hover:bg-zinc-50"
              >
                <Car className="size-4 shrink-0 text-zinc-400" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink-950">
                    {vehicle.brand_name} {vehicle.model}
                    {vehicle.year ? ` (${vehicle.year})` : ""}
                  </span>
                  <span className="block text-xs text-zinc-500">{vehicle.registration_number}</span>
                </span>
                {vehicle.archived && <Badge tone="neutral">Removed by customer</Badge>}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {adding ? (
        <div className="rounded-control bg-zinc-50 p-4">
          <VehicleForm
            brands={brands}
            basePath="/admin/vehicles"
            extra={{ customer_id: customer.id }}
            onCancel={() => setAdding(false)}
            onDone={() => {
              setAdding(false);
              router.refresh();
            }}
          />
        </div>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
          <Plus aria-hidden="true" />
          Add car
        </Button>
      )}
    </div>
  );
}
