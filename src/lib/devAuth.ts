import type {
  InterestLevel,
  InviteToken,
  MemberCongressInterest,
  MemberProfile,
  MemberRole,
} from '../types/congresso';
import {
  EMPTY_QUESTIONNAIRE_DATA,
  normalizeQuestionnaireData,
} from '../data/questionnaireOptions';

export const DEV_TEST_EMAIL = 'teste@teste.com';
export const DEV_TEST_PASSWORD = 'teste';
export const DEV_USER_ID = '00000000-0000-4000-8000-000000000001';

const KEY_VERSION = 'drg_dev_version';
const CURRENT_VERSION = '2';
const KEY_SESSION = 'drg_dev_session';
const KEY_PROFILES = 'drg_dev_profiles';
const KEY_INTERESTS = 'drg_dev_interests';
const KEY_INVITES = 'drg_dev_invites';

export interface AppSession {
  user: {
    id: string;
    email?: string;
  };
  access_token: string;
}

const DEMO_COLLEAGUE_1 = '00000000-0000-4000-8000-000000000002';
const DEMO_COLLEAGUE_2 = '00000000-0000-4000-8000-000000000003';
const DEMO_COLLEAGUE_3 = '00000000-0000-4000-8000-000000000004';

export function normalizeProfile(raw: Partial<MemberProfile> & { user_id: string }): MemberProfile {
  return {
    user_id: raw.user_id,
    email: raw.email || '',
    full_name: raw.full_name || 'Membro',
    role: raw.role === 'admin' ? 'admin' : 'member',
    academic_stage: raw.academic_stage ?? null,
    institution: raw.institution ?? null,
    whatsapp: raw.whatsapp ?? null,
    areas_of_interest: Array.isArray(raw.areas_of_interest) ? raw.areas_of_interest : [],
    disliked_areas: Array.isArray(raw.disliked_areas) ? raw.disliked_areas : [],
    preferred_modalities: Array.isArray(raw.preferred_modalities) ? raw.preferred_modalities : [],
    preferred_scopes: Array.isArray(raw.preferred_scopes) ? raw.preferred_scopes : [],
    preferred_years: Array.isArray(raw.preferred_years) ? raw.preferred_years : ['2027'],
    research_goals: Array.isArray(raw.research_goals) ? raw.research_goals : [],
    questionnaire_data: normalizeQuestionnaireData(raw.questionnaire_data),
    notes: raw.notes ?? null,
    onboarding_step: typeof raw.onboarding_step === 'number' ? raw.onboarding_step : 0,
    onboarding_completed: Boolean(raw.onboarding_completed),
    created_at: raw.created_at,
    updated_at: raw.updated_at,
  };
}

