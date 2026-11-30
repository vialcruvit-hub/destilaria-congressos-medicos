import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Mail,
  Pencil,
  ThumbsDown,
  ThumbsUp,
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
import { buildGoogleSearchUrl, formatDateRange } from '../lib/formatters';

interface GroupResponsesViewProps {
  profiles: MemberProfile[];
  congressos: Congresso[];
  interests: MemberCongressInterest[];
  currentUserId: string;
  onEditMine: () => void;
}

export function GroupResponsesView({
  profiles,
  congressos,
  interests,
  currentUserId,
  onEditMine,
}: GroupResponsesViewProps) {
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const profileMap = useMemo(() => {
    const m = new Map<string, MemberProfile>();
    for (const p of profiles) m.set(p.user_id, p);
    return m;
  }, [profiles]);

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

  const toggleExpand = (uid: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid);
      else next.add(uid);
      return next;
    });
  };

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

  return (
    <div className="space-y-8">
      {/* Cabeçalho direto + ações padronizadas */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
            Respostas do Grupo
          </h1>
          <p className="mt-1 text-sm text-[#5C554C]">
            {completedCount} de {profiles.length}{' '}
            {profiles.length === 1 ? 'pesquisador concluiu' : 'pesquisadores concluíram'} o
            mapeamento.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onEditMine}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#211F1C] bg-[#B7CC49] px-4 text-xs font-extrabold text-[#211F1C] shadow-[2px_2px_0px_#211F1C] hover:bg-[#A8BE38]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Editar formulário</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#D6CCBC] bg-white px-4 text-xs font-bold text-[#211F1C] hover:border-[#211F1C] hover:bg-[#FDF6E9]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#D6CCBC] bg-white px-4 text-xs font-bold text-[#211F1C] hover:border-[#211F1C] hover:bg-[#FDF6E9]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* 1. Tópicos e Áreas de Interesse */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#5C554C]">
            Tópicos e áreas de interesse
          </h2>
          {selectedAreaFilter && (
            <button
              type="button"
              onClick={() => setSelectedAreaFilter(null)}
              className="text-xs font-bold text-[#7D3B23] underline"
            >
              Limpar filtro ({selectedAreaFilter})
            </button>
          )}
        </div>

        {areaStats.length === 0 ? (
          <div className="rounded-2xl border border-[#DDD4C4] bg-white px-5 py-6 text-xs text-[#6B655B]">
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
                      ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[2px_2px_0px_#211F1C]'
                      : 'border-[#DDD4C4] bg-white text-[#211F1C] hover:border-[#211F1C]'
                  }`}
                >
                  <span>{a.name}</span>
                  {a.likedBy.length > 0 && (
                    <span
                      className="inline-flex items-center gap-0.5 rounded-full bg-[#B7CC49] px-1.5 py-0.5 text-[10px] font-extrabold text-[#211F1C] tabular-nums"
                      title={`Interesse: ${a.likedBy.join(', ')}`}
                    >
                      <ThumbsUp className="h-2.5 w-2.5" />
                      {a.likedBy.length}
                    </span>
                  )}
                  {a.dislikedBy.length > 0 && (
                    <span
                      className="inline-flex items-center gap-0.5 rounded-full bg-[#F6DFD5] px-1.5 py-0.5 text-[10px] font-extrabold text-[#7D3B23] tabular-nums"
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
        <section className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]">
          <h2 className="font-display text-sm font-extrabold text-[#211F1C]">
            Capacidades (Já faz × Quer aprender)
          </h2>
          {skillStats.length === 0 ? (
            <p className="mt-3 text-xs text-[#6B655B]">
              Nenhuma capacidade registrada nos formulários até o momento.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#EFE8DA]">
              {skillStats.map((row) => (
                <div key={row.skill} className="space-y-1 py-2.5 text-xs">
                  <div className="font-bold text-[#211F1C]">{row.skill}</div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                    <span className="text-[#4E6115]">
                      <strong>Já faz ({row.have.length}):</strong>{' '}
                      {row.have.length > 0 ? row.have.join(', ') : '—'}
                    </span>
                    <span className="text-[#8A5B14]">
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
        <section className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]">
          <h2 className="font-display text-sm font-extrabold text-[#211F1C]">
            Congressos de interesse ({markedCongresses.length})
          </h2>
          {markedCongresses.length === 0 ? (
            <p className="mt-3 text-xs text-[#6B655B]">
              Nenhum congresso marcado pelos pesquisadores ainda. Utilize a aba Congressos para
              sinalizar eventos de interesse.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-[#EFE8DA]">
              {markedCongresses.map(({ congresso, list }) => (
                <div key={congresso.slug} className="space-y-1.5 py-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-bold text-[#211F1C]">{congresso.nome}</div>
                    <a
                      href={buildGoogleSearchUrl(congresso)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold text-[#5C554C] hover:text-[#211F1C]"
                    >
                      <span>Google</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="text-[11px] text-[#6B655B]">
                    {formatDateRange(congresso)} · {congresso.local_formatado}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {list.map((it) => {
                      const p = profileMap.get(it.user_id);
                      return (
                        <span
                          key={it.user_id}
                          className="rounded-lg bg-[#F2F6DF] px-2 py-0.5 text-[11px] font-bold text-[#211F1C]"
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
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#5C554C]">
            Perfis registrados ({visibleProfiles.length})
          </h2>
          {visibleProfiles.length > 0 && (
            <button
              type="button"
              onClick={() =>
                setExpandedIds(
                  expandedIds.size === visibleProfiles.length
                    ? new Set()
                    : new Set(visibleProfiles.map((p) => p.user_id))
                )
              }
              className="text-xs font-bold text-[#5C554C] underline hover:text-[#211F1C]"
            >
              {expandedIds.size === visibleProfiles.length ? 'Recolher tudo' : 'Expandir tudo'}
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {visibleProfiles.map((p) => {
            const q = normalizeQuestionnaireData(p.questionnaire_data);
            const prog = computeProfileProgress(p);
            const isOpen = expandedIds.has(p.user_id);
            const pubEmail = p.publication_email || p.email;
            const travelLabel = TRAVEL_OPTIONS.find((t) => t.id === q.travel_disposition)?.label;

            return (
              <motion.article
                key={p.user_id}
                layout
                className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-extrabold text-[#211F1C]">
                    {p.full_name}
                  </h3>
                  {p.user_id === currentUserId && (
                    <span className="rounded-full border border-[#211F1C] bg-[#F3D2A2] px-2 py-0.5 text-[10px] font-extrabold text-[#211F1C]">
                      Você
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                      p.onboarding_completed
                        ? 'bg-[#F2F6DF] text-[#4E6115]'
                        : 'bg-[#FAF7F1] text-[#6B655B]'
                    }`}
                  >
                    {p.onboarding_completed ? 'Completo' : `${prog.percent}%`}
                  </span>
                </div>

                <div className="mt-0.5 text-xs text-[#6B655B]">
                  {[p.institution, p.academic_stage, q.weekly_hours].filter(Boolean).join(' · ') ||
                    'Perfil em preenchimento'}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-[#FAF7F1] px-3 py-2 text-xs ring-1 ring-[#E4DDD0]">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#5A6D1F]" />
                  <span className="font-mono text-[11px] font-bold text-[#211F1C]">
                    {pubEmail || 'E-mail de publicações pendente'}
                  </span>
                  {pubEmail && (
                    <button
                      type="button"
                      onClick={() => copyWithFeedback(`mail-${p.user_id}`, pubEmail)}
                      className="ml-auto inline-flex h-7 items-center gap-1 rounded-lg border border-[#DCD3C4] bg-white px-2 text-[10px] font-bold text-[#211F1C] hover:border-[#211F1C]"
                    >
                      {copiedKey === `mail-${p.user_id}` ? (
                        <Check className="h-3 w-3 text-[#4E6115]" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedKey === `mail-${p.user_id}` ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  )}
                  {q.orcid && (
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5C554C]">
                      ORCID {q.orcid}
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-1.5">
                  {p.areas_of_interest.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="mr-1 text-[10px] font-extrabold uppercase text-[#4E6115]">
                        Interesse:
                      </span>
                      {p.areas_of_interest.map((a) => (
                        <span
                          key={a}
                          className="rounded-full bg-[#F2F6DF] px-2 py-0.5 text-[11px] font-bold text-[#211F1C]"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  )}
                  {p.disliked_areas.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="mr-1 text-[10px] font-extrabold uppercase text-[#7D3B23]">
                        Evita:
                      </span>
                      {p.disliked_areas.map((a) => (
                        <span
                          key={a}
                          className="rounded-full bg-[#F6DFD5] px-2 py-0.5 text-[11px] font-bold text-[#7D3B23]"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {q.dream_topics.trim() && (
                  <p className="mt-3 rounded-xl bg-[#FDF6E9] px-3 py-2 text-xs leading-relaxed text-[#211F1C]">
                    <span className="font-extrabold">Temas propostos: </span>
                    {q.dream_topics}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => toggleExpand(p.user_id)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#5C554C] hover:text-[#211F1C]"
                >
                  <span>{isOpen ? 'Recolher detalhes' : 'Ver detalhes completos'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {isOpen && (
                  <div className="mt-3 space-y-2 border-t border-[#EFE8DA] pt-3 text-xs text-[#211F1C]">
                    {q.intentions.length > 0 && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Objetivos: </span>
                        {q.intentions.join(' · ')}
                      </div>
                    )}
                    {q.experience_level && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Experiência: </span>
                        {q.experience_level}
                        {q.past_experience_note ? ` — "${q.past_experience_note}"` : ''}
                      </div>
                    )}
                    {q.study_types_liked.length > 0 && (
                      <div>
                        <span className="font-bold text-[#4E6115]">Estudos que curte: </span>
                        {q.study_types_liked.join(', ')}
                      </div>
                    )}
                    {q.study_types_disliked.length > 0 && (
                      <div>
                        <span className="font-bold text-[#7D3B23]">Estudos que evita: </span>
                        {q.study_types_disliked.join(', ')}
                      </div>
                    )}
                    {q.skills_have.length > 0 && (
                      <div>
                        <span className="font-bold text-[#4E6115]">Já faz: </span>
                        {q.skills_have.join('; ')}
                      </div>
                    )}
                    {q.skills_want_to_learn.length > 0 && (
                      <div>
                        <span className="font-bold text-[#8A5B14]">Quer aprender: </span>
                        {q.skills_want_to_learn.join('; ')}
                      </div>
                    )}
                    {q.preferred_roles.length > 0 && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Papéis: </span>
                        {q.preferred_roles.join(' · ')}
                      </div>
                    )}
                    {(q.available_resources.length > 0 || q.resources_note) && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Recursos: </span>
                        {[...q.available_resources, q.resources_note].filter(Boolean).join(' · ')}
                      </div>
                    )}
                    {travelLabel && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Congressos: </span>
                        {travelLabel}
                      </div>
                    )}
                    {q.radar_projects && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Em andamento: </span>
                        {q.radar_projects}
                      </div>
                    )}
                    {q.ideal_group_vision && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Observações: </span>
                        {q.ideal_group_vision}
                      </div>
                    )}
                  </div>
                )}
              </motion.article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
