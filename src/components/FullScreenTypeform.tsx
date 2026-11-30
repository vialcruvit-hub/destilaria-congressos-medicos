import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ExternalLink,
  Mail,
  Pencil,
  Plus,
  Rss,
  Search,
  ThumbsDown,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import type { Congresso, MemberProfile, QuestionnaireData } from '../types/congresso';
import {
  ACADEMIC_STAGES,
  EXPERIENCE_LEVELS,
  EXTRA_THEMES,
  INTENTIONS_OPTIONS,
  MODALIDADES_OPTIONS,
  PACE_OPTIONS,
  PET_PEEVES_OPTIONS,
  PIPELINE_COMPETENCY_GROUPS,
  PREFERRED_ROLES_OPTIONS,
  RESOURCES_OPTIONS,
  SCOPES_OPTIONS,
  STUDY_TYPES_OPTIONS,
  TRAVEL_OPTIONS,
  WEEKLY_HOURS_OPTIONS,
  YEARS_OPTIONS,
  isInstitutionalEmailHint,
  normalizeQuestionnaireData,
} from '../data/questionnaireOptions';
import { buildGoogleSearchUrl, formatDateRange } from '../lib/formatters';

export type AutosaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface FullScreenTypeformProps {
  userId: string;
  userEmail: string;
  profile: MemberProfile | null;
  congressos: Congresso[];
  availableThemes: { name: string; count: number }[];
  selectedCongressSlugs: string[];
  onAutoSave: (
    draft: Omit<MemberProfile, 'role' | 'created_at' | 'updated_at'>,
    chosenCongressSlugs?: string[]
  ) => Promise<{ ok: boolean; error?: string | null }>;
  onSaveStatusChange?: (status: AutosaveStatus) => void;
  onNavigateFeed: () => void;
  onNavigateResponses: () => void;
  onNavigateCongresses: () => void;
}

const STEP_META = [
  { id: 'welcome', short: 'Identificação', eyebrow: 'Identificação & Publicação' },
  { id: 'intentions', short: 'Objetivos', eyebrow: 'Objetivos Científicos' },
  { id: 'liked_areas', short: 'Áreas de interesse', eyebrow: 'Afinidade Temática' },
  { id: 'disliked_areas', short: 'Áreas a evitar', eyebrow: 'Exclusões Declaradas' },
  { id: 'study_types', short: 'Delineamentos', eyebrow: 'Preferência Metodológica' },
  { id: 'experience', short: 'Experiência', eyebrow: 'Histórico em Pesquisa' },
  { id: 'skills', short: 'Competências', eyebrow: 'Matriz por Fase do Artigo' },
  { id: 'roles', short: 'Papéis CRediT', eyebrow: 'Função na Célula' },
  { id: 'time_pace', short: 'Tempo & ritmo', eyebrow: 'Disponibilidade Semanal' },
  { id: 'resources', short: 'Recursos', eyebrow: 'Infraestrutura & Acessos' },
  { id: 'pet_peeves', short: 'Governança', eyebrow: 'Combinados de Trabalho' },
  { id: 'congresses', short: 'Congressos', eyebrow: 'Submissões & Eventos' },
  { id: 'open_ideas', short: 'Propostas', eyebrow: 'Linhas e Perguntas Abertas' },
  { id: 'summary', short: 'Síntese', eyebrow: 'Registro Consolidado' },
] as const;

const TOTAL_STEPS = STEP_META.length;

