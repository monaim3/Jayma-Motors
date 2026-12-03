"use client";

import { ArrowRightLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { api, ensureCsrfCookie } from "@/lib/api/browser-client";

/**
 * Move a car to another customer (POST /admin/vehicles/{id}/transfer,
 * Manager / Super Admin). Find the new owner by name, phone or email.
 */
export function VehicleTransfer({ vehicle }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [results, setResults] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const search = async (event) => {
    event.preventDefault();
    if (term.trim().length < 2) return;
    try {
      const { data } = await api.get("/admin/customers", { params: { "filter[search]": term.trim(), per_page: 8 } });
      setResults(data.data.filter((customer) => customer.id !== vehicle.customer?.id));
    } catch (error) {
      toast.error(error.message);
    }
  };

  const transfer = async () => {
    setBusy(true);
    try {
      await ensureCsrfCookie();
      await api.post(`/admin/vehicles/${vehicle.id}/transfer`, { customer_id: chosen.id, note: note || null });
      toast.success(`Car moved to ${chosen.name}`, { description: "Service history stays with the car." });
      setOpen(false);
      setChosen(null);
      setResults(null);
      setTerm("");
      router.refresh();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        <ArrowRightLeft aria-hidden="true" />
        Transfer to another owner
      </Button>
    );
  }

  return (
    <div className="space-y-3 rounded-control bg-zinc-50 p-3 text-sm">
      <form onSubmit={search} className="flex gap-2">
        <Input
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="New owner: name, phone or email"
          aria-label="Find the new owner"
          autoFocus
        />
        <Button type="submit" size="sm" variant="secondary" aria-label="Search">
          <Search aria-hidden="true" />
        </Button>
      </form>

      {results && results.length === 0 && (
        <p className="text-zinc-500">No customer found. Add them on the Customers page first.</p>
      )}
      {results && results.length > 0 && (
        <ul className="space-y-1">
          {results.map((customer) => (
            <li key={customer.id}>
              <label className="flex cursor-pointer items-center gap-2 rounded-control border border-zinc-200 bg-white px-3 py-2 has-checked:border-brand-600 has-checked:bg-brand-50">
                <input
                  type="radio"
                  name="new-owner"
                  checked={chosen?.id === customer.id}
                  onChange={() => setChosen(customer)}
                  className="accent-brand-600"
                />
                <span>
                  <span className="block font-medium text-ink-950">{customer.name}</span>
                  <span className="block text-xs text-zinc-500">{customer.phone_display}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}

      {chosen && (
        <Input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength={255}
          placeholder="Note (optional), e.g. Sold to new owner"
          aria-label="Note"
        />
      )}

      <div className="flex gap-2">
        <Button size="sm" disabled={!chosen} loading={busy} onClick={transfer}>
          Move car{chosen ? ` to ${chosen.name}` : ""}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
