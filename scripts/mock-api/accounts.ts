/**
 * Accounts of the fake Supabase Auth. They exist only in the mock API: they are
 * not real credentials and open nothing else.
 */
export const ADMIN_ACCOUNT = {
  id: "00000000-0000-4000-8000-0000000000a1",
  email: "admin@example.test",
  password: "mock-admin-password",
} as const;

/** A valid account that is not the administrator: the API answers 403. */
export const OTHER_ACCOUNT = {
  id: "00000000-0000-4000-8000-0000000000a2",
  email: "visitor@example.test",
  password: "mock-visitor-password",
} as const;

export const ACCOUNTS = [ADMIN_ACCOUNT, OTHER_ACCOUNT] as const;

export const PUBLISHABLE_KEY = "sb_publishable_mock_not_a_real_key";
