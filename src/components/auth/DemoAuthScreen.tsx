import React, { useState } from 'react';
import { ArrowRight, Lock, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { DemoUser, UserRole } from '../../types/sdiCare';
import { getRoleLabelIndonesian } from '../../domain/sdiCareEngine';
import { BrandLogo, DemoDisclaimerBanner, PWAInstallButton } from '../ui/SharedUI';

interface DemoAuthScreenProps {
  demoUsers: DemoUser[];
  onLoginDemo: (user: DemoUser) => void;
  onRegisterParticipant: (payload: { fullName: string; email: string; phone: string }) => void;
  onOpenPrivacy: () => void;
}

export const DemoAuthScreen: React.FC<DemoAuthScreenProps> = ({
  demoUsers,
  onLoginDemo,
  onRegisterParticipant,
  onOpenPrivacy,
}) => {
  const [mode, setMode] = useState<'DEMO_ROLES' | 'REGISTER'>('DEMO_ROLES');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setFormError('Nama lengkap, email demo, dan nomor HP demo wajib diisi.');
      return;
    }
    if (!acceptedPrivacy) {
      setFormError('Anda wajib menyetujui pemberitahuan privasi & data demo terlebih dahulu.');
      return;
    }
    setFormError(null);
    onRegisterParticipant({ fullName, email, phone });
  };

  const roleSummary: Record<UserRole, string> = {
    [UserRole.PESERTA]:
      'Akses terisolasi: formulir asesmen autosave, buku kontrol 120 hari, tagihan & kredit konsultasi, donasi alumni pasca-lulus.',
    [UserRole.ADMIN_ASESOR]:
      'Antrean verifikasi Tahap 1, rincian skor ekonomi transparan (non-otomatis), konfirmasi kehadiran & stub WA berizin.',
    [UserRole.PIMPINAN_KEUANGAN]:
      'Persetujuan subsidi Tahap 2, konfigurasi paket 4 bulan, verifikasi transaksi/webhook stub & buku donasi VERIFIED.',
    [UserRole.DONATUR_CSR]:
      'CRM CSR, perbandingan pledge vs dana VERIFIED, alokasi dana terikat & laporan dampak kohort anonim (zero PII).',
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <BrandLogo compact />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="text-xs font-medium text-slate-600 hover:text-[#0B2755] transition-colors whitespace-nowrap min-h-[40px] px-2"
            >
              Privasi &amp; Consent
            </button>
            <PWAInstallButton />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        <DemoDisclaimerBanner onOpenPrivacy={onOpenPrivacy} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left column: Value prop & Architecture overview */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <BrandLogo />

            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2755] tracking-tight leading-tight">
                SDI Care Digital Platform
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Prototipe PWA mobile-first terpadu untuk pendampingan diabetes 120 hari dengan satu basis
                data lintas empat portal: Peserta, Admin/Asesor, Pimpinan/Keuangan, dan Donatur/CSR.
              </p>
            </div>

            <div className="border-t border-slate-100 pt-5 space-y-3.5 text-sm text-slate-700">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#117A2B] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">Verifikasi Dua Tahap &amp; Skor Transparan</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Keputusan subsidi tidak pernah otomatis dari skor ekonomi; wajib melalui Asesor dan Pimpinan.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-[#0B2755] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">Isolasi Data Peserta &amp; Zero PII untuk CSR</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Peserta hanya mengakses datanya sendiri; mitra CSR hanya menerima laporan kohort anonim.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-[#C81E25] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-slate-900">Kredit Konsultasi Anti Double-Charge</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Paket 4 bulan [5jt, 3jt, 2jt, 1jt] subsidi 80%; kredit konsultasi ONLINE Rp 200rb / OFFLINE Rp 300rb diterapkan 1x setelah 3 syarat terpenuhi.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Right column: Demo Login / Registration */}
          <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Akses Portal Demo</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Pilih akun peran simulasi atau daftar sebagai peserta baru (dummy data).
                </p>
              </div>
              <div className="inline-flex p-1 bg-slate-100 rounded-lg self-start" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'DEMO_ROLES'}
                  onClick={() => setMode('DEMO_ROLES')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap min-h-[38px] ${
                    mode === 'DEMO_ROLES'
                      ? 'bg-white text-[#0B2755] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Masuk Demo (4 Peran)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'REGISTER'}
                  onClick={() => setMode('REGISTER')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap min-h-[38px] ${
                    mode === 'REGISTER'
                      ? 'bg-white text-[#0B2755] shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Daftar Peserta Demo
                </button>
              </div>
            </div>

            {mode === 'DEMO_ROLES' ? (
              <div className="space-y-3">
                {demoUsers.map((user) => (
                  <div
                    key={user.uid}
                    className="border border-slate-200 rounded-xl p-4 hover:border-[#0B2755]/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-semibold text-[#0B2755]">
                          {getRoleLabelIndonesian(user.role)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{user.email}</span>
                      </div>
                      <p className="text-sm font-bold text-slate-900">{user.fullName}</p>
                      <p className="text-xs text-slate-600 leading-relaxed">{roleSummary[user.role]}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLoginDemo(user)}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0B2755] text-white text-xs font-semibold hover:bg-[#13366E] transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Masuk Portal</span>
                      <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
                <div className="bg-[#EDF8F0] border border-[#C2E5CA] rounded-xl p-3.5 text-xs text-[#117A2B]">
                  Pendaftaran ini membuat sesi peserta demo lokal di browser Anda untuk menguji formulir
                  asesmen multi-step autosave. Jangan masukkan NIK atau data medis asli.
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reg-fullname" className="block text-xs font-semibold text-slate-700">
                    Nama Lengkap (Demo)
                  </label>
                  <input
                    id="reg-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Agus Setiawan"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700">
                      Email (Demo)
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="agus.demo@sdicare.id"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700">
                      Nomor WhatsApp (Demo)
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812-0000-1234"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-3 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedPrivacy}
                    onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-[#0B2755] focus:ring-[#0B2755]"
                  />
                  <span className="text-xs text-slate-600 leading-relaxed">
                    Saya memahami ini adalah prototipe dummy data dan menyetujui{' '}
                    <button
                      type="button"
                      onClick={onOpenPrivacy}
                      className="font-semibold text-[#0B2755] underline underline-offset-2"
                    >
                      Kebijakan Privasi &amp; Ketentuan Persetujuan SDI Care
                    </button>
                    .
                  </span>
                </label>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-[#C81E25]">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-[#117A2B] text-white text-sm font-semibold hover:bg-[#169435] transition-colors"
                >
                  <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Buat Akun Peserta Demo &amp; Mulai Asesmen</span>
                </button>
              </form>
            )}
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 px-4 sm:px-6 text-center text-xs text-slate-500">
        SDI Care Digital Platform · Prototipe Evaluasi Produk (Dummy Data — Belum Production-Ready)
      </footer>
    </div>
  );
};
