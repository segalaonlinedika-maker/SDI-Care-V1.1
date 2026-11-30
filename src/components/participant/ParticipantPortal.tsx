import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileUp,
  HeartHandshake,
  Lock,
  PauseCircle,
  PlayCircle,
  Save,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  AlumniCommitmentStatus,
  AssessmentDraft,
  ConsultationMode,
  DemoUser,
  DonationFrequency,
  EnrollmentApplication,
  EnrollmentStatus,
  FinancialTransaction,
  MonthlyInvoice,
  PackageConfig,
  UploadedDemoFile,
  UserRole,
} from '../../types/sdiCare';
import {
  MIN_ALUMNI_DONATION_IDR,
  calculateEconomicScore,
  evaluateConsultationCredit,
  filterApplicationsForRole,
  formatIDR,
  getTransactionCategoryIndonesian,
  shouldGenerateAlumniReminderOrBill,
} from '../../domain/sdiCareEngine';
import {
  AlumniStatusText,
  EmptyState,
  EnrollmentStatusText,
  MetricBlock,
  RupiahText,
  TransactionStatusText,
} from '../ui/SharedUI';

export type ParticipantTab = 'dashboard' | 'asesmen' | 'kontrol' | 'tagihan' | 'alumni';

interface ParticipantPortalProps {
  activeTab: ParticipantTab;
  onChangeTab: (tab: ParticipantTab) => void;
  currentUser: DemoUser;
  applications: EnrollmentApplication[];
  invoices: MonthlyInvoice[];
  transactions: FinancialTransaction[];
  packageConfig: PackageConfig;
  draft: AssessmentDraft;
  onUpdateDraft: (patch: Partial<AssessmentDraft>) => void;
  onSubmitDraft: () => { ok: boolean; error?: string; enrollmentId?: string };
  onUpdateControlBook: (
    enrollmentId: string,
    entryId: string,
    patch: {
      completed: boolean;
      fastingGlucoseMgDl?: number;
      postPrandialMgDl?: number;
      mentorNote?: string;
    }
  ) => void;
  onPayInvoiceDemo: (invoiceId: string) => void;
  onCompleteProgramDemo: (enrollmentId: string) => void;
  onSaveAlumniCommitment: (
    enrollmentId: string,
    payload: {
      amount: number;
      frequency: DonationFrequency;
      preferredDayOfMonth: number;
      reminderEnabled: boolean;
    }
  ) => { ok: boolean; error?: string };
  onChangeAlumniStatus: (
    enrollmentId: string,
    status: AlumniCommitmentStatus.PAUSED | AlumniCommitmentStatus.ACTIVE | AlumniCommitmentStatus.STOPPED
  ) => void;
  onRecordAlumniDonationDemo: (enrollmentId: string, amount: number) => void;
}

