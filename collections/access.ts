import type { Access } from "payload";

export const isStaffUser = (user: { role?: string | null } | null | undefined): boolean =>
  Boolean(user && (user.role === "admin" || user.role === "editor"));

export const isStaff: Access = ({ req: { user } }) => isStaffUser(user);

export const isAdmin: Access = ({ req: { user } }) => user?.role === "admin";

export const isLoggedIn: Access = ({ req: { user } }) => Boolean(user);

export const publicRead: Access = () => true;

export const isOwnerOrStaff: Access = ({ req: { user } }) => {
  if (!user) return false;
  if (isStaffUser(user)) return true;
  return { user: { equals: user.id } };
};
