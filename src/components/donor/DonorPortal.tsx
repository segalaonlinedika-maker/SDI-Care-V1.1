import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Download,
  Lock,
  PieChart,
  Plus,
  Wallet,
} from 'lucide-react';
import {
  CsrPartner,
  EnrollmentApplication,
  FinancialTransaction,
  MonthlyInvoice,
  RestrictedFund,
  TransactionCategory,
  TransactionStatus,
} from '../../types/sdiCare';
import {
  buildAnonymousCohortReports,
  calculateDonationLedger,
  formatIDR,
} from '../../domain/sdiCareEngine';
import { MetricBlock, RupiahText } from '../ui/SharedUI';

export type DonorTab = 'ringkasan' | 'pledge' | 'terikat' | 'crm';

interface DonorPortalProps {
  activeTab: DonorTab;
  applications: EnrollmentApplication[];
  invoices: MonthlyInvoice[];
  transactions: FinancialTransaction[];
  csrPartners: CsrPartner[];
  restrictedFunds: RestrictedFund[];
  onAddCsrPartner: (partner: Omit<CsrPartner, 'id'>) => void;
}

export const DonorPortal: React.FC<DonorPortalProps> = ({
  activeTab,
  applications,
  invoices,
  transactions,
  csrPartners,
  restrictedFunds,
  onAddCsrPartner,
}) => {
  // Strictly anonymized cohort KPIs — ZERO PII exposed to Donatur/CSR
  const cohortReports = useMemo(
    () => buildAnonymousCohortReports(applications, invoices),
    [applications, invoices]
  );

  const donationLedger = useMemo(() => calculateDonationLedger(transactions), [transactions]);

  const totalPledged = useMemo(
    () => csrPartners.reduce((s, p) => s + p.pledgedAmount, 0),
    [csrPartners]
  );

  const receivedByPartner = useMemo(() => {
    const map: Record<string, { verified: number; pending: number }> = {};
    for (const p of csrPartners) {
      map[p.id] = { verified: 0, pending: 0 };
    }
    for (const tx of transactions) {
      if (tx.category !== TransactionCategory.CSR_DONATION || !tx.csrPartnerId) continue;
      if (!map[tx.csrPartnerId]) map[tx.csrPartnerId] = { verified: 0, pending: 0 };
      if (tx.status === TransactionStatus.VERIFIED) {
        map[tx.csrPartnerId].verified += tx.amount;
      } else if (tx.status === TransactionStatus.PENDING) {
        map[tx.csrPartnerId].pending += tx.amount;
      }
    }
    return map;
  }, [csrPartners, transactions]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [sector, setSector] = useState('Kesehatan & Farmasi');
  const [picName, setPicName] = useState('');
  const [picEmail, setPicEmail] = useState('');
  const [pledgedAmount, setPledgedAmount] = useState('100000000');
  const [cohortFocus, setCohortFocus] = useState('COH-2027-A');
  const [formMsg, setFormMsg] = useState<string | null>(null);

  const handleDownloadAnonymousJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      privacyGuarantee: 'ZERO_PII_ANONYMOUS_COHORT_AGGREGATE',
      verifiedCsrReceivedIDR: donationLedger.verifiedCsrTotal,
      verifiedAlumniReceivedIDR: donationLedger.verifiedAlumniTotal,
      cohorts: cohortReports,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sdi-care-laporan-dampak-anonim-demo.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreatePartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !picName.trim() || !picEmail.trim()) {
      setFormMsg('Nama organisasi, PIC, dan email PIC wajib diisi.');
      return;
    }
    onAddCsrPartner({
      organizationName: orgName.trim(),
      sector: sector.trim(),
      picName: picName.trim(),
      picEmail: picEmail.trim(),
      stage: 'PROSPEK',
      pledgedAmount: Math.max(0, Number(pledgedAmount) || 0),
      cohortFocus: cohortFocus.trim() || 'COH-2027-A',
      lastContactDate: new Date().toISOString().slice(0, 10),
      nextFollowUpDate: '2026-12-20',
      notes: 'Prospek CSR baru ditambahkan melalui prototipe demo.',
    });
    setOrgName('');
    setPicName('');
    setPicEmail('');
    setShowAddForm(false);
    setFormMsg(null);
  };

  const realizationPercent =
    totalPledged > 0 ? Math.round((donationLedger.verifiedCsrTotal / totalPledged) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#117A2B]" aria-hidden="true" />
            <span>Portal Donatur / CSR · Laporan Agregat Anonim (Nihil Paparan Data Pribadi Peserta)</span>
          </p>
          <h1 className="text-2xl font-bold text-[#0B2755] tracking-tight mt-1">
            {activeTab === 'ringkasan' && 'Dashboard KPI & Contoh Laporan Anonim'}
            {activeTab === 'pledge' && 'Pledge vs Real Received (VERIFIED Only)'}
            {activeTab === 'terikat' && 'Alokasi Dana Terikat (Restricted Funds)'}
            {activeTab === 'crm' && 'CRM Mitra & Prospek CSR'}
          </h1>
        </div>
        {activeTab === 'ringkasan' && (
          <button
            type="button"
            onClick={handleDownloadAnonymousJson}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-[#0B2755] text-white text-xs font-semibold hover:bg-[#13366E] whitespace-nowrap self-start"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Unduh Contoh Laporan Anonim (JSON)</span>
          </button>
        )}
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricBlock
          label="Total Komitmen (Pledge CSR)"
          value={<RupiahText amount={totalPledged} />}
          subtext={`${csrPartners.length} mitra dalam pipeline & aktif`}
          tone="navy"
        />
        <MetricBlock
          label="Real Received (VERIFIED Only)"
          value={<RupiahText amount={donationLedger.verifiedCsrTotal} />}
          subtext={`Realisasi ${realizationPercent}% dari total pledge`}
          tone="green"
        />
        <MetricBlock
          label="Donasi Alumni (VERIFIED)"
          value={<RupiahText amount={donationLedger.verifiedAlumniTotal} />}
          subtext="Terpisah dari CSR & subsidi peserta"
        />
        <MetricBlock
          label="Kohort Terlapor Anonim"
          value={cohortReports.length}
          subtext="Zero PII · Hanya agregasi klinis & serapan"
        />
      </div>

      {/* ==================== TAB 1: KPI & CONTOH LAPORAN ANONIM ==================== */}
      {activeTab === 'ringkasan' && (
        <div className="space-y-6">
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">
                Contoh Laporan Dampak Program 120 Hari (100% Anonim / Zero PII)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Laporan ini hanya memuat kode kohort agregat, rata-rata perubahan HbA1c, kepatuhan buku kontrol, dan serapan subsidi tanpa identitas individu peserta.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-3 px-4 font-semibold">Kode Kohort</th>
                    <th className="py-3 px-4 font-semibold text-right">Peserta Terdaftar</th>
                    <th className="py-3 px-4 font-semibold text-right">Aktif / Lulus</th>
                    <th className="py-3 px-4 font-semibold text-right">Rata-rata HbA1c Awal</th>
                    <th className="py-3 px-4 font-semibold text-right">Rata-rata HbA1c Terbaru</th>
                    <th className="py-3 px-4 font-semibold text-right">Penurunan Rata-rata</th>
                    <th className="py-3 px-4 font-semibold text-right">Kepatuhan Kontrol</th>
                    <th className="py-3 px-4 font-semibold text-right">Subsidi Terserap</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                  {cohortReports.map((rep) => (
                    <tr key={rep.cohortId} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 font-bold text-[#0B2755]">{rep.cohortId}</td>
                      <td className="py-3.5 px-4 text-right">{rep.totalParticipants}</td>
                      <td className="py-3.5 px-4 text-right">
                        {rep.activeCount} / <span className="text-[#117A2B] font-semibold">{rep.completedCount}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right">{rep.avgBaselineHbA1c.toFixed(2)}%</td>
                      <td className="py-3.5 px-4 text-right text-[#117A2B] font-semibold">
                        {rep.avgLatestHbA1c.toFixed(2)}%
                      </td>
                      <td className="py-3.5 px-4 text-right text-[#117A2B] font-bold">
                        -{rep.avgHbA1cDrop.toFixed(2)}%
                      </td>
                      <td className="py-3.5 px-4 text-right">{rep.avgControlAttendancePercent}%</td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-900">
                        <RupiahText amount={rep.totalSubsidyDisbursed} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Visual Cohort HbA1c Bar Comparison */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Visualisasi Dampak Klinis Anonim (Baseline vs Terbaru HbA1c)
              </h2>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 rounded-sm bg-[#0B2755]/75 inline-block" aria-hidden="true" />
                  <span>Rata-rata Awal</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 rounded-sm bg-[#117A2B] inline-block" aria-hidden="true" />
                  <span>Rata-rata Terbaru</span>
                </span>
              </div>
            </div>
            <div className="space-y-4">
              {cohortReports.map((rep) => (
                <div key={rep.cohortId} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-[#0B2755]">{rep.cohortId}</span>
                    <span className="font-mono text-slate-600">
                      Awal {rep.avgBaselineHbA1c}% → Terbaru{' '}
                      <strong className="text-[#117A2B]">{rep.avgLatestHbA1c}%</strong>
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0B2755]/75 rounded-full"
                        style={{ width: `${Math.min(100, (rep.avgBaselineHbA1c / 12) * 100)}%` }}
                      />
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#117A2B] rounded-full"
                        style={{ width: `${Math.min(100, (rep.avgLatestHbA1c / 12) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 2: PLEDGE VS REAL RECEIVED ==================== */}
      {activeTab === 'pledge' && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Perbandingan Pledge vs Real Received (Khusus Transaksi VERIFIED)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Transaksi berstatus PENDING ditampilkan terpisah sebagai catatan mutasi berjalan dan tidak dimasukkan ke angka Real Received.
            </p>
          </div>

          <div className="space-y-5">
            {csrPartners.map((p) => {
              const rec = receivedByPartner[p.id] ?? { verified: 0, pending: 0 };
              const pct = p.pledgedAmount > 0 ? Math.min(100, Math.round((rec.verified / p.pledgedAmount) * 100)) : 0;
              const gap = Math.max(0, p.pledgedAmount - rec.verified);
              return (
                <div key={p.id} className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{p.organizationName}</p>
                      <p className="text-xs text-slate-500">
                        {p.cohortFocus} · Tahap {p.stage.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <div className="text-left sm:text-right text-xs font-mono tabular-nums">
                      <p className="text-[#117A2B] font-bold">
                        Diterima (VERIFIED): {formatIDR(rec.verified)} ({pct}%)
                      </p>
                      <p className="text-slate-600">
                        Pledge: {formatIDR(p.pledgedAmount)} · Selisih: {formatIDR(gap)}
                      </p>
                      {rec.pending > 0 && (
                        <p className="text-amber-700">
                          Menunggu verifikasi (PENDING): {formatIDR(rec.pending)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#117A2B] rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ==================== TAB 3: ALOKASI DANA TERIKAT ==================== */}
      {activeTab === 'terikat' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {restrictedFunds.map((fund) => {
            const remaining = Math.max(0, fund.totalReceivedVerified - fund.disbursedSubsidy);
            const utilization =
              fund.totalReceivedVerified > 0
                ? Math.min(100, Math.round((fund.disbursedSubsidy / fund.totalReceivedVerified) * 100))
                : 0;
            return (
              <section key={fund.id} className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
                <div className="border-b border-slate-100 pb-3">
                  <p className="text-xs font-mono text-[#0B2755] font-semibold">
                    {fund.id} · Target {fund.targetCohort}
                  </p>
                  <h2 className="text-base font-bold text-slate-900 mt-0.5">{fund.fundName}</h2>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{fund.restrictionRule}</p>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500">Dana Diterima (VERIFIED)</p>
                    <p className="text-sm font-bold text-[#0B2755] mt-0.5">
                      <RupiahText amount={fund.totalReceivedVerified} />
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Subsidi Tersalurkan</p>
                    <p className="text-sm font-bold text-[#117A2B] mt-0.5">
                      <RupiahText amount={fund.disbursedSubsidy} />
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Saldo Terikat Tersisa</p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">
                      <RupiahText amount={remaining} />
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Kuota Penerima Manfaat</p>
                    <p className="text-sm font-mono font-bold text-slate-900 mt-0.5">
                      {fund.allocatedBeneficiaries} / {fund.targetBeneficiaries} peserta
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono text-slate-500">
                    <span>Serapan Dana Terikat</span>
                    <span>{utilization}%</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0B2755] rounded-full"
                      style={{ width: `${utilization}%` }}
                    />
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* ==================== TAB 4: CRM MITRA CSR ==================== */}
      {activeTab === 'crm' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">CRM Mitra Korporasi &amp; Filantropi CSR</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pelacakan pipeline kemitraan, nilai pledge, jadwal tindak lanjut, dan fokus kohort.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-[#0B2755] text-white text-xs font-semibold hover:bg-[#13366E] whitespace-nowrap self-start"
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{showAddForm ? 'Tutup Form' : 'Tambah Prospek CSR Demo'}</span>
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreatePartner}
              className="p-5 border-b border-slate-200 bg-[#F6F8FB] space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="csr-org" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Institusi / Perusahaan
                  </label>
                  <input
                    id="csr-org"
                    type="text"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Contoh: PT Karya Sehat Indonesia"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="csr-pic" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama PIC CSR
                  </label>
                  <input
                    id="csr-pic"
                    type="text"
                    value={picName}
                    onChange={(e) => setPicName(e.target.value)}
                    placeholder="Nama kontak"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="csr-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email PIC (Demo)
                  </label>
                  <input
                    id="csr-email"
                    type="email"
                    value={picEmail}
                    onChange={(e) => setPicEmail(e.target.value)}
                    placeholder="csr@perusahaan.co.id"
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="csr-sector" className="block text-xs font-semibold text-slate-700 mb-1">
                    Sektor
                  </label>
                  <input
                    id="csr-sector"
                    type="text"
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="csr-pledge" className="block text-xs font-semibold text-slate-700 mb-1">
                    Estimasi Pledge (Rp)
                  </label>
                  <input
                    id="csr-pledge"
                    type="number"
                    step={5000000}
                    value={pledgedAmount}
                    onChange={(e) => setPledgedAmount(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label htmlFor="csr-cohort" className="block text-xs font-semibold text-slate-700 mb-1">
                    Fokus Kohort
                  </label>
                  <input
                    id="csr-cohort"
                    type="text"
                    value={cohortFocus}
                    onChange={(e) => setCohortFocus(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                </div>
              </div>
              {formMsg && (
                <p role="alert" className="text-xs font-medium text-[#C81E25]">
                  {formMsg}
                </p>
              )}
              <button
                type="submit"
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435]"
              >
                Simpan Prospek CSR
              </button>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Mitra CSR</th>
                  <th className="py-3 px-4 font-semibold">PIC &amp; Kontak</th>
                  <th className="py-3 px-4 font-semibold">Tahap</th>
                  <th className="py-3 px-4 font-semibold text-right">Pledge</th>
                  <th className="py-3 px-4 font-semibold">Tindak Lanjut</th>
                  <th className="py-3 px-4 font-semibold">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {csrPartners.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="py-3.5 px-4">
                      <p className="font-bold text-slate-900">{p.organizationName}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.sector} · {p.cohortFocus}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-medium text-slate-800">{p.picName}</p>
                      <p className="font-mono text-[11px] text-slate-500">{p.picEmail}</p>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#0B2755] whitespace-nowrap">
                      {p.stage.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-slate-900 whitespace-nowrap">
                      <RupiahText amount={p.pledgedAmount} />
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {p.nextFollowUpDate}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs">{p.notes}</td>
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

export const DONOR_NAV_ITEMS: Array<{
  id: DonorTab;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'ringkasan', label: 'KPI Anonim', Icon: BarChart3 },
  { id: 'pledge', label: 'Pledge', Icon: Wallet },
  { id: 'terikat', label: 'Dana Terikat', Icon: PieChart },
  { id: 'crm', label: 'CRM CSR', Icon: Briefcase },
];
