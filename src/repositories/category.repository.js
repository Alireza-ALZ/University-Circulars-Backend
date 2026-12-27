import { prisma } from "../config/prisma.js";

/**
 * Format a Prisma category record into the public API representation.
 *
 * @param {Object|null} category
 * @returns {Object|null}
 */
export const formatCategory = (category) => {
  if (!category) return null;

  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description ?? null,
    isPublic: category.isPublic,
    circularCount: category._count?.circulars ?? 0,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
  };
};

class CategoryRepository {
  /**
   * Build Prisma where clause from an access-policy visibility filter.
   *
   * @param {{ mode: string, subgroupIds?: number[] }} visibilityFilter
   * @returns {Object}
   */
  #buildVisibilityWhere(visibilityFilter) {
    const mode = visibilityFilter?.mode;

    if (mode === "ALL") {
      return {};
    }

    if (mode === "SCOPED") {
      const subgroupIds = visibilityFilter?.subgroupIds || [];
      if (subgroupIds.length > 0) {
        return {
          OR: [
            { isPublic: true },
            {
              subgroupAccess: {
                some: {
                  subgroupId: { in: subgroupIds },
                },
              },
            },
          ],
        };
      }
      return { isPublic: true };
    }

    return { isPublic: true };
  }

  /**
   * Find all categories matching the given visibility filter.
   *
   * @param {{ mode: string, subgroupIds?: number[] }} visibilityFilter
   * @returns {Promise<Object[]>}
   */
  async findAll(visibilityFilter) {
    const where = this.#buildVisibilityWhere(visibilityFilter);

    const categories = await prisma.category.findMany({
      where,
      orderBy: { name: "asc" },
      include: {
        _count: {
          select: { circulars: true },
        },
      },
    });

    return categories.map(formatCategory);
  }

  /**
   * Find a category by primary key ID.
   *
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  async findById(id) {
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        _count: {
          select: { circulars: true },
        },
      },
    });

    return formatCategory(category);
  }

  /**
   * Find a category by exact name.
   *
   * @param {string} name
   * @returns {Promise<Object|null>}
   */
  async findByName(name) {
    return prisma.category.findUnique({
      where: { name },
    });
  }

  /**
   * Find a category by exact slug.
   *
   * @param {string} slug
   * @returns {Promise<Object|null>}
   */
  async findBySlug(slug) {
    return prisma.category.findUnique({
      where: { slug },
    });
  }

  /**
   * Find a conflicting category by name or slug, optionally excluding an ID.
   *
   * @param {Object} params
   * @param {string} [params.name]
   * @param {string} [params.slug]
   * @param {number} [params.excludeId]
   * @returns {Promise<Object|null>}
   */
  async findConflicting({ name, slug, excludeId }) {
    const orConditions = [];
    if (name !== undefined) {
      orConditions.push({ name });
    }
    if (slug !== undefined) {
      orConditions.push({ slug });
    }

    if (orConditions.length === 0) {
      return null;
    }

    return prisma.category.findFirst({
      where: {
        OR: orConditions,
        ...(excludeId !== undefined ? { id: { not: excludeId } } : {}),
      },
    });
  }

  /**
   * Create a new category.
   *
   * @param {Object} data
   * @param {string} data.name
   * @param {string} data.slug
   * @param {string|null} [data.description]
   * @param {boolean} [data.isPublic=false]
   * @returns {Promise<Object>}
   */
  async create({ name, slug, description = null, isPublic = false }) {
    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description,
        isPublic,
      },
      include: {
        _count: {
          select: { circulars: true },
        },
      },
    });

    return formatCategory(category);
  }

  /**
   * Update an existing category by ID.
   *
   * @param {number} id
   * @param {Object} data
   * @returns {Promise<Object>}
   */
  async update(id, data) {
    const category = await prisma.category.update({
      where: { id },
      data,
      include: {
        _count: {
          select: { circulars: true },
        },
      },
    });

    return formatCategory(category);
  }

  /**
   * Delete a category by ID.
   *
   * @param {number} id
   * @returns {Promise<Object>}
   */
  async delete(id) {
    return prisma.category.delete({
      where: { id },
    });
  }
}

export const categoryRepository = new CategoryRepository();
