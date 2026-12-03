<?php

use App\Enums\Role;
use App\Enums\UserStatus;
use App\Models\AuditLog;
use App\Models\User;
use App\Notifications\StaffInvitation;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

/*
| B10 — staff users, roles and audit log (Step 7 §11.10). Super Admin only.
*/

beforeEach(function () {
    $this->seed(RolesAndPermissionsSeeder::class);
    Notification::fake();
});

function teamMember(Role $role, array $attributes = []): User
{
    return User::factory()->create(['phone' => null, ...$attributes])->assignRole($role->value);
}

/** Act as $user for the next request (guards remember the first user they resolve). */
function asStaff(?User $user)
{
    app('auth')->forgetGuards();

    return $user ? test()->actingAs($user) : test();
}

/* Access */

it('lets only the Super Admin manage users and read the audit log', function () {
    $manager = teamMember(Role::Manager);
    $customer = User::factory()->create()->assignRole(Role::Customer->value);

    foreach (['/api/v1/admin/users', '/api/v1/admin/roles', '/api/v1/admin/audit-logs'] as $url) {
        asStaff(null)->getJson($url)->assertUnauthorized();
        asStaff($customer)->getJson($url)->assertForbidden();
        asStaff($manager)->getJson($url)->assertForbidden();
    }
    asStaff($manager)->postJson('/api/v1/admin/users', [
        'name' => 'Sneaky', 'email' => 'sneaky@example.com', 'role' => 'super-admin',
    ])->assertForbidden();
});

/* List */

it('lists staff only, never customers, with role and status', function () {
    $admin = teamMember(Role::SuperAdmin, ['name' => 'Ayesha Admin']);
    teamMember(Role::ServiceAdvisor, ['name' => 'Bashir Advisor']);
    User::factory()->create(['name' => 'Customer Person'])->assignRole(Role::Customer->value);

    asStaff($admin)->getJson('/api/v1/admin/users')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.name', 'Ayesha Admin')
        ->assertJsonPath('data.0.role', 'super-admin')
        ->assertJsonPath('data.0.is_me', true)
        ->assertJsonPath('data.1.role_label', 'Service Advisor');

    asStaff($admin)->getJson('/api/v1/admin/users?filter[role]=service-advisor')->assertJsonCount(1, 'data');
});

it('returns 404 for a customer account in the users screen', function () {
    $admin = teamMember(Role::SuperAdmin);
    $customer = User::factory()->create()->assignRole(Role::Customer->value);

    asStaff($admin)->getJson("/api/v1/admin/users/{$customer->id}")->assertNotFound();
    asStaff($admin)->patchJson("/api/v1/admin/users/{$customer->id}", ['role' => 'super-admin'])->assertNotFound();
    expect($customer->fresh()->hasRole('super-admin'))->toBeFalse();
});

/* Invite */

it('invites a staff member: account created, role given, set-password email sent, audited', function () {
    $admin = teamMember(Role::SuperAdmin, ['name' => 'Ayesha Admin']);

    asStaff($admin)->postJson('/api/v1/admin/users', [
        'name' => ' Karim Manager ',
        'email' => 'Karim@Jayma.test',
        'phone' => '01711-222333',
        'role' => 'manager',
    ])->assertCreated()
        ->assertJsonPath('data.email', 'karim@jayma.test')
        ->assertJsonPath('data.phone', '+8801711222333')
        ->assertJsonPath('data.role', 'manager')
        ->assertJsonPath('data.invitation_pending', true);

    $user = User::where('email', 'karim@jayma.test')->sole();
    expect($user->hasRole('manager'))->toBeTrue()
        ->and($user->isActive())->toBeTrue()
        ->and(AuditLog::where('event', 'user.invited')->where('auditable_id', $user->id)->exists())->toBeTrue();

    Notification::assertSentTo($user, StaffInvitation::class, function (StaffInvitation $notification) use ($user) {
        $mail = $notification->toMail($user);

        return str_contains($mail->actionUrl, '/reset-password?token=')
            && str_contains($mail->actionUrl, 'invite=1')
            && str_contains(implode(' ', $mail->introLines), 'Ayesha Admin has given you a Manager account');
    });
});

