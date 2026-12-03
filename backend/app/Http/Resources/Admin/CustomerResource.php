<?php

namespace App\Http\Resources\Admin;

use App\Http\Resources\VehicleResource;
use App\Models\Customer;
use App\Services\Support\PhoneNumber;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A customer record in the admin panel (Step 7 §11.4). Lists use the summary;
 * the detail view adds the account, cars and recent bookings when loaded.
 *
 * @mixin Customer
 */
class CustomerResource extends JsonResource
{
    private function hasSelected(string $column): bool
    {
        return array_key_exists($column, $this->resource->getAttributes());
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $user = $this->relationLoaded('user') ? $this->user : null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'phone' => $this->phone,
            'phone_display' => PhoneNumber::display($this->phone),
            'email' => $this->email,
            'address' => $this->address,
            'notes' => $this->notes,
            'has_account' => $this->user_id !== null,
            'account' => $user ? [
                'id' => $user->id,
                'email' => $user->email,
                'email_verified' => $user->hasVerifiedEmail(),
                'status' => $user->status->value,
                'last_login_at' => $user->last_login_at?->toIso8601String(),
            ] : null,
            'linked_at' => $this->linked_at?->toIso8601String(),
            'vehicles_count' => $this->whenCounted('vehicles'),
            // List only (selected by the index query).
            'last_visit' => $this->when($this->hasSelected('last_visit'), fn () => $this->last_visit),
            'possible_match' => $this->when($this->hasSelected('possible_match'), fn () => (bool) $this->possible_match),
            'created_at' => $this->created_at?->toIso8601String(),
            'vehicles' => VehicleResource::collection($this->whenLoaded('vehicles')),
            'appointments' => $this->whenLoaded('appointments', fn () => $this->appointments->map(fn ($a) => [
                'id' => $a->id,
                'reference' => $a->reference,
                'preferred_date' => $a->preferred_date->toDateString(),
                'status' => $a->status->value,
                'vehicle' => trim($a->vehicle_brand.' '.$a->vehicle_model),
                'registration_number' => $a->registration_number,
                'service' => $a->service?->name,
            ])),
        ];
    }
}
