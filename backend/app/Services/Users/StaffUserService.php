<?php

namespace App\Services\Users;

use App\Enums\Role;
use App\Enums\UserStatus;
use App\Models\User;
use App\Notifications\StaffInvitation;
use App\Services\Support\AuditLogger;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * Staff accounts, managed by the Super Admin (Step 7 §11.10): invite, edit,
 * change role, deactivate and reactivate. The last active Super Admin can
 * never be demoted or deactivated, and nobody can lock themselves out.
 */
final class StaffUserService
{
    public const ROLE_LABELS = [
        'super-admin' => 'Super Admin',
        'manager' => 'Manager',
        'service-advisor' => 'Service Advisor',
    ];

    public function __construct(private readonly AuditLogger $audit) {}

    /**
     * Create the account with an unusable random password and email the
     * person a link to set their own.
     *
     * @param  array{name: string, email: string, phone?: string|null, role: string}  $data
     */
    public function invite(array $data, User $by): User
    {
        $user = DB::transaction(function () use ($data) {
            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'password' => Str::password(40),
                'status' => UserStatus::Active,
            ]);
            $user->assignRole($data['role']);

            $this->audit->log('user.invited', $user, null, [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'role' => $data['role'],
            ]);

            return $user;
        });

        $this->sendInvitation($user, $by);

        return $user;
    }

    /** A fresh 3-day link, e.g. when the first one expired. */
    public function sendInvitation(User $user, User $by): void
    {
        $token = Password::broker('invites')->createToken($user);
        $user->notify(new StaffInvitation($token, $this->roleLabel($user), $by->name));
    }

    /**
     * @param  array{name?: string, phone?: string|null, role?: string}  $data
     */
    public function update(User $user, array $data, User $by): User
    {
        $currentRole = $this->role($user);
        $newRole = $data['role'] ?? $currentRole;

        if ($newRole !== $currentRole) {
            if ($user->is($by)) {
                throw new ConflictHttpException('You cannot change your own role. Ask another Super Admin.');
            }
            $this->guardLastSuperAdmin($user, 'demote');
        }

        $old = ['name' => $user->name, 'phone' => $user->phone, 'role' => $currentRole];

        DB::transaction(function () use ($user, $data, $newRole, $currentRole) {
            $user->fill(array_intersect_key($data, array_flip(['name', 'phone'])))->save();
            if ($newRole !== $currentRole) {
                $user->syncRoles([$newRole]);
            }
        });

        $new = ['name' => $user->name, 'phone' => $user->phone, 'role' => $newRole];
        $changed = array_diff_assoc(array_map('strval', $new), array_map('strval', $old));
        if ($changed !== []) {
            $this->audit->log('user.updated', $user, array_intersect_key($old, $changed), $changed);
        }

        return $user;
    }

    public function deactivate(User $user, User $by): User
    {
        if ($user->is($by)) {
            throw new ConflictHttpException('You cannot deactivate your own account.');
        }
        if (! $user->isActive()) {
            return $user;
        }
        $this->guardLastSuperAdmin($user, 'deactivate');

        DB::transaction(function () use ($user) {
            $user->update(['status' => UserStatus::Inactive]);
            // Signed out everywhere straight away.
            DB::table('sessions')->where('user_id', $user->id)->delete();
            $user->tokens()->delete();
            $this->audit->log('user.deactivated', $user, ['status' => 'active'], ['status' => 'inactive']);
        });

        return $user;
    }

    public function activate(User $user): User
    {
        if ($user->isActive()) {
            return $user;
        }

        $user->update(['status' => UserStatus::Active]);
        $this->audit->log('user.activated', $user, ['status' => 'inactive'], ['status' => 'active']);

        return $user;
    }

    public function role(User $user): ?string
    {
        return $user->getRoleNames()->first(fn (string $role) => in_array($role, Role::staffRoles(), true));
    }

    public function roleLabel(User $user): string
    {
        return self::ROLE_LABELS[$this->role($user)] ?? 'staff';
    }

    /** The workshop must always keep one active Super Admin. */
    private function guardLastSuperAdmin(User $user, string $action): void
    {
        if (! $user->hasRole(Role::SuperAdmin->value) || ! $user->isActive()) {
            return;
        }

        $others = User::role(Role::SuperAdmin->value)
            ->where('status', UserStatus::Active)
            ->whereKeyNot($user->getKey())
            ->count();

        if ($others === 0) {
            throw new ConflictHttpException($action === 'demote'
                ? 'This is the only active Super Admin. Make someone else Super Admin first.'
                : 'This is the only active Super Admin and cannot be deactivated.');
        }
    }
}
