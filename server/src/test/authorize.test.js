import { describe, expect, it, vi } from "vitest";
import { requireOwnership, requireRoles } from "../middleware/authorize.js";

describe("authorization middleware", () => {
  it("denies a student who does not own a private resource", async () => {
    const next = vi.fn();
    const middleware = requireOwnership({
      loadResource: async () => ({ owner: "different-user" }),
    });

    await middleware({ user: { id: "student-user", roles: ["student"] } }, {}, next);

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: "FORBIDDEN" }),
    );
  });

  it("allows the owner and exposes the loaded resource to later handlers", async () => {
    const next = vi.fn();
    const requestObject = { user: { id: "student-user", roles: ["student"] } };
    const resource = { owner: "student-user" };
    const middleware = requireOwnership({ loadResource: async () => resource });

    await middleware(requestObject, {}, next);

    expect(next).toHaveBeenCalledWith();
    expect(requestObject.resource).toBe(resource);
  });

  it("enforces explicit roles", () => {
    const next = vi.fn();
    requireRoles("admin")(
      { user: { id: "student-user", roles: ["student"] } },
      {},
      next,
    );

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: "FORBIDDEN" }),
    );
  });
});
