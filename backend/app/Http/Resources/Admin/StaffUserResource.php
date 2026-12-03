<?php

namespace App\Http\Resources\Admin;

use App\Models\User;
use App\Services\Support\PhoneNumber;
use App\Services\Users\StaffUserService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A staff account in the Users screen (Step 7 §11.10).
 *
 * @mixin User
 */
class StaffUserResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $users = app(StaffUserService::class);
        $role = $users->role($this->resource);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'phone_display' => $this->phone ? PhoneNumber::display($this->phone) : null,
            'role' => $role,
            'role_label' => StaffUserService::ROLE_LABELS[$role] ?? null,
            'status' => $this->status->value,
            // Invitation not accepted yet: the password was never set from the link.
            'invitation_pending' => $this->email_verified_at === null && $this->last_login_at === null,
            'last_login_at' => $this->last_login_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'is_me' => $request->user()?->is($this->resource) ?? false,
        ];
    }
}
