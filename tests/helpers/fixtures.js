// ── Valid registration data ─────────────────────────────────

export const validUser = {
  username: "test_user",
  mobile: "09123456789",
  email: "test@university.ac.ir",
  firstName: "علیرضا",
  lastName: "علیزاده",
  password: "Password@123",
};

export const validUser2 = {
  username: "second_user",
  mobile: "09198765432",
  email: "second@university.ac.ir",
  firstName: "محمد",
  lastName: "احمدی",
  password: "SecurePass@456",
};

// ── Mock user object as returned by repository ──────────────

export const mockDbUser = {
  id: 1,
  username: "test_user",
  mobile: "09123456789",
  email: "test@university.ac.ir",
  firstName: "علیرضا",
  lastName: "علیزاده",
  passwordHash: "$2b$10$hashedpasswordexamplehere1234567890abcdef",
  role: null,
  subgroups: [],
  permissions: null,
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

export const mockCreatedUser = {
  id: 1,
  username: "test_user",
  mobile: "09123456789",
  email: "test@university.ac.ir",
  firstName: "علیرضا",
  lastName: "علیزاده",
  role: null,
  subgroups: [],
  permissions: null,
  isActive: true,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

export const mockAssignedUser = {
  ...mockDbUser,
  role: "USER",
  subgroups: [
    {
      id: 1,
      name: "Computer Engineering",
      slug: "computer-engineering",
      canViewAllCategories: false,
      isActive: true,
    },
  ],
};

export const mockDeactivatedUser = {
  ...mockDbUser,
  isActive: false,
};
