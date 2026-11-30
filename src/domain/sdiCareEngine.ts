import {
  AlumniCommitmentStatus,
  AlumniDonationCommitment,
  ConsultationMode,
  ConsultationRecord,
  DonationFrequency,
  EconomicProfileInput,
  EconomicScoreFactor,
  EconomicScoreResult,
  EnrollmentApplication,
  EnrollmentStatus,
  FinancialTransaction,
  MonthlyInvoice,
  PackageConfig,
  TransactionCategory,
  TransactionStatus,
  UserRole,
} from '../types/sdiCare';

export const DEFAULT_PACKAGE_CONFIG: PackageConfig = {
  id: 'pkg-120d-standard',
  name: 'Paket Pendampingan Diabetes 120 Hari (4 Bulan)',
  monthlyGrossFees: [5_000_000, 3_000_000, 2_000_000, 1_000_000],
  subsidyPercent: 80,
  participantPercent: 20,
  onlineConsultationFee: 200_000,
  offlineConsultationFee: 300_000,
  programDays: 120,
  updatedAt: '2026-11-01T08:00:00Z',
  updatedBy: 'Tim Keuangan SDI Care (Demo)',
};

export const MIN_ALUMNI_DONATION_IDR = 100_000;

export function formatIDR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safe);
}

/**
 * Transparent economic scoring model (0-100).
 * Higher score indicates higher socioeconomic vulnerability.
 * IMPORTANT: Never used for automated approval/rejection — human two-stage verification is mandatory.
 */
export function calculateEconomicScore(input: EconomicProfileInput): EconomicScoreResult {
  const factors: EconomicScoreFactor[] = [];

  // 1. Pendapatan rumah tangga per bulan (max 35 poin)
  let incomePoints = 5;
  if (input.monthlyHouseholdIncome <= 2_500_000) incomePoints = 35;
  else if (input.monthlyHouseholdIncome <= 4_500_000) incomePoints = 26;
  else if (input.monthlyHouseholdIncome <= 7_000_000) incomePoints = 16;
  factors.push({
    key: 'income',
    label: 'Penghasilan Rumah Tangga / Bulan',
    rawSummary: formatIDR(input.monthlyHouseholdIncome),
    points: incomePoints,
    maxPoints: 35,
  });

  // 2. Jumlah tanggungan keluarga (max 20 poin)
  const depPoints = Math.min(20, Math.max(4, input.dependentsCount * 4));
  factors.push({
    key: 'dependents',
    label: 'Jumlah Tanggungan Keluarga',
    rawSummary: `${input.dependentsCount} orang`,
    points: depPoints,
    maxPoints: 20,
  });

  // 3. Status hunian (max 15 poin)
  const housingMap: Record<EconomicProfileInput['housingStatus'], { label: string; pts: number }> = {
    MENUMPANG_SEWA: { label: 'Menumpang / Sewa Harian', pts: 15 },
    KONTRAK_SEDERHANA: { label: 'Kontrak / Kos Sederhana', pts: 11 },
    MILIK_SENDIRI_KPR: { label: 'Milik Sendiri (Cicilan KPR)', pts: 7 },
    MILIK_SENDIRI_LUNAS: { label: 'Milik Sendiri (Lunas)', pts: 3 },
  };
  const h = housingMap[input.housingStatus];
  factors.push({
    key: 'housing',
    label: 'Status Hunian',
    rawSummary: h.label,
    points: h.pts,
    maxPoints: 15,
  });

  // 4. Jaminan kesehatan (max 15 poin)
  const insMap: Record<EconomicProfileInput['insuranceStatus'], { label: string; pts: number }> = {
    TIDAK_ADA: { label: 'Belum Memiliki Jaminan Kesehatan', pts: 15 },
    BPJS_PBI: { label: 'BPJS Kesehatan PBI', pts: 12 },
    BPJS_MANDIRI: { label: 'BPJS Kesehatan Mandiri', pts: 7 },
    SWASTA: { label: 'Asuransi Swasta / Perusahaan', pts: 2 },
  };
  const ins = insMap[input.insuranceStatus];
  factors.push({
    key: 'insurance',
    label: 'Kepemilikan Jaminan Kesehatan',
    rawSummary: ins.label,
    points: ins.pts,
    maxPoints: 15,
  });

  // 5. Beban pengeluaran diabetes rutin terhadap penghasilan (max 15 poin)
  const ratio =
    input.monthlyHouseholdIncome > 0
      ? input.monthlyDiabetesExpense / input.monthlyHouseholdIncome
      : 1;
  let burdenPoints = 4;
  if (ratio >= 0.25) burdenPoints = 15;
  else if (ratio >= 0.15) burdenPoints = 11;
  else if (ratio >= 0.08) burdenPoints = 8;
  factors.push({
    key: 'medical_burden',
    label: 'Rasio Biaya Diabetes Rutin / Penghasilan',
    rawSummary: `${formatIDR(input.monthlyDiabetesExpense)} (${Math.round(ratio * 100)}%)`,
    points: burdenPoints,
    maxPoints: 15,
  });

  const totalScore = factors.reduce((sum, f) => sum + f.points, 0);

  let recommendationBand: EconomicScoreResult['recommendationBand'] = 'MANDIRI_SEBAGIAN';
  let recommendationLabel = 'Indikasi Mandiri Sebagian — Evaluasi Human Review';

  if (totalScore >= 75) {
    recommendationBand = 'PRIORITAS_TINGGI';
    recommendationLabel = 'Rekomendasi Prioritas Subsidi Tinggi (Wajib Verifikasi 2 Tahap)';
  } else if (totalScore >= 55) {
    recommendationBand = 'REKOMENDASI_SUBSIDI';
    recommendationLabel = 'Rekomendasi Layak Pertimbangan Subsidi 80% (Wajib Verifikasi 2 Tahap)';
  } else if (totalScore >= 38) {
    recommendationBand = 'PERLU_EVALUASI_LANJUT';
    recommendationLabel = 'Perlu Klarifikasi Dokumen & Wawancara Asesor';
  }

  return {
    totalScore,
    recommendationBand,
    recommendationLabel,
    factors,
    automatedDecisionAllowed: false,
    governanceNote:
      'Skor ekonomi hanya berfungsi sebagai alat bantu transparansi. Keputusan subsidi TIDAK pernah otomatis dan wajib melalui Verifikasi Tahap 1 (Asesor) serta Persetujuan Tahap 2 (Pimpinan/Keuangan).',
  };
}

