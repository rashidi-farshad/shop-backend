import { describe, expect, it, vi } from "vitest";
import requireAdmin from "../src/middlewares/requireAdmin.js";
import requireSameOrigin from "../src/middlewares/requireSameOrigin.js";

const response = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn() });

describe("security middleware", () => {
  it("rejects requests without an authenticated user from admin routes", () => {
    const next = vi.fn();
    requireAdmin({}, response(), next);
    expect(next.mock.calls[0][0].statusCode).toBe(401);
  });

  it("rejects authenticated non-admin users from admin routes", () => {
    const next = vi.fn();
    requireAdmin({ user: { id: 1, role: "customer" } }, response(), next);
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  it("allows admins through", () => {
    const next = vi.fn();
    requireAdmin({ user: { id: 1, role: "admin" } }, response(), next);
    expect(next).toHaveBeenCalledWith();
  });

  it("rejects a cross-origin cookie request", () => {
    const next = vi.fn();
    requireSameOrigin({ get: () => "https://attacker.example" }, response(), next);
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  it("allows same-origin and non-browser requests without Origin", () => {
    const sameOriginNext = vi.fn();
    requireSameOrigin({ get: () => "http://localhost:3000" }, response(), sameOriginNext);
    expect(sameOriginNext).toHaveBeenCalledWith();

    const noOriginNext = vi.fn();
    requireSameOrigin({ get: () => undefined }, response(), noOriginNext);
    expect(noOriginNext).toHaveBeenCalledWith();
  });
});
