<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\VehicleResource;
use App\Models\Vehicle;
use App\Services\Support\PhoneNumber;
use Illuminate\Http\Request;

/**
 * A vehicle in the admin panel (Step 7 §11.5): its fields plus the owner, and
 * on the detail view the ownership history and bookings.
 *
 * @mixin Vehicle
 */
class AdminVehicleResource extends VehicleResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $owner = fn ($customer) => $customer ? [
            'id' => $customer->id,
            'name' => $customer->name,
            'phone_display' => PhoneNumber::display($customer->phone),
            'has_account' => $customer->user_id !== null,
        ] : null;

        return [
            ...parent::toArray($request),
            'customer' => $this->whenLoaded('customer', fn () => $owner($this->customer)),
            'last_visit' => $this->when(
                array_key_exists('last_visit', $this->resource->getAttributes()),
                fn () => $this->last_visit,
            ),
            'ownerships' => $this->whenLoaded('ownerships', fn () => $this->ownerships->map(fn ($ownership) => [
                'customer' => $owner($ownership->customer),
                'started_at' => $ownership->started_at->toIso8601String(),
                'ended_at' => $ownership->ended_at?->toIso8601String(),
                'transferred_by' => $ownership->transferredBy?->name,
            ])),
            'appointments' => $this->whenLoaded('appointments', fn () => $this->appointments->map(fn ($a) => [
                'id' => $a->id,
                'reference' => $a->reference,
                'preferred_date' => $a->preferred_date->toDateString(),
                'status' => $a->status->value,
                'service' => $a->service?->name,
                'contact_name' => $a->contact_name,
            ])),
        ];
    }
}