function seedDefaultData(): void {
  const now = new Date();
  const nowIso = now.toISOString();

  const initialProfiles: MemberProfile[] = [
    {
      user_id: DEV_USER_ID,
      email: DEV_TEST_EMAIL,
      full_name: 'Pesquisador Teste (Admin)',
      role: 'admin',
      academic_stage: null,
      institution: 'Destilaria Research Group',
      whatsapp: '(11) 99999-0000',
      areas_of_interest: [],
      disliked_areas: [],
      preferred_modalities: [],
      preferred_scopes: [],
      preferred_years: ['2027'],
      research_goals: [],
      questionnaire_data: { ...EMPTY_QUESTIONNAIRE_DATA },
      notes: null,
      onboarding_step: 0,
      onboarding_completed: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      user_id: DEMO_COLLEAGUE_1,
      email: 'helena.costa@destilaria.org',
      full_name: 'Helena Costa',
      role: 'member',
      academic_stage: 'Pós-graduação / Mestrado / Doutorado',
      institution: 'FMUSP',
      whatsapp: '(11) 97777-4321',
      areas_of_interest: ['Neurologia', 'Psiquiatria', 'Medicina da Dor', 'Inteligência Artificial em Saúde'],
      disliked_areas: ['Ortopedia e Traumatologia', 'Cirurgia Plástica'],
      preferred_modalities: ['presencial', 'online'],
      preferred_scopes: ['nacional'],
      preferred_years: ['2027'],
      research_goals: ['Revisão sistemática com meta-análise', 'Apresentar em congressos'],
      questionnaire_data: {
        intentions: ['Publicar artigos para currículo / residência', 'Aprender metodologia científica na prática'],
        study_types_liked: [
          'Revisão sistemática com meta-análise',
          'Estudo observacional com dados hospitalares',
          'Estudo qualitativo / questionário',
        ],
        study_types_disliked: ['Pesquisa experimental / bancada'],
        experience_level: 'Tenho 3+ artigos publicados e domino o fluxo',
        past_experience_note: 'Participei de 2 revisões sistemáticas em cefaleias e cognição.',
        skills_have: [
          'Busca sistematizada (PubMed / Embase / Scopus)',
          'Triagem no Rayyan / Covidence',
          'Redação científica em inglês',
        ],
        skills_want_to_learn: ['Meta-análise (R / RevMan / Stata)'],
        preferred_roles: ['Fazer busca e seleção de artigos', 'Escrever introdução e discussão'],
        weekly_hours: '3 a 4h por semana',
        pace_preferences: ['Prefiro metas semanais curtas com prazo claro', 'Quero tocar 1 projeto bem feito por vez'],
        available_resources: [
          'Conheço orientador(a) parceiro(a) disposto(a) a assinar',
          'Tenho acesso institucional a periódicos / UpToDate / Embase',
        ],
        resources_note: 'Tenho uma professora na neurologia aberta a coorientar estudos de cognição.',
        group_pet_peeves: ['Pessoa que some do grupo sem avisar', 'Falta de prazo combinado desde o dia 1'],
        pet_peeves_note: '',
        travel_disposition: 'topo_viajar_brasil',
        dream_topics: 'Interseção entre distúrbios do sono, dor crônica e biomarcadores digitais.',
        radar_projects: 'Revisão sistemática sobre neuromodulação não invasiva em dor crônica.',
        ideal_group_vision: 'Grupo direto ao ponto: 1 projeto por dupla/trio, metas semanais pequenas no WhatsApp.',
      },
      notes: 'Buscando coautores em neurociência clínica e cognição.',
      onboarding_step: 13,
      onboarding_completed: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      user_id: DEMO_COLLEAGUE_2,
      email: 'rafael.mendes@destilaria.org',
      full_name: 'Rafael Mendes',
      role: 'member',
      academic_stage: 'Residência Médica',
      institution: 'UNIFESP',
      whatsapp: '(11) 96666-8899',
      areas_of_interest: [
        'Radiologia e Diagnóstico por Imagem',
        'Cardiologia',
        'Medicina Intensiva',
        'Inteligência Artificial em Saúde',
      ],
      disliked_areas: ['Dermatologia', 'Pediatria'],
      preferred_modalities: ['presencial', 'hibrido'],
      preferred_scopes: ['nacional', 'internacional'],
      preferred_years: ['2027'],
      research_goals: ['Validação de IA / ciência de dados médicos', 'Publicar artigos para currículo / residência'],
      questionnaire_data: {
        intentions: [
          'Publicar artigos para currículo / residência',
          'Liderar linhas ou coordenar projetos',
          'Parcerias entre instituições diferentes',
        ],
        study_types_liked: [
          'Validação de IA / ciência de dados médicos',
          'Banco de dados públicos (DATASUS / SIM / SIH)',
          'Estudo observacional com dados hospitalares',
        ],
        study_types_disliked: ['Relato de caso ou série de casos', 'Estudo qualitativo / questionário'],
        experience_level: 'Tenho 1 a 2 publicações ou já liderei resumo',
        past_experience_note: 'Trabalhei com segmentação de TC de tórax em Python.',
        skills_have: [
          'Python / ciência de dados / scraping',
          'Estatística básica e gráficos',
          'Formatação ABNT / Vancouver e figuras',
        ],
        skills_want_to_learn: ['Meta-análise (R / RevMan / Stata)', 'Redação científica em inglês'],
        preferred_roles: ['Cuidar da análise estatística / código', 'Propor ideias e desenhar a pergunta (PICO)'],
        weekly_hours: '5 a 7h por semana',
        pace_preferences: ['Prefiro tudo resolvido de forma assíncrona no WhatsApp', 'Toparia participar de 2 projetos ao mesmo tempo'],
        available_resources: [
          'Tenho acesso a banco de dados / prontuários locais',
          'Tenho computador bom / experiência com programação e automação',
        ],
        resources_note: 'Consigo extrair e limpar séries do DATASUS e rodar análises em R/Python.',
        group_pet_peeves: ['Reuniões longas sem pauta ou decisão prática', 'Projeto grande demais que trava antes de começar'],
        pet_peeves_note: 'Prefiro estudos enxutos com desfecho claro em até 8 semanas.',
        travel_disposition: 'topo_internacional',
        dream_topics: 'Acurácia de modelos multimodais na triagem de dor torácica e AVC.',
        radar_projects: 'Série temporal DATASUS de internações por IC pós-pandemia + artigo para JPR.',
        ideal_group_vision: 'Cada pessoa com uma peça clara: quem escreve, quem analisa e quem revisa.',
      },
      notes: 'Foco em imagem cardiovascular e inteligência artificial aplicada.',
      onboarding_step: 13,
      onboarding_completed: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      user_id: DEMO_COLLEAGUE_3,
      email: 'lucas.ferreira@destilaria.org',
      full_name: 'Lucas Ferreira',
      role: 'member',
      academic_stage: 'Internato',
      institution: 'UNICAMP',
      whatsapp: '(19) 99123-4567',
      areas_of_interest: ['Cardiologia', 'Cirurgia Geral e Digestiva', 'Medicina Intensiva', 'Cirurgia Minimamente Invasiva'],
      disliked_areas: ['Psiquiatria'],
      preferred_modalities: ['presencial', 'online'],
      preferred_scopes: ['nacional'],
      preferred_years: ['2026', '2027'],
      research_goals: ['Apresentar trabalhos em congressos', 'Publicar artigos para currículo / residência'],
      questionnaire_data: {
        intentions: [
          'Publicar artigos para currículo / residência',
          'Apresentar trabalhos em congressos',
          'Aprender metodologia científica na prática',
        ],
        study_types_liked: [
          'Relato de caso ou série de casos',
          'Resumo expandido para congresso',
          'Revisão sistemática com meta-análise',
        ],
        study_types_disliked: ['Pesquisa experimental / bancada'],
        experience_level: 'Já ajudei em coletas ou resumos, sem artigo publicado',
        past_experience_note: 'Apresentei 3 pôsteres pela liga de cirurgia do trauma.',
        skills_have: ['Redação científica em português', 'Gestão de prazos e organização do time'],
        skills_want_to_learn: [
          'Busca sistematizada (PubMed / Embase / Scopus)',
          'Triagem no Rayyan / Covidence',
          'Estatística básica e gráficos',
        ],
        preferred_roles: ['Extrair dados e montar tabelas', 'Apresentar o trabalho no congresso'],
        weekly_hours: '3 a 4h por semana',
        pace_preferences: ['Prefiro metas semanais curtas com prazo claro', 'Gosto de call rápida quinzenal (30 min) para alinhar'],
        available_resources: [
          'Tenho acesso a casos clínicos interessantes no hospital',
          'Tenho acesso a ligas acadêmicas para ajudar em coleta',
        ],
        resources_note: 'Acesso à enfermaria cirúrgica do HC-UNICAMP com preceptores acessíveis.',
        group_pet_peeves: ['Divisão injusta da carga de escrita e autoria', 'Disputa por ordem de autoria não combinada antes'],
        pet_peeves_note: '',
        travel_disposition: 'topo_viajar_brasil',
        dream_topics: 'Desfechos em cirurgia minimamente invasiva de emergência e choque séptico.',
        radar_projects: 'Tenho 2 casos raros de abdome agudo vascular já autorizados pelo chefe de equipe.',
        ideal_group_vision: 'Ambiente leve de amigos onde ninguém fica sobrecarregado sozinho.',
      },
      notes: 'Animado para aprender meta-análise e apresentar em congressos em 2027.',
      onboarding_step: 13,
      onboarding_completed: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const initialInterests: MemberCongressInterest[] = [
    {
      id: 1,
      user_id: DEMO_COLLEAGUE_2,
      congress_slug: '57a-jornada-paulista-de-radiologia-jpr-2027',
      interest_level: 'escrever_artigo',
      proposed_topic: 'Acurácia diagnóstica em TC cardíaca',
      created_at: nowIso,
    },
    {
      id: 2,
      user_id: DEMO_COLLEAGUE_1,
      congress_slug: 'brain-2027-congress-on-brain-behavior-and-emotions-2027',
      interest_level: 'escrever_artigo',
      proposed_topic: 'Biomarcadores cognitivos em neuropsiquiatria',
      created_at: nowIso,
    },
    {
      id: 3,
      user_id: DEMO_COLLEAGUE_2,
      congress_slug:
        'concardio-2027-ii-congresso-nacional-de-cardiologia-e-praticas-clinicas-avancadas-2027',
      interest_level: 'prioritario',
      proposed_topic: 'Prevenção primária e estratificação de risco',
      created_at: nowIso,
    },
  ];

  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const initialInvites: InviteToken[] = [
    {
      id: 'dev-inv-1',
      token: 'DRG-DEMO-4K8P-2M9Q',
      role: 'member',
      invited_label: 'Mariana Silva',
      invited_name: 'Mariana Silva',
      invited_institution: 'USP',
      invited_whatsapp: '(11) 98888-1234',
      created_by: DEV_USER_ID,
      used_by: null,
      used_at: null,
      expires_at: expires,
      created_at: nowIso,
    },
    {
      id: 'dev-inv-2',
      token: 'DRG-HLN9-3R7T-5W2X',
      role: 'member',
      invited_label: 'Helena Costa',
      invited_name: 'Helena Costa',
      invited_institution: 'FMUSP',
      invited_whatsapp: '(11) 97777-4321',
      created_by: DEV_USER_ID,
      used_by: DEMO_COLLEAGUE_1,
      used_at: nowIso,
      expires_at: expires,
      created_at: nowIso,
    },
  ];

  window.localStorage.setItem(KEY_PROFILES, JSON.stringify(initialProfiles));
  window.localStorage.setItem(KEY_INTERESTS, JSON.stringify(initialInterests));
  window.localStorage.setItem(KEY_INVITES, JSON.stringify(initialInvites));
  window.localStorage.setItem(KEY_VERSION, CURRENT_VERSION);
}

function ensureSeeded(): void {
  if (typeof window === 'undefined') return;

  if (window.localStorage.getItem(KEY_VERSION) !== CURRENT_VERSION) {
    seedDefaultData();
    return;
  }

  if (
    !window.localStorage.getItem(KEY_PROFILES) ||
    !window.localStorage.getItem(KEY_INTERESTS) ||
    !window.localStorage.getItem(KEY_INVITES)
  ) {
    seedDefaultData();
  }
}

export function isDevSessionActive(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.localStorage.getItem(KEY_SESSION));
}

export function getDevSession(): AppSession | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(KEY_SESSION);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AppSession;
  } catch {
    return null;
  }
}

