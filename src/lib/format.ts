const angka = new Intl.NumberFormat("id-ID");

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/** Rp 25.000 */
export function formatRupiah(value: number): string {
  const n = Number.isFinite(value) ? Math.round(value) : 0;
  return `Rp ${angka.format(n)}`;
}

/** "Kamis, 10 Desember 2026" dari "2026-12-10" */
export function formatTanggal(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${HARI[dt.getUTCDay()]}, ${d} ${BULAN[m - 1]} ${y}`;
}

/** "10 Des 2026" */
export function formatTanggalSingkat(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${d} ${BULAN[m - 1].slice(0, 3)} ${y}`;
}

/** Tanggal hari ini di zona Asia/Jakarta, format YYYY-MM-DD. */
export function todayWib(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const ambil = (tipe: string) => parts.find((p) => p.type === tipe)?.value ?? "00";
  return `${ambil("year")}-${ambil("month")}-${ambil("day")}`;
}

/** "20:24" waktu WIB. */
export function formatJam(timestamp: string | Date): string {
  const dt = typeof timestamp === "string" ? new Date(timestamp) : timestamp;
  if (Number.isNaN(dt.getTime())) return "--:--";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(dt);
}

/** Nomor antrean tampil 3 digit: 1 -> "001". */
export function formatAntrean(nomor: number): string {
  return String(Math.max(0, Math.trunc(nomor))).padStart(3, "0");
}
