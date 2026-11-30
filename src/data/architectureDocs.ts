export interface SitemapItem {
  portal: string;
  route: string;
  title: string;
  accessRoles: string;
  purpose: string;
}

export const SITEMAP_ITEMS: SitemapItem[] = [
  {
    portal: 'Publik & Akses',
    route: '/masuk',
    title: 'Login / Registrasi Demo & Pemilih Peran',
    accessRoles: 'Publik (Demo)',
    purpose: 'Autentikasi demo berbasis peran dengan persetujuan privasi awal & disclaimer non-produksi.',
  },
  {
    portal: 'Publik & Legal',
    route: '/privasi-persetujuan',
    title: 'Kebijakan Privasi (UU PDP) & Manajemen Consent',
    accessRoles: 'Semua Peran',
    purpose: 'Transparansi pemrosesan data medis/ekonomi, izin WA opt-in, & pernyataan pra-produksi.',
  },
  {
    portal: 'Portal Peserta',
    route: '/peserta/dashboard',
    title: 'Dashboard Program 120 Hari & Progres Klinis',
    accessRoles: 'PESERTA (Hanya Data Sendiri)',
    purpose: 'Progres hari 1–120, ringkasan HbA1c, jadwal kontrol terdekat, status pengajuan.',
  },
  {
    portal: 'Portal Peserta',
    route: '/peserta/asesmen',
    title: 'Formulir Asesmen Multi-Step (Autosave) & Berkas Demo',
    accessRoles: 'PESERTA (Hanya Data Sendiri)',
    purpose: '5 langkah pengisian data klinis, sosial-ekonomi, unggah berkas demo, & simpan otomatis.',
  },
  {
    portal: 'Portal Peserta',
    route: '/peserta/buku-kontrol',
    title: 'Jadwal Buku Kontrol 120 Hari',
    accessRoles: 'PESERTA (Hanya Data Sendiri)',
    purpose: 'Daftar sesi konsultasi, edukasi gizi, cek lab, & catatan gula darah puasa/2PP.',
  },
  {
    portal: 'Portal Peserta',
    route: '/peserta/tagihan',
    title: 'Tagihan Kontribusi & Kredit Konsultasi',
    accessRoles: 'PESERTA (Hanya Data Sendiri)',
    purpose: 'Rincian kontribusi 20% Bulan 1–4 & kredit konsultasi 1x tanpa double charge.',
  },
  {
    portal: 'Portal Peserta',
    route: '/peserta/donasi-alumni',
    title: 'Donasi Alumni Sukarela (Hanya Status COMPLETED)',
    accessRoles: 'PESERTA (COMPLETED Only)',
    purpose: 'Opt-in sukarela nominal >= Rp 100.000, frekuensi/tanggal fleksibel, tombol jeda/ubah/berhenti.',
  },
  {
    portal: 'Portal Admin / Asesor',
    route: '/asesor/antrean',
    title: 'Antrean Verifikasi Tahap 1 & Skor Transparan',
    accessRoles: 'ADMIN_ASESOR',
    purpose: 'Tinjau berkas demo, skor ekonomi transparan (non-otomatis), & keputusan Tahap 1.',
  },
  {
    portal: 'Portal Admin / Asesor',
    route: '/asesor/kontrol-wa',
    title: 'Pemantauan Buku Kontrol & Stub Pengingat WA Berizin',
    accessRoles: 'ADMIN_ASESOR',
    purpose: 'Konfirmasi kehadiran pendampingan & audit antrean WA hanya untuk peserta opt-in.',
  },
  {
    portal: 'Portal Pimpinan / Keuangan',
    route: '/keuangan/persetujuan',
    title: 'Persetujuan Subsidi Tahap 2 & Konfigurasi Paket',
    accessRoles: 'PIMPINAN_KEUANGAN',
    purpose: 'Keputusan manusia Tahap 2, ubah paket 4 bulan & rasio subsidi 80%/20%.',
  },
  {
    portal: 'Portal Pimpinan / Keuangan',
    route: '/keuangan/transaksi',
    title: 'Tabel Transaksi, Buku Donasi (VERIFIED) & Webhook Stub',
    accessRoles: 'PIMPINAN_KEUANGAN',
    purpose: 'Verifikasi pembayaran, simulasi webhook HMAC terverifikasi, audit buku donasi VERIFIED.',
  },
  {
    portal: 'Portal Donatur / CSR',
    route: '/csr/dashboard',
    title: 'CRM CSR, Pledge vs Received, Dana Terikat & Laporan Anonim',
    accessRoles: 'DONATUR_CSR (Zero PII)',
    purpose: 'Pemantauan komitmen CSR, realisasi VERIFIED, alokasi dana terikat, & KPI kohort anonim.',
  },
  {
    portal: 'Arsitektur & QA',
    route: '/arsitektur',
    title: 'Cetak Biru Sistem, Skema Firebase, Rules & Checklist QA',
    accessRoles: 'Semua Peran (Demo)',
    purpose: 'Dokumentasi teknis lengkap: wireframe, komponen, Firestore rules, workflow, & UAT.',
  },
];