export const ParticipantPortal: React.FC<ParticipantPortalProps> = ({
  activeTab,
  onChangeTab,
  currentUser,
  applications,
  invoices,
  transactions,
  packageConfig,
  draft,
  onUpdateDraft,
  onSubmitDraft,
  onUpdateControlBook,
  onPayInvoiceDemo,
  onCompleteProgramDemo,
  onSaveAlumniCommitment,
  onChangeAlumniStatus,
  onRecordAlumniDonationDemo,
}) => {
  // Strict Participant Isolation: ONLY own records are ever visible here
  const myApps = useMemo(
    () => filterApplicationsForRole(applications, UserRole.PESERTA, currentUser.participantId),
    [applications, currentUser.participantId]
  );
  const primaryApp = myApps[0];

  const myInvoices = useMemo(
    () =>
      primaryApp
        ? invoices
            .filter((i) => i.enrollmentId === primaryApp.id && i.participantId === currentUser.participantId)
            .sort((a, b) => a.monthIndex - b.monthIndex)
        : [],
    [invoices, primaryApp, currentUser.participantId]
  );

  const myTransactions = useMemo(
    () => transactions.filter((t) => t.participantId === currentUser.participantId),
    [transactions, currentUser.participantId]
  );

  const [submitFeedback, setSubmitFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [uploadDocType, setUploadDocType] = useState<UploadedDemoFile['docType']>('KTP');
  const [controlInputs, setControlInputs] = useState<Record<string, { gdp: string; gd2pp: string; note: string }>>({});

  // Alumni voluntary donation state
  const [editingAlumni, setEditingAlumni] = useState(false);
  const [alumniAmount, setAlumniAmount] = useState<string>('150000');
  const [alumniFrequency, setAlumniFrequency] = useState<DonationFrequency>(DonationFrequency.BULANAN);
  const [alumniDay, setAlumniDay] = useState<number>(10);
  const [alumniReminder, setAlumniReminder] = useState<boolean>(true);
  const [alumniMsg, setAlumniMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const draftScore = useMemo(
    () => calculateEconomicScore(draft.economicProfile),
    [draft.economicProfile]
  );

  const creditEval = useMemo(
    () =>
      primaryApp
        ? evaluateConsultationCredit(primaryApp.status, primaryApp.consultation, packageConfig)
        : null,
    [primaryApp, packageConfig]
  );

  const handleAddDemoFile = (fileFromInput?: File) => {
    const fileName =
      fileFromInput?.name ??
      `${uploadDocType.toLowerCase()}_${(draft.fullName || 'peserta').toLowerCase().replace(/\s+/g, '_')}_demo.pdf`;
    const fileSizeKb = fileFromInput ? Math.max(12, Math.round(fileFromInput.size / 1024)) : 240;
    const mimeType = fileFromInput?.type || 'application/pdf';

    const newFile: UploadedDemoFile = {
      id: `doc-demo-${Date.now()}`,
      docType: uploadDocType,
      fileName,
      fileSizeKb,
      mimeType,
      uploadedAt: new Date().toISOString(),
      verifiedByAssessor: false,
    };
    onUpdateDraft({ documents: [...draft.documents, newFile] });
  };

  const handleRemoveDemoFile = (docId: string) => {
    onUpdateDraft({ documents: draft.documents.filter((d) => d.id !== docId) });
  };

  const handleFinalSubmit = () => {
    const res = onSubmitDraft();
    if (!res.ok) {
      setSubmitFeedback({ type: 'error', text: res.error ?? 'Gagal mengirim pengajuan.' });
      return;
    }
    setSubmitFeedback({
      type: 'success',
      text: `Pengajuan ${res.enrollmentId} berhasil dikirim dengan status Menunggu Verifikasi Tahap 1 (tidak disetujui otomatis).`,
    });
    onChangeTab('dashboard');
  };

  const handleSaveAlumni = (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryApp) return;
    const parsed = Number(alumniAmount);
    const res = onSaveAlumniCommitment(primaryApp.id, {
      amount: parsed,
      frequency: alumniFrequency,
      preferredDayOfMonth: alumniDay,
      reminderEnabled: alumniReminder,
    });
    if (!res.ok) {
      setAlumniMsg({ type: 'error', text: res.error ?? 'Gagal menyimpan komitmen.' });
      return;
    }
    setAlumniMsg({
      type: 'success',
      text: 'Komitmen donasi alumni sukarela tersimpan. Anda dapat menjeda, mengubah, atau menghentikannya kapan saja.',
    });
    setEditingAlumni(false);
  };

  const startEditAlumni = () => {
    if (!primaryApp) return;
    const cur = primaryApp.alumniCommitment;
    setAlumniAmount(String(cur.amount >= MIN_ALUMNI_DONATION_IDR ? cur.amount : 150000));
    setAlumniFrequency(cur.frequency);
    setAlumniDay(cur.preferredDayOfMonth || 10);
    setAlumniReminder(cur.reminderEnabled);
    setEditingAlumni(true);
    setAlumniMsg(null);
  };

  return (
    <div className="space-y-6">
      {/* Header summary & Isolation note */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#117A2B]" aria-hidden="true" />
            <span>Portal Peserta Terisolasi · Hanya menampilkan data akun Anda ({currentUser.email})</span>
          </p>
          <h1 className="text-2xl font-bold text-[#0B2755] tracking-tight mt-1">
            {activeTab === 'dashboard' && 'Dashboard Program 120 Hari'}
            {activeTab === 'asesmen' && 'Formulir Asesmen Multi-Step (Autosave)'}
            {activeTab === 'kontrol' && 'Jadwal Buku Kontrol 120 Hari'}
            {activeTab === 'tagihan' && 'Tagihan Kontribusi & Kredit Konsultasi'}
            {activeTab === 'alumni' && 'Donasi Alumni Sukarela'}
          </h1>
        </div>
        {primaryApp && (
          <div className="text-left sm:text-right">
            <p className="text-xs font-mono text-slate-500">
              {primaryApp.id} · {primaryApp.participantCode}
            </p>
            <div className="mt-0.5">
              <EnrollmentStatusText status={primaryApp.status} />
            </div>
          </div>
        )}
      </div>

      {submitFeedback && (
        <div
          role={submitFeedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            submitFeedback.type === 'error'
              ? 'bg-[#FEF2F2] border-[#F5C2C4] text-[#C81E25]'
              : 'bg-[#EDF8F0] border-[#C2E5CA] text-[#117A2B]'
          }`}
        >
          {submitFeedback.text}
        </div>
      )}

      {/* ==================== TAB 1: DASHBOARD 120 HARI ==================== */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          {!primaryApp ? (
            <EmptyState
              title="Belum Ada Pengajuan Program 120 Hari"
              description="Lengkapi formulir asesmen multi-step dengan fitur autosave untuk mengajukan pendampingan diabetes bersubsidi."
              actionLabel="Mulai Formulir Asesmen"
              onAction={() => onChangeTab('asesmen')}
            />
          ) : (
            <>
              {/* 4 KPI Metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricBlock
                  label="Progres Program"
                  value={`Hari ${primaryApp.currentProgramDay} / ${packageConfig.programDays}`}
                  subtext={`${Math.round((primaryApp.currentProgramDay / packageConfig.programDays) * 100)}% dari target 4 bulan`}
                  tone="navy"
                />
                <MetricBlock
                  label="HbA1c Awal → Terbaru"
                  value={`${primaryApp.baselineHbA1c}% → ${primaryApp.latestHbA1c ?? '-'}%`}
                  subtext={
                    primaryApp.latestHbA1c
                      ? `Penurunan ${(primaryApp.baselineHbA1c - primaryApp.latestHbA1c).toFixed(1)}%`
                      : 'Menunggu hasil lab evaluasi'
                  }
                  tone="green"
                />
                <MetricBlock
                  label="Sesi Buku Kontrol"
                  value={`${primaryApp.controlBook.filter((c) => c.completed).length} / ${primaryApp.controlBook.length}`}
                  subtext="Kunjungan & konseling tercatat"
                />
                <MetricBlock
                  label="Sisa Tagihan Bulan 1"
                  value={<RupiahText amount={creditEval?.month1RemainingAfterCredit ?? 1_000_000} />}
                  subtext={
                    creditEval?.eligible
                      ? `Kredit ${primaryApp.consultation.mode} ${formatIDR(creditEval.creditAmount)} aktif (1x)`
                      : 'Kredit belum memenuhi 3 syarat'
                  }
                  tone={creditEval?.eligible ? 'green' : 'default'}
                />
              </div>

              {/* 120-Day Progress Bar + Status Verification Timeline */}
              <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">Linimasa 120 Hari &amp; Verifikasi Dua Tahap</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Kohort {primaryApp.cohortId} · Diabetes {primaryApp.diabetesType} · Mulai{' '}
                      {primaryApp.programStartDate ?? 'Menunggu aktivasi'}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeTab('kontrol')}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                    >
                      Buka Buku Kontrol
                    </button>
                    {primaryApp.status === EnrollmentStatus.ENROLLED_ACTIVE && (
                      <button
                        type="button"
                        onClick={() => onCompleteProgramDemo(primaryApp.id)}
                        className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435] whitespace-nowrap"
                      >
                        Simulasi Selesai 120 Hari (COMPLETED)
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress bar */}
                <div className="space-y-2">
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#117A2B] rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(100, Math.round((primaryApp.currentProgramDay / packageConfig.programDays) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-4 text-[11px] font-mono text-slate-500">
                    <span>Bulan 1 (H1–30)</span>
                    <span>Bulan 2 (H31–60)</span>
                    <span>Bulan 3 (H61–90)</span>
                    <span className="text-right">Bulan 4 (H91–120)</span>
                  </div>
                </div>

                {/* Two-stage verification audit */}
                <div className="border-t border-slate-100 pt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200/80 space-y-1">
                    <p className="text-xs font-semibold text-[#0B2755]">Verifikasi Tahap 1 (Admin / Asesor)</p>
                    <p className="text-xs text-slate-700">
                      {primaryApp.verification.stage1AssessorName
                        ? `${primaryApp.verification.stage1AssessorName} · ${primaryApp.verification.stage1Passed ? 'Lolos Tahap 1' : 'Perlu Revisi'}`
                        : 'Menunggu peninjauan berkas dan wawancara asesor.'}
                    </p>
                    {primaryApp.verification.stage1Note && (
                      <p className="text-xs text-slate-500 leading-relaxed">{primaryApp.verification.stage1Note}</p>
                    )}
                  </div>
                  <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200/80 space-y-1">
                    <p className="text-xs font-semibold text-[#0B2755]">Persetujuan Tahap 2 (Pimpinan / Keuangan)</p>
                    <p className="text-xs text-slate-700">
                      {primaryApp.verification.stage2ApproverName
                        ? `${primaryApp.verification.stage2ApproverName} · ${primaryApp.verification.stage2Approved ? 'Subsidi 80% Disetujui' : 'Belum Disetujui'}`
                        : 'Menunggu keputusan manusia Tahap 2 (tidak pernah otomatis dari skor).'}
                    </p>
                    {primaryApp.verification.stage2Note && (
                      <p className="text-xs text-slate-500 leading-relaxed">{primaryApp.verification.stage2Note}</p>
                    )}
                  </div>
                </div>
              </section>

              {/* Conditional Voluntary Alumni Invitation ONLY when COMPLETED */}
              {primaryApp.status === EnrollmentStatus.COMPLETED && (
                <section
                  aria-label="Ajakan Donasi Alumni Sukarela"
                  className="bg-[#EDF8F0] border border-[#B8E2C2] rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-[#117A2B]">
                      <HeartHandshake className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <h2 className="text-base font-bold">
                        Selamat Lulus Program 120 Hari — Ajakan Donasi Alumni Sukarela
                      </h2>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed max-w-2xl">
                      Program ini 100% sukarela dan terpisah sepenuhnya dari subsidi maupun biaya pendampingan Anda.
                      Bila tidak memilih opt-in, sistem tidak membuat tagihan atau pengingat apa pun.
                    </p>
                    <AlumniStatusText status={primaryApp.alumniCommitment.status} />
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeTab('alumni')}
                    className="min-h-[44px] px-4 py-2.5 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435] whitespace-nowrap shrink-0"
                  >
                    Kelola Pilihan Alumni
                  </button>
                </section>
              )}

              {/* My Applications list */}
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-3">
                  <h2 className="text-base font-bold text-slate-900">Daftar Pengajuan Saya</h2>
                  <button
                    type="button"
                    onClick={() => onChangeTab('asesmen')}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#0B2755] text-white text-xs font-semibold hover:bg-[#13366E] whitespace-nowrap"
                  >
                    + Pengajuan Baru (Demo)
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {myApps.map((app) => (
                    <div key={app.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-[#0B2755]">{app.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>Konsultasi {app.consultation.mode}</span>
                          <span aria-hidden="true">·</span>
                          <span>Diajukan {app.submittedAt?.slice(0, 10) ?? '-'}</span>
                        </div>
                        <p className="text-sm font-semibold text-slate-900">
                          {app.fullName} — {app.city} ({app.diabetesType}, HbA1c {app.baselineHbA1c}%)
                        </p>
                      </div>
                      <EnrollmentStatusText status={app.status} />
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* ==================== TAB 2: MULTI-STEP ASSESSMENT (AUTOSAVE) ==================== */}
      {activeTab === 'asesmen' && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
          {/* Stepper header + Autosave status */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 flex-wrap">
              {[1, 2, 3, 4, 5].map((stepNum) => (
                <button
                  key={stepNum}
                  type="button"
                  onClick={() => onUpdateDraft({ step: stepNum })}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    draft.step === stepNum
                      ? 'bg-[#0B2755] text-white'
                      : draft.step > stepNum
                        ? 'bg-[#EDF8F0] text-[#117A2B]'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  Langkah {stepNum}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#117A2B] font-medium">
              <Save className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {draft.lastSavedAt
                  ? `Autosave tersimpan ${new Date(draft.lastSavedAt).toLocaleTimeString('id-ID')}`
                  : 'Autosave aktif (lokal browser)'}
              </span>
            </div>
          </div>

          {/* Step 1: Identitas & Kontak */}
          {draft.step === 1 && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-900">Langkah 1: Identitas Peserta (Data Demo)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="as-name" className="block text-xs font-semibold text-slate-700">
                    Nama Lengkap (Demo)
                  </label>
                  <input
                    id="as-name"
                    type="text"
                    value={draft.fullName}
                    onChange={(e) => onUpdateDraft({ fullName: e.target.value })}
                    placeholder="Contoh: Rahmat Hidayat"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="as-age" className="block text-xs font-semibold text-slate-700">
                    Usia (Tahun)
                  </label>
                  <input
                    id="as-age"
                    type="number"
                    min={15}
                    max={95}
                    value={draft.age}
                    onChange={(e) => onUpdateDraft({ age: Number(e.target.value) })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="as-city" className="block text-xs font-semibold text-slate-700">
                    Kota / Kabupaten Domisili
                  </label>
                  <input
                    id="as-city"
                    type="text"
                    value={draft.city}
                    onChange={(e) => onUpdateDraft({ city: e.target.value })}
                    placeholder="Bandung / Surabaya / Semarang"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="as-phone" className="block text-xs font-semibold text-slate-700">
                    Nomor WhatsApp (Demo)
                  </label>
                  <input
                    id="as-phone"
                    type="tel"
                    value={draft.phone}
                    onChange={(e) => onUpdateDraft({ phone: e.target.value })}
                    placeholder="0812-0000-8899"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Profil Klinis & Pilihan Konsultasi Awal */}
          {draft.step === 2 && (
            <div className="space-y-5">
              <h2 className="text-base font-bold text-slate-900">
                Langkah 2: Profil Klinis Diabetes &amp; Mode Konsultasi Awal
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="as-dtype" className="block text-xs font-semibold text-slate-700">
                    Kategori Diabetes
                  </label>
                  <select
                    id="as-dtype"
                    value={draft.diabetesType}
                    onChange={(e) =>
                      onUpdateDraft({
                        diabetesType: e.target.value as EnrollmentApplication['diabetesType'],
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                  >
                    <option value="Tipe 2">Diabetes Melitus Tipe 2</option>
                    <option value="Tipe 1">Diabetes Melitus Tipe 1</option>
                    <option value="Gestasional">Diabetes Gestasional</option>
                    <option value="Prediabetes Risiko Tinggi">Prediabetes Risiko Tinggi</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="as-hba1c" className="block text-xs font-semibold text-slate-700">
                    Hasil HbA1c Terakhir (%)
                  </label>
                  <input
                    id="as-hba1c"
                    type="number"
                    step="0.1"
                    min={4.5}
                    max={18}
                    value={draft.baselineHbA1c}
                    onChange={(e) => onUpdateDraft({ baselineHbA1c: Number(e.target.value) })}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700">
                  Pilih Mode Konsultasi Awal (Dibayar di Muka, Dikreditkan ke Bulan 1 Setelah 3 Syarat Terpenuhi)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onUpdateDraft({ consultationMode: ConsultationMode.ONLINE })}
                    className={`p-4 rounded-xl border text-left transition-colors ${
                      draft.consultationMode === ConsultationMode.ONLINE
                        ? 'border-[#0B2755] bg-[#F0F4FA]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#0B2755]">
                      Konsultasi ONLINE — <RupiahText amount={packageConfig.onlineConsultationFee} />
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Bila lolos verifikasi, subsidi 80% disetujui, &amp; hadir pendampingan, dikreditkan ke Bulan 1 (sisa Rp 800.000).
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateDraft({ consultationMode: ConsultationMode.OFFLINE })}
                    className={`p-4 rounded-xl border text-left transition-colors ${
                      draft.consultationMode === ConsultationMode.OFFLINE
                        ? 'border-[#0B2755] bg-[#F0F4FA]'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-bold text-[#0B2755]">
                      Konsultasi OFFLINE — <RupiahText amount={packageConfig.offlineConsultationFee} />
                    </p>
                    <p className="text-xs text-slate-600 mt-1">
                      Bila lolos verifikasi, subsidi 80% disetujui, &amp; hadir pendampingan, dikreditkan ke Bulan 1 (sisa Rp 700.000).
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Asesmen Sosial-Ekonomi Transparan */}
          {draft.step === 3 && (
            <div className="space-y-5">
              <h2 className="text-base font-bold text-slate-900">
                Langkah 3: Asesmen Sosial-Ekonomi (Transparan &amp; Non-Otomatis)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label htmlFor="as-income" className="block text-xs font-semibold text-slate-700">
                    Penghasilan Rumah Tangga / Bulan (Rp)
                  </label>
                  <input
                    id="as-income"
                    type="number"
                    step={100000}
                    min={0}
                    value={draft.economicProfile.monthlyHouseholdIncome}
                    onChange={(e) =>
                      onUpdateDraft({
                        economicProfile: {
                          ...draft.economicProfile,
                          monthlyHouseholdIncome: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="as-deps" className="block text-xs font-semibold text-slate-700">
                    Jumlah Tanggungan Keluarga
                  </label>
                  <input
                    id="as-deps"
                    type="number"
                    min={0}
                    max={15}
                    value={draft.economicProfile.dependentsCount}
                    onChange={(e) =>
                      onUpdateDraft({
                        economicProfile: {
                          ...draft.economicProfile,
                          dependentsCount: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="as-housing" className="block text-xs font-semibold text-slate-700">
                    Status Hunian
                  </label>
                  <select
                    id="as-housing"
                    value={draft.economicProfile.housingStatus}
                    onChange={(e) =>
                      onUpdateDraft({
                        economicProfile: {
                          ...draft.economicProfile,
                          housingStatus: e.target.value as EnrollmentApplication['economicProfile']['housingStatus'],
                        },
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="MENUMPANG_SEWA">Menumpang / Sewa Harian</option>
                    <option value="KONTRAK_SEDERHANA">Kontrak / Kos Sederhana</option>
                    <option value="MILIK_SENDIRI_KPR">Milik Sendiri (Cicilan KPR)</option>
                    <option value="MILIK_SENDIRI_LUNAS">Milik Sendiri (Lunas)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="as-ins" className="block text-xs font-semibold text-slate-700">
                    Jaminan Kesehatan
                  </label>
                  <select
                    id="as-ins"
                    value={draft.economicProfile.insuranceStatus}
                    onChange={(e) =>
                      onUpdateDraft({
                        economicProfile: {
                          ...draft.economicProfile,
                          insuranceStatus: e.target.value as EnrollmentApplication['economicProfile']['insuranceStatus'],
                        },
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                  >
                    <option value="TIDAK_ADA">Belum Memiliki Jaminan</option>
                    <option value="BPJS_PBI">BPJS PBI (Penerima Bantuan Iuran)</option>
                    <option value="BPJS_MANDIRI">BPJS Mandiri</option>
                    <option value="SWASTA">Asuransi Swasta / Perusahaan</option>
                  </select>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="as-medcost" className="block text-xs font-semibold text-slate-700">
                    Estimasi Biaya Pengobatan / Cek Gula Darah per Bulan (Rp)
                  </label>
                  <input
                    id="as-medcost"
                    type="number"
                    step={50000}
                    min={0}
                    value={draft.economicProfile.monthlyDiabetesExpense}
                    onChange={(e) =>
                      onUpdateDraft({
                        economicProfile: {
                          ...draft.economicProfile,
                          monthlyDiabetesExpense: Number(e.target.value),
                        },
                      })
                    }
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                  />
                </div>
              </div>

              {/* Transparent score preview */}
              <div className="p-4 rounded-xl bg-[#F6F8FB] border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <p className="text-xs font-bold text-[#0B2755]">
                    Pratinjau Indikator Skor Ekonomi Transparan: <span className="font-mono">{draftScore.totalScore} / 100</span>
                  </p>
                  <span className="text-xs font-semibold text-[#117A2B]">{draftScore.recommendationLabel}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {draftScore.factors.map((f) => (
                    <div key={f.key} className="flex items-center justify-between gap-2 py-1 border-b border-slate-200/70">
                      <span className="text-slate-600">{f.label}</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {f.points}/{f.maxPoints}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-[#C81E25] font-medium leading-relaxed">
                  {draftScore.governanceNote}
                </p>
              </div>
            </div>
          )}

          {/* Step 4: Unggah Berkas Demo */}
          {draft.step === 4 && (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-slate-900">Langkah 4: Unggah Berkas Demo</h2>
              <p className="text-xs text-slate-600">
                Simulasi unggah dokumen pendukung (hanya menyimpan nama &amp; ukuran metadata lokal — jangan unggah KTP/lab asli pada prototipe ini).
              </p>

              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  aria-label="Jenis Dokumen Demo"
                  value={uploadDocType}
                  onChange={(e) => setUploadDocType(e.target.value as UploadedDemoFile['docType'])}
                  className="min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="KTP">Identitas / KTP (Demo)</option>
                  <option value="KK">Kartu Keluarga (Demo)</option>
                  <option value="BUKTI_PENGHASILAN">Bukti Penghasilan / SKTM (Demo)</option>
                  <option value="HASIL_LAB">Hasil Lab HbA1c / Gula Darah (Demo)</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleAddDemoFile()}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#0B2755] text-white text-xs font-semibold hover:bg-[#13366E] whitespace-nowrap"
                >
                  <FileUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Tambahkan Berkas Simulasi</span>
                </button>
                <label className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap">
                  <span>Pilih File Lokal (Metadata)</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleAddDemoFile(f);
                    }}
                  />
                </label>
              </div>

              {draft.documents.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 border border-dashed border-slate-300 rounded-xl text-center">
                  Belum ada berkas demo yang ditambahkan. Tambahkan minimal 1 berkas simulasi.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {draft.documents.map((doc) => (
                    <li key={doc.id} className="p-3.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{doc.fileName}</p>
                        <p className="text-slate-500 font-mono">
                          {doc.docType} · {doc.fileSizeKb} KB · {doc.mimeType}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveDemoFile(doc.id)}
                        aria-label={`Hapus berkas ${doc.fileName}`}
                        className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-[#C81E25] hover:bg-[#FEF2F2]"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Step 5: Tinjau, Consent & Kirim */}
          {draft.step === 5 && (
            <div className="space-y-5">
              <h2 className="text-base font-bold text-slate-900">Langkah 5: Tinjau Ringkasan &amp; Persetujuan</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#F6F8FB] border border-slate-200 rounded-xl p-4">
                <div>
                  <p className="text-slate-500">Peserta &amp; Kontak</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {draft.fullName || '(Belum diisi)'} ({draft.age} thn) · {draft.city}
                  </p>
                  <p className="font-mono text-slate-600">{draft.phone || '-'}</p>
                </div>
                <div>
                  <p className="text-slate-500">Klinis &amp; Konsultasi Awal</p>
                  <p className="font-semibold text-slate-900 mt-0.5">
                    {draft.diabetesType} · HbA1c {draft.baselineHbA1c}%
                  </p>
                  <p className="font-mono text-[#0B2755]">
                    {draft.consultationMode} (
                    {formatIDR(
                      draft.consultationMode === ConsultationMode.ONLINE
                        ? packageConfig.onlineConsultationFee
                        : packageConfig.offlineConsultationFee
                    )}
                    )
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Skor Indikator Ekonomi</p>
                  <p className="font-mono font-bold text-[#0B2755] mt-0.5">{draftScore.totalScore} / 100</p>
                  <p className="text-slate-600">Keputusan wajib Verifikasi 2 Tahap</p>
                </div>
                <div>
                  <p className="text-slate-500">Berkas Demo Terunggah</p>
                  <p className="font-semibold text-slate-900 mt-0.5">{draft.documents.length} berkas</p>
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.consent.privacyPolicyAccepted}
                    onChange={(e) =>
                      onUpdateDraft({
                        consent: { ...draft.consent, privacyPolicyAccepted: e.target.checked },
                      })
                    }
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-[#0B2755]"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    (Wajib) Saya menyetujui Kebijakan Privasi SDI Care dan memahami data ini adalah simulasi demo.
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.consent.medicalDataProcessingAccepted}
                    onChange={(e) =>
                      onUpdateDraft({
                        consent: { ...draft.consent, medicalDataProcessingAccepted: e.target.checked },
                      })
                    }
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-[#0B2755]"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    (Wajib) Saya menyetujui pemrosesan data asesmen kesehatan &amp; ekonomi untuk verifikasi dua tahap.
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.consent.whatsappReminderOptIn}
                    onChange={(e) =>
                      onUpdateDraft({
                        consent: { ...draft.consent, whatsappReminderOptIn: e.target.checked },
                      })
                    }
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-[#117A2B]"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    (Opsional Opt-In) Saya mengizinkan pengiriman pengingat jadwal buku kontrol &amp; status verifikasi melalui WhatsApp.
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Step navigation buttons */}
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={draft.step <= 1}
              onClick={() => onUpdateDraft({ step: Math.max(1, draft.step - 1) })}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              Sebelumnya
            </button>

            {draft.step < 5 ? (
              <button
                type="button"
                onClick={() => onUpdateDraft({ step: Math.min(5, draft.step + 1) })}
                className="min-h-[44px] px-5 py-2 rounded-lg bg-[#0B2755] text-white text-xs font-semibold hover:bg-[#13366E]"
              >
                Lanjut ke Langkah {draft.step + 1}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinalSubmit}
                className="min-h-[44px] px-5 py-2 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435]"
              >
                Kirim Pengajuan Asesmen
              </button>
            )}
          </div>
        </section>
      )}

      {/* ==================== TAB 3: JADWAL BUKU KONTROL ==================== */}
      {activeTab === 'kontrol' && (
        <div className="space-y-4">
          {!primaryApp || primaryApp.controlBook.length === 0 ? (
            <EmptyState
              title="Jadwal Buku Kontrol Belum Tersedia"
              description="Jadwal buku kontrol 120 hari akan terbentuk otomatis setelah pengajuan asesmen dikirim dan diverifikasi."
              actionLabel="Isi Formulir Asesmen"
              onAction={() => onChangeTab('asesmen')}
            />
          ) : (
            <div className="space-y-4">
              {primaryApp.controlBook.map((entry) => {
                const form = controlInputs[entry.id] ?? {
                  gdp: entry.fastingGlucoseMgDl ? String(entry.fastingGlucoseMgDl) : '',
                  gd2pp: entry.postPrandialMgDl ? String(entry.postPrandialMgDl) : '',
                  note: entry.mentorNote ?? '',
                };
                return (
                  <section
                    key={entry.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-bold text-[#0B2755]">Hari ke-{entry.dayNumber}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{entry.scheduledDate}</span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.category.replace('_', ' ')}</span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.mode}</span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 mt-1">{entry.sessionTitle}</h3>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          entry.completed ? 'text-[#117A2B]' : 'text-amber-700'
                        }`}
                      >
                        <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{entry.completed ? 'Selesai Kontrol' : 'Terjadwal'}</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label htmlFor={`gdp-${entry.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Gula Darah Puasa (mg/dL)
                        </label>
                        <input
                          id={`gdp-${entry.id}`}
                          type="number"
                          value={form.gdp}
                          onChange={(e) =>
                            setControlInputs((prev) => ({
                              ...prev,
                              [entry.id]: { ...form, gdp: e.target.value },
                            }))
                          }
                          placeholder="Contoh: 128"
                          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor={`gd2-${entry.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Gula Darah 2 Jam PP (mg/dL)
                        </label>
                        <input
                          id={`gd2-${entry.id}`}
                          type="number"
                          value={form.gd2pp}
                          onChange={(e) =>
                            setControlInputs((prev) => ({
                              ...prev,
                              [entry.id]: { ...form, gd2pp: e.target.value },
                            }))
                          }
                          placeholder="Contoh: 165"
                          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label htmlFor={`note-${entry.id}`} className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Catatan Kontrol
                        </label>
                        <input
                          id={`note-${entry.id}`}
                          type="text"
                          value={form.note}
                          onChange={(e) =>
                            setControlInputs((prev) => ({
                              ...prev,
                              [entry.id]: { ...form, note: e.target.value },
                            }))
                          }
                          placeholder="Kepatuhan diet/obat..."
                          className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateControlBook(primaryApp.id, entry.id, {
                            completed: true,
                            fastingGlucoseMgDl: form.gdp ? Number(form.gdp) : undefined,
                            postPrandialMgDl: form.gd2pp ? Number(form.gd2pp) : undefined,
                            mentorNote: form.note || undefined,
                          })
                        }
                        className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0B2755] text-white text-xs font-semibold hover:bg-[#13366E]"
                      >
                        {entry.completed ? 'Perbarui Catatan Kontrol' : 'Simpan & Tandai Hadir'}
                      </button>
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: TAGIHAN & KREDIT KONSULTASI ==================== */}
      {activeTab === 'tagihan' && (
        <div className="space-y-6">
          {!primaryApp || !creditEval ? (
            <EmptyState
              title="Belum Ada Tagihan Kontribusi"
              description="Rincian paket 4 bulan dan kredit konsultasi akan muncul setelah Anda mengajukan asesmen."
              actionLabel="Isi Asesmen"
              onAction={() => onChangeTab('asesmen')}
            />
          ) : (
            <>
              {/* Consultation Credit 3-Gate Audit Card */}
              <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h2 className="text-base font-bold text-[#0B2755]">
                      Status Kredit Konsultasi {primaryApp.consultation.mode} (Anti Double-Charge)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Biaya konsultasi awal <RupiahText amount={primaryApp.consultation.feeAmount} className="font-semibold text-slate-800" />{' '}
                      dikreditkan tepat 1x ke kontribusi Bulan 1 hanya bila ketiga syarat berikut terpenuhi.
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-slate-500">Sisa Kontribusi Bulan 1</p>
                    <p className="text-xl font-bold text-[#117A2B]">
                      <RupiahText amount={creditEval.month1RemainingAfterCredit} />
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 flex items-center gap-2.5">
                    {creditEval.checks.paymentVerified ? (
                      <CheckCircle2 className="w-4 h-4 text-[#117A2B] shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#C81E25] shrink-0" aria-hidden="true" />
                    )}
                    <div>
                      <p className="font-semibold text-slate-900">1. Pembayaran VERIFIED</p>
                      <p className="text-slate-500">
                        {creditEval.checks.paymentVerified ? 'Terverifikasi' : 'Belum VERIFIED'}
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 flex items-center gap-2.5">
                    {creditEval.checks.subsidyApproved ? (
                      <CheckCircle2 className="w-4 h-4 text-[#117A2B] shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#C81E25] shrink-0" aria-hidden="true" />
                    )}
                    <div>
                      <p className="font-semibold text-slate-900">2. Subsidi Disetujui</p>
                      <p className="text-slate-500">
                        {creditEval.checks.subsidyApproved ? 'Disetujui Tahap 2' : 'Menunggu Tahap 2'}
                      </p>
                    </div>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F6F8FB] border border-slate-200 flex items-center gap-2.5">
                    {creditEval.checks.attendanceConfirmed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#117A2B] shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="w-4 h-4 text-[#C81E25] shrink-0" aria-hidden="true" />
                    )}
                    <div>
                      <p className="font-semibold text-slate-900">3. Hadir Pendampingan</p>
                      <p className="text-slate-500">
                        {creditEval.checks.attendanceConfirmed ? 'Kehadiran terkonfirmasi' : 'Belum konfirmasi hadir'}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600">{creditEval.reason}</p>
              </section>

              {/* 4-Month Invoices Table */}
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-slate-100">
                  <h2 className="text-base font-bold text-slate-900">
                    Jadwal Tagihan Kontribusi 4 Bulan (Subsidi {packageConfig.subsidyPercent}% · Peserta {packageConfig.participantPercent}%)
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="py-3 px-4 font-semibold">Bulan</th>
                        <th className="py-3 px-4 font-semibold text-right">Tarif Penuh</th>
                        <th className="py-3 px-4 font-semibold text-right">Subsidi ({packageConfig.subsidyPercent}%)</th>
                        <th className="py-3 px-4 font-semibold text-right">Porsi Peserta</th>
                        <th className="py-3 px-4 font-semibold text-right">Kredit Konsultasi</th>
                        <th className="py-3 px-4 font-semibold text-right">Tagihan Bersih</th>
                        <th className="py-3 px-4 font-semibold">Status &amp; Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {myInvoices.map((inv) => {
                        const hasPendingTx = myTransactions.some(
                          (t) => t.invoiceId === inv.id && t.status === 'PENDING'
                        );
                        return (
                          <tr key={inv.id} className="hover:bg-slate-50/60">
                            <td className="py-3.5 px-4 font-semibold text-[#0B2755] whitespace-nowrap">
                              Bulan {inv.monthIndex}
                              <span className="block text-[11px] font-mono font-normal text-slate-500">
                                Jatuh tempo {inv.dueDate}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <RupiahText amount={inv.grossFee} />
                            </td>
                            <td className="py-3.5 px-4 text-right text-[#117A2B]">
                              -<RupiahText amount={inv.subsidyAmount} />
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <RupiahText amount={inv.baseParticipantShare} />
                            </td>
                            <td className="py-3.5 px-4 text-right text-[#0B2755]">
                              {inv.consultationCreditApplied > 0 ? (
                                <>-<RupiahText amount={inv.consultationCreditApplied} /></>
                              ) : (
                                <span className="text-slate-400">Rp 0</span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right font-bold text-slate-900">
                              <RupiahText amount={inv.netPayable} />
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {inv.status === 'PAID' ? (
                                <span className="text-[#117A2B] font-semibold">LUNAS</span>
                              ) : hasPendingTx ? (
                                <span className="text-amber-700 font-semibold">Menunggu Verifikasi</span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onPayInvoiceDemo(inv.id)}
                                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0B2755] text-white text-xs font-semibold hover:bg-[#13366E]"
                                >
                                  Bayar Demo
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Participant's Own Transactions */}
              <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-5 border-b border-slate-100">
                  <h2 className="text-base font-bold text-slate-900">Riwayat Transaksi Saya</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="py-3 px-4 font-semibold">Kode</th>
                        <th className="py-3 px-4 font-semibold">Tanggal</th>
                        <th className="py-3 px-4 font-semibold">Kategori</th>
                        <th className="py-3 px-4 font-semibold text-right">Nominal</th>
                        <th className="py-3 px-4 font-semibold">Status</th>
                        <th className="py-3 px-4 font-semibold">Keterangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {myTransactions.map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-3 px-4 font-mono font-semibold text-[#0B2755] whitespace-nowrap">
                            {tx.referenceCode}
                          </td>
                          <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                            {tx.createdAt.slice(0, 10)}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-700 whitespace-nowrap">
                            {getTransactionCategoryIndonesian(tx.category)}
                          </td>
                          <td className="py-3 px-4 text-right font-semibold text-slate-900">
                            <RupiahText amount={tx.amount} />
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <TransactionStatusText status={tx.status} />
                          </td>
                          <td className="py-3 px-4 text-slate-600">{tx.notes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* ==================== TAB 5: DONASI ALUMNI SUKARELA (COMPLETED ONLY) ==================== */}
      {activeTab === 'alumni' && (
        <div className="space-y-6">
          {!primaryApp || primaryApp.status !== EnrollmentStatus.COMPLETED ? (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#0B2755] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1.5">
                  <h2 className="text-base font-bold text-[#0B2755]">
                    Modul Donasi Alumni Sukarela Belum Aktif
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Sesuai aturan tata kelola SDI Care, ajakan Donasi Alumni Sukarela <strong>hanya muncul setelah program 120 hari berstatus COMPLETED</strong>.
                    Selama masa pendampingan aktif, tidak ada ajakan, tagihan, maupun pengingat donasi yang dibuat.
                  </p>
                  {primaryApp && primaryApp.status === EnrollmentStatus.ENROLLED_ACTIVE && (
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => onCompleteProgramDemo(primaryApp.id)}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435]"
                      >
                        Simulasi Selesaikan Program 120 Hari (COMPLETED)
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </section>
          ) : (
            <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6">
              <div className="border-b border-slate-100 pb-4 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#0B2755]">
                    Donasi Alumni Sukarela — Terpisah dari Subsidi &amp; Biaya Program
                  </h2>
                  <AlumniStatusText status={primaryApp.alumniCommitment.status} />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Kontribusi alumni bersifat sepenuhnya sukarela untuk membantu peserta diabetes generasi berikutnya.
                  Jika Anda tidak memilih opt-in, sistem <strong>tidak menerbitkan tagihan dan tidak mengirim pengingat</strong>.
                  Buku Donasi SDI Care hanya mencatat transaksi yang berstatus <strong>VERIFIED</strong>.
                </p>
                <p className="text-xs font-mono text-slate-500">
                  Status tagihan/reminder otomatis saat ini:{' '}
                  <strong className="text-slate-900">
                    {shouldGenerateAlumniReminderOrBill(primaryApp.status, primaryApp.alumniCommitment)
                      ? 'AKTIF (Sesuai Opt-In Alumni)'
                      : 'TIDAK ADA TAGIHAN / PENGINGAT'}
                  </strong>
                </p>
              </div>

              {alumniMsg && (
                <div
                  role={alumniMsg.type === 'error' ? 'alert' : 'status'}
                  className={`rounded-xl border px-4 py-3 text-xs font-medium ${
                    alumniMsg.type === 'error'
                      ? 'bg-[#FEF2F2] border-[#F5C2C4] text-[#C81E25]'
                      : 'bg-[#EDF8F0] border-[#C2E5CA] text-[#117A2B]'
                  }`}
                >
                  {alumniMsg.text}
                </div>
              )}

              {/* Active / Paused commitment summary with Pause / Edit / Stop */}
              {primaryApp.alumniCommitment.status !== AlumniCommitmentStatus.NOT_OPTED_IN && !editingAlumni ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F6F8FB] border border-slate-200 rounded-xl p-4 text-xs">
                    <div>
                      <p className="text-slate-500">Nominal Pilihan</p>
                      <p className="text-base font-bold text-[#0B2755] mt-1">
                        <RupiahText amount={primaryApp.alumniCommitment.amount} />
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Frekuensi &amp; Tanggal</p>
                      <p className="text-sm font-semibold text-slate-900 mt-1">
                        {primaryApp.alumniCommitment.frequency} · Setiap Tgl {primaryApp.alumniCommitment.preferredDayOfMonth}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Pengingat Berizin</p>
                      <p className="text-sm font-semibold text-slate-900 mt-1">
                        {primaryApp.alumniCommitment.reminderEnabled ? 'Aktif (WA Opt-In)' : 'Nonaktif'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {primaryApp.alumniCommitment.status === AlumniCommitmentStatus.ACTIVE && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onRecordAlumniDonationDemo(primaryApp.id, primaryApp.alumniCommitment.amount);
                            setAlumniMsg({
                              type: 'success',
                              text: 'Transaksi donasi demo (PENDING) tercatat. Total Buku Donasi baru bertambah setelah Keuangan memverifikasi ke VERIFIED.',
                            });
                          }}
                          className="min-h-[44px] px-4 py-2 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435]"
                        >
                          Kirim Donasi Demo Sekarang
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onChangeAlumniStatus(primaryApp.id, AlumniCommitmentStatus.PAUSED);
                            setAlumniMsg({
                              type: 'success',
                              text: 'Komitmen dijeda sementara. Tidak ada pengingat yang dijadwalkan selama masa jeda.',
                            });
                          }}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg border border-amber-600 text-amber-800 bg-white text-xs font-semibold hover:bg-amber-50"
                        >
                          <PauseCircle className="w-4 h-4" aria-hidden="true" />
                          <span>Jeda Komitmen</span>
                        </button>
                      </>
                    )}

                    {primaryApp.alumniCommitment.status !== AlumniCommitmentStatus.ACTIVE && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeAlumniStatus(primaryApp.id, AlumniCommitmentStatus.ACTIVE);
                          setAlumniMsg({ type: 'success', text: 'Komitmen donasi alumni diaktifkan kembali.' });
                        }}
                        className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435]"
                      >
                        <PlayCircle className="w-4 h-4" aria-hidden="true" />
                        <span>Aktifkan Kembali</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={startEditAlumni}
                      className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
                    >
                      Ubah Nominal / Jadwal
                    </button>

                    {primaryApp.alumniCommitment.status !== AlumniCommitmentStatus.STOPPED && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeAlumniStatus(primaryApp.id, AlumniCommitmentStatus.STOPPED);
                          setAlumniMsg({
                            type: 'success',
                            text: 'Komitmen donasi alumni dihentikan. Tidak ada tagihan atau pengingat aktif.',
                          });
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-lg border border-[#C81E25] text-[#C81E25] bg-white text-xs font-semibold hover:bg-[#FEF2F2]"
                      >
                        Berhenti
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSaveAlumni} className="space-y-5" noValidate>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-slate-700">
                      Pilih Nominal Donasi Sukarela (Minimal Rp 100.000)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {[100_000, 150_000, 250_000, 500_000].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAlumniAmount(String(preset))}
                          className={`min-h-[40px] px-3.5 py-2 rounded-lg border text-xs font-mono font-semibold ${
                            Number(alumniAmount) === preset
                              ? 'border-[#0B2755] bg-[#0B2755] text-white'
                              : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {formatIDR(preset)}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="alumni-amount" className="block text-xs font-semibold text-slate-700">
                        Nominal Pilihan (Rp &ge; 100.000)
                      </label>
                      <input
                        id="alumni-amount"
                        type="number"
                        value={alumniAmount}
                        onChange={(e) => setAlumniAmount(e.target.value)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="alumni-freq" className="block text-xs font-semibold text-slate-700">
                        Frekuensi Fleksibel
                      </label>
                      <select
                        id="alumni-freq"
                        value={alumniFrequency}
                        onChange={(e) => setAlumniFrequency(e.target.value as DonationFrequency)}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                      >
                        <option value={DonationFrequency.SEKALI}>Sekali Saja</option>
                        <option value={DonationFrequency.BULANAN}>Bulanan</option>
                        <option value={DonationFrequency.TRIWULAN}>Triwulan (Per 3 Bulan)</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="alumni-day" className="block text-xs font-semibold text-slate-700">
                        Tanggal Pilihan (1–28)
                      </label>
                      <input
                        id="alumni-day"
                        type="number"
                        min={1}
                        max={28}
                        value={alumniDay}
                        onChange={(e) => setAlumniDay(Number(e.target.value))}
                        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-mono tabular-nums"
                      />
                    </div>
                  </div>

                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={alumniReminder}
                      onChange={(e) => setAlumniReminder(e.target.checked)}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-[#117A2B]"
                    />
                    <span className="text-xs text-slate-700 leading-relaxed">
                      Aktifkan pengingat sopan sesuai tanggal pilihan (dapat dimatikan atau dijeda kapan saja).
                    </span>
                  </label>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435]"
                    >
                      Aktifkan Komitmen Sukarela (Opt-In)
                    </button>
                    {editingAlumni && (
                      <button
                        type="button"
                        onClick={() => setEditingAlumni(false)}
                        className="min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Batal
                      </button>
                    )}
                  </div>
                </form>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
};

export const PARTICIPANT_NAV_ITEMS: Array<{
  id: ParticipantTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: '120 Hari', Icon: ClipboardList },
  { id: 'asesmen', label: 'Asesmen', Icon: FileUp },
  { id: 'kontrol', label: 'Kontrol', Icon: CalendarCheck },
  { id: 'tagihan', label: 'Tagihan', Icon: CreditCard },
  { id: 'alumni', label: 'Alumni', Icon: HeartHandshake },
];
