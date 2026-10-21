import { prisma } from "../config/prisma.js";

class UserRepository {
  /**
   * Create a new user record
   *
   * @param {Object} data
   * @param {string} data.username
   * @param {string} data.mobile
   * @param {string} data.email
   * @param {string} data.firstName
   * @param {string} data.lastName
   * @param {string} data.passwordHash
   * @param {string} [data.role='USER']
   * @returns {Promise<Object>} Created user
   */
  async create({
    username,
    mobile,
    email,
    firstName,
    lastName,
    passwordHash,
    role = "USER",
  }) {
    return prisma.user.create({
      data: {
        username,
        mobile,
        email,
        firstName,
        lastName,
        passwordHash,
        role,
      },
      select: {
        id: true,
        username: true,
        mobile: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  /**
   * Find user by primary key ID
   *
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  async findById(id) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        mobile: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        permissions: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  /**
   * Find user by ID including password hash
   *
   * @param {number} id
   * @returns {Promise<Object|null>}
   */
  async findByIdWithPassword(id) {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  /**
   * Find user by username
   *
   * @param {string} username
   * @returns {Promise<Object|null>}
   */
  async findByUsername(username) {
    return prisma.user.findUnique({
      where: { username },
    });
  }

  /**
   * Find user by mobile number
   *
   * @param {string} mobile
   * @returns {Promise<Object|null>}
   */
  async findByMobile(mobile) {
    return prisma.user.findUnique({
      where: { mobile },
    });
  }

  /**
   * Find user by email
   *
   * @param {string} email
   * @returns {Promise<Object|null>}
   */
  async findByEmail(email) {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  /**
   * Find user by identifier (matches username OR mobile)
   *
   * @param {string} identifier - Username or mobile
   * @returns {Promise<Object|null>}
   */
  async findByIdentifier(identifier) {
    return prisma.user.findFirst({
      where: {
        OR: [{ username: identifier }, { mobile: identifier }],
      },
    });
  }

  /**
   * Find first super admin account
   *
   * @returns {Promise<Object|null>}
   */
  async findSuperAdmin() {
    return prisma.user.findFirst({
      where: { role: "SUPER_ADMIN" },
    });
  }

  /**
   * Update user password hash
   *
   * @param {number} id
   * @param {string} passwordHash
   * @returns {Promise<Object>}
   */
  async updatePassword(id, passwordHash) {
    return prisma.user.update({
      where: { id },
      data: { passwordHash },
    });
  }
}

export const userRepository = new UserRepository();