export const WIREFRAME_BLUEPRINTS = [
  {
    role: 'Portal Peserta (Mobile-First)',
    layout: 'Top Bar Ringkas (52px) + Kartu Progres 120 Hari + Navigasi Bawah 5 Tab',
    blocks: [
      'Header: Logo SDI Care · Identitas Akun Demo · Status Offline/Install PWA',
      'Banner Status: Tahap Verifikasi / Hari Program (contoh: Hari 64 dari 120)',
      'Kartu Aksi Utama: Lanjutkan Draf Asesmen Autosave ATAU Jadwal Kontrol Terdekat',
      'Ringkasan Keuangan: Kontribusi 20% + Status 3 Syarat Kredit Konsultasi Bulan 1',
      'Blok Kondisional (Hanya jika COMPLETED): Ajakan Donasi Alumni Sukarela (>= Rp 100.000, Jeda/Ubah/Berhenti)',
    ],
  },
  {
    role: 'Portal Admin / Asesor',
    layout: 'Sidebar 260px + Filter Antrean + Panel Split Detail Asesmen & Skor',
    blocks: [
      'Ringkasan Antrean: Menunggu Tahap 1 · Perlu Revisi · Lolos Tahap 1 · Kehadiran Pending',
      'Tabel Pengajuan: Filter status & pencarian kode peserta',
      'Panel Transparansi Skor: Breakdown 5 faktor (0–100) + Peringatan Keputusan Non-Otomatis',
      'Pemeriksaan Berkas Demo & Konfirmasi Kehadiran Sesi Konsultasi Awal',
      'Log Stub WhatsApp Berizin: Menolak otomatis pengiriman jika optInVerified = false',
    ],
  },
  {
    role: 'Portal Pimpinan / Keuangan',
    layout: 'Sidebar 260px + 4 KPI Finansial + Tab Persetujuan, Paket, Transaksi & Buku Donasi',
    blocks: [
      'KPI Bar: Menunggu Tahap 2 · Dana Donasi VERIFIED · Donasi PENDING (Tidak Dihitung) · Total Subsidi',
      'Antrean Tahap 2: Hanya menampilkan pengajuan berstatus STAGE1_VERIFIED (cegah bypass)',
      'Panel Konfigurasi Paket: Edit nominal Bulan 1–4, % Subsidi, tarif Konsultasi Online/Offline',
      'Tabel Transaksi & Simulasi Webhook Terverifikasi (Idempotency Key + Signature Check)',
      'Buku Donasi Terpisah: Memisahkan tagihan kontribusi vs Donasi Alumni & CSR status VERIFIED',
    ],
  },
  {
    role: 'Portal Donatur / CSR (Zero PII)',
    layout: 'Sidebar 260px + Ringkasan Pledge vs Received + Alokasi Terikat + Laporan Anonim',
    blocks: [
      'Banner Privasi Ketat: Tidak menampilkan nama, nomor telepon, atau dokumen peserta',
      'Perbandingan Pledge vs Real Received (VERIFIED Only) per Mitra Korporasi',
      'CRM Mitra CSR: Pipeline Prospek -> Negosiasi -> Komitmen Aktif + jadwal tindak lanjut',
      'Alokasi Dana Terikat: Realisasi subsidi per kohort & sisa kuota penerima manfaat',
      'Contoh Laporan Dampak Anonim: ID Kohort, Rata-rata Penurunan HbA1c, Tingkat Kelulusan 120 Hari',
    ],
  },
];

