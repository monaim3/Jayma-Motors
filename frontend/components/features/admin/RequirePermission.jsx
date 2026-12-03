import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { getCurrentUser } from "@/lib/api/session";

/**
 * Server component: renders `children` only when the signed-in staff member has
 * `permission`; otherwise a clear "no access" message instead of an error page
 * (e.g. a Manager opening /admin/users from a bookmark). The API checks too.
 */
export async function RequirePermission({ permission, fallback, children }) {
  const user = await getCurrentUser("/admin/login");

  if (!user.permissions?.includes(permission)) {
    // `fallback={null}` hides extra parts of a page; the first one shows the message.
    if (fallback !== undefined) return fallback;
    return (
      <Card>
        <EmptyState
          icon={ShieldX}
          title="You don't have access to this page"
          description="Ask a Super Admin if you need it."
          action={
            <Button href="/admin" variant="outline" size="sm">
              Back to the dashboard
            </Button>
          }
        />
      </Card>
    );
  }

  return children;
}
