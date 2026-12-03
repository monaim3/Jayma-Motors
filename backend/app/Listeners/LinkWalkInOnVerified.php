<?php

namespace App\Listeners;

use App\Models\User;
use App\Services\Customers\CustomerAccountService;
use Illuminate\Auth\Events\Verified;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Step 3 §4.4: once an online customer verifies their email, a walk-in record
 * with exactly that email is joined to their account automatically.
 */
class LinkWalkInOnVerified
{
    public function __construct(private readonly CustomerAccountService $accounts) {}

    public function handle(Verified $event): void
    {
        if (! $event->user instanceof User) {
            return;
        }

        try {
            $this->accounts->linkWalkInByVerifiedEmail($event->user);
        } catch (Throwable $e) {
            // Never break verification; staff can still join the records by hand.
            Log::warning('Walk-in auto-link failed', ['user_id' => $event->user->id, 'error' => $e->getMessage()]);
        }
    }
}