export const REUSABLE_COMPONENTS_CATALOG = [
  {
    name: 'StatusLabel',
    path: 'src/components/ui/SharedUI.tsx',
    props: 'status: EnrollmentStatus | TransactionStatus | AlumniCommitmentStatus',
    description: 'Menampilkan status semantik dengan warna + teks eksplisit (tanpa pill dekoratif berlebihan, ramah buta warna).',
  },
  {
    name: 'RupiahText',
    path: 'src/components/ui/SharedUI.tsx',
    props: 'amount: number, emphasize?: boolean',
    description: 'Formatting mata uang IDR dengan IBM Plex Mono dan font-variant-numeric: tabular-nums untuk kesejajaran kolom.',
  },
  {
    name: 'MetricBlock',
    path: 'src/components/ui/SharedUI.tsx',
    props: 'label, value, subtext, tone',
    description: 'Blok metrik tunggal tanpa nested-card untuk KPI dashboard lintas 4 peran.',
  },
  {
    name: 'ConsultationCreditPanel',
    path: 'src/components/participant/ParticipantPortal.tsx',
    props: 'enrollment, packageConfig',
    description: 'Menampilkan 3 gerbang syarat kredit konsultasi (VERIFIED + Subsidi Disetujui + Hadir) dan kalkulasi sisa Bulan 1 anti-double-charge.',
  },
  {
    name: 'MultiStepAssessmentForm',
    path: 'src/components/participant/ParticipantPortal.tsx',
    props: 'draft, onSaveDraft, onSubmit',
    description: 'Formulir 5 langkah dengan autosave ke localStorage, validasi tiap langkah, dan unggah metadata berkas demo.',
  },
  {
    name: 'PWAInstallButton & OfflineIndicator',
    path: 'src/components/ui/SharedUI.tsx',
    props: 'usePWAInstall(), useOnlineStatus()',
    description: 'Tombol instalasi PWA dalam aplikasi (Android/Desktop prompt + panduan iOS Safari) serta indikator offline.',
  },
  {
    name: 'DemoDisclaimerBanner',
    path: 'src/components/ui/SharedUI.tsx',
    props: 'compact?: boolean',
    description: 'Peringatan jelas bahwa prototipe memakai dummy data dan belum berstatus production-ready sebelum uji keamanan & kepatuhan.',
  },
];

