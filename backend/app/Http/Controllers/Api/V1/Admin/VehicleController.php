<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\Permission;
use App\Http\Controllers\Controller;
use App\Http\Requests\VehicleRequest;
use App\Http\Resources\Admin\AdminVehicleResource;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\Vehicle;
use App\Services\Vehicles\VehicleService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Vehicles in the admin panel (Step 7 §11.5, permission vehicles.manage;
 * ownership transfer needs vehicles.transfer).
 */
class VehicleController extends Controller
{
    public function __construct(private readonly VehicleService $vehicles) {}

    /**
     * GET /admin/vehicles — filter[search] (car number, chassis, model, owner
     * name or phone), filter[brand], filter[archived]=1 for archived cars only.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'filter.search' => ['nullable', 'string', 'max:100'],
            'filter.brand' => ['nullable', 'string', 'max:60'],
            'filter.archived' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);
        $search = trim((string) $request->input('filter.search'));

        $vehicles = Vehicle::query()
            ->with('customer')
            ->addSelect([
                'last_visit' => Appointment::query()
                    ->select('preferred_date')
                    ->whereColumn('vehicle_id', 'vehicles.id')
                    ->latest('preferred_date')
                    ->limit(1),
            ])
            ->when($request->boolean('filter.archived'), fn (Builder $q) => $q->whereNotNull('archived_at'), fn (Builder $q) => $q->whereNull('archived_at'))
            ->when($request->input('filter.brand'), fn (Builder $q, $brand) => $q->where('brand_name', $brand))
            ->when($search !== '', function (Builder $q) use ($search) {
                $plate = Vehicle::normalizeRegistration($search);
                $digits = ltrim(preg_replace('/\D/', '', $search), '0');
                $q->where(function (Builder $q) use ($search, $plate, $digits) {
                    $q->where('model', 'like', "%{$search}%")
                        ->orWhere('chassis_number', 'like', '%'.strtoupper($search).'%')
                        ->orWhereHas('customer', function (Builder $q) use ($search, $digits) {
                            $q->where('name', 'like', "%{$search}%");
                            if (strlen($digits) >= 4) {
                                $q->orWhere('phone', 'like', "%{$digits}%");
                            }
                        });
                    if ($plate !== '') {
                        $q->orWhere('registration_number_normalized', 'like', "%{$plate}%");
                    }
                });
            })
            ->latest('id')
            ->paginate($request->integer('per_page', 20));

        return AdminVehicleResource::collection($vehicles)->additional([
            'meta' => ['brands' => Vehicle::query()->distinct()->orderBy('brand_name')->pluck('brand_name')],
        ]);
    }

    /** POST /admin/vehicles — customer_id + vehicle fields; 409 if the car number exists. */
    public function store(VehicleRequest $request): JsonResponse
    {
        $request->validate(['customer_id' => ['required', 'integer', 'exists:customers,id']]);
        $customer = Customer::findOrFail($request->integer('customer_id'));
        $vehicle = $this->vehicles->addForCustomer($customer, $request->validated(), $request->user());

        return AdminVehicleResource::make($vehicle->load('customer'))->response()->setStatusCode(201);
    }

    /** GET /admin/vehicles/{vehicle} — owner, ownership history, bookings. */
    public function show(Vehicle $vehicle): AdminVehicleResource
    {
        return AdminVehicleResource::make($vehicle->load([
            'customer',
            'ownerships' => fn ($q) => $q->with(['customer', 'transferredBy'])->reorder()->orderByDesc('started_at')->orderByDesc('id'),
            'appointments' => fn ($q) => $q->with('service')->latest('preferred_date')->limit(20),
        ]));
    }

    /** PATCH /admin/vehicles/{vehicle} */
    public function update(VehicleRequest $request, Vehicle $vehicle): AdminVehicleResource
    {
        return AdminVehicleResource::make($this->vehicles->update($vehicle, $request->validated())->load('customer'));
    }

    /** POST /admin/vehicles/{vehicle}/transfer — customer_id, note? (vehicles.transfer). */
    public function transfer(Request $request, Vehicle $vehicle): AdminVehicleResource
    {
        abort_unless($request->user()->can(Permission::VehiclesTransfer->value), 403);
        $data = $request->validate([
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $vehicle = $this->vehicles->transfer($vehicle, Customer::findOrFail($data['customer_id']), $request->user(), $data['note'] ?? null);

        return AdminVehicleResource::make($vehicle->load('customer'));
    }
}
