import { describe, expect, it } from "vitest";
import { isActiveOrder, isCancellableOrder } from "./orderStatus";

describe("isActiveOrder", () => {
  it("excludes completed and cancelled orders", () => {
    expect(isActiveOrder("PAID")).toBe(false);
    expect(isActiveOrder("CANCELLED")).toBe(false);
  });

  describe("isCancellableOrder", () => {
    it("allows cancellation before an order is served", () => {
      expect(isCancellableOrder("PENDING")).toBe(true);
      expect(isCancellableOrder("IN_PROGRESS")).toBe(true);
      expect(isCancellableOrder("READY")).toBe(true);
    });

    it("prevents cancellation after service or payment", () => {
      expect(isCancellableOrder("SERVED")).toBe(false);
      expect(isCancellableOrder("PAID")).toBe(false);
      expect(isCancellableOrder("CANCELLED")).toBe(false);
    });
  });

  it("includes orders that are still in the service flow", () => {
    expect(isActiveOrder("PENDING")).toBe(true);
    expect(isActiveOrder("IN_PROGRESS")).toBe(true);
    expect(isActiveOrder("READY")).toBe(true);
    expect(isActiveOrder("SERVED")).toBe(true);
  });
});