export interface ConsultationCreditEvaluation {
  eligible: boolean;
  creditAmount: number;
  month1BaseShare: number;
  month1RemainingAfterCredit: number;
  checks: {
    paymentVerified: boolean;
    subsidyApproved: boolean;
    attendanceConfirmed: boolean;
  };
  reason: string;
}

/**
 * Evaluates whether upfront consultation fee (ONLINE 200k / OFFLINE 300k)
 * can be credited to Month 1 participant contribution without double charge.
 * Strictly requires ALL THREE conditions:
 * 1. Consultation payment status === VERIFIED
 * 2. Subsidy approved (status is APPROVED_SUBSIDY, ENROLLED_ACTIVE, or COMPLETED)
 * 3. Participant actually attended mentorship (attendanceConfirmed === true)
 */
export function evaluateConsultationCredit(
  enrollmentStatus: EnrollmentStatus,
  consultation: ConsultationRecord,
  pkg: PackageConfig
): ConsultationCreditEvaluation {
  const month1BaseShare = Math.round((pkg.monthlyGrossFees[0] * pkg.participantPercent) / 100);
  const expectedConsultFee =
    consultation.mode === ConsultationMode.ONLINE
      ? pkg.onlineConsultationFee
      : pkg.offlineConsultationFee;

  const paymentVerified = consultation.paymentStatus === TransactionStatus.VERIFIED;
  const subsidyApproved =
    enrollmentStatus === EnrollmentStatus.APPROVED_SUBSIDY ||
    enrollmentStatus === EnrollmentStatus.ENROLLED_ACTIVE ||
    enrollmentStatus === EnrollmentStatus.COMPLETED;
  const attendanceConfirmed = consultation.attendanceConfirmed === true;

  const eligible = paymentVerified && subsidyApproved && attendanceConfirmed;
  const appliedCredit = eligible ? Math.min(expectedConsultFee, month1BaseShare) : 0;
  const month1RemainingAfterCredit = Math.max(0, month1BaseShare - appliedCredit);

  let reason = 'Kredit konsultasi memenuhi seluruh 3 syarat dan diterapkan 1x ke kontribusi Bulan 1.';
  if (!eligible) {
    const missing: string[] = [];
    if (!paymentVerified) missing.push('pembayaran konsultasi belum VERIFIED');
    if (!subsidyApproved) missing.push('subsidi belum disetujui Tahap 2');
    if (!attendanceConfirmed) missing.push('kehadiran pendampingan belum dikonfirmasi');
    reason = `Kredit belum dapat diterapkan karena: ${missing.join(', ')}.`;
  }

  return {
    eligible,
    creditAmount: appliedCredit,
    month1BaseShare,
    month1RemainingAfterCredit,
    checks: {
      paymentVerified,
      subsidyApproved,
      attendanceConfirmed,
    },
    reason,
  };
}

