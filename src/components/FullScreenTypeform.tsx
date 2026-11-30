import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronDown,
  ExternalLink,
  KeyRound,
  LogOut,
  Pencil,
  Plus,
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
  PREFERRED_ROLES_OPTIONS,
  RESOURCES_OPTIONS,
  SCOPES_OPTIONS,
  SKILLS_OPTIONS,
  STUDY_TYPES_OPTIONS,
  TRAVEL_OPTIONS,
  WEEKLY_HOURS_OPTIONS,
  YEARS_OPTIONS,
  normalizeQuestionnaireData,
} from '../data/questionnaireOptions';
import { buildGoogleSearchUrl, formatDateRange } from '../lib/formatters';
import { BrandLogo } from './BrandLogo';

interface FullScreenTypeformProps {
  userId: string;
  userEmail: string;
  profile: MemberProfile | null;
  isAdmin: boolean;
  congressos: Congresso[];
  availableThemes: { name: string; count: number }[];
  selectedCongressSlugs: string[];
  onAutoSave: (
    draft: Omit<MemberProfile, 'role' | 'created_at' | 'updated_at'>,
    chosenCongressSlugs?: string[]
  ) => Promise<{ ok: boolean; error?: string | null }>;
  onNavigateResponses: () => void;
  onNavigateCongresses: () => void;
  onOpenInvites: () => void;
  onSignOut: () => void;
}

const STEP_META = [
  { id: 'welcome', short: 'Boas-vindas', eyebrow: 'Começo rápido' },
  { id: 'intentions', short: 'Intenções', eyebrow: 'Motivação' },
  { id: 'liked_areas', short: 'O que curto', eyebrow: 'Áreas de interesse' },
  { id: 'disliked_areas', short: 'O que evito', eyebrow: 'Filtros sinceros' },
  { id: 'study_types', short: 'Formatos', eyebrow: 'Curto vs. Não curto' },
  { id: 'experience', short: 'Experiência', eyebrow: 'Ponto de partida' },
  { id: 'skills', short: 'Habilidades', eyebrow: 'Troca no grupo' },
  { id: 'roles', short: 'Papel no time', eyebrow: 'Dinâmica de escrita' },
  { id: 'time_pace', short: 'Tempo & ritmo', eyebrow: 'Disponibilidade real' },
  { id: 'resources', short: 'Possibilidades', eyebrow: 'Recursos & acessos' },
  { id: 'pet_peeves', short: 'Combinados', eyebrow: 'O que desanima' },
  { id: 'congresses', short: 'Congressos', eyebrow: 'Eventos & viagens' },
  { id: 'open_ideas', short: 'Ideias abertas', eyebrow: 'Sem caixinhas' },
  { id: 'summary', short: 'Resumo', eyebrow: 'Tudo registrado' },
] as const;

const TOTAL_STEPS = STEP_META.length;

