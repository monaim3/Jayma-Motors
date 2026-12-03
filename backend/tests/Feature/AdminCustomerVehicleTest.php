<?php

use App\Enums\Role;
use App\Models\Appointment;
use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleOwnership;
use App\Services\Vehicles\VehicleService;
use Database\Seeders\ContentSeeder;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Auth\Events\Verified;
use Illuminate\Support\Facades\DB;

/*
| B4 step 2 — customers and vehicles in the admin panel (Step 7 §11.4–11.5).
*/

beforeEach(function () {
    $this->seed([RolesAndPermissionsSeeder::class, ContentSeeder::class]);
});

function deskStaff(Role $role = Role::ServiceAdvisor): User
{
    return User::factory()->create(['phone' => null])->assignRole($role->value);
}

/** An online customer account with its profile. */
function onlineCustomer(string $phone, string $email, bool $verified = true): User
{
    $user = User::factory()->create([
        'phone' => $phone,
        'email' => $email,
        'email_verified_at' => $verified ? now() : null,
    ])->assignRole(Role::Customer->value);
    $user->customer()->create(['name' => $user->name, 'phone' => $phone, 'email' => $email]);

    return $user;
}

function walkIn(string $phone, ?string $email = null, string $name = 'Walk In'): Customer
{
    return Customer::create(['name' => $name, 'phone' => $phone, 'email' => $email]);
}

function carFor(Customer $customer, string $registration = 'Dhaka Metro Ga 11-1111'): Vehicle
{
    return app(VehicleService::class)->addForCustomer($customer, [
        'brand_name' => 'Toyota', 'model' => 'Axio', 'registration_number' => $registration,
    ]);
}

function deskAs(?User $user)
{
    app('auth')->forgetGuards();

    return $user ? test()->actingAs($user) : test();
}

/* Access */

it('keeps customers and guests out, and lets every staff role manage customers and cars', function () {
    $customer = onlineCustomer('+8801711000001', 'c@example.com');

    deskAs(null)->getJson('/api/v1/admin/customers')->assertUnauthorized();
    deskAs($customer)->getJson('/api/v1/admin/customers')->assertForbidden();
    deskAs($customer)->getJson('/api/v1/admin/vehicles')->assertForbidden();
    deskAs(deskStaff())->getJson('/api/v1/admin/customers')->assertOk();
    deskAs(deskStaff())->getJson('/api/v1/admin/vehicles')->assertOk();
});

/* Customers */

it('adds a walk-in customer with a normalised phone, audited', function () {
    deskAs(deskStaff())->postJson('/api/v1/admin/customers', [
        'name' => 'Karim Walk-in', 'phone' => '01811-222333', 'email' => '', 'notes' => 'Prefers calls after 5 PM',
    ])->assertCreated()
        ->assertJsonPath('data.phone', '+8801811222333')
        ->assertJsonPath('data.has_account', false)
        ->assertJsonPath('data.email', null);

    expect(AuditLog::where('event', 'customer.created')->count())->toBe(1);
});

it('lists customers with account, car count, last visit and possible-match flags, and filters them', function () {
    $online = onlineCustomer('+8801711000002', 'same@example.com');
    $walk = walkIn('+8801711000002', null, 'Phone Twin');
    walkIn('+8801999000000', null, 'Unrelated');
    carFor($walk);

    $rows = collect(deskAs(deskStaff())->getJson('/api/v1/admin/customers')->assertOk()->json('data'))->keyBy('name');
    expect($rows['Phone Twin']['possible_match'])->toBeTrue()
        ->and($rows['Phone Twin']['vehicles_count'])->toBe(1)
        ->and($rows['Unrelated']['possible_match'])->toBeFalse()
        ->and($rows[$online->name]['has_account'])->toBeTrue();

    deskAs(deskStaff())->getJson('/api/v1/admin/customers?filter[possible_match]=1')->assertJsonCount(2, 'data');
    deskAs(deskStaff())->getJson('/api/v1/admin/customers?filter[has_account]=0')->assertJsonCount(2, 'data');
    deskAs(deskStaff())->getJson('/api/v1/admin/customers?filter[search]=11-1111')
        ->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Phone Twin');
    deskAs(deskStaff())->getJson('/api/v1/admin/customers?filter[search]=01999')
        ->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Unrelated');
});

