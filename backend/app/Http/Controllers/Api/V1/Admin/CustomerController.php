<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Customers\CustomerRequest;
use App\Http\Resources\Admin\CustomerResource;
use App\Models\Appointment;
use App\Models\Customer;
use App\Models\User;
use App\Services\Customers\CustomerAccountService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * Customers in the admin panel (Step 7 §11.4, permission customers.manage):
 * online accounts and walk-in records, joining them, and account on/off.
 */
class CustomerController extends Controller
{
    public function __construct(private readonly CustomerAccountService $accounts) {}

    /**
     * GET /admin/customers — filter[search] (name, phone, email, car number),
     * filter[has_account]=1|0, filter[possible_match]=1. Newest first.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'filter.search' => ['nullable', 'string', 'max:100'],
            'filter.has_account' => ['nullable', 'boolean'],
            'filter.possible_match' => ['nullable', 'boolean'],
            'per_page' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);
        $search = trim((string) $request->input('filter.search'));

        $customers = Customer::query()
            ->with('user')
            ->withCount('vehicles')
            ->addSelect([
                'last_visit' => Appointment::query()
                    ->select('preferred_date')
                    ->whereColumn('customer_id', 'customers.id')
                    ->latest('preferred_date')
                    ->limit(1),
                'possible_match' => $this->matching()->selectRaw('1')->limit(1),
            ])
            ->when($request->has('filter.has_account'), fn (Builder $q) => $request->boolean('filter.has_account')
                ? $q->whereNotNull('user_id')
                : $q->whereNull('user_id'))
            ->when($request->boolean('filter.possible_match'), fn (Builder $q) => $q->whereExists($this->matching()->selectRaw('1')))
            ->when($search !== '', function (Builder $q) use ($search) {
                $digits = ltrim(preg_replace('/\D/', '', $search), '0');
                $plate = preg_replace('/[^A-Z0-9]/', '', strtoupper($search));
                $q->where(function (Builder $q) use ($search, $digits, $plate) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('email', 'like', "%{$search}%")
                        ->orWhereHas('vehicles', fn ($q) => $q->where('registration_number_normalized', 'like', "%{$plate}%"));
                    if (strlen($digits) >= 4) {
                        $q->orWhere('phone', 'like', "%{$digits}%");
                    }
                });
            })
            ->latest('id')
            ->paginate($request->integer('per_page', 20));

        return CustomerResource::collection($customers);
    }

    /**
     * Another record of the other kind (walk-in ↔ online account) sharing this
     * customer's phone or email — a "possible match" for staff to check (Step 3 §4.4).
     * Correlated to the outer `customers` row.
     */
    private function matching(): QueryBuilder
    {
        return DB::table('customers as other')
            ->whereColumn('other.id', '!=', 'customers.id')
            ->whereNull('other.deleted_at')
            ->whereRaw('(other.user_id IS NULL) <> (customers.user_id IS NULL)')
            ->where(fn (QueryBuilder $q) => $q->whereColumn('other.phone', 'customers.phone')
                ->orWhere(fn (QueryBuilder $q) => $q->whereNotNull('customers.email')->whereColumn('other.email', 'customers.email')));
    }

    /** POST /admin/customers — walk-in customer. */
    public function store(CustomerRequest $request): JsonResponse
    {
        $customer = $this->accounts->createWalkIn($request->validated(), $request->user());

        return CustomerResource::make($customer)->response()->setStatusCode(201);
    }

    /** GET /admin/customers/{customer} — profile, account, cars, recent bookings. */
    public function show(Customer $customer): CustomerResource
    {
        return CustomerResource::make($customer->load([
            'user',
            'vehicles' => fn ($q) => $q->orderBy('archived_at')->latest('id'),
            'appointments' => fn ($q) => $q->with('service')->latest('preferred_date')->limit(20),
        ]));
    }

    /** PATCH /admin/customers/{customer} — a new phone also changes the linked login phone. */
    public function update(CustomerRequest $request, Customer $customer): CustomerResource
    {
        return CustomerResource::make($this->accounts->update($customer, $request->validated())->load('user'));
    }

    /** GET /admin/customers/{customer}/possible-matches */
    public function possibleMatches(Customer $customer): AnonymousResourceCollection
    {
        return CustomerResource::collection($this->accounts->possibleMatches($customer));
    }

    /**
     * POST /admin/customers/{customer}/link-account — `user_id` of an online
     * account; its cars and bookings move into this walk-in record.
     */
    public function linkAccount(Request $request, Customer $customer): CustomerResource
    {
        $data = $request->validate(['user_id' => ['required', 'integer', 'exists:users,id']]);
        $linked = $this->accounts->link($customer, User::findOrFail($data['user_id']), $request->user());

        return CustomerResource::make($linked->load('user'));
    }

    /** POST /admin/customers/{customer}/deactivate — online login off, records kept. */
    public function deactivate(Customer $customer): CustomerResource
    {
        return CustomerResource::make($this->accounts->deactivate($customer)->load('user'));
    }

    /** POST /admin/customers/{customer}/activate */
    public function activate(Customer $customer): CustomerResource
    {
        return CustomerResource::make($this->accounts->activate($customer)->load('user'));
    }
}
