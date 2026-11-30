import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Landmark,
  Receipt,
  Settings2,
  ShieldAlert,
  Webhook,
  XCircle,
} from 'lucide-react';
import {
  EnrollmentApplication,
  EnrollmentStatus,
  FinancialTransaction,
  MonthlyInvoice,
  PackageConfig,
  TransactionCategory,
  TransactionStatus,
  WebhookEventStub,
} from '../../types/sdiCare';
import {
  calculateDonationLedger,
  calculateEconomicScore,
  calculatePackageSummary,
  evaluateConsultationCredit,
  formatIDR,
  getTransactionCategoryIndonesian,
} from '../../domain/sdiCareEngine';
import {
  EmptyState,
  EnrollmentStatusText,
  MetricBlock,
  RupiahText,
  TransactionStatusText,
} from '../ui/SharedUI';

export type FinanceTab = 'persetujuan' | 'paket' | 'transaksi';

interface FinancePortalProps {
  activeTab: FinanceTab;
  applications: EnrollmentApplication[];
  invoices: MonthlyInvoice[];
  transactions: FinancialTransaction[];
  packageConfig: PackageConfig;
  webhookStubs: WebhookEventStub[];
  onStage2Decision: (enrollmentId: string, approve: boolean, note: string) => { ok: boolean; error?: string };
  onConfirmAttendance: (enrollmentId: string) => void;
  onVerifyTransactionWebhook: (txId: string) => void;
  onUpdatePackageConfig: (nextConfig: PackageConfig) => void;
}

