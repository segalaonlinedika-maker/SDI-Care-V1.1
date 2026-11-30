import { useCallback, useEffect, useState } from 'react';
import {
  AlumniCommitmentStatus,
  AssessmentDraft,
  ConsultationMode,
  CsrPartner,
  DemoUser,
  DonationFrequency,
  EnrollmentApplication,
  EnrollmentStatus,
  FinancialTransaction,
  PackageConfig,
  SdiCareDatabase,
  TransactionCategory,
  TransactionStatus,
  UserRole,
} from '../types/sdiCare';
import {
  buildMonthlyInvoicesForEnrollment,
  canTransitionEnrollmentStatus,
  validateAlumniDonationOptIn,
} from '../domain/sdiCareEngine';
import { DEMO_USERS, INITIAL_ASSESSMENT_DRAFT, createSeedDatabase } from '../data/seedData';

const DB_STORAGE_KEY = 'sdi_care_proto_db_v1';
const DRAFT_STORAGE_KEY = 'sdi_care_proto_draft_v1';
const USER_STORAGE_KEY = 'sdi_care_proto_user_v1';

function safeLoad<T>(key: string, fallback: () => T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

export function useSdiCareStore() {
  const [db, setDb] = useState<SdiCareDatabase>(() => safeLoad(DB_STORAGE_KEY, createSeedDatabase));
  const [draft, setDraft] = useState<AssessmentDraft>(() =>
    safeLoad(DRAFT_STORAGE_KEY, () => ({ ...INITIAL_ASSESSMENT_DRAFT }))
  );
  const [currentUser, setCurrentUser] = useState<DemoUser | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return DEMO_USERS[0];
    }
    return safeLoad<DemoUser | null>(USER_STORAGE_KEY, () => null);
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }, [db]);

  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
  }, [draft]);

  useEffect(() => {
    try {
      if (currentUser) {
        window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
      } else {
        window.localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [currentUser]);

  const loginAsDemoUser = useCallback((user: DemoUser) => {
    setCurrentUser(user);
  }, []);

  const registerDemoParticipant = useCallback(
    (payload: { fullName: string; email: string; phone: string }) => {
      const uid = `usr-demo-${Date.now()}`;
      const participantId = `part-demo-${Date.now()}`;
      const newUser: DemoUser = {
        uid,
        role: UserRole.PESERTA,
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        phone: payload.phone.trim(),
        participantId,
      };
      setDraft((prev) => ({
        ...prev,
        fullName: newUser.fullName,
        phone: newUser.phone,
        lastSavedAt: new Date().toISOString(),
      }));
      setCurrentUser(newUser);
    },
    []
  );

  const logout = useCallback(() => {
    setCurrentUser(null);
  }, []);

  const updateDraft = useCallback((patch: Partial<AssessmentDraft>) => {
    setDraft((prev) => ({
      ...prev,
      ...patch,
      lastSavedAt: new Date().toISOString(),
    }));
  }, []);

  const rebuildInvoicesForApp = useCallback(
    (
      nextApplications: EnrollmentApplication[],
      appId: string,
      pkg: PackageConfig,
      currentInvoices: SdiCareDatabase['invoices']
    ) => {
      const target = nextApplications.find((a) => a.id === appId);
      if (!target) return currentInvoices;
      const otherInvoices = currentInvoices.filter((inv) => inv.enrollmentId !== appId);
      const existingForApp = currentInvoices.filter((inv) => inv.enrollmentId === appId);
      const recalculated = buildMonthlyInvoicesForEnrollment(target, pkg, existingForApp);
      return [...otherInvoices, ...recalculated];
    },
    []
  );

  const submitAssessmentDraft = useCallback((): { ok: boolean; error?: string; enrollmentId?: string } => {
    if (!currentUser || currentUser.role !== UserRole.PESERTA || !currentUser.participantId) {
      return { ok: false, error: 'Hanya akun Peserta yang dapat mengirim pengajuan.' };
    }
    if (!draft.fullName.trim() || !draft.phone.trim() || !draft.city.trim()) {
      return { ok: false, error: 'Nama lengkap, kota, dan nomor telepon wajib diisi.' };
    }
    if (!draft.consent.privacyPolicyAccepted || !draft.consent.medicalDataProcessingAccepted) {
      return { ok: false, error: 'Persetujuan kebijakan privasi dan pemrosesan data medis wajib dicentang.' };
    }
    if (draft.documents.length === 0) {
      return { ok: false, error: 'Unggah minimal satu berkas demo sebelum mengirim pengajuan.' };
    }

    const now = new Date().toISOString();
    const num = db.applications.length + 1;
    const enrollmentId = `ENR-2026-${String(num).padStart(3, '0')}`;
    const participantCode = `SDI-2026-${String(num).padStart(3, '0')}`;
    const consultFee =
      draft.consultationMode === ConsultationMode.ONLINE
        ? db.packageConfig.onlineConsultationFee
        : db.packageConfig.offlineConsultationFee;
    const txId = `TX-2026-${String(db.transactions.length + 1).padStart(3, '0')}`;

    const newApp: EnrollmentApplication = {
      id: enrollmentId,
      participantId: currentUser.participantId,
      participantCode,
      fullName: draft.fullName.trim(),
      age: draft.age,
      city: draft.city.trim(),
      phone: draft.phone.trim(),
      diabetesType: draft.diabetesType,
      baselineHbA1c: draft.baselineHbA1c,
      cohortId: 'COH-2026-B',
      status: EnrollmentStatus.SUBMITTED,
      submittedAt: now,
      currentProgramDay: 0,
      economicProfile: { ...draft.economicProfile },
      documents: [...draft.documents],
      verification: {},
      consultation: {
        mode: draft.consultationMode,
        feeAmount: consultFee,
        paymentStatus: TransactionStatus.PENDING,
        paymentTransactionId: txId,
        attendanceConfirmed: false,
      },
      controlBook: [
        {
          id: `cb-${enrollmentId}-1`,
          enrollmentId,
          dayNumber: 1,
          scheduledDate: '2026-12-08',
          sessionTitle: 'Konsultasi Awal & Pemetaan Target 120 Hari',
          category: 'KONSULTASI',
          mode: draft.consultationMode,
          completed: false,
        },
        {
          id: `cb-${enrollmentId}-2`,
          enrollmentId,
          dayNumber: 30,
          scheduledDate: '2027-01-07',
          sessionTitle: 'Edukasi Gizi 3J & Evaluasi Bulan 1',
          category: 'EDUKASI_GIZI',
          mode: ConsultationMode.ONLINE,
          completed: false,
        },
        {
          id: `cb-${enrollmentId}-3`,
          enrollmentId,
          dayNumber: 60,
          scheduledDate: '2027-02-06',
          sessionTitle: 'Pemeriksaan Gula Darah & Evaluasi Tengah Program',
          category: 'CEK_LAB',
          mode: ConsultationMode.OFFLINE,
          completed: false,
        },
      ],
      consent: { ...draft.consent, updatedAt: now },
      alumniCommitment: {
        participantId: currentUser.participantId,
        status: AlumniCommitmentStatus.NOT_OPTED_IN,
        amount: 0,
        frequency: DonationFrequency.BULANAN,
        preferredDayOfMonth: 5,
        reminderEnabled: false,
      },
    };

    const consultTx: FinancialTransaction = {
      id: txId,
      referenceCode: `CON-${draft.consultationMode === ConsultationMode.ONLINE ? 'ON' : 'OFF'}-${String(num).padStart(3, '0')}`,
      category: TransactionCategory.CONSULTATION_FEE,
      status: TransactionStatus.PENDING,
      amount: consultFee,
      createdAt: now,
      actorLabel: `${newApp.fullName} (${participantCode})`,
      participantId: newApp.participantId,
      enrollmentId,
      paymentChannel: draft.consultationMode === ConsultationMode.ONLINE ? 'QRIS_DEMO' : 'VA_DEMO',
      notes: `Biaya konsultasi ${draft.consultationMode} di muka (demo). Baru dikreditkan ke Bulan 1 setelah VERIFIED, subsidi disetujui, & hadir pendampingan.`,
    };

    setDb((prev) => {
      const nextApps = [newApp, ...prev.applications];
      const nextInvoices = rebuildInvoicesForApp(nextApps, enrollmentId, prev.packageConfig, prev.invoices);
      const nextWa = [
        {
          id: `WA-${String(prev.whatsappStubs.length + 1).padStart(3, '0')}`,
          participantCode,
          purpose: 'STATUS_VERIFIKASI' as const,
          optInVerified: newApp.consent.whatsappReminderOptIn,
          templateName: 'sdi_status_pengajuan_id',
          scheduledFor: now,
          deliveryState: newApp.consent.whatsappReminderOptIn
            ? ('QUEUED_STUB' as const)
            : ('BLOCKED_NO_OPT_IN' as const),
        },
        ...prev.whatsappStubs,
      ];
      return {
        ...prev,
        applications: nextApps,
        invoices: nextInvoices,
        transactions: [consultTx, ...prev.transactions],
        whatsappStubs: nextWa,
      };
    });

    setDraft({ ...INITIAL_ASSESSMENT_DRAFT });
    return { ok: true, enrollmentId };
  }, [currentUser, db.applications.length, db.packageConfig, db.transactions.length, draft, rebuildInvoicesForApp]);

  const performStage1Review = useCallback(
    (enrollmentId: string, pass: boolean, note: string): { ok: boolean; error?: string } => {
      if (!currentUser) return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
      if (!note.trim()) return { ok: false, error: 'Catatan asesor wajib diisi untuk audit trail.' };

      const target = db.applications.find((a) => a.id === enrollmentId);
      if (!target) return { ok: false, error: 'Pengajuan tidak ditemukan.' };

      const nextStatus = pass ? EnrollmentStatus.STAGE1_VERIFIED : EnrollmentStatus.REVISION_REQUIRED;
      const check = canTransitionEnrollmentStatus(target.status, nextStatus, currentUser.role);
      if (!check.allowed) return { ok: false, error: check.reason };

      setDb((prev) => {
        const nextApps = prev.applications.map((a) => {
          if (a.id !== enrollmentId) return a;
          return {
            ...a,
            status: nextStatus,
            documents: a.documents.map((d) => ({ ...d, verifiedByAssessor: pass })),
            verification: {
              ...a.verification,
              stage1AssessorName: currentUser.fullName,
              stage1ReviewedAt: new Date().toISOString(),
              stage1Note: note.trim(),
              stage1Passed: pass,
            },
          };
        });
        return {
          ...prev,
          applications: nextApps,
          invoices: rebuildInvoicesForApp(nextApps, enrollmentId, prev.packageConfig, prev.invoices),
        };
      });
      return { ok: true };
    },
    [currentUser, db.applications, rebuildInvoicesForApp]
  );

  const performStage2Decision = useCallback(
    (enrollmentId: string, approve: boolean, note: string): { ok: boolean; error?: string } => {
      if (!currentUser) return { ok: false, error: 'Sesi pengguna tidak ditemukan.' };
      if (!note.trim()) return { ok: false, error: 'Catatan keputusan Pimpinan/Keuangan wajib diisi.' };

      const target = db.applications.find((a) => a.id === enrollmentId);
      if (!target) return { ok: false, error: 'Pengajuan tidak ditemukan.' };

      const nextStatus = approve ? EnrollmentStatus.APPROVED_SUBSIDY : EnrollmentStatus.REJECTED;
      const check = canTransitionEnrollmentStatus(target.status, nextStatus, currentUser.role);
      if (!check.allowed) return { ok: false, error: check.reason };

      setDb((prev) => {
        const nextApps = prev.applications.map((a) => {
          if (a.id !== enrollmentId) return a;
          return {
            ...a,
            status: nextStatus,
            programStartDate: approve ? new Date().toISOString().slice(0, 10) : a.programStartDate,
            verification: {
              ...a.verification,
              stage2ApproverName: currentUser.fullName,
              stage2DecidedAt: new Date().toISOString(),
              stage2Note: note.trim(),
              stage2Approved: approve,
            },
          };
        });
        return {
          ...prev,
          applications: nextApps,
          invoices: rebuildInvoicesForApp(nextApps, enrollmentId, prev.packageConfig, prev.invoices),
        };
      });
      return { ok: true };
    },
    [currentUser, db.applications, rebuildInvoicesForApp]
  );

  const confirmAttendanceAndActivate = useCallback(
    (enrollmentId: string) => {
      setDb((prev) => {
        const now = new Date().toISOString();
        const nextApps = prev.applications.map((a) => {
          if (a.id !== enrollmentId) return a;
          const nextStatus =
            a.status === EnrollmentStatus.APPROVED_SUBSIDY
              ? EnrollmentStatus.ENROLLED_ACTIVE
              : a.status;
          return {
            ...a,
            status: nextStatus,
            currentProgramDay: Math.max(1, a.currentProgramDay),
            consultation: {
              ...a.consultation,
              attendanceConfirmed: true,
              attendedAt: now,
              creditAppliedInvoiceId: `INV-${a.id}-M1`,
            },
          };
        });
        return {
          ...prev,
          applications: nextApps,
          invoices: rebuildInvoicesForApp(nextApps, enrollmentId, prev.packageConfig, prev.invoices),
        };
      });
    },
    [rebuildInvoicesForApp]
  );

  const completeProgram120Days = useCallback(
    (enrollmentId: string) => {
      setDb((prev) => {
        const nextApps = prev.applications.map((a) => {
          if (a.id !== enrollmentId) return a;
          return {
            ...a,
            status: EnrollmentStatus.COMPLETED,
            currentProgramDay: prev.packageConfig.programDays,
            latestHbA1c: a.latestHbA1c ?? Number(Math.max(6.4, a.baselineHbA1c - 1.7).toFixed(1)),
          };
        });
        return {
          ...prev,
          applications: nextApps,
        };
      });
    },
    []
  );

  const updateControlBookEntry = useCallback(
    (
      enrollmentId: string,
      entryId: string,
      patch: {
        completed: boolean;
        fastingGlucoseMgDl?: number;
        postPrandialMgDl?: number;
        mentorNote?: string;
      }
    ) => {
      setDb((prev) => ({
        ...prev,
        applications: prev.applications.map((app) => {
          if (app.id !== enrollmentId) return app;
          return {
            ...app,
            controlBook: app.controlBook.map((cb) => (cb.id === entryId ? { ...cb, ...patch } : cb)),
          };
        }),
      }));
    },
    []
  );

  const verifyTransactionViaWebhookStub = useCallback(
    (txId: string) => {
      setDb((prev) => {
        const now = new Date().toISOString();
        const targetTx = prev.transactions.find((t) => t.id === txId);
        if (!targetTx || targetTx.status === TransactionStatus.VERIFIED) return prev;

        const webhookId = `WH-${String(prev.webhookStubs.length + 1).padStart(3, '0')}`;
        const nextTransactions = prev.transactions.map((t) =>
          t.id === txId
            ? { ...t, status: TransactionStatus.VERIFIED, verifiedAt: now, webhookEventId: webhookId }
            : t
        );

        let nextApps = prev.applications;
        let nextInvoices = prev.invoices;

        if (targetTx.category === TransactionCategory.CONSULTATION_FEE && targetTx.enrollmentId) {
          nextApps = prev.applications.map((a) =>
            a.id === targetTx.enrollmentId
              ? {
                  ...a,
                  consultation: {
                    ...a.consultation,
                    paymentStatus: TransactionStatus.VERIFIED,
                  },
                }
              : a
          );
          nextInvoices = rebuildInvoicesForApp(
            nextApps,
            targetTx.enrollmentId,
            prev.packageConfig,
            prev.invoices
          );
        }

        if (targetTx.category === TransactionCategory.MONTHLY_CONTRIBUTION && targetTx.invoiceId) {
          nextInvoices = prev.invoices.map((inv) => {
            if (inv.id !== targetTx.invoiceId) return inv;
            const nextPaid = Math.min(inv.netPayable, inv.paidAmount + targetTx.amount);
            return {
              ...inv,
              paidAmount: nextPaid,
              status: nextPaid >= inv.netPayable ? 'PAID' : 'PARTIAL',
            };
          });
        }

        let nextFunds = prev.restrictedFunds;
        if (targetTx.category === TransactionCategory.CSR_DONATION && targetTx.restrictedFundId) {
          nextFunds = prev.restrictedFunds.map((f) =>
            f.id === targetTx.restrictedFundId
              ? { ...f, totalReceivedVerified: f.totalReceivedVerified + targetTx.amount }
              : f
          );
        }

        return {
          ...prev,
          applications: nextApps,
          invoices: nextInvoices,
          transactions: nextTransactions,
          restrictedFunds: nextFunds,
          webhookStubs: [
            {
              id: webhookId,
              provider: 'MIDTRANS_STUB',
              eventType: 'payment.verified',
              signatureStatus: 'VALID_HMAC_SIMULATED',
              transactionId: txId,
              receivedAt: now,
              idempotencyKey: `idem-${txId.toLowerCase()}-v1`,
            },
            ...prev.webhookStubs,
          ],
        };
      });
    },
    [rebuildInvoicesForApp]
  );

  const payMonthlyInvoiceDemo = useCallback((invoiceId: string) => {
    setDb((prev) => {
      const inv = prev.invoices.find((i) => i.id === invoiceId);
      if (!inv || inv.status === 'PAID' || inv.status === 'VOID') return prev;
      const remaining = Math.max(0, inv.netPayable - inv.paidAmount);
      if (remaining <= 0) return prev;
      const app = prev.applications.find((a) => a.id === inv.enrollmentId);
      const now = new Date().toISOString();
      const txId = `TX-2026-${String(prev.transactions.length + 1).padStart(3, '0')}`;

      const newTx: FinancialTransaction = {
        id: txId,
        referenceCode: `KTR-M${inv.monthIndex}-${app?.participantCode.slice(-3) ?? '000'}`,
        category: TransactionCategory.MONTHLY_CONTRIBUTION,
        status: TransactionStatus.PENDING,
        amount: remaining,
        createdAt: now,
        actorLabel: `${app?.fullName ?? 'Peserta'} (${app?.participantCode ?? '-'})`,
        participantId: inv.participantId,
        enrollmentId: inv.enrollmentId,
        invoiceId: inv.id,
        paymentChannel: 'VA_DEMO',
        notes: `Pembayaran demo kontribusi Bulan ${inv.monthIndex} (menunggu verifikasi Keuangan / webhook).`,
      };

      return {
        ...prev,
        transactions: [newTx, ...prev.transactions],
      };
    });
  }, []);

  const updatePackageConfig = useCallback((nextConfig: PackageConfig) => {
    setDb((prev) => {
      let nextInvoices = prev.invoices;
      for (const app of prev.applications) {
        nextInvoices = rebuildInvoicesForApp(prev.applications, app.id, nextConfig, nextInvoices);
      }
      return {
        ...prev,
        packageConfig: {
          ...nextConfig,
          updatedAt: new Date().toISOString(),
        },
        invoices: nextInvoices,
      };
    });
  }, [rebuildInvoicesForApp]);

  const saveAlumniDonationCommitment = useCallback(
    (
      enrollmentId: string,
      payload: {
        amount: number;
        frequency: DonationFrequency;
        preferredDayOfMonth: number;
        reminderEnabled: boolean;
      }
    ): { ok: boolean; error?: string } => {
      const app = db.applications.find((a) => a.id === enrollmentId);
      if (!app) return { ok: false, error: 'Data program tidak ditemukan.' };

      const check = validateAlumniDonationOptIn(
        app.status,
        payload.amount,
        payload.frequency,
        payload.preferredDayOfMonth
      );
      if (!check.valid) return { ok: false, error: check.error };

      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.id === enrollmentId
            ? {
                ...a,
                alumniCommitment: {
                  participantId: a.participantId,
                  status: AlumniCommitmentStatus.ACTIVE,
                  amount: payload.amount,
                  frequency: payload.frequency,
                  preferredDayOfMonth: payload.preferredDayOfMonth,
                  optedInAt: a.alumniCommitment.optedInAt ?? now,
                  updatedAt: now,
                  reminderEnabled: payload.reminderEnabled,
                  consentNote: 'Komitmen sukarela alumni — terpisah penuh dari subsidi & biaya program.',
                },
              }
            : a
        ),
        whatsappStubs: payload.reminderEnabled
          ? [
              {
                id: `WA-${String(prev.whatsappStubs.length + 1).padStart(3, '0')}`,
                participantCode: app.participantCode,
                purpose: 'DONASI_ALUMNI_OPT_IN',
                optInVerified: app.consent.whatsappReminderOptIn,
                templateName: 'sdi_alumni_donasi_sukarela_id',
                scheduledFor: `2026-12-${String(payload.preferredDayOfMonth).padStart(2, '0')}T09:00:00Z`,
                deliveryState: app.consent.whatsappReminderOptIn ? 'QUEUED_STUB' : 'BLOCKED_NO_OPT_IN',
              },
              ...prev.whatsappStubs,
            ]
          : prev.whatsappStubs,
      }));
      return { ok: true };
    },
    [db.applications]
  );

  const changeAlumniCommitmentStatus = useCallback(
    (enrollmentId: string, nextStatus: AlumniCommitmentStatus.PAUSED | AlumniCommitmentStatus.ACTIVE | AlumniCommitmentStatus.STOPPED) => {
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        applications: prev.applications.map((a) => {
          if (a.id !== enrollmentId) return a;
          return {
            ...a,
            alumniCommitment: {
              ...a.alumniCommitment,
              status: nextStatus,
              reminderEnabled: nextStatus === AlumniCommitmentStatus.ACTIVE ? a.alumniCommitment.reminderEnabled : false,
              updatedAt: now,
            },
          };
        }),
      }));
    },
    []
  );

  const recordAlumniDonationDemoTx = useCallback((enrollmentId: string, amount: number) => {
    setDb((prev) => {
      const app = prev.applications.find((a) => a.id === enrollmentId);
      if (!app || app.status !== EnrollmentStatus.COMPLETED || amount < 100_000) return prev;
      const now = new Date().toISOString();
      const txId = `TX-2026-${String(prev.transactions.length + 1).padStart(3, '0')}`;
      const newTx: FinancialTransaction = {
        id: txId,
        referenceCode: `ALM-${app.participantCode.slice(-3)}-${String(prev.transactions.length + 1)}`,
        category: TransactionCategory.ALUMNI_DONATION,
        status: TransactionStatus.PENDING,
        amount,
        createdAt: now,
        actorLabel: `Alumni ${app.participantCode} (Sukarela)`,
        participantId: app.participantId,
        enrollmentId: app.id,
        paymentChannel: 'QRIS_DEMO',
        notes: 'Donasi sukarela alumni (PENDING — belum masuk Buku Donasi hingga status VERIFIED).',
      };
      return {
        ...prev,
        transactions: [newTx, ...prev.transactions],
      };
    });
  }, []);

  const updateConsentForParticipant = useCallback(
    (
      participantId: string,
      patch: Partial<EnrollmentApplication['consent']>
    ) => {
      const now = new Date().toISOString();
      setDb((prev) => ({
        ...prev,
        applications: prev.applications.map((a) =>
          a.participantId === participantId
            ? { ...a, consent: { ...a.consent, ...patch, updatedAt: now } }
            : a
        ),
      }));
    },
    []
  );

  const addCsrPartnerDemo = useCallback((partner: Omit<CsrPartner, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      csrPartners: [
        {
          ...partner,
          id: `csr-${String(prev.csrPartners.length + 1).padStart(3, '0')}`,
        },
        ...prev.csrPartners,
      ],
    }));
  }, []);

  const resetDemoDatabase = useCallback(() => {
    const fresh = createSeedDatabase();
    setDb(fresh);
    setDraft({ ...INITIAL_ASSESSMENT_DRAFT });
  }, []);

  return {
    db,
    draft,
    currentUser,
    demoUsers: DEMO_USERS,
    loginAsDemoUser,
    registerDemoParticipant,
    logout,
    updateDraft,
    submitAssessmentDraft,
    performStage1Review,
    performStage2Decision,
    confirmAttendanceAndActivate,
    completeProgram120Days,
    updateControlBookEntry,
    verifyTransactionViaWebhookStub,
    payMonthlyInvoiceDemo,
    updatePackageConfig,
    saveAlumniDonationCommitment,
    changeAlumniCommitmentStatus,
    recordAlumniDonationDemoTx,
    updateConsentForParticipant,
    addCsrPartnerDemo,
    resetDemoDatabase,
  };
}
