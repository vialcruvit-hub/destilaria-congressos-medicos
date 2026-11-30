import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileSpreadsheet,
  GitBranch,
  Layers,
  Mail,
  Pencil,
  ThumbsDown,
  ThumbsUp,
  Users,
} from 'lucide-react';
import type { MemberProfile } from '../types/congresso';
import {
  ORGANOGRAM_STRUCTURE,
  PIPELINE_COMPETENCY_GROUPS,
  PIPELINE_PHASES,
  TRAVEL_OPTIONS,
  computeProfileProgress,
  normalizeQuestionnaireData,
} from '../data/questionnaireOptions';

interface GroupResponsesViewProps {
  profiles: MemberProfile[];
  currentUserId: string;
  onEditMine: () => void;
}

type ResponsesSubTab = 'visao_geral' | 'matriz' | 'pesquisadores' | 'organograma';

function parseWeeklyHoursMidpoint(label: string | null): number {
  if (!label) return 0;
  if (label.includes('1 a 2h')) return 1.5;
  if (label.includes('3 a 4h')) return 3.5;
  if (label.includes('5 a 7h')) return 6;
  if (label.includes('8h+')) return 9;
  if (label.includes('sprints')) return 3;
  return 0;
}

export function GroupResponsesView({
  profiles,
  currentUserId,
  onEditMine,
}: GroupResponsesViewProps) {
  const [subTab, setSubTab] = useState<ResponsesSubTab>('visao_geral');
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const completedCount = useMemo(
    () => profiles.filter((p) => p.onboarding_completed).length,
    [profiles]
  );

  const estimatedWeeklyHours = useMemo(() => {
    const sum = profiles.reduce((acc, p) => {
      const q = normalizeQuestionnaireData(p.questionnaire_data);
      return acc + parseWeeklyHoursMidpoint(q.weekly_hours);
    }, 0);
    return Math.round(sum);
  }, [profiles]);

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

  const quorumAreasCount = useMemo(
    () => areaStats.filter((a) => a.likedBy.length >= 2).length,
    [areaStats]
  );

  const studyTypeStats = useMemo(() => {
    const map = new Map<string, { liked: string[]; disliked: string[] }>();
    for (const p of profiles) {
      const q = normalizeQuestionnaireData(p.questionnaire_data);
      for (const s of q.study_types_liked) {
        const cur = map.get(s) ?? { liked: [], disliked: [] };
        cur.liked.push(p.full_name);
        map.set(s, cur);
      }
      for (const s of q.study_types_disliked) {
        const cur = map.get(s) ?? { liked: [], disliked: [] };
        cur.disliked.push(p.full_name);
        map.set(s, cur);
      }
    }
    return Array.from(map.entries())
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.liked.length - a.liked.length || a.disliked.length - b.disliked.length);
  }, [profiles]);

  const availabilityStats = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const p of profiles) {
      const q = normalizeQuestionnaireData(p.questionnaire_data);
      if (q.weekly_hours) {
        const list = map.get(q.weekly_hours) ?? [];
        list.push(p.full_name);
        map.set(q.weekly_hours, list);
      }
    }
    return Array.from(map.entries()).map(([hours, members]) => ({ hours, members }));
  }, [profiles]);

  const competencyMatrix = useMemo(() => {
    let covered = 0;
    let paired = 0;
    let bottlenecks = 0;

    const groups = PIPELINE_COMPETENCY_GROUPS.map((group) => {
      const rows = group.skills.map((skill) => {
        const executors: string[] = [];
        const learners: string[] = [];

        for (const p of profiles) {
          const q = normalizeQuestionnaireData(p.questionnaire_data);
          if (q.skills_have.includes(skill)) executors.push(p.full_name);
          if (q.skills_want_to_learn.includes(skill)) learners.push(p.full_name);
        }

        let status: 'pareamento' | 'coberto' | 'gargalo' | 'neutro' = 'neutro';
        if (executors.length > 0 && learners.length > 0) {
          status = 'pareamento';
          paired++;
          covered++;
        } else if (executors.length > 0) {
          status = 'coberto';
          covered++;
        } else {
          status = 'gargalo';
          bottlenecks++;
        }

        return { skill, executors, learners, status };
      });
      return { ...group, rows };
    });

    return { groups, covered, paired, bottlenecks };
  }, [profiles]);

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

  const expandAll = () => {
    if (expandedIds.size === visibleProfiles.length) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(visibleProfiles.map((p) => p.user_id)));
    }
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
      'Delineamentos_Curte',
      'Delineamentos_Evita',
      'Competencias_Executa',
      'Competencias_Desenvolver',
      'Papeis_CRediT',
      'Recursos',
      'Obs_Recursos',
      'Governanca_Evitar',
      'Propostas_Temas',
      'Projetos_Radar',
      'Observacoes_Calendario',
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
        q.group_pet_peeves.join('; '),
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

  const handleCopyReport = async () => {
    const topAreas = areaStats
      .filter((a) => a.likedBy.length > 0)
      .slice(0, 8)
      .map((a) => `• ${a.name}: ${a.likedBy.length} interessado(s) (${a.likedBy.join(', ')})`)
      .join('\n');

    const membersBlock = profiles
      .map((p) => {
        const q = normalizeQuestionnaireData(p.questionnaire_data);
        const pubEmail = p.publication_email || p.email;
        const areas = p.areas_of_interest.length ? p.areas_of_interest.join(', ') : 'a preencher';
        const horas = q.weekly_hours || 'a definir';
        return `- ${p.full_name} (${p.institution || 's/ inst.'}) | ${pubEmail} | ${horas}\n  Interesses: ${areas}${
          q.dream_topics ? `\n  Proposta: "${q.dream_topics}"` : ''
        }`;
      })
      .join('\n');

    const text = [
      `Cachaça Research Group — Relatório Técnico (${completedCount}/${profiles.length} mapeamentos concluídos)`,
      '',
      'Áreas com maior convergência:',
      topAreas || 'Sem registros',
      '',
      'Pesquisadores:',
      membersBlock,
    ].join('\n');

    await copyWithFeedback('report', text);
  };

  const subTabs: { id: ResponsesSubTab; label: string; icon: typeof Users }[] = [
    { id: 'visao_geral', label: 'Visão Geral & Áreas', icon: Layers },
    { id: 'matriz', label: 'Matriz de Competências', icon: Check },
    { id: 'pesquisadores', label: `Pesquisadores (${profiles.length})`, icon: Users },
    { id: 'organograma', label: 'Organograma & Fluxo', icon: GitBranch },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
            Respostas &amp; Matriz Científica
          </h1>
          <p className="mt-1 text-sm text-[#5C554C]">
            Consolidação sistemática dos perfis, matriz de competências por fase do manuscrito e
            estrutura operacional do grupo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onEditMine}
            className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#211F1C] bg-[#B7CC49] px-3.5 py-2 text-xs font-extrabold text-[#211F1C] shadow-[3px_3px_0px_#211F1C] hover:bg-[#A8BE38]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Atualizar meu formulário</span>
          </button>

          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#211F1C] bg-white px-3 py-2 text-xs font-bold text-[#211F1C] hover:bg-[#F2F6DF]"
          >
            {copiedKey === 'report' ? (
              <Check className="h-3.5 w-3.5 text-[#4E6115]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedKey === 'report' ? 'Relatório copiado' : 'Copiar Relatório'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#211F1C] bg-white px-3 py-2 text-xs font-bold text-[#211F1C] hover:bg-[#FDF6E9]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#211F1C] bg-[#F3D2A2] px-3 py-2 text-xs font-bold text-[#211F1C] hover:bg-[#EFC384]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Typographic KPI Strip (boxless open canvas metrics) */}
      <div className="grid grid-cols-2 gap-4 border-y border-[#E2D9C8] py-4 sm:grid-cols-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B655B]">
            Pesquisadores
          </div>
          <div className="mt-0.5 font-display text-2xl font-extrabold text-[#211F1C] tabular-nums">
            {profiles.length}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B655B]">
            Formulários Concluídos
          </div>
          <div className="mt-0.5 font-display text-2xl font-extrabold text-[#4E6115] tabular-nums">
            {completedCount}/{profiles.length}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B655B]">
            Capacidade Semanal Est.
          </div>
          <div className="mt-0.5 font-display text-2xl font-extrabold text-[#211F1C] tabular-nums">
            ~{estimatedWeeklyHours}h/sem
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B655B]">
            Áreas com Quórum (≥2)
          </div>
          <div className="mt-0.5 font-display text-2xl font-extrabold text-[#211F1C] tabular-nums">
            {quorumAreasCount}
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-2xl border-2 px-4 py-2 text-xs font-extrabold transition-all whitespace-nowrap ${
                active
                  ? 'border-[#211F1C] bg-[#211F1C] text-[#FAF7F1] shadow-[3px_3px_0px_#B7CC49]'
                  : 'border-[#DDD4C4] bg-white text-[#5C554C] hover:border-[#211F1C] hover:text-[#211F1C]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* SUBTAB 1: VISÃO GERAL & ÁREAS */}
      {subTab === 'visao_geral' && (
        <div className="space-y-6">
          {areaStats.length > 0 && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6B655B]">
                  Convergência Temática (Interesses × Exclusões) — clique para filtrar diretório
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

              <div className="flex flex-wrap gap-2">
                {areaStats.map((a) => {
                  const active = selectedAreaFilter === a.name;
                  return (
                    <button
                      key={a.name}
                      type="button"
                      onClick={() => {
                        setSelectedAreaFilter(active ? null : a.name);
                        if (!active) setSubTab('pesquisadores');
                      }}
                      className={`inline-flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-xs font-bold transition-all ${
                        active
                          ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[2px_2px_0px_#211F1C]'
                          : 'border-[#DDD4C4] bg-white text-[#211F1C] hover:border-[#211F1C]'
                      }`}
                    >
                      <span>{a.name}</span>
                      {a.likedBy.length > 0 && (
                        <span
                          className="inline-flex items-center gap-0.5 rounded-full bg-[#B7CC49] px-1.5 py-0.5 text-[10px] font-extrabold text-[#211F1C] tabular-nums"
                          title={`Interessados: ${a.likedBy.join(', ')}`}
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
            </section>
          )}

          <div className="grid gap-5 lg:grid-cols-2">
            {studyTypeStats.length > 0 && (
              <div className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]">
                <h3 className="font-display text-sm font-extrabold text-[#211F1C]">
                  Delineamentos Metodológicos (Aderência × Restrição)
                </h3>
                <div className="mt-3 divide-y divide-[#EFE8DA]">
                  {studyTypeStats.map((st) => (
                    <div
                      key={st.name}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#211F1C]">{st.name}</span>
                      <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                        {st.liked.length > 0 && (
                          <span
                            className="rounded-full bg-[#F2F6DF] px-2 py-0.5 font-bold text-[#4E6115]"
                            title={`Priorizam: ${st.liked.join(', ')}`}
                          >
                            +{st.liked.length} priorizam
                          </span>
                        )}
                        {st.disliked.length > 0 && (
                          <span
                            className="rounded-full bg-[#F6DFD5] px-2 py-0.5 font-bold text-[#7D3B23]"
                            title={`Evitam: ${st.disliked.join(', ')}`}
                          >
                            {st.disliked.length} evitam
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]">
              <h3 className="font-display text-sm font-extrabold text-[#211F1C]">
                Disponibilidade Semanal Declarada
              </h3>
              {availabilityStats.length === 0 ? (
                <p className="mt-3 text-xs text-[#6B655B]">
                  Nenhuma carga horária registrada ainda.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-[#EFE8DA]">
                  {availabilityStats.map((row) => (
                    <div key={row.hours} className="py-2.5 text-xs">
                      <div className="flex items-center justify-between font-bold text-[#211F1C]">
                        <span>{row.hours}</span>
                        <span className="rounded-full bg-[#FDF6E9] px-2 py-0.5 tabular-nums text-[#211F1C] ring-1 ring-[#211F1C]/20">
                          {row.members.length}{' '}
                          {row.members.length === 1 ? 'pesquisador' : 'pesquisadores'}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-[#6B655B]">
                        {row.members.join(' · ')}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: MATRIZ DE COMPETÊNCIAS (6 FASES) */}
      {subTab === 'matriz' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="rounded-full border border-[#211F1C] bg-[#F2F6DF] px-3 py-1 font-bold text-[#4E6115] tabular-nums">
              {competencyMatrix.covered}/12 competências cobertas
            </span>
            <span className="rounded-full border border-[#211F1C] bg-[#FDF6E9] px-3 py-1 font-bold text-[#211F1C] tabular-nums">
              {competencyMatrix.paired} com pareamento mentor–aprendiz ativo
            </span>
            {competencyMatrix.bottlenecks > 0 && (
              <span className="rounded-full border border-[#7D3B23] bg-[#F6DFD5] px-3 py-1 font-bold text-[#7D3B23] tabular-nums">
                {competencyMatrix.bottlenecks} gargalos sem executor atual
              </span>
            )}
          </div>

          <div className="space-y-4">
            {competencyMatrix.groups.map((group) => (
              <div
                key={group.phaseNumber}
                className="overflow-hidden rounded-3xl border-2 border-[#211F1C] bg-white shadow-[4px_4px_0px_#211F1C]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#211F1C] bg-[#FDF6E9] px-5 py-3">
                  <div className="font-display text-sm font-extrabold text-[#211F1C]">
                    {group.phaseTitle}
                  </div>
                  <span className="font-mono text-[11px] font-bold text-[#6B655B]">
                    {group.standardRef}
                  </span>
                </div>

                <div className="divide-y divide-[#EFE8DA]">
                  {group.rows.map((row) => (
                    <div key={row.skill} className="grid gap-3 px-5 py-4 lg:grid-cols-12 lg:items-center">
                      <div className="lg:col-span-5">
                        <div className="text-xs sm:text-sm font-bold text-[#211F1C]">
                          {row.skill}
                        </div>
                        <div className="mt-1">
                          {row.status === 'pareamento' && (
                            <span className="inline-block rounded-full bg-[#B7CC49] px-2 py-0.5 text-[10px] font-extrabold text-[#211F1C]">
                              Pareamento mentor–aprendiz viável
                            </span>
                          )}
                          {row.status === 'coberto' && (
                            <span className="inline-block rounded-full bg-[#F2F6DF] px-2 py-0.5 text-[10px] font-bold text-[#4E6115]">
                              Competência coberta
                            </span>
                          )}
                          {row.status === 'gargalo' && (
                            <span className="inline-block rounded-full bg-[#F6DFD5] px-2 py-0.5 text-[10px] font-extrabold text-[#7D3B23]">
                              Gargalo técnico (sem executor)
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="lg:col-span-3">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4E6115]">
                          Já executam ({row.executors.length})
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {row.executors.length > 0 ? (
                            row.executors.map((name) => (
                              <span
                                key={name}
                                className="rounded-lg bg-[#F2F6DF] px-2 py-0.5 text-[11px] font-bold text-[#211F1C] ring-1 ring-[#211F1C]/15"
                              >
                                {name}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-[#8E8679]">Nenhum registrado</span>
                          )}
                        </div>
                      </div>

                      <div className="lg:col-span-4">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A5B14]">
                          Querem desenvolver ({row.learners.length})
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {row.learners.length > 0 ? (
                            row.learners.map((name) => (
                              <span
                                key={name}
                                className="rounded-lg bg-[#FDF6E9] px-2 py-0.5 text-[11px] font-bold text-[#211F1C] ring-1 ring-[#D49A4A]/40"
                              >
                                {name}
                              </span>
                            ))
                          ) : (
                            <span className="text-[11px] text-[#8E8679]">Nenhum registrado</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 3: DIRETÓRIO DE PESQUISADORES */}
      {subTab === 'pesquisadores' && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6B655B]">
                Diretório de pesquisadores ({visibleProfiles.length})
              </h2>
              {selectedAreaFilter && (
                <button
                  type="button"
                  onClick={() => setSelectedAreaFilter(null)}
                  className="rounded-full border border-[#7D3B23] bg-[#F6DFD5] px-2.5 py-0.5 text-[11px] font-bold text-[#7D3B23]"
                >
                  Filtro: {selectedAreaFilter} ×
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={expandAll}
              className="text-xs font-bold text-[#5C554C] underline hover:text-[#211F1C]"
            >
              {expandedIds.size === visibleProfiles.length ? 'Recolher fichas' : 'Expandir tudo'}
            </button>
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
                  <div className="flex items-start justify-between gap-3">
                    <div>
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
                        {[p.institution, p.academic_stage, q.weekly_hours]
                          .filter(Boolean)
                          .join(' · ') || 'Perfil em preenchimento'}
                      </div>
                    </div>
                  </div>

                  {/* E-mail Oficial de Publicações + ORCID */}
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-[#FAF7F1] px-3 py-2 text-xs ring-1 ring-[#E4DDD0]">
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#5A6D1F]" />
                    <span className="font-mono text-[11px] font-bold text-[#211F1C]">
                      {pubEmail || 'E-mail de publicações pendente'}
                    </span>
                    {pubEmail && (
                      <button
                        type="button"
                        onClick={() => copyWithFeedback(`mail-${p.user_id}`, pubEmail)}
                        className="ml-auto inline-flex items-center gap-1 rounded-lg border border-[#DCD3C4] bg-white px-2 py-0.5 text-[10px] font-bold text-[#211F1C] hover:border-[#211F1C]"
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
                      <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5C554C] ring-1 ring-[#E4DDD0]">
                        ORCID {q.orcid}
                      </span>
                    )}
                  </div>

                  {/* Áreas */}
                  <div className="mt-3.5 space-y-2">
                    {p.areas_of_interest.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="mr-1 text-[10px] font-extrabold uppercase text-[#4E6115]">
                          Prioriza:
                        </span>
                        {p.areas_of_interest.map((a) => (
                          <span
                            key={a}
                            className="rounded-full bg-[#F2F6DF] px-2 py-0.5 text-[11px] font-bold text-[#211F1C] ring-1 ring-[#211F1C]/15"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    )}

                    {p.disliked_areas.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="mr-1 text-[10px] font-extrabold uppercase text-[#7D3B23]">
                          Exclui:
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
                    <p className="mt-3 rounded-2xl bg-[#FDF6E9] px-3.5 py-2.5 text-xs leading-relaxed text-[#211F1C]">
                      <span className="font-extrabold">Proposta: </span>
                      {q.dream_topics}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => toggleExpand(p.user_id)}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#5C554C] hover:text-[#211F1C]"
                  >
                    <span>{isOpen ? 'Recolher ficha técnica' : 'Ver ficha técnica completa'}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>

                  {isOpen && (
                    <div className="mt-3 space-y-2.5 border-t border-[#EFE8DA] pt-3 text-xs text-[#211F1C]">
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
                          <span className="font-bold text-[#4E6115]">Delineamentos priorizados: </span>
                          {q.study_types_liked.join(', ')}
                        </div>
                      )}
                      {q.study_types_disliked.length > 0 && (
                        <div>
                          <span className="font-bold text-[#7D3B23]">Delineamentos evitados: </span>
                          {q.study_types_disliked.join(', ')}
                        </div>
                      )}
                      {q.skills_have.length > 0 && (
                        <div>
                          <span className="font-bold text-[#4E6115]">Já executa: </span>
                          {q.skills_have.join('; ')}
                        </div>
                      )}
                      {q.skills_want_to_learn.length > 0 && (
                        <div>
                          <span className="font-bold text-[#8A5B14]">Quer desenvolver: </span>
                          {q.skills_want_to_learn.join('; ')}
                        </div>
                      )}
                      {q.preferred_roles.length > 0 && (
                        <div>
                          <span className="font-bold text-[#6B655B]">Papéis CRediT: </span>
                          {q.preferred_roles.join(' · ')}
                        </div>
                      )}
                      {q.pace_preferences.length > 0 && (
                        <div>
                          <span className="font-bold text-[#6B655B]">Cadência: </span>
                          {q.pace_preferences.join(' · ')}
                        </div>
                      )}
                      {(q.available_resources.length > 0 || q.resources_note) && (
                        <div>
                          <span className="font-bold text-[#6B655B]">Recursos &amp; acessos: </span>
                          {[...q.available_resources, q.resources_note].filter(Boolean).join(' · ')}
                        </div>
                      )}
                      {(q.group_pet_peeves.length > 0 || q.pet_peeves_note) && (
                        <div>
                          <span className="font-bold text-[#7D3B23]">Governança crítica: </span>
                          {[...q.group_pet_peeves, q.pet_peeves_note].filter(Boolean).join(' · ')}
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
                          <span className="font-bold text-[#6B655B]">Projetos no radar: </span>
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
      )}

      {/* SUBTAB 4: ORGANOGRAMA & FLUXO CIENTÍFICO */}
      {subTab === 'organograma' && (
        <div className="space-y-6">
          {/* Organograma Hierárquico & Matricial */}
          <section className="space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6B655B]">
              Organograma Operacional — Cachaça Research Group
            </h2>

            {/* Nível 1: Coordenação */}
            <div className="mx-auto max-w-xl rounded-3xl border-2 border-[#211F1C] bg-[#FDF6E9] p-4 text-center shadow-[4px_4px_0px_#211F1C]">
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#5A6D1F]">
                Nível Estratégico
              </div>
              <div className="mt-1 font-display text-base font-extrabold text-[#211F1C]">
                {ORGANOGRAM_STRUCTURE.coordination.title}
              </div>
              <p className="mt-1 text-xs text-[#5C554C]">
                {ORGANOGRAM_STRUCTURE.coordination.responsibilities}
              </p>
            </div>

            {/* Connector */}
            <div className="mx-auto h-5 w-0.5 bg-[#211F1C]" />

            {/* Nível 2: Núcleos de Apoio Transversal */}
            <div className="grid gap-4 sm:grid-cols-2">
              {ORGANOGRAM_STRUCTURE.staffUnits.map((unit) => (
                <div
                  key={unit.title}
                  className="rounded-3xl border-2 border-[#211F1C] bg-white p-4 shadow-[4px_4px_0px_#211F1C]"
                >
                  <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#8A5B14]">
                    Núcleo Transversal
                  </div>
                  <div className="mt-1 font-display text-sm font-extrabold text-[#211F1C]">
                    {unit.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#5C554C]">
                    {unit.responsibilities}
                  </p>
                </div>
              ))}
            </div>

            {/* Nível 3: Papéis nas Células de Escrita (CRediT / ICMJE) */}
            <div className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[5px_5px_0px_#211F1C]">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-widest text-[#4E6115]">
                    Unidade Executora (3 a 5 pesquisadores por manuscrito)
                  </div>
                  <h3 className="font-display text-base font-extrabold text-[#211F1C]">
                    Células Temáticas de Escrita · Papéis CRediT / ICMJE
                  </h3>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {ORGANOGRAM_STRUCTURE.cellRoles.map((cr) => (
                  <div
                    key={cr.role}
                    className="flex flex-col justify-between rounded-2xl border border-[#DDD4C4] bg-[#FAF7F1] p-3.5"
                  >
                    <div>
                      <div className="font-display text-xs font-extrabold text-[#211F1C]">
                        {cr.role}
                      </div>
                      <div className="mt-1 font-mono text-[10px] font-bold text-[#5A6D1F]">
                        {cr.credit}
                      </div>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-[#5C554C]">{cr.duty}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Esteira em 6 Fases */}
          <section className="space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6B655B]">
              Esteira Padronizada de Produção (8 a 12 Semanas por Ciclo)
            </h2>

            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {PIPELINE_PHASES.map((ph) => (
                <div
                  key={ph.number}
                  className="flex flex-col justify-between rounded-3xl border-2 border-[#211F1C] bg-white p-4 shadow-[4px_4px_0px_#211F1C]"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#211F1C] bg-[#B7CC49] font-mono text-xs font-extrabold text-[#211F1C]">
                        0{ph.number}
                      </span>
                      <h3 className="font-display text-sm font-extrabold text-[#211F1C]">
                        {ph.title}
                      </h3>
                    </div>
                    <p className="mt-2.5 text-xs leading-relaxed text-[#4B453E]">
                      {ph.deliverable}
                    </p>
                  </div>
                  <div className="mt-3 border-t border-[#EFE8DA] pt-2 font-mono text-[10px] font-bold text-[#6B655B]">
                    {ph.tools}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