export const FIREBASE_SCHEMA_BLUEPRINT = `// ============================================================================
// ARSITEKTUR FIREBASE (RANCANGAN TARGET BACKEND AMAN — BELUM LIVE DI PROTOTIPE)
// ============================================================================

1. Firebase Authentication + Custom Claims (RBAC Server-Side via Admin SDK):
   - uid: string
   - customClaims: {
       role: "PESERTA" | "ADMIN_ASESOR" | "PIMPINAN_KEUANGAN" | "DONATUR_CSR",
       participantId?: string,   // Wajib ada jika role === "PESERTA"
       csrPartnerId?: string     // Wajib ada jika role === "DONATUR_CSR"
     }
   * Jangan pernah mempercayai role dari payload client / Firestore user doc yang bisa ditulis sendiri.

2. Koleksi Firestore & Relasi:
   /systemConfigs/{configId}
     - monthlyGrossFees: [5000000, 3000000, 2000000, 1000000]
     - subsidyPercent: 80, participantPercent: 20
     - onlineConsultationFee: 200000, offlineConsultationFee: 300000

   /participants/{participantId}                 // PII terisolasi ketat (owner + asesor/pimpinan only)
     - uid, participantCode, fullName, phone, city, consentRecord
     /documents/{docId}                          // Metadata berkas; binary di Cloud Storage private bucket

   /enrollments/{enrollmentId}
     - participantId, cohortId, status (EnrollmentStatus)
     - economicProfile, economicScoreSnapshot (hanya referensi, automatedDecisionAllowed: false)
     - verificationAudit: { stage1AssessorUid, stage1Passed, stage2ApproverUid, stage2Approved }
     - consultation: { mode, feeAmount, paymentStatus, attendanceConfirmed, creditLockKey }
     /controlBookEntries/{entryId}               // Jadwal & hasil kontrol 120 hari

   /invoices/{invoiceId}
     - enrollmentId, participantId, monthIndex (1..4)
     - grossFee, subsidyAmount, baseParticipantShare, consultationCreditApplied, netPayable
     - creditLockKey (unique idempotency guard anti double-charge)

   /transactions/{txId}                          // Immutable ledger; hanya Cloud Functions yang boleh write
     - category, status ("PENDING"|"VERIFIED"|"FAILED"|"REFUNDED"), amount
     - idempotencyKey, webhookEventId, verifiedAt

   /alumniCommitments/{participantId}            // Terpisah dari billing/subsidi!
     - status ("NOT_OPTED_IN"|"ACTIVE"|"PAUSED"|"STOPPED")
     - amount (>= 100000), frequency, preferredDayOfMonth, reminderEnabled

   /csrPartners/{partnerId}                      // CRM Mitra CSR
   /restrictedFunds/{fundId}                     // Alokasi Dana Terikat per kohort
   /anonymousImpactReports/{cohortId}            // Agregasi publik/CSR — ZERO PII (dibentuk Cloud Functions)
   /auditLogs/{logId}                            // Append-only audit trail semua perubahan sensitif

3. Firebase Storage Path Isolation:
   /private/participants/{participantId}/kyc/{docId}.{ext}
     - Hanya dapat diunggah oleh owner (max 5MB, tipe pdf/jpg/png)
     - Hanya dapat dibaca via Signed URL berdurasi pendek oleh owner, ADMIN_ASESOR, PIMPINAN_KEUANGAN.`;