it('validates the invitation: unique email and phone, staff roles only', function () {
    $admin = teamMember(Role::SuperAdmin);
    teamMember(Role::Manager, ['email' => 'taken@jayma.test', 'phone' => '+8801711000000']);

    asStaff($admin)->postJson('/api/v1/admin/users', [
        'name' => 'X', 'email' => 'taken@jayma.test', 'phone' => '01711000000', 'role' => 'customer',
    ])->assertUnprocessable()->assertJsonValidationErrors(['name', 'email', 'phone', 'role']);
});

it('lets the invited person set a password with the 3-day link, then log in to the admin', function () {
    $admin = teamMember(Role::SuperAdmin);
    asStaff($admin)->postJson('/api/v1/admin/users', [
        'name' => 'Karim', 'email' => 'karim@jayma.test', 'role' => 'service-advisor',
    ])->assertCreated();
    $user = User::where('email', 'karim@jayma.test')->sole();

    $token = null;
    Notification::assertSentTo($user, StaffInvitation::class, function (StaffInvitation $notification) use ($user, &$token) {
        parse_str((string) parse_url($notification->toMail($user)->actionUrl, PHP_URL_QUERY), $query);
        $token = $query['token'];

        return true;
    });

    // Two days later the invitation still works (a normal reset link lasts 60 minutes).
    $this->travel(2)->days();
    asStaff(null)->postJson('/api/v1/auth/reset-password', [
        'token' => $token,
        'email' => 'karim@jayma.test',
        'password' => 'Welcome2026',
        'password_confirmation' => 'Welcome2026',
        'invite' => true,
    ])->assertOk()->assertJsonPath('data.staff', true);

    expect($user->fresh()->email_verified_at)->not->toBeNull();

    asStaff(null)->withHeaders(['Origin' => 'http://localhost:3000', 'Referer' => 'http://localhost:3000/'])
        ->postJson('/api/v1/auth/staff/login', ['email' => 'karim@jayma.test', 'password' => 'Welcome2026'])
        ->assertOk();
});

it('re-sends an invitation with a fresh link', function () {
    $admin = teamMember(Role::SuperAdmin);
    $user = teamMember(Role::Manager, ['email_verified_at' => null]);

    asStaff($admin)->postJson("/api/v1/admin/users/{$user->id}/resend-invite")->assertOk();
    Notification::assertSentTo($user, StaffInvitation::class);
});

/* Edit */

it('changes name, phone and role, and audits old → new', function () {
    $admin = teamMember(Role::SuperAdmin);
    $user = teamMember(Role::ServiceAdvisor, ['name' => 'Old Name']);

    asStaff($admin)->patchJson("/api/v1/admin/users/{$user->id}", [
        'name' => 'New Name', 'phone' => '01811-555666', 'role' => 'manager',
    ])->assertOk()
        ->assertJsonPath('data.name', 'New Name')
        ->assertJsonPath('data.role', 'manager');

    expect($user->fresh()->getRoleNames()->all())->toBe(['manager']);
    $log = AuditLog::where('event', 'user.updated')->sole();
    expect($log->old_values)->toMatchArray(['name' => 'Old Name', 'role' => 'service-advisor'])
        ->and($log->new_values)->toMatchArray(['name' => 'New Name', 'role' => 'manager', 'phone' => '+8801811555666']);
});

it('never lets the email (the login) be changed', function () {
    $admin = teamMember(Role::SuperAdmin);
    $user = teamMember(Role::Manager, ['email' => 'keep@jayma.test']);

    asStaff($admin)->patchJson("/api/v1/admin/users/{$user->id}", ['email' => 'other@jayma.test'])
        ->assertUnprocessable()->assertJsonValidationErrors('email');
    expect($user->fresh()->email)->toBe('keep@jayma.test');
});

/* Last Super Admin and self-protection */

it('never demotes or deactivates the last active Super Admin', function () {
    $admin = teamMember(Role::SuperAdmin);
    $second = teamMember(Role::SuperAdmin);

    // Two Super Admins: the second can be demoted.
    asStaff($admin)->patchJson("/api/v1/admin/users/{$second->id}", ['role' => 'manager'])->assertOk();

    // Now $admin is the only one. Promote $second back, then try to remove both.
    asStaff($admin)->patchJson("/api/v1/admin/users/{$second->id}", ['role' => 'super-admin'])->assertOk();
    asStaff($second)->postJson("/api/v1/admin/users/{$admin->id}/deactivate")->assertOk();
    asStaff($second)->patchJson("/api/v1/admin/users/{$second->id}", ['role' => 'manager'])->assertConflict();

    // An inactive Super Admin doesn't count: $second is the last active one.
    $third = teamMember(Role::Manager);
    asStaff($second)->patchJson("/api/v1/admin/users/{$third->id}", ['role' => 'super-admin'])->assertOk();
    asStaff($third)->postJson("/api/v1/admin/users/{$second->id}/deactivate")->assertOk();
    asStaff($third)->patchJson("/api/v1/admin/users/{$third->id}", ['role' => 'manager'])->assertConflict();
});

