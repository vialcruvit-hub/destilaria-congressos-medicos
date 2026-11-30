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
  PREFERRED_ROLES_OPTIONS,
  RESOURCES_OPTIONS,
  SCOPES_OPTIONS,
  SKILLS_OPTIONS,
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
  onNavigateResponses: () => void;
  onNavigateCongresses: () => void;
}

const STEP_META = [
  { id: 'objectives', short: 'Objetivos', eyebrow: 'Boas-vindas & Objetivos' },
  { id: 'stage', short: 'Estágio', eyebrow: 'Formação Atual' },
  { id: 'liked_areas', short: 'Áreas de interesse', eyebrow: 'Temas Prioritários' },
  { id: 'disliked_areas', short: 'Áreas a evitar', eyebrow: 'Exclusões' },
  { id: 'study_types', short: 'Tipos de estudo', eyebrow: 'Preferência de Formato' },
  { id: 'experience', short: 'Experiência', eyebrow: 'Histórico Prévio' },
  { id: 'skills', short: 'Capacidades', eyebrow: 'Já faço × Quero aprender' },
  { id: 'roles', short: 'Papéis', eyebrow: 'Atuação na Escrita' },
  { id: 'time_resources', short: 'Tempo & recursos', eyebrow: 'Disponibilidade & Recursos' },
  { id: 'congresses_open', short: 'Congressos & ideias', eyebrow: 'Eventos & Propostas' },
  { id: 'scientific_email', short: 'E-mail científico', eyebrow: 'E-mail Oficial' },
  { id: 'summary', short: 'Síntese', eyebrow: 'Perfil Registrado' },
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

  const saveTimerRef = useRef<number | null>(null);
  const savingGraceTimerRef = useRef<number | null>(null);
  const saveSeqRef = useRef(0);
  const hydratedProfileRef = useRef<string | null>(profile ? profile.user_id : null);

  const updateSaveStatus = useCallback(
    (s: AutosaveStatus) => {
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
      if (savingGraceTimerRef.current) {
        window.clearTimeout(savingGraceTimerRef.current);
        savingGraceTimerRef.current = null;
      }

      const seq = ++saveSeqRef.current;
      let showedSaving = false;
      let savingShownAt = 0;

      // Evita piscar "Salvando" em alterações instantâneas (< 180 ms)
      savingGraceTimerRef.current = window.setTimeout(() => {
        if (seq === saveSeqRef.current) {
          showedSaving = true;
          savingShownAt = Date.now();
          updateSaveStatus('saving');
        }
      }, 180);

      const { payload, slugs } = buildPayload(overrides);
      const res = await onAutoSave(payload, includeSlugs ? slugs : undefined);

      if (savingGraceTimerRef.current) {
        window.clearTimeout(savingGraceTimerRef.current);
        savingGraceTimerRef.current = null;
      }

      if (seq === saveSeqRef.current) {
        const elapsedSinceIndicator = showedSaving ? Date.now() - savingShownAt : 400;
        const holdMs = showedSaving ? Math.max(0, 380 - elapsedSinceIndicator) : 0;
        if (holdMs > 0) {
          window.setTimeout(() => {
            if (seq === saveSeqRef.current) {
              updateSaveStatus(res.ok ? 'saved' : 'error');
            }
          }, holdMs);
        } else {
          updateSaveStatus(res.ok ? 'saved' : 'error');
        }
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
      if (savingGraceTimerRef.current) {
        window.clearTimeout(savingGraceTimerRef.current);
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

      if (
        e.key === 'Enter' &&
        !e.shiftKey &&
        (!isTyping || (step === 10 && tag === 'input')) &&
        step < TOTAL_STEPS - 1
      ) {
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
    key: 'intentions' | 'preferred_roles' | 'pace_preferences' | 'available_resources',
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
    <div className="flex min-h-[calc(100dvh-116px)] md:min-h-[calc(100dvh-65px)] flex-col">
      {/* Barra fina de progresso */}
      <div className="w-full bg-[#E6E0D5]">
        <motion.div
          className="h-1 bg-[#B7CC49]"
          initial={false}
          animate={{ width: `${progressPct}%` }}
          transition={{ type: 'spring', stiffness: 220, damping: 28 }}
        />
      </div>

      {/* Área central em tela inteira */}
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-6 sm:px-8 sm:py-12">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.section
            key={step}
            custom={direction}
            initial={{ opacity: 0, y: direction * 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: direction * -20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            className="w-full space-y-6"
          >
            <div className="flex items-center gap-2.5 text-xs font-extrabold uppercase tracking-wider text-[#4E6115]">
              <span className="tabular-nums text-[#18181B]">
                {String(step + 1).padStart(2, '0')} / {String(TOTAL_STEPS).padStart(2, '0')}
              </span>
              <span className="h-1 w-1 rounded-full bg-[#18181B]/35" />
              <span>{STEP_META[step].eyebrow}</span>
            </div>

            {/* STEP 0: Boas-vindas ("Olá, [Nome].") + Objetivos no grupo */}
            {step === 0 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#18181B]">
                    Olá, {firstName}.
                  </h1>
                  <p className="mt-2 max-w-xl text-sm sm:text-base leading-relaxed text-[#52525B]">
                    Para começar, quais são seus objetivos dentro do grupo? Selecione todas as
                    opções que correspondem às suas metas atuais.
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
                            ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[3px_3px_0px_#18181B]'
                            : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B]'
                        }`}
                      >
                        <div>
                          <div className="font-display text-sm font-extrabold">{opt.title}</div>
                          <div
                            className={`mt-1 text-xs leading-relaxed ${
                              active ? 'text-[#18181B]/85' : 'text-[#52525B]'
                            }`}
                          >
                            {opt.hint}
                          </div>
                        </div>
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            active
                              ? 'border-[#18181B] bg-white text-[#18181B]'
                              : 'border-[#D4D4D8] bg-[#FAFAFA]'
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

            {/* STEP 1: Estágio acadêmico / profissional atual */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Qual é o seu estágio acadêmico ou profissional atual?
                  </h1>
                  <p className="mt-2 text-sm text-[#52525B]">
                    Ajuda a equilibrar membros em formação e pesquisadores já atuantes em cada
                    frente.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {ACADEMIC_STAGES.map((stage) => {
                    const active = academicStage === stage;
                    return (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        key={stage}
                        type="button"
                        onClick={() => {
                          setAcademicStage(stage);
                          scheduleSave(120, { academicStage: stage });
                        }}
                        className={`flex min-h-12 items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left text-xs sm:text-sm font-bold transition-all ${
                          active
                            ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                            : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B]'
                        }`}
                      >
                        <span className="leading-snug">{stage}</span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            active
                              ? 'border-[#18181B] bg-white text-[#18181B]'
                              : 'border-[#D4D4D8] bg-[#FAFAFA]'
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

            {/* STEP 2: Áreas de interesse */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Quais áreas você tem interesse em pesquisar?
                  </h1>
                  <p className="mt-2 text-sm text-[#52525B]">
                    Marque as especialidades ou tópicos de sua preferência, ou adicione outro tema.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
                    <input
                      type="text"
                      value={likedSearch}
                      onChange={(e) => setLikedSearch(e.target.value)}
                      placeholder="Buscar especialidade..."
                      className="h-10 w-full rounded-xl border border-[#D4D4D8] bg-white pl-10 pr-4 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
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
                      className="h-10 w-full rounded-xl border border-[#D4D4D8] bg-white px-3.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] sm:w-44 focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                    />
                    <button
                      type="button"
                      onClick={addCustomLiked}
                      className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] px-3.5 text-xs font-extrabold text-[#18181B] hover:bg-[#A5BC35]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>

                {likedAreas.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-bold text-[#3F520F]">
                      Selecionadas ({likedAreas.length}):
                    </span>
                    {likedAreas.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleLikedArea(a)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#18181B] bg-[#B7CC49] px-2.5 py-0.5 text-[11px] font-bold text-[#18181B]"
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
                        className={`inline-flex h-9 items-center gap-1.5 rounded-xl border-2 px-3.5 text-xs font-bold transition-all ${
                          active
                            ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                            : 'border-[#E4E4E7] bg-white text-[#3F3F46] hover:border-[#18181B]'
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

            {/* STEP 3: Áreas a evitar */}
            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Quais áreas você prefere não pesquisar?
                  </h1>
                  <p className="mt-2 text-sm text-[#52525B]">
                    Definir temas que prefere evitar ajuda a direcionar melhor os grupos.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
                    <input
                      type="text"
                      value={dislikedSearch}
                      onChange={(e) => setDislikedSearch(e.target.value)}
                      placeholder="Filtrar áreas a evitar..."
                      className="h-10 w-full rounded-xl border border-[#D4D4D8] bg-white pl-10 pr-4 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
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
                      className="h-10 w-full rounded-xl border border-[#D4D4D8] bg-white px-3.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] sm:w-52 focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                    />
                    <button
                      type="button"
                      onClick={addCustomDisliked}
                      className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border-2 border-[#9E3F31] bg-[#FBF0EE] px-3.5 text-xs font-extrabold text-[#9E3F31] hover:bg-[#F6E1DD]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Adicionar</span>
                    </button>
                  </div>
                </div>

                {dislikedAreas.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="font-bold text-[#9E3F31]">
                      Exclusões ({dislikedAreas.length}):
                    </span>
                    {dislikedAreas.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => toggleDislikedArea(a)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#9E3F31] bg-[#FBF0EE] px-2.5 py-0.5 text-[11px] font-bold text-[#9E3F31]"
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
                        className={`inline-flex h-9 items-center gap-1.5 rounded-xl border-2 px-3.5 text-xs font-bold transition-all ${
                          active
                            ? 'border-[#9E3F31] bg-[#FBF0EE] text-[#9E3F31] shadow-[2px_2px_0px_#9E3F31]'
                            : 'border-[#E4E4E7] bg-white text-[#3F3F46] hover:border-[#9E3F31]'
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

            {/* STEP 4: Tipos de estudo */}
            {step === 4 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Quais tipos de estudo você gosta ou prefere evitar?
                  </h1>
                  <p className="mt-2 text-sm text-[#52525B]">
                    Indique <strong>Curto</strong> ou <strong>Não curto</strong> nos formatos em que
                    já tem preferência definida.
                  </p>
                </div>

                <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-3xl border border-[#E4E4E7] bg-white shadow-xs">
                  {STUDY_TYPES_OPTIONS.map((item) => {
                    const liked = q.study_types_liked.includes(item.id);
                    const disliked = q.study_types_disliked.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-2.5 px-5 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="font-display text-sm font-bold text-[#18181B]">
                            {item.id}
                          </div>
                          <div className="text-xs text-[#52525B]">{item.hint}</div>
                        </div>

                        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0 sm:items-center">
                          <motion.button
                            whileTap={{ scale: 0.94 }}
                            type="button"
                            onClick={() => toggleStudySentiment(item.id, 'like')}
                            className={`inline-flex h-10 sm:h-9 items-center justify-center gap-1.5 rounded-xl border-2 px-3 text-xs font-extrabold transition-all ${
                              liked
                                ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                                : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B] hover:border-[#18181B] hover:bg-white'
                            }`}
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                            <span>Curto</span>
                          </motion.button>

                          <motion.button
                            whileTap={{ scale: 0.94 }}
                            type="button"
                            onClick={() => toggleStudySentiment(item.id, 'dislike')}
                            className={`inline-flex h-10 sm:h-9 items-center justify-center gap-1.5 rounded-xl border-2 px-3 text-xs font-extrabold transition-all ${
                              disliked
                                ? 'border-[#9E3F31] bg-[#FBF0EE] text-[#9E3F31] shadow-[2px_2px_0px_#9E3F31]'
                                : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B] hover:border-[#9E3F31] hover:bg-white'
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

            {/* STEP 5: Experiência prévia */}
            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Qual sua experiência prévia com pesquisa?
                  </h1>
                  <p className="mt-2 text-sm text-[#52525B]">
                    Ajuda a equilibrar membros com prática em escrita e membros iniciantes.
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
                            ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[3px_3px_0px_#18181B]'
                            : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B]'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 font-mono text-xs font-extrabold ${
                            active
                              ? 'border-[#18181B] bg-white text-[#18181B]'
                              : 'border-[#D4D4D8] bg-[#FAFAFA] text-[#52525B]'
                          }`}
                        >
                          {lvl.key}
                        </span>
                        <div className="flex-1">
                          <div className="font-display text-sm font-extrabold">{lvl.title}</div>
                          <div
                            className={`text-xs ${active ? 'text-[#18181B]/85' : 'text-[#52525B]'}`}
                          >
                            {lvl.hint}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#18181B]">
                    Experiências anteriores ou publicações (opcional)
                  </label>
                  <input
                    type="text"
                    value={q.past_experience_note}
                    onChange={(e) => updateQ({ past_experience_note: e.target.value }, false)}
                    placeholder="Ex.: Participei de 1 revisão na faculdade ou apresentei pôster..."
                    className="h-11 w-full rounded-xl border border-[#D4D4D8] bg-white px-4 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                  />
                </div>
              </div>
            )}

            {/* STEP 6: Capacidades — Já faço × Quero aprender */}
            {step === 6 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    O que você já faz hoje e o que gostaria de aprender?
                  </h1>
                  <p className="mt-2 text-sm text-[#52525B]">
                    Permite identificar quem já domina cada etapa e quem quer desenvolvê-la em
                    conjunto.
                  </p>
                </div>

                <div className="divide-y divide-[#E4E4E7] overflow-hidden rounded-3xl border border-[#E4E4E7] bg-white shadow-xs">
                  {SKILLS_OPTIONS.map((skill) => {
                    const has = q.skills_have.includes(skill);
                    const wants = q.skills_want_to_learn.includes(skill);
                    return (
                      <div
                        key={skill}
                        className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
                      >
                        <span className="text-xs sm:text-sm font-semibold text-[#18181B]">
                          {skill}
                        </span>
                        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0 sm:items-center">
                          <motion.button
                            whileTap={{ scale: 0.94 }}
                            type="button"
                            onClick={() => toggleSkillMode(skill, 'have')}
                            className={`h-10 sm:h-9 rounded-xl border-2 px-3 text-xs font-extrabold transition-all ${
                              has
                                ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                                : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B] hover:border-[#18181B] hover:bg-white'
                            }`}
                          >
                            Já faço
                          </motion.button>
                          <motion.button
                            whileTap={{ scale: 0.94 }}
                            type="button"
                            onClick={() => toggleSkillMode(skill, 'want')}
                            className={`h-10 sm:h-9 rounded-xl border-2 px-3 text-xs font-extrabold transition-all ${
                              wants
                                ? 'border-[#8EA82B] bg-[#EFF5D4] text-[#3F520F] shadow-[2px_2px_0px_#8EA82B]'
                                : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B] hover:border-[#8EA82B] hover:bg-white'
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

            {/* STEP 7: Papéis preferidos — Grid organizado 2 colunas */}
            {step === 7 && (
              <div className="space-y-5">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Em um projeto, em quais funções você se sente mais confortável?
                  </h1>
                  <p className="mt-2 text-sm text-[#52525B]">
                    Selecione uma ou mais atribuições que prefere assumir.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {PREFERRED_ROLES_OPTIONS.map((roleOpt) => {
                    const active = q.preferred_roles.includes(roleOpt);
                    return (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        key={roleOpt}
                        type="button"
                        onClick={() => toggleMultiQ('preferred_roles', roleOpt)}
                        className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-xs sm:text-sm font-bold transition-all ${
                          active
                            ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                            : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B]'
                        }`}
                      >
                        <span className="leading-snug">{roleOpt}</span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            active
                              ? 'border-[#18181B] bg-white text-[#18181B]'
                              : 'border-[#D4D4D8] bg-[#FAFAFA]'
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

            {/* STEP 8: Disponibilidade & recursos — Grids estruturados sem pills irregulares */}
            {step === 8 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Disponibilidade semanal e recursos que possui hoje
                  </h1>
                  <p className="mt-2 text-sm text-[#52525B]">
                    Ajuda a calibrar prazos realistas e aproveitar acessos já existentes no grupo.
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
                            ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[3px_3px_0px_#18181B]'
                            : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 font-mono text-[11px] font-extrabold ${
                            active
                              ? 'border-[#18181B] bg-white text-[#18181B]'
                              : 'border-[#D4D4D8] bg-[#FAFAFA] text-[#52525B]'
                          }`}
                        >
                          {opt.key}
                        </span>
                        <div>
                          <div className="font-display text-sm font-extrabold">{opt.id}</div>
                          <div
                            className={`mt-0.5 text-xs ${
                              active ? 'text-[#18181B]/85' : 'text-[#52525B]'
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
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#52525B]">
                    Dinâmica de ritmo preferida
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {PACE_OPTIONS.map((p) => {
                      const active = q.pace_preferences.includes(p);
                      return (
                        <motion.button
                          whileTap={{ scale: 0.98 }}
                          key={p}
                          type="button"
                          onClick={() => toggleMultiQ('pace_preferences', p)}
                          className={`flex items-start gap-2.5 rounded-xl border-2 px-3.5 py-3 text-left text-xs font-bold leading-snug transition-all ${
                            active
                              ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                              : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B]'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              active
                                ? 'border-[#18181B] bg-white text-[#18181B]'
                                : 'border-[#D4D4D8] bg-[#FAFAFA]'
                            }`}
                          >
                            {active && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <span>{p}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[#52525B]">
                    Recursos e acessos disponíveis
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {RESOURCES_OPTIONS.map((resOpt) => {
                      const active = q.available_resources.includes(resOpt);
                      return (
                        <motion.button
                          whileTap={{ scale: 0.98 }}
                          key={resOpt}
                          type="button"
                          onClick={() => toggleMultiQ('available_resources', resOpt)}
                          className={`flex items-start gap-2.5 rounded-xl border-2 px-3.5 py-3 text-left text-xs font-bold leading-snug transition-all ${
                            active
                              ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                              : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B]'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              active
                                ? 'border-[#18181B] bg-white text-[#18181B]'
                                : 'border-[#D4D4D8] bg-[#FAFAFA]'
                            }`}
                          >
                            {active && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                          <span>{resOpt}</span>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-[#18181B]">
                    Observação sobre orientadores, dados ou recursos (opcional)
                  </label>
                  <input
                    type="text"
                    value={q.resources_note}
                    onChange={(e) => updateQ({ resources_note: e.target.value }, false)}
                    placeholder="Ex.: Acesso institucional ao Embase ou preceptor disponível..."
                    className="h-11 w-full rounded-xl border border-[#D4D4D8] bg-white px-4 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                  />
                </div>
              </div>
            )}

            {/* STEP 9: Congressos & Propostas Abertas */}
            {step === 9 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Congressos e ideias abertas de pesquisa
                  </h1>
                  <p className="mt-2 text-sm text-[#52525B]">
                    Registre seu perfil de participação em eventos e temas livres que gostaria de
                    desenvolver.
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
                        className={`flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-xs sm:text-sm font-bold transition-all ${
                          active
                            ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B] shadow-[2px_2px_0px_#18181B]'
                            : 'border-[#E4E4E7] bg-white text-[#18181B] hover:border-[#18181B]'
                        }`}
                      >
                        <span className="leading-snug">{opt.label}</span>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                            active
                              ? 'border-[#18181B] bg-white text-[#18181B]'
                              : 'border-[#D4D4D8] bg-[#FAFAFA]'
                          }`}
                        >
                          {active && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <div className="mb-1.5 text-xs font-bold text-[#52525B]">Modalidade</div>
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
                            className={`h-8 rounded-lg border-2 px-2.5 text-xs font-bold transition-colors ${
                              active
                                ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B]'
                                : 'border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#18181B]'
                            }`}
                          >
                            {m.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-xs font-bold text-[#52525B]">Abrangência</div>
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
                            className={`h-8 rounded-lg border-2 px-2.5 text-xs font-bold transition-colors ${
                              active
                                ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B]'
                                : 'border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#18181B]'
                            }`}
                          >
                            {sc.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 text-xs font-bold text-[#52525B]">Horizonte</div>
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
                            className={`h-8 rounded-lg border-2 px-2.5 text-xs font-bold tabular-nums transition-colors ${
                              active
                                ? 'border-[#18181B] bg-[#B7CC49] text-[#18181B]'
                                : 'border-[#E4E4E7] bg-white text-[#52525B] hover:border-[#18181B]'
                            }`}
                          >
                            {y}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowCongressSuggestions((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#18181B] underline decoration-[#B7CC49] decoration-2 underline-offset-4"
                  >
                    <span>
                      {showCongressSuggestions
                        ? 'Ocultar congressos compatíveis'
                        : `Opcional: marcar congressos compatíveis (${suggestedCongresses.length})`}
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        showCongressSuggestions ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showCongressSuggestions && (
                    <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
                      {suggestedCongresses.map((c) => {
                        const picked = chosenSlugs.includes(c.slug);
                        return (
                          <div
                            key={c.slug}
                            className={`flex items-start justify-between gap-2 rounded-2xl border p-3 transition-colors ${
                              picked
                                ? 'border-[#18181B] bg-[#F4F8E4]'
                                : 'border-[#E4E4E7] bg-white'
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
                                    ? 'border-[#18181B] bg-[#B7CC49]'
                                    : 'border-[#D4D4D8] bg-white'
                                }`}
                              >
                                {picked && <Check className="h-3 w-3 stroke-[3]" />}
                              </span>
                              <div>
                                <div className="font-display text-xs font-bold text-[#18181B]">
                                  {c.nome}
                                </div>
                                <div className="text-[11px] text-[#52525B]">
                                  {formatDateRange(c)} · {c.local_formatado}
                                </div>
                              </div>
                            </button>
                            <a
                              href={buildGoogleSearchUrl(c)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]"
                            >
                              <span>Google</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-4 border-t border-[#E4E4E7] pt-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-[#18181B]">
                      Temas ou perguntas clínicas que gostaria de transformar em artigo
                    </label>
                    <textarea
                      rows={3}
                      value={q.dream_topics}
                      onChange={(e) => updateQ({ dream_topics: e.target.value }, false)}
                      placeholder="Ex.: Uso de IA em triagem de RX de tórax, manejo de dor crônica..."
                      className="w-full rounded-2xl border border-[#D4D4D8] bg-white p-3.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-extrabold text-[#18181B]">
                        Projetos ou casos já em andamento (opcional)
                      </label>
                      <textarea
                        rows={2}
                        value={q.radar_projects}
                        onChange={(e) => updateQ({ radar_projects: e.target.value }, false)}
                        placeholder="Ex.: Série de casos ou congresso-alvo..."
                        className="w-full rounded-2xl border border-[#D4D4D8] bg-white p-3 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-extrabold text-[#18181B]">
                        Restrições de calendário ou observações (opcional)
                      </label>
                      <textarea
                        rows={2}
                        value={q.ideal_group_vision}
                        onChange={(e) => updateQ({ ideal_group_vision: e.target.value }, false)}
                        placeholder="Ex.: Provas em novembro, fluência em inglês..."
                        className="w-full rounded-2xl border border-[#D4D4D8] bg-white p-3 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 10: E-mail Científico Oficial (última pergunta, estilo Typeform aberto) */}
            {step === 10 && (
              <div className="space-y-8">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                    Para finalizar, qual e-mail oficial você usa nas publicações científicas?
                  </h1>
                  <p className="mt-2.5 max-w-xl text-sm sm:text-base leading-relaxed text-[#52525B]">
                    Dê preferência a um <strong className="text-[#18181B]">e-mail pessoal</strong>{' '}
                    (não institucional, ex.: Gmail) para agilidade nas submissões, coautorias e
                    entregas de artigos.
                  </p>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#4E6115]">
                      <Mail className="h-3.5 w-3.5" />
                      <span>E-mail para publicações *</span>
                    </label>
                    <input
                      type="email"
                      autoFocus
                      value={publicationEmail}
                      onChange={(e) => {
                        const v = e.target.value;
                        setPublicationEmail(v);
                        scheduleSave(450, { publicationEmail: v });
                      }}
                      placeholder="seu.nome.med@gmail.com"
                      className="w-full border-b-2 border-[#D6D0C4] bg-transparent py-3 font-display text-lg sm:text-2xl font-bold text-[#18181B] placeholder:text-[#B4ADA0] transition-colors focus:border-[#18181B] focus:outline-none"
                    />
                    {institutionalHint && (
                      <p className="mt-2.5 text-xs font-semibold text-[#B45309]">
                        Domínio institucional detectado — se puder, informe um e-mail pessoal para
                        agilidade nos envios e entregas.
                      </p>
                    )}
                  </div>

                  <div className="max-w-sm">
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#71717A]">
                      ORCID iD (opcional)
                    </label>
                    <input
                      type="text"
                      value={q.orcid}
                      onChange={(e) => updateQ({ orcid: e.target.value }, false)}
                      placeholder="0000-0000-0000-0000"
                      className="w-full border-b-2 border-[#E6E0D5] bg-transparent py-2 font-mono text-base font-medium text-[#18181B] placeholder:text-[#B4ADA0] transition-colors focus:border-[#18181B] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="border-t border-[#E6E0D5] pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52525B]">
                    <span>
                      Identificação:{' '}
                      <strong className="text-[#18181B]">
                        {fullName || 'Nome não informado'}
                      </strong>
                      {institution ? ` · ${institution}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingIdentity((v) => !v)}
                      className="inline-flex items-center gap-1 font-bold text-[#4E6115] underline underline-offset-4 hover:text-[#18181B]"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>{editingIdentity ? 'Fechar edição' : 'Corrigir nome/instituição'}</span>
                    </button>
                  </div>

                  {editingIdentity && (
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#18181B]">
                          Nome completo
                        </label>
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => {
                            const v = e.target.value;
                            setFullName(v);
                            scheduleSave(450, { fullName: v });
                          }}
                          className="w-full border-b-2 border-[#D6D0C4] bg-transparent py-2 text-sm font-semibold text-[#18181B] focus:border-[#18181B] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-bold text-[#18181B]">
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
                          placeholder="Ex.: FMUSP, UNIFESP, UNICAMP"
                          className="w-full border-b-2 border-[#D6D0C4] bg-transparent py-2 text-sm font-semibold text-[#18181B] focus:border-[#18181B] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* STEP 11: Síntese */}
            {step === 11 && (
              <div className="space-y-6">
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#18181B]">
                    Perfil salvo, {firstName}.
                  </h1>
                  <p className="mt-2 text-sm sm:text-base text-[#52525B]">
                    Seus dados estão consolidados na aba Respostas para visualização coletiva do
                    grupo.
                  </p>
                </div>

                <div className="grid gap-4 rounded-3xl border border-[#E4E4E7] bg-white p-6 shadow-xs sm:grid-cols-2">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#71717A]">
                      E-mail para publicações
                    </div>
                    <div className="mt-1 font-mono text-xs font-bold text-[#18181B]">
                      {publicationEmail || 'Não informado'}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#71717A]">
                      Disponibilidade &amp; Experiência
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#18181B]">
                      {[q.weekly_hours, q.experience_level].filter(Boolean).join(' · ') ||
                        'Não informado'}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#3F520F]">
                      Áreas de interesse ({likedAreas.length})
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {likedAreas.length > 0 ? (
                        likedAreas.map((a) => (
                          <span
                            key={a}
                            className="rounded-full bg-[#F4F8E4] px-2.5 py-0.5 text-xs font-bold text-[#18181B]"
                          >
                            {a}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#A1A1AA]">Não selecionado</span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#9E3F31]">
                      Áreas a evitar ({dislikedAreas.length})
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {dislikedAreas.length > 0 ? (
                        dislikedAreas.map((a) => (
                          <span
                            key={a}
                            className="rounded-full bg-[#FBF0EE] px-2.5 py-0.5 text-xs font-bold text-[#9E3F31]"
                          >
                            {a}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#A1A1AA]">Nenhuma restrição</span>
                      )}
                    </div>
                  </div>

                  {q.dream_topics.trim() && (
                    <div className="sm:col-span-2 border-t border-[#E4E4E7] pt-3">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#71717A]">
                        Temas propostos
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#18181B]">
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
                    className="inline-flex h-10 items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] px-4 text-xs font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#A5BC35]"
                  >
                    <Users className="h-4 w-4" />
                    <span>Ver Respostas do Grupo</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>

                  <button
                    type="button"
                    onClick={onNavigateCongresses}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4D4D8] bg-white px-4 text-xs font-bold text-[#18181B] hover:border-[#18181B] hover:bg-[#F4F4F5]"
                  >
                    <Calendar className="h-4 w-4" />
                    <span>Explorar Congressos</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => goToStep(0)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4D4D8] bg-white px-4 text-xs font-bold text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Revisar etapas</span>
                  </button>
                </div>
              </div>
            )}
          </motion.section>
        </AnimatePresence>
      </main>

      {/* Navegação inferior padronizada */}
      <footer className="sticky bottom-0 z-20 border-t border-[#E6E0D5] bg-[#FAF7F1]/92 backdrop-blur-md">
        <div className="relative mx-auto flex max-w-3xl items-center justify-between gap-2.5 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:gap-3 sm:px-8 sm:py-3.5">
          <button
            type="button"
            onClick={() => goToStep(step - 1)}
            disabled={step === 0}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#D4D4D8] bg-white px-4 text-xs font-bold text-[#18181B] hover:border-[#18181B] hover:bg-[#F4F4F5] disabled:opacity-35"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Voltar</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setStepMenuOpen((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E4E4E7] bg-[#F4F4F5] px-3 text-xs font-bold text-[#52525B] hover:border-[#18181B] hover:text-[#18181B]"
            >
              <span className="tabular-nums font-extrabold text-[#18181B]">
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
                  className="absolute bottom-11 left-1/2 z-40 grid w-64 max-w-[calc(100vw-2rem)] -translate-x-1/2 grid-cols-2 gap-1 rounded-2xl border border-[#E4E4E7] bg-white p-2 shadow-xl ring-1 ring-[#18181B]/5"
                >
                  {STEP_META.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => goToStep(idx)}
                      className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-[11px] font-bold transition-colors ${
                        idx === step
                          ? 'bg-[#B7CC49] text-[#18181B]'
                          : 'text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#18181B]'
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
                className="hidden sm:inline-block px-2 py-1.5 text-xs font-bold text-[#71717A] hover:text-[#18181B]"
              >
                Pular
              </button>
            )}

            {step < TOTAL_STEPS - 1 ? (
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => goToStep(step + 1)}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] px-4 text-xs font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#A5BC35]"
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
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] px-4 text-xs font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#A5BC35]"
              >
                <span>Ver respostas</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </motion.button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
