import type {
  FeedPostCategory,
  GroupFeedPost,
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

const KEY_VERSION = 'crg_dev_version';
const CURRENT_VERSION = '3';
const KEY_SESSION = 'drg_dev_session';
const KEY_PROFILES = 'crg_dev_profiles';
const KEY_INTERESTS = 'crg_dev_interests';
const KEY_INVITES = 'crg_dev_invites';
const KEY_FEED = 'crg_dev_feed';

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
    publication_email: raw.publication_email ?? null,
    full_name: raw.full_name || 'Pesquisador(a)',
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
      publication_email: null,
      full_name: 'Pesquisador Teste (Admin)',
      role: 'admin',
      academic_stage: null,
      institution: 'Cachaça Research Group',
      whatsapp: null,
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
      email: 'helena.costa@fm.usp.br',
      publication_email: 'helena.costa.neuro@gmail.com',
      full_name: 'Dra. Helena Costa',
      role: 'member',
      academic_stage: 'Pós-graduação / Mestrado / Doutorado',
      institution: 'FMUSP',
      whatsapp: null,
      areas_of_interest: ['Neurologia', 'Psiquiatria', 'Medicina da Dor', 'Inteligência Artificial em Saúde'],
      disliked_areas: ['Ortopedia e Traumatologia', 'Cirurgia Plástica'],
      preferred_modalities: ['presencial', 'online'],
      preferred_scopes: ['nacional'],
      preferred_years: ['2027'],
      research_goals: ['Revisão sistemática com meta-análise', 'Submeter e apresentar em congressos'],
      questionnaire_data: {
        orcid: '0000-0002-1825-0097',
        intentions: [
          'Publicação contínua em periódicos revisados por pares',
          'Domínio prático de metodologia científica e bioestatística',
        ],
        study_types_liked: [
          'Revisão sistemática com meta-análise',
          'Estudo observacional com dados hospitalares',
          'Estudo transversal / inquérito estruturado',
        ],
        study_types_disliked: ['Pesquisa translacional / experimental'],
        experience_level: '3+ publicações indexadas com domínio do ciclo completo',
        past_experience_note: 'Conduzi 2 revisões sistemáticas em cefaleias e cognição.',
        skills_have: [
          'Formulação de pergunta PICO/PECO e registro de protocolo (PROSPERO/OSF)',
          'Construção de strings booleanas (PubMed/MEDLINE, Embase, Scopus, LILACS)',
          'Desduplicação e triagem cega em pares (Rayyan / Covidence / Zotero)',
          'Avaliação estruturada de risco de viés (RoB 2, ROBINS-I, NOS ou GRADE)',
          'Redação e revisão acadêmica avançada em língua inglesa',
        ],
        skills_want_to_learn: [
          'Meta-análise quantitativa ou programação em Python / extração DATASUS',
          'Seleção de periódico-alvo, adequação de normas e carta ao editor (cover letter)',
        ],
        preferred_roles: [
          'Curador(a) de Evidências — strings booleanas, triagem cega e extração',
          'Redator(a) Científico — desenvolvimento de Introdução, Métodos e Discussão',
        ],
        weekly_hours: '3 a 4h por semana',
        pace_preferences: [
          'Metas semanais objetivas com entregas verificáveis',
          'Foco exclusivo em 1 projeto por vez até a submissão',
        ],
        available_resources: [
          'Vínculo com orientador(a) docente disponível para supervisão sênior',
          'Acesso institucional a bases assinadas (Embase, Scopus, UpToDate, Web of Science)',
        ],
        resources_note: 'Docente da neurologia clínica disponível para supervisão sênior em cognição.',
        group_pet_peeves: [
          'Evasão silenciosa de coautores após distribuição de tarefas',
          'Ausência de cronograma e marcos de entrega desde o protocolo inicial',
        ],
        pet_peeves_note: '',
        travel_disposition: 'topo_viajar_brasil',
        dream_topics: 'Interseção entre distúrbios do sono, dor crônica e biomarcadores digitais.',
        radar_projects: 'Revisão sistemática com registro PROSPERO sobre neuromodulação em dor crônica.',
        ideal_group_vision: 'Células de 3–4 pesquisadores com protocolo PROSPERO fechado na semana 1 e revisões semanais.',
      },
      notes: 'Linha de pesquisa em neurociência clínica e dor crônica.',
      onboarding_step: 13,
      onboarding_completed: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      user_id: DEMO_COLLEAGUE_2,
      email: 'rafael.mendes@unifesp.br',
      publication_email: 'rafael.mendes.rad@gmail.com',
      full_name: 'Dr. Rafael Mendes',
      role: 'member',
      academic_stage: 'Residência Médica',
      institution: 'UNIFESP',
      whatsapp: null,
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
      research_goals: [
        'Validação de IA e ciência de dados clínicos',
        'Publicação contínua em periódicos revisados por pares',
      ],
      questionnaire_data: {
        orcid: '0000-0003-4190-8821',
        intentions: [
          'Publicação contínua em periódicos revisados por pares',
          'Coordenação de projetos e autoria principal (CRediT)',
          'Integração multicêntrica entre serviços e instituições',
        ],
        study_types_liked: [
          'Validação de IA e ciência de dados clínicos',
          'Bases públicas secundárias (DATASUS / SIM / SIH)',
          'Estudo observacional com dados hospitalares',
        ],
        study_types_disliked: ['Relato de caso ou série clínica', 'Estudo transversal / inquérito estruturado'],
        experience_level: '1 a 2 artigos submetidos ou publicados',
        past_experience_note: 'Desenvolvimento de pipeline de segmentação de TC torácica em Python.',
        skills_have: [
          'Modelagem de planilhas de extração e harmonização de variáveis clínicas',
          'Bioestatística descritiva/inferencial e visualização científica (R, SPSS ou Stata)',
          'Meta-análise quantitativa ou programação em Python / extração DATASUS',
        ],
        skills_want_to_learn: [
          'Avaliação estruturada de risco de viés (RoB 2, ROBINS-I, NOS ou GRADE)',
          'Redação e revisão acadêmica avançada em língua inglesa',
        ],
        preferred_roles: [
          'Analista Quantitativo — bioestatística, modelos, gráficos e risco de viés',
          'Líder de Célula / 1º Autor — conceituação e integração do manuscrito',
        ],
        weekly_hours: '5 a 7h por semana',
        pace_preferences: [
          'Comunicação assíncrona estruturada via e-mail e documentos compartilhados',
          'Atuação paralela em 2 frentes complementares',
        ],
        available_resources: [
          'Acesso a prontuários eletrônicos ou bases institucionais',
          'Infraestrutura computacional e domínio de automação em R/Python',
        ],
        resources_note: 'Consigo extrair e estruturar séries históricas do DATASUS e gerar gráficos em R/Python.',
        group_pet_peeves: [
          'Reuniões recorrentes sem pauta definida ou encaminhamento prático',
          'Projetos superdimensionados sem viabilidade de conclusão em 8–12 semanas',
        ],
        pet_peeves_note: 'Prioridade para desenhos enxutos com protocolo definido antes da extração.',
        travel_disposition: 'topo_internacional',
        dream_topics: 'Acurácia diagnóstica de modelos multimodais na triagem de dor torácica e AVC.',
        radar_projects: 'Série temporal DATASUS de internações por insuficiência cardíaca + artigo para JPR 2027.',
        ideal_group_vision: 'Divisão CRediT explícita desde a reunião de abertura de cada protocolo.',
      },
      notes: 'Foco em imagem cardiovascular e inteligência artificial aplicada.',
      onboarding_step: 13,
      onboarding_completed: true,
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      user_id: DEMO_COLLEAGUE_3,
      email: 'lucas.ferreira@unicamp.br',
      publication_email: 'lucas.ferreira.md@gmail.com',
      full_name: 'Lucas Ferreira',
      role: 'member',
      academic_stage: 'Internato',
      institution: 'UNICAMP',
      whatsapp: null,
      areas_of_interest: ['Cardiologia', 'Cirurgia Geral e Digestiva', 'Medicina Intensiva', 'Cirurgia Minimamente Invasiva'],
      disliked_areas: ['Psiquiatria'],
      preferred_modalities: ['presencial', 'online'],
      preferred_scopes: ['nacional'],
      preferred_years: ['2026', '2027'],
      research_goals: [
        'Submissão de resumos e apresentações em congressos',
        'Publicação contínua em periódicos revisados por pares',
      ],
      questionnaire_data: {
        orcid: '',
        intentions: [
          'Publicação contínua em periódicos revisados por pares',
          'Submissão de resumos e apresentações em congressos',
          'Domínio prático de metodologia científica e bioestatística',
        ],
        study_types_liked: [
          'Relato de caso ou série clínica',
          'Resumo expandido para anais de congresso',
          'Revisão sistemática com meta-análise',
        ],
        study_types_disliked: ['Pesquisa translacional / experimental'],
        experience_level: 'Participação em coletas ou resumos sem artigo completo publicado',
        past_experience_note: 'Apresentação de 3 trabalhos na liga acadêmica de cirurgia do trauma.',
        skills_have: [
          'Redação científica estruturada em português segundo diretrizes EQUATOR',
          'Gestão de cronograma, resposta a revisores e apresentação em congressos',
        ],
        skills_want_to_learn: [
          'Construção de strings booleanas (PubMed/MEDLINE, Embase, Scopus, LILACS)',
          'Desduplicação e triagem cega em pares (Rayyan / Covidence / Zotero)',
          'Bioestatística descritiva/inferencial e visualização científica (R, SPSS ou Stata)',
        ],
        preferred_roles: [
          'Redator(a) Científico — desenvolvimento de Introdução, Métodos e Discussão',
          'Apresentador(a) — elaboração de pôsteres e defesa oral em congressos',
        ],
        weekly_hours: '3 a 4h por semana',
        pace_preferences: [
          'Metas semanais objetivas com entregas verificáveis',
          'Reuniões quinzenais curtas (máx. 30 min) com pauta prévia',
        ],
        available_resources: [
          'Acesso a casuística clínica estruturada no serviço/hospital',
          'Inserção em ligas acadêmicas ou núcleos de coleta multicêntrica',
        ],
        resources_note: 'Acesso à enfermaria cirúrgica do HC-UNICAMP com preceptoria colaborativa.',
        group_pet_peeves: [
          'Desequilíbrio na carga efetiva de redação e revisão entre autores',
          'Indefinição prévia sobre critérios e ordem de autoria (ICMJE)',
        ],
        pet_peeves_note: '',
        travel_disposition: 'topo_viajar_brasil',
        dream_topics: 'Desfechos em cirurgia minimamente invasiva de emergência e sepse abdominal.',
        radar_projects: 'Dois casos raros de abdome agudo vascular já autorizados pela chefia clínica.',
        ideal_group_vision: 'Ambiente técnico colaborativo com divisão clara de tarefas e entregas semanais.',
      },
      notes: 'Interesse em revisão sistemática e submissões para congressos de 2027.',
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
      proposed_topic: 'Acurácia diagnóstica de IA em TC cardíaca',
      created_at: nowIso,
    },
    {
      id: 2,
      user_id: DEMO_COLLEAGUE_1,
      congress_slug: 'brain-2027-congress-on-brain-behavior-and-emotions-2027',
      interest_level: 'escrever_artigo',
      proposed_topic: 'Biomarcadores cognitivos em dor crônica e neuropsiquiatria',
      created_at: nowIso,
    },
    {
      id: 3,
      user_id: DEMO_COLLEAGUE_2,
      congress_slug:
        'concardio-2027-ii-congresso-nacional-de-cardiologia-e-praticas-clinicas-avancadas-2027',
      interest_level: 'prioritario',
      proposed_topic: 'Estratificação de risco cardiovascular com séries DATASUS',
      created_at: nowIso,
    },
  ];

  const initialFeed: GroupFeedPost[] = [
    {
      id: 'feed-seed-1',
      user_id: DEMO_COLLEAGUE_1,
      author_name: 'Dra. Helena Costa',
      author_institution: 'FMUSP',
      author_email: 'helena.costa.neuro@gmail.com',
      category: 'chamada',
      title: 'Chamada para revisão sistemática em neuromodulação não invasiva e dor crônica',
      body: 'Buscando 2 coautores para triagem cega no Rayyan e 1 analista para síntese quantitativa em R. Protocolo PICO já rascunhado para registro no PROSPERO.',
      area: 'Neurologia',
      created_at: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
    },
    {
      id: 'feed-seed-2',
      user_id: DEMO_COLLEAGUE_2,
      author_name: 'Dr. Rafael Mendes',
      author_institution: 'UNIFESP',
      author_email: 'rafael.mendes.rad@gmail.com',
      category: 'proposta',
      title: 'Série temporal DATASUS em cardiologia para submissão no CONCARDIO 2027',
      body: 'Base SIH/DATASUS já estruturada em Python (2015–2025). Precisamos de 2 pesquisadores interessados em redação IMRaD (Introdução e Discussão) segundo STROBE.',
      area: 'Cardiologia',
      congress_slug:
        'concardio-2027-ii-congresso-nacional-de-cardiologia-e-praticas-clinicas-avancadas-2027',
      created_at: new Date(now.getTime() - 5 * 60 * 60 * 1000).toISOString(),
    },
  ];

  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const initialInvites: InviteToken[] = [
    {
      id: 'dev-inv-1',
      token: 'CRG-DEMO-4K8P-2M9Q',
      role: 'member',
      invited_label: 'Mariana Silva',
      invited_name: 'Mariana Silva',
      invited_institution: 'USP',
      invited_whatsapp: null,
      created_by: DEV_USER_ID,
      used_by: null,
      used_at: null,
      expires_at: expires,
      created_at: nowIso,
    },
    {
      id: 'dev-inv-2',
      token: 'CRG-HLN9-3R7T-5W2X',
      role: 'member',
      invited_label: 'Dra. Helena Costa',
      invited_name: 'Dra. Helena Costa',
      invited_institution: 'FMUSP',
      invited_whatsapp: null,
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
  window.localStorage.setItem(KEY_FEED, JSON.stringify(initialFeed));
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
    !window.localStorage.getItem(KEY_INVITES) ||
    !window.localStorage.getItem(KEY_FEED)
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
  const aliasNorm = norm === 'DRG-DEMO-4K8P-2M9Q' ? 'CRG-DEMO-4K8P-2M9Q' : norm;
  const match = getDevInvites().find((i) => i.token.toUpperCase() === aliasNorm);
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
  const token = `CRG-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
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

export function getDevFeedPosts(): GroupFeedPost[] {
  ensureSeeded();
  try {
    return JSON.parse(window.localStorage.getItem(KEY_FEED) || '[]') as GroupFeedPost[];
  } catch {
    return [];
  }
}

export function addDevFeedPost(input: {
  user_id: string;
  author_name: string;
  author_institution: string | null;
  author_email: string | null;
  category: FeedPostCategory;
  title: string;
  body: string;
  area: string;
  congress_slug?: string | null;
}): GroupFeedPost {
  const post: GroupFeedPost = {
    id: `feed-${Date.now()}`,
    ...input,
    created_at: new Date().toISOString(),
  };
  const next = [post, ...getDevFeedPosts()];
  window.localStorage.setItem(KEY_FEED, JSON.stringify(next));
  return post;
}
