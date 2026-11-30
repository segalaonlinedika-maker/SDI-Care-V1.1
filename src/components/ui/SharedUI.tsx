import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Info,
  PauseCircle,
  ShieldAlert,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  AlumniCommitmentStatus,
  EnrollmentStatus,
  TransactionStatus,
} from '../../types/sdiCare';
import { formatIDR, getStatusLabelIndonesian } from '../../domain/sdiCareEngine';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export const BrandLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <span className="font-bold tracking-tight text-[#0B2755] whitespace-nowrap shrink-0">
        SDI <span className="text-[#117A2B]">Care</span>
      </span>
    );
  }

  return (
    <div
      className={
        compact
          ? 'w-[132px] h-9 overflow-hidden rounded shrink-0 bg-white'
          : 'w-[224px] h-16 overflow-hidden rounded shrink-0 bg-white'
      }
    >
      <img
        src="/assets/aistudio/Logo_SDI_Care_80c7fba2.jpeg"
        alt="Logo SDI Care — Sahabat Dukungan dan Kepedulian Diabetes Indonesia"
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="w-full h-full object-cover object-right scale-[1.08] origin-right"
      />
    </div>
  );
};

export const RupiahText: React.FC<{
  amount: number;
  className?: string;
}> = ({ amount, className = '' }) => (
  <span className={`font-mono tabular-nums ${className}`}>{formatIDR(amount)}</span>
);

export const EnrollmentStatusText: React.FC<{ status: EnrollmentStatus }> = ({ status }) => {
  const label = getStatusLabelIndonesian(status);
  let colorClass = 'text-slate-700';
  let Icon = Clock;

  if (status === EnrollmentStatus.APPROVED_SUBSIDY || status === EnrollmentStatus.ENROLLED_ACTIVE || status === EnrollmentStatus.COMPLETED) {
    colorClass = 'text-[#117A2B]';
    Icon = CheckCircle2;
  } else if (status === EnrollmentStatus.REJECTED) {
    colorClass = 'text-[#C81E25]';
    Icon = XCircle;
  } else if (status === EnrollmentStatus.REVISION_REQUIRED) {
    colorClass = 'text-amber-700';
    Icon = AlertTriangle;
  } else if (status === EnrollmentStatus.STAGE1_VERIFIED) {
    colorClass = 'text-[#0B2755]';
    Icon = Info;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${colorClass}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
};

export const TransactionStatusText: React.FC<{ status: TransactionStatus }> = ({ status }) => {
  const map: Record<TransactionStatus, { label: string; cls: string; Icon: React.ComponentType<{ className?: string }> }> = {
    [TransactionStatus.VERIFIED]: { label: 'VERIFIED', cls: 'text-[#117A2B]', Icon: CheckCircle2 },
    [TransactionStatus.PENDING]: { label: 'PENDING', cls: 'text-amber-700', Icon: Clock },
    [TransactionStatus.FAILED]: { label: 'FAILED', cls: 'text-[#C81E25]', Icon: XCircle },
    [TransactionStatus.REFUNDED]: { label: 'REFUNDED', cls: 'text-slate-600', Icon: Info },
  };
  const item = map[status];
  const Icon = item.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 font-mono text-xs font-semibold ${item.cls}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </span>
  );
};

export const AlumniStatusText: React.FC<{ status: AlumniCommitmentStatus }> = ({ status }) => {
  const map: Record<AlumniCommitmentStatus, { label: string; cls: string; Icon: React.ComponentType<{ className?: string }> }> = {
    [AlumniCommitmentStatus.NOT_OPTED_IN]: { label: 'Belum Opt-In (Tidak Ada Tagihan/Reminder)', cls: 'text-slate-600', Icon: Info },
    [AlumniCommitmentStatus.ACTIVE]: { label: 'Komitmen Sukarela Aktif', cls: 'text-[#117A2B]', Icon: CheckCircle2 },
    [AlumniCommitmentStatus.PAUSED]: { label: 'Dijeda Sementara', cls: 'text-amber-700', Icon: PauseCircle },
    [AlumniCommitmentStatus.STOPPED]: { label: 'Dihentikan oleh Alumni', cls: 'text-slate-600', Icon: XCircle },
  };
  const item = map[status];
  const Icon = item.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${item.cls}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </span>
  );
};

