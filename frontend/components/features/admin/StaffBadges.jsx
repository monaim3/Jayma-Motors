import { Badge } from "@/components/ui/Badge";

/** Staff account state as a badge: Active / Invitation sent / Deactivated. */
export function AccountBadge({ user }) {
  if (user.status !== "active") return <Badge tone="neutral">Deactivated</Badge>;
  if (user.invitation_pending) return <Badge tone="warning">Invitation sent</Badge>;
  return <Badge tone="success">Active</Badge>;
}