export const FIRESTORE_SECURITY_RULES_BLUEPRINT = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() {
      return request.auth != null;
    }
    function role() {
      return request.auth.token.role;
    }
    function isPesertaOwner(participantId) {
      return isSignedIn()
        && role() == 'PESERTA'
        && request.auth.token.participantId == participantId;
    }
    function isAssessor() {
      return isSignedIn() && role() == 'ADMIN_ASESOR';
    }
    function isLeadershipFinance() {
      return isSignedIn() && role() == 'PIMPINAN_KEUANGAN';
    }
    function isDonorCsr() {
      return isSignedIn() && role() == 'DONATUR_CSR';
    }

    // 1. ISOLASI KETAT DATA PESERTA: Tidak ada paparan antar peserta maupun ke Donatur/CSR
    match /participants/{participantId} {
      allow read: if isPesertaOwner(participantId) || isAssessor() || isLeadershipFinance();
      allow create, update: if isPesertaOwner(participantId)
        && !request.resource.data.diff(resource.data).affectedKeys().hasAny(['role', 'verifiedStatus']);
      allow delete: if false;
    }

    // 2. ENROLLMENTS: Peserta hanya baca miliknya; perubahan status verifikasi wajib lewat Cloud Functions
    match /enrollments/{enrollmentId} {
      allow read: if (isPesertaOwner(resource.data.participantId))
        || isAssessor()
        || isLeadershipFinance();
      allow create: if isPesertaOwner(request.resource.data.participantId)
        && request.resource.data.status in ['DRAFT', 'SUBMITTED'];
      allow update, delete: if false; // Mutasi status tahap 1/2 wajib melalui Callable Function teraudit
    }

    // 3. INVOICES & TRANSACTIONS: Server-authoritative (hanya Cloud Functions/Webhook terverifikasi)
    match /invoices/{invoiceId} {
      allow read: if isPesertaOwner(resource.data.participantId) || isLeadershipFinance();
      allow write: if false;
    }
    match /transactions/{txId} {
      allow read: if isPesertaOwner(resource.data.participantId) || isLeadershipFinance();
      allow write: if false; // Mencegah pemalsuan status VERIFIED dari frontend
    }

    // 4. DONASI ALUMNI SUKARELA: Terpisah dari tagihan; hanya owner COMPLETED
    match /alumniCommitments/{participantId} {
      allow read: if isPesertaOwner(participantId) || isLeadershipFinance();
      allow write: if false; // Divalidasi di Cloud Function (cek status COMPLETED & nominal >= 100000)
    }

    // 5. PORTAL DONATUR / CSR: Hanya boleh membaca laporan anonim & data CSR miliknya
    match /anonymousImpactReports/{cohortId} {
      allow read: if isDonorCsr() || isLeadershipFinance() || isAssessor();
      allow write: if false;
    }
    match /csrPartners/{partnerId} {
      allow read: if isLeadershipFinance()
        || (isDonorCsr() && request.auth.token.csrPartnerId == partnerId);
      allow write: if isLeadershipFinance();
    }
    match /restrictedFunds/{fundId} {
      allow read: if isLeadershipFinance()
        || (isDonorCsr() && request.auth.token.csrPartnerId == resource.data.csrPartnerId);
      allow write: if isLeadershipFinance();
    }

    // 6. AUDIT LOGS: Append-only lewat Cloud Functions
    match /auditLogs/{logId} {
      allow read: if isLeadershipFinance();
      allow write: if false;
    }
  }
}`;

export const CLOUD_FUNCTIONS_STUBS_BLUEPRINT = `// ============================================================================
// STUB CLOUD FUNCTIONS: VERIFIED PAYMENT WEBHOOK & OPT-IN WHATSAPP REMINDER
// CATATAN: Secret API key pembayaran & token WhatsApp WAJIB disimpan di
// Google Secret Manager / server environment — DILARANG KERAS di frontend!
// ============================================================================

import * as crypto from 'crypto';

/**
 * 1. STUB: Webhook Pembayaran Terverifikasi (Anti Double-Charge & Idempotent)
 */
export async function handlePaymentWebhookStub(req: {
  rawBody: string;
  signatureHeader: string;
  payload: { eventId: string; transactionId: string; status: 'PAID' | 'FAILED'; amount: number };
}) {
  // Secret diambil dari Secret Manager (process.env.PAYMENT_WEBHOOK_SECRET) di server
  const secret = process.env.PAYMENT_WEBHOOK_SECRET ?? '';
  if (!secret) throw new Error('Server secret belum dikonfigurasi.');

  // Verifikasi tanda tangan HMAC-SHA512 secara constant-time
  const expectedSig = crypto
    .createHmac('sha512', secret)
    .update(req.rawBody)
    .digest('hex');

  const isValid =
    req.signatureHeader.length === expectedSig.length &&
    crypto.timingSafeEqual(Buffer.from(req.signatureHeader), Buffer.from(expectedSig));

  if (!isValid) {
    return { httpStatus: 401, reason: 'INVALID_WEBHOOK_SIGNATURE' };
  }

  // Jalankan transaksi atomik Firestore dengan idempotencyKey = payload.eventId:
  // 1) Jika webhookEvents/{eventId} sudah ada -> return 200 (idempotent, cegah double credit)
  // 2) Update transactions/{txId}.status = 'VERIFIED'
  // 3) Jika kategori CONSULTATION_FEE -> evaluasi 3 syarat kredit:
  //    (paymentStatus == VERIFIED && subsidyApproved && attendanceConfirmed)
  //    dan terapkan kredit tepat 1x memakai creditLockKey pada invoice Bulan 1.
  // 4) Jika kategori ALUMNI_DONATION / CSR_DONATION -> baru masuk agregasi Buku Donasi.
  return { httpStatus: 200, processedEventId: req.payload.eventId };
}

