import type { RekapHarian } from "./rekap";
import {
  formatAntrean,
  formatJam,
  formatRupiah,
  formatTanggal,
} from "./format";
import {
  BAYAR_LABEL,
  METODE_LABEL,
  STATUS_LABEL,
  TIPE_LABEL,
  type Order,
} from "./types";

const MARGIN_X = 14;
const PAGE_WIDTH = 210;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const FOOTER_Y = 285;
const BROWN = [139, 94, 60] as const;
const DARK = [56, 38, 27] as const;
const MUTED = [130, 111, 94] as const;
const LIGHT = [245, 238, 228] as const;

type PdfDocument = import("jspdf").jsPDF;

function teksKanan(doc: PdfDocument, teks: string, x: number, y: number) {
  doc.text(teks, x, y, { align: "right" });
}

function potongTeks(doc: PdfDocument, teks: string, lebar: number) {
  return doc.splitTextToSize(teks, lebar)[0] ?? "";
}

function kepalaHalaman(doc: PdfDocument, tanggal: string) {
  doc.setFillColor(...BROWN);
  doc.rect(0, 0, PAGE_WIDTH, 7, "F");

  doc.setFillColor(...LIGHT);
  doc.circle(25, 18, 7, "F");
  doc.setTextColor(...BROWN);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("BL", 25, 20, { align: "center" });

  doc.setTextColor(...DARK);
  doc.setFontSize(18);
  doc.text("BAKMIE LIGAN", 36, 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  doc.text("Aplikasi Pemesanan dan Rekap Harian", 36, 23);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...DARK);
  teksKanan(doc, "LAPORAN REKAP HARIAN", 196, 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED);
  teksKanan(doc, formatTanggal(tanggal), 196, 22);

  doc.setDrawColor(...BROWN);
  doc.setLineWidth(0.6);
  doc.line(MARGIN_X, 29, PAGE_WIDTH - MARGIN_X, 29);
}

function kakiHalaman(doc: PdfDocument, tanggal: string) {
  const jumlahHalaman = doc.getNumberOfPages();
  const dibuat = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  for (let halaman = 1; halaman <= jumlahHalaman; halaman += 1) {
    doc.setPage(halaman);
    doc.setDrawColor(210, 197, 183);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X, FOOTER_Y - 5, PAGE_WIDTH - MARGIN_X, FOOTER_Y - 5);
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text("Dokumen dibuat otomatis oleh aplikasi Bakmie Ligan", MARGIN_X, FOOTER_Y);
    doc.text(`Dicetak ${dibuat} WIB`, MARGIN_X, FOOTER_Y + 4);
    teksKanan(doc, `Halaman ${halaman} dari ${jumlahHalaman}`, PAGE_WIDTH - MARGIN_X, FOOTER_Y);
    teksKanan(doc, `Rekap ${tanggal}`, PAGE_WIDTH - MARGIN_X, FOOTER_Y + 4);
  }
}

function judulBagian(doc: PdfDocument, judul: string, y: number) {
  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text(judul, MARGIN_X, y);
  doc.setDrawColor(210, 197, 183);
  doc.setLineWidth(0.25);
  doc.line(MARGIN_X, y + 2, PAGE_WIDTH - MARGIN_X, y + 2);
}

function ringkasan(doc: PdfDocument, rekap: RekapHarian, y: number) {
  const kartu = [
    ["Pesanan", String(rekap.jumlahPesanan)],
    ["Item terjual", String(rekap.totalItem)],
    ["Omzet lunas", formatRupiah(rekap.omzet)],
    ["Belum dibayar", formatRupiah(rekap.belumBayar)],
  ];
  const lebar = (CONTENT_WIDTH - 9) / 4;

  kartu.forEach(([label, nilai], index) => {
    const x = MARGIN_X + index * (lebar + 3);
    doc.setFillColor(255, 251, 246);
    doc.setDrawColor(221, 210, 199);
    doc.roundedRect(x, y, lebar, 22, 2, 2, "FD");
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.text(label, x + 4, y + 7);
    doc.setTextColor(...DARK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(index > 1 ? 8 : 11);
    doc.text(nilai, x + 4, y + 16);
  });
}

function rincianMetode(doc: PdfDocument, rekap: RekapHarian, y: number) {
  const lebar = 88;
  doc.setFillColor(255, 251, 246);
  doc.setDrawColor(221, 210, 199);
  doc.roundedRect(MARGIN_X, y, lebar, 43, 2, 2, "FD");
  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("Rincian metode bayar", MARGIN_X + 4, y + 7);

  const metode = [
    ["Tunai", rekap.perMetode.tunai],
    ["QRIS", rekap.perMetode.qris],
    ["Transfer", rekap.perMetode.transfer],
    ["Total lunas", rekap.omzet],
  ] as const;

  metode.forEach(([label, nilai], index) => {
    const rowY = y + 14 + index * 7;
    doc.setFont("helvetica", index === 3 ? "bold" : "normal");
    doc.setFontSize(8);
    doc.setTextColor(...DARK);
    doc.text(label, MARGIN_X + 4, rowY);
    teksKanan(doc, formatRupiah(nilai), MARGIN_X + lebar - 4, rowY);
  });
}

function menuTerlaris(doc: PdfDocument, rekap: RekapHarian, y: number) {
  const x = MARGIN_X + 91;
  const lebar = CONTENT_WIDTH - 91;
  doc.setFillColor(255, 251, 246);
  doc.setDrawColor(221, 210, 199);
  doc.roundedRect(x, y, lebar, 43, 2, 2, "FD");
  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("5 Menu terlaris", x + 4, y + 7);

  if (rekap.terlaris.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...MUTED);
    doc.setFontSize(8);
    doc.text("Belum ada item terjual.", x + 4, y + 15);
    return;
  }

  rekap.terlaris.forEach((item, index) => {
    const rowY = y + 14 + index * 6;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...DARK);
    doc.setFontSize(7);
    doc.text(`${index + 1}. ${item.nama}`, x + 4, rowY);
    teksKanan(doc, `${item.jumlah} porsi`, x + lebar - 4, rowY);
  });
}

