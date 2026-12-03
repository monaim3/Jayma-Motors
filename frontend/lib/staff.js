/**
 * Labels for the Super Admin screens: staff roles, permissions and audit events
 * (Step 7 §11.10). The API sends machine names; these read well to the owner.
 */

export const STAFF_ROLES = [
  { value: "super-admin", label: "Super Admin", hint: "Everything, including staff accounts and the audit log" },
  { value: "manager", label: "Manager", hint: "Day-to-day work plus website content and settings" },
  {
    value: "service-advisor",
    label: "Service Advisor",
    hint: "Bookings, enquiries, customers, cars and service records",
  },
];

export const ROLE_LABELS = Object.fromEntries(STAFF_ROLES.map((role) => [role.value, role.label]));

/** Permission → plain words, in the order shown in the roles table. */
export const PERMISSION_LABELS = {
  "dashboard.view": "See the dashboard",
  "appointments.manage": "Manage bookings",
  "enquiries.manage": "Manage enquiries",
  "customers.manage": "Manage customers",
  "vehicles.manage": "Manage cars",
  "vehicles.transfer": "Transfer a car to another owner",
  "service-records.manage": "Manage service records",
  "service-records.edit-completed": "Edit completed service records",
  "service-records.cancel": "Cancel service records",
  "reviews.moderate": "Approve or hide reviews",
  "content.manage": "Edit website content",
  "settings.manage": "Change settings and holidays",
  "users.manage": "Manage staff accounts",
  "audit-logs.view": "See the audit log",
};

/** Audit event → plain words. Unknown events fall back to the raw name. */
export const AUDIT_EVENT_LABELS = {
  "appointment.booked": "Booking made",
  "appointment.confirmed": "Booking confirmed",
  "appointment.rescheduled": "Booking moved",
  "appointment.cancelled": "Booking cancelled",
  "appointment.checked_in": "Car checked in",
  "appointment.no_show": "Marked no-show",
  "appointment.expired": "Booking expired",
  "appointment.updated": "Booking edited",
  "profile.updated": "Profile changed",
  "profile.password_changed": "Password changed",
  "user.invited": "Staff invited",
  "user.updated": "Staff account changed",
  "user.deactivated": "Staff account deactivated",
  "user.activated": "Staff account reactivated",
  "settings.updated": "Settings changed",
  "holiday.created": "Holiday added",
  "holiday.deleted": "Holiday removed",
  "vehicle.created": "Car added",
  "vehicle.updated": "Car edited",
  "vehicle.archived": "Car archived",
  "vehicle.deleted": "Car removed",
};

export const auditEventLabel = (event) => AUDIT_EVENT_LABELS[event] ?? event;

/** "Never" / "25 Nov 2026, 6:12 PM" */
export function formatWhen(value) {
  if (!value) return "Never";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Dhaka",
  }).format(new Date(value));
}