/**
 * Builds or recalculates the 4-month invoice schedule for an enrollment.
 * Preserves existing paid amounts and guarantees consultation credit is applied AT MOST ONCE
 * on Month 1 using an idempotent lock key (anti-double-charge / anti-double-credit).
 */
export function buildMonthlyInvoicesForEnrollment(
  app: EnrollmentApplication,
  pkg: PackageConfig,
  existingInvoices: MonthlyInvoice[] = []
): MonthlyInvoice[] {
  const creditEval = evaluateConsultationCredit(app.status, app.consultation, pkg);
  const startDate = app.programStartDate ? new Date(app.programStartDate) : new Date('2026-12-01');

  return ([1, 2, 3, 4] as const).map((monthIndex) => {
    const grossFee = pkg.monthlyGrossFees[monthIndex - 1];
    const subsidyAmount = Math.round((grossFee * pkg.subsidyPercent) / 100);
    const baseParticipantShare = grossFee - subsidyAmount;
    const prev = existingInvoices.find(
      (inv) => inv.enrollmentId === app.id && inv.monthIndex === monthIndex
    );

    const creditLockKey =
      monthIndex === 1 && creditEval.eligible
        ? `CREDIT-${app.id}-${app.consultation.mode}-ONCE`
        : undefined;

    // Anti-double-charge/double-credit: only month 1 can ever hold the consultation credit, strictly capped once.
    const consultationCreditApplied = monthIndex === 1 && creditEval.eligible ? creditEval.creditAmount : 0;
    const netPayable = Math.max(0, baseParticipantShare - consultationCreditApplied);
    const paidAmount = prev ? Math.min(prev.paidAmount, netPayable) : 0;

    let status: MonthlyInvoice['status'] = 'UNPAID';
    if (app.status === EnrollmentStatus.REJECTED) {
      status = 'VOID';
    } else if (paidAmount >= netPayable && netPayable >= 0 && (prev?.status === 'PAID' || paidAmount > 0)) {
      status = paidAmount >= netPayable ? 'PAID' : 'PARTIAL';
    } else if (paidAmount > 0) {
      status = 'PARTIAL';
    }

    const due = new Date(startDate);
    due.setDate(due.getDate() + (monthIndex - 1) * 30 + 7);
    const dueDate = prev?.dueDate ?? due.toISOString().slice(0, 10);

    return {
      id: prev?.id ?? `INV-${app.id}-M${monthIndex}`,
      enrollmentId: app.id,
      participantId: app.participantId,
      monthIndex,
      grossFee,
      subsidyAmount,
      baseParticipantShare,
      consultationCreditApplied,
      netPayable,
      paidAmount,
      dueDate,
      status,
      creditLockKey,
    };
  });
}

export interface PackageSummary {
  totalGross: number;
  totalSubsidy: number;
  totalParticipantBase: number;
  month1OnlineRemaining: number;
  month1OfflineRemaining: number;
  months: Array<{
    monthIndex: 1 | 2 | 3 | 4;
    gross: number;
    subsidy: number;
    participantShare: number;
  }>;
}