export const MetricBlock: React.FC<{
  label: string;
  value: React.ReactNode;
  subtext?: string;
  tone?: 'default' | 'navy' | 'green' | 'red';
}> = ({ label, value, subtext, tone = 'default' }) => {
  const valueTone =
    tone === 'navy'
      ? 'text-[#0B2755]'
      : tone === 'green'
        ? 'text-[#117A2B]'
        : tone === 'red'
          ? 'text-[#C81E25]'
          : 'text-slate-900';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <div className={`mt-2 text-xl sm:text-2xl font-bold tracking-tight tabular-nums ${valueTone}`}>
        {value}
      </div>
      {subtext && <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">{subtext}</p>}
    </div>
  );
};

export const DemoDisclaimerBanner: React.FC<{ onOpenPrivacy?: () => void }> = ({ onOpenPrivacy }) => (
  <div
    role="note"
    aria-label="Pemberitahuan Prototipe Demo"
    className="bg-[#F0F4FA] border border-[#CBD7EA] rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#0B2755]"
  >
    <div className="flex items-start gap-2.5">
      <ShieldAlert className="w-4 h-4 text-[#C81E25] shrink-0 mt-0.5" aria-hidden="true" />
      <p className="leading-relaxed">
        <strong className="font-semibold">Mode Prototipe Dummy Data:</strong> Seluruh data pada aplikasi ini
        adalah simulasi. Jangan memasukkan data medis atau keuangan riil. Sistem ini{' '}
        <strong className="font-semibold">belum berstatus production-ready</strong> sebelum pengujian
        keamanan, kepatuhan hukum (UU PDP), dan integrasi pembayaran backend terverifikasi.
      </p>
    </div>
    {onOpenPrivacy && (
      <button
        type="button"
        onClick={onOpenPrivacy}
        className="text-xs font-semibold text-[#0B2755] underline underline-offset-2 hover:text-[#117A2B] whitespace-nowrap shrink-0 self-start sm:self-center min-h-[36px] px-1"
      >
        Kebijakan Privasi &amp; Kesiapan
      </button>
    )}
  </div>
);

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
    <h3 className="text-base font-semibold text-slate-900">{title}</h3>
    <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto leading-relaxed">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-lg bg-[#0B2755] text-white text-sm font-medium hover:bg-[#13366E] transition-colors whitespace-nowrap"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const CodeBlockWithCopy: React.FC<{
  title: string;
  code: string;
}> = ({ title, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
        <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#117A2B]" aria-hidden="true" />
              <span>Tersalin</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Salin Kode</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 text-xs font-mono text-slate-800 overflow-x-auto leading-relaxed bg-white max-h-[420px]">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-lg bg-[#117A2B] text-white text-xs font-semibold hover:bg-[#169435] transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Pasang Aplikasi</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5 shrink-0 text-[#0B2755]" aria-hidden="true" />
        <span>{isIOS ? 'Pasang iOS' : 'Info PWA'}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-6 shadow-xl">
            <h3 id="pwa-guide-title" className="text-base font-bold text-[#0B2755]">
              Pasang SDI Care sebagai PWA
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {isIOS
                ? 'Di Safari iPhone/iPad: ketuk tombol Bagikan (Share), lalu pilih "Tambah ke Layar Utama" (Add to Home Screen).'
                : 'Di Chrome/Edge Android atau Desktop: buka menu browser lalu pilih "Instal Aplikasi" atau "Tambahkan ke Layar Utama" untuk akses layar penuh & dukungan offline.'}
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full min-h-[44px] rounded-lg bg-[#0B2755] text-white text-sm font-semibold hover:bg-[#13366E] transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-5 left-4 z-50 flex items-center gap-2 rounded-lg bg-[#C81E25] px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Mode Offline — Menggunakan cache lokal PWA</span>
    </div>
  );
};
