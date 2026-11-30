import { motion } from 'framer-motion';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  Calendar,
  Check,
  ExternalLink,
  MapPin,
  Minus,
  Users,
} from 'lucide-react';
import type { Congresso, SortDirection, SortField } from '../types/congresso';
import { MODALIDADE_LABEL, buildGoogleSearchUrl, formatDateRange } from '../lib/formatters';
import { EmptyCaneIllustration } from './BrandLogo';

interface CongressTableProps {
  items: Congresso[];
  viewMode: 'table' | 'cards';
  selectedSlugs: Set<string>;
  myInterestSlugs: Set<string>;
  interestCounts: Map<string, number>;
  onToggleSelect: (slug: string) => void;
  onToggleSelectAllFiltered: () => void;
  onToggleInterest: (c: Congresso) => void;
  onOpenDetail: (c: Congresso) => void;
  sortField: SortField;
  sortDir: SortDirection;
  onSort: (field: SortField) => void;
  onClearFilters: () => void;
}

export function CongressTable({
  items,
  viewMode,
  selectedSlugs,
  myInterestSlugs,
  interestCounts,
  onToggleSelect,
  onToggleSelectAllFiltered,
  onToggleInterest,
  onOpenDetail,
  sortField,
  sortDir,
  onSort,
  onClearFilters,
}: CongressTableProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-[#E4E4E7] bg-white px-6 py-14 text-center shadow-xs">
        <EmptyCaneIllustration />
        <h3 className="font-display text-lg font-bold text-[#18181B]">
          Nenhum congresso encontrado com esses filtros
        </h3>
        <p className="mx-auto mt-1 max-w-md text-sm text-[#52525B]">
          Experimente remover um dos filtros ativos ou buscar por outra cidade ou especialidade.
        </p>
        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={onClearFilters}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] px-4 text-xs font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#A5BC35]"
        >
          Limpar todos os filtros
        </motion.button>
      </div>
    );
  }

  const selectedInFiltered = items.filter((i) => selectedSlugs.has(i.slug)).length;
  const allSelected = selectedInFiltered === items.length && items.length > 0;
  const someSelected = selectedInFiltered > 0 && !allSelected;

  const renderCards = (extraContainerClass = '') => (
    <div className={`space-y-3 ${extraContainerClass}`}>
      <div className="flex items-center justify-between px-1">
        <button
          type="button"
          onClick={onToggleSelectAllFiltered}
          className="inline-flex min-h-9 items-center gap-2 text-xs font-semibold text-[#52525B] hover:text-[#18181B]"
        >
          <CheckboxBox checked={allSelected} indeterminate={someSelected} />
          <span>
            {allSelected
              ? 'Desmarcar todos os filtrados'
              : `Selecionar todos os ${items.length} filtrados`}
          </span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
        {items.map((c, idx) => {
          const checked = selectedSlugs.has(c.slug);
          const interested = myInterestSlugs.has(c.slug);
          const groupCount = interestCounts.get(c.slug) ?? 0;

          return (
            <motion.article
              key={c.slug}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: Math.min(idx * 0.012, 0.2) }}
              onClick={() => onOpenDetail(c)}
              className={`group relative flex cursor-pointer flex-col justify-between rounded-3xl border p-4 transition-all ${
                checked
                  ? 'border-[#18181B] bg-[#F4F8E4] shadow-[4px_4px_0px_#B7CC49]'
                  : 'border-[#E6E0D5] bg-white shadow-xs hover:border-[#18181B] hover:shadow-md'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center rounded-full border border-[#D9E79E] bg-[#F4F8E4] px-2.5 py-0.5 text-[11px] font-bold text-[#3F520F]">
                    {c.tema_principal}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSelect(c.slug);
                    }}
                    aria-label={`Selecionar ${c.nome}`}
                    className="-mr-1 -mt-1 p-1.5"
                  >
                    <CheckboxBox checked={checked} />
                  </button>
                </div>

                <h3 className="mt-2.5 font-display text-[15px] font-bold leading-snug text-[#18181B] group-hover:underline">
                  {c.nome}
                </h3>
              </div>

              <div className="mt-3.5 space-y-2.5 border-t border-[#E6E0D5] pt-3 text-xs text-[#52525B]">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-[#18181B]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#4E6115]" />
                    <span className="tabular-nums">{formatDateRange(c)}</span>
                  </span>
                  {c.data_observacao && (
                    <span className="text-[11px] text-[#B45309]">({c.data_observacao})</span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                    <span className="truncate">{c.local_formatado}</span>
                  </span>
                  {groupCount > 0 && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-[#3F520F]">
                      <Users className="h-3 w-3" />
                      {groupCount} no grupo
                    </span>
                  )}
                </div>

                <div
                  className="grid grid-cols-2 gap-2 pt-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => onToggleInterest(c)}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                      interested
                        ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                        : 'border-[#D4D4D8] bg-white text-[#3F3F46] hover:border-[#18181B] hover:bg-[#F5F2EB]'
                    }`}
                  >
                    {interested ? (
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    ) : (
                      <Bookmark className="h-3.5 w-3.5" />
                    )}
                    <span>{interested ? 'Marcado' : 'Marcar'}</span>
                  </motion.button>

                  <motion.a
                    whileTap={{ scale: 0.96 }}
                    href={buildGoogleSearchUrl(c)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-[#D4D4D8] bg-white px-3 text-xs font-bold text-[#52525B] transition-colors hover:border-[#18181B] hover:bg-[#F5F2EB] hover:text-[#18181B] whitespace-nowrap"
                  >
                    <span>Google</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </motion.a>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );

  if (viewMode === 'cards') {
    return renderCards();
  }

  return (
    <>
      {/* Cards empilhados automaticamente no mobile para eliminar scroll horizontal */}
      {renderCards('md:hidden')}

      <div className="hidden md:block overflow-hidden rounded-3xl border border-[#E6E0D5] bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
              <th className="w-11 px-4 py-3.5">
                <button
                  type="button"
                  onClick={onToggleSelectAllFiltered}
                  aria-label="Selecionar todos os filtrados"
                  className="flex items-center justify-center"
                >
                  <CheckboxBox checked={allSelected} indeterminate={someSelected} />
                </button>
              </th>
              <SortableTh
                label="Data"
                active={sortField === 'data'}
                dir={sortDir}
                onClick={() => onSort('data')}
                className="min-w-[165px]"
              />
              <SortableTh
                label="Congresso"
                active={sortField === 'nome'}
                dir={sortDir}
                onClick={() => onSort('nome')}
                className="min-w-[270px]"
              />
              <SortableTh
                label="Local"
                active={sortField === 'local'}
                dir={sortDir}
                onClick={() => onSort('local')}
                className="min-w-[180px]"
              />
              <SortableTh
                label="Tema / Especialidade"
                active={sortField === 'tema'}
                dir={sortDir}
                onClick={() => onSort('tema')}
                className="min-w-[200px]"
              />
              <th className="w-44 px-4 py-3.5 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E4E7]">
            {items.map((c, idx) => {
              const checked = selectedSlugs.has(c.slug);
              const interested = myInterestSlugs.has(c.slug);
              const groupCount = interestCounts.get(c.slug) ?? 0;

              return (
                <motion.tr
                  key={c.slug}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.16, delay: Math.min(idx * 0.008, 0.16) }}
                  onClick={() => onOpenDetail(c)}
                  className={`group cursor-pointer transition-colors ${
                    checked ? 'bg-[#F4F8E4]/75' : 'hover:bg-[#FAFAFA]'
                  }`}
                >
                  <td
                    className="px-4 py-3.5 align-top"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleSelect(c.slug);
                    }}
                  >
                    <CheckboxBox checked={checked} />
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="text-xs sm:text-[13px] font-semibold text-[#18181B] tabular-nums">
                      {formatDateRange(c)}
                    </div>
                    {c.data_observacao && (
                      <div className="mt-0.5 text-[11px] text-[#B45309]">{c.data_observacao}</div>
                    )}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <div className="font-display text-[13px] sm:text-sm font-bold leading-snug text-[#18181B] group-hover:underline">
                      {c.nome}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#71717A]">
                      <span>{MODALIDADE_LABEL[c.modalidade]}</span>
                      <span>·</span>
                      <span>
                        {c.fontes.length} {c.fontes.length === 1 ? 'fonte' : 'fontes'}
                      </span>
                      {groupCount > 0 && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 font-semibold text-[#3F520F]">
                            <Users className="h-3 w-3" />
                            {groupCount} no grupo
                          </span>
                        </>
                      )}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 align-top text-xs sm:text-[13px] text-[#3F3F46]">
                    {c.local_formatado}
                  </td>

                  <td className="px-4 py-3.5 align-top">
                    <span className="inline-block rounded-full border border-[#D9E79E] bg-[#F4F8E4] px-2.5 py-0.5 text-[11px] font-bold text-[#3F520F]">
                      {c.tema_principal}
                    </span>
                    {c.temas.length > 1 && (
                      <div className="mt-1 line-clamp-1 text-[11px] text-[#71717A]">
                        +{c.temas.slice(1).join(', ')}
                      </div>
                    )}
                  </td>

                  {/* Fluxo direto de marcação e pesquisa, sem botão de ficha */}
                  <td
                    className="px-4 py-3.5 align-top text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <motion.button
                        whileTap={{ scale: 0.94 }}
                        type="button"
                        onClick={() => onToggleInterest(c)}
                        title={
                          interested
                            ? 'Remover marcação de interesse'
                            : 'Marcar congresso de interesse'
                        }
                        className={`inline-flex h-9 items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                          interested
                            ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                            : 'border-[#D4D4D8] bg-white text-[#3F3F46] hover:border-[#18181B] hover:bg-[#F4F4F5]'
                        }`}
                      >
                        {interested ? (
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" />
                        )}
                        <span>{interested ? 'Marcado' : 'Marcar'}</span>
                      </motion.button>

                      <motion.a
                        whileTap={{ scale: 0.94 }}
                        href={buildGoogleSearchUrl(c)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Pesquisar informações no Google"
                        className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#D4D4D8] bg-white px-3 text-xs font-bold text-[#52525B] transition-colors hover:border-[#18181B] hover:bg-[#F4F4F5] hover:text-[#18181B] whitespace-nowrap"
                      >
                        <span>Google</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </motion.a>
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </div>
    </>
  );
}

function SortableTh({
  label,
  active,
  dir,
  onClick,
  className = '',
}: {
  label: string;
  active: boolean;
  dir: SortDirection;
  onClick: () => void;
  className?: string;
}) {
  return (
    <th className={`px-4 py-3.5 ${className}`}>
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center gap-1.5 text-left font-bold uppercase tracking-wider text-[#52525B] hover:text-[#18181B]"
      >
        <span>{label}</span>
        {active ? (
          dir === 'asc' ? (
            <ArrowUp className="h-3.5 w-3.5 text-[#18181B]" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5 text-[#18181B]" />
          )
        ) : (
          <ArrowUpDown className="h-3.5 w-3.5 opacity-45" />
        )}
      </button>
    </th>
  );
}

function CheckboxBox({
  checked,
  indeterminate = false,
}: {
  checked: boolean;
  indeterminate?: boolean;
}) {
  return (
    <motion.span
      animate={{ scale: checked || indeterminate ? [1, 1.15, 1] : 1 }}
      transition={{ duration: 0.18 }}
      className={`inline-flex h-5 w-5 items-center justify-center rounded-md border-2 transition-colors ${
        checked || indeterminate
          ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[1.5px_1.5px_0px_#18181B]'
          : 'border-[#D4D4D8] bg-white hover:border-[#18181B]'
      }`}
    >
      {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
      {!checked && indeterminate && <Minus className="h-3.5 w-3.5 stroke-[3]" />}
    </motion.span>
  );
}
