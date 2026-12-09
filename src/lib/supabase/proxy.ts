import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Refresh the Supabase session for incoming requests.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const authHeaders = new Headers();

  // Create a fresh Supabase client for this request.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },

        setAll(cookiesToSet, headers) {
          // Update cookies on the incoming request.
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          const previousCookies = response.cookies.getAll();
          response = NextResponse.next({ request });
          previousCookies.forEach(cookie => response.cookies.set(cookie));
          Object.entries(headers).forEach(([key, value]) => authHeaders.set(key, value));

          // Update cookies on the browser response.
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  // Verify the user claims and refresh tokens when needed.
  const { data } = await supabase.auth.getClaims();

  // Auth cookies and personalized pages must never be reused by a shared CDN.
  authHeaders.forEach((value, key) => response.headers.set(key, value));
  if (data?.claims) {
    response.headers.set("Cache-Control", "private, no-store");
  }

  return response;
}