/**
 * 2. STUB: Pengingat WhatsApp Berizin (Opt-In Enforcement)
 */
export async function dispatchOptInWhatsAppReminderStub(input: {
  participantId: string;
  purpose: 'JADWAL_KONTROL' | 'STATUS_VERIFIKASI' | 'DONASI_ALUMNI_OPT_IN';
  whatsappOptIn: boolean;
  alumniCommitmentStatus?: 'NOT_OPTED_IN' | 'ACTIVE' | 'PAUSED' | 'STOPPED';
  templateName: string;
}) {
  // Guard 1: Wajib izin eksplisit WhatsApp (UU PDP & kebijakan WhatsApp Business)
  if (!input.whatsappOptIn) {
    return { dispatched: false, status: 'BLOCKED_NO_OPT_IN' };
  }

  // Guard 2: Khusus pengingat donasi alumni, DILARANG mengirim bila belum opt-in / dijeda / berhenti
  if (
    input.purpose === 'DONASI_ALUMNI_OPT_IN' &&
    input.alumniCommitmentStatus !== 'ACTIVE'
  ) {
    return { dispatched: false, status: 'BLOCKED_ALUMNI_NOT_ACTIVE' };
  }

  // Di backend produksi: panggil WhatsApp Business Cloud API memakai token dari Secret Manager
  return {
    dispatched: true,
    status: 'QUEUED_STUB',
    templateName: input.templateName,
  };
}`;

export const WORKFLOW_RULES_MATRIX = [
  {
    from: 'DRAFT',
    to: 'SUBMITTED',
    actor: 'PESERTA',
    guard: 'Seluruh 5 langkah asesmen valid, berkas demo terunggah, & consent privasi dicentang.',
  },
  {
    from: 'SUBMITTED',
    to: 'REVISION_REQUIRED',
    actor: 'ADMIN_ASESOR',
    guard: 'Catatan kekurangan berkas/data wajib diisi agar peserta tahu item yang diperbaiki.',
  },
  {
    from: 'SUBMITTED',
    to: 'STAGE1_VERIFIED',
    actor: 'ADMIN_ASESOR',
    guard: 'Verifikasi dokumen & wawancara selesai. Skor ekonomi hanya referensi, bukan persetujuan otomatis.',
  },
  {
    from: 'STAGE1_VERIFIED',
    to: 'APPROVED_SUBSIDY / REJECTED',
    actor: 'PIMPINAN_KEUANGAN',
    guard: 'Keputusan manusia Tahap 2 wajib disertai catatan. Admin/Asesor tidak dapat menyetujui subsidi.',
  },
  {
    from: 'APPROVED_SUBSIDY',
    to: 'ENROLLED_ACTIVE',
    actor: 'ADMIN_ASESOR / PIMPINAN_KEUANGAN',
    guard: 'Peserta hadir sesi awal (attendanceConfirmed = true) -> memicu evaluasi kredit konsultasi 1x.',
  },
  {
    from: 'ENROLLED_ACTIVE',
    to: 'COMPLETED',
    actor: 'ADMIN_ASESOR / PIMPINAN_KEUANGAN',
    guard: 'Program 120 hari selesai -> membuka modul Donasi Alumni Sukarela (terpisah dari subsidi/tagihan).',
  },
];

export interface AcceptanceTestItem {
  id: string;
  category: string;
  criterion: string;
  expectedOutcome: string;
  defaultChecked: boolean;
}

export const ACCEPTANCE_CHECKLIST: AcceptanceTestItem[] = [
  {
    id: 'AT-01',
    category: 'Multi-Step & Autosave',
    criterion: 'Formulir asesmen 5 langkah menyimpan draf otomatis saat pengguna mengisi dan tetap ada setelah muat ulang halaman.',
    expectedOutcome: 'Indikator waktu autosave muncul dan draf tidak hilang saat reload.',
    defaultChecked: true,
  },
  {
    id: 'AT-02',
    category: 'Skor Transparan & Non-Otomatis',
    criterion: 'Skor ekonomi menampilkan rincian bobot 5 faktor (0–100) namun TIDAK pernah mengubah status ke APPROVED_SUBSIDY secara otomatis.',
    expectedOutcome: 'Pengajuan baru selalu masuk status SUBMITTED dan melewati Verifikasi Tahap 1 & Tahap 2.',
    defaultChecked: true,
  },
  {
    id: 'AT-03',
    category: 'Kredit Konsultasi Tanpa Double Charge',
    criterion: 'Biaya konsultasi ONLINE (Rp 200.000) atau OFFLINE (Rp 300.000) hanya dikreditkan 1x ke Bulan 1 jika (1) VERIFIED, (2) Subsidi Disetujui, dan (3) Hadir pendampingan.',
    expectedOutcome: 'Sisa Bulan 1 tepat Rp 800.000 (ONLINE) atau Rp 700.000 (OFFLINE), tidak terpotong dua kali.',
    defaultChecked: true,
  },
  {
    id: 'AT-04',
    category: 'Model Paket Konfigurabel',
    criterion: 'Pimpinan/Keuangan dapat mengubah tarif 4 bulan [5jt, 3jt, 2jt, 1jt] atau % subsidi 80%/20% dan tagihan dihitung ulang konsisten.',
    expectedOutcome: 'Ringkasan subsidi, kontribusi peserta, dan sisa Bulan 1 otomatis terbarui.',
    defaultChecked: true,
  },
  {
    id: 'AT-05',
    category: 'Donasi Alumni Sukarela Pasca-COMPLETED',
    criterion: 'Ajakan donasi alumni hanya tampil pada peserta berstatus COMPLETED; tanpa opt-in tidak ada tagihan/reminder; nominal >= Rp 100.000; ada tombol Jeda/Ubah/Berhenti.',
    expectedOutcome: 'Nominal < Rp 100.000 ditolak; status NOT_OPTED_IN/PAUSED/STOPPED menghasilkan 0 tagihan & 0 reminder.',
    defaultChecked: true,
  },
  {
    id: 'AT-06',
    category: 'Buku Donasi VERIFIED Only',
    criterion: 'Total Buku Donasi dan realisasi CSR hanya menjumlahkan transaksi berstatus VERIFIED.',
    expectedOutcome: 'Transaksi PENDING/FAILED tidak menambah total dana diterima sampai diverifikasi.',
    defaultChecked: true,
  },
  {
    id: 'AT-07',
    category: 'Isolasi Data & Laporan CSR Anonim',
    criterion: 'Peserta hanya dapat melihat pengajuan miliknya sendiri; Portal Donatur/CSR hanya menampilkan KPI kohort anonim tanpa PII.',
    expectedOutcome: 'Nihil paparan nama/telepon/dokumen peserta antar pengguna maupun di portal CSR.',
    defaultChecked: true,
  },
  {
    id: 'AT-08',
    category: 'Keamanan & Kesiapan Pra-Produksi',
    criterion: 'Tidak ada API key/secret pembayaran di frontend; seluruh data adalah dummy; disclaimer tegas belum production-ready sebelum uji keamanan, kepatuhan hukum, & pembayaran.',
    expectedOutcome: 'Halaman Privasi & banner menyatakan status prototipe serta persyaratan audit sebelum go-live.',
    defaultChecked: false,
  },
];
