import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CustomerForm } from "@/components/features/admin/CustomerForm";
import { RequirePermission } from "@/components/features/admin/RequirePermission";
import { Card, CardBody } from "@/components/ui/Card";

export const metadata = {
  title: "New customer",
};

/** Staff: add a walk-in / phone customer without an online account (POST /admin/customers). */
export default function AdminNewCustomerPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <Link
        href="/admin/customers"
        className="inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-ink-950"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        All customers
      </Link>
      <div>
        <h1 className="text-2xl font-bold">New customer</h1>
        <p className="mt-1 text-sm text-zinc-500">
          For someone without an online account. If they sign up later with the same email, the records join
          automatically once they verify it.
        </p>
      </div>
      <Card>
        <CardBody>
          <Suspense fallback={null}>
            <RequirePermission permission="customers.manage">
              <CustomerForm />
            </RequirePermission>
          </Suspense>
        </CardBody>
      </Card>
    </div>
  );
}
