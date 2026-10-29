"use client";

import { useState } from "react";
import type { ResourceRequest, ReturnCondition, ReturnInput } from "@/types/request";

const CONDITIONS: { value: ReturnCondition; label: string }[] = [
  { value: "good", label: "Good" },
  { value: "fair", label: "Fair" },
  { value: "damaged", label: "Damaged" },
];

const control =
  "w-full rounded-md border border-gray-400 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-950";

interface Props {
  request: ResourceRequest;
  onReturn: (input: ReturnInput) => Promise<void>;
}

// Team Lead returns an approved resource. Shown only when a return is possible.
export default function ReturnResource({ request: r, onReturn }: Props) {
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState(String(r.quantity));
  const [condition, setCondition] = useState<ReturnCondition>("good");
  const [remarks, setRemarks] = useState("");
  const [qtyError, setQtyError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (r.status !== "approved" || r.resourceReturn) return null;

  async function submit() {
    const n = Number(quantity);
    if (!quantity.trim() || !Number.isInteger(n) || n < 1 || n > r.quantity) {
      setQtyError(`Enter a whole number from 1 to ${r.quantity}.`);
      return;
    }
    setQtyError(null);
    setError(null);
    setBusy(true);
    try {
      await onReturn({ quantityReturned: n, condition, remarks });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to submit the return. Please try again.");
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="rounded-md border border-gray-400 px-4 py-2 text-sm hover:bg-gray-50"
      >
        Return resource
      </button>
    );
  }

  return (
    <div className="space-y-4 rounded-md border border-gray-200 p-5">
      <p className="text-sm font-medium">Return resource</p>

      <div>
        <label htmlFor="return-qty" className="mb-1 block text-sm text-gray-600">
          Quantity returned (of {r.quantity})
        </label>
        <input
          id="return-qty"
          type="number"
          min={1}
          max={r.quantity}
          step={1}
          value={quantity}
          onChange={(e) => {
            setQuantity(e.target.value);
            setQtyError(null);
          }}
          aria-invalid={!!qtyError}
          className={control}
        />
        {qtyError && <p className="mt-1 text-xs text-red-600">{qtyError}</p>}
      </div>

      <div>
        <label htmlFor="return-condition" className="mb-1 block text-sm text-gray-600">
          Condition
        </label>
        <select
          id="return-condition"
          value={condition}
          onChange={(e) => setCondition(e.target.value as ReturnCondition)}
          className={control}
        >
          {CONDITIONS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="return-remarks" className="mb-1 block text-sm text-gray-600">
          Remarks (optional)
        </label>
        <textarea
          id="return-remarks"
          rows={2}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          className={control}
        />
      </div>

      {error && (
        <p role="alert" className="rounded-md bg-red-50 p-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex gap-2">
        <button
          onClick={submit}
          disabled={busy}
          className="rounded-md bg-teal-950 px-4 py-2 text-sm text-white hover:bg-teal-900 disabled:opacity-50"
        >
          {busy ? "Submitting..." : "Submit return"}
        </button>
        <button
          onClick={() => setOpen(false)}
          disabled={busy}
          className="px-4 py-2 text-sm text-gray-600 hover:text-black"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
