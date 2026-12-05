import { describe, expect, it } from "vitest";
import { isActiveOrder } from "./orderStatus";

describe("isActiveOrder", () => {
  it("excludes completed and cancelled orders", () => {
    expect(isActiveOrder("PAID")).toBe(false);
    expect(isActiveOrder("CANCELLED")).toBe(false);
  });

  it("includes orders that are still in the service flow", () => {
    expect(isActiveOrder("PENDING")).toBe(true);
    expect(isActiveOrder("IN_PROGRESS")).toBe(true);
    expect(isActiveOrder("READY")).toBe(true);
    expect(isActiveOrder("SERVED")).toBe(true);
  });
});
