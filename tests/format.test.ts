import { describe, expect, it } from "vitest";
import {
  formatAntrean,
  formatJam,
  formatRupiah,
  formatTanggal,
  todayWib,
} from "@/lib/format";

describe("format", () => {
  it("format rupiah memakai titik ribuan", () => {
    expect(formatRupiah(25000)).toBe("Rp 25.000");
    expect(formatRupiah(1500)).toBe("Rp 1.500");
    expect(formatRupiah(0)).toBe("Rp 0");
  });

  it("rupiah aman untuk nilai tidak wajar", () => {
    expect(formatRupiah(Number.NaN)).toBe("Rp 0");
  });

  it("format tanggal bahasa Indonesia", () => {
    expect(formatTanggal("2026-12-10")).toBe("Kamis, 10 Desember 2026");
    expect(formatTanggal("2026-01-01")).toBe("Kamis, 1 Januari 2026");
  });

  it("nomor antrean tiga digit", () => {
    expect(formatAntrean(1)).toBe("001");
    expect(formatAntrean(27)).toBe("027");
    expect(formatAntrean(1234)).toBe("1234");
  });

  it("tanggal hari ini mengikuti WIB", () => {
    const pagi = new Date("2026-12-09T18:30:00.000Z"); // 01:30 WIB 10 Des
    expect(todayWib(pagi)).toBe("2026-12-10");
    const malam = new Date("2026-12-10T16:59:00.000Z"); // 23:59 WIB 10 Des
    expect(todayWib(malam)).toBe("2026-12-10");
    const lewat = new Date("2026-12-10T17:01:00.000Z"); // 00:01 WIB 11 Des
    expect(todayWib(lewat)).toBe("2026-12-11");
  });

  it("format jam WIB", () => {
    expect(formatJam("2026-12-10T04:05:00.000Z")).toBe("11.05");
  });
});
