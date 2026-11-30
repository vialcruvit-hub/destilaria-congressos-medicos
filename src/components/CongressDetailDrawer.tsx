import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  Calendar,
  Check,
  Database,
  ExternalLink,
  Globe2,
  MapPin,
  Plus,
  Tag,
  Users,
  X,
} from 'lucide-react';
import type {
  Congresso,
  InterestLevel,
  MemberCongressInterest,
  MemberProfile,
} from '../types/congresso';
import {
  DATA_STATUS_LABEL,
  INTEREST_LEVEL_LABEL,
  MODALIDADE_LABEL,
  buildGoogleSearchUrl,
  formatDateRange,
} from '../lib/formatters';

interface CongressDetailDrawerProps {
  congresso: Congresso | null;
  selected: boolean;
  isAuthenticated: boolean;
  myInterest: MemberCongressInterest | null;
  colleagueInterests: MemberCongressInterest[];
  profileMap: Map<string, MemberProfile>;
  onToggleSelect: (slug: string) => void;
  onSaveInterest: (c: Congresso, level: InterestLevel, topic: string) => Promise<void>;
  onRemoveInterest: (c: Congresso) => Promise<void>;
  onRequireAuth: () => void;
  onClose: () => void;
}

export function CongressDetailDrawer({
  congresso,
  selected,
  isAuthenticated,
  myInterest,
  colleagueInterests,
  profileMap,
  onToggleSelect,
  onSaveInterest,
  onRemoveInterest,
  onRequireAuth,
  onClose,
}: CongressDetailDrawerProps) {
  const [level, setLevel] = useState<InterestLevel>('escrever_artigo');
  const [topic, setTopic] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (myInterest) {
      setLevel(myInterest.interest_level);
      setTopic(myInterest.proposed_topic || '');
    } else {
      setLevel('escrever_artigo');
      setTopic('');
    }
  }, [congresso?.slug, myInterest]);

  const handleSave = async () => {
    if (!congresso) return;
    if (!isAuthenticated) {
      onRequireAuth();
      return;
    }
    setSaving(true);
    await onSaveInterest(congresso, level, topic);
    setSaving(false);
  };

  const handleRemove = async () => {
    if (!congresso) return;
    setSaving(true);
    await onRemoveInterest(congresso);
    setSaving(false);
  };

  return (
    <AnimatePresence>
      {congresso && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#18181B]/35 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E4E4E7] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E4E4E7] bg-[#FAFAFA] px-5 py-4">
              <span className="font-display text-xs font-bold uppercase tracking-widest text-[#71717A]">
                Detalhes do Congresso
              </span>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D4D4D8] bg-white text-[#18181B] hover:border-[#18181B] hover:bg-[#F4F4F5]"
                aria-label="Fechar detalhes"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-full border border-[#D9E79E] bg-[#F4F8E4] px-2.5 py-0.5 font-bold text-[#3F520F]">
                    {congresso.tema_principal}
                  </span>
                  <span className="font-semibold text-[#71717A]">
                    {MODALIDADE_LABEL[congresso.modalidade]} ·{' '}
                    {DATA_STATUS_LABEL[congresso.data_status]}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-xl font-extrabold leading-snug text-[#18181B]">
                  {congresso.nome}
                </h3>
              </div>

              {/* Pesquisa externa rápida */}
              <div>
                <motion.a
                  whileTap={{ scale: 0.97 }}
                  href={buildGoogleSearchUrl(congresso)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-4 text-xs font-bold text-[#18181B] transition-colors hover:border-[#18181B] hover:bg-[#F4F4F5]"
                >
                  <span>Pesquisar informações e normas de submissão no Google</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </motion.a>
              </div>

              {/* Metadados abertos com divisores limpos (sem caixas aninhadas) */}
              <div className="space-y-3 border-t border-[#E4E4E7] pt-4">
                <div className="flex items-start gap-3">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#4E6115]" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
                      Período
                    </div>
                    <div className="text-sm font-semibold text-[#18181B]">
                      {formatDateRange(congresso)}
                    </div>
                    {congresso.data_observacao && (
                      <div className="mt-0.5 text-xs text-[#B45309]">
                        Obs.: {congresso.data_observacao}
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-[#E4E4E7] pt-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#52525B]" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
                      Localização
                    </div>
                    <div className="text-sm font-semibold text-[#18181B]">
                      {congresso.local_formatado}
                    </div>
                    {congresso.pais && (
                      <div className="mt-0.5 flex items-center gap-1 text-xs text-[#71717A]">
                        <Globe2 className="h-3 w-3" />
                        <span>
                          {[congresso.cidade, congresso.estado_uf, congresso.pais]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-[#E4E4E7] pt-3">
                  <Tag className="mt-0.5 h-4 w-4 shrink-0 text-[#18181B]" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
                      Temas e Especialidades
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {congresso.temas.length > 0 ? (
                        congresso.temas.map((t) => (
                          <span
                            key={t}
                            className="rounded-full border border-[#E4E4E7] bg-[#FAFAFA] px-2.5 py-0.5 text-xs font-medium text-[#18181B]"
                          >
                            {t}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#71717A]">Não informado pelas fontes</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 border-t border-[#E4E4E7] pt-3">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#71717A]" />
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[#71717A]">
                      Fontes ({congresso.fontes.length})
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {congresso.fontes.map((f) => (
                        <span
                          key={f}
                          className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-2 py-0.5 font-mono text-[11px] text-[#52525B]"
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Interesse para formar grupo de artigo */}
              <div className="space-y-3 rounded-2xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#18181B]">
                    <Bookmark className="h-4 w-4 text-[#4E6115]" />
                    <span>Interesse para grupo de artigo</span>
                  </div>
                  {colleagueInterests.length > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F8E4] px-2 py-0.5 text-[11px] font-bold text-[#3F520F] ring-1 ring-[#D9E79E]">
                      <Users className="h-3 w-3" />
                      {colleagueInterests.length}
                    </span>
                  )}
                </div>

                {colleagueInterests.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {colleagueInterests.map((it) => {
                      const p = profileMap.get(it.user_id);
                      return (
                        <span
                          key={it.user_id}
                          className="rounded-lg border border-[#E4E4E7] bg-white px-2 py-1 text-[11px] text-[#18181B]"
                        >
                          <strong>{p?.full_name || 'Membro'}</strong>
                          {it.proposed_topic ? ` — ${it.proposed_topic}` : ''}
                        </span>
                      );
                    })}
                  </div>
                )}

                {isAuthenticated ? (
                  <div className="space-y-2.5 border-t border-[#E4E4E7] pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {(['escrever_artigo', 'prioritario', 'interessado'] as InterestLevel[]).map(
                        (lv) => (
                          <button
                            key={lv}
                            type="button"
                            onClick={() => setLevel(lv)}
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                              level === lv
                                ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B]'
                                : 'border-[#D4D4D8] bg-white text-[#52525B] hover:border-[#18181B]'
                            }`}
                          >
                            {INTEREST_LEVEL_LABEL[lv]}
                          </button>
                        )
                      )}
                    </div>

                    <input
                      type="text"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="Ideia de tema ou eixo de artigo (opcional)"
                      className="w-full rounded-xl border border-[#D4D4D8] bg-white px-3 py-2 text-xs text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                    />

                    <div className="flex items-center gap-2">
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        className="flex-1 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] py-2 text-xs font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#A5BC35] disabled:opacity-60"
                      >
                        {saving
                          ? 'Salvando...'
                          : myInterest
                            ? 'Atualizar interesse'
                            : 'Marcar interesse'}
                      </motion.button>
                      {myInterest && (
                        <button
                          type="button"
                          onClick={handleRemove}
                          disabled={saving}
                          className="rounded-xl border border-[#E2B5AC] bg-[#FBF0EE] px-3 py-2 text-xs font-semibold text-[#9E3F31] hover:bg-[#F6E1DD]"
                        >
                          Remover
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="w-full rounded-xl border border-[#D4D4D8] bg-white py-2 text-xs font-bold text-[#18181B] hover:border-[#18181B] hover:bg-[#F4F4F5]"
                  >
                    Entre com sua conta para sinalizar interesse
                  </button>
                )}
              </div>
            </div>

            <div className="border-t border-[#E4E4E7] bg-white px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-4">
              <motion.button
                whileTap={{ scale: 0.97 }}
                type="button"
                onClick={() => onToggleSelect(congresso.slug)}
                className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#18181B] text-sm font-extrabold shadow-[2px_2px_0px_#18181B] transition-colors ${
                  selected
                    ? 'bg-[#B7CC49] text-[#18181B]'
                    : 'bg-white text-[#18181B] hover:bg-[#F4F8E4]'
                }`}
              >
                {selected ? <Check className="h-4 w-4 stroke-[2.8]" /> : <Plus className="h-4 w-4" />}
                <span>{selected ? 'Selecionado na lista' : 'Adicionar à minha seleção'}</span>
              </motion.button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
