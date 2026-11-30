import React, { useState } from 'react';
import {
  CheckSquare,
  Code2,
  Database,
  GitBranch,
  LayoutGrid,
  Map as MapIcon,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  ACCEPTANCE_CHECKLIST,
  CLOUD_FUNCTIONS_STUBS_BLUEPRINT,
  FIREBASE_SCHEMA_BLUEPRINT,
  FIRESTORE_SECURITY_RULES_BLUEPRINT,
  REUSABLE_COMPONENTS_CATALOG,
  SITEMAP_ITEMS,
  WIREFRAME_BLUEPRINTS,
  WORKFLOW_RULES_MATRIX,
} from '../../data/architectureDocs';
import { SdiCareDatabase } from '../../types/sdiCare';
import { CodeBlockWithCopy } from '../ui/SharedUI';

type DocTab =
  | 'SITEMAP'
  | 'WIREFRAMES'
  | 'COMPONENTS'
  | 'FIREBASE'
  | 'WORKFLOW'
  | 'DUMMY_DATA'
  | 'CHECKLIST';

interface ArchitectureHubProps {
  db: SdiCareDatabase;
  onResetDemoData: () => void;
  onOpenPrivacy: () => void;
}

export const ArchitectureHub: React.FC<ArchitectureHubProps> = ({
  db,
  onResetDemoData,
  onOpenPrivacy,
}) => {
  const [activeTab, setActiveTab] = useState<DocTab>('SITEMAP');
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const item of ACCEPTANCE_CHECKLIST) {
      init[item.id] = item.defaultChecked;
    }
    return init;
  });
  const [resetNotice, setResetNotice] = useState(false);

  const tabs: Array<{ id: DocTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'SITEMAP', label: '1. Sitemap', Icon: MapIcon },
    { id: 'WIREFRAMES', label: '2. Wireframe 4 Peran', Icon: LayoutGrid },
    { id: 'COMPONENTS', label: '3. Komponen', Icon: Code2 },
    { id: 'FIREBASE', label: '4. Skema & Rules', Icon: Database },
    { id: 'WORKFLOW', label: '5. Aturan Workflow', Icon: GitBranch },
    { id: 'DUMMY_DATA', label: '6. Dummy Data', Icon: RotateCcw },
    { id: 'CHECKLIST', label: '8. Acceptance Test', Icon: CheckSquare },
  ];

  const checkedCount = Object.values(checkedMap).filter(Boolean).length;

  const handleReset = () => {
    onResetDemoData();
    setResetNotice(true);
    setTimeout(() => setResetNotice(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2755] tracking-tight">
            Arsitektur Sistem &amp; Dokumentasi Prototipe
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Seluruh rancangan arsitektur: sitemap, wireframe 4 peran, komponen React, skema Firebase &amp; security rules, workflow, dummy data, privasi, dan checklist QA.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPrivacy}
          className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0B2755] text-white text-xs font-semibold hover:bg-[#13366E] whitespace-nowrap self-start"
        >
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>7. Kebijakan Privasi &amp; Consent</span>
        </button>
      </div>

      {/* Horizontal scrollable tab bar */}
      <div
        role="tablist"
        aria-label="Navigasi Dokumentasi Arsitektur"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200"
      >
        {tabs.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#0B2755] text-[#0B2755] bg-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Sitemap */}
      {activeTab === 'SITEMAP' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">1. Sitemap &amp; Struktur Navigasi 4 Portal</h2>
            <p className="text-xs text-slate-500 mt-1">
              Navigasi mobile memakai bottom tab bar (maks 5 item, tinggi gabungan header+nav &le; 15% layar), sedangkan desktop memakai sidebar 260px.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                  <th className="py-3 px-4 font-semibold">Portal</th>
                  <th className="py-3 px-4 font-semibold">Rute Logis</th>
                  <th className="py-3 px-4 font-semibold">Halaman / Modul</th>
                  <th className="py-3 px-4 font-semibold">Hak Akses</th>
                  <th className="py-3 px-4 font-semibold">Fungsi Utama</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {SITEMAP_ITEMS.map((item) => (
                  <tr key={item.route} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-semibold text-[#0B2755] whitespace-nowrap">{item.portal}</td>
                    <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">{item.route}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">{item.title}</td>
                    <td className="py-3 px-4 text-[#117A2B] font-medium whitespace-nowrap">{item.accessRoles}</td>
                    <td className="py-3 px-4 text-slate-600">{item.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 2. Wireframes */}
      {activeTab === 'WIREFRAMES' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {WIREFRAME_BLUEPRINTS.map((wf) => (
            <section key={wf.role} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-[#0B2755]">{wf.role}</h2>
                <p className="text-xs text-slate-500 mt-1">{wf.layout}</p>
              </div>
              <ol className="space-y-2.5 text-xs text-slate-700">
                {wf.blocks.map((block, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#F6F8FB] border border-slate-200/80">
                    <span className="font-mono font-bold text-[#0B2755] shrink-0">0{idx + 1}.</span>
                    <span className="leading-relaxed">{block}</span>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}

      {/* 3. Reusable Components */}
      {activeTab === 'COMPONENTS' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">3. Katalog Komponen React Reusable</h2>
            <p className="text-xs text-slate-500 mt-1">
              Komponen modular yang langsung digunakan di seluruh 4 portal prototipe ini.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {REUSABLE_COMPONENTS_CATALOG.map((comp) => (
              <div key={comp.name} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#0B2755] font-mono">{comp.name}</span>
                    <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                    <span className="text-xs font-mono text-slate-500">{comp.path}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{comp.description}</p>
                </div>
                <span className="text-xs font-mono text-[#117A2B] shrink-0">{comp.props}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Firebase Schema + Rules + Stubs */}
      {activeTab === 'FIREBASE' && (
        <div className="space-y-6">
          <CodeBlockWithCopy
            title="4A. Skema Firebase Auth (Custom Claims) + Firestore + Storage"
            code={FIREBASE_SCHEMA_BLUEPRINT}
          />
          <CodeBlockWithCopy
            title="4B. Role-Based Firestore Security Rules (Isolasi Peserta & Zero PII CSR)"
            code={FIRESTORE_SECURITY_RULES_BLUEPRINT}
          />
          <CodeBlockWithCopy
            title="4C. Stub Cloud Functions: Webhook Pembayaran Terverifikasi & Pengingat WhatsApp Berizin"
            code={CLOUD_FUNCTIONS_STUBS_BLUEPRINT}
          />
        </div>
      )}

      {/* 5. Workflow Rules */}
      {activeTab === 'WORKFLOW' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">5. Matriks Aturan Status Workflow &amp; Guard Verifikasi</h2>
            <p className="text-xs text-slate-500 mt-1">
              Divalidasi langsung oleh fungsi murni <code className="font-mono">canTransitionEnrollmentStatus</code> dan diuji lewat unit test otomatis.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Status Asal</th>
                  <th className="py-3 px-4 font-semibold">Status Tujuan</th>
                  <th className="py-3 px-4 font-semibold">Peran Berwenang</th>
                  <th className="py-3 px-4 font-semibold">Aturan Guard / Validasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {WORKFLOW_RULES_MATRIX.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-800 whitespace-nowrap">{row.from}</td>
                    <td className="py-3 px-4 font-mono font-semibold text-[#117A2B] whitespace-nowrap">{row.to}</td>
                    <td className="py-3 px-4 font-semibold text-[#0B2755] whitespace-nowrap">{row.actor}</td>
                    <td className="py-3 px-4 text-slate-600 leading-relaxed">{row.guard}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 6. Dummy Data Inspector */}
      {activeTab === 'DUMMY_DATA' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">6. Contoh Dummy Data Terpadu (Single Local Store)</h2>
              <p className="text-xs text-slate-500 mt-1">
                Semua 4 portal membaca basis data demo yang sama di memori lokal browser. Reset kapan saja ke kondisi awal.
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-[#C81E25] text-[#C81E25] bg-white text-xs font-semibold hover:bg-[#FEF2F2] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Reset Dummy Data Awal</span>
            </button>
          </div>
          {resetNotice && (
            <p role="status" className="text-xs font-semibold text-[#117A2B]">
              Dummy data berhasil dikembalikan ke kondisi awal.
            </p>
          )}
          <CodeBlockWithCopy
            title="Snapshot JSON Dummy Data Aktif (Ringkasan Konfigurasi, Pengajuan, Tagihan & CSR)"
            code={JSON.stringify(
              {
                packageConfig: db.packageConfig,
                counts: {
                  applications: db.applications.length,
                  invoices: db.invoices.length,
                  transactions: db.transactions.length,
                  csrPartners: db.csrPartners.length,
                  restrictedFunds: db.restrictedFunds.length,
                },
                sampleApplication: {
                  id: db.applications[0]?.id,
                  participantCode: db.applications[0]?.participantCode,
                  status: db.applications[0]?.status,
                  consultation: db.applications[0]?.consultation,
                  alumniCommitment: db.applications[0]?.alumniCommitment,
                },
                webhookStubs: db.webhookStubs.slice(0, 2),
                whatsappStubs: db.whatsappStubs.slice(0, 2),
              },
              null,
              2
            )}
          />
        </div>
      )}

      {/* 8. Acceptance Test Checklist */}
      {activeTab === 'CHECKLIST' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">8. Acceptance-Test Checklist (UAT &amp; Pra-Produksi)</h2>
              <p className="text-xs text-slate-500 mt-1">
                Centang setiap skenario setelah Anda mengujinya lintas 4 portal. Item AT-08 menegaskan audit wajib sebelum produksi.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#0B2755] tabular-nums">
              {checkedCount} / {ACCEPTANCE_CHECKLIST.length} Terverifikasi
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {ACCEPTANCE_CHECKLIST.map((item) => (
              <label
                key={item.id}
                className="p-4 sm:p-5 flex items-start gap-3.5 hover:bg-slate-50/70 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={!!checkedMap[item.id]}
                  onChange={(e) =>
                    setCheckedMap((prev) => ({ ...prev, [item.id]: e.target.checked }))
                  }
                  className="mt-0.5 h-5 w-5 rounded border-slate-300 text-[#117A2B] focus:ring-[#117A2B]"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#0B2755]">{item.id}</span>
                    <span className="text-slate-400" aria-hidden="true">·</span>
                    <span className="font-semibold text-slate-700">{item.category}</span>
                  </div>
                  <p className="text-sm text-slate-900 font-medium">{item.criterion}</p>
                  <p className="text-xs text-slate-500">Ekspektasi: {item.expectedOutcome}</p>
                </div>
              </label>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