function kepalaTabel(doc: PdfDocument, y: number) {
  doc.setFillColor(...BROWN);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, 9, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);

  const kolom = [
    [MARGIN_X + 2, "No"],
    [MARGIN_X + 12, "Antrean"],
    [MARGIN_X + 28, "Waktu"],
    [MARGIN_X + 43, "Pelanggan"],
    [MARGIN_X + 87, "Tipe"],
    [MARGIN_X + 111, "Status"],
    [MARGIN_X + 136, "Pembayaran"],
    [PAGE_WIDTH - MARGIN_X - 2, "Total"],
  ] as const;

  kolom.forEach(([x, label], index) => {
    if (index === kolom.length - 1) teksKanan(doc, label, x, y + 6);
    else doc.text(label, x, y + 6);
  });
}

function barisPesanan(doc: PdfDocument, order: Order, nomor: number, y: number) {
  const statusBayar =
    order.status_bayar === "lunas"
      ? `${BAYAR_LABEL.lunas} (${order.metode_bayar ? METODE_LABEL[order.metode_bayar] : "-"})`
      : BAYAR_LABEL.belum_bayar;
  const nama = order.nama_pelanggan || "-";
  const baris = [
    [MARGIN_X + 2, String(nomor)],
    [MARGIN_X + 12, `#${formatAntrean(order.nomor_antrean)}`],
    [MARGIN_X + 28, formatJam(order.dibuat_pada)],
    [MARGIN_X + 43, nama],
    [MARGIN_X + 87, TIPE_LABEL[order.tipe]],
    [MARGIN_X + 111, STATUS_LABEL[order.status]],
    [MARGIN_X + 136, statusBayar],
    [PAGE_WIDTH - MARGIN_X - 2, formatRupiah(order.total)],
  ] as const;

  doc.setFillColor(nomor % 2 === 0 ? 250 : 255, nomor % 2 === 0 ? 247 : 255, 255);
  doc.rect(MARGIN_X, y, CONTENT_WIDTH, 10, "F");
  doc.setTextColor(...DARK);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);

  const lebarKolom = [0, 0, 0, 40, 20, 21, 56, 0];
  baris.forEach(([x, teks], index) => {
    const teksTampil = lebarKolom[index]
      ? potongTeks(doc, teks, lebarKolom[index])
      : teks;
    if (index === baris.length - 1) teksKanan(doc, teks, x, y + 6);
    else doc.text(teksTampil, x, y + 6);
  });
  doc.setDrawColor(230, 220, 210);
  doc.setLineWidth(0.15);
  doc.line(MARGIN_X, y + 10, PAGE_WIDTH - MARGIN_X, y + 10);
}

export async function unduhPdfRekap(
  tanggal: string,
  orders: Order[],
  rekap: RekapHarian,
) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  doc.setProperties({
    title: `Laporan Rekap Harian Bakmie Ligan - ${tanggal}`,
    subject: "Laporan rekap harian pesanan",
    author: "Bakmie Ligan",
  });

  kepalaHalaman(doc, tanggal);
  let y = 38;
  judulBagian(doc, "Ringkasan", y);
  ringkasan(doc, rekap, y + 5);
  y += 33;
  rincianMetode(doc, rekap, y);
  menuTerlaris(doc, rekap, y);
  y += 49;

  judulBagian(doc, "Detail pesanan", y);
  y += 5;
  kepalaTabel(doc, y);
  y += 9;

  if (orders.length === 0) {
    doc.setFillColor(255, 251, 246);
    doc.setDrawColor(221, 210, 199);
    doc.rect(MARGIN_X, y, CONTENT_WIDTH, 18, "FD");
    doc.setTextColor(...MUTED);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Belum ada pesanan pada tanggal ini.", PAGE_WIDTH / 2, y + 11, {
      align: "center",
    });
  } else {
    orders.forEach((order, index) => {
      if (y + 10 > FOOTER_Y - 10) {
        doc.addPage();
        kepalaHalaman(doc, tanggal);
        y = 38;
        judulBagian(doc, "Detail pesanan (lanjutan)", y);
        y += 5;
        kepalaTabel(doc, y);
        y += 9;
      }
      barisPesanan(doc, order, index + 1, y);
      y += 10;
    });
  }

  kakiHalaman(doc, tanggal);
  await doc.save(`rekap-bakmie-ligan-${tanggal}.pdf`, { returnPromise: true });
}
