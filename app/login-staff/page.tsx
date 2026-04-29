import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { hasValidStaffSession } from "@/lib/staff-auth";
import { loginStaff } from "./actions";

export const metadata: Metadata = {
  title: "Login Staff · Neón Sur",
  description: "Acceso privado para dueños y administración.",
};

type PageProps = {
  searchParams?: Promise<{ error?: string }>;
};

export default async function LoginStaffPage({ searchParams }: PageProps) {
  if (await hasValidStaffSession()) {
    redirect("/staff");
  }

  const sp = await (searchParams ?? Promise.resolve({ error: undefined }));
  const showError = sp.error === "1";

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="t-deco-bg pointer-events-none absolute inset-0" aria-hidden />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:48px_48px]"
        aria-hidden
      />

      <section className="relative z-10 mx-auto flex min-h-screen max-w-md items-center px-4 py-12 sm:px-6">
        <div className="animate-theme-border t-surface t-border-primary t-glow w-full rounded-3xl border p-6 backdrop-blur-xl sm:p-7">
          <p className="t-text-primary font-[family-name:var(--font-space-grotesk)] text-xs font-semibold uppercase tracking-[0.35em]">
            Staff access
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-space-grotesk)] text-3xl font-semibold tracking-tight" style={{ color: "var(--t-fg)" }}>
            Login privado
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Ingresá la contraseña de staff para abrir el dashboard.
          </p>

          {showError ? (
            <p className="mt-4 rounded-xl border border-rose-500/45 bg-rose-950/45 px-3 py-2 text-sm text-rose-200">
              Contraseña inválida.
            </p>
          ) : null}

          <form action={loginStaff} className="mt-6 space-y-4">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-zinc-300">
                Contraseña
              </span>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full rounded-xl border px-3 py-2.5 outline-none transition focus:ring-2"
              style={{
                borderColor: "var(--t-primary-border)",
                background: "rgba(0,0,0,0.35)",
                color: "var(--t-fg)",
                boxShadow: "0 0 24px -6px var(--t-primary-glow)",
              }}
              placeholder="••••••••"
            />
          </label>
          <button
            type="submit"
            className="t-btn-gradient w-full rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:brightness-110"
          >
              Ingresar al panel
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
