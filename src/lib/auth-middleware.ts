import { createMiddleware } from "@tanstack/react-start";
import { getAuthUserFromCookie } from "./auth.server";
import { getMongoDb } from "./mongo.server";

export const requireMongoAuth = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const session = getAuthUserFromCookie();
  if (!session) {
    throw new Error("Unauthorized: Please sign in.");
  }
  const db = await getMongoDb();
  return next({
    context: {
      db,
      userId: session.userId,
      role: session.role,
    },
  });
});