export function FullScreenTypeform({
  userId,
  userEmail,
  profile,
  congressos,
  availableThemes,
  selectedCongressSlugs,
  onAutoSave,
  onSaveStatusChange,
  onNavigateFeed,
  onNavigateResponses,
  onNavigateCongresses,
}: FullScreenTypeformProps) {
  const clampStep = (raw?: number) =>
    Math.max(0, Math.min(TOTAL_STEPS - 1, typeof raw === 'number' ? raw : 0));

  const [step, setStep] = useState<number>(() => clampStep(profile?.onboarding_step));
  const [direction, setDirection] = useState<number>(1);
  const [stepMenuOpen, setStepMenuOpen] = useState(false);

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [institution, setInstitution] = useState(profile?.institution || '');
  const [publicationEmail, setPublicationEmail] = useState(profile?.publication_email || '');
  const [editingIdentity, setEditingIdentity] = useState(!profile?.full_name);
  const [academicStage, setAcademicStage] = useState(profile?.academic_stage || '');

  const [likedAreas, setLikedAreas] = useState<string[]>(profile?.areas_of_interest || []);
  const [dislikedAreas, setDislikedAreas] = useState<string[]>(profile?.disliked_areas || []);
  const [likedSearch, setLikedSearch] = useState('');
  const [dislikedSearch, setDislikedSearch] = useState('');
  const [customLiked, setCustomLiked] = useState('');
  const [customDisliked, setCustomDisliked] = useState('');

  const [modalities, setModalities] = useState<string[]>(
    profile?.preferred_modalities?.length ? profile.preferred_modalities : []
  );
  const [scopes, setScopes] = useState<string[]>(
    profile?.preferred_scopes?.length ? profile.preferred_scopes : []
  );
  const [years, setYears] = useState<string[]>(
    profile?.preferred_years?.length ? profile.preferred_years : ['2027']
  );

  const [q, setQ] = useState<QuestionnaireData>(() =>
    normalizeQuestionnaireData(profile?.questionnaire_data)
  );
  const [chosenSlugs, setChosenSlugs] = useState<string[]>(selectedCongressSlugs);
  const [showCongressSuggestions, setShowCongressSuggestions] = useState(false);
  const [completed, setCompleted] = useState<boolean>(Boolean(profile?.onboarding_completed));

  const [saveState, setSaveState] = useState<AutosaveStatus>('idle');
  const saveTimerRef = useRef<number | null>(null);
  const saveSeqRef = useRef(0);
  const hydratedProfileRef = useRef<string | null>(profile ? profile.user_id : null);

  const updateSaveStatus = useCallback(
    (s: AutosaveStatus) => {
      setSaveState(s);
      onSaveStatusChange?.(s);
    },
    [onSaveStatusChange]
  );

  useEffect(() => {
    if (profile && hydratedProfileRef.current !== profile.user_id) {
      hydratedProfileRef.current = profile.user_id;
      setStep(clampStep(profile.onboarding_step));
      setFullName(profile.full_name || '');
      setInstitution(profile.institution || '');
      setPublicationEmail(profile.publication_email || '');
      setEditingIdentity(!profile.full_name);
      setAcademicStage(profile.academic_stage || '');
      setLikedAreas(profile.areas_of_interest || []);
      setDislikedAreas(profile.disliked_areas || []);
      setModalities(profile.preferred_modalities || []);
      setScopes(profile.preferred_scopes || []);
      setYears(profile.preferred_years?.length ? profile.preferred_years : ['2027']);
      setQ(normalizeQuestionnaireData(profile.questionnaire_data));
      setCompleted(Boolean(profile.onboarding_completed));
    }
  }, [profile]);

  const draftRef = useRef({
    fullName,
    institution,
    publicationEmail,
    academicStage,
    likedAreas,
    dislikedAreas,
    modalities,
    scopes,
    years,
    q,
    chosenSlugs,
    step,
    completed,
  });

  draftRef.current = {
    fullName,
    institution,
    publicationEmail,
    academicStage,
    likedAreas,
    dislikedAreas,
    modalities,
    scopes,
    years,
    q,
    chosenSlugs,
    step,
    completed,
  };

  const buildPayload = useCallback(
    (overrides?: Partial<typeof draftRef.current>) => {
      const cur = { ...draftRef.current, ...overrides };
      const notesCombined = [
        cur.q.dream_topics.trim(),
        cur.q.radar_projects.trim(),
        cur.q.ideal_group_vision.trim(),
      ]
        .filter(Boolean)
        .join(' | ');

      const payload: Omit<MemberProfile, 'role' | 'created_at' | 'updated_at'> = {
        user_id: userId,
        email: userEmail,
        publication_email: cur.publicationEmail.trim().toLowerCase() || null,
        full_name: cur.fullName.trim() || profile?.full_name || userEmail,
        academic_stage: cur.academicStage || null,
        institution: cur.institution.trim() || null,
        whatsapp: null,
        areas_of_interest: cur.likedAreas,
        disliked_areas: cur.dislikedAreas,
        preferred_modalities: cur.modalities,
        preferred_scopes: cur.scopes,
        preferred_years: cur.years,
        research_goals:
          cur.q.study_types_liked.length > 0 ? cur.q.study_types_liked : cur.q.intentions,
        questionnaire_data: cur.q,
        notes: notesCombined || null,
        onboarding_step: cur.step,
        onboarding_completed: cur.completed,
      };
      return { payload, slugs: cur.chosenSlugs };
    },
    [profile?.full_name, userEmail, userId]
  );

  const performSave = useCallback(
    async (overrides?: Partial<typeof draftRef.current>, includeSlugs = false) => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      const seq = ++saveSeqRef.current;
      updateSaveStatus('saving');
      const { payload, slugs } = buildPayload(overrides);
      const res = await onAutoSave(payload, includeSlugs ? slugs : undefined);
      if (seq === saveSeqRef.current) {
        updateSaveStatus(res.ok ? 'saved' : 'error');
      }
    },
    [buildPayload, onAutoSave, updateSaveStatus]
  );

  const scheduleSave = useCallback(
    (
      delayMs: number,
      overrides?: Partial<typeof draftRef.current>,
      includeSlugs = false
    ) => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
      updateSaveStatus('saving');
      saveTimerRef.current = window.setTimeout(() => {
        performSave(overrides, includeSlugs);
      }, delayMs);
    },
    [performSave, updateSaveStatus]
  );

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const updateQ = useCallback(
    (patch: Partial<QuestionnaireData>, immediate = true) => {
      setQ((prev) => {
        const nextQ = { ...prev, ...patch };
        scheduleSave(immediate ? 120 : 450, { q: nextQ });
        return nextQ;
      });
    },
    [scheduleSave]
  );

  const goToStep = useCallback(
    (nextStep: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_STEPS - 1, nextStep));
      setDirection(clamped >= step ? 1 : -1);
      setStep(clamped);
      setStepMenuOpen(false);
      const isFinishing = clamped === TOTAL_STEPS - 1;
      if (isFinishing && !draftRef.current.completed) {
        setCompleted(true);
      }
      performSave({
        step: clamped,
        completed: isFinishing ? true : draftRef.current.completed,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [performSave, step]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select';

      if (!isTyping && (step === 5 || step === 8)) {
        const k = e.key.toUpperCase();
        if (step === 5) {
          const hit = EXPERIENCE_LEVELS.find((lvl) => lvl.key === k);
          if (hit) {
            e.preventDefault();
            updateQ({ experience_level: hit.id }, true);
          }
        } else if (step === 8) {
          const hit = WEEKLY_HOURS_OPTIONS.find((h) => h.key === k);
          if (hit) {
            e.preventDefault();
            updateQ({ weekly_hours: hit.id }, true);
          }
        }
      }

      if (e.key === 'Enter' && !e.shiftKey && !isTyping && step < TOTAL_STEPS - 1) {
        e.preventDefault();
        goToStep(step + 1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToStep, step, updateQ]);

  const allThemeNames = useMemo(() => {
    const set = new Set<string>();
    for (const t of EXTRA_THEMES) set.add(t);
    for (const t of availableThemes) {
      if (t.name && t.name !== 'Não informado') set.add(t.name);
    }
    for (const a of likedAreas) set.add(a);
    for (const a of dislikedAreas) set.add(a);
    return Array.from(set);
  }, [availableThemes, likedAreas, dislikedAreas]);

  const filteredLikedOptions = useMemo(() => {
    const s = likedSearch.trim().toLowerCase();
    return allThemeNames.filter((name) => !s || name.toLowerCase().includes(s));
  }, [allThemeNames, likedSearch]);

  const filteredDislikedOptions = useMemo(() => {
    const s = dislikedSearch.trim().toLowerCase();
    return allThemeNames.filter(
      (name) => !likedAreas.includes(name) && (!s || name.toLowerCase().includes(s))
    );
  }, [allThemeNames, dislikedSearch, likedAreas]);

  const suggestedCongresses = useMemo(() => {
    return congressos
      .filter((c) => {
        if (likedAreas.length > 0) {
          const evThemes = c.temas.length > 0 ? c.temas : [c.tema_principal];
          if (!likedAreas.some((a) => evThemes.includes(a))) return false;
        }
        if (modalities.length > 0 && c.modalidade !== 'a_definir') {
          if (!modalities.includes(c.modalidade)) return false;
        }
        if (scopes.length === 1) {
          const isBrazil = c.pais === 'Brasil' || c.modalidade === 'online';
          if (scopes[0] === 'nacional' && !isBrazil) return false;
          if (scopes[0] === 'internacional' && c.pais === 'Brasil') return false;
        }
        if (years.length > 0 && c.data_inicio) {
          if (!years.includes(c.data_inicio.slice(0, 4))) return false;
        }
        return true;
      })
      .slice(0, 18);
  }, [congressos, likedAreas, modalities, scopes, years]);

  const toggleLikedArea = (area: string) => {
    const exists = likedAreas.includes(area);
    const nextLiked = exists ? likedAreas.filter((x) => x !== area) : [...likedAreas, area];
    const nextDisliked = exists ? dislikedAreas : dislikedAreas.filter((x) => x !== area);
    setLikedAreas(nextLiked);
    setDislikedAreas(nextDisliked);
    scheduleSave(120, { likedAreas: nextLiked, dislikedAreas: nextDisliked });
  };

  const toggleDislikedArea = (area: string) => {
    const exists = dislikedAreas.includes(area);
    const nextDisliked = exists
      ? dislikedAreas.filter((x) => x !== area)
      : [...dislikedAreas, area];
    const nextLiked = exists ? likedAreas : likedAreas.filter((x) => x !== area);
    setDislikedAreas(nextDisliked);
    setLikedAreas(nextLiked);
    scheduleSave(120, { likedAreas: nextLiked, dislikedAreas: nextDisliked });
  };

  const addCustomLiked = () => {
    const val = customLiked.trim();
    if (!val) return;
    if (!likedAreas.includes(val)) {
      const nextLiked = [...likedAreas, val];
      const nextDisliked = dislikedAreas.filter((x) => x !== val);
      setLikedAreas(nextLiked);
      setDislikedAreas(nextDisliked);
      scheduleSave(120, { likedAreas: nextLiked, dislikedAreas: nextDisliked });
    }
    setCustomLiked('');
  };

  const addCustomDisliked = () => {
    const val = customDisliked.trim();
    if (!val) return;
    if (!dislikedAreas.includes(val)) {
      const nextDisliked = [...dislikedAreas, val];
      const nextLiked = likedAreas.filter((x) => x !== val);
      setDislikedAreas(nextDisliked);
      setLikedAreas(nextLiked);
      scheduleSave(120, { likedAreas: nextLiked, dislikedAreas: nextDisliked });
    }
    setCustomDisliked('');
  };

  const toggleStudySentiment = (study: string, mode: 'like' | 'dislike') => {
    if (mode === 'like') {
      const has = q.study_types_liked.includes(study);
      updateQ({
        study_types_liked: has
          ? q.study_types_liked.filter((x) => x !== study)
          : [...q.study_types_liked, study],
        study_types_disliked: q.study_types_disliked.filter((x) => x !== study),
      });
    } else {
      const has = q.study_types_disliked.includes(study);
      updateQ({
        study_types_disliked: has
          ? q.study_types_disliked.filter((x) => x !== study)
          : [...q.study_types_disliked, study],
        study_types_liked: q.study_types_liked.filter((x) => x !== study),
      });
    }
  };

  const toggleSkillMode = (skill: string, mode: 'have' | 'want') => {
    if (mode === 'have') {
      const has = q.skills_have.includes(skill);
      updateQ({
        skills_have: has ? q.skills_have.filter((x) => x !== skill) : [...q.skills_have, skill],
        skills_want_to_learn: q.skills_want_to_learn.filter((x) => x !== skill),
      });
    } else {
      const has = q.skills_want_to_learn.includes(skill);
      updateQ({
        skills_want_to_learn: has
          ? q.skills_want_to_learn.filter((x) => x !== skill)
          : [...q.skills_want_to_learn, skill],
        skills_have: q.skills_have.filter((x) => x !== skill),
      });
    }
  };

  const toggleMultiQ = (
    key:
      | 'intentions'
      | 'preferred_roles'
      | 'pace_preferences'
      | 'available_resources'
      | 'group_pet_peeves',
    value: string
  ) => {
    const list = q[key];
    const next = list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
    updateQ({ [key]: next } as Partial<QuestionnaireData>, true);
  };

  const toggleCongressSlug = (slug: string) => {
    const next = chosenSlugs.includes(slug)
      ? chosenSlugs.filter((x) => x !== slug)
      : [...chosenSlugs, slug];
    setChosenSlugs(next);
    scheduleSave(150, { chosenSlugs: next }, true);
  };

  const firstName = (fullName || profile?.full_name || 'pesquisador(a)').trim().split(/\s+/)[0];
  const progressPct = ((step + 1) / TOTAL_STEPS) * 100;
  const institutionalHint = isInstitutionalEmailHint(publicationEmail);

  return (
    <div className="flex min-h-[calc(100vh-72px)] flex-col">
      {/* Slim razor-thin progress line + live save indicator */}
      <div className="w-full bg-[#EAE2D3]">
        <motion.div
          className="h-1 bg-[#B7CC49]"
          initial={false}
          animate={{ width: `${progressPct}%` }}
          transition={{ type: 'spring', stiffness: 220, damping: 28 }}
        />
      </div>

      {/* Main Centered Typeform Canvas */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 py-9 sm:px-8 sm:py-12">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.section
            key={step}
            custom={direction}
            initial={{ opacity: 0, y: direction * 22 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: direction * -22 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="w-full space-y-6"
          >
            <div className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider text-[#5A6D1F]">
              <div className="flex items-center gap-2.5">
                <span className="tabular-nums text-[#211F1C]">
                  {String(step + 1).padStart(2, '0')} / {String(TOTAL_STEPS).padStart(2, '0')}
                </span>
                <span className="h-1 w-1 rounded-full bg-[#211F1C]/40" />
                <span>{STEP_META[step].eyebrow}</span>
              </div>

              {saveState !== 'idle' && (
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-bold normal-case ${
                    saveState === 'error'
                      ? 'text-[#7D3B23]'
                      : saveState === 'saved'
                        ? 'text-[#4E6115]'
                        : 'text-[#6B655B]'
                  }`}
                >
                  {saveState === 'saving' && 'Salvando...'}
                  {saveState === 'saved' && (
                    <>
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                      <span>Salvo</span>
                    </>
                  )}
                  {saveState === 'error' && 'Erro ao salvar'}
                </span>
              )}
            </div>

            {/* STEP 0: Identificação & E-mail Oficial de Publicações */}
            {step === 0 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#211F1C]">
                    Olá, {firstName}.
                  </h1>
                  <p className="mt-2.5 max-w-xl text-sm sm:text-base leading-relaxed text-[#5C554C]">
                    Este mapeamento técnico orienta a formação das células de escrita e a alocação
                    de competências do <strong>Cachaça Research Group</strong>. Cada resposta é
                    salva automaticamente.
                  </p>
                </div>

                {/* Dados nominais do convite */}
                <div className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B655B]">
                        Identificação do pesquisador
                      </div>
                      {!editingIdentity && (
                        <div className="mt-1.5 space-y-0.5 text-sm text-[#211F1C]">
                          <div className="font-display text-base font-extrabold">
                            {fullName || 'Nome não informado'}
                          </div>
                          <div className="text-[#5C554C]">
                            {institution || 'Clique em editar para informar instituição'}
                          </div>
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingIdentity((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-bold text-[#5C554C] hover:bg-[#FAF7F1] hover:text-[#211F1C]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{editingIdentity ? 'Concluir' : 'Editar'}</span>
                    </button>
                  </div>

                  {editingIdentity && (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#211F1C]">
                          Nome completo (como constará nos artigos)
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => {
                            const v = e.target.value;
                            setFullName(v);
                            scheduleSave(450, { fullName: v });
                          }}
                          className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#211F1C]">
                          Instituição de vínculo
                        </label>
                        <input
                          type="text"
                          value={institution}
                          onChange={(e) => {
                            const v = e.target.value;
                            setInstitution(v);
                            scheduleSave(450, { institution: v });
                          }}
                          placeholder="Ex.: FMUSP, UNIFESP, UNICAMP..."
                          className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {/* E-mail Oficial de Publicações + ORCID */}
                  <div className="mt-4 grid gap-3.5 border-t border-[#EFE8DA] pt-4 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-extrabold text-[#211F1C]">
                        <Mail className="h-3.5 w-3.5 text-[#5A6D1F]" />
                        <span>E-mail oficial para publicações e submissões *</span>
                      </label>
                      <input
                        type="email"
                        value={publicationEmail}
                        onChange={(e) => {
                          const v = e.target.value;
                          setPublicationEmail(v);
                          scheduleSave(450, { publicationEmail: v });
                        }}
                        placeholder="ex.: seu.nome.med@gmail.com"
                        className="w-full rounded-xl border-2 border-[#211F1C]/40 bg-[#FAF7F1] px-3.5 py-2.5 text-sm font-medium text-[#211F1C] focus:border-[#211F1C] focus:bg-white focus:outline-none"
                      />
                      <p className="mt-1.5 text-[11px] leading-relaxed text-[#5C554C]">
                        Informe preferencialmente um <strong>e-mail pessoal não institucional</strong>{' '}
                        (ex.: Gmail) para agilidade nas notificações de coautoria, ScholarOne,
                        PROSPERO e entregas editoriais sem risco de expiração de vínculo.
                      </p>
                      {institutionalHint && (
                        <div className="mt-1.5 rounded-xl border border-[#D49A4A] bg-[#FDF6E9] px-3 py-1.5 text-[11px] font-semibold text-[#7A4F16]">
                          Domínio institucional detectado — recomendamos um e-mail pessoal contínuo
                          para maior agilidade nos envios e portais de revistas.
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#211F1C]">
                        ORCID iD (opcional)
                      </label>
                      <input
                        type="text"
                        value={q.orcid}
                        onChange={(e) => updateQ({ orcid: e.target.value }, false)}
                        placeholder="0000-0000-0000-0000"
                        className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2.5 font-mono text-xs text-[#211F1C] focus:border-[#211F1C] focus:bg-white focus:outline-none"
                      />
                      <p className="mt-1.5 text-[11px] text-[#6B655B]">
                        Identificador único exigido pela maioria dos periódicos indexados.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-sm font-bold text-[#211F1C]">
                    Estágio acadêmico / profissional atual
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ACADEMIC_STAGES.map((stage) => {
                      const active = academicStage === stage;
                      return (
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          key={stage}
                          type="button"
                          onClick={() => {
                            setAcademicStage(stage);
                            scheduleSave(120, { academicStage: stage });
                          }}
                          className={`rounded-2xl border-2 px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
                            active
                              ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[3px_3px_0px_#211F1C]'
                              : 'border-[#DDD4C4] bg-white text-[#3F3B35] hover:border-[#211F1C]'
                          }`}
                        >
                          {stage}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 1: Objectives / Intentions */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Quais são seus objetivos principais dentro do grupo?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Selecione todas as frentes alinhadas à sua meta científica para este ciclo.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {INTENTIONS_OPTIONS.map((opt) => {
                    const active = q.intentions.includes(opt.id);
                    return (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        key={opt.id}
                        type="button"
                        onClick={() => toggleMultiQ('intentions', opt.id)}
                        className={`flex items-start justify-between gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
                          active
                            ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[4px_4px_0px_#211F1C]'
                            : 'border-[#DDD4C4] bg-white text-[#211F1C] hover:border-[#211F1C]'
                        }`}
                      >
                        <div>
                          <div className="font-display text-sm font-extrabold">{opt.title}</div>
                          <div
                            className={`mt-1 text-xs leading-relaxed ${
                              active ? 'text-[#211F1C]/85' : 'text-[#6B655B]'
                            }`}
                          >
                            {opt.hint}
                          </div>
                        </div>
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            active
                              ? 'border-[#211F1C] bg-white text-[#211F1C]'
                              : 'border-[#CFC6B8] bg-[#FAF7F1]'
                          }`}
                        >
                          {active && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 2: Liked Areas */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Quais áreas e especialidades você tem interesse prioritário em pesquisar?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Selecione as temáticas em que deseja compor células de escrita ou adicione temas
                    específicos.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                    <input
                      type="text"
                      value={likedSearch}
                      onChange={(e) => setLikedSearch(e.target.value)}
                      placeholder="Buscar especialidade (ex.: Cardiologia, IA, Neurologia)..."
                      className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#211F1C] focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customLiked}
                      onChange={(e) => setCustomLiked(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomLiked();
                        }
                      }}
                      placeholder="Outro tema..."
                      className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white px-3.5 py-2.5 text-sm sm:w-44 focus:border-[#211F1C] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addCustomLiked}
                      className="inline-flex items-center gap-1 rounded-2xl border-2 border-[#211F1C] bg-[#F3D2A2] px-3.5 text-xs font-extrabold text-[#211F1C] hover:bg-[#EFC384]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>

                {likedAreas.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-bold text-[#4E6115]">
                      Selecionadas ({likedAreas.length}):
                    </span>
                    {likedAreas.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleLikedArea(a)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#211F1C] bg-[#B7CC49] px-2.5 py-0.5 text-[11px] font-bold text-[#211F1C]"
                      >
                        <span>{a}</span>
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex max-h-72 flex-wrap gap-2 overflow-y-auto py-1 pr-1">
                  {filteredLikedOptions.map((area) => {
                    const active = likedAreas.includes(area);
                    return (
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        key={area}
                        type="button"
                        onClick={() => toggleLikedArea(area)}
                        className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold transition-all ${
                          active
                            ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[2px_2px_0px_#211F1C]'
                            : 'border-[#DDD4C4] bg-white text-[#3F3B35] hover:border-[#211F1C]'
                        }`}
                      >
                        {active && <Check className="h-3 w-3 stroke-[3]" />}
                        <span>{area}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 3: Disliked Areas */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Quais áreas você prefere excluir das suas alocações?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Registrar restrições explícitas evita direcionamentos incompatíveis durante a
                    montagem das células de escrita.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                    <input
                      type="text"
                      value={dislikedSearch}
                      onChange={(e) => setDislikedSearch(e.target.value)}
                      placeholder="Filtrar áreas a evitar..."
                      className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#211F1C] focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customDisliked}
                      onChange={(e) => setCustomDisliked(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomDisliked();
                        }
                      }}
                      placeholder="Outro assunto a evitar..."
                      className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white px-3.5 py-2.5 text-sm sm:w-52 focus:border-[#211F1C] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addCustomDisliked}
                      className="inline-flex items-center gap-1 rounded-2xl border-2 border-[#211F1C] bg-[#F6DFD5] px-3.5 text-xs font-extrabold text-[#7D3B23] hover:bg-[#F0CFC0]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>

                {dislikedAreas.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-bold text-[#7D3B23]">
                      Exclusões ({dislikedAreas.length}):
                    </span>
                    {dislikedAreas.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleDislikedArea(a)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#7D3B23] bg-[#F6DFD5] px-2.5 py-0.5 text-[11px] font-bold text-[#7D3B23]"
                      >
                        <span>{a}</span>
                        <X className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex max-h-72 flex-wrap gap-2 overflow-y-auto py-1 pr-1">
                  {filteredDislikedOptions.map((area) => {
                    const active = dislikedAreas.includes(area);
                    return (
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        key={area}
                        type="button"
                        onClick={() => toggleDislikedArea(area)}
                        className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-xs font-bold transition-all ${
                          active
                            ? 'border-[#7D3B23] bg-[#F6DFD5] text-[#7D3B23] shadow-[2px_2px_0px_#7D3B23]'
                            : 'border-[#DDD4C4] bg-white text-[#3F3B35] hover:border-[#7D3B23]'
                        }`}
                      >
                        {active && <ThumbsDown className="h-3 w-3" />}
                        <span>{area}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 4: Study Types — Curto vs Não Curto */}
            {step === 4 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Quais delineamentos metodológicos você prioriza ou prefere evitar?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Marque <strong>Curto</strong> ou <strong>Não curto</strong> nos formatos em que
                    possui posição definida.
                  </p>
                </div>

                <div className="divide-y divide-[#E7DFD2] overflow-hidden rounded-3xl border-2 border-[#211F1C] bg-white shadow-[4px_4px_0px_#211F1C]">
                  {STUDY_TYPES_OPTIONS.map((item) => {
                    const liked = q.study_types_liked.includes(item.id);
                    const disliked = q.study_types_disliked.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="font-display text-sm font-bold text-[#211F1C]">
                            {item.id}
                          </div>
                          <div className="text-xs text-[#6B655B]">{item.hint}</div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <motion.button
                            whileTap={{ scale: 0.94 }}
                            type="button"
                            onClick={() => toggleStudySentiment(item.id, 'like')}
                            className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
                              liked
                                ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[2px_2px_0px_#211F1C]'
                                : 'border-[#E4DDD0] bg-[#FAF7F1] text-[#5C554C] hover:border-[#211F1C]'
                            }`}
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                            <span>Curto</span>
                          </motion.button>

                          <motion.button
                            whileTap={{ scale: 0.94 }}
                            type="button"
                            onClick={() => toggleStudySentiment(item.id, 'dislike')}
                            className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition-all ${
                              disliked
                                ? 'border-[#7D3B23] bg-[#F6DFD5] text-[#7D3B23] shadow-[2px_2px_0px_#7D3B23]'
                                : 'border-[#E4DDD0] bg-[#FAF7F1] text-[#5C554C] hover:border-[#7D3B23]'
                            }`}
                          >
                            <ThumbsDown className="h-3.5 w-3.5" />
                            <span>Não curto</span>
                          </motion.button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 5: Experience Level */}
            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Qual seu nível atual de experiência em produção científica?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Permite balancear pesquisadores experientes e membros em capacitação na mesma
                    célula.
                  </p>
                </div>

                <div className="space-y-2.5">
                  {EXPERIENCE_LEVELS.map((lvl) => {
                    const active = q.experience_level === lvl.id;
                    return (
                      <motion.button
                        whileTap={{ scale: 0.99 }}
                        key={lvl.id}
                        type="button"
                        onClick={() => updateQ({ experience_level: lvl.id }, true)}
                        className={`flex w-full items-center gap-3.5 rounded-2xl border-2 p-3.5 text-left transition-all ${
                          active
                            ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[4px_4px_0px_#211F1C]'
                            : 'border-[#DDD4C4] bg-white text-[#211F1C] hover:border-[#211F1C]'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 font-mono text-xs font-extrabold ${
                            active
                              ? 'border-[#211F1C] bg-white text-[#211F1C]'
                              : 'border-[#DDD4C4] bg-[#FAF7F1] text-[#5C554C]'
                          }`}
                        >
                          {lvl.key}
                        </span>
                        <div className="flex-1">
                          <div className="font-display text-sm font-extrabold">{lvl.title}</div>
                          <div
                            className={`text-xs ${active ? 'text-[#211F1C]/85' : 'text-[#6B655B]'}`}
                          >
                            {lvl.hint}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                    Síntese de publicações, submissões ou projetos anteriores (opcional)
                  </label>
                  <input
                    type="text"
                    value={q.past_experience_note}
                    onChange={(e) => updateQ({ past_experience_note: e.target.value }, false)}
                    placeholder="Ex.: Coautoria em revisão narrativa e apresentação em congresso nacional..."
                    className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white px-4 py-2.5 text-sm focus:border-[#211F1C] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* STEP 6: 6-Phase Competency Matrix — Já executo vs Quero desenvolver */}
            {step === 6 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Competências por fase do manuscrito: o que já executa e o que quer desenvolver?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Estruturado nas 6 fases reais da esteira científica para identificar cobertura
                    técnica, pares de mentoria e eventuais gargalos do grupo.
                  </p>
                </div>

                <div className="space-y-4">
                  {PIPELINE_COMPETENCY_GROUPS.map((group) => (
                    <div
                      key={group.phaseNumber}
                      className="overflow-hidden rounded-3xl border-2 border-[#211F1C] bg-white shadow-[4px_4px_0px_#211F1C]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFD2] bg-[#FDF6E9] px-4 py-2.5">
                        <span className="font-display text-xs font-extrabold text-[#211F1C]">
                          {group.phaseTitle}
                        </span>
                        <span className="font-mono text-[10px] font-bold text-[#6B655B]">
                          {group.standardRef}
                        </span>
                      </div>

                      <div className="divide-y divide-[#EFE8DA]">
                        {group.skills.map((skill) => {
                          const has = q.skills_have.includes(skill);
                          const wants = q.skills_want_to_learn.includes(skill);
                          return (
                            <div
                              key={skill}
                              className="flex flex-col justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center"
                            >
                              <span className="text-xs sm:text-sm font-semibold text-[#211F1C]">
                                {skill}
                              </span>
                              <div className="flex shrink-0 items-center gap-2">
                                <motion.button
                                  whileTap={{ scale: 0.94 }}
                                  type="button"
                                  onClick={() => toggleSkillMode(skill, 'have')}
                                  className={`rounded-xl border-2 px-3 py-1 text-xs font-extrabold transition-all ${
                                    has
                                      ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[2px_2px_0px_#211F1C]'
                                      : 'border-[#E4DDD0] bg-[#FAF7F1] text-[#5C554C] hover:border-[#211F1C]'
                                  }`}
                                >
                                  Já executo
                                </motion.button>
                                <motion.button
                                  whileTap={{ scale: 0.94 }}
                                  type="button"
                                  onClick={() => toggleSkillMode(skill, 'want')}
                                  className={`rounded-xl border-2 px-3 py-1 text-xs font-extrabold transition-all ${
                                    wants
                                      ? 'border-[#211F1C] bg-[#F3D2A2] text-[#211F1C] shadow-[2px_2px_0px_#211F1C]'
                                      : 'border-[#E4DDD0] bg-[#FAF7F1] text-[#5C554C] hover:border-[#211F1C]'
                                  }`}
                                >
                                  Quero desenvolver
                                </motion.button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 7: Preferred Cell Roles (CRediT) */}
            {step === 7 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Em uma célula de 3 a 5 pesquisadores, quais papéis CRediT você prefere
                    assumir?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Selecione as funções em que entrega maior contribuição intelectual e operacional.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {PREFERRED_ROLES_OPTIONS.map((roleOpt) => {
                    const active = q.preferred_roles.includes(roleOpt);
                    return (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        key={roleOpt}
                        type="button"
                        onClick={() => toggleMultiQ('preferred_roles', roleOpt)}
                        className={`inline-flex items-center gap-2 rounded-2xl border-2 px-4 py-2.5 text-left text-xs sm:text-sm font-bold transition-all ${
                          active
                            ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[3px_3px_0px_#211F1C]'
                            : 'border-[#DDD4C4] bg-white text-[#211F1C] hover:border-[#211F1C]'
                        }`}
                      >
                        {active && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                        <span>{roleOpt}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 8: Weekly Hours & Pace */}
            {step === 8 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Qual sua disponibilidade semanal realista para projetos científicos?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Dimensionar prazos à rotina clínica/acadêmica garante previsibilidade nas
                    entregas.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {WEEKLY_HOURS_OPTIONS.map((opt) => {
                    const active = q.weekly_hours === opt.id;
                    return (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        key={opt.id}
                        type="button"
                        onClick={() => updateQ({ weekly_hours: opt.id }, true)}
                        className={`flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition-all ${
                          active
                            ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[3px_3px_0px_#211F1C]'
                            : 'border-[#DDD4C4] bg-white text-[#211F1C] hover:border-[#211F1C]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 font-mono text-[11px] font-extrabold ${
                            active
                              ? 'border-[#211F1C] bg-white text-[#211F1C]'
                              : 'border-[#DDD4C4] bg-[#FAF7F1] text-[#5C554C]'
                          }`}
                        >
                          {opt.key}
                        </span>
                        <div>
                          <div className="font-display text-sm font-extrabold">{opt.id}</div>
                          <div
                            className={`mt-0.5 text-xs ${
                              active ? 'text-[#211F1C]/85' : 'text-[#6B655B]'
                            }`}
                          >
                            {opt.hint}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#6B655B]">
                    Cadência e dinâmica de trabalho preferidas
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PACE_OPTIONS.map((p) => {
                      const active = q.pace_preferences.includes(p);
                      return (
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          key={p}
                          type="button"
                          onClick={() => toggleMultiQ('pace_preferences', p)}
                          className={`rounded-full border-2 px-3.5 py-1.5 text-xs font-bold transition-all ${
                            active
                              ? 'border-[#211F1C] bg-[#F3D2A2] text-[#211F1C] shadow-[2px_2px_0px_#211F1C]'
                              : 'border-[#DDD4C4] bg-white text-[#3F3B35] hover:border-[#211F1C]'
                          }`}
                        >
                          {p}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 9: Resources & Possibilities */}
            {step === 9 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Quais recursos, acessos ou possibilidades você possui atualmente?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Casuísticas hospitalares, orientadores docentes ou bases assinadas ampliam a
                    capacidade de execução do grupo.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {RESOURCES_OPTIONS.map((resOpt) => {
                    const active = q.available_resources.includes(resOpt);
                    return (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        key={resOpt}
                        type="button"
                        onClick={() => toggleMultiQ('available_resources', resOpt)}
                        className={`flex items-start gap-2.5 rounded-2xl border-2 p-3.5 text-left text-xs sm:text-sm font-bold transition-all ${
                          active
                            ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[3px_3px_0px_#211F1C]'
                            : 'border-[#DDD4C4] bg-white text-[#211F1C] hover:border-[#211F1C]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border-2 ${
                            active
                              ? 'border-[#211F1C] bg-white text-[#211F1C]'
                              : 'border-[#CFC6B8] bg-[#FAF7F1]'
                          }`}
                        >
                          {active && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <span>{resOpt}</span>
                      </motion.button>
                    );
                  })}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                    Detalhamento de preceptores, serviços, bases de dados ou ligas (opcional)
                  </label>
                  <textarea
                    rows={3}
                    value={q.resources_note}
                    onChange={(e) => updateQ({ resources_note: e.target.value }, false)}
                    placeholder="Ex.: Acesso institucional ao Embase/Web of Science e contato com preceptor de terapia intensiva..."
                    className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white p-3.5 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* STEP 10: Governance / Pet Peeves */}
            {step === 10 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Quais falhas operacionais você considera críticas para evitar no grupo?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Define os acordos de governança e critérios de permanência em cada célula.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {PET_PEEVES_OPTIONS.map((item) => {
                    const active = q.group_pet_peeves.includes(item);
                    return (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        key={item}
                        type="button"
                        onClick={() => toggleMultiQ('group_pet_peeves', item)}
                        className={`rounded-2xl border-2 px-4 py-2 text-left text-xs sm:text-sm font-bold transition-all ${
                          active
                            ? 'border-[#7D3B23] bg-[#F6DFD5] text-[#7D3B23] shadow-[3px_3px_0px_#7D3B23]'
                            : 'border-[#DDD4C4] bg-white text-[#3F3B35] hover:border-[#7D3B23]'
                        }`}
                      >
                        {item}
                      </motion.button>
                    );
                  })}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                    Observações sobre combinados de autoria ou fluxo (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={q.pet_peeves_note}
                    onChange={(e) => updateQ({ pet_peeves_note: e.target.value }, false)}
                    placeholder="Ex.: Pactuar critérios ICMJE e ordem preliminar de autoria antes da fase de extração..."
                    className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white p-3.5 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* STEP 11: Congress & Travel Preferences */}
            {step === 11 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Estratégia para congressos médicos e apresentações
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Orienta a priorização de eventos para submissão de resumos e apresentação oral.
                  </p>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {TRAVEL_OPTIONS.map((opt) => {
                    const active = q.travel_disposition === opt.id;
                    return (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        key={opt.id}
                        type="button"
                        onClick={() => updateQ({ travel_disposition: opt.id }, true)}
                        className={`rounded-2xl border-2 p-3.5 text-left text-xs sm:text-sm font-bold transition-all ${
                          active
                            ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[3px_3px_0px_#211F1C]'
                            : 'border-[#DDD4C4] bg-white text-[#211F1C] hover:border-[#211F1C]'
                        }`}
                      >
                        {opt.label}
                      </motion.button>
                    );
                  })}
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <div className="mb-2 text-xs font-bold text-[#6B655B]">Modalidade</div>
                    <div className="flex flex-wrap gap-1.5">
                      {MODALIDADES_OPTIONS.map((m) => {
                        const active = modalities.includes(m.id);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? modalities.filter((x) => x !== m.id)
                                : [...modalities, m.id];
                              setModalities(next);
                              scheduleSave(120, { modalities: next });
                            }}
                            className={`rounded-full border-2 px-3 py-1 text-xs font-bold ${
                              active
                                ? 'border-[#211F1C] bg-[#F3D2A2] text-[#211F1C]'
                                : 'border-[#DDD4C4] bg-white text-[#5C554C]'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 text-xs font-bold text-[#6B655B]">Abrangência</div>
                    <div className="flex flex-wrap gap-1.5">
                      {SCOPES_OPTIONS.map((sc) => {
                        const active = scopes.includes(sc.id);
                        return (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? scopes.filter((x) => x !== sc.id)
                                : [...scopes, sc.id];
                              setScopes(next);
                              scheduleSave(120, { scopes: next });
                            }}
                            className={`rounded-full border-2 px-3 py-1 text-xs font-bold ${
                              active
                                ? 'border-[#211F1C] bg-[#F3D2A2] text-[#211F1C]'
                                : 'border-[#DDD4C4] bg-white text-[#5C554C]'
                            }`}
                          >
                            {sc.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-2 text-xs font-bold text-[#6B655B]">Horizonte</div>
                    <div className="flex flex-wrap gap-1.5">
                      {YEARS_OPTIONS.map((y) => {
                        const active = years.includes(y);
                        return (
                          <button
                            key={y}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? years.filter((x) => x !== y)
                                : [...years, y];
                              setYears(next);
                              scheduleSave(120, { years: next });
                            }}
                            className={`rounded-full border-2 px-3 py-1 text-xs font-bold tabular-nums ${
                              active
                                ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C]'
                                : 'border-[#DDD4C4] bg-white text-[#5C554C]'
                            }`}
                          >
                            {y}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCongressSuggestions((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#211F1C] underline decoration-[#B7CC49] decoration-2 underline-offset-4"
                  >
                    <span>
                      {showCongressSuggestions
                        ? 'Ocultar congressos compatíveis'
                        : `Opcional: pré-selecionar congressos compatíveis (${suggestedCongresses.length})`}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        showCongressSuggestions ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showCongressSuggestions && (
                    <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
                      {suggestedCongresses.length === 0 ? (
                        <div className="rounded-2xl border border-[#DDD4C4] bg-white p-3 text-xs text-[#6B655B]">
                          Nenhum evento exato para os filtros selecionados. Utilize a aba Congressos
                          para explorar todo o calendário.
                        </div>
                      ) : (
                        suggestedCongresses.map((c) => {
                          const picked = chosenSlugs.includes(c.slug);
                          return (
                            <div
                              key={c.slug}
                              className={`flex items-start justify-between gap-2 rounded-2xl border-2 p-3 ${
                                picked
                                  ? 'border-[#211F1C] bg-[#FDF6E9]'
                                  : 'border-[#E4DDD0] bg-white'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => toggleCongressSlug(c.slug)}
                                className="flex flex-1 items-start gap-2.5 text-left"
                              >
                                <span
                                  className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border-2 ${
                                    picked
                                      ? 'border-[#211F1C] bg-[#B7CC49]'
                                      : 'border-[#BDB4A4] bg-white'
                                  }`}
                                >
                                  {picked && <Check className="h-3 w-3 stroke-[3]" />}
                                </span>
                                <div>
                                  <div className="font-display text-xs font-bold text-[#211F1C]">
                                    {c.nome}
                                  </div>
                                  <div className="text-[11px] text-[#6B655B]">
                                    {formatDateRange(c)} · {c.local_formatado}
                                  </div>
                                </div>
                              </button>
                              <a
                                href={buildGoogleSearchUrl(c)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[#5C554C] hover:bg-[#F3D2A2] hover:text-[#211F1C]"
                              >
                                <span>Google</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 12: Open-ended proposals */}
            {step === 12 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Propostas abertas, perguntas clínicas e linhas no radar
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Essas contribuições orientam diretamente a abertura das primeiras células e o
                    Feed do Grupo. Salvamento contínuo durante a digitação.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-[#211F1C]">
                      1. Perguntas clínicas ou hipóteses que gostaria de estruturar em manuscrito
                    </label>
                    <textarea
                      rows={3}
                      value={q.dream_topics}
                      onChange={(e) => updateQ({ dream_topics: e.target.value }, false)}
                      placeholder="Ex.: Validação de modelos de IA em radiografia torácica na emergência, manejo multimodal de dor crônica..."
                      className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white p-3.5 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-[#211F1C]">
                      2. Projetos em andamento, séries de casos ou congressos-alvo no radar
                    </label>
                    <textarea
                      rows={2}
                      value={q.radar_projects}
                      onChange={(e) => updateQ({ radar_projects: e.target.value }, false)}
                      placeholder="Ex.: Série de casos cirúrgicos com aprovação ética encaminhada ou interesse em submissão para JPR/CBC..."
                      className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white p-3.5 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-[#211F1C]">
                      3. Restrições de calendário ou sugestões para o funcionamento das células
                    </label>
                    <textarea
                      rows={2}
                      value={q.ideal_group_vision}
                      onChange={(e) => updateQ({ ideal_group_vision: e.target.value }, false)}
                      placeholder="Ex.: Provas de residência em novembro, fluência em língua inglesa/espanhola, janelas livres..."
                      className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white p-3.5 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 13: Summary & Finish */}
            {step === 13 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#211F1C]">
                    Cadastro metodológico concluído, {firstName}.
                  </h1>
                  <p className="mt-2 text-sm sm:text-base text-[#5C554C]">
                    Seus dados já integram a matriz de competências e o diretório oficial de
                    pesquisadores do grupo. É possível retornar a qualquer etapa para atualização.
                  </p>
                </div>

                <div className="grid gap-3 rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[5px_5px_0px_#211F1C] sm:grid-cols-2">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B655B]">
                      E-mail Oficial para Publicações
                    </div>
                    <div className="mt-1 font-mono text-xs font-bold text-[#211F1C]">
                      {publicationEmail || 'Não informado'}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B655B]">
                      Disponibilidade &amp; Experiência
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#211F1C]">
                      {[q.weekly_hours, q.experience_level].filter(Boolean).join(' · ') ||
                        'Não informado'}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#4E6115]">
                      Áreas de interesse ({likedAreas.length})
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {likedAreas.length > 0 ? (
                        likedAreas.map((a) => (
                          <span
                            key={a}
                            className="rounded-full bg-[#F2F6DF] px-2.5 py-0.5 text-xs font-bold text-[#211F1C] ring-1 ring-[#211F1C]/20"
                          >
                            {a}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#8E8679]">Não selecionado</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7D3B23]">
                      Áreas excluídas ({dislikedAreas.length})
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {dislikedAreas.length > 0 ? (
                        dislikedAreas.map((a) => (
                          <span
                            key={a}
                            className="rounded-full bg-[#F6DFD5] px-2.5 py-0.5 text-xs font-bold text-[#7D3B23]"
                          >
                            {a}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#8E8679]">Nenhuma restrição</span>
                      )}
                    </div>
                  </div>

                  {q.dream_topics.trim() && (
                    <div className="sm:col-span-2 border-t border-[#EFE8DA] pt-3">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B655B]">
                        Propostas e perguntas registradas
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#211F1C]">
                        {q.dream_topics}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={onNavigateFeed}
                    className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#211F1C] bg-[#B7CC49] px-5 py-3 text-sm font-extrabold text-[#211F1C] shadow-[4px_4px_0px_#211F1C] hover:bg-[#A8BE38]"
                  >
                    <Rss className="h-4 w-4" />
                    <span>Acessar Feed do Grupo</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>

                  <button
                    type="button"
                    onClick={onNavigateResponses}
                    className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#211F1C] bg-white px-4 py-3 text-xs font-bold text-[#211F1C] hover:bg-[#FDF6E9]"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Matriz &amp; Respostas</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => goToStep(0)}
                    className="inline-flex items-center gap-1.5 rounded-2xl px-3 py-3 text-xs font-bold text-[#5C554C] hover:text-[#211F1C]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Revisar etapas</span>
                  </button>

                  <button
                    type="button"
                    onClick={onNavigateCongresses}
                    className="inline-flex items-center gap-1.5 rounded-2xl px-3 py-3 text-xs font-bold text-[#5C554C] hover:text-[#211F1C]"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Congressos</span>
                  </button>
                </div>
              </div>
            )}
          </motion.section>
        </AnimatePresence>
      </main>

      {/* Minimal Floating Bottom Nav */}
      <footer className="sticky bottom-0 z-20 border-t border-[#E7DFD2] bg-[#FAF7F1]/92 backdrop-blur-md">
        <div className="relative mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-3.5 sm:px-8">
          <button
            type="button"
            onClick={() => goToStep(step - 1)}
            disabled={step === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#211F1C] bg-white px-3.5 py-2 text-xs font-extrabold text-[#211F1C] hover:bg-[#FDF6E9] disabled:opacity-35"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setStepMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DDD4C4] bg-white px-3 py-1.5 text-xs font-bold text-[#5C554C] hover:border-[#211F1C] hover:text-[#211F1C]"
            >
              <span className="tabular-nums font-extrabold text-[#211F1C]">
                {step + 1}/{TOTAL_STEPS}
              </span>
              <span className="hidden sm:inline">· {STEP_META[step].short}</span>
              <ChevronDown className="h-3.5 w-3.5" />
            </button>

            <AnimatePresence>
              {stepMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.97 }}
                  className="absolute bottom-11 left-1/2 z-40 grid w-64 -translate-x-1/2 grid-cols-2 gap-1 rounded-2xl border-2 border-[#211F1C] bg-white p-2 shadow-[5px_5px_0px_#211F1C]"
                >
                  {STEP_META.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => goToStep(idx)}
                      className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-[11px] font-bold transition-colors ${
                        idx === step
                          ? 'bg-[#B7CC49] text-[#211F1C]'
                          : 'text-[#5C554C] hover:bg-[#FAF7F1] hover:text-[#211F1C]'
                      }`}
                    >
                      <span className="tabular-nums opacity-60">{idx + 1}.</span>
                      <span className="truncate">{m.short}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && step < TOTAL_STEPS - 1 && (
              <button
                type="button"
                onClick={() => goToStep(step + 1)}
                className="hidden sm:inline-block px-2 py-1.5 text-xs font-bold text-[#8E8679] hover:text-[#211F1C]"
              >
                Pular
              </button>
            )}

            {step < TOTAL_STEPS - 1 ? (
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => goToStep(step + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#211F1C] bg-[#B7CC49] px-4 py-2 text-xs font-extrabold text-[#211F1C] shadow-[3px_3px_0px_#211F1C] hover:bg-[#A8BE38]"
              >
                <span>
                  {step === 0 ? 'Avançar' : step === TOTAL_STEPS - 2 ? 'Concluir' : 'Continuar'}
                </span>
                {step === TOTAL_STEPS - 2 ? (
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5" />
                )}
              </motion.button>
            ) : (
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={onNavigateResponses}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#211F1C] bg-[#211F1C] px-4 py-2 text-xs font-extrabold text-[#FAF7F1] shadow-[3px_3px_0px_#B7CC49] hover:bg-[#35322D]"
              >
                <span>Ver matriz do grupo</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
