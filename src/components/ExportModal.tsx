import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  X,
} from 'lucide-react';
import type { Congresso } from '../types/congresso';
import {
  exportCsv,
  exportMarkdown,
  exportPlainLanguageText,
} from '../lib/formatters';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  items: Congresso[];
  isSelection: boolean;
}

type ExportTab = 'texto' | 'markdown' | 'csv' | 'json';

export function ExportModal({ open, onClose, items, isSelection }: ExportModalProps) {
  const [tab, setTab] = useState<ExportTab>('texto');
  const [copied, setCopied] = useState(false);

  const content = useMemo(() => {
    if (tab === 'texto') return exportPlainLanguageText(items);
    if (tab === 'markdown') return exportMarkdown(items);
    if (tab === 'csv') return exportCsv(items);
    return JSON.stringify(items, null, 2);
  }, [tab, items]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const ext = tab === 'texto' ? 'txt' : tab === 'markdown' ? 'md' : tab;
    const mime =
      tab === 'csv'
        ? 'text/csv;charset=utf-8'
        : tab === 'json'
          ? 'application/json;charset=utf-8'
          : 'text/plain;charset=utf-8';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cachaca-research-congressos-${items.length}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: { id: ExportTab; label: string; icon: typeof FileText }[] = [
    { id: 'texto', label: 'Linguagem Simples', icon: FileText },
    { id: 'markdown', label: 'Markdown', icon: FileText },
    { id: 'csv', label: 'Planilha CSV', icon: FileSpreadsheet },
    { id: 'json', label: 'JSON', icon: FileText },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#18181B]/35 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="relative z-10 flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#E4E4E7] bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E4E4E7] bg-[#FAFAFA] px-5 py-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F520F]">
                  {isSelection ? 'Lista selecionada' : 'Lista filtrada atual'}
                </span>
                <h2 className="mt-0.5 font-display text-lg sm:text-xl font-extrabold text-[#18181B]">
                  Exportar {items.length} {items.length === 1 ? 'congresso' : 'congressos'}
                </h2>
                <p className="text-xs text-[#52525B]">
                  Pronto para compartilhar por e-mail, atas de reunião ou abrir em planilhas.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D4D4D8] bg-white text-[#18181B] transition-colors hover:border-[#18181B] hover:bg-[#F4F4F5]"
                aria-label="Fechar exportação"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 border-b border-[#E4E4E7] bg-white px-5 py-3">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-xl border-2 px-3.5 text-xs font-bold transition-all ${
                      active
                        ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                        : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#3F3F46] hover:border-[#18181B]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex-1 overflow-auto bg-[#FAFAFA] p-5">
              <pre className="whitespace-pre-wrap rounded-2xl border border-[#E4E4E7] bg-white p-4 font-mono text-xs leading-relaxed text-[#18181B]">
                {content}
              </pre>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E4E7] bg-white px-5 py-3.5">
              <span className="text-xs text-[#71717A]">
                Cachaça Research Group ·{' '}
                <strong className="text-[#18181B]">{tab.toUpperCase()}</strong>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4D4D8] bg-white px-4 text-xs font-bold text-[#18181B] hover:border-[#18181B] hover:bg-[#F4F4F5]"
                >
                  {copied ? <Check className="h-4 w-4 text-[#3F520F]" /> : <Copy className="h-4 w-4" />}
                  <span>{copied ? 'Copiado!' : 'Copiar texto'}</span>
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] px-4 text-xs font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#A5BC35]"
                >
                  <Download className="h-4 w-4" />
                  <span>Baixar arquivo</span>
                </motion.button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