export function calculatePackageSummary(pkg: PackageConfig): PackageSummary {
  const months = ([1, 2, 3, 4] as const).map((monthIndex) => {
    const gross = pkg.monthlyGrossFees[monthIndex - 1];
    const subsidy = Math.round((gross * pkg.subsidyPercent) / 100);
    const participantShare = gross - subsidy;
    return { monthIndex, gross, subsidy, participantShare };
  });

  const totalGross = months.reduce((s, m) => s + m.gross, 0);
  const totalSubsidy = months.reduce((s, m) => s + m.subsidy, 0);
  const totalParticipantBase = months.reduce((s, m) => s + m.participantShare, 0);
  const month1Share = months[0].participantShare;

  return {
    totalGross,
    totalSubsidy,
    totalParticipantBase,
    month1OnlineRemaining: Math.max(0, month1Share - pkg.onlineConsultationFee),
    month1OfflineRemaining: Math.max(0, month1Share - pkg.offlineConsultationFee),
    months,
  };
}

/**
 * Strict Two-Stage Workflow State Machine.
 */
const ALLOWED_TRANSITIONS: Record<EnrollmentStatus, EnrollmentStatus[]> = {
  [EnrollmentStatus.DRAFT]: [EnrollmentStatus.SUBMITTED],
  [EnrollmentStatus.SUBMITTED]: [
    EnrollmentStatus.STAGE1_VERIFIED,
    EnrollmentStatus.REVISION_REQUIRED,
  ],
  [EnrollmentStatus.REVISION_REQUIRED]: [EnrollmentStatus.SUBMITTED],
  [EnrollmentStatus.STAGE1_VERIFIED]: [
    EnrollmentStatus.APPROVED_SUBSIDY,
    EnrollmentStatus.REJECTED,
    EnrollmentStatus.REVISION_REQUIRED,
  ],
  [EnrollmentStatus.APPROVED_SUBSIDY]: [EnrollmentStatus.ENROLLED_ACTIVE],
  [EnrollmentStatus.REJECTED]: [],
  [EnrollmentStatus.ENROLLED_ACTIVE]: [EnrollmentStatus.COMPLETED],
  [EnrollmentStatus.COMPLETED]: [],
};

export function canTransitionEnrollmentStatus(
  from: EnrollmentStatus,
  to: EnrollmentStatus,
  actorRole: UserRole
): { allowed: boolean; reason: string } {
  const validTargets = ALLOWED_TRANSITIONS[from] ?? [];
  if (!validTargets.includes(to)) {
    return {
      allowed: false,
      reason: `Transisi status dari ${from} ke ${to} tidak diizinkan oleh aturan workflow.`,
    };
  }

  // Enforce strict role separation on Two-Stage Verification
  if (to === EnrollmentStatus.STAGE1_VERIFIED) {
    if (actorRole !== UserRole.ADMIN_ASESOR) {
      return {
        allowed: false,
        reason: 'Verifikasi Tahap 1 hanya dapat dilakukan oleh peran Admin/Asesor.',
      };
    }
  }

  if (to === EnrollmentStatus.APPROVED_SUBSIDY || to === EnrollmentStatus.REJECTED) {
    if (actorRole !== UserRole.PIMPINAN_KEUANGAN) {
      return {
        allowed: false,
        reason: 'Persetujuan atau penolakan subsidi Tahap 2 hanya dapat dilakukan oleh Pimpinan/Keuangan.',
      };
    }
  }

  return { allowed: true, reason: 'Transisi valid.' };
}

/**
 * Voluntary Alumni Donation validation & guard rules.
 * - Strictly available ONLY when enrollment status === COMPLETED.
 * - If not opted in, NO invoice and NO reminder may be generated.
 * - Minimum commitment nominal is >= Rp 100.000.
 */
export function validateAlumniDonationOptIn(
  enrollmentStatus: EnrollmentStatus,
  amount: number,
  frequency: DonationFrequency,
  preferredDayOfMonth: number
): { valid: boolean; error?: string } {
  if (enrollmentStatus !== EnrollmentStatus.COMPLETED) {
    return {
      valid: false,
      error:
        'Program Donasi Alumni Sukarela hanya tersedia setelah peserta menyelesaikan pendampingan 120 hari (status COMPLETED).',
    };
  }
  if (!Number.isFinite(amount) || amount < MIN_ALUMNI_DONATION_IDR) {
    return {
      valid: false,
      error: `Nominal komitmen donasi alumni minimal ${formatIDR(MIN_ALUMNI_DONATION_IDR)}.`,
    };
  }
  if (!Object.values(DonationFrequency).includes(frequency)) {
    return {
      valid: false,
      error: 'Frekuensi donasi tidak valid.',
    };
  }
  if (!Number.isInteger(preferredDayOfMonth) || preferredDayOfMonth < 1 || preferredDayOfMonth > 28) {
    return {
      valid: false,
      error: 'Tanggal pengingat pilihan harus antara tanggal 1 sampai 28.',
    };
  }
  return { valid: true };
}

