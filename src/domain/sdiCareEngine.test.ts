import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PACKAGE_CONFIG,
  buildAnonymousCohortReports,
  buildMonthlyInvoicesForEnrollment,
  calculateDonationLedger,
  calculateEconomicScore,
  calculatePackageSummary,
  canTransitionEnrollmentStatus,
  evaluateConsultationCredit,
  filterApplicationsForRole,
  shouldGenerateAlumniReminderOrBill,
  validateAlumniDonationOptIn,
} from './sdiCareEngine';
import {
  AlumniCommitmentStatus,
  ConsultationMode,
  DonationFrequency,
  EnrollmentApplication,
  EnrollmentStatus,
  FinancialTransaction,
  TransactionCategory,
  TransactionStatus,
  UserRole,
} from '../types/sdiCare';

function makeSampleApplication(overrides: Partial<EnrollmentApplication> = {}): EnrollmentApplication {
  return {
    id: 'ENR-TEST-1',
    participantId: 'part-1',
    participantCode: 'SDI-2026-001',
    fullName: 'Budi Santoso',
    age: 52,
    city: 'Bandung',
    phone: '081200000001',
    diabetesType: 'Tipe 2',
    baselineHbA1c: 9.2,
    latestHbA1c: 7.4,
    cohortId: 'COH-2026-A',
    status: EnrollmentStatus.ENROLLED_ACTIVE,
    submittedAt: '2026-10-01T09:00:00Z',
    programStartDate: '2026-10-10',
    currentProgramDay: 45,
    economicProfile: {
      monthlyHouseholdIncome: 3_200_000,
      dependentsCount: 4,
      housingStatus: 'KONTRAK_SEDERHANA',
      insuranceStatus: 'BPJS_PBI',
      monthlyDiabetesExpense: 850_000,
      employmentStatus: 'INFORMAL_HARIAN',
    },
    documents: [],
    verification: {},
    consultation: {
      mode: ConsultationMode.ONLINE,
      feeAmount: 200_000,
      paymentStatus: TransactionStatus.VERIFIED,
      attendanceConfirmed: true,
    },
    controlBook: [
      {
        id: 'cb-1',
        enrollmentId: 'ENR-TEST-1',
        dayNumber: 1,
        scheduledDate: '2026-10-10',
        sessionTitle: 'Konsultasi Awal',
        category: 'KONSULTASI',
        mode: ConsultationMode.ONLINE,
        completed: true,
      },
      {
        id: 'cb-2',
        enrollmentId: 'ENR-TEST-1',
        dayNumber: 15,
        scheduledDate: '2026-10-25',
        sessionTitle: 'Edukasi Gizi',
        category: 'EDUKASI_GIZI',
        mode: ConsultationMode.ONLINE,
        completed: false,
      },
    ],
    consent: {
      privacyPolicyAccepted: true,
      medicalDataProcessingAccepted: true,
      whatsappReminderOptIn: true,
      anonymousImpactReportingAccepted: true,
      updatedAt: '2026-10-01T09:00:00Z',
    },
    alumniCommitment: {
      participantId: 'part-1',
      status: AlumniCommitmentStatus.NOT_OPTED_IN,
      amount: 0,
      frequency: DonationFrequency.BULANAN,
      preferredDayOfMonth: 5,
      reminderEnabled: false,
    },
    ...overrides,
  };
}

test('default configurable 4-month package calculates 80% subsidy and 20% participant contribution', () => {
  const summary = calculatePackageSummary(DEFAULT_PACKAGE_CONFIG);
  assert.equal(summary.totalGross, 11_000_000);
  assert.equal(summary.totalSubsidy, 8_800_000);
  assert.equal(summary.totalParticipantBase, 2_200_000);
  assert.deepEqual(
    summary.months.map((m) => m.participantShare),
    [1_000_000, 600_000, 400_000, 200_000]
  );
  assert.equal(summary.month1OnlineRemaining, 800_000);
  assert.equal(summary.month1OfflineRemaining, 700_000);
});