export function signInDevAccount(email: string, password: string): boolean {
  const normEmail = email.trim().toLowerCase();
  if (normEmail === DEV_TEST_EMAIL && password === DEV_TEST_PASSWORD) {
    ensureSeeded();
    const session: AppSession = {
      user: { id: DEV_USER_ID, email: DEV_TEST_EMAIL },
      access_token: 'dev-local-token',
    };
    window.localStorage.setItem(KEY_SESSION, JSON.stringify(session));
    return true;
  }
  return false;
}

export function signOutDevAccount(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(KEY_SESSION);
}

export function getDevAllProfiles(): MemberProfile[] {
  ensureSeeded();
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY_PROFILES) || '[]') as Partial<MemberProfile>[];
    return raw
      .filter((p): p is Partial<MemberProfile> & { user_id: string } => Boolean(p?.user_id))
      .map((p) => normalizeProfile(p));
  } catch {
    return [];
  }
}

export function getDevProfile(userId: string): MemberProfile | null {
  return getDevAllProfiles().find((p) => p.user_id === userId) ?? null;
}

export function saveDevProfile(
  profile: Omit<MemberProfile, 'role' | 'created_at' | 'updated_at'> & { role?: MemberRole }
): MemberProfile {
  const all = getDevAllProfiles();
  const idx = all.findIndex((p) => p.user_id === profile.user_id);
  const now = new Date().toISOString();
  const existing = idx >= 0 ? all[idx] : null;
  const saved: MemberProfile = normalizeProfile({
    ...profile,
    role: existing?.role ?? 'admin',
    created_at: existing?.created_at ?? now,
    updated_at: now,
  });
  if (idx >= 0) {
    all[idx] = saved;
  } else {
    all.push(saved);
  }
  window.localStorage.setItem(KEY_PROFILES, JSON.stringify(all));
  return saved;
}

