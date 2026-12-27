import { accessPolicy } from "../../../src/policies/access.policy.js";

describe("accessPolicy.getCategoryVisibilityFilter", () => {
  test("returns PUBLIC_ONLY for null/undefined user (guest)", () => {
    expect(accessPolicy.getCategoryVisibilityFilter(null)).toEqual({
      mode: "PUBLIC_ONLY",
    });
    expect(accessPolicy.getCategoryVisibilityFilter(undefined)).toEqual({
      mode: "PUBLIC_ONLY",
    });
  });

  test("returns PUBLIC_ONLY for user with role: null (pending)", () => {
    expect(
      accessPolicy.getCategoryVisibilityFilter({
        id: 1,
        role: null,
        subgroups: [{ id: 10, canViewAllCategories: true, isActive: true }],
      }),
    ).toEqual({ mode: "PUBLIC_ONLY" });
  });

  test("returns ALL for ADMIN", () => {
    expect(
      accessPolicy.getCategoryVisibilityFilter({ id: 1, role: "ADMIN" }),
    ).toEqual({ mode: "ALL" });
  });

  test("returns ALL for SUPER_ADMIN", () => {
    expect(
      accessPolicy.getCategoryVisibilityFilter({ id: 1, role: "SUPER_ADMIN" }),
    ).toEqual({ mode: "ALL" });
  });

  test("returns ALL for USER with an active subgroup that has canViewAllCategories: true", () => {
    expect(
      accessPolicy.getCategoryVisibilityFilter({
        id: 2,
        role: "USER",
        subgroups: [
          { id: 10, canViewAllCategories: false, isActive: true },
          { id: 11, canViewAllCategories: true, isActive: true },
        ],
      }),
    ).toEqual({ mode: "ALL" });
  });

  test("ignores inactive subgroups when checking canViewAllCategories and subgroupIds", () => {
    expect(
      accessPolicy.getCategoryVisibilityFilter({
        id: 2,
        role: "USER",
        subgroups: [
          { id: 10, canViewAllCategories: false, isActive: true },
          { id: 11, canViewAllCategories: true, isActive: false },
        ],
      }),
    ).toEqual({ mode: "SCOPED", subgroupIds: [10] });
  });

  test("returns SCOPED with empty subgroupIds for USER with no active subgroups", () => {
    expect(
      accessPolicy.getCategoryVisibilityFilter({
        id: 3,
        role: "USER",
        subgroups: [],
      }),
    ).toEqual({ mode: "SCOPED", subgroupIds: [] });
  });

  test("returns SCOPED with active subgroupIds for USER with restricted subgroups", () => {
    expect(
      accessPolicy.getCategoryVisibilityFilter({
        id: 4,
        role: "USER",
        subgroups: [
          { id: 5, canViewAllCategories: false, isActive: true },
          { id: 8, canViewAllCategories: false, isActive: true },
        ],
      }),
    ).toEqual({ mode: "SCOPED", subgroupIds: [5, 8] });
  });
});
