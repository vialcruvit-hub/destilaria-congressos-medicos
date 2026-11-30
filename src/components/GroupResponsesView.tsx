import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  BookOpen,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Mail,
  Pencil,
  ThumbsDown,
  ThumbsUp,
  UserCheck,
  X,
} from 'lucide-react';
import type {
  Congresso,
  MemberCongressInterest,
  MemberProfile,
} from '../types/congresso';
import {
  SKILLS_OPTIONS,
  TRAVEL_OPTIONS,
  computeProfileProgress,
  normalizeQuestionnaireData,
} from '../data/questionnaireOptions';
import {
  INTEREST_LEVEL_LABEL,
  buildGoogleSearchUrl,
  formatDateRange,
} from '../lib/formatters';

import { isHiddenAdminAccount } from '../lib/supabase';

interface GroupResponsesViewProps {
  profiles: MemberProfile[];
  congressos: Congresso[];
  interests: MemberCongressInterest[];
  currentUserId: string;
  isAdminOnlyAccount?: boolean;
  onEditMine: () => void;
}

export function GroupResponsesView({
  profiles: rawProfiles,
  congressos,
  interests,
  currentUserId,
  isAdminOnlyAccount = false,
  onEditMine,
}: GroupResponsesViewProps) {
  const profiles = useMemo(
    () => rawProfiles.filter((p) => !isHiddenAdminAccount(p)),
    [rawProfiles]
  );
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string | null>(null);
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const profileMap = useMemo(() => {
    const m = new Map<string, MemberProfile>();
    for (const p of profiles) m.set(p.user_id, p);
    return m;
  }, [profiles]);

  const selectedProfile = selectedProfileId ? (profileMap.get(selectedProfileId) ?? null) : null;

  useEffect(() => {
    if (!selectedProfileId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProfileId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProfileId]);

  const congressMap = useMemo(() => {
    const m = new Map<string, Congresso>();
    for (const c of congressos) m.set(c.slug, c);
    return m;
  }, [congressos]);

  const completedCount = useMemo(
    () => profiles.filter((p) => p.onboarding_completed).length,
    [profiles]
  );

  const areaStats = useMemo(() => {
    const map = new Map<string, { likedBy: string[]; dislikedBy: string[] }>();
    for (const p of profiles) {
      for (const a of p.areas_of_interest) {
        const entry = map.get(a) ?? { likedBy: [], dislikedBy: [] };
        entry.likedBy.push(p.full_name);
        map.set(a, entry);
      }
      for (const d of p.disliked_areas) {
        const entry = map.get(d) ?? { likedBy: [], dislikedBy: [] };
        entry.dislikedBy.push(p.full_name);
        map.set(d, entry);
      }
    }
    return Array.from(map.entries())
      .map(([name, counts]) => ({ name, ...counts }))
      .sort(
        (a, b) =>
          b.likedBy.length - a.likedBy.length ||
          a.dislikedBy.length - b.dislikedBy.length ||
          a.name.localeCompare(b.name, 'pt-BR')
      );
  }, [profiles]);

  const skillStats = useMemo(() => {
    const knownSkills = new Set<string>(SKILLS_OPTIONS);
    for (const p of profiles) {
      const q = normalizeQuestionnaireData(p.questionnaire_data);
      for (const s of q.skills_have) knownSkills.add(s);
      for (const s of q.skills_want_to_learn) knownSkills.add(s);
    }

    return Array.from(knownSkills)
      .map((skill) => {
        const have: string[] = [];
        const want: string[] = [];
        for (const p of profiles) {
          const q = normalizeQuestionnaireData(p.questionnaire_data);
          if (q.skills_have.includes(skill)) have.push(p.full_name);
          if (q.skills_want_to_learn.includes(skill)) want.push(p.full_name);
        }
        return { skill, have, want };
      })
      .filter((row) => row.have.length > 0 || row.want.length > 0);
  }, [profiles]);

  const markedCongresses = useMemo(() => {
    const bySlug = new Map<string, MemberCongressInterest[]>();
    for (const it of interests) {
      const list = bySlug.get(it.congress_slug) ?? [];
      list.push(it);
      bySlug.set(it.congress_slug, list);
    }
    return Array.from(bySlug.entries())
      .map(([slug, list]) => ({ congresso: congressMap.get(slug), list }))
      .filter((x): x is { congresso: Congresso; list: MemberCongressInterest[] } =>
        Boolean(x.congresso)
      )
      .sort((a, b) => b.list.length - a.list.length);
  }, [interests, congressMap]);

  const visibleProfiles = useMemo(() => {
    const sorted = [...profiles].sort((a, b) => {
      if (a.user_id === currentUserId) return -1;
      if (b.user_id === currentUserId) return 1;
      return (
        Number(b.onboarding_completed) - Number(a.onboarding_completed) ||
        a.full_name.localeCompare(b.full_name, 'pt-BR')
      );
    });
    if (!selectedAreaFilter) return sorted;
    return sorted.filter(
      (p) =>
        p.areas_of_interest.includes(selectedAreaFilter) ||
        p.disliked_areas.includes(selectedAreaFilter)
    );
  }, [profiles, currentUserId, selectedAreaFilter]);

  const copyWithFeedback = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(profiles, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cachaca-research-respostas-${profiles.length}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    const escape = (v: string) => `"${(v || '').replace(/"/g, '""')}"`;
    const headers = [
      'Nome',
      'Instituicao',
      'Email_Publicacoes',
      'ORCID',
      'Estagio',
      'Horas_Semana',
      'Experiencia',
      'Objetivos',
      'Areas_Interesse',
      'Areas_Excluidas',
      'Estudos_Curte',
      'Estudos_Evita',
      'Ja_Faz',
      'Quer_Aprender',
      'Papeis',
      'Recursos',
      'Obs_Recursos',
      'Temas_Propostos',
      'Projetos_Radar',
      'Observacoes',
    ];
    const rows = profiles.map((p) => {
      const q = normalizeQuestionnaireData(p.questionnaire_data);
      return [
        p.full_name,
        p.institution || '',
        p.publication_email || p.email || '',
        q.orcid,
        p.academic_stage || '',
        q.weekly_hours || '',
        q.experience_level || '',
        q.intentions.join('; '),
        p.areas_of_interest.join('; '),
        p.disliked_areas.join('; '),
        q.study_types_liked.join('; '),
        q.study_types_disliked.join('; '),
        q.skills_have.join('; '),
        q.skills_want_to_learn.join('; '),
        q.preferred_roles.join('; '),
        q.available_resources.join('; '),
        q.resources_note,
        q.dream_topics,
        q.radar_projects,
        q.ideal_group_vision,
      ]
        .map(escape)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cachaca-research-respostas-${profiles.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedProfileCongresses = useMemo(() => {
    if (!selectedProfile) return [];
    return interests
      .filter((it) => it.user_id === selectedProfile.user_id)
      .map((it) => ({ interest: it, congresso: congressMap.get(it.congress_slug) }))
      .filter((x): x is { interest: MemberCongressInterest; congresso: Congresso } =>
        Boolean(x.congresso)
      );
  }, [selectedProfile, interests, congressMap]);

  return (
    <div className="space-y-8">
      {/* Cabeçalho direto + ações padronizadas */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
            Respostas do Grupo
          </h1>
          <p className="mt-1 text-sm text-[#52525B]">
            {completedCount} de {profiles.length}{' '}
            {profiles.length === 1 ? 'pesquisador concluiu' : 'pesquisadores concluíram'} o
            mapeamento.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isAdminOnlyAccount && (
            <button
              type="button"
              onClick={onEditMine}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] px-4 text-xs font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#A5BC35]"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Editar formulário</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4D4D8] bg-white px-4 text-xs font-bold text-[#18181B] hover:border-[#18181B] hover:bg-[#F5F2EB]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4D4D8] bg-white px-4 text-xs font-bold text-[#18181B] hover:border-[#18181B] hover:bg-[#F5F2EB]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* 1. Tópicos e Áreas de Interesse */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#52525B]">
              Tópicos e áreas de interesse
            </h2>
            <span className="text-[11px] text-[#71717A]">
              · Clique em um tema para filtrar os perfis abaixo
            </span>
          </div>
          {selectedAreaFilter && (
            <button
              type="button"
              onClick={() => setSelectedAreaFilter(null)}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#D4D4D8] bg-[#F4F4F5] px-2.5 text-[11px] font-bold text-[#52525B] transition-colors hover:border-[#18181B] hover:bg-[#E4E4E7] hover:text-[#18181B]"
            >
              <X className="h-3 w-3" />
              <span>Limpar filtro ({selectedAreaFilter})</span>
            </button>
          )}
        </div>

        {areaStats.length === 0 ? (
          <div className="rounded-2xl border border-[#E6E0D5] bg-white px-5 py-6 text-xs text-[#71717A]">
            Nenhuma área marcada ainda. Preencha seu formulário para iniciar o levantamento
            coletivo.
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {areaStats.map((a) => {
              const active = selectedAreaFilter === a.name;
              return (
                <button
                  key={a.name}
                  type="button"
                  onClick={() => setSelectedAreaFilter(active ? null : a.name)}
                  className={`inline-flex h-9 items-center gap-2 rounded-xl border-2 px-3 text-xs font-bold transition-all ${
                    active
                      ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                      : 'border-[#E6E0D5] bg-white text-[#18181B] hover:border-[#18181B]'
                  }`}
                >
                  <span>{a.name}</span>
                  {a.likedBy.length > 0 && (
                    <span
                      className="inline-flex items-center gap-0.5 rounded-full border border-[#CFE08E] bg-[#F4F8E4] px-1.5 py-0.5 text-[10px] font-extrabold text-[#3F520F] tabular-nums"
                      title={`Interesse: ${a.likedBy.join(', ')}`}
                    >
                      <ThumbsUp className="h-2.5 w-2.5" />
                      {a.likedBy.length}
                    </span>
                  )}
                  {a.dislikedBy.length > 0 && (
                    <span
                      className="inline-flex items-center gap-0.5 rounded-full border border-[#E2B5AC] bg-[#FBF0EE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#9E3F31] tabular-nums"
                      title={`Evitam: ${a.dislikedBy.join(', ')}`}
                    >
                      <ThumbsDown className="h-2.5 w-2.5" />
                      {a.dislikedBy.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 2 & 3: Capacidades & Congressos sinalizados */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* Capacidades: Já faz × Quer aprender */}
        <section className="rounded-3xl border border-[#E6E0D5] bg-white p-5 sm:p-6 shadow-xs">
          <h2 className="font-display text-sm font-extrabold text-[#18181B]">
            Capacidades (Já faz × Quer aprender)
          </h2>
          {skillStats.length === 0 ? (
            <p className="mt-3 text-xs text-[#71717A]">
              Nenhuma capacidade registrada nos formulários até o momento.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#E6E0D5]">
              {skillStats.map((row) => (
                <div key={row.skill} className="space-y-1.5 py-3 text-xs">
                  <div className="font-bold text-[#18181B]">{row.skill}</div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                    <span className="text-[#3F520F]">
                      <strong>Já faz ({row.have.length}):</strong>{' '}
                      {row.have.length > 0 ? row.have.join(', ') : '—'}
                    </span>
                    <span className="rounded-md bg-[#EFF5D4] px-1.5 py-0.5 text-[#4E6115]">
                      <strong>Quer aprender ({row.want.length}):</strong>{' '}
                      {row.want.length > 0 ? row.want.join(', ') : '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Congressos de interesse */}
        <section className="rounded-3xl border border-[#E6E0D5] bg-white p-5 sm:p-6 shadow-xs">
          <h2 className="font-display text-sm font-extrabold text-[#18181B]">
            Congressos de interesse ({markedCongresses.length})
          </h2>
          {markedCongresses.length === 0 ? (
            <p className="mt-3 text-xs text-[#71717A]">
              Nenhum congresso marcado pelos pesquisadores ainda. Utilize a aba Congressos para
              sinalizar eventos de interesse.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#E6E0D5]">
              {markedCongresses.map(({ congresso, list }) => (
                <div key={congresso.slug} className="space-y-1.5 py-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-[#18181B]">{congresso.nome}</div>
                    <a
                      href={buildGoogleSearchUrl(congresso)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-[#52525B] hover:text-[#18181B]"
                    >
                      <span>Google</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="text-[11px] text-[#71717A]">
                    {formatDateRange(congresso)} · {congresso.local_formatado}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {list.map((it) => {
                      const p = profileMap.get(it.user_id);
                      return (
                        <span
                          key={it.user_id}
                          className="rounded-lg border border-[#CFE08E] bg-[#F4F8E4] px-2 py-0.5 text-[11px] font-bold text-[#18181B]"
                        >
                          {p?.full_name || 'Pesquisador(a)'}
                          {it.proposed_topic ? ` — ${it.proposed_topic}` : ''}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 4. Perfis Individuais */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#52525B]">
              Perfis registrados ({visibleProfiles.length})
            </h2>
            {selectedAreaFilter && (
              <span className="rounded-full border border-[#CFE08E] bg-[#F4F8E4] px-2.5 py-0.5 text-[11px] font-bold text-[#3F520F]">
                Filtrado por: {selectedAreaFilter}
              </span>
            )}
          </div>
          {selectedAreaFilter && (
            <button
              type="button"
              onClick={() => setSelectedAreaFilter(null)}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#D4D4D8] bg-[#F4F4F5] px-2.5 text-xs font-bold text-[#52525B] transition-colors hover:border-[#18181B] hover:bg-[#E4E4E7] hover:text-[#18181B]"
            >
              <X className="h-3.5 w-3.5" />
              <span>Limpar filtro</span>
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {visibleProfiles.map((p) => {
            const q = normalizeQuestionnaireData(p.questionnaire_data);
            const prog = computeProfileProgress(p);
            const pubEmail = p.publication_email || p.email;
            const visibleLikes = p.areas_of_interest.slice(0, 4);
            const extraLikes = Math.max(0, p.areas_of_interest.length - visibleLikes.length);

            return (
              <motion.article
                key={p.user_id}
                layout
                className="flex flex-col justify-between rounded-3xl border border-[#E6E0D5] bg-white p-5 shadow-xs transition-all hover:border-[#CFC7B8] hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-extrabold text-[#18181B]">
                          {p.full_name}
                        </h3>
                        {p.user_id === currentUserId && (
                          <span className="rounded-full border border-[#CFE08E] bg-[#F4F8E4] px-2 py-0.5 text-[10px] font-extrabold text-[#3F520F]">
                            Você
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-[#52525B]">
                        {[p.institution, p.academic_stage, q.weekly_hours]
                          .filter(Boolean)
                          .join(' · ') || 'Perfil em preenchimento'}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        p.onboarding_completed
                          ? 'border border-[#CFE08E] bg-[#F4F8E4] text-[#3F520F]'
                          : 'bg-[#F5F2EB] text-[#52525B]'
                      }`}
                    >
                      {p.onboarding_completed ? 'Completo' : `${prog.percent}%`}
                    </span>
                  </div>

                  <div className="mt-3 flex min-w-0 items-center gap-2 rounded-xl border border-[#E6E0D5] bg-[#FAF7F1] px-3 py-2 text-xs">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#4E6115]" />
                    <span className="min-w-0 flex-1 truncate font-mono text-[11px] font-semibold text-[#18181B]">
                      {pubEmail || 'E-mail de publicações pendente'}
                    </span>
                    {pubEmail && (
                      <button
                        type="button"
                        onClick={() => copyWithFeedback(`mail-${p.user_id}`, pubEmail)}
                        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[#D4D4D8] bg-white px-2 text-[10px] font-bold text-[#18181B] hover:border-[#18181B]"
                      >
                        {copiedKey === `mail-${p.user_id}` ? (
                          <Check className="h-3 w-3 text-[#3F520F]" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        <span>{copiedKey === `mail-${p.user_id}` ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    )}
                  </div>

                  {(p.areas_of_interest.length > 0 || p.disliked_areas.length > 0) && (
                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                      {visibleLikes.map((a) => (
                        <span
                          key={a}
                          className="rounded-full border border-[#CFE08E] bg-[#F4F8E4] px-2.5 py-0.5 text-[11px] font-bold text-[#18181B]"
                        >
                          {a}
                        </span>
                      ))}
                      {extraLikes > 0 && (
                        <span className="rounded-full bg-[#F5F2EB] px-2 py-0.5 text-[10px] font-bold text-[#52525B]">
                          +{extraLikes} áreas
                        </span>
                      )}
                      {p.disliked_areas.length > 0 && (
                        <span className="rounded-full border border-[#E2B5AC] bg-[#FBF0EE] px-2 py-0.5 text-[10px] font-bold text-[#9E3F31]">
                          {p.disliked_areas.length}{' '}
                          {p.disliked_areas.length === 1 ? 'exclusão' : 'exclusões'}
                        </span>
                      )}
                    </div>
                  )}

                  {q.dream_topics.trim() && (
                    <p className="mt-3 line-clamp-2 rounded-xl border border-[#E6E0D5] bg-[#FAF7F1] px-3 py-2 text-xs leading-relaxed text-[#52525B]">
                      <span className="font-bold text-[#18181B]">Temas: </span>
                      {q.dream_topics}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E6E0D5] pt-3">
                  <div className="text-[11px] font-medium text-[#71717A] tabular-nums">
                    {q.skills_have.length} domínios · {q.skills_want_to_learn.length} a aprender
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedProfileId(p.user_id)}
                    className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#D4D4D8] bg-white px-3 text-xs font-bold text-[#18181B] transition-colors hover:border-[#18181B] hover:bg-[#F4F8E4]"
                  >
                    <span>Abrir perfil</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* Drawer espaçoso de detalhes completos do perfil */}
      <AnimatePresence>
        {selectedProfile && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedProfileId(null)}
              className="absolute inset-0 bg-[#18181B]/35 backdrop-blur-xs"
            />

            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 30 }}
              className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#E6E0D5] bg-white shadow-2xl"
            >
              {(() => {
                const q = normalizeQuestionnaireData(selectedProfile.questionnaire_data);
                const prog = computeProfileProgress(selectedProfile);
                const pubEmail = selectedProfile.publication_email || selectedProfile.email;
                const travelLabel = TRAVEL_OPTIONS.find(
                  (t) => t.id === q.travel_disposition
                )?.label;
                const isMine = selectedProfile.user_id === currentUserId;

                return (
                  <>
                    <div className="flex items-start justify-between gap-3 border-b border-[#E6E0D5] bg-[#FAF7F1] px-4 py-4 sm:gap-4 sm:px-8 sm:py-5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#18181B]">
                            {selectedProfile.full_name}
                          </h2>
                          {isMine && (
                            <span className="rounded-full border border-[#CFE08E] bg-[#F4F8E4] px-2.5 py-0.5 text-[11px] font-extrabold text-[#3F520F]">
                              Você
                            </span>
                          )}
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums ${
                              selectedProfile.onboarding_completed
                                ? 'border border-[#CFE08E] bg-[#F4F8E4] text-[#3F520F]'
                                : 'bg-[#EFECE4] text-[#52525B]'
                            }`}
                          >
                            {selectedProfile.onboarding_completed
                              ? 'Perfil completo'
                              : `${prog.percent}% preenchido`}
                          </span>
                        </div>
                        <p className="mt-1 text-xs sm:text-sm text-[#52525B]">
                          {[
                            selectedProfile.institution,
                            selectedProfile.academic_stage,
                            q.weekly_hours,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Dados básicos em preenchimento'}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {isMine && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedProfileId(null);
                              onEditMine();
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] px-3 text-xs font-extrabold text-[#18181B] hover:bg-[#A5BC35]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Editar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedProfileId(null)}
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4D4D8] bg-white text-[#18181B] hover:border-[#18181B] hover:bg-[#F5F2EB]"
                          aria-label="Fechar perfil"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 space-y-5 overflow-y-auto px-4 pt-5 pb-[max(2rem,env(safe-area-inset-bottom))] sm:space-y-6 sm:px-8 sm:py-6">
                      <div className="grid gap-4 rounded-2xl border border-[#E6E0D5] bg-[#FAF7F1] p-4 sm:grid-cols-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#71717A]">
                            E-mail oficial de publicações
                          </div>
                          <div className="mt-1.5 flex min-w-0 items-center gap-2">
                            <span className="min-w-0 flex-1 truncate font-mono text-xs font-bold text-[#18181B]">
                              {pubEmail || 'Não informado'}
                            </span>
                            {pubEmail && (
                              <button
                                type="button"
                                onClick={() =>
                                  copyWithFeedback(`drawer-mail-${selectedProfile.user_id}`, pubEmail)
                                }
                                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[#D4D4D8] bg-white px-2 text-[10px] font-bold text-[#18181B] hover:border-[#18181B]"
                              >
                                {copiedKey === `drawer-mail-${selectedProfile.user_id}` ? (
                                  <Check className="h-3 w-3 text-[#3F520F]" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                                <span>
                                  {copiedKey === `drawer-mail-${selectedProfile.user_id}`
                                    ? 'Copiado'
                                    : 'Copiar'}
                                </span>
                              </button>
                            )}
                          </div>
                          {q.orcid && (
                            <div className="mt-1.5 font-mono text-[11px] text-[#52525B]">
                              ORCID: {q.orcid}
                            </div>
                          )}
                        </div>

                        <div>
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#71717A]">
                            Experiência prévia
                          </div>
                          <div className="mt-1.5 text-xs font-bold text-[#18181B]">
                            {q.experience_level || 'Não informado'}
                          </div>
                          {q.past_experience_note && (
                            <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                              “{q.past_experience_note}”
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-2xl border border-[#E6E0D5] p-4">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#3F520F]">
                            Áreas de interesse ({selectedProfile.areas_of_interest.length})
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {selectedProfile.areas_of_interest.length > 0 ? (
                              selectedProfile.areas_of_interest.map((a) => (
                                <span
                                  key={a}
                                  className="rounded-full border border-[#CFE08E] bg-[#F4F8E4] px-2.5 py-0.5 text-xs font-bold text-[#18181B]"
                                >
                                  {a}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-[#71717A]">Nenhuma área informada</span>
                            )}
                          </div>
                        </div>

                        <div className="rounded-2xl border border-[#E6E0D5] p-4">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#9E3F31]">
                            Áreas a evitar ({selectedProfile.disliked_areas.length})
                          </div>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {selectedProfile.disliked_areas.length > 0 ? (
                              selectedProfile.disliked_areas.map((a) => (
                                <span
                                  key={a}
                                  className="rounded-full border border-[#E2B5AC] bg-[#FBF0EE] px-2.5 py-0.5 text-xs font-bold text-[#9E3F31]"
                                >
                                  {a}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-[#71717A]">Nenhuma restrição</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {(q.intentions.length > 0 || q.preferred_roles.length > 0) && (
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="rounded-2xl border border-[#E6E0D5] p-4">
                            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">
                              <UserCheck className="h-3.5 w-3.5 text-[#4E6115]" />
                              <span>Objetivos no grupo</span>
                            </div>
                            <ul className="mt-2.5 space-y-1.5 text-xs font-medium text-[#18181B]">
                              {q.intentions.length > 0 ? (
                                q.intentions.map((it) => (
                                  <li key={it} className="flex items-start gap-2">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#9AB32A]" />
                                    <span>{it}</span>
                                  </li>
                                ))
                              ) : (
                                <li className="text-[#71717A]">Não informado</li>
                              )}
                            </ul>
                          </div>

                          <div className="rounded-2xl border border-[#E6E0D5] p-4">
                            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">
                              <BookOpen className="h-3.5 w-3.5 text-[#4E6115]" />
                              <span>Funções preferidas</span>
                            </div>
                            <ul className="mt-2.5 space-y-1.5 text-xs font-medium text-[#18181B]">
                              {q.preferred_roles.length > 0 ? (
                                q.preferred_roles.map((r) => (
                                  <li key={r} className="flex items-start gap-2">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#9AB32A]" />
                                    <span>{r}</span>
                                  </li>
                                ))
                              ) : (
                                <li className="text-[#71717A]">Não informado</li>
                              )}
                            </ul>
                          </div>
                        </div>
                      )}

                      {(q.study_types_liked.length > 0 || q.study_types_disliked.length > 0) && (
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="rounded-2xl border border-[#E6E0D5] p-4">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#3F520F]">
                              Estudos que curte
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {q.study_types_liked.length > 0 ? (
                                q.study_types_liked.map((s) => (
                                  <span
                                    key={s}
                                    className="rounded-lg bg-[#F4F8E4] px-2.5 py-1 text-xs font-semibold text-[#18181B]"
                                  >
                                    {s}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-[#71717A]">—</span>
                              )}
                            </div>
                          </div>

                          <div className="rounded-2xl border border-[#E6E0D5] p-4">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#9E3F31]">
                              Estudos que evita
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {q.study_types_disliked.length > 0 ? (
                                q.study_types_disliked.map((s) => (
                                  <span
                                    key={s}
                                    className="rounded-lg bg-[#FBF0EE] px-2.5 py-1 text-xs font-semibold text-[#9E3F31]"
                                  >
                                    {s}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-[#71717A]">—</span>
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {(q.skills_have.length > 0 || q.skills_want_to_learn.length > 0) && (
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="rounded-2xl border border-[#E6E0D5] p-4">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#3F520F]">
                              Já domina ({q.skills_have.length})
                            </div>
                            <ul className="mt-2 space-y-1 text-xs text-[#18181B]">
                              {q.skills_have.length > 0 ? (
                                q.skills_have.map((s) => (
                                  <li key={s} className="flex items-start gap-1.5">
                                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4E6115]" />
                                    <span>{s}</span>
                                  </li>
                                ))
                              ) : (
                                <li className="text-[#71717A]">Nenhuma marcada</li>
                              )}
                            </ul>
                          </div>

                          <div className="rounded-2xl border border-[#CFE08E] bg-[#EFF5D4]/60 p-4">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#4E6115]">
                              Quer aprender ({q.skills_want_to_learn.length})
                            </div>
                            <ul className="mt-2 space-y-1 text-xs text-[#18181B]">
                              {q.skills_want_to_learn.length > 0 ? (
                                q.skills_want_to_learn.map((s) => (
                                  <li key={s} className="flex items-start gap-1.5">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8EA82B]" />
                                    <span>{s}</span>
                                  </li>
                                ))
                              ) : (
                                <li className="text-[#71717A]">Nenhuma marcada</li>
                              )}
                            </ul>
                          </div>
                        </div>
                      )}

                      <div className="space-y-3 rounded-2xl border border-[#E6E0D5] p-4 text-xs">
                        <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">
                          <Clock className="h-3.5 w-3.5 text-[#4E6115]" />
                          <span>Disponibilidade, ritmo e recursos</span>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <div className="font-bold text-[#71717A]">Carga semanal</div>
                            <div className="mt-0.5 font-semibold text-[#18181B]">
                              {q.weekly_hours || 'Não informada'}
                            </div>
                          </div>
                          <div>
                            <div className="font-bold text-[#71717A]">Presença em congressos</div>
                            <div className="mt-0.5 font-semibold text-[#18181B]">
                              {travelLabel || 'Não informada'}
                            </div>
                          </div>
                        </div>

                        {q.pace_preferences.length > 0 && (
                          <div className="border-t border-[#E6E0D5] pt-2.5">
                            <div className="font-bold text-[#71717A]">Dinâmica preferida</div>
                            <div className="mt-1 text-[#18181B]">
                              {q.pace_preferences.join(' · ')}
                            </div>
                          </div>
                        )}

                        {(q.available_resources.length > 0 || q.resources_note) && (
                          <div className="border-t border-[#E6E0D5] pt-2.5">
                            <div className="font-bold text-[#71717A]">Recursos e acessos</div>
                            <div className="mt-1 text-[#18181B]">
                              {[...q.available_resources, q.resources_note]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>
                        )}
                      </div>

                      {selectedProfileCongresses.length > 0 && (
                        <div className="space-y-2.5 rounded-2xl border border-[#E6E0D5] p-4">
                          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">
                            <Calendar className="h-3.5 w-3.5 text-[#4E6115]" />
                            <span>
                              Congressos sinalizados ({selectedProfileCongresses.length})
                            </span>
                          </div>
                          <div className="divide-y divide-[#E6E0D5]">
                            {selectedProfileCongresses.map(({ interest, congresso }) => (
                              <div
                                key={congresso.slug}
                                className="flex items-start justify-between gap-3 py-2 text-xs"
                              >
                                <div>
                                  <div className="font-bold text-[#18181B]">{congresso.nome}</div>
                                  <div className="text-[11px] text-[#71717A]">
                                    {formatDateRange(congresso)} · {congresso.local_formatado} ·{' '}
                                    <span className="font-semibold text-[#3F520F]">
                                      {INTEREST_LEVEL_LABEL[interest.interest_level]}
                                    </span>
                                  </div>
                                  {interest.proposed_topic && (
                                    <div className="mt-0.5 text-[11px] text-[#52525B]">
                                      Tema: {interest.proposed_topic}
                                    </div>
                                  )}
                                </div>
                                <a
                                  href={buildGoogleSearchUrl(congresso)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E6E0D5] px-2 py-1 text-[11px] font-bold text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
                                >
                                  <span>Google</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {(q.dream_topics.trim() ||
                        q.radar_projects.trim() ||
                        q.ideal_group_vision.trim()) && (
                        <div className="space-y-3 rounded-2xl border border-[#E6E0D5] bg-[#FAF7F1] p-4 text-xs">
                          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#52525B]">
                            Propostas abertas &amp; observações
                          </div>
                          {q.dream_topics.trim() && (
                            <div>
                              <div className="font-bold text-[#18181B]">
                                Temas ou perguntas clínicas propostas
                              </div>
                              <p className="mt-0.5 leading-relaxed text-[#52525B]">
                                {q.dream_topics}
                              </p>
                            </div>
                          )}
                          {q.radar_projects.trim() && (
                            <div className="border-t border-[#E6E0D5] pt-2.5">
                              <div className="font-bold text-[#18181B]">
                                Projetos ou casos em andamento
                              </div>
                              <p className="mt-0.5 leading-relaxed text-[#52525B]">
                                {q.radar_projects}
                              </p>
                            </div>
                          )}
                          {q.ideal_group_vision.trim() && (
                            <div className="border-t border-[#E6E0D5] pt-2.5">
                              <div className="font-bold text-[#18181B]">
                                Restrições de calendário e observações
                              </div>
                              <p className="mt-0.5 leading-relaxed text-[#52525B]">
                                {q.ideal_group_vision}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
