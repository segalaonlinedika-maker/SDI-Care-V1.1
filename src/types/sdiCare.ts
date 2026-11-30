export enum UserRole {
  PESERTA = 'PESERTA',
  ADMIN_ASESOR = 'ADMIN_ASESOR',
  PIMPINAN_KEUANGAN = 'PIMPINAN_KEUANGAN',
  DONATUR_CSR = 'DONATUR_CSR',
}

export enum EnrollmentStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  REVISION_REQUIRED = 'REVISION_REQUIRED',
  STAGE1_VERIFIED = 'STAGE1_VERIFIED',
  APPROVED_SUBSIDY = 'APPROVED_SUBSIDY',
  REJECTED = 'REJECTED',
  ENROLLED_ACTIVE = 'ENROLLED_ACTIVE',
  COMPLETED = 'COMPLETED',
}

export enum ConsultationMode {
  ONLINE = 'ONLINE',
  OFFLINE = 'OFFLINE',
}

export enum TransactionStatus {
  PENDING = 'PENDING',
  VERIFIED = 'VERIFIED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum TransactionCategory {
  CONSULTATION_FEE = 'CONSULTATION_FEE',
  MONTHLY_CONTRIBUTION = 'MONTHLY_CONTRIBUTION',
  SUBSIDY_ALLOCATION = 'SUBSIDY_ALLOCATION',
  ALUMNI_DONATION = 'ALUMNI_DONATION',
  CSR_DONATION = 'CSR_DONATION',
}

export enum DonationFrequency {
  SEKALI = 'SEKALI',
  BULANAN = 'BULANAN',
  TRIWULAN = 'TRIWULAN',
}

export enum AlumniCommitmentStatus {
  NOT_OPTED_IN = 'NOT_OPTED_IN',
  ACTIVE = 'ACTIVE',
  PAUSED = 'PAUSED',
  STOPPED = 'STOPPED',
}

export interface DemoUser {
  uid: string;
  role: UserRole;
  fullName: string;
  email: string;
  phone: string;
  organization?: string;
  participantId?: string;
}

export interface PackageConfig {
  id: string;
  name: string;
  monthlyGrossFees: [number, number, number, number];
  subsidyPercent: number;
  participantPercent: number;
  onlineConsultationFee: number;
  offlineConsultationFee: number;
  programDays: number;
  updatedAt: string;
  updatedBy: string;
}

export interface UploadedDemoFile {
  id: string;
  docType: 'KTP' | 'KK' | 'BUKTI_PENGHASILAN' | 'HASIL_LAB';
  fileName: string;
  fileSizeKb: number;
  mimeType: string;
  uploadedAt: string;
  verifiedByAssessor: boolean;
}

export interface EconomicProfileInput {
  monthlyHouseholdIncome: number; // IDR
  dependentsCount: number;
  housingStatus: 'MENUMPANG_SEWA' | 'KONTRAK_SEDERHANA' | 'MILIK_SENDIRI_KPR' | 'MILIK_SENDIRI_LUNAS';
  insuranceStatus: 'TIDAK_ADA' | 'BPJS_PBI' | 'BPJS_MANDIRI' | 'SWASTA';
  monthlyDiabetesExpense: number; // IDR
  employmentStatus: 'TIDAK_BEKERJA' | 'INFORMAL_HARIAN' | 'KARYAWAN_UMR' | 'WIRASWASTA_STABIL';
}

export interface EconomicScoreFactor {
  key: string;
  label: string;
  rawSummary: string;
  points: number;
  maxPoints: number;
}

export interface EconomicScoreResult {
  totalScore: number; // 0-100 (higher = greater economic need)
  recommendationBand: 'PRIORITAS_TINGGI' | 'REKOMENDASI_SUBSIDI' | 'PERLU_EVALUASI_LANJUT' | 'MANDIRI_SEBAGIAN';
  recommendationLabel: string;
  factors: EconomicScoreFactor[];
  automatedDecisionAllowed: false;
  governanceNote: string;
}

export interface VerificationAudit {
  stage1AssessorName?: string;
  stage1ReviewedAt?: string;
  stage1Note?: string;
  stage1Passed?: boolean;
  stage2ApproverName?: string;
  stage2DecidedAt?: string;
  stage2Note?: string;
  stage2Approved?: boolean;
}

export interface ConsultationRecord {
  mode: ConsultationMode;
  feeAmount: number;
  paymentStatus: TransactionStatus;
  paymentTransactionId?: string;
  attendanceConfirmed: boolean;
  attendedAt?: string;
  creditAppliedInvoiceId?: string; // Idempotency guard against double charge/double credit
}

export interface MonthlyInvoice {
  id: string;
  enrollmentId: string;
  participantId: string;
  monthIndex: 1 | 2 | 3 | 4;
  grossFee: number;
  subsidyAmount: number;
  baseParticipantShare: number;
  consultationCreditApplied: number;
  netPayable: number;
  paidAmount: number;
  dueDate: string;
  status: 'UNPAID' | 'PARTIAL' | 'PAID' | 'VOID';
  creditLockKey?: string;
}

