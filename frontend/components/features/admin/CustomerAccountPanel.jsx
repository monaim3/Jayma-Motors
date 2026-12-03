"use client";

import { Link2, UserCheck, UserX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { api, ensureCsrfCookie } from "@/lib/api/browser-client";
import { formatWhen } from "@/lib/staff";

/**
 * Online account part of a customer: login on/off for an account; for a
 * walk-in, the online accounts sharing their phone or email, which staff can
 * join after checking with the customer (Step 3 §4.4).
 */
export function CustomerAccountPanel({ customer }) {
  const router = useRouter();
  const [busy, setBusy] = useState(null);
  const [matches, setMatches] = useState(null);
  const { account } = customer;

  useEffect(() => {
    if (customer.has_account) return;
    let cancelled = false;
    api
      .get(`/admin/customers/${customer.id}/possible-matches`)
      .then(({ data }) => !cancelled && setMatches(data.data))
      .catch(() => !cancelled && setMatches([]));
    return () => {
      cancelled = true;
    };
  }, [customer.id, customer.has_account]);

  const call = async (kind, request, success) => {
    setBusy(kind);
    try {
      await ensureCsrfCookie();
      await request();
      toast.success(success);
      router.refresh();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(null);
    }
  };

  if (account) {
    const active = account.status === "active";
    return (
      <div className="space-y-3 text-sm">
        <dl className="space-y-2">
          <div>
            <dt className="text-xs font-medium text-zinc-500">Login email</dt>
            <dd className="flex flex-wrap items-center gap-2 break-all text-ink-950">
              {account.email}
              {account.email_verified ? (
                <Badge tone="success">Verified</Badge>
              ) : (
                <Badge tone="warning">Not verified</Badge>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-zinc-500">Last login</dt>
            <dd className="text-ink-950">{formatWhen(account.last_login_at)}</dd>
          </div>
        </dl>
        {active ? (
          <Button
            size="sm"
            variant="outline"
            loading={busy === "status"}
            onClick={() =>
              window.confirm(`Turn off ${customer.name}'s login? Their records stay; they're signed out now.`) &&
              call("status", () => api.post(`/admin/customers/${customer.id}/deactivate`), "Login turned off")
            }
          >
            {busy !== "status" && <UserX aria-hidden="true" />}
            Turn off login
          </Button>
        ) : (
          <div className="space-y-2">
            <p className="rounded-control bg-zinc-100 px-3 py-2 text-zinc-600">Login is turned off.</p>
            <Button
              size="sm"
              loading={busy === "status"}
              onClick={() =>
                call("status", () => api.post(`/admin/customers/${customer.id}/activate`), "Login turned on")
              }
            >
              {busy !== "status" && <UserCheck aria-hidden="true" />}
              Turn login back on
            </Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-3 text-sm">
      <p className="text-zinc-600">Walk-in customer — no online account yet.</p>
      {matches === null ? (
        <p className="text-zinc-400">Checking for matching accounts…</p>
      ) : matches.length === 0 ? (
        <p className="text-zinc-500">No online account with this phone or email.</p>
      ) : (
        <div className="space-y-2">
          <p className="font-medium text-ink-950">Possible matching account</p>
          {matches.map((match) => (
            <div key={match.id} className="space-y-2 rounded-control border border-warning-500/40 bg-warning-50 p-3">
              <p>
                <span className="font-medium text-ink-950">{match.name}</span>
                <span className="block text-xs text-zinc-600">
                  {match.phone_display} · {match.account?.email}
                </span>
              </p>
              {match.account?.email_verified ? (
                <Button
                  size="sm"
                  loading={busy === match.id}
                  onClick={() =>
                    window.confirm(
                      `Join ${match.name}'s online account to this record? Call the customer first to confirm it's them. Their cars and bookings move here.`,
                    ) &&
                    call(
                      match.id,
                      () => api.post(`/admin/customers/${customer.id}/link-account`, { user_id: match.account.id }),
                      "Records joined",
                    )
                  }
                >
                  {busy !== match.id && <Link2 aria-hidden="true" />}
                  Join to this record
                </Button>
              ) : (
                <p className="text-xs text-warning-700">
                  They must verify their email before the records can be joined.
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
