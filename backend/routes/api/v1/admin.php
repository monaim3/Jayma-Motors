<?php

use App\Enums\Permission;
use App\Http\Controllers\Api\V1\Admin\AppointmentController;
use App\Http\Controllers\Api\V1\Admin\AuditLogController;
use App\Http\Controllers\Api\V1\Admin\CustomerController;
use App\Http\Controllers\Api\V1\Admin\HolidayController;
use App\Http\Controllers\Api\V1\Admin\PageController;
use App\Http\Controllers\Api\V1\Admin\ServiceController;
use App\Http\Controllers\Api\V1\Admin\SettingsController;
use App\Http\Controllers\Api\V1\Admin\UserController;
use App\Http\Controllers\Api\V1\Admin\VehicleController;
use App\Services\Settings\SettingsSchema;
use Illuminate\Support\Facades\Route;

/*
| Admin panel endpoints (Step 7 §11): signed-in, active staff, plus a permission per area.
*/

Route::prefix('admin')
    ->name('admin.')
    ->middleware(['auth:sanctum', 'active', 'staff'])
    ->group(function () {
        Route::middleware('permission:'.Permission::AppointmentsManage->value)->group(function () {
            Route::apiResource('appointments', AppointmentController::class)->except('destroy');
            Route::post('/appointments/{appointment}/confirm', [AppointmentController::class, 'confirm'])->name('appointments.confirm');
            Route::post('/appointments/{appointment}/reschedule', [AppointmentController::class, 'reschedule'])->name('appointments.reschedule');
            Route::post('/appointments/{appointment}/cancel', [AppointmentController::class, 'cancel'])->name('appointments.cancel');
            Route::post('/appointments/{appointment}/check-in', [AppointmentController::class, 'checkIn'])->name('appointments.check-in');
            Route::post('/appointments/{appointment}/no-show', [AppointmentController::class, 'noShow'])->name('appointments.no-show');
        });

        Route::middleware('permission:'.Permission::SettingsManage->value)->group(function () {
            Route::get('/settings', [SettingsController::class, 'index'])->name('settings.index');
            Route::patch('/settings/{group}', [SettingsController::class, 'update'])
                ->whereIn('group', SettingsSchema::groups())
                ->name('settings.update');

            Route::get('/holidays', [HolidayController::class, 'index'])->name('holidays.index');
            Route::post('/holidays', [HolidayController::class, 'store'])->name('holidays.store');
            Route::delete('/holidays/{holiday}', [HolidayController::class, 'destroy'])->name('holidays.destroy');
        });

        Route::middleware('permission:'.Permission::ContentManage->value)->group(function () {
            Route::post('/services/reorder', [ServiceController::class, 'reorder'])->name('services.reorder');
            Route::apiResource('services', ServiceController::class);

            Route::get('/pages', [PageController::class, 'index'])->name('pages.index');
            Route::get('/pages/{page}', [PageController::class, 'show'])->name('pages.show');
            Route::patch('/pages/{page}', [PageController::class, 'update'])->name('pages.update');
        });

        // Customers and vehicles (Step 7 §11.4–11.5).
        Route::middleware('permission:'.Permission::CustomersManage->value)->group(function () {
            Route::apiResource('customers', CustomerController::class)->except('destroy')->whereNumber('customer');
            Route::get('/customers/{customer}/possible-matches', [CustomerController::class, 'possibleMatches'])->whereNumber('customer')->name('customers.possible-matches');
            Route::post('/customers/{customer}/link-account', [CustomerController::class, 'linkAccount'])->whereNumber('customer')->name('customers.link-account');
            Route::post('/customers/{customer}/deactivate', [CustomerController::class, 'deactivate'])->whereNumber('customer')->name('customers.deactivate');
            Route::post('/customers/{customer}/activate', [CustomerController::class, 'activate'])->whereNumber('customer')->name('customers.activate');
        });

        Route::middleware('permission:'.Permission::VehiclesManage->value)->group(function () {
            Route::apiResource('vehicles', VehicleController::class)->except('destroy')->whereNumber('vehicle');
            // Also needs vehicles.transfer (checked in the controller).
            Route::post('/vehicles/{vehicle}/transfer', [VehicleController::class, 'transfer'])->whereNumber('vehicle')->name('vehicles.transfer');
        });

        // Super Admin: staff accounts and roles (Step 7 §11.10).
        Route::middleware('permission:'.Permission::UsersManage->value)->group(function () {
            Route::get('/roles', [UserController::class, 'roles'])->name('roles.index');
            Route::apiResource('users', UserController::class)->except('destroy')->whereNumber('user');
            Route::post('/users/{user}/deactivate', [UserController::class, 'deactivate'])->whereNumber('user')->name('users.deactivate');
            Route::post('/users/{user}/activate', [UserController::class, 'activate'])->whereNumber('user')->name('users.activate');
            Route::post('/users/{user}/resend-invite', [UserController::class, 'resendInvite'])
                ->whereNumber('user')
                ->middleware('throttle:6,1')
                ->name('users.resend-invite');
        });

        Route::get('/audit-logs', [AuditLogController::class, 'index'])
            ->middleware('permission:'.Permission::AuditLogsView->value)
            ->name('audit-logs.index');
    });
