export class AccessPolicy {
  /**
   * Determine category visibility scope for a given user (or guest when null).
   *
   * @param {Object|null} user
   * @returns {{ mode: 'PUBLIC_ONLY'|'ALL'|'SCOPED', subgroupIds?: number[] }}
   */
  getCategoryVisibilityFilter(user) {
    if (!user || user.role === null || user.role === undefined) {
      return { mode: "PUBLIC_ONLY" };
    }

    if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") {
      return { mode: "ALL" };
    }

    if (user.role === "USER") {
      const activeSubgroups = (user.subgroups || []).filter(
        (s) => s.isActive !== false,
      );

      if (activeSubgroups.some((s) => s.canViewAllCategories === true)) {
        return { mode: "ALL" };
      }

      return {
        mode: "SCOPED",
        subgroupIds: activeSubgroups.map((s) => s.id),
      };
    }

    return { mode: "PUBLIC_ONLY" };
  }
}

export const accessPolicy = new AccessPolicy();
