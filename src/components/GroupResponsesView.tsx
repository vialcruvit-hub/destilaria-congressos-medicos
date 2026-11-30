import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  FileSpreadsheet,
  MessageCircle,
  Pencil,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import type { MemberProfile } from '../types/congresso';
import {
  TRAVEL_OPTIONS,
  computeProfileProgress,
  normalizeQuestionnaireData,
  normalizeWhatsAppDigits,
} from '../data/questionnaireOptions';

interface GroupResponsesViewProps {
  profiles: MemberProfile[];
  currentUserId: string;
  onEditMine: () => void;
}

export function GroupResponsesView({
  profiles,
  currentUserId,
  onEditMine,
}: GroupResponsesViewProps) {
  const [selectedAreaFilter, setSelectedAreaFilter] = useState<string | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const [copiedSummary, setCopiedSummary] = useState(false);

  const completedCount = useMemo(
    () => profiles.filter((p) => p.onboarding_completed).length,
    [profiles]
  );

  // Áreas: quem curte vs quem evita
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

  // Formatos de estudo: Curtem vs Evitam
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

  // Complementaridade de habilidades: quem já faz vs quem quer aprender
  const skillStats = useMemo(() => {
    const map = new Map<string, { have: string[]; want: string[] }>();
    for (const p of profiles) {
      const q = normalizeQuestionnaireData(p.questionnaire_data);
      for (const s of q.skills_have) {
        const cur = map.get(s) ?? { have: [], want: [] };
        cur.have.push(p.full_name);
        map.set(s, cur);
      }
      for (const s of q.skills_want_to_learn) {
        const cur = map.get(s) ?? { have: [], want: [] };
        cur.want.push(p.full_name);
        map.set(s, cur);
      }
    }
    return Array.from(map.entries())
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.have.length + b.want.length - (a.have.length + a.want.length));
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

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(profiles, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `destilaria-respostas-${profiles.length}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadCsv = () => {
    const escape = (v: string) => `"${(v || '').replace(/"/g, '""')}"`;
    const headers = [
      'Nome',
      'Instituicao',
      'WhatsApp',
      'Fase',
      'Horas_Semana',
      'Experiencia',
      'Intencoes',
      'Areas_Curte',
      'Areas_Evita',
      'Formatos_Curte',
      'Formatos_Evita',
      'Habilidades_Sabe',
      'Habilidades_Aprender',
      'Papeis',
      'Recursos',
      'Obs_Recursos',
      'Desanima',
      'Ideias_Temas',
      'Radar_Projetos',
      'Visao_Grupo',
    ];
    const rows = profiles.map((p) => {
      const q = normalizeQuestionnaireData(p.questionnaire_data);
      return [
        p.full_name,
        p.institution || '',
        p.whatsapp || '',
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
    a.download = `destilaria-respostas-${profiles.length}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyWhatsAppSummary = async () => {
    const topAreas = areaStats
      .filter((a) => a.likedBy.length > 0)
      .slice(0, 6)
      .map((a) => `• ${a.name}: ${a.likedBy.length} curtem (${a.likedBy.join(', ')})`)
      .join('\n');

    const membersBlock = profiles
      .map((p) => {
        const q = normalizeQuestionnaireData(p.questionnaire_data);
        const curte = p.areas_of_interest.length ? p.areas_of_interest.join(', ') : 'a preencher';
        const horas = q.weekly_hours || 'a definir';
        return `- *${p.full_name}* (${p.institution || 's/ inst.'}) · ${horas}\n  Curte: ${curte}${
          q.dream_topics ? `\n  Ideia: "${q.dream_topics}"` : ''
        }`;
      })
      .join('\n');

    const text = [
      `*Destilaria Research Group — Resumo (${completedCount}/${profiles.length} completos)*`,
      '',
      '*Áreas com mais gente querendo escrever:*',
      topAreas || 'Ainda sem respostas',
      '',
      '*Quem respondeu:*',
      membersBlock,
    ].join('\n');

    await navigator.clipboard.writeText(text);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Header aberto no canvas */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
            Respostas dos amigos ({profiles.length})
          </h1>
          <p className="mt-1 text-sm text-[#5C554C]">
            {completedCount} de {profiles.length} preencheram até o fim · use o mapa abaixo para
            cruzar o que cada um curte, evita e pode contribuir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onEditMine}
            className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#211F1C] bg-[#B7CC49] px-3.5 py-2 text-xs font-extrabold text-[#211F1C] shadow-[3px_3px_0px_#211F1C] hover:bg-[#A8BE38]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Editar meu formulário</span>
          </button>

          <button
            type="button"
            onClick={handleCopyWhatsAppSummary}
            className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#211F1C] bg-white px-3 py-2 text-xs font-bold text-[#211F1C] hover:bg-[#F2F6DF]"
          >
            {copiedSummary ? (
              <Check className="h-3.5 w-3.5 text-[#4E6115]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copiedSummary ? 'Copiado!' : 'Resumo WhatsApp'}</span>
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

      {/* Mapa de Áreas: Curtem vs Evitam */}
      {areaStats.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6B655B]">
              Mapa de Áreas — clique para filtrar amigos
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
                  onClick={() => setSelectedAreaFilter(active ? null : a.name)}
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
                      title={`Curtem: ${a.likedBy.join(', ')}`}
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

      {/* Formatos + Habilidades lado a lado */}
      {(studyTypeStats.length > 0 || skillStats.length > 0) && (
        <section className="grid gap-4 lg:grid-cols-2">
          {studyTypeStats.length > 0 && (
            <div className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]">
              <h2 className="font-display text-sm font-extrabold text-[#211F1C]">
                Formatos que o grupo curte vs. evita
              </h2>
              <div className="mt-3 divide-y divide-[#EFE8DA]">
                {studyTypeStats.map((st) => (
                  <div
                    key={st.name}
                    className="flex items-center justify-between gap-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-[#211F1C]">{st.name}</span>
                    <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                      {st.liked.length > 0 && (
                        <span
                          className="rounded-full bg-[#F2F6DF] px-2 py-0.5 font-bold text-[#4E6115]"
                          title={`Curtem: ${st.liked.join(', ')}`}
                        >
                          +{st.liked.length} curtem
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

          {skillStats.length > 0 && (
            <div className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]">
              <h2 className="font-display text-sm font-extrabold text-[#211F1C]">
                Quem já faz vs. Quem quer aprender
              </h2>
              <div className="mt-3 divide-y divide-[#EFE8DA]">
                {skillStats.map((sk) => (
                  <div
                    key={sk.name}
                    className="flex flex-col gap-1 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="font-semibold text-[#211F1C]">{sk.name}</span>
                    <div className="flex shrink-0 items-center gap-1.5 tabular-nums">
                      {sk.have.length > 0 && (
                        <span
                          className="rounded-full bg-[#F2F6DF] px-2 py-0.5 font-bold text-[#4E6115]"
                          title={`Já fazem: ${sk.have.join(', ')}`}
                        >
                          {sk.have.length} sabem
                        </span>
                      )}
                      {sk.want.length > 0 && (
                        <span
                          className="rounded-full bg-[#FDF6E9] px-2 py-0.5 font-bold text-[#8A5B14]"
                          title={`Querem aprender: ${sk.want.join(', ')}`}
                        >
                          {sk.want.length} querem
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Cards individuais de cada amigo */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6B655B]">
            Fichas individuais ({visibleProfiles.length})
          </h2>
          <button
            type="button"
            onClick={expandAll}
            className="text-xs font-bold text-[#5C554C] underline hover:text-[#211F1C]"
          >
            {expandedIds.size === visibleProfiles.length ? 'Recolher detalhes' : 'Expandir tudo'}
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {visibleProfiles.map((p) => {
            const q = normalizeQuestionnaireData(p.questionnaire_data);
            const prog = computeProfileProgress(p);
            const isOpen = expandedIds.has(p.user_id);
            const waDigits = normalizeWhatsAppDigits(p.whatsapp);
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
                        .join(' · ') || 'Perfil ainda em preenchimento'}
                    </div>
                  </div>

                  {waDigits && (
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-[#211F1C] bg-[#F2F6DF] px-2.5 py-1.5 text-[11px] font-extrabold text-[#211F1C] hover:bg-[#E4EEB8]"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>

                {/* Curte & Evita resumo */}
                <div className="mt-4 space-y-2">
                  {p.areas_of_interest.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="mr-1 text-[10px] font-extrabold uppercase text-[#4E6115]">
                        Curte:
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

                {/* Destaque aberto rápido */}
                {q.dream_topics.trim() && (
                  <p className="mt-3 rounded-2xl bg-[#FAF7F1] px-3.5 py-2.5 text-xs leading-relaxed text-[#211F1C]">
                    <span className="font-extrabold">Ideias: </span>
                    {q.dream_topics}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => toggleExpand(p.user_id)}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-[#5C554C] hover:text-[#211F1C]"
                >
                  <span>{isOpen ? 'Ocultar ficha completa' : 'Ver ficha completa'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {isOpen && (
                  <div className="mt-3 space-y-2.5 border-t border-[#EFE8DA] pt-3 text-xs text-[#211F1C]">
                    {q.intentions.length > 0 && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Intenções: </span>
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
                        <span className="font-bold text-[#4E6115]">Formatos que curte: </span>
                        {q.study_types_liked.join(', ')}
                      </div>
                    )}
                    {q.study_types_disliked.length > 0 && (
                      <div>
                        <span className="font-bold text-[#7D3B23]">Formatos que evita: </span>
                        {q.study_types_disliked.join(', ')}
                      </div>
                    )}
                    {q.skills_have.length > 0 && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Já faz: </span>
                        {q.skills_have.join(', ')}
                      </div>
                    )}
                    {q.skills_want_to_learn.length > 0 && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Quer aprender: </span>
                        {q.skills_want_to_learn.join(', ')}
                      </div>
                    )}
                    {q.preferred_roles.length > 0 && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Papéis no grupo: </span>
                        {q.preferred_roles.join(', ')}
                      </div>
                    )}
                    {q.pace_preferences.length > 0 && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Ritmo: </span>
                        {q.pace_preferences.join(' · ')}
                      </div>
                    )}
                    {(q.available_resources.length > 0 || q.resources_note) && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Possibilidades/Recursos: </span>
                        {[...q.available_resources, q.resources_note].filter(Boolean).join(' · ')}
                      </div>
                    )}
                    {(q.group_pet_peeves.length > 0 || q.pet_peeves_note) && (
                      <div>
                        <span className="font-bold text-[#7D3B23]">O que desanima: </span>
                        {[...q.group_pet_peeves, q.pet_peeves_note].filter(Boolean).join(' · ')}
                      </div>
                    )}
                    {travelLabel && (
                      <div>
                        <span className="font-bold text-[#6B655B]">Congressos/Viagem: </span>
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
                        <span className="font-bold text-[#6B655B]">Grupo ideal / avisos: </span>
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