it('shows a customer with account, cars and bookings', function () {
    $user = onlineCustomer('+8801711000003', 'show@example.com');
    carFor($user->customer);

    deskAs(deskStaff())->getJson("/api/v1/admin/customers/{$user->customer->id}")
        ->assertOk()
        ->assertJsonPath('data.account.email', 'show@example.com')
        ->assertJsonPath('data.account.status', 'active')
        ->assertJsonCount(1, 'data.vehicles')
        ->assertJsonPath('data.appointments', []);
});

it('changes the phone of a linked account too, and refuses a phone another account uses', function () {
    $user = onlineCustomer('+8801711000004', 'p@example.com');
    onlineCustomer('+8801711000005', 'other@example.com');
    $staff = deskStaff();

    deskAs($staff)->patchJson("/api/v1/admin/customers/{$user->customer->id}", ['phone' => '01711-000099'])->assertOk();
    expect($user->fresh()->phone)->toBe('+8801711000099');

    deskAs($staff)->patchJson("/api/v1/admin/customers/{$user->customer->id}", ['phone' => '01711000005'])
        ->assertUnprocessable()->assertJsonValidationErrors('phone');
    expect($user->customer->fresh()->phone)->toBe('+8801711000099');
});

/* Joining an online account to a walk-in record */

it('joins a verified online account to a walk-in record, moving its cars and bookings', function () {
    $walk = walkIn('+8801711000006', null, 'Walk Karim');
    $walkCar = carFor($walk, 'Dhaka Metro Ka 22-2222');
    $user = onlineCustomer('+8801711000006', 'karim@example.com');
    $profile = $user->customer;
    $onlineCar = carFor($profile, 'Dhaka Metro Kha 33-3333');
    $booking = Appointment::create([
        'reference' => 'APT-2026-09999',
        'customer_id' => $profile->id,
        'contact_name' => 'Karim',
        'contact_phone' => '+8801711000006',
        'vehicle_brand' => 'Toyota',
        'vehicle_model' => 'Axio',
        'registration_number' => 'Dhaka Metro Kha 33-3333',
        'registration_number_normalized' => 'DHAKAMETROKHA333333',
        'preferred_date' => '2026-12-20',
        'status' => 'pending',
        'source' => 'website',
    ]);

    deskAs(deskStaff())->getJson("/api/v1/admin/customers/{$walk->id}/possible-matches")
        ->assertOk()->assertJsonPath('data.0.id', $profile->id);

    deskAs(deskStaff())->postJson("/api/v1/admin/customers/{$walk->id}/link-account", ['user_id' => $user->id])
        ->assertOk()
        ->assertJsonPath('data.has_account', true)
        ->assertJsonPath('data.email', 'karim@example.com');

    expect($walk->fresh()->user_id)->toBe($user->id)
        ->and($user->fresh()->customer->id)->toBe($walk->id)
        ->and($onlineCar->fresh()->customer_id)->toBe($walk->id)
        ->and($walkCar->fresh()->customer_id)->toBe($walk->id)
        ->and($booking->fresh()->customer_id)->toBe($walk->id)
        ->and(VehicleOwnership::where('customer_id', $profile->id)->exists())->toBeFalse()
        ->and(Customer::find($profile->id))->toBeNull()
        ->and(AuditLog::where('event', 'customer.linked')->count())->toBe(1);
});

it('refuses to join an account whose email is not verified', function () {
    $walk = walkIn('+8801711000007');
    $user = onlineCustomer('+8801711000007', 'unverified@example.com', verified: false);

    deskAs(deskStaff())->postJson("/api/v1/admin/customers/{$walk->id}/link-account", ['user_id' => $user->id])
        ->assertConflict();
    expect($walk->fresh()->user_id)->toBeNull();
});

it('joins automatically when the customer verifies the walk-in record email', function () {
    $walk = walkIn('+8801711000008', 'auto@example.com', 'Auto Link');
    $user = onlineCustomer('+8801711000018', 'auto@example.com', verified: false);

    $user->markEmailAsVerified();
    event(new Verified($user));

    expect($walk->fresh()->user_id)->toBe($user->id)
        ->and($user->fresh()->customer->id)->toBe($walk->id);
});

it('does not join automatically on a phone match only', function () {
    $walk = walkIn('+8801711000009', 'walk@example.com');
    $user = onlineCustomer('+8801711000009', 'different@example.com', verified: false);

    $user->markEmailAsVerified();
    event(new Verified($user));

    expect($walk->fresh()->user_id)->toBeNull();
});

/* Account on / off */