test('consultation credit applies ONLY when payment verified, subsidy approved, AND attendance confirmed', () => {
  // Missing attendance -> NOT eligible
  const missingAttend = evaluateConsultationCredit(
    EnrollmentStatus.APPROVED_SUBSIDY,
    {
      mode: ConsultationMode.ONLINE,
      feeAmount: 200_000,
      paymentStatus: TransactionStatus.VERIFIED,
      attendanceConfirmed: false,
    },
    DEFAULT_PACKAGE_CONFIG
  );
  assert.equal(missingAttend.eligible, false);
  assert.equal(missingAttend.creditAmount, 0);
  assert.equal(missingAttend.month1RemainingAfterCredit, 1_000_000);

  // Missing subsidy approval -> NOT eligible
  const missingSubsidy = evaluateConsultationCredit(
    EnrollmentStatus.STAGE1_VERIFIED,
    {
      mode: ConsultationMode.OFFLINE,
      feeAmount: 300_000,
      paymentStatus: TransactionStatus.VERIFIED,
      attendanceConfirmed: true,
    },
    DEFAULT_PACKAGE_CONFIG
  );
  assert.equal(missingSubsidy.eligible, false);
  assert.equal(missingSubsidy.creditAmount, 0);

  // Missing payment verification -> NOT eligible
  const missingPay = evaluateConsultationCredit(
    EnrollmentStatus.APPROVED_SUBSIDY,
    {
      mode: ConsultationMode.OFFLINE,
      feeAmount: 300_000,
      paymentStatus: TransactionStatus.PENDING,
      attendanceConfirmed: true,
    },
    DEFAULT_PACKAGE_CONFIG
  );
  assert.equal(missingPay.eligible, false);
  assert.equal(missingPay.creditAmount, 0);

  // All 3 met (ONLINE) -> 200k credited, remaining 800k
  const onlineOk = evaluateConsultationCredit(
    EnrollmentStatus.ENROLLED_ACTIVE,
    {
      mode: ConsultationMode.ONLINE,
      feeAmount: 200_000,
      paymentStatus: TransactionStatus.VERIFIED,
      attendanceConfirmed: true,
    },
    DEFAULT_PACKAGE_CONFIG
  );
  assert.equal(onlineOk.eligible, true);
  assert.equal(onlineOk.creditAmount, 200_000);
  assert.equal(onlineOk.month1RemainingAfterCredit, 800_000);

  // All 3 met (OFFLINE) -> 300k credited, remaining 700k
  const offlineOk = evaluateConsultationCredit(
    EnrollmentStatus.ENROLLED_ACTIVE,
    {
      mode: ConsultationMode.OFFLINE,
      feeAmount: 300_000,
      paymentStatus: TransactionStatus.VERIFIED,
      attendanceConfirmed: true,
    },
    DEFAULT_PACKAGE_CONFIG
  );
  assert.equal(offlineOk.eligible, true);
  assert.equal(offlineOk.creditAmount, 300_000);
  assert.equal(offlineOk.month1RemainingAfterCredit, 700_000);
});

test('invoice recalculation prevents double charge / double credit across repeated runs', () => {
  const app = makeSampleApplication({
    consultation: {
      mode: ConsultationMode.OFFLINE,
      feeAmount: 300_000,
      paymentStatus: TransactionStatus.VERIFIED,
      attendanceConfirmed: true,
    },
  });
  const firstRun = buildMonthlyInvoicesForEnrollment(app, DEFAULT_PACKAGE_CONFIG, []);
  const secondRun = buildMonthlyInvoicesForEnrollment(app, DEFAULT_PACKAGE_CONFIG, firstRun);

  assert.equal(secondRun[0].consultationCreditApplied, 300_000);
  assert.equal(secondRun[0].netPayable, 700_000);
  assert.equal(secondRun[1].consultationCreditApplied, 0);
  assert.equal(secondRun[1].netPayable, 600_000);
  assert.equal(secondRun[2].netPayable, 400_000);
  assert.equal(secondRun[3].netPayable, 200_000);
});

