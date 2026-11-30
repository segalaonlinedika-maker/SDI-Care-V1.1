import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react';
import { UserRole } from './types/sdiCare';
import { filterApplicationsForRole, getRoleLabelIndonesian } from './domain/sdiCareEngine';
import { useSdiCareStore } from './store/useSdiCareStore';
import {
  BrandLogo,
  DemoDisclaimerBanner,
  OfflineIndicator,
  PWAInstallButton,
} from './components/ui/SharedUI';
import { DemoAuthScreen } from './components/auth/DemoAuthScreen';
import {
  PARTICIPANT_NAV_ITEMS,
  ParticipantPortal,
  ParticipantTab,
} from './components/participant/ParticipantPortal';
import {
  ASSESSOR_NAV_ITEMS,
  AssessorPortal,
  AssessorTab,
} from './components/assessor/AssessorPortal';
import {
  FINANCE_NAV_ITEMS,
  FinancePortal,
  FinanceTab,
} from './components/finance/FinancePortal';
import {
  DONOR_NAV_ITEMS,
  DonorPortal,
  DonorTab,
} from './components/donor/DonorPortal';
import { ArchitectureHub } from './components/docs/ArchitectureHub';
import { PrivacyConsentPage } from './components/legal/PrivacyConsentPage';

type GlobalOverlayView = 'NONE' | 'ARCHITECTURE' | 'PRIVACY';