it('turns a customer login off and on, signing them out everywhere', function () {
    $user = onlineCustomer('+8801711000010', 'off@example.com');
    DB::table('sessions')->insert(['id' => 's1', 'user_id' => $user->id, 'payload' => '', 'last_activity' => time()]);
    $staff = deskStaff();

    deskAs($staff)->postJson("/api/v1/admin/customers/{$user->customer->id}/deactivate")
        ->assertOk()->assertJsonPath('data.account.status', 'inactive');
    expect(DB::table('sessions')->where('user_id', $user->id)->exists())->toBeFalse();
    deskAs($user->fresh())->getJson('/api/v1/me/profile')->assertForbidden();

    deskAs($staff)->postJson("/api/v1/admin/customers/{$user->customer->id}/activate")
        ->assertOk()->assertJsonPath('data.account.status', 'active');

    deskAs($staff)->postJson('/api/v1/admin/customers/'.walkIn('+8801711000011')->id.'/deactivate')->assertConflict();
});

/* Vehicles */

it('adds a car for a customer and refuses a car number already in the system', function () {
    $walk = walkIn('+8801711000012');
    $staff = deskStaff();
    $car = ['customer_id' => $walk->id, 'brand_name' => 'Honda', 'model' => 'Civic', 'registration_number' => 'Dhaka Metro Ga 44-4444'];

    deskAs($staff)->postJson('/api/v1/admin/vehicles', $car)
        ->assertCreated()
        ->assertJsonPath('data.customer.id', $walk->id)
        ->assertJsonPath('data.registration_number', 'Dhaka Metro Ga 44-4444');

    deskAs($staff)->postJson('/api/v1/admin/vehicles', [...$car, 'registration_number' => 'dhaka metro ga 44 4444'])
        ->assertConflict();
});

it('lists cars with owner and finds them by number, owner name or phone', function () {
    carFor(walkIn('+8801711000013', null, 'Rahim Owner'), 'Dhaka Metro Ga 55-5555');
    carFor(walkIn('+8801711000014', null, 'Someone Else'), 'Chatta Metro Kha 66-6666');
    $staff = deskStaff();

    deskAs($staff)->getJson('/api/v1/admin/vehicles')->assertOk()->assertJsonCount(2, 'data')
        ->assertJsonPath('meta.brands', ['Toyota']);
    deskAs($staff)->getJson('/api/v1/admin/vehicles?filter[search]=ga 55')->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.customer.name', 'Rahim Owner');
    deskAs($staff)->getJson('/api/v1/admin/vehicles?filter[search]=Someone')->assertJsonCount(1, 'data');
    deskAs($staff)->getJson('/api/v1/admin/vehicles?filter[search]=01711000013')->assertJsonCount(1, 'data');
});

it('transfers a car to a new owner with ownership history — Manager only', function () {
    $from = walkIn('+8801711000015', null, 'Old Owner');
    $to = walkIn('+8801711000016', null, 'New Owner');
    $car = carFor($from);

    deskAs(deskStaff())->postJson("/api/v1/admin/vehicles/{$car->id}/transfer", ['customer_id' => $to->id])->assertForbidden();

    $manager = deskStaff(Role::Manager);
    deskAs($manager)->postJson("/api/v1/admin/vehicles/{$car->id}/transfer", ['customer_id' => $to->id, 'note' => 'Sold'])
        ->assertOk()->assertJsonPath('data.customer.name', 'New Owner');
    deskAs($manager)->postJson("/api/v1/admin/vehicles/{$car->id}/transfer", ['customer_id' => $to->id])->assertConflict();

    deskAs($manager)->getJson("/api/v1/admin/vehicles/{$car->id}")
        ->assertOk()
        ->assertJsonCount(2, 'data.ownerships')
        ->assertJsonPath('data.ownerships.0.customer.name', 'New Owner')
        ->assertJsonPath('data.ownerships.0.ended_at', null)
        ->assertJsonPath('data.ownerships.0.transferred_by', $manager->name)
        ->assertJsonPath('data.ownerships.1.customer.name', 'Old Owner');

    expect(AuditLog::where('event', 'vehicle.transferred')->sole()->note)->toBe('Sold');
});

it('edits a car', function () {
    $car = carFor(walkIn('+8801711000017'));

    deskAs(deskStaff())->patchJson("/api/v1/admin/vehicles/{$car->id}", ['color' => 'White', 'year' => 2018])
        ->assertOk()->assertJsonPath('data.color', 'White')->assertJsonPath('data.year', 2018);
});