export function shouldGenerateAlumniReminderOrBill(
  enrollmentStatus: EnrollmentStatus,
  commitment: AlumniDonationCommitment
): boolean {
  if (enrollmentStatus !== EnrollmentStatus.COMPLETED) return false;
  if (commitment.status !== AlumniCommitmentStatus.ACTIVE) return false;
  if (!commitment.reminderEnabled) return false;
  if (commitment.amount < MIN_ALUMNI_DONATION_IDR) return false;
  return true;
}

/**
 * Donation ledger: STRICTLY counts transactions with status === VERIFIED.
 * Pending, Failed, or Refunded donations are excluded from verified ledger totals.
 */
export interface DonationLedgerSummary {
  verifiedAlumniTotal: number;
  verifiedCsrTotal: number;
  verifiedCombinedTotal: number;
  pendingDonationTotal: number;
  verifiedDonationCount: number;
  pendingDonationCount: number;
}

export function calculateDonationLedger(transactions: FinancialTransaction[]): DonationLedgerSummary {
  const donationCategories = new Set([
    TransactionCategory.ALUMNI_DONATION,
    TransactionCategory.CSR_DONATION,
  ]);
  const donationTxs = transactions.filter((t) => donationCategories.has(t.category));

  let verifiedAlumniTotal = 0;
  let verifiedCsrTotal = 0;
  let pendingDonationTotal = 0;
  let verifiedDonationCount = 0;
  let pendingDonationCount = 0;

  for (const tx of donationTxs) {
    if (tx.status === TransactionStatus.VERIFIED) {
      verifiedDonationCount += 1;
      if (tx.category === TransactionCategory.ALUMNI_DONATION) {
        verifiedAlumniTotal += tx.amount;
      } else {
        verifiedCsrTotal += tx.amount;
      }
    } else if (tx.status === TransactionStatus.PENDING) {
      pendingDonationCount += 1;
      pendingDonationTotal += tx.amount;
    }
  }

  return {
    verifiedAlumniTotal,
    verifiedCsrTotal,
    verifiedCombinedTotal: verifiedAlumniTotal + verifiedCsrTotal,
    pendingDonationTotal,
    verifiedDonationCount,
    pendingDonationCount,
  };
}

/**
 * Participant Data Isolation Guard:
 * A participant may ONLY view their own enrollment records and invoices.
 * Zero cross-participant exposure.
 */
export function filterApplicationsForRole(
  applications: EnrollmentApplication[],
  role: UserRole,
  currentParticipantId?: string
): EnrollmentApplication[] {
  if (role === UserRole.PESERTA) {
    if (!currentParticipantId) return [];
    return applications.filter((a) => a.participantId === currentParticipantId);
  }
  if (role === UserRole.DONATUR_CSR) {
    // Donors NEVER receive raw participant application objects with PII
    return [];
  }
  return applications;
}

export interface AnonymousCohortReport {
  cohortId: string;
  totalParticipants: number;
  activeCount: number;
  completedCount: number;
  avgBaselineHbA1c: number;
  avgLatestHbA1c: number;
  avgHbA1cDrop: number;
  avgControlAttendancePercent: number;
  totalSubsidyDisbursed: number;
}

/**
 * Generates strictly anonymized cohort KPI reports for Donatur/CSR portal.
 * Contains ZERO PII (no names, phones, addresses, KTP, or individual identifiers).
 */
