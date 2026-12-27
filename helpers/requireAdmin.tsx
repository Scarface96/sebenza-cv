import { getServerUserSession } from "./getServerUserSession";
import { NotAuthenticatedError } from "./getSetServerSession";

/**
 * Server-only. Returns the signed-in admin or throws an Error carrying an
 * HTTP `status` (401 not signed in, 403 not the owner).
 */
export async function requireAdmin(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    if (user.role !== "admin") {
      throw Object.assign(new Error("Only the business owner can do this."), { status: 403 });
    }
    return user;
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      throw Object.assign(new Error("Please log in."), { status: 401 });
    }
    throw error;
  }
}