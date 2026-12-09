import { NextRequest, NextResponse } from "next/server";
import { safeNext } from "@/lib/auth/safe-next";
import { recoveryCookie } from "@/lib/auth/recovery";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");

  function redirectTo(path: string) {
    // Relative redirects preserve the public browser origin behind a reverse proxy.
    return new NextResponse(null, {
      status: 303,
      headers: {
        Location: path,
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  }

  if (tokenHash && (type === "email" || type === "recovery")) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (!error && data.session) {
      if (type === "email") {
        return redirectTo(safeNext(searchParams.get("next")));
      }

      const claims = await supabase.auth.getClaims(data.session.access_token);
      const sessionId = claims.data?.claims.session_id;
      if (!claims.error && sessionId) {
        const response = redirectTo("/reset-password");
        response.cookies.set(recoveryCookie, sessionId, {
          httpOnly: true,
          secure: request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https",
          sameSite: "lax",
          path: "/",
          maxAge: 15 * 60,
        });
        return response;
      }
    }
  }

  return redirectTo(type === "recovery"
    ? "/forgot-password?error=recovery_failed"
    : "/login?error=confirmation_failed");
}