export default function App() {
  const store = useSdiCareStore();
  const [globalView, setGlobalView] = useState<GlobalOverlayView>('NONE');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [participantTab, setParticipantTab] = useState<ParticipantTab>('dashboard');
  const [assessorTab, setAssessorTab] = useState<AssessorTab>('antrean');
  const [financeTab, setFinanceTab] = useState<FinanceTab>('persetujuan');
  const [donorTab, setDonorTab] = useState<DonorTab>('ringkasan');

  const activeParticipantApp = useMemo(() => {
    if (!store.currentUser || store.currentUser.role !== UserRole.PESERTA) return undefined;
    return filterApplicationsForRole(
      store.db.applications,
      UserRole.PESERTA,
      store.currentUser.participantId
    )[0];
  }, [store.currentUser, store.db.applications]);

  // Pre-auth privacy page view
  if (!store.currentUser) {
    if (globalView === 'PRIVACY') {
      return (
        <div className="min-h-screen bg-[#F6F8FB]">
          <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between">
            <BrandLogo compact />
            <PWAInstallButton />
          </header>
          <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
            <PrivacyConsentPage onBack={() => setGlobalView('NONE')} />
          </main>
          <OfflineIndicator />
        </div>
      );
    }

    return (
      <>
        <DemoAuthScreen
          demoUsers={store.demoUsers}
          onLoginDemo={(u) => {
            store.loginAsDemoUser(u);
            setGlobalView('NONE');
          }}
          onRegisterParticipant={(payload) => {
            store.registerDemoParticipant(payload);
            setParticipantTab('asesmen');
            setGlobalView('NONE');
          }}
          onOpenPrivacy={() => setGlobalView('PRIVACY')}
        />
        <OfflineIndicator />
      </>
    );
  }

  const role = store.currentUser.role;

  // Determine current portal navigation items (max 5 items for clean mobile bottom bar)
  const portalNavItems =
    role === UserRole.PESERTA
      ? PARTICIPANT_NAV_ITEMS.map((item) => ({
          id: item.id,
          label: item.label,
          Icon: item.Icon,
          active: globalView === 'NONE' && participantTab === item.id,
          onClick: () => {
            setGlobalView('NONE');
            setParticipantTab(item.id);
          },
        }))
      : role === UserRole.ADMIN_ASESOR
        ? ASSESSOR_NAV_ITEMS.map((item) => ({
            id: item.id,
            label: item.label,
            Icon: item.Icon,
            active: globalView === 'NONE' && assessorTab === item.id,
            onClick: () => {
              setGlobalView('NONE');
              setAssessorTab(item.id);
            },
          }))
        : role === UserRole.PIMPINAN_KEUANGAN
          ? FINANCE_NAV_ITEMS.map((item) => ({
              id: item.id,
              label: item.label,
              Icon: item.Icon,
              active: globalView === 'NONE' && financeTab === item.id,
              onClick: () => {
                setGlobalView('NONE');
                setFinanceTab(item.id);
              },
            }))
          : DONOR_NAV_ITEMS.map((item) => ({
              id: item.id,
              label: item.label,
              Icon: item.Icon,
              active: globalView === 'NONE' && donorTab === item.id,
              onClick: () => {
                setGlobalView('NONE');
                setDonorTab(item.id);
              },
            }));

  const handleSwitchDemoUser = (uid: string) => {
    const found = store.demoUsers.find((u) => u.uid === uid);
    if (!found) return;
    store.loginAsDemoUser(found);
    setGlobalView('NONE');
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex flex-col lg:flex-row">
      {/* Desktop Persistent Sidebar (260px) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[264px] lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="px-5 py-4 border-b border-slate-200">
          <BrandLogo compact />
        </div>

        {/* Demo Role Switcher inside sidebar */}
        <div className="px-4 py-4 border-b border-slate-100 space-y-1.5">
          <label htmlFor="desktop-role-switch" className="block text-[11px] font-semibold text-slate-500">
            Ganti Akun Portal Demo
          </label>
          <select
            id="desktop-role-switch"
            value={store.currentUser.uid}
            onChange={(e) => handleSwitchDemoUser(e.target.value)}
            className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0B2755]"
          >
            {store.demoUsers.map((u) => (
              <option key={u.uid} value={u.uid}>
                {getRoleLabelIndonesian(u.role)} — {u.fullName.split('(')[0].trim()}
              </option>
            ))}
            {!store.demoUsers.some((u) => u.uid === store.currentUser?.uid) && (
              <option value={store.currentUser.uid}>
                Peserta Demo — {store.currentUser.fullName}
              </option>
            )}
          </select>
        </div>

        {/* Primary portal nav */}
        <nav aria-label="Navigasi Portal" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="px-2.5 pb-1.5 text-[11px] font-semibold text-slate-400">
            Portal {getRoleLabelIndonesian(role)}
          </p>
          {portalNavItems.map(({ id, label, Icon, active, onClick }) => (
            <button
              key={id}
              type="button"
              onClick={onClick}
              className={`w-full flex items-center gap-3 min-h-[42px] px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#0B2755] text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          ))}

          <div className="pt-5 mt-4 border-t border-slate-100 space-y-1">
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold text-slate-400">
              Tata Kelola &amp; Cetak Biru
            </p>
            <button
              type="button"
              onClick={() => setGlobalView('ARCHITECTURE')}
              className={`w-full flex items-center gap-3 min-h-[42px] px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                globalView === 'ARCHITECTURE'
                  ? 'bg-[#0B2755] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Arsitektur &amp; Checklist</span>
            </button>
            <button
              type="button"
              onClick={() => setGlobalView('PRIVACY')}
              className={`w-full flex items-center gap-3 min-h-[42px] px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                globalView === 'PRIVACY'
                  ? 'bg-[#0B2755] text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Privasi &amp; Consent</span>
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-slate-900 truncate">{store.currentUser.fullName}</p>
            <p className="text-slate-500 font-mono truncate">{store.currentUser.email}</p>
          </div>
          <button
            type="button"
            onClick={store.logout}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Keluar Sesi Demo</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Top Bar (Mobile: 52px sticky; Desktop: clean breadcrumb + PWA install) */}
        <header className="sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <BrandLogo compact />
            </div>
            <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500 min-w-0">
              <span className="font-semibold text-[#0B2755] whitespace-nowrap">
                SDI Care Digital Platform
              </span>
              <span aria-hidden="true">/</span>
              <span className="truncate">
                {globalView === 'ARCHITECTURE'
                  ? 'Arsitektur & Dokumentasi (8 Deliverable)'
                  : globalView === 'PRIVACY'
                    ? 'Kebijakan Privasi & Consent'
                    : `Portal ${getRoleLabelIndonesian(role)}`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu peran dan dokumentasi"
              className="lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Mobile Slide-Over Drawer for Role Switching, Architecture & Privacy */}
        {mobileMenuOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu Portal dan Tata Kelola"
            className="fixed inset-0 z-50 lg:hidden flex justify-end bg-slate-900/50"
          >
            <div className="w-80 max-w-[85vw] bg-white h-full p-5 flex flex-col justify-between overflow-y-auto">
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <BrandLogo compact />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Tutup menu"
                    className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                  >
                    <X className="w-5 h-5" aria-hidden="true" />
                  </button>
                </div>

                <div className="space-y-2">
                  <label htmlFor="mobile-role-switch" className="block text-xs font-semibold text-slate-600">
                    Ganti Akun Portal Demo
                  </label>
                  <select
                    id="mobile-role-switch"
                    value={store.currentUser.uid}
                    onChange={(e) => handleSwitchDemoUser(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium"
                  >
                    {store.demoUsers.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        {getRoleLabelIndonesian(u.role)} — {u.fullName.split('(')[0].trim()}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalView('ARCHITECTURE');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold text-[#0B2755] bg-[#F0F4FA]"
                  >
                    <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Arsitektur, Skema &amp; Checklist</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalView('PRIVACY');
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold text-slate-700 border border-slate-200"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Kebijakan Privasi &amp; Consent</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  store.logout();
                }}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-[#C81E25] text-[#C81E25] text-xs font-semibold"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Keluar ke Layar Masuk Demo</span>
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10 space-y-6">
          <DemoDisclaimerBanner onOpenPrivacy={() => setGlobalView('PRIVACY')} />

          {globalView === 'ARCHITECTURE' ? (
            <ArchitectureHub
              db={store.db}
              onResetDemoData={store.resetDemoDatabase}
              onOpenPrivacy={() => setGlobalView('PRIVACY')}
            />
          ) : globalView === 'PRIVACY' ? (
            <PrivacyConsentPage
              activeParticipantApp={activeParticipantApp}
              onUpdateConsent={store.updateConsentForParticipant}
              onBack={() => setGlobalView('NONE')}
            />
          ) : role === UserRole.PESERTA ? (
            <ParticipantPortal
              activeTab={participantTab}
              onChangeTab={setParticipantTab}
              currentUser={store.currentUser}
              applications={store.db.applications}
              invoices={store.db.invoices}
              transactions={store.db.transactions}
              packageConfig={store.db.packageConfig}
              draft={store.draft}
              onUpdateDraft={store.updateDraft}
              onSubmitDraft={store.submitAssessmentDraft}
              onUpdateControlBook={store.updateControlBookEntry}
              onPayInvoiceDemo={store.payMonthlyInvoiceDemo}
              onCompleteProgramDemo={store.completeProgram120Days}
              onSaveAlumniCommitment={store.saveAlumniDonationCommitment}
              onChangeAlumniStatus={store.changeAlumniCommitmentStatus}
              onRecordAlumniDonationDemo={store.recordAlumniDonationDemoTx}
            />
          ) : role === UserRole.ADMIN_ASESOR ? (
            <AssessorPortal
              activeTab={assessorTab}
              applications={store.db.applications}
              packageConfig={store.db.packageConfig}
              whatsappStubs={store.db.whatsappStubs}
              onStage1Review={store.performStage1Review}
              onConfirmAttendance={store.confirmAttendanceAndActivate}
              onCompleteProgram={store.completeProgram120Days}
            />
          ) : role === UserRole.PIMPINAN_KEUANGAN ? (
            <FinancePortal
              activeTab={financeTab}
              applications={store.db.applications}
              invoices={store.db.invoices}
              transactions={store.db.transactions}
              packageConfig={store.db.packageConfig}
              webhookStubs={store.db.webhookStubs}
              onStage2Decision={store.performStage2Decision}
              onConfirmAttendance={store.confirmAttendanceAndActivate}
              onVerifyTransactionWebhook={store.verifyTransactionViaWebhookStub}
              onUpdatePackageConfig={store.updatePackageConfig}
            />
          ) : (
            <DonorPortal
              activeTab={donorTab}
              applications={store.db.applications}
              invoices={store.db.invoices}
              transactions={store.db.transactions}
              csrPartners={store.db.csrPartners}
              restrictedFunds={store.db.restrictedFunds}
              onAddCsrPartner={store.addCsrPartnerDemo}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (height 60px -> 52+60=112px <= 13.3% of 844px mobile viewport) */}
      <nav
        aria-label="Navigasi Bawah Mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div
          className="h-full grid items-center"
          style={{ gridTemplateColumns: `repeat(${portalNavItems.length}, minmax(0, 1fr))` }}
        >
          {portalNavItems.map(({ id, label, Icon, active, onClick }) => (
            <button
              key={id}
              type="button"
              onClick={onClick}
              className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                active ? 'text-[#0B2755] font-bold' : 'text-slate-500 font-medium'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span className="text-[10px] leading-tight truncate max-w-full">{label}</span>
            </button>
          ))}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
}