test('economic score is transparent and NEVER allows automated decisions', () => {
  const score = calculateEconomicScore({
    monthlyHouseholdIncome: 2_200_000,
    dependentsCount: 4,
    housingStatus: 'MENUMPANG_SEWA',
    insuranceStatus: 'BPJS_PBI',
    monthlyDiabetesExpense: 700_000,
    employmentStatus: 'INFORMAL_HARIAN',
  });
  assert.equal(score.automatedDecisionAllowed, false);
  assert.ok(score.totalScore >= 75);
  assert.equal(score.factors.length, 5);
});

test('two-stage verification workflow enforces role separation and forbids skipping Stage 1', () => {
  // Cannot jump directly from SUBMITTED to APPROVED_SUBSIDY
  const skipStage1 = canTransitionEnrollmentStatus(
    EnrollmentStatus.SUBMITTED,
    EnrollmentStatus.APPROVED_SUBSIDY,
    UserRole.PIMPINAN_KEUANGAN
  );
  assert.equal(skipStage1.allowed, false);

  // Admin/Asesor can pass Stage 1
  const stage1Asesor = canTransitionEnrollmentStatus(
    EnrollmentStatus.SUBMITTED,
    EnrollmentStatus.STAGE1_VERIFIED,
    UserRole.ADMIN_ASESOR
  );
  assert.equal(stage1Asesor.allowed, true);

  // Admin/Asesor CANNOT approve Stage 2 subsidy
  const stage2Asesor = canTransitionEnrollmentStatus(
    EnrollmentStatus.STAGE1_VERIFIED,
    EnrollmentStatus.APPROVED_SUBSIDY,
    UserRole.ADMIN_ASESOR
  );
  assert.equal(stage2Asesor.allowed, false);

  // Pimpinan/Keuangan CAN approve Stage 2 subsidy
  const stage2Pimpinan = canTransitionEnrollmentStatus(
    EnrollmentStatus.STAGE1_VERIFIED,
    EnrollmentStatus.APPROVED_SUBSIDY,
    UserRole.PIMPINAN_KEUANGAN
  );
  assert.equal(stage2Pimpinan.allowed, true);
});

test('voluntary alumni donation requires COMPLETED status, >= 100k minimum, and creates zero bills when not opted in', () => {
  // Blocked if still active
  const activeAttempt = validateAlumniDonationOptIn(
    EnrollmentStatus.ENROLLED_ACTIVE,
    150_000,
    DonationFrequency.BULANAN,
    10
  );
  assert.equal(activeAttempt.valid, false);

  // Blocked if < 100,000
  const lowAmount = validateAlumniDonationOptIn(
    EnrollmentStatus.COMPLETED,
    50_000,
    DonationFrequency.BULANAN,
    10
  );
  assert.equal(lowAmount.valid, false);

  // Allowed when COMPLETED and >= 100,000
  const validOptIn = validateAlumniDonationOptIn(
    EnrollmentStatus.COMPLETED,
    100_000,
    DonationFrequency.BULANAN,
    15
  );
  assert.equal(validOptIn.valid, true);

  // No bill or reminder if NOT_OPTED_IN or PAUSED or STOPPED
  assert.equal(
    shouldGenerateAlumniReminderOrBill(EnrollmentStatus.COMPLETED, {
      participantId: 'part-1',
      status: AlumniCommitmentStatus.NOT_OPTED_IN,
      amount: 0,
      frequency: DonationFrequency.BULANAN,
      preferredDayOfMonth: 10,
      reminderEnabled: false,
    }),
    false
  );
  assert.equal(
    shouldGenerateAlumniReminderOrBill(EnrollmentStatus.COMPLETED, {
      participantId: 'part-1',
      status: AlumniCommitmentStatus.PAUSED,
      amount: 200_000,
      frequency: DonationFrequency.BULANAN,
      preferredDayOfMonth: 10,
      reminderEnabled: true,
    }),
    false
  );
  assert.equal(
    shouldGenerateAlumniReminderOrBill(EnrollmentStatus.COMPLETED, {
      participantId: 'part-1',
      status: AlumniCommitmentStatus.ACTIVE,
      amount: 200_000,
      frequency: DonationFrequency.BULANAN,
      preferredDayOfMonth: 10,
      reminderEnabled: true,
    }),
    true
  );
});

