import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("ry123456", 10);

  // Idempotent upsert (aman dijalankan di produksi tanpa menghapus data yang ada)
  const karyawanSeed = [
    {
      username: "owner",
      nama_karyawan: "Muhammad Royhan",
      peran_akses: "Owner",
      no_telp: "0895-2990-5271",
    },
    {
      username: "admin",
      nama_karyawan: "M. Abdul Mu'ti Andriansyah",
      peran_akses: "Admin",
      no_telp: "0812-8800-1122",
    },
    {
      username: "marketing",
      nama_karyawan: "Ozi & Rohim",
      peran_akses: "Marketing",
      no_telp: "0813-7700-3344",
    },
    {
      username: "kepala_gudang",
      nama_karyawan: "Sofian Hadi (Tosen)",
      peran_akses: "Kepala Gudang",
      no_telp: "0815-6600-5566",
    },
    {
      username: "gudang",
      nama_karyawan: "M. Abdun Nadzif",
      peran_akses: "Staf Packing",
      no_telp: "0816-5500-7788",
    },
    {
      username: "kurir",
      nama_karyawan: "Maco (Tim Pengantaran)",
      peran_akses: "Kurir",
      no_telp: "0817-4400-9900",
    },
  ];

  for (const k of karyawanSeed) {
    await prisma.karyawan.upsert({
      where: { username: k.username },
      update: {},
      create: { ...k, password_hash: passwordHash, status_aktif: true },
    });
  }

  const pemasokSeed = [
    {
      username: "pemasok",
      nama_pemasok: "Bapak Indra (Kebun Lembang)",
      kategori_pemasok: "Utama",
      alamat_pemasok: "Jl. Raya Lembang No. 45, Kab. Bandung Barat, Jawa Barat",
      no_telp: "0812-2100-4500",
    },
    {
      username: "pemasok_cadangan",
      nama_pemasok: "Bapak Tunggal (Kebun Cisarua)",
      kategori_pemasok: "Cadangan",
      alamat_pemasok: "Cisarua, Lembang, Kab. Bandung Barat, Jawa Barat",
      no_telp: "0813-2200-8800",
    },
  ];

  for (const p of pemasokSeed) {
    await prisma.pemasok.upsert({
      where: { username: p.username },
      update: {},
      create: { ...p, password_hash: passwordHash },
    });
  }

  const pelangganSeed = [
    {
      username: "pelanggan",
      nama_institusi: "Dapur Hijau Kemang",
      nama_kontak: "Sari Wulandari",
      kategori: "Resto",
      alamat_pengiriman:
        "Jl. Kemang Raya No. 27, Bangka, Mampang Prapatan, Jakarta Selatan 12730",
      no_telp: "0812-3456-7810",
      no_virtual_account: "8801001027001",
      limit_kredit: 10000000,
      saldo_piutang_aktif: 6000000,
    },
    {
      username: "donsburger",
      nama_institusi: "Don's Burger (Pabrik)",
      nama_kontak: "Bagus Santoso",
      kategori: "Industri",
      alamat_pengiriman: "Kawasan Industri Pulogadung Blok J-12, Jakarta Timur",
      no_telp: "0811-9000-4411",
      no_virtual_account: "8801001027002",
      limit_kredit: 20000000,
      saldo_piutang_aktif: 14500000,
    },
    {
      username: "bistro",
      nama_institusi: "Bistro Senayan",
      nama_kontak: "Rina Kartika",
      kategori: "Resto",
      alamat_pengiriman: "Jl. Asia Afrika No. 8, Gelora, Tanah Abang, Jakarta Pusat",
      no_telp: "0812-7788-2211",
      no_virtual_account: "8801001027003",
      limit_kredit: 13000000,
      saldo_piutang_aktif: 11800000,
    },
    {
      username: "kantin",
      nama_institusi: "Kantin Menteng",
      nama_kontak: "Galih Pratama",
      kategori: "Retail",
      alamat_pengiriman: "Jl. HOS. Cokroaminoto No. 54, Menteng, Jakarta Pusat",
      no_telp: "0813-9900-1133",
      no_virtual_account: "8801001027004",
      limit_kredit: 10000000,
      saldo_piutang_aktif: 3250000,
    },
  ];

  for (const c of pelangganSeed) {
    await prisma.pelanggan.upsert({
      where: { username: c.username },
      update: {},
      create: { ...c, password_hash: passwordHash },
    });
  }

  const lettuce = await prisma.barang.upsert({
    where: { kode_qr_barcode: "RY-LET-001" },
    update: {},
    create: {
      kode_qr_barcode: "RY-LET-001",
      nama_sayuran: "Selada keriting",
      deskripsi:
        "Selada keriting segar Lembang grade A, siap konsumsi dapur & burger.",
      harga_jual_kg: 25000,
      harga_beli_kg: 17000,
      stok_sistem_kg: 80.0,
      stok_rusak_kg: 4.5,
      satuan: "kg",
    },
  });

  const kyuri = await prisma.barang.upsert({
    where: { kode_qr_barcode: "RY-KYU-002" },
    update: {},
    create: {
      kode_qr_barcode: "RY-KYU-002",
      nama_sayuran: "Kyuri",
      deskripsi: "Mentimun Jepang (Kyuri) renyah panen Lembang.",
      harga_jual_kg: 18000,
      harga_beli_kg: 12000,
      stok_sistem_kg: 65.0,
      stok_rusak_kg: 2.0,
      satuan: "kg",
    },
  });

  const existingOrders = await prisma.pesananPenjualan.count();
  if (existingOrders === 0) {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const plus2Days = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

    const indra = await prisma.pemasok.findUnique({ where: { username: "pemasok" } });
    const dapurHijau = await prisma.pelanggan.findUnique({ where: { username: "pelanggan" } });
    const donsBurger = await prisma.pelanggan.findUnique({ where: { username: "donsburger" } });
    const kurir = await prisma.karyawan.findUnique({ where: { username: "kurir" } });
    const stafGudang = await prisma.karyawan.findUnique({ where: { username: "gudang" } });

    if (indra && dapurHijau && donsBurger && kurir && stafGudang) {
      await prisma.pengadaanPasokan.create({
        data: {
          id_po: "PO-261113-004",
          id_pemasok: indra.id_pemasok,
          id_barang: lettuce.id_barang,
          qty_pesan_kg: 100,
          harga_beli_kg: 17000,
          tgl_pesan: yesterday,
          tgl_estimasi_tiba: now,
          status_po: "Dalam Pengiriman",
          catatan: "Pengiriman rutin 2 hari sekali dari Lembang.",
        },
      });

      const pen1 = await prisma.penerimaanPasokan.create({
        data: {
          id_po: "PO-261113-004",
          id_pemasok: indra.id_pemasok,
          id_barang: lettuce.id_barang,
          tgl_terima: twoDaysAgo,
          qty_aktual_scan: 98.0,
          qty_retur_rusak: 4.5,
          qty_layak: 93.5,
          total_tagihan_beli: 93.5 * 17000,
          petugas_nama: stafGudang.nama_karyawan,
          catatan_inspeksi: "4,5 kg daun luar memar saat angkut.",
        },
      });

      await prisma.stokLot.createMany({
        data: [
          {
            kode_lot: "S-261110-01",
            id_barang: lettuce.id_barang,
            id_penerimaan: pen1.id_penerimaan,
            tgl_panen: twoDaysAgo,
            tgl_masuk: twoDaysAgo,
            tgl_batas_layak: tomorrow,
            qty_awal_kg: 50.0,
            qty_sisa_kg: 30.0,
            status_lot: "Menipis",
          },
          {
            kode_lot: "S-261111-02",
            id_barang: lettuce.id_barang,
            id_penerimaan: pen1.id_penerimaan,
            tgl_panen: yesterday,
            tgl_masuk: yesterday,
            tgl_batas_layak: plus2Days,
            qty_awal_kg: 50.0,
            qty_sisa_kg: 50.0,
            status_lot: "Tersedia",
          },
          {
            kode_lot: "K-261111-01",
            id_barang: kyuri.id_barang,
            tgl_panen: yesterday,
            tgl_masuk: yesterday,
            tgl_batas_layak: plus2Days,
            qty_awal_kg: 65.0,
            qty_sisa_kg: 65.0,
            status_lot: "Tersedia",
          },
        ],
      });

      await prisma.pesananPenjualan.create({
        data: {
          id_pesanan: "RY-261112-018",
          id_pelanggan: dapurHijau.id_pelanggan,
          id_kurir: kurir.id_karyawan,
          dibuat_oleh: "Pelanggan",
          tgl_pesan: now,
          total_qty_kg: 55.0,
          total_tagihan_jual: 1270000,
          metode_bayar: "Nota Gantung",
          status_sistem: "Packing FIFO",
          details: {
            create: [
              {
                id_barang: lettuce.id_barang,
                qty_order: 40.0,
                harga_satuan_saat_pesan: 25000,
                subtotal: 1000000,
              },
              {
                id_barang: kyuri.id_barang,
                qty_order: 15.0,
                harga_satuan_saat_pesan: 18000,
                subtotal: 270000,
              },
            ],
          },
        },
      });
    }
  }

  console.log("Seed RY Lettuce (idempotent) selesai!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
