import { clerkMiddleware } from "@clerk/nextjs/server";

// Demo views stay open so judges can enter without an account; Clerk sign-in is optional on /login.
export default clerkMiddleware({ signInUrl: "/login" });

export const config = {
  matcher: ["/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|mp4|pdf)).*)"],
};
