import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  ChevronDown,
  Globe2,
  Search,
  Tag,
  X,
} from 'lucide-react';
import type { FilterState, Modalidade } from '../types/congresso';
import { MODALIDADE_LABEL, formatMonthKeyLabel } from '../lib/formatters';

export type QuickLens = 'all' | 'group' | 'my_areas';

interface FilterBarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  quickLens: QuickLens;
  onQuickLensChange: (lens: QuickLens) => void;
  hasGroupInterests: boolean;
  hasMyAreas: boolean;
  availableThemes: { name: string; count: number }[];
  availableMonths: { key: string; count: number }[];
  availableUFs: { uf: string; count: number }[];
  totalFiltered: number;
  totalAll: number;
}

type FilterPanelKey = 'temas' | 'mesAno' | 'localMod';

export function FilterBar({
  filters,
  onChange,
  quickLens,
  onQuickLensChange,
  hasGroupInterests,
  hasMyAreas,
  availableThemes,
  availableMonths,
  availableUFs,
  totalFiltered,
  totalAll,
}: FilterBarProps) {
  const [openPanel, setOpenPanel] = useState<FilterPanelKey | null>(null);
  const [themeQuery, setThemeQuery] = useState('');

  const filteredThemes = useMemo(() => {
    const q = themeQuery.trim().toLowerCase();
    if (!q) return availableThemes;
    return availableThemes.filter((t) => t.name.toLowerCase().includes(q));
  }, [availableThemes, themeQuery]);

  const activeCount =
    (filters.busca ? 1 : 0) +
    filters.temas.length +
    (filters.mesAno !== 'todos' ? 1 : 0) +
    (filters.modalidade !== 'todos' ? 1 : 0) +
    (filters.regiao !== 'todos' ? 1 : 0) +
    (quickLens !== 'all' ? 1 : 0);

  const toggleTheme = (theme: string) => {
    const exists = filters.temas.includes(theme);
    const next = exists
      ? filters.temas.filter((t) => t !== theme)
      : [...filters.temas, theme];
    onChange({ ...filters, temas: next });
  };

  const clearAll = () => {
    onChange({
      busca: '',
      temas: [],
      mesAno: 'todos',
      modalidade: 'todos',
      regiao: 'todos',
      dataStatus: 'todos',
    });
    onQuickLensChange('all');
    setOpenPanel(null);
  };

  const lenses: { id: QuickLens; label: string; visible: boolean }[] = [
    { id: 'all', label: 'Todos', visible: true },
    { id: 'group', label: 'Marcados pelo grupo', visible: hasGroupInterests },
    { id: 'my_areas', label: 'Minhas áreas', visible: hasMyAreas },
  ];

  const hasLocalMod = filters.modalidade !== 'todos' || filters.regiao !== 'todos';

  return (
    <section className="relative z-20 space-y-3">
      {/* Busca + Contagem */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
          <input
            type="text"
            value={filters.busca}
            onChange={(e) => onChange({ ...filters, busca: e.target.value })}
            placeholder="Buscar congresso, sigla, cidade ou especialidade..."
            className="h-11 w-full rounded-xl border border-[#D4D4D8] bg-white pl-10 pr-10 text-sm text-[#18181B] shadow-xs placeholder:text-[#A1A1AA] transition-colors focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
          />
          {filters.busca && (
            <button
              type="button"
              onClick={() => onChange({ ...filters, busca: '' })}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#71717A] hover:bg-[#F4F4F5] hover:text-[#18181B]"
              aria-label="Limpar busca"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="shrink-0 text-xs font-semibold text-[#52525B] tabular-nums">
          Exibindo <strong className="font-extrabold text-[#18181B]">{totalFiltered}</strong> de{' '}
          {totalAll}
        </div>
      </div>

      {/* 3 atalhos + 3 dropdowns diretos */}
      <div className="flex flex-wrap items-center gap-2">
        {lenses
          .filter((l) => l.visible)
          .map((l) => {
            const active = quickLens === l.id;
            return (
              <button
                key={l.id}
                type="button"
                onClick={() => onQuickLensChange(active && l.id !== 'all' ? 'all' : l.id)}
                className={`h-10 sm:h-9 rounded-xl border-2 px-3.5 text-xs font-bold transition-all whitespace-nowrap ${
                  active
                    ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                    : 'border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]'
                }`}
              >
                {l.label}
              </button>
            );
          })}

        <span className="hidden h-4 w-px bg-[#E4E4E7] sm:inline-block" />

        <FilterTriggerButton
          active={openPanel === 'temas'}
          hasValue={filters.temas.length > 0}
          label={
            filters.temas.length > 0 ? `Especialidade (${filters.temas.length})` : 'Especialidade'
          }
          icon={<Tag className="h-3.5 w-3.5" />}
          onClick={() => setOpenPanel(openPanel === 'temas' ? null : 'temas')}
        />

        <FilterTriggerButton
          active={openPanel === 'mesAno'}
          hasValue={filters.mesAno !== 'todos'}
          label={
            filters.mesAno !== 'todos' ? `Período: ${formatMonthKeyLabel(filters.mesAno)}` : 'Período'
          }
          icon={<Calendar className="h-3.5 w-3.5" />}
          onClick={() => setOpenPanel(openPanel === 'mesAno' ? null : 'mesAno')}
        />

        <FilterTriggerButton
          active={openPanel === 'localMod'}
          hasValue={hasLocalMod}
          label="Modalidade / Local"
          icon={<Globe2 className="h-3.5 w-3.5" />}
          onClick={() => setOpenPanel(openPanel === 'localMod' ? null : 'localMod')}
        />

        {activeCount > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#D4D4D8] bg-[#F4F4F5] px-3 text-xs font-bold text-[#52525B] transition-colors hover:border-[#18181B] hover:bg-[#E4E4E7] hover:text-[#18181B]"
          >
            <X className="h-3.5 w-3.5" />
            <span>Limpar ({activeCount})</span>
          </button>
        )}
      </div>

      {/* Painel expansível */}
      <AnimatePresence initial={false}>
        {openPanel && (
          <motion.div
            key={openPanel}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="rounded-2xl border border-[#E4E4E7] bg-white p-4 shadow-md">
              {openPanel === 'temas' && (
                <div>
                  <div className="mb-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#71717A]">
                      Especialidades
                    </span>
                    <input
                      type="text"
                      value={themeQuery}
                      onChange={(e) => setThemeQuery(e.target.value)}
                      placeholder="Filtrar..."
                      className="h-9 rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-3 text-xs text-[#18181B] focus:border-[#18181B] focus:bg-white focus:outline-none sm:w-52"
                    />
                  </div>
                  <div className="flex max-h-48 flex-wrap gap-1.5 overflow-y-auto pr-1">
                    {filteredThemes.map((t) => {
                      const selected = filters.temas.includes(t.name);
                      return (
                        <button
                          key={t.name}
                          type="button"
                          onClick={() => toggleTheme(t.name)}
                          className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-all ${
                            selected
                              ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B]'
                              : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#3F3F46] hover:border-[#18181B] hover:bg-white'
                          }`}
                        >
                          <span>{t.name}</span>
                          <span className="text-[10px] opacity-70 tabular-nums">{t.count}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {openPanel === 'mesAno' && (
                <div className="flex flex-wrap gap-1.5">
                  <ChipOption
                    selected={filters.mesAno === 'todos'}
                    label="Todos os períodos"
                    onClick={() => onChange({ ...filters, mesAno: 'todos' })}
                  />
                  {availableMonths.map((m) => (
                    <ChipOption
                      key={m.key}
                      selected={filters.mesAno === m.key}
                      label={`${formatMonthKeyLabel(m.key)} (${m.count})`}
                      onClick={() => onChange({ ...filters, mesAno: m.key })}
                    />
                  ))}
                </div>
              )}

              {openPanel === 'localMod' && (
                <div className="space-y-3">
                  <div>
                    <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
                      Modalidade
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(['todos', 'presencial', 'online', 'hibrido', 'a_definir'] as const).map(
                        (mod) => (
                          <ChipOption
                            key={mod}
                            selected={filters.modalidade === mod}
                            label={mod === 'todos' ? 'Todas' : MODALIDADE_LABEL[mod as Modalidade]}
                            onClick={() => onChange({ ...filters, modalidade: mod })}
                          />
                        )
                      )}
                    </div>
                  </div>

                  <div className="border-t border-[#E4E4E7] pt-2.5">
                    <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
                      Localização / UF
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <ChipOption
                        selected={filters.regiao === 'todos'}
                        label="Todos"
                        onClick={() => onChange({ ...filters, regiao: 'todos' })}
                      />
                      <ChipOption
                        selected={filters.regiao === 'brasil'}
                        label="Brasil"
                        onClick={() => onChange({ ...filters, regiao: 'brasil' })}
                      />
                      <ChipOption
                        selected={filters.regiao === 'exterior'}
                        label="Exterior"
                        onClick={() => onChange({ ...filters, regiao: 'exterior' })}
                      />
                      {availableUFs.map((u) => (
                        <ChipOption
                          key={u.uf}
                          selected={filters.regiao === `UF:${u.uf}`}
                          label={`${u.uf} (${u.count})`}
                          onClick={() => onChange({ ...filters, regiao: `UF:${u.uf}` })}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function FilterTriggerButton({
  active,
  hasValue,
  label,
  icon,
  onClick,
}: {
  active: boolean;
  hasValue: boolean;
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-10 sm:h-9 items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-bold transition-all whitespace-nowrap ${
        active
          ? 'border-[#18181B] bg-[#F4F8E4] text-[#18181B]'
          : hasValue
            ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
            : 'border-[#E4E4E7] bg-white text-[#3F3F46] hover:border-[#18181B]'
      }`}
    >
      {icon}
      <span>{label}</span>
      <ChevronDown className={`h-3.5 w-3.5 transition-transform ${active ? 'rotate-180' : ''}`} />
    </button>
  );
}

function ChipOption({
  selected,
  label,
  onClick,
}: {
  selected: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition-all ${
        selected
          ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B]'
          : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#3F3F46] hover:border-[#18181B] hover:bg-white'
      }`}
    >
      {label}
    </button>
  );
}
