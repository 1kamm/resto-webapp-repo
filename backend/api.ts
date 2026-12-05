import type { VercelRequest, VercelResponse } from "@vercel/node";

export class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function handleApi(
  request: VercelRequest,
  response: VercelResponse,
  handler: () => Promise<void>
): Promise<void> {
  try {
    await handler();
  } catch (error) {
    if (error instanceof ApiError) {
      response.status(error.statusCode).json({ message: error.message });
      return;
    }
    console.error("API request failed", error);
    response.status(500).json({ message: "Internal server error" });
  }
}

export function requireMethod(
  request: VercelRequest,
  response: VercelResponse,
  methods: string[]
): void {
  if (!methods.includes(request.method ?? "")) {
    response.setHeader("Allow", methods.join(", "));
    throw new ApiError(405, "Method not allowed");
  }
}

export function throwIfDatabaseError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export function throwIfRpcError(error: { message: string } | null): void {
  if (!error) return;
  const expectedFailures: Record<string, number> = {
    "Table is not available": 409,
    "Table has an active order": 409,
    "Table not found": 404,
    "Order not found": 404,
    "Invalid order status transition": 409,
    "Order can only be cancelled before it is served": 409,
    "Only served orders can be paid": 409,
    "Menu item is unavailable": 409,
    "Waiter account is not active": 403,
    "Cashier account is not active": 403,
    "Only admins or waiters can cancel orders": 403,
    "Waiters can only cancel their own orders": 403,
    "Cancellation reason is required": 400,
    "Cancellation reason must be 500 characters or fewer": 400,
    "Invalid payment method": 400
  };
  const statusCode = expectedFailures[error.message];
  if (statusCode) throw new ApiError(statusCode, error.message);
  throw new Error(error.message);
}