export function FullScreenTypeform({
  userId,
  userEmail,
  profile,
  isAdmin,
  congressos,
  availableThemes,
  selectedCongressSlugs,
  onAutoSave,
  onNavigateResponses,
  onNavigateCongresses,
  onOpenInvites,
  onSignOut,
}: FullScreenTypeformProps) {
  const clampStep = (raw?: number) =>
    Math.max(0, Math.min(TOTAL_STEPS - 1, typeof raw === 'number' ? raw : 0));

  const [step, setStep] = useState<number>(() => clampStep(profile?.onboarding_step));
  const [direction, setDirection] = useState<number>(1);
  const [stepMenuOpen, setStepMenuOpen] = useState(false);

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [institution, setInstitution] = useState(profile?.institution || '');
  const [whatsapp, setWhatsapp] = useState(profile?.whatsapp || '');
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

  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const saveTimerRef = useRef<number | null>(null);
  const saveSeqRef = useRef(0);
  const hydratedProfileRef = useRef<string | null>(profile ? profile.user_id : null);

  // Sync once if async profile arrives shortly after login mount
  useEffect(() => {
    if (profile && hydratedProfileRef.current !== profile.user_id) {
      hydratedProfileRef.current = profile.user_id;
      setStep(clampStep(profile.onboarding_step));
      setFullName(profile.full_name || '');
      setInstitution(profile.institution || '');
      setWhatsapp(profile.whatsapp || '');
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
    whatsapp,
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
    whatsapp,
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
        full_name: cur.fullName.trim() || profile?.full_name || userEmail,
        academic_stage: cur.academicStage || null,
        institution: cur.institution.trim() || null,
        whatsapp: cur.whatsapp.trim() || null,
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
      setSaveState('saving');
      const { payload, slugs } = buildPayload(overrides);
      const res = await onAutoSave(payload, includeSlugs ? slugs : undefined);
      if (seq === saveSeqRef.current) {
        setSaveState(res.ok ? 'saved' : 'error');
      }
    },
    [buildPayload, onAutoSave]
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
      setSaveState('saving');
      saveTimerRef.current = window.setTimeout(() => {
        performSave(overrides, includeSlugs);
      }, delayMs);
    },
    [performSave]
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

  const firstName = (fullName || profile?.full_name || 'amigo(a)').trim().split(/\s+/)[0];
  const progressPct = ((step + 1) / TOTAL_STEPS) * 100;

  return (
    <div className="flex min-h-screen flex-col">
      {/* Minimalist Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E7DFD2] bg-[#FAF7F1]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="sm:hidden">
              <BrandLogo compact />
            </div>
            <div className="hidden sm:block">
              <BrandLogo />
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              {saveState === 'saving' && <span className="text-[#6B655B]">Salvando...</span>}
              {saveState === 'saved' && (
                <span className="inline-flex items-center gap-1 text-[#4E6115]">
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                  <span>Salvo</span>
                </span>
              )}
              {saveState === 'error' && (
                <span className="text-[#7D3B23]">Erro ao salvar</span>
              )}
            </div>

            <nav className="flex items-center gap-3 sm:gap-4 text-xs font-bold text-[#5C554C]">
              <button
                type="button"
                onClick={async () => {
                  await performSave();
                  onNavigateResponses();
                }}
                className="inline-flex items-center gap-1 transition-colors hover:text-[#211F1C]"
              >
                <Users className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Respostas</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  await performSave();
                  onNavigateCongresses();
                }}
                className="inline-flex items-center gap-1 transition-colors hover:text-[#211F1C]"
              >
                <Calendar className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Congressos</span>
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenInvites}
                  className="inline-flex items-center gap-1 transition-colors hover:text-[#211F1C]"
                >
                  <KeyRound className="h-3.5 w-3.5 text-[#D49A4A]" />
                  <span className="hidden sm:inline">Convites</span>
                </button>
              )}

              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 text-[#7D3B23] hover:opacity-80"
                title="Sair"
                aria-label="Sair"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </nav>
          </div>
        </div>

        <div className="h-1 w-full bg-[#EAE2D3]">
          <motion.div
            className="h-full bg-[#B7CC49]"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ type: 'spring', stiffness: 220, damping: 28 }}
          />
        </div>
      </header>

      {/* Main Centered Typeform Canvas */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 py-10 sm:px-8 sm:py-14">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.section
            key={step}
            custom={direction}
            initial={{ opacity: 0, y: direction * 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: direction * -24 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="w-full space-y-7"
          >
            <div className="flex items-center gap-2.5 text-xs font-extrabold uppercase tracking-wider text-[#5A6D1F]">
              <span className="tabular-nums text-[#211F1C]">
                {String(step + 1).padStart(2, '0')} / {String(TOTAL_STEPS).padStart(2, '0')}
              </span>
              <span className="h-1 w-1 rounded-full bg-[#211F1C]/40" />
              <span>{STEP_META[step].eyebrow}</span>
            </div>

            {/* STEP 0: Welcome & Quick Identity */}
            {step === 0 && (
              <div className="space-y-7">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#211F1C]">
                    Oi, {firstName}!
                  </h1>
                  <p className="mt-3 max-w-xl text-base leading-relaxed text-[#5C554C]">
                    Somos um grupo de ~15 amigos começando a estruturar nossas frentes de escrita.
                    Responda no seu ritmo — cada clique fica salvo na hora para depois montarmos os
                    grupos juntos.
                  </p>
                </div>

                <div className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#6B655B]">
                        Seus dados do convite
                      </div>
                      {!editingIdentity && (
                        <div className="mt-1.5 space-y-0.5 text-sm text-[#211F1C]">
                          <div className="font-display text-base font-extrabold">
                            {fullName || 'Sem nome preenchido'}
                          </div>
                          <div className="text-[#5C554C]">
                            {[institution, whatsapp].filter(Boolean).join(' · ') ||
                              'Clique em editar para completar instituição e WhatsApp'}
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
                      <div className="sm:col-span-2">
                        <label className="mb-1 block text-xs font-bold text-[#211F1C]">Nome</label>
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
                          Instituição
                        </label>
                        <input
                          type="text"
                          value={institution}
                          onChange={(e) => {
                            const v = e.target.value;
                            setInstitution(v);
                            scheduleSave(450, { institution: v });
                          }}
                          placeholder="Ex.: FMUSP, UNIFESP..."
                          className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#211F1C]">
                          WhatsApp
                        </label>
                        <input
                          type="text"
                          value={whatsapp}
                          onChange={(e) => {
                            const v = e.target.value;
                            setWhatsapp(v);
                            scheduleSave(450, { whatsapp: v });
                          }}
                          placeholder="(11) 99999-9999"
                          className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="text-sm font-bold text-[#211F1C]">
                    Em que fase você está agora?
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

            {/* STEP 1: Intentions */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    O que mais te motiva a entrar nessa com a gente?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Pode marcar quantas opções fizerem sentido pra você hoje.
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
                    Quais áreas ou temas fazem seu olho brilhar?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Marque o que você <strong>curte</strong> pesquisar. Se não estiver na lista,
                    adicione logo abaixo.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                    <input
                      type="text"
                      value={likedSearch}
                      onChange={(e) => setLikedSearch(e.target.value)}
                      placeholder="Buscar especialidade (ex.: Cardiologia, IA, Neuro)..."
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
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {likedAreas.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-bold text-[#4E6115]">
                      Curtidas ({likedAreas.length}):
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
                    E o que você definitivamente NÃO quer pesquisar?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Sem filtro mesmo — saber o que cada um prefere evitar ajuda muito na hora de
                    formar duplas e trios afinados.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                    <input
                      type="text"
                      value={dislikedSearch}
                      onChange={(e) => setDislikedSearch(e.target.value)}
                      placeholder="Filtrar áreas para evitar..."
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
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {dislikedAreas.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-bold text-[#7D3B23]">
                      Passo longe ({dislikedAreas.length}):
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
                    Que tipos de trabalho você curte ou prefere evitar?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Toque rápido em <strong>Curto</strong> ou <strong>Não curto</strong> nos que
                    tiver opinião formada (o resto fica neutro).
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
                    Como você descreveria sua experiência hoje com pesquisa?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Serve para equilibrarmos quem já tem prática com quem quer aprender do zero.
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
                    Já publicou, submeteu ou participou de algo? Conta rapidinho (opcional)
                  </label>
                  <input
                    type="text"
                    value={q.past_experience_note}
                    onChange={(e) => updateQ({ past_experience_note: e.target.value }, false)}
                    placeholder="Ex.: Ajudei em 1 revisão narrativa na liga ou fiz pôster no congresso da faculdade..."
                    className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white px-4 py-2.5 text-sm focus:border-[#211F1C] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* STEP 6: Skills — Já faço vs Quero aprender */}
            {step === 6 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Onde você já se vira — e o que quer aprender?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Assim a gente combina quem já domina uma etapa com quem quer aprender junto.
                  </p>
                </div>

                <div className="divide-y divide-[#E7DFD2] overflow-hidden rounded-3xl border-2 border-[#211F1C] bg-white shadow-[4px_4px_0px_#211F1C]">
                  {SKILLS_OPTIONS.map((skill) => {
                    const has = q.skills_have.includes(skill);
                    const wants = q.skills_want_to_learn.includes(skill);
                    return (
                      <div
                        key={skill}
                        className="flex flex-col justify-between gap-2 px-4 py-3 sm:flex-row sm:items-center"
                      >
                        <span className="text-sm font-semibold text-[#211F1C]">{skill}</span>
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
                            Já faço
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
                            Quero aprender
                          </motion.button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 7: Preferred Roles */}
            {step === 7 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Dentro de um grupo de 3 a 5 amigos, qual parte você prefere puxar?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Marque as funções onde você se sente mais confortável ou animado(a).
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
                    Sendo 100% sincero(a): quanto tempo cabe na sua semana?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Sem pressão — saber a rotina real evita combinar prazos impossíveis.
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
                    Como você funciona melhor no dia a dia?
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
                    O que você já tem de possibilidade prática hoje?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Um orientador acessível, casos no hospital ou acesso a bases podem destravar
                    vários projetos do grupo.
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
                    Quer detalhar algum orientador, ambulatório, liga ou banco de dados? (opcional)
                  </label>
                  <textarea
                    rows={3}
                    value={q.resources_note}
                    onChange={(e) => updateQ({ resources_note: e.target.value }, false)}
                    placeholder="Ex.: Tenho contato com um preceptor de UTI aberto a coorientar estudos observacionais..."
                    className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white p-3.5 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* STEP 10: Pet Peeves / Group Agreements */}
            {step === 10 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    O que mais te desanima em um grupo de pesquisa?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Alinhar isso cedo protege a amizade e mantém todo mundo engajado.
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
                    Mais algum combinado importante pra você? (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={q.pet_peeves_note}
                    onChange={(e) => updateQ({ pet_peeves_note: e.target.value }, false)}
                    placeholder="Ex.: Definir ordem de autoria antes de começar a escrever..."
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
                    E sobre congressos: o que faz sentido pra você?
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Ajuda a saber quem quer mirar submissão + viagem e quem prefere focar só em
                    artigos ou eventos online.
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
                        ? 'Ocultar congressos sugeridos'
                        : `Opcional: já marcar congressos do calendário (${suggestedCongresses.length} compatíveis)`}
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
                          Nenhum evento exato para essa combinação — você pode explorar a lista
                          completa na aba Congressos depois.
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

            {/* STEP 12: Open-ended ideas */}
            {step === 12 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                    Agora sem caixinhas — solta suas ideias reais
                  </h1>
                  <p className="mt-2 text-sm text-[#5C554C]">
                    Essas respostas abertas costumam ser o melhor insumo para formar os grupos.
                    Tudo aqui é salvo automaticamente enquanto você digita.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-[#211F1C]">
                      1. Temas específicos ou perguntas clínicas que você adoraria transformar em
                      artigo
                    </label>
                    <textarea
                      rows={3}
                      value={q.dream_topics}
                      onChange={(e) => updateQ({ dream_topics: e.target.value }, false)}
                      placeholder="Ex.: Uso de IA em triagem de RX de tórax, manejo de dor crônica pós-operatória, saúde mental no internato..."
                      className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white p-3.5 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-[#211F1C]">
                      2. Algum congresso, revista, caso ou ideia de projeto que você já tem no
                      radar?
                    </label>
                    <textarea
                      rows={2}
                      value={q.radar_projects}
                      onChange={(e) => updateQ({ radar_projects: e.target.value }, false)}
                      placeholder="Ex.: Tenho 2 casos clínicos interessantes guardados ou queria submeter algo para a JPR / CBC 2027..."
                      className="w-full rounded-2xl border-2 border-[#DDD4C4] bg-white p-3.5 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-[#211F1C]">
                      3. Como seria o grupo perfeito pra você? Algo mais que a galera precisa
                      saber?
                    </label>
                    <textarea
                      rows={2}
                      value={q.ideal_group_vision}
                      onChange={(e) => updateQ({ ideal_group_vision: e.target.value }, false)}
                      placeholder="Ex.: Prova de residência em novembro, férias livres em julho, fluência em inglês/espanhol..."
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
                    Tudo salvo, {firstName}!
                  </h1>
                  <p className="mt-2 text-sm sm:text-base text-[#5C554C]">
                    Suas respostas já estão registradas para cruzarmos com o restante da galera e
                    montarmos os primeiros grupos. Você pode voltar e ajustar qualquer resposta
                    quando quiser.
                  </p>
                </div>

                <div className="grid gap-3 rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[5px_5px_0px_#211F1C] sm:grid-cols-2">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#4E6115]">
                      Curto pesquisar ({likedAreas.length})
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
                        <span className="text-xs text-[#8E8679]">Ainda não selecionado</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#7D3B23]">
                      Prefiro evitar ({dislikedAreas.length})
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
                        <span className="text-xs text-[#8E8679]">Sem vetos marcados</span>
                      )}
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
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B655B]">
                      Formatos favoritos
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#211F1C]">
                      {q.study_types_liked.length > 0
                        ? q.study_types_liked.join(', ')
                        : 'Não informado'}
                    </div>
                  </div>

                  {q.dream_topics.trim() && (
                    <div className="sm:col-span-2 border-t border-[#EFE8DA] pt-3">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6B655B]">
                        Ideias de temas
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
                    onClick={onNavigateResponses}
                    className="inline-flex items-center gap-2 rounded-2xl border-2 border-[#211F1C] bg-[#B7CC49] px-5 py-3 text-sm font-extrabold text-[#211F1C] shadow-[4px_4px_0px_#211F1C] hover:bg-[#A8BE38]"
                  >
                    <Users className="h-4 w-4" />
                    <span>Ver respostas do grupo</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>

                  <button
                    type="button"
                    onClick={() => goToStep(0)}
                    className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#211F1C] bg-white px-4 py-3 text-xs font-bold text-[#211F1C] hover:bg-[#FDF6E9]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Revisar respostas</span>
                  </button>

                  <button
                    type="button"
                    onClick={onNavigateCongresses}
                    className="inline-flex items-center gap-1.5 rounded-2xl px-3 py-3 text-xs font-bold text-[#5C554C] hover:text-[#211F1C]"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Explorar congressos</span>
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
                  {step === 0 ? 'Começar' : step === TOTAL_STEPS - 2 ? 'Concluir' : 'Continuar'}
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
                <span>Ver grupo</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