export interface ControlBookEntry {
  id: string;
  enrollmentId: string;
  dayNumber: number;
  scheduledDate: string;
  sessionTitle: string;
  category: 'KONSULTASI' | 'EDUKASI_GIZI' | 'CEK_LAB' | 'KONSELING_OBAT';
  mode: ConsultationMode;
  completed: boolean;
  fastingGlucoseMgDl?: number;
  postPrandialMgDl?: number;
  mentorNote?: string;
}

export interface AlumniDonationCommitment {
  participantId: string;
  status: AlumniCommitmentStatus;
  amount: number; // >= 100000 when opted in
  frequency: DonationFrequency;
  preferredDayOfMonth: number; // 1..28
  optedInAt?: string;
  updatedAt?: string;
  reminderEnabled: boolean;
  consentNote?: string;
}

export interface ConsentRecord {
  privacyPolicyAccepted: boolean;
  medicalDataProcessingAccepted: boolean;
  whatsappReminderOptIn: boolean;
  anonymousImpactReportingAccepted: boolean;
  updatedAt: string;
}

export interface EnrollmentApplication {
  id: string;
  participantId: string;
  participantCode: string; // Anonymized cohort/code e.g. SDI-2026-014
  fullName: string;
  age: number;
  city: string;
  phone: string;
  diabetesType: 'Tipe 2' | 'Tipe 1' | 'Gestasional' | 'Prediabetes Risiko Tinggi';
  baselineHbA1c: number;
  latestHbA1c?: number;
  cohortId: string;
  status: EnrollmentStatus;
  submittedAt?: string;
  programStartDate?: string;
  currentProgramDay: number; // 0..120
  economicProfile: EconomicProfileInput;
  documents: UploadedDemoFile[];
  verification: VerificationAudit;
  consultation: ConsultationRecord;
  controlBook: ControlBookEntry[];
  consent: ConsentRecord;
  alumniCommitment: AlumniDonationCommitment;
}

export interface FinancialTransaction {
  id: string;
  referenceCode: string;
  category: TransactionCategory;
  status: TransactionStatus;
  amount: number;
  createdAt: string;
  verifiedAt?: string;
  actorLabel: string;
  participantId?: string;
  enrollmentId?: string;
  invoiceId?: string;
  csrPartnerId?: string;
  restrictedFundId?: string;
  paymentChannel: 'VA_DEMO' | 'QRIS_DEMO' | 'TRANSFER_DEMO' | 'INTERNAL_SUBSIDY';
  webhookEventId?: string;
  notes: string;
}

export interface CsrPartner {
  id: string;
  organizationName: string;
  sector: string;
  picName: string;
  picEmail: string;
  stage: 'PROSPEK' | 'NEGOSIASI' | 'KOMITMEN_AKTIF' | 'SELESAI';
  pledgedAmount: number;
  cohortFocus: string;
  lastContactDate: string;
  nextFollowUpDate: string;
  notes: string;
}

export interface RestrictedFund {
  id: string;
  csrPartnerId: string;
  fundName: string;
  targetCohort: string;
  targetBeneficiaries: number;
  allocatedBeneficiaries: number;
  totalReceivedVerified: number;
  disbursedSubsidy: number;
  restrictionRule: string;
}

export interface WebhookEventStub {
  id: string;
  provider: 'MIDTRANS_STUB' | 'XENDIT_STUB';
  eventType: 'payment.verified' | 'payment.failed';
  signatureStatus: 'VALID_HMAC_SIMULATED' | 'REJECTED_INVALID_SIG';
  transactionId: string;
  receivedAt: string;
  idempotencyKey: string;
}

export interface WhatsAppReminderStub {
  id: string;
  participantCode: string;
  purpose: 'JADWAL_KONTROL' | 'STATUS_VERIFIKASI' | 'DONASI_ALUMNI_OPT_IN';
  optInVerified: boolean;
  templateName: string;
  scheduledFor: string;
  deliveryState: 'QUEUED_STUB' | 'BLOCKED_NO_OPT_IN' | 'SENT_SIMULATED';
}

export interface AssessmentDraft {
  step: number;
  fullName: string;
  age: number;
  city: string;
  phone: string;
  diabetesType: EnrollmentApplication['diabetesType'];
  baselineHbA1c: number;
  consultationMode: ConsultationMode;
  economicProfile: EconomicProfileInput;
  documents: UploadedDemoFile[];
  consent: ConsentRecord;
  lastSavedAt?: string;
}

export interface SdiCareDatabase {
  packageConfig: PackageConfig;
  applications: EnrollmentApplication[];
  invoices: MonthlyInvoice[];
  transactions: FinancialTransaction[];
  csrPartners: CsrPartner[];
  restrictedFunds: RestrictedFund[];
  webhookStubs: WebhookEventStub[];
  whatsappStubs: WhatsAppReminderStub[];
}
