<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\AuditLogResource;
use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * GET /admin/audit-logs (Step 7 §11.10, permission audit-logs.view — Super Admin).
 * Filters: user_id, event, auditable_type (short name, e.g. "Appointment"),
 * auditable_id, date_from, date_to. Newest first. `meta.filters` lists the
 * events, record types and people that appear in the log, for the filter menus.
 */
class AuditLogController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $request->validate([
            'filter.user_id' => ['nullable', 'integer'],
            'filter.event' => ['nullable', 'string', 'max:100'],
            'filter.auditable_type' => ['nullable', 'string', 'max:100', 'regex:/^[A-Za-z]+$/'],
            'filter.auditable_id' => ['nullable', 'integer'],
            'filter.date_from' => ['nullable', 'date_format:Y-m-d'],
            'filter.date_to' => ['nullable', 'date_format:Y-m-d'],
            'per_page' => ['nullable', 'integer', 'min:5', 'max:100'],
        ]);

        $logs = AuditLog::query()
            ->with('user')
            ->when($request->input('filter.user_id'), fn (Builder $q, $id) => $q->where('user_id', $id))
            ->when($request->input('filter.event'), fn (Builder $q, $event) => $q->where('event', $event))
            ->when($request->input('filter.auditable_type'), fn (Builder $q, $type) => $q->where('auditable_type', 'App\\Models\\'.$type))
            ->when($request->input('filter.auditable_id'), fn (Builder $q, $id) => $q->where('auditable_id', $id))
            ->when($request->input('filter.date_from'), fn (Builder $q, $from) => $q->where('created_at', '>=', $from.' 00:00:00'))
            ->when($request->input('filter.date_to'), fn (Builder $q, $to) => $q->where('created_at', '<=', $to.' 23:59:59'))
            ->latest('id')
            ->paginate($request->integer('per_page', 30));

        return AuditLogResource::collection($logs)->additional([
            'meta' => [
                'filters' => [
                    'events' => AuditLog::query()->distinct()->orderBy('event')->pluck('event'),
                    'types' => AuditLog::query()->distinct()->pluck('auditable_type')
                        ->map(fn (string $type) => class_basename($type))->unique()->sort()->values(),
                    'users' => User::query()
                        ->whereIn('id', AuditLog::query()->whereNotNull('user_id')->distinct()->select('user_id'))
                        ->orderBy('name')
                        ->get(['id', 'name']),
                ],
            ],
        ]);
    }
}
