"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Input, Select } from "@/components/ui/Input";
import { api, ensureCsrfCookie } from "@/lib/api/browser-client";

export const FUEL_TYPES = [
  ["petrol", "Petrol"],
  ["octane", "Octane"],
  ["diesel", "Diesel"],
  ["cng", "CNG"],
  ["hybrid", "Hybrid"],
  ["electric", "Electric"],
  ["other", "Other"],
];

/**
 * Add or edit one car. Customer portal: POST /me/vehicles, PATCH /me/vehicles/{id}
 * (the defaults). Admin: basePath "/admin/vehicles" and extra { customer_id }.
 */
export function VehicleForm({ brands, vehicle, onDone, onCancel, basePath = "/me/vehicles", extra = {} }) {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const otherId = brands.find((brand) => brand.name === "Other")?.id;
  const [brandId, setBrandId] = useState(vehicle ? String(vehicle.vehicle_brand_id ?? otherId ?? "") : "");

  const onSubmit = async (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const isOther = !brandId || Number(brandId) === otherId;
    const body = {
      ...form,
      ...extra,
      vehicle_brand_id: isOther ? null : Number(brandId),
      brand_name: isOther ? form.brand_name : undefined,
      year: form.year ? Number(form.year) : null,
      fuel_type: form.fuel_type || null,
    };
    setBusy(true);
    setErrors({});
    try {
      await ensureCsrfCookie();
      if (vehicle) await api.patch(`${basePath}/${vehicle.id}`, body);
      else await api.post(basePath, body);
      toast.success(vehicle ? "Car updated" : "Car added");
      onDone();
    } catch (error) {
      if (error.isValidation) setErrors(error.fieldErrors);
      else toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const showOther = brandId !== "" && Number(brandId) === otherId;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
      <FormField
        id="v-brand"
        label="Brand"
        required
        error={errors.vehicle_brand_id ?? (!showOther && errors.brand_name)}
      >
        <Select value={brandId} onChange={(event) => setBrandId(event.target.value)}>
          <option value="">Select brand</option>
          {brands.map((brand) => (
            <option key={brand.id} value={brand.id}>
              {brand.name}
            </option>
          ))}
        </Select>
      </FormField>
      {showOther && (
        <FormField id="v-brand-name" label="Brand name" required error={errors.brand_name}>
          <Input name="brand_name" defaultValue={vehicle?.vehicle_brand_id ? "" : vehicle?.brand_name} maxLength={60} />
        </FormField>
      )}
      <FormField id="v-model" label="Model" required error={errors.model}>
        <Input name="model" defaultValue={vehicle?.model} maxLength={80} placeholder="e.g. Axio" />
      </FormField>
      <FormField id="v-reg" label="Car number" required error={errors.registration_number}>
        <Input
          name="registration_number"
          defaultValue={vehicle?.registration_number}
          maxLength={40}
          placeholder="Dhaka Metro Ga 12-3456"
        />
      </FormField>
      <FormField id="v-year" label="Year" error={errors.year}>
        <Input name="year" type="number" inputMode="numeric" defaultValue={vehicle?.year ?? ""} min={1950} />
      </FormField>
      <FormField id="v-fuel" label="Fuel" error={errors.fuel_type}>
        <Select name="fuel_type" defaultValue={vehicle?.fuel_type ?? ""}>
          <option value="">—</option>
          {FUEL_TYPES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField id="v-color" label="Colour" error={errors.color}>
        <Input name="color" defaultValue={vehicle?.color ?? ""} maxLength={30} />
      </FormField>
      <FormField id="v-chassis" label="Chassis number" error={errors.chassis_number}>
        <Input name="chassis_number" defaultValue={vehicle?.chassis_number ?? ""} maxLength={40} />
      </FormField>
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" loading={busy}>
          {vehicle ? "Save changes" : "Add car"}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
