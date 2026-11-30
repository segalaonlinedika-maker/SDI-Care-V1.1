import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  MessageSquare,
  Search,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import {
  EnrollmentApplication,
  EnrollmentStatus,
  PackageConfig,
  WhatsAppReminderStub,
} from '../../types/sdiCare';
import {
  calculateEconomicScore,
  evaluateConsultationCredit,
} from '../../domain/sdiCareEngine';
import {
  EnrollmentStatusText,
  MetricBlock,
  RupiahText,
  TransactionStatusText,
} from '../ui/SharedUI';

export type AssessorTab = 'antrean' | 'kontrol' | 'wa';

interface AssessorPortalProps {
  activeTab: AssessorTab;
  applications: EnrollmentApplication[];
  packageConfig: PackageConfig;
  whatsappStubs: WhatsAppReminderStub[];
  onStage1Review: (enrollmentId: string, pass: boolean, note: string) => { ok: boolean; error?: string };
  onConfirmAttendance: (enrollmentId: string) => void;
  onCompleteProgram: (enrollmentId: string) => void;
}

export const AssessorPortal: React.FC<AssessorPortalProps> = ({
  activeTab,
  applications,
  packageConfig,
  whatsappStubs,
  onStage1Review,
  onConfirmAttendance,
  onCompleteProgram,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string>(
    applications.find((a) => a.status === EnrollmentStatus.SUBMITTED)?.id ?? applications[0]?.id ?? ''
  );
  const [reviewNote, setReviewNote] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.participantCode.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q)
      );
    });
  }, [applications, search, statusFilter]);

  const selectedApp =
    applications.find((a) => a.id === selectedId) ?? filteredApps[0] ?? applications[0];

  const selectedScore = useMemo(
    () => (selectedApp ? calculateEconomicScore(selectedApp.economicProfile) : null),
    [selectedApp]
  );

  const selectedCredit = useMemo(
    () =>
      selectedApp
        ? evaluateConsultationCredit(selectedApp.status, selectedApp.consultation, packageConfig)
        : null,
    [selectedApp, packageConfig]
  );

  const handleReviewAction = (pass: boolean) => {
    if (!selectedApp) return;
    const res = onStage1Review(selectedApp.id, pass, reviewNote);
    if (!res.ok) {
      setFeedback({ type: 'error', text: res.error ?? 'Gagal menyimpan verifikasi Tahap 1.' });
      return;
    }
    setFeedback({
      type: 'success',
      text: pass
        ? `Pengajuan ${selectedApp.id} lolos Verifikasi Tahap 1 dan diteruskan ke Pimpinan/Keuangan untuk keputusan Tahap 2.`
        : `Pengajuan ${selectedApp.id} dikembalikan untuk perbaikan berkas.`,
    });
    setReviewNote('');
  };

  const waitingStage1Count = applications.filter((a) => a.status === EnrollmentStatus.SUBMITTED).length;
  const waitingStage2Count = applications.filter((a) => a.status === EnrollmentStatus.STAGE1_VERIFIED).length;
  const activeCount = applications.filter((a) => a.status === EnrollmentStatus.ENROLLED_ACTIVE).length;
  const blockedWaCount = whatsappStubs.filter((w) => w.deliveryState === 'BLOCKED_NO_OPT_IN').length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500">
          Portal Admin / Asesor · Verifikasi Tahap 1 &amp; Pendampingan Buku Kontrol
        </p>
        <h1 className="text-2xl font-bold text-[#0B2755] tracking-tight mt-1">
          {activeTab === 'antrean' && 'Antrean Verifikasi Tahap 1 & Skor Transparan'}
          {activeTab === 'kontrol' && 'Konfirmasi Kehadiran & Monitoring 120 Hari'}
          {activeTab === 'wa' && 'Log Stub Pengingat WhatsApp Berizin (Opt-In)'}
        </h1>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricBlock
          label="Menunggu Verifikasi Tahap 1"
          value={waitingStage1Count}
          subtext="Perlu pemeriksaan berkas & wawancara"
          tone="red"
        />
        <MetricBlock
          label="Diteruskan ke Tahap 2"
          value={waitingStage2Count}
          subtext="Menunggu keputusan Pimpinan/Keuangan"
          tone="navy"
        />
        <MetricBlock
          label="Peserta Aktif 120 Hari"
          value={activeCount}
          subtext="Sedang menjalani buku kontrol"
          tone="green"
        />
        <MetricBlock
          label="WA Diblokir (Tanpa Opt-In)"
          value={blockedWaCount}
          subtext="Kepatuhan izin komunikasi otomatis"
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

      {/* ==================== TAB 1: ANTREAN VERIFIKASI TAHAP 1 ==================== */}
      {activeTab === 'antrean' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Application Queue */}
          <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-100 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Cari pengajuan peserta"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari nama, kode, atau kota..."
                  className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {[
                  { key: 'ALL', label: 'Semua' },
                  { key: EnrollmentStatus.SUBMITTED, label: 'Tahap 1' },
                  { key: EnrollmentStatus.STAGE1_VERIFIED, label: 'Lolos T1' },
                  { key: EnrollmentStatus.ENROLLED_ACTIVE, label: 'Aktif' },
                  { key: EnrollmentStatus.COMPLETED, label: 'Alumni' },
                ].map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setStatusFilter(f.key)}
                    className={`min-h-[34px] px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 ${
                      statusFilter === f.key
                        ? 'bg-[#0B2755] text-white'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
              {filteredApps.map((app) => {
                const sc = calculateEconomicScore(app.economicProfile);
                const isSelected = selectedApp?.id === app.id;
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(app.id);
                      setFeedback(null);
                    }}
                    className={`w-full text-left p-4 transition-colors space-y-1.5 ${
                      isSelected ? 'bg-[#F0F4FA]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-[#0B2755]">{app.participantCode}</span>
                      <span className="font-mono font-semibold text-slate-700">Skor {sc.totalScore}/100</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {app.fullName} · {app.city}
                    </p>
                    <EnrollmentStatusText status={app.status} />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Right: Selected Application Transparent Score & Stage 1 Form */}
          {selectedApp && selectedScore && selectedCredit && (
            <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-mono text-slate-500">
                    {selectedApp.id} · {selectedApp.participantCode} · Kohort {selectedApp.cohortId}
                  </p>
                  <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                    {selectedApp.fullName} ({selectedApp.age} thn, {selectedApp.city})
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    {selectedApp.diabetesType} · HbA1c awal {selectedApp.baselineHbA1c}% · WA Opt-In:{' '}
                    <strong>{selectedApp.consent.whatsappReminderOptIn ? 'Ya' : 'Tidak'}</strong>
                  </p>
                </div>
                <EnrollmentStatusText status={selectedApp.status} />
              </div>

              {/* Transparent Economic Score Breakdown */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3 className="text-sm font-bold text-[#0B2755]">
                    Rekomendasi Skor Ekonomi Transparan ({selectedScore.totalScore} / 100)
                  </h3>
                  <span className="text-xs font-semibold text-[#117A2B]">
                    {selectedScore.recommendationLabel}
                  </span>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2.5 px-3 font-semibold">Komponen Penilaian</th>
                        <th className="py-2.5 px-3 font-semibold">Data Tercatat</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Bobot Skor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedScore.factors.map((f) => (
                        <tr key={f.key}>
                          <td className="py-2.5 px-3 font-medium text-slate-800">{f.label}</td>
                          <td className="py-2.5 px-3 text-slate-600">{f.rawSummary}</td>
                          <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#0B2755]">
                            {f.points} / {f.maxPoints}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="bg-[#FEF2F2] border border-[#F5C2C4] rounded-lg p-3 flex items-start gap-2 text-xs text-[#C81E25]">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <p>{selectedScore.governanceNote}</p>
                </div>
              </div>

              {/* Demo Documents & Consultation Payment Snapshot */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-2">
                  <p className="font-bold text-slate-900">Berkas Demo ({selectedApp.documents.length})</p>
                  {selectedApp.documents.map((doc) => (
                    <div key={doc.id} className="flex items-center justify-between gap-2">
                      <span className="truncate text-slate-700">
                        {doc.docType}: {doc.fileName}
                      </span>
                      <span className={doc.verifiedByAssessor ? 'text-[#117A2B] font-semibold' : 'text-amber-700'}>
                        {doc.verifiedByAssessor ? 'Valid' : 'Perlu Cek'}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-2">
                  <p className="font-bold text-slate-900">Status Konsultasi Awal</p>
                  <p className="text-slate-700">
                    Mode: <strong>{selectedApp.consultation.mode}</strong> (
                    <RupiahText amount={selectedApp.consultation.feeAmount} />)
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-slate-600">Pembayaran:</span>
                    <TransactionStatusText status={selectedApp.consultation.paymentStatus} />
                  </div>
                  <p className="text-slate-600">
                    Kehadiran: <strong>{selectedApp.consultation.attendanceConfirmed ? 'Hadir' : 'Belum'}</strong>
                  </p>
                </div>
              </div>

              {/* Stage 1 Decision Controls */}
              {selectedApp.status === EnrollmentStatus.SUBMITTED ? (
                <div className="border-t border-slate-100 pt-4 space-y-3">
                  <label htmlFor="stage1-note" className="block text-xs font-bold text-slate-800">
                    Catatan Verifikasi Tahap 1 (Wajib diisi untuk Audit Trail)
                  </label>
                  <textarea
                    id="stage1-note"
                    rows={3}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Tuliskan hasil pemeriksaan berkas, validasi ekonomi, dan rekomendasi untuk Pimpinan Tahap 2..."
                    className="w-full p-3 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                  />
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => handleReviewAction(true)}
                      className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435]"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Lolos Verifikasi Tahap 1</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReviewAction(false)}
                      className="min-h-[44px] px-4 py-2 rounded-lg border border-amber-600 text-amber-800 bg-white text-xs font-semibold hover:bg-amber-50"
                    >
                      Minta Revisi Berkas
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <p>
                    <strong>Catatan Tahap 1:</strong>{' '}
                    {selectedApp.verification.stage1Note ?? 'Belum ada catatan Tahap 1.'}
                  </p>
                  <p className="mt-1 text-slate-500">
                    Keputusan persetujuan subsidi Tahap 2 hanya dapat dilakukan oleh peran Pimpinan / Keuangan.
                  </p>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {/* ==================== TAB 2: KONFIRMASI KEHADIRAN & BUKU KONTROL ==================== */}
      {activeTab === 'kontrol' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Konfirmasi Kehadiran Pendampingan &amp; Progres 120 Hari
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Konfirmasi kehadiran peserta menjadi syarat ke-3 pengkreditan biaya konsultasi ke tagihan Bulan 1 tanpa double charge.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Peserta</th>
                  <th className="py-3 px-4 font-semibold">Status Program</th>
                  <th className="py-3 px-4 font-semibold">Konsultasi &amp; Bayar</th>
                  <th className="py-3 px-4 font-semibold">Kehadiran</th>
                  <th className="py-3 px-4 font-semibold">Progres</th>
                  <th className="py-3 px-4 font-semibold">Aksi Pendamping</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{app.fullName}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {app.participantCode} · {app.cohortId}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <EnrollmentStatusText status={app.status} />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-medium text-slate-800">{app.consultation.mode}</span>
                      <div className="mt-0.5">
                        <TransactionStatusText status={app.consultation.paymentStatus} />
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold whitespace-nowrap">
                      {app.consultation.attendanceConfirmed ? (
                        <span className="text-[#117A2B]">Sudah Hadir</span>
                      ) : (
                        <span className="text-slate-500">Belum Konfirmasi</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums whitespace-nowrap">
                      Hari {app.currentProgramDay} / {packageConfig.programDays}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {app.status === EnrollmentStatus.APPROVED_SUBSIDY && (
                        <button
                          type="button"
                          onClick={() => onConfirmAttendance(app.id)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0B2755] text-white font-semibold hover:bg-[#13366E]"
                        >
                          <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Konfirmasi Hadir &amp; Aktifkan</span>
                        </button>
                      )}
                      {app.status === EnrollmentStatus.ENROLLED_ACTIVE && (
                        <button
                          type="button"
                          onClick={() => onCompleteProgram(app.id)}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#117A2B] text-white font-semibold hover:bg-[#169435]"
                        >
                          Tandai Selesai 120 Hari
                        </button>
                      )}
                      {app.status === EnrollmentStatus.COMPLETED && (
                        <span className="text-[#117A2B] font-semibold">Alumni Lulus</span>
                      )}
                      {(app.status === EnrollmentStatus.SUBMITTED ||
                        app.status === EnrollmentStatus.STAGE1_VERIFIED) && (
                        <span className="text-slate-400">Menunggu Verifikasi</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ==================== TAB 3: STUB PENGINGAT WHATSAPP BERIZIN ==================== */}
      {activeTab === 'wa' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Antrean Stub Pengingat WhatsApp Berizin (Opt-In Enforcement)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Tidak ada pengiriman pesan asli di prototipe ini. Setiap pesan wajib memeriksa flag izin eksplisit <code className="font-mono">optInVerified</code>; bila false otomatis berstatus <code className="font-mono">BLOCKED_NO_OPT_IN</code>.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4 font-semibold">ID Stub</th>
                  <th className="py-3 px-4 font-semibold">Kode Peserta</th>
                  <th className="py-3 px-4 font-semibold">Tujuan</th>
                  <th className="py-3 px-4 font-semibold">Template Resmi</th>
                  <th className="py-3 px-4 font-semibold">Izin Opt-In</th>
                  <th className="py-3 px-4 font-semibold">Status Stub</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {whatsappStubs.map((wa) => (
                  <tr key={wa.id}>
                    <td className="py-3 px-4 font-mono font-semibold text-[#0B2755]">{wa.id}</td>
                    <td className="py-3 px-4 font-mono">{wa.participantCode}</td>
                    <td className="py-3 px-4 font-medium">{wa.purpose.replace(/_/g, ' ')}</td>
                    <td className="py-3 px-4 font-mono text-slate-600">{wa.templateName}</td>
                    <td className="py-3 px-4 font-semibold">
                      {wa.optInVerified ? (
                        <span className="text-[#117A2B]">Opt-In Valid</span>
                      ) : (
                        <span className="text-[#C81E25]">Tidak Opt-In</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold">
                      <span
                        className={
                          wa.deliveryState === 'BLOCKED_NO_OPT_IN' ? 'text-[#C81E25]' : 'text-[#0B2755]'
                        }
                      >
                        {wa.deliveryState}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};

export const ASSESSOR_NAV_ITEMS: Array<{
  id: AssessorTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'antrean', label: 'Verifikasi T1', Icon: ClipboardCheck },
  { id: 'kontrol', label: 'Kehadiran', Icon: CalendarCheck },
  { id: 'wa', label: 'WA Opt-In', Icon: MessageSquare },
];