export const FinancePortal: React.FC<FinancePortalProps> = ({
  activeTab,
  applications,
  invoices,
  transactions,
  packageConfig,
  webhookStubs,
  onStage2Decision,
  onConfirmAttendance,
  onVerifyTransactionWebhook,
  onUpdatePackageConfig,
}) => {
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [txFilter, setTxFilter] = useState<string>('ALL');

  // Editable configurable package form state
  const [fees, setFees] = useState<[number, number, number, number]>([...packageConfig.monthlyGrossFees]);
  const [subsidyPct, setSubsidyPct] = useState<number>(packageConfig.subsidyPercent);
  const [onlineFee, setOnlineFee] = useState<number>(packageConfig.onlineConsultationFee);
  const [offlineFee, setOfflineFee] = useState<number>(packageConfig.offlineConsultationFee);

  const stage2Queue = useMemo(
    () => applications.filter((a) => a.status === EnrollmentStatus.STAGE1_VERIFIED),
    [applications]
  );

  const approvedAwaitingActivation = useMemo(
    () => applications.filter((a) => a.status === EnrollmentStatus.APPROVED_SUBSIDY),
    [applications]
  );

  const donationLedger = useMemo(() => calculateDonationLedger(transactions), [transactions]);

  const totalSubsidyCommitted = useMemo(
    () =>
      invoices
        .filter((inv) => inv.status !== 'VOID')
        .reduce((sum, inv) => sum + inv.subsidyAmount, 0),
    [invoices]
  );

  const previewPackage: PackageConfig = useMemo(
    () => ({
      ...packageConfig,
      monthlyGrossFees: fees,
      subsidyPercent: subsidyPct,
      participantPercent: Math.max(0, 100 - subsidyPct),
      onlineConsultationFee: onlineFee,
      offlineConsultationFee: offlineFee,
    }),
    [packageConfig, fees, subsidyPct, onlineFee, offlineFee]
  );

  const previewSummary = useMemo(() => calculatePackageSummary(previewPackage), [previewPackage]);

  const filteredTx = useMemo(() => {
    if (txFilter === 'ALL') return transactions;
    if (txFilter === 'PENDING') return transactions.filter((t) => t.status === TransactionStatus.PENDING);
    if (txFilter === 'DONATION') {
      return transactions.filter(
        (t) =>
          t.category === TransactionCategory.ALUMNI_DONATION ||
          t.category === TransactionCategory.CSR_DONATION
      );
    }
    return transactions.filter((t) => t.category === txFilter);
  }, [transactions, txFilter]);

  const handleStage2 = (appId: string, approve: boolean) => {
    const note = decisionNotes[appId] ?? '';
    const res = onStage2Decision(appId, approve, note);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error ?? 'Gagal menyimpan keputusan Tahap 2.' });
      return;
    }
    setFeedback({
      type: 'success',
      text: approve
        ? `Subsidi 80% untuk ${appId} disetujui (Tahap 2). Kredit konsultasi Bulan 1 akan aktif otomatis setelah pembayaran VERIFIED & peserta hadir pendampingan.`
        : `Pengajuan ${appId} ditandai belum disetujui subsidi.`,
    });
  };

  const handleSavePackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (subsidyPct < 0 || subsidyPct > 100) {
      setFeedback({ type: 'error', text: 'Persentase subsidi harus antara 0% dan 100%.' });
      return;
    }
    onUpdatePackageConfig(previewPackage);
    setFeedback({
      type: 'success',
      text: 'Konfigurasi paket 4 bulan & tarif konsultasi berhasil diperbarui. Seluruh tagihan dihitung ulang tanpa double charge.',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Portal Pimpinan / Keuangan · Persetujuan Tahap 2, Paket Konfigurabel &amp; Buku Donasi VERIFIED
        </p>
        <h1 className="text-2xl font-bold text-[#0B2755] tracking-tight mt-1">
          {activeTab === 'persetujuan' && 'Persetujuan Subsidi Tahap 2'}
          {activeTab === 'paket' && 'Model Paket 4 Bulan & Aturan Kredit Konsultasi'}
          {activeTab === 'transaksi' && 'Tabel Transaksi, Buku Donasi & Webhook Stub'}
        </h1>
      </div>

      {/* Financial KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricBlock
          label="Menunggu Keputusan Tahap 2"
          value={stage2Queue.length}
          subtext="Sudah lolos Verifikasi Asesor Tahap 1"
          tone="red"
        />
        <MetricBlock
          label="Buku Donasi (VERIFIED Only)"
          value={<RupiahText amount={donationLedger.verifiedCombinedTotal} />}
          subtext={`CSR ${formatIDR(donationLedger.verifiedCsrTotal)} · Alumni ${formatIDR(donationLedger.verifiedAlumniTotal)}`}
          tone="green"
        />
        <MetricBlock
          label="Donasi PENDING (Belum Dihitung)"
          value={<RupiahText amount={donationLedger.pendingDonationTotal} />}
          subtext={`${donationLedger.pendingDonationCount} transaksi belum masuk buku donasi`}
        />
        <MetricBlock
          label="Komitmen Subsidi Program"
          value={<RupiahText amount={totalSubsidyCommitted} />}
          subtext={`Skema aktif: Subsidi ${packageConfig.subsidyPercent}% / Peserta ${packageConfig.participantPercent}%`}
          tone="navy"
        />
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === 'error'
              ? 'bg-[#FEF2F2] border-[#F5C2C4] text-[#C81E25]'
              : 'bg-[#EDF8F0] border-[#C2E5CA] text-[#117A2B]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* ==================== TAB 1: PERSETUJUAN TAHAP 2 ==================== */}
      {activeTab === 'persetujuan' && (
        <div className="space-y-6">
          <section className="space-y-4">
            <div className="bg-[#F0F4FA] border border-[#CBD7EA] rounded-xl p-4 flex items-start gap-2.5 text-xs text-[#0B2755]">
              <ShieldAlert className="w-4 h-4 text-[#C81E25] shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Hanya pengajuan yang telah lolos <strong>Verifikasi Tahap 1 (Admin/Asesor)</strong> yang
                tampil pada antrean ini. Keputusan subsidi wajib dibuat manusia disertai catatan audit —{' '}
                <strong>TIDAK otomatis berdasarkan skor ekonomi</strong>.
              </p>
            </div>

            {stage2Queue.length === 0 ? (
              <EmptyState
                title="Tidak Ada Pengajuan Menunggu Tahap 2"
                description="Semua pengajuan berstatus STAGE1_VERIFIED telah diputuskan. Pengajuan baru perlu diverifikasi Asesor Tahap 1 terlebih dahulu."
              />
            ) : (
              stage2Queue.map((app) => {
                const score = calculateEconomicScore(app.economicProfile);
                const credit = evaluateConsultationCredit(app.status, app.consultation, packageConfig);
                return (
                  <article
                    key={app.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                      <div>
                        <p className="text-xs font-mono text-slate-500">
                          {app.id} · {app.participantCode} · Kohort {app.cohortId}
                        </p>
                        <h2 className="text-base font-bold text-slate-900 mt-0.5">
                          {app.fullName} ({app.age} thn, {app.city})
                        </h2>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Skor Ekonomi Transparan: <strong className="font-mono text-[#0B2755]">{score.totalScore}/100</strong> ·{' '}
                          {score.recommendationLabel}
                        </p>
                      </div>
                      <EnrollmentStatusText status={app.status} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-1">
                        <p className="font-bold text-[#0B2755]">Hasil Verifikasi Tahap 1</p>
                        <p className="text-slate-700">
                          Asesor: <strong>{app.verification.stage1AssessorName}</strong>
                        </p>
                        <p className="text-slate-600 leading-relaxed">{app.verification.stage1Note}</p>
                      </div>
                      <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-1">
                        <p className="font-bold text-[#0B2755]">Konsultasi Awal &amp; Prasyarat Kredit</p>
                        <p className="text-slate-700">
                          {app.consultation.mode} (<RupiahText amount={app.consultation.feeAmount} />) · Pembayaran:{' '}
                          <TransactionStatusText status={app.consultation.paymentStatus} />
                        </p>
                        <p className="text-slate-600">
                          Estimasi sisa Bulan 1 jika disetujui &amp; hadir:{' '}
                          <strong className="font-mono text-[#117A2B]">
                            {formatIDR(
                              Math.max(0, credit.month1BaseShare - app.consultation.feeAmount)
                            )}
                          </strong>
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <label htmlFor={`s2-note-${app.id}`} className="block text-xs font-semibold text-slate-700">
                        Catatan Keputusan Pimpinan / Keuangan (Wajib)
                      </label>
                      <textarea
                        id={`s2-note-${app.id}`}
                        rows={2}
                        value={decisionNotes[app.id] ?? ''}
                        onChange={(e) =>
                          setDecisionNotes((prev) => ({ ...prev, [app.id]: e.target.value }))
                        }
                        placeholder="Contoh: Disetujui subsidi 80% menggunakan alokasi Dana Terikat Kohort B..."
                        className="w-full p-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                      />
                      <div className="flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => handleStage2(app.id, true)}
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435]"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Setujui Subsidi {packageConfig.subsidyPercent}% (Tahap 2)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStage2(app.id, false)}
                          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-[#C81E25] text-[#C81E25] bg-white text-xs font-semibold hover:bg-[#FEF2F2]"
                        >
                          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>Tolak Subsidi</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </section>

          {/* Approved awaiting attendance activation */}
          {approvedAwaitingActivation.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h2 className="text-base font-bold text-[#0B2755]">
                Disetujui Subsidi — Menunggu Konfirmasi Kehadiran Pendampingan (Syarat ke-3 Kredit)
              </h2>
              <div className="divide-y divide-slate-100">
                {approvedAwaitingActivation.map((app) => (
                  <div key={app.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-900">
                        {app.fullName} ({app.participantCode}) · {app.consultation.mode}
                      </p>
                      <p className="text-slate-500">
                        Pembayaran konsultasi: {app.consultation.paymentStatus} · Kehadiran belum dikonfirmasi
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onConfirmAttendance(app.id);
                        setFeedback({
                          type: 'success',
                          text: `Kehadiran ${app.fullName} dikonfirmasi & program aktif. Kredit konsultasi ${app.consultation.mode} diterapkan 1x ke Bulan 1.`,
                        });
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0B2755] text-white font-semibold hover:bg-[#13366E] whitespace-nowrap"
                    >
                      Konfirmasi Hadir &amp; Terapkan Kredit 1x
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================== TAB 2: KONFIGURASI PAKET 4 BULAN ==================== */}
      {activeTab === 'paket' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSavePackage}
            className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
          >
            <div>
              <h2 className="text-base font-bold text-[#0B2755]">Parameter Paket Konfigurabel</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Bawaan: Bulan 1–4 [Rp 5.000.000, Rp 3.000.000, Rp 2.000.000, Rp 1.000.000], Subsidi 80%, Peserta 20%.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {([0, 1, 2, 3] as const).map((idx) => (
                <div key={idx} className="space-y-1">
                  <label htmlFor={`pkg-m${idx + 1}`} className="block text-xs font-semibold text-slate-700">
                    Tarif Penuh Bulan {idx + 1} (Rp)
                  </label>
                  <input
                    id={`pkg-m${idx + 1}`}
                    type="number"
                    step={100000}
                    min={0}
                    value={fees[idx]}
                    onChange={(e) => {
                      const next: [number, number, number, number] = [...fees];
                      next[idx] = Number(e.target.value);
                      setFees(next);
                    }}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label htmlFor="pkg-sub" className="block text-xs font-semibold text-slate-700">
                  Persentase Subsidi (%)
                </label>
                <input
                  id="pkg-sub"
                  type="number"
                  min={0}
                  max={100}
                  value={subsidyPct}
                  onChange={(e) => setSubsidyPct(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="pkg-online" className="block text-xs font-semibold text-slate-700">
                  Konsultasi ONLINE (Rp)
                </label>
                <input
                  id="pkg-online"
                  type="number"
                  step={25000}
                  min={0}
                  value={onlineFee}
                  onChange={(e) => setOnlineFee(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="pkg-offline" className="block text-xs font-semibold text-slate-700">
                  Konsultasi OFFLINE (Rp)
                </label>
                <input
                  id="pkg-offline"
                  type="number"
                  step={25000}
                  min={0}
                  value={offlineFee}
                  onChange={(e) => setOfflineFee(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                />
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0B2755] text-white text-xs font-semibold hover:bg-[#13366E]"
            >
              Simpan &amp; Hitung Ulang Tagihan
            </button>
          </form>

          {/* Live Calculation Matrix */}
          <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Simulasi Kalkulasi Paket &amp; Kredit Bulan 1</h2>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2.5 px-3 font-semibold">Bulan</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Bruto</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Subsidi ({previewPackage.subsidyPercent}%)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Peserta ({previewPackage.participantPercent}%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewSummary.months.map((m) => (
                    <tr key={m.monthIndex}>
                      <td className="py-2.5 px-3 font-semibold text-[#0B2755]">Bulan {m.monthIndex}</td>
                      <td className="py-2.5 px-3 text-right">
                        <RupiahText amount={m.gross} />
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#117A2B]">
                        <RupiahText amount={m.subsidy} />
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold">
                        <RupiahText amount={m.participantShare} />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                    <td className="py-2.5 px-3">Total 4 Bulan</td>
                    <td className="py-2.5 px-3 text-right">
                      <RupiahText amount={previewSummary.totalGross} />
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#117A2B]">
                      <RupiahText amount={previewSummary.totalSubsidy} />
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#0B2755]">
                      <RupiahText amount={previewSummary.totalParticipantBase} />
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="p-4 rounded-xl bg-[#EDF8F0] border border-[#C2E5CA] text-xs space-y-1.5">
              <p className="font-bold text-[#117A2B]">Sisa Kontribusi Bulan 1 Setelah Kredit 1x (Anti Double-Charge)</p>
              <p className="text-slate-700">
                • Konsultasi ONLINE (<RupiahText amount={onlineFee} />) → Sisa Bulan 1:{' '}
                <strong className="font-mono text-[#0B2755]">{formatIDR(previewSummary.month1OnlineRemaining)}</strong>
              </p>
              <p className="text-slate-700">
                • Konsultasi OFFLINE (<RupiahText amount={offlineFee} />) → Sisa Bulan 1:{' '}
                <strong className="font-mono text-[#0B2755]">{formatIDR(previewSummary.month1OfflineRemaining)}</strong>
              </p>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 3: TABEL TRANSAKSI, BUKU DONASI & WEBHOOK STUB ==================== */}
      {activeTab === 'transaksi' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-100 space-y-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Tabel Transaksi &amp; Verifikasi Webhook Stub</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Buku Donasi hanya menghitung transaksi donasi dengan status <strong>VERIFIED</strong>. Tidak ada secret/API key pembayaran di frontend.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { key: 'ALL', label: 'Semua' },
                  { key: 'PENDING', label: 'Menunggu Verifikasi' },
                  { key: TransactionCategory.CONSULTATION_FEE, label: 'Konsultasi' },
                  { key: TransactionCategory.MONTHLY_CONTRIBUTION, label: 'Kontribusi' },
                  { key: 'DONATION', label: 'Buku Donasi' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setTxFilter(tab.key)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      txFilter === tab.key
                        ? 'bg-[#0B2755] text-white'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Referensi</th>
                    <th className="py-3 px-4 font-semibold">Kategori</th>
                    <th className="py-3 px-4 font-semibold">Pihak</th>
                    <th className="py-3 px-4 font-semibold text-right">Nominal</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">Aksi Verifikasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTx.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-mono font-bold text-[#0B2755]">{tx.referenceCode}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {tx.createdAt.slice(0, 10)} · {tx.paymentChannel}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-700 whitespace-nowrap">
                        {getTransactionCategoryIndonesian(tx.category)}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{tx.actorLabel}</p>
                        <p className="text-[11px] text-slate-500 max-w-md">{tx.notes}</p>
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900 whitespace-nowrap">
                        <RupiahText amount={tx.amount} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <TransactionStatusText status={tx.status} />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {tx.status === TransactionStatus.PENDING ? (
                          <button
                            type="button"
                            onClick={() => {
                              onVerifyTransactionWebhook(tx.id);
                              setFeedback({
                                type: 'success',
                                text: `Webhook stub HMAC terverifikasi untuk ${tx.referenceCode}. Status diperbarui ke VERIFIED.`,
                              });
                            }}
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435]"
                          >
                            <Webhook className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Verifikasi (Webhook Stub)</span>
                          </button>
                        ) : (
                          <span className="font-mono text-[11px] text-slate-500">
                            {tx.webhookEventId ? `Webhook ${tx.webhookEventId}` : 'Tercatat'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Webhook Stub Log */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Log Event Webhook Pembayaran Terverifikasi (Stub)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Simulasi idempotency key &amp; validasi tanda tangan HMAC server-side untuk mencegah pengkreditan ganda.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2.5 px-4 font-semibold">Event ID</th>
                    <th className="py-2.5 px-4 font-semibold">Provider Stub</th>
                    <th className="py-2.5 px-4 font-semibold">Transaksi</th>
                    <th className="py-2.5 px-4 font-semibold">Signature</th>
                    <th className="py-2.5 px-4 font-semibold">Idempotency Key</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {webhookStubs.map((wh) => (
                    <tr key={wh.id}>
                      <td className="py-2.5 px-4 font-bold text-[#0B2755]">{wh.id}</td>
                      <td className="py-2.5 px-4">{wh.provider}</td>
                      <td className="py-2.5 px-4">{wh.transactionId}</td>
                      <td className="py-2.5 px-4 text-[#117A2B]">{wh.signatureStatus}</td>
                      <td className="py-2.5 px-4 text-slate-500">{wh.idempotencyKey}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export const FINANCE_NAV_ITEMS: Array<{
  id: FinanceTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'persetujuan', label: 'Tahap 2', Icon: Landmark },
  { id: 'paket', label: 'Paket 4 Bln', Icon: Settings2 },
  { id: 'transaksi', label: 'Transaksi', Icon: Receipt },
];