export function getDevGroupInterests(): MemberCongressInterest[] {
  ensureSeeded();
  try {
    return JSON.parse(
      window.localStorage.getItem(KEY_INTERESTS) || '[]'
    ) as MemberCongressInterest[];
  } catch {
    return [];
  }
}

export function saveDevCongressInterest(
  userId: string,
  congressSlug: string,
  level: InterestLevel,
  proposedTopic: string | null
): MemberCongressInterest {
  const list = getDevGroupInterests();
  const idx = list.findIndex(
    (i) => i.user_id === userId && i.congress_slug === congressSlug
  );
  const item: MemberCongressInterest = {
    id: idx >= 0 ? list[idx].id : Date.now(),
    user_id: userId,
    congress_slug: congressSlug,
    interest_level: level,
    proposed_topic: proposedTopic?.trim() || null,
    created_at: idx >= 0 ? list[idx].created_at : new Date().toISOString(),
  };
  if (idx >= 0) {
    list[idx] = item;
  } else {
    list.unshift(item);
  }
  window.localStorage.setItem(KEY_INTERESTS, JSON.stringify(list));
  return item;
}

export function removeDevCongressInterest(userId: string, congressSlug: string): void {
  const list = getDevGroupInterests().filter(
    (i) => !(i.user_id === userId && i.congress_slug === congressSlug)
  );
  window.localStorage.setItem(KEY_INTERESTS, JSON.stringify(list));
}

