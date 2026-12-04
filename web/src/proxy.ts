import { clerkMiddleware } from "@clerk/nextjs/server";

// The insured portal and adjuster console need a Clerk sign-in; everything else stays public.
export default clerkMiddleware(
  async (auth, req) => {
    if (/^\/(insured|adjuster)(\/|$)/.test(req.nextUrl.pathname)) await auth.protect();
  },
  { signInUrl: "/login" },
);

export const config = {
  matcher: ["/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|mp4|pdf)).*)"],
};
