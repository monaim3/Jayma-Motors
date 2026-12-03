<?php

namespace App\Services\Customers;

use App\Enums\Role;
use App\Enums\UserStatus;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleOwnership;
use App\Services\Support\AuditLogger;
use Illuminate\Auth\Events\Registered;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * Customer accounts and records (Step 3 §4, Step 7 §3, §11.4).
 *
 * A customer record either belongs to an online account (user_id) or is a
 * walk-in created by staff (user_id null). When someone signs up online with
 * the email of a walk-in record, the two are joined once that email is
 * verified; a match on phone only is shown to staff, who join them by hand
 * after checking with the customer. Joining needs a verified email either way.
 */
class CustomerAccountService
{
    public function __construct(private readonly AuditLogger $audit) {}

    /**
     * Online sign-up: a users row with the customer role plus its customers
     * profile, in one transaction. Fires Registered (sends the verification email).
     *
     * @param  array{name: string, phone: string, email: string, password: string}  $data  phone already normalised
     */
    public function register(array $data): User
    {
        $user = DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'password' => $data['password'],
                'status' => UserStatus::Active,
            ]);
            $user->assignRole(Role::Customer->value);

            Customer::create([
                'user_id' => $user->id,
                'name' => $user->name,
                'phone' => $user->phone,
                'email' => $user->email,
            ]);

            return $user;
        });

        event(new Registered($user));

        return $user;
    }

    /**
     * Staff add a customer who has no online account (phone or walk-in).
     *
     * @param  array{name: string, phone: string, email?: string|null, address?: string|null, notes?: string|null}  $data
     */
    public function createWalkIn(array $data, User $by): Customer
    {
        return DB::transaction(function () use ($data, $by) {
            $customer = Customer::create([...$data, 'created_by' => $by->id]);
            $this->audit->log('customer.created', $customer, null, $this->auditValues($customer));

            return $customer;
        });
    }

    /**
     * Edit a customer record. A new phone also changes the login phone of a
     * linked account (C2), which must stay unique among accounts.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(Customer $customer, array $data): Customer
    {
        $old = $this->auditValues($customer);

        DB::transaction(function () use ($customer, $data) {
            $customer->fill($data);

            $user = $customer->user;
            if ($user && $customer->isDirty('phone')) {
                $taken = User::query()->where('phone', $customer->phone)->whereKeyNot($user->id)->exists();
                if ($taken) {
                    throw ValidationException::withMessages(['phone' => 'Another online account already uses this phone number.']);
                }
                $user->update(['phone' => $customer->phone]);
            }
            if ($user && $customer->isDirty('name')) {
                $user->update(['name' => $customer->name]);
            }

            $customer->save();
        });

        $new = $this->auditValues($customer);
        $changed = array_diff_assoc(array_map('strval', $new), array_map('strval', $old));
        if ($changed !== []) {
            $this->audit->log('customer.updated', $customer, array_intersect_key($old, $changed), $changed);
        }

        return $customer;
    }

    /**
     * Other records sharing this customer's phone or email: walk-in records
     * for an online account, or online accounts for a walk-in record.
     *
     * @return Collection<int, Customer>
     */
    public function possibleMatches(Customer $customer): Collection
    {
        return Customer::query()
            ->with('user')
            ->whereKeyNot($customer->id)
            ->where(fn ($q) => $customer->isWalkIn() ? $q->whereNotNull('user_id') : $q->whereNull('user_id'))
            ->where(function ($q) use ($customer) {
                $q->where('phone', $customer->phone);
                if ($customer->email) {
                    $q->orWhere('email', $customer->email);
                }
            })
            ->orderBy('name')
            ->get();
    }

    /**
     * Join an online account to a walk-in record: the account's cars and
     * bookings move to the walk-in record, which then belongs to the account.
     * The account's own (now empty) profile is removed.
     */
    public function link(Customer $walkIn, User $user, ?User $by = null, string $how = 'manual'): Customer
    {
        if (! $walkIn->isWalkIn()) {
            throw new ConflictHttpException('This customer already has an online account.');
        }
        if (! $user->isCustomer()) {
            throw new ConflictHttpException('Only customer accounts can be linked.');
        }
        if (! $user->hasVerifiedEmail()) {
            throw new ConflictHttpException('The customer must verify their email before the records can be joined.');
        }

        return DB::transaction(function () use ($walkIn, $user, $how) {
            $profile = $user->customer;

            if ($profile && $profile->isNot($walkIn)) {
                Vehicle::query()->where('customer_id', $profile->id)->update(['customer_id' => $walkIn->id]);
                VehicleOwnership::query()->where('customer_id', $profile->id)->update(['customer_id' => $walkIn->id]);
                Appointment::query()->where('customer_id', $profile->id)->update(['customer_id' => $walkIn->id]);
                $profile->forceFill(['user_id' => null])->save();
                $profile->delete();
            }

            $walkIn->forceFill([
                'user_id' => $user->id,
                'email' => $walkIn->email ?? $user->email,
                'linked_at' => now(),
            ])->save();

            $this->audit->log('customer.linked', $walkIn, null, [
                'user_id' => $user->id,
                'email' => $user->email,
                'merged_customer_id' => $profile?->id,
                'how' => $how,
            ]);

            return $walkIn->refresh();
        });
    }

    /**
     * After an online customer verifies their email: join the walk-in record
     * with exactly that email (Step 3 §4.4). Several matches → staff decide.
     */
    public function linkWalkInByVerifiedEmail(User $user): ?Customer
    {
        if (! $user->isCustomer() || ! $user->email || ! $user->hasVerifiedEmail()) {
            return null;
        }

        $matches = Customer::query()->whereNull('user_id')->where('email', $user->email)->get();
        if ($matches->count() !== 1) {
            return null;
        }

        return $this->link($matches->first(), $user, null, 'verified-email');
    }

    /** Login off; records kept. */
    public function deactivate(Customer $customer): Customer
    {
        $user = $customer->user ?? throw new ConflictHttpException('This customer has no online account.');

        if ($user->isActive()) {
            DB::transaction(function () use ($customer, $user) {
                $user->update(['status' => UserStatus::Inactive]);
                DB::table('sessions')->where('user_id', $user->id)->delete();
                $user->tokens()->delete();
                $this->audit->log('customer.deactivated', $customer, ['status' => 'active'], ['status' => 'inactive']);
            });
        }

        return $customer;
    }

    public function activate(Customer $customer): Customer
    {
        $user = $customer->user ?? throw new ConflictHttpException('This customer has no online account.');

        if (! $user->isActive()) {
            $user->update(['status' => UserStatus::Active]);
            $this->audit->log('customer.activated', $customer, ['status' => 'inactive'], ['status' => 'active']);
        }

        return $customer;
    }

    /** @return array<string, mixed> */
    private function auditValues(Customer $customer): array
    {
        return $customer->only(['name', 'phone', 'email', 'address', 'notes']);
    }
}