export function batchAddDevCongressInterests(
  userId: string,
  slugs: string[],
  level: InterestLevel
): void {
  for (const slug of slugs) {
    saveDevCongressInterest(userId, slug, level, null);
  }
}

export function getDevInvites(): InviteToken[] {
  ensureSeeded();
  try {
    return JSON.parse(window.localStorage.getItem(KEY_INVITES) || '[]') as InviteToken[];
  } catch {
    return [];
  }
}

export function lookupDevInvite(token: string): InviteToken | null {
  const norm = token.trim().toUpperCase();
  if (!norm) return null;
  const match = getDevInvites().find((i) => i.token.toUpperCase() === norm);
  if (!match) return null;
  if (match.used_at) return null;
  if (match.expires_at && new Date(match.expires_at).getTime() <= Date.now()) return null;
  return match;
}

export function createDevInvite(payload: {
  invitedName?: string;
  invitedInstitution?: string;
  invitedWhatsapp?: string;
  invitedLabel?: string;
  role?: MemberRole;
  expiresInDays?: number;
}): InviteToken {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(12);
  window.crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  const token = `DRG-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
  const days = payload.expiresInDays && payload.expiresInDays > 0 ? payload.expiresInDays : 30;
  const now = new Date();
  const invitedName = (payload.invitedName ?? payload.invitedLabel ?? '').trim() || null;
  const inv: InviteToken = {
    id: `dev-inv-${Date.now()}`,
    token,
    role: payload.role === 'admin' ? 'admin' : 'member',
    invited_label: invitedName,
    invited_name: invitedName,
    invited_institution: payload.invitedInstitution?.trim() || null,
    invited_whatsapp: payload.invitedWhatsapp?.trim() || null,
    created_by: DEV_USER_ID,
    used_by: null,
    used_at: null,
    expires_at: new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString(),
    created_at: now.toISOString(),
  };
  const all = [inv, ...getDevInvites()];
  window.localStorage.setItem(KEY_INVITES, JSON.stringify(all));
  return inv;
}

export function revokeDevInvite(id: string): boolean {
  const all = getDevInvites();
  const next = all.filter((i) => !(i.id === id && !i.used_at));
  if (next.length === all.length) return false;
  window.localStorage.setItem(KEY_INVITES, JSON.stringify(next));
  return true;
}
