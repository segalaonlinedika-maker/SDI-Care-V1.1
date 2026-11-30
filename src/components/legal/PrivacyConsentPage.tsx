import React from 'react';
import { ArrowLeft, CheckCircle2, Lock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { EnrollmentApplication } from '../../types/sdiCare';

interface PrivacyConsentPageProps {
  activeParticipantApp?: EnrollmentApplication;
  onUpdateConsent?: (
    participantId: string,
    patch: Partial<EnrollmentApplication['consent']>
  ) => void;
  onBack?: () => void;
}

export const PrivacyConsentPage: React.FC<PrivacyConsentPageProps> = ({
  activeParticipantApp,
  onUpdateConsent,
  onBack,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2755] tracking-tight">
            Kebijakan Privasi, Persetujuan (Consent) &amp; Kesiapan Keamanan
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tata kelola pelindungan data pribadi kesehatan &amp; ekonomi mengacu pada prinsip UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).
          </p>
        </div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap self-start"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Kembali</span>
          </button>
        )}
      </div>

      {/* Explicit Non-Production Security Disclaimer */}
      <section className="bg-[#FEF2F2] border border-[#F5C2C4] rounded-xl p-5 space-y-2">
        <div className="flex items-center gap-2 text-[#C81E25]">
          <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
          <h2 className="text-base font-bold">Pernyataan Status Prototipe (Belum Production-Ready)</h2>
        </div>
        <p className="text-sm text-slate-800 leading-relaxed">
          Aplikasi ini adalah <strong>prototipe evaluasi tahap awal menggunakan dummy data lokal</strong>.
          Sistem ini <strong>TIDAK diklaim production-ready</strong> dan tidak boleh digunakan untuk
          memproses data pasien riil, dokumen identitas asli, maupun transaksi pembayaran sungguhan sebelum
          menyelesaikan:
        </p>
        <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
          <li>Audit keamanan independen (penetration testing, tinjauan Firestore/Storage Rules, &amp; manajemen secret server-side).</li>
          <li>Verifikasi kepatuhan hukum penuh terhadap UU PDP RI &amp; kerahasiaan rekam medis/kesehatan.</li>
          <li>Integrasi backend payment gateway terverifikasi dengan signature webhook HMAC dan pengujian rekonsiliasi keuangan.</li>
          <li>Persetujuan template resmi WhatsApp Business API dengan mekanisme opt-in/opt-out teraudit.</li>
        </ul>
      </section>

      {/* Interactive Consent Controls for Logged-in Participant */}
      {activeParticipantApp && onUpdateConsent && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-[#0B2755]">
                Pusat Persetujuan Granular Anda ({activeParticipantApp.participantCode})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Anda dapat memperbarui persetujuan komunikasi dan pelaporan anonim kapan saja.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-500">
              Terakhir diperbarui: {activeParticipantApp.consent.updatedAt.slice(0, 10)}
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Pemrosesan Data Asesmen Klinis &amp; Ekonomi (Wajib untuk Program)
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hanya diakses oleh Anda, Asesor Verifikasi Tahap 1, dan Pimpinan/Keuangan Tahap 2.
                </p>
              </div>
              <input
                type="checkbox"
                checked={activeParticipantApp.consent.medicalDataProcessingAccepted}
                onChange={(e) =>
                  onUpdateConsent(activeParticipantApp.participantId, {
                    medicalDataProcessingAccepted: e.target.checked,
                  })
                }
                className="mt-1 h-5 w-5 rounded border-slate-300 text-[#117A2B] focus:ring-[#117A2B]"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Pengingat WhatsApp Berizin (Opt-In)
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Digunakan khusus untuk pengingat jadwal buku kontrol dan status verifikasi. Jika dimatikan, sistem otomatis memblokir pengiriman WA (BLOCKED_NO_OPT_IN).
                </p>
              </div>
              <input
                type="checkbox"
                checked={activeParticipantApp.consent.whatsappReminderOptIn}
                onChange={(e) =>
                  onUpdateConsent(activeParticipantApp.participantId, {
                    whatsappReminderOptIn: e.target.checked,
                  })
                }
                className="mt-1 h-5 w-5 rounded border-slate-300 text-[#117A2B] focus:ring-[#117A2B]"
              />
            </label>

            <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Agregasi Statistik Anonim untuk Laporan Dampak CSR (Zero PII)
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hanya angka agregat kohort (misalnya rata-rata penurunan HbA1c &amp; tingkat kelulusan). Nama, kontak, dan dokumen tidak pernah dibagikan ke donatur.
                </p>
              </div>
              <input
                type="checkbox"
                checked={activeParticipantApp.consent.anonymousImpactReportingAccepted}
                onChange={(e) =>
                  onUpdateConsent(activeParticipantApp.participantId, {
                    anonymousImpactReportingAccepted: e.target.checked,
                  })
                }
                className="mt-1 h-5 w-5 rounded border-slate-300 text-[#117A2B] focus:ring-[#117A2B]"
              />
            </label>
          </div>
        </section>
      )}

      {/* Privacy Policy Clauses */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#0B2755]">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-bold">1. Prinsip Isolasi &amp; Minimisasi Data</h3>
          </div>
          <ul className="text-xs text-slate-600 space-y-2 leading-relaxed list-disc pl-4">
            <li>Tidak ada paparan data antar peserta. Setiap akun Peserta hanya dapat membaca catatan miliknya sendiri melalui validasi kepemilikan UID dan custom claim server-side.</li>
            <li>Mitra Donatur/CSR hanya menerima laporan kohort agregat anonim dan tidak memiliki akses baca ke koleksi peserta, asesmen, maupun dokumen unggahan.</li>
            <li>Berkas identitas/lab pada arsitektur target disimpan di private Cloud Storage dengan Signed URL berumur pendek.</li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#117A2B]">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-bold">2. Transparansi Keputusan &amp; Pemisahan Donasi</h3>
          </div>
          <ul className="text-xs text-slate-600 space-y-2 leading-relaxed list-disc pl-4">
            <li>Skor ekonomi bersifat transparan dan informatif, namun keputusan subsidi tidak pernah dilakukan secara otomatis oleh algoritma.</li>
            <li>Donasi Alumni Sukarela bersifat 100% opsional setelah status program COMPLETED, terpisah dari kewajiban kontribusi/subsidi, tanpa tagihan atau pengingat apabila belum opt-in.</li>
            <li>Secret kunci API pembayaran dan token WhatsApp dilarang berada di frontend dan hanya dikelola melalui backend/Secret Manager.</li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3 md:col-span-2">
          <div className="flex items-center gap-2 text-[#0B2755]">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <h3 className="text-sm font-bold">3. Hak Subjek Data Pribadi (UU PDP)</h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Peserta berhak memperoleh kejelasan tujuan pemrosesan data, mengakses dan memperbaiki data yang tidak akurat, menarik persetujuan pengingat WhatsApp atau komitmen donasi alumni kapan saja (tombol Jeda/Ubah/Berhenti), serta meminta penghapusan atau anonimisasi data sesuai ketentuan retensi catatan medis &amp; audit keuangan yang berlaku.
          </p>
        </section>
      </div>
    </div>
  );
};
