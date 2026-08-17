import { createFileRoute, Link } from "@tanstack/react-router";
import { GROK_PROVIDERS, authEnabled, signIn } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/login")({ component: Login });

function Login() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background px-6 text-foreground">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-7 shadow-panel">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted">Sunstone</p>
        <h1 className="mt-2 font-display text-3xl tracking-[-0.03em]">Sign in</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Optional. Guests can wander the maze without an account.
        </p>
        <div className="mt-6 space-y-2">
          {authEnabled ? (
            GROK_PROVIDERS.map((p) => (
              <Button
                key={p.providerId}
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => signIn(p.providerId, { callbackURL: "/" })}
              >
                Continue with {p.label}
              </Button>
            ))
          ) : (
            <p className="text-sm text-muted">Sign-in is disabled.</p>
          )}
        </div>
        <Link
          to="/"
          className="mt-6 inline-block text-sm font-medium text-muted transition-colors hover:text-foreground"
        >
          Back to the maze
        </Link>
      </div>
    </main>
  );
}
