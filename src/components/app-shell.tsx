"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "./session-provider";

const NAV = [
  { href: "/", label: "Pesanan Baru", pendek: "Pesanan", ikon: "plus" },
  { href: "/pesanan", label: "Pesanan Aktif", pendek: "Aktif", ikon: "timer" },
  { href: "/riwayat", label: "Riwayat", pendek: "Riwayat", ikon: "clock" },
  { href: "/rekap", label: "Rekap Harian", pendek: "Rekap", ikon: "chart" },
  { href: "/menu", label: "Kelola Menu", pendek: "Menu", ikon: "menu" },
  { href: "/pengaturan", label: "Pengaturan Akun", pendek: "Akun", ikon: "settings" },
];

function NavIcon({ name }: { name: (typeof NAV)[number]["ikon"] }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 1.8,
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" {...common}>
      {name === "plus" && (
        <>
          <path d="M5 7.5h14l-1 12H6l-1-12Z" />
          <path d="M9 7.5V6a3 3 0 0 1 6 0v1.5M12 11v5m-2.5-2.5h5" />
        </>
      )}
      {name === "timer" && (
        <>
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2.5 1.5M9 2h6m-3 0v3m5 2 1.5-1.5" />
        </>
      )}
      {name === "clock" && (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
        </>
      )}
      {name === "chart" && (
        <>
          <path d="M4 19V5m0 14h16" />
          <path d="m7 15 4-4 3 2 5-6" />
        </>
      )}
      {name === "menu" && (
        <>
          <path d="M5 4.5h14v15H5z" />
          <path d="M8 8h8M8 12h8m-8 4h5" />
        </>
      )}
      {name === "settings" && (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7l2.8-2.8.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1Z" />
        </>
      )}
    </svg>
  );
}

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
    <div className="min-h-dvh pb-24 lg:pb-0">
      {backend.mode === "demo" && (
        <div className="demo-banner">
          <p className="mx-auto max-w-6xl px-4 py-1.5 text-[11px] text-ink/80">
            Mode demo — data tersimpan di browser ini. Isi <code className="font-medium">.env.local</code>{" "}
            lalu jalankan skrip Supabase untuk memakai database sungguhan.
          </p>
        </div>
      )}

      <header className="app-header sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4">
          <Link href="/" className="min-w-0">
            <span className="micro block leading-none">Bakmi · Pemesanan</span>
            <span className="block truncate font-display text-lg font-semibold leading-tight tracking-tight">
              Bakmie Ligan
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="ml-3 hidden items-center gap-1 lg:flex xl:ml-6"
          >
            {menu.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`app-nav-link ${aktif(item.href) ? "app-nav-link-active" : ""}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <Link href="/pengaturan" className="hidden text-right sm:block">
              <p className="text-sm leading-tight text-ink">{user?.nama}</p>
              <p className="micro leading-tight">{user?.role === "admin" ? "Admin" : "Kasir"}</p>
            </Link>
            <button type="button" onClick={keluar} className="btn btn-sm" aria-label="Keluar">
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <nav
        aria-label="Navigasi mobile"
        className="mobile-nav fixed inset-x-0 bottom-0 z-40 lg:hidden"
      >
        <div className="mx-auto flex min-h-16 max-w-6xl">
          {menu.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={aktif(item.href) ? "page" : undefined}
              className={`mobile-nav-item ${
                aktif(item.href) ? "mobile-nav-item-active" : ""
              }`}
            >
              <span className="mobile-nav-icon">
                <NavIcon name={item.ikon} />
              </span>
              {item.pendek}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
