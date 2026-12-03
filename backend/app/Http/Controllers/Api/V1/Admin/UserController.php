<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\Role;
use App\Enums\UserStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\Users\StaffUserRequest;
use App\Http\Resources\Admin\StaffUserResource;
use App\Models\User;
use App\Services\Users\StaffUserService;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Role as RoleModel;
use Symfony\Component\HttpKernel\Exception\ConflictHttpException;

/**
 * Staff accounts and roles (Step 7 §11.10, permission users.manage — Super Admin).
 * Customers are never listed or changed here.
 */
class UserController extends Controller
{
    public function __construct(private readonly StaffUserService $users) {}

    /** GET /admin/users — filter[search|role|status]. */
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'filter.search' => ['nullable', 'string', 'max:100'],
            'filter.role' => ['nullable', Rule::in(Role::staffRoles())],
            'filter.status' => ['nullable', Rule::enum(UserStatus::class)],
        ]);
        $search = trim((string) $request->input('filter.search'));

        $users = User::role(Role::staffRoles())
            ->with('roles')
            ->when($request->input('filter.role'), fn (Builder $q, $role) => $q->role($role))
            ->when($request->input('filter.status'), fn (Builder $q, $status) => $q->where('status', $status))
            ->when($search !== '', fn (Builder $q) => $q->where(fn (Builder $q) => $q
                ->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%")))
            ->orderBy('status')
            ->orderBy('name')
            ->get();

        return StaffUserResource::collection($users);
    }

    /** POST /admin/users — name, email, phone?, role → invitation email. */
    public function store(StaffUserRequest $request): JsonResponse
    {
        $user = $this->users->invite($request->validated(), $request->user());

        return StaffUserResource::make($user->load('roles'))->response()->setStatusCode(201);
    }

    /** GET /admin/users/{user} */
    public function show(User $user): StaffUserResource
    {
        return StaffUserResource::make($this->staff($user));
    }

    /** PATCH /admin/users/{user} — name, phone, role. */
    public function update(StaffUserRequest $request, User $user): StaffUserResource
    {
        $user = $this->users->update($this->staff($user), $request->validated(), $request->user());

        return StaffUserResource::make($user->load('roles'));
    }

    /** POST /admin/users/{user}/deactivate */
    public function deactivate(Request $request, User $user): StaffUserResource
    {
        return StaffUserResource::make($this->users->deactivate($this->staff($user), $request->user()));
    }

    /** POST /admin/users/{user}/activate */
    public function activate(User $user): StaffUserResource
    {
        return StaffUserResource::make($this->users->activate($this->staff($user)));
    }

    /** POST /admin/users/{user}/resend-invite — a fresh 3-day "set your password" link. */
    public function resendInvite(Request $request, User $user): JsonResponse
    {
        $user = $this->staff($user);
        if (! $user->isActive()) {
            throw new ConflictHttpException('Activate this account before sending an invitation.');
        }
        $this->users->sendInvitation($user, $request->user());

        return response()->json(['message' => 'Invitation sent to '.$user->email.'.']);
    }

    /** GET /admin/roles — roles with their permissions (read-only in Phase 1). */
    public function roles(): JsonResponse
    {
        $roles = RoleModel::query()
            ->whereIn('name', Role::staffRoles())
            ->with('permissions')
            ->get()
            ->sortBy(fn (RoleModel $role) => array_search($role->name, Role::staffRoles(), true))
            ->values()
            ->map(fn (RoleModel $role) => [
                'name' => $role->name,
                'label' => StaffUserService::ROLE_LABELS[$role->name] ?? $role->name,
                'users_count' => User::role($role->name)->count(),
                'permissions' => $role->permissions->pluck('name')->sort()->values(),
            ]);

        return response()->json(['data' => $roles]);
    }

    /** Only staff accounts are managed here (customers → 404). */
    private function staff(User $user): User
    {
        abort_unless($user->isStaff(), 404);

        return $user->load('roles');
    }
}