test('donation ledger strictly sums VERIFIED transactions only', () => {
  const txs: FinancialTransaction[] = [
    {
      id: 't1',
      referenceCode: 'DON-001',
      category: TransactionCategory.ALUMNI_DONATION,
      status: TransactionStatus.VERIFIED,
      amount: 250_000,
      createdAt: '2026-11-01T00:00:00Z',
      actorLabel: 'Alumni A',
      paymentChannel: 'QRIS_DEMO',
      notes: 'Verified alumni',
    },
    {
      id: 't2',
      referenceCode: 'DON-002',
      category: TransactionCategory.ALUMNI_DONATION,
      status: TransactionStatus.PENDING,
      amount: 500_000,
      createdAt: '2026-11-02T00:00:00Z',
      actorLabel: 'Alumni B',
      paymentChannel: 'VA_DEMO',
      notes: 'Pending alumni - MUST NOT COUNT',
    },
    {
      id: 't3',
      referenceCode: 'CSR-001',
      category: TransactionCategory.CSR_DONATION,
      status: TransactionStatus.VERIFIED,
      amount: 50_000_000,
      createdAt: '2026-11-03T00:00:00Z',
      actorLabel: 'PT Mitra Sehat',
      paymentChannel: 'TRANSFER_DEMO',
      notes: 'Verified CSR',
    },
    {
      id: 't4',
      referenceCode: 'CSR-002',
      category: TransactionCategory.CSR_DONATION,
      status: TransactionStatus.FAILED,
      amount: 10_000_000,
      createdAt: '2026-11-04T00:00:00Z',
      actorLabel: 'PT Gagal',
      paymentChannel: 'TRANSFER_DEMO',
      notes: 'Failed CSR - MUST NOT COUNT',
    },
  ];

  const ledger = calculateDonationLedger(txs);
  assert.equal(ledger.verifiedAlumniTotal, 250_000);
  assert.equal(ledger.verifiedCsrTotal, 50_000_000);
  assert.equal(ledger.verifiedCombinedTotal, 50_250_000);
  assert.equal(ledger.pendingDonationTotal, 500_000);
  assert.equal(ledger.verifiedDonationCount, 2);
});

test('participant isolation prevents cross-participant exposure and CSR report contains zero PII', () => {
  const apps = [
    makeSampleApplication({ id: 'E1', participantId: 'part-1', fullName: 'Peserta Satu' }),
    makeSampleApplication({ id: 'E2', participantId: 'part-2', fullName: 'Peserta Dua' }),
  ];

  const participantView = filterApplicationsForRole(apps, UserRole.PESERTA, 'part-1');
  assert.equal(participantView.length, 1);
  assert.equal(participantView[0].participantId, 'part-1');

  const donorView = filterApplicationsForRole(apps, UserRole.DONATUR_CSR);
  assert.equal(donorView.length, 0);

  const invoices = apps.flatMap((a) => buildMonthlyInvoicesForEnrollment(a, DEFAULT_PACKAGE_CONFIG, []));
  const reports = buildAnonymousCohortReports(apps, invoices);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].cohortId, 'COH-2026-A');
  assert.equal(reports[0].totalParticipants, 2);
  const serialized = JSON.stringify(reports);
  assert.equal(serialized.includes('Peserta Satu'), false);
  assert.equal(serialized.includes('081200000001'), false);
});
