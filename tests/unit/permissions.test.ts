import { describe, expect, it } from "vitest";
import { hasAnyRole, hasRole, type CurrentUser } from "@/lib/auth/session";

function buildUser(overrides: Partial<CurrentUser> = {}): CurrentUser {
  return {
    id: "00000000-0000-0000-0000-000000000000",
    email: "officer@example.test",
    fullName: "Test Officer",
    roles: ["departmental_gro"],
    mandalId: null,
    gramPanchayatId: null,
    departmentId: null,
    isActive: true,
    ...overrides,
  };
}

describe("hasRole", () => {
  it("returns true when the active user holds the role", () => {
    expect(hasRole(buildUser({ roles: ["mpdo"] }), "mpdo")).toBe(true);
  });

  it("returns false when the user does not hold the role", () => {
    expect(hasRole(buildUser({ roles: ["mpdo"] }), "reviewer")).toBe(false);
  });

  it("returns false for an inactive officer even if the role is present", () => {
    expect(hasRole(buildUser({ roles: ["mpdo"], isActive: false }), "mpdo")).toBe(false);
  });

  it("returns false when there is no signed-in user", () => {
    expect(hasRole(null, "mpdo")).toBe(false);
  });

  it("supports an officer holding more than one role", () => {
    const user = buildUser({ roles: ["departmental_gro", "reviewer"] });
    expect(hasRole(user, "departmental_gro")).toBe(true);
    expect(hasRole(user, "reviewer")).toBe(true);
    expect(hasRole(user, "mpdo")).toBe(false);
  });
});

describe("hasAnyRole", () => {
  it("returns true if the user holds at least one of the listed roles", () => {
    const user = buildUser({ roles: ["panchayat_secretary"] });
    expect(hasAnyRole(user, ["mpdo", "panchayat_secretary"])).toBe(true);
  });

  it("returns false if the user holds none of the listed roles", () => {
    const user = buildUser({ roles: ["panchayat_secretary"] });
    expect(hasAnyRole(user, ["mpdo", "reviewer"])).toBe(false);
  });
});