it('stops anyone from deactivating themselves or changing their own role', function () {
    $admin = teamMember(Role::SuperAdmin);
    teamMember(Role::SuperAdmin); // not the last one, so only the self rule applies

    asStaff($admin)->postJson("/api/v1/admin/users/{$admin->id}/deactivate")
        ->assertConflict()->assertJsonPath('message', 'You cannot deactivate your own account.');
    asStaff($admin)->patchJson("/api/v1/admin/users/{$admin->id}", ['role' => 'manager'])->assertConflict();
    asStaff($admin)->patchJson("/api/v1/admin/users/{$admin->id}", ['name' => 'Me Renamed'])->assertOk();
});

/* Deactivate / activate */

it('deactivates an account: signed out everywhere and blocked, then reactivates', function () {
    $admin = teamMember(Role::SuperAdmin);
    $user = teamMember(Role::Manager);
    DB::table('sessions')->insert([
        'id' => 'abc', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time(),
    ]);

    asStaff($admin)->postJson("/api/v1/admin/users/{$user->id}/deactivate")
        ->assertOk()->assertJsonPath('data.status', 'inactive');
    expect(DB::table('sessions')->where('user_id', $user->id)->exists())->toBeFalse();

    asStaff($user->fresh())->getJson('/api/v1/admin/appointments')->assertForbidden();

    asStaff($admin)->postJson("/api/v1/admin/users/{$user->id}/activate")
        ->assertOk()->assertJsonPath('data.status', 'active');
    expect($user->fresh()->status)->toBe(UserStatus::Active)
        ->and(AuditLog::whereIn('event', ['user.deactivated', 'user.activated'])->count())->toBe(2);
});

/* Roles */

it('lists the staff roles with their permissions', function () {
    asStaff(teamMember(Role::SuperAdmin))->getJson('/api/v1/admin/roles')
        ->assertOk()
        ->assertJsonCount(3, 'data')
        ->assertJsonPath('data.0.name', 'super-admin')
        ->assertJsonPath('data.0.users_count', 1)
        ->assertJsonPath('data.2.name', 'service-advisor')
        ->assertJsonMissingPath('data.2.permissions.users.manage');
});

/* Audit log */

it('shows the audit log newest first, with filters and filter options', function () {
    $admin = teamMember(Role::SuperAdmin, ['name' => 'Ayesha Admin']);
    $user = teamMember(Role::Manager);
    asStaff($admin)->patchJson("/api/v1/admin/users/{$user->id}", ['name' => 'Renamed'])->assertOk();
    asStaff($admin)->postJson("/api/v1/admin/users/{$user->id}/deactivate")->assertOk();

    asStaff($admin)->getJson('/api/v1/admin/audit-logs')
        ->assertOk()
        ->assertJsonPath('data.0.event', 'user.deactivated')
        ->assertJsonPath('data.0.user.name', 'Ayesha Admin')
        ->assertJsonPath('data.0.subject', ['type' => 'User', 'id' => $user->id])
        ->assertJsonPath('data.1.new_values.name', 'Renamed')
        ->assertJsonPath('meta.filters.events', ['user.deactivated', 'user.updated'])
        ->assertJsonPath('meta.filters.types', ['User'])
        ->assertJsonPath('meta.filters.users.0.name', 'Ayesha Admin');

    asStaff($admin)->getJson('/api/v1/admin/audit-logs?filter[event]=user.updated')->assertJsonCount(1, 'data');
    asStaff($admin)->getJson('/api/v1/admin/audit-logs?filter[auditable_type]=Appointment')->assertJsonCount(0, 'data');
    asStaff($admin)->getJson('/api/v1/admin/audit-logs?filter[auditable_type]=App\\Models\\User')->assertUnprocessable();
});