export function buildAnonymousCohortReports(
  applications: EnrollmentApplication[],
  invoices: MonthlyInvoice[]
): AnonymousCohortReport[] {
  const byCohort = new Map<string, EnrollmentApplication[]>();
  for (const app of applications) {
    if (
      app.status === EnrollmentStatus.ENROLLED_ACTIVE ||
      app.status === EnrollmentStatus.COMPLETED ||
      app.status === EnrollmentStatus.APPROVED_SUBSIDY
    ) {
      const list = byCohort.get(app.cohortId) ?? [];
      list.push(app);
      byCohort.set(app.cohortId, list);
    }
  }

  const reports: AnonymousCohortReport[] = [];
  for (const [cohortId, members] of byCohort.entries()) {
    const totalParticipants = members.length;
    const activeCount = members.filter((m) => m.status === EnrollmentStatus.ENROLLED_ACTIVE).length;
    const completedCount = members.filter((m) => m.status === EnrollmentStatus.COMPLETED).length;

    const avgBaselineHbA1c =
      members.reduce((sum, m) => sum + m.baselineHbA1c, 0) / Math.max(1, totalParticipants);

    const withLatest = members.filter((m) => typeof m.latestHbA1c === 'number');
    const avgLatestHbA1c =
      withLatest.length > 0
        ? withLatest.reduce((sum, m) => sum + (m.latestHbA1c ?? m.baselineHbA1c), 0) / withLatest.length
        : avgBaselineHbA1c;

    const attendanceRates = members.map((m) => {
      if (m.controlBook.length === 0) return 0;
      const done = m.controlBook.filter((c) => c.completed).length;
      return (done / m.controlBook.length) * 100;
    });
    const avgControlAttendancePercent =
      attendanceRates.reduce((s, v) => s + v, 0) / Math.max(1, attendanceRates.length);

    const memberIds = new Set(members.map((m) => m.id));
    const totalSubsidyDisbursed = invoices
      .filter((inv) => memberIds.has(inv.enrollmentId) && inv.status !== 'VOID')
      .reduce((sum, inv) => sum + inv.subsidyAmount, 0);

    reports.push({
      cohortId,
      totalParticipants,
      activeCount,
      completedCount,
      avgBaselineHbA1c: Number(avgBaselineHbA1c.toFixed(2)),
      avgLatestHbA1c: Number(avgLatestHbA1c.toFixed(2)),
      avgHbA1cDrop: Number(Math.max(0, avgBaselineHbA1c - avgLatestHbA1c).toFixed(2)),
      avgControlAttendancePercent: Math.round(avgControlAttendancePercent),
      totalSubsidyDisbursed,
    });
  }

  return reports.sort((a, b) => a.cohortId.localeCompare(b.cohortId));
}

export function getStatusLabelIndonesian(status: EnrollmentStatus): string {
  const labels: Record<EnrollmentStatus, string> = {
    [EnrollmentStatus.DRAFT]: 'Draf Asesmen',
    [EnrollmentStatus.SUBMITTED]: 'Menunggu Verifikasi Tahap 1',
    [EnrollmentStatus.REVISION_REQUIRED]: 'Perlu Perbaikan Berkas',
    [EnrollmentStatus.STAGE1_VERIFIED]: 'Lolos Tahap 1 (Menunggu Pimpinan)',
    [EnrollmentStatus.APPROVED_SUBSIDY]: 'Subsidi Disetujui (Siap Aktivasi)',
    [EnrollmentStatus.REJECTED]: 'Belum Disetujui Subsidi',
    [EnrollmentStatus.ENROLLED_ACTIVE]: 'Aktif Pendampingan 120 Hari',
    [EnrollmentStatus.COMPLETED]: 'Selesai Program (Alumni)',
  };
  return labels[status];
}

export function getRoleLabelIndonesian(role: UserRole): string {
  const labels: Record<UserRole, string> = {
    [UserRole.PESERTA]: 'Peserta',
    [UserRole.ADMIN_ASESOR]: 'Admin / Asesor',
    [UserRole.PIMPINAN_KEUANGAN]: 'Pimpinan / Keuangan',
    [UserRole.DONATUR_CSR]: 'Donatur / CSR',
  };
  return labels[role];
}

export function getTransactionCategoryIndonesian(category: TransactionCategory): string {
  const labels: Record<TransactionCategory, string> = {
    [TransactionCategory.CONSULTATION_FEE]: 'Biaya Konsultasi',
    [TransactionCategory.MONTHLY_CONTRIBUTION]: 'Kontribusi Bulanan',
    [TransactionCategory.SUBSIDY_ALLOCATION]: 'Alokasi Subsidi',
    [TransactionCategory.ALUMNI_DONATION]: 'Donasi Alumni',
    [TransactionCategory.CSR_DONATION]: 'Donasi CSR',
  };
  return labels[category];
}
