/**
 * Normalize a user record by flattening active subgroup assignments
 * and stripping sensitive/internal fields (such as passwordHash).
 *
 * @param {Object|null} user
 * @returns {Object|null}
 */
export function formatUser(user) {
  if (!user) {
    return null;
  }

  const { subgroupAssignments, passwordHash, ...rest } = user;
  const subgroups = Array.isArray(subgroupAssignments)
    ? subgroupAssignments
        .map((assignment) => assignment?.subgroup)
        .filter((subgroup) => subgroup && subgroup.isActive)
    : Array.isArray(rest.subgroups)
      ? rest.subgroups
      : [];

  return {
    ...rest,
    subgroups,
  };
}
