"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "./session-provider";

const NAV = [
  { href: "/", label: "Pesanan Baru", pendek: "Pesanan" },
  { href: "/pesanan", label: "Pesanan Aktif", pendek: "Aktif" },
  { href: "/riwayat", label: "Riwayat", pendek: "Riwayat" },
  { href: "/rekap", label: "Rekap Harian", pendek: "Rekap" },
  { href: "/menu", label: "Kelola Menu", pendek: "Menu" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, backend, signOut } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const menu = NAV;
  const aktif = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  async function keluar() {
    await signOut();
    router.replace("/login");
  }

  return (
    <div className="min-h-dvh pb-20 lg:pb-0">
      {backend.mode === "demo" && (
        <div className="border-b border-line bg-accentSoft/60">
          <p className="mx-auto max-w-6xl px-4 py-1.5 text-[11px] text-ink/80">
            Mode demo — data tersimpan di browser ini. Isi <code className="font-medium">.env.local</code>{" "}
            lalu jalankan skrip Supabase untuk memakai database sungguhan.
          </p>
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
          <Link href="/" className="min-w-0">
            <span className="micro block leading-none">Bakmi · Pemesanan</span>
            <span className="block truncate font-display text-lg font-semibold leading-tight tracking-tight">
              Bakmie Ligan
            </span>
          </Link>

          <nav className="ml-6 hidden items-center gap-6 lg:flex">
            {menu.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`border-b-2 pb-1 text-sm transition-colors ${
                  aktif(item.href)
                    ? "border-accent text-ink"
                    : "border-transparent text-muted hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm leading-tight text-ink">{user?.nama}</p>
              <p className="micro leading-tight">{user?.role === "admin" ? "Admin" : "Kasir"}</p>
            </div>
            <button type="button" onClick={keluar} className="btn btn-sm" aria-label="Keluar">
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl">
          {menu.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] ${
                aktif(item.href) ? "text-accent" : "text-muted"
              }`}
            >
              <span
                className={`h-1 w-6 rounded-full ${aktif(item.href) ? "bg-accent" : "bg-transparent"}`}
              />
              {item.pendek}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
