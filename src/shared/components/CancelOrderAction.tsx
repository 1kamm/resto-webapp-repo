import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { cancelOrder } from "../api/restaurantApi";
import type { OrderStatus } from "../types/domain";
import { getRequestErrorMessage } from "../utils/requestError";
import { isCancellableOrder } from "../utils/orderStatus";

export function CancelOrderAction({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const mutation = useMutation({
    mutationFn: () => cancelOrder(orderId, reason.trim()),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["orders"] }),
        queryClient.invalidateQueries({ queryKey: ["tables"] })
      ]);
      setReason("");
      setIsOpen(false);
      toast.success("Order cancelled.");
    },
    onError: (error: unknown) =>
      toast.error(`Failed to cancel order: ${getRequestErrorMessage(error)}`)
  });

  if (!isCancellableOrder(status)) return null;

  function submitCancellation(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reason.trim()) return;
    mutation.mutate();
  }

  return (
    <div className="mt-3">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="min-h-10 rounded-lg border border-red-200 px-3 text-sm font-medium text-red-700 hover:bg-red-50"
        >
          Cancel order
        </button>
      ) : (
        <form className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-3" onSubmit={submitCancellation}>
          <label className="block text-sm font-medium text-slate-800">
            Reason for cancellation
            <textarea
              required
              maxLength={500}
              rows={2}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={mutation.isPending || !reason.trim()}
              className="min-h-10 rounded-lg bg-red-600 px-3 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {mutation.isPending ? "Cancelling..." : "Confirm cancellation"}
            </button>
            <button
              type="button"
              disabled={mutation.isPending}
              onClick={() => {
                setIsOpen(false);
                setReason("");
              }}
              className="min-h-10 rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-white"
            >
              Keep order
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
