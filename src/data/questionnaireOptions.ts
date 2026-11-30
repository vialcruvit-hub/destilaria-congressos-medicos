import type { MemberProfile, QuestionnaireData } from '../types/congresso';

export const EMPTY_QUESTIONNAIRE_DATA: QuestionnaireData = {
  intentions: [],
  study_types_liked: [],
  study_types_disliked: [],
  experience_level: null,
  past_experience_note: '',
  skills_have: [],
  skills_want_to_learn: [],
  preferred_roles: [],
  weekly_hours: null,
  pace_preferences: [],
  available_resources: [],
  resources_note: '',
  group_pet_peeves: [],
  pet_peeves_note: '',
  travel_disposition: null,
  dream_topics: '',
  radar_projects: '',
  ideal_group_vision: '',
};

export function normalizeQuestionnaireData(
  raw?: Partial<QuestionnaireData> | null
): QuestionnaireData {
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY_QUESTIONNAIRE_DATA };
  }
  return {
    intentions: Array.isArray(raw.intentions) ? raw.intentions : [],
    study_types_liked: Array.isArray(raw.study_types_liked) ? raw.study_types_liked : [],
    study_types_disliked: Array.isArray(raw.study_types_disliked) ? raw.study_types_disliked : [],
    experience_level: typeof raw.experience_level === 'string' ? raw.experience_level : null,
    past_experience_note: typeof raw.past_experience_note === 'string' ? raw.past_experience_note : '',
    skills_have: Array.isArray(raw.skills_have) ? raw.skills_have : [],
    skills_want_to_learn: Array.isArray(raw.skills_want_to_learn) ? raw.skills_want_to_learn : [],
    preferred_roles: Array.isArray(raw.preferred_roles) ? raw.preferred_roles : [],
    weekly_hours: typeof raw.weekly_hours === 'string' ? raw.weekly_hours : null,
    pace_preferences: Array.isArray(raw.pace_preferences) ? raw.pace_preferences : [],
    available_resources: Array.isArray(raw.available_resources) ? raw.available_resources : [],
    resources_note: typeof raw.resources_note === 'string' ? raw.resources_note : '',
    group_pet_peeves: Array.isArray(raw.group_pet_peeves) ? raw.group_pet_peeves : [],
    pet_peeves_note: typeof raw.pet_peeves_note === 'string' ? raw.pet_peeves_note : '',
    travel_disposition: typeof raw.travel_disposition === 'string' ? raw.travel_disposition : null,
    dream_topics: typeof raw.dream_topics === 'string' ? raw.dream_topics : '',
    radar_projects: typeof raw.radar_projects === 'string' ? raw.radar_projects : '',
    ideal_group_vision: typeof raw.ideal_group_vision === 'string' ? raw.ideal_group_vision : '',
  };
}

export const ACADEMIC_STAGES = [
  'Graduação (ciclo básico / clínico)',
  'Internato',
  'Médico(a) generalista',
  'Residência Médica',
  'Pós-graduação / Mestrado / Doutorado',
  'Médico(a) especialista / Pesquisador(a)',
];

export const INTENTIONS_OPTIONS = [
  {
    id: 'Publicar artigos para currículo / residência',
    title: 'Publicar artigos com constância',
    hint: 'Ganhar volume e consistência real de publicações.',
  },
  {
    id: 'Apresentar trabalhos em congressos',
    title: 'Apresentar em congressos',
    hint: 'Submeter resumos, pôsteres e apresentações orais juntos.',
  },
  {
    id: 'Aprender metodologia científica na prática',
    title: 'Aprender metodologia na prática',
    hint: 'Dominar escrita científica, revisão sistemática ou estatística.',
  },
  {
    id: 'Explorar especialidades antes de escolher',
    title: 'Explorar especialidades',
    hint: 'Testar temas diferentes antes de bater o martelo na carreira.',
  },
  {
    id: 'Liderar linhas ou coordenar projetos',
    title: 'Liderar projetos e frentes',
    hint: 'Organizar cronogramas, dividir tarefas e puxar entregas.',
  },
  {
    id: 'Parcerias entre instituições diferentes',
    title: 'Troca entre faculdades e serviços',
    hint: 'Conectar dados, orientadores e ligas de hospitais diferentes.',
  },
];

export const EXTRA_THEMES = [
  'Inteligência Artificial em Saúde',
  'Saúde Pública e Epidemiologia',
  'Educação Médica',
  'Medicina Baseada em Evidências',
  'Cirurgia Minimamente Invasiva',
  'Cuidados Paliativos',
  'Medicina Esportiva',
];

export const STUDY_TYPES_OPTIONS = [
  { id: 'Revisão sistemática com meta-análise', hint: 'Triagem, extração, estatística e PRISMA' },
  { id: 'Revisão narrativa / de escopo', hint: 'Mapeamento rápido de literatura ou estado da arte' },
  { id: 'Estudo observacional com dados hospitalares', hint: 'Coorte, transversal ou prontuários locais' },
  { id: 'Banco de dados públicos (DATASUS / SIM / SIH)', hint: 'Série temporal ou análise epidemiológica' },
  { id: 'Relato de caso ou série de casos', hint: 'Casos clínicos incomuns do hospital ou liga' },
  { id: 'Estudo qualitativo / questionário', hint: 'Percepção de pacientes, médicos ou estudantes' },
  { id: 'Pesquisa experimental / bancada', hint: 'Laboratório, biomarcadores ou modelos animais' },
  { id: 'Validação de IA / ciência de dados médicos', hint: 'Modelos preditivos, NLP ou visão computacional' },
  { id: 'Ensaio clínico / intervenção', hint: 'Protocolo prospectivo com intervenção' },
  { id: 'Resumo expandido para congresso', hint: 'Entrega enxuta para submissão rápida em evento' },
];

export const EXPERIENCE_LEVELS = [
  {
    key: 'A',
    id: 'Nunca escrevi artigo (quero começar do zero)',
    title: 'Começando do zero',
    hint: 'Nunca participei de artigo, mas tenho vontade de aprender no grupo.',
  },
  {
    key: 'B',
    id: 'Já ajudei em coletas ou resumos, sem artigo publicado',
    title: 'Primeiros passos',
    hint: 'Já ajudei em coleta, resumo de congresso ou liga acadêmica.',
  },
  {
    key: 'C',
    id: 'Tenho 1 a 2 publicações ou já liderei resumo',
    title: 'Intermediário',
    hint: 'Já passei por leitura, escrita e submissão de 1 ou 2 trabalhos.',
  },
  {
    key: 'D',
    id: 'Tenho 3+ artigos publicados e domino o fluxo',
    title: 'Experiente',
    hint: 'Conheço bem estrutura IMRaD, normas e revisão de pares.',
  },
  {
    key: 'E',
    id: 'Já oriento ou reviso artigos e estatística',
    title: 'Referência técnica',
    hint: 'Consigo revisar desenhos metodológicos ou guiar outros colegas.',
  },
];

export const SKILLS_OPTIONS = [
  'Busca sistematizada (PubMed / Embase / Scopus)',
  'Triagem no Rayyan / Covidence',
  'Redação científica em português',
  'Redação científica em inglês',
  'Estatística básica e gráficos',
  'Meta-análise (R / RevMan / Stata)',
  'Python / ciência de dados / scraping',
  'Submissão ao CEP / Plataforma Brasil',
  'Formatação ABNT / Vancouver e figuras',
  'Gestão de prazos e organização do time',
];

export const PREFERRED_ROLES_OPTIONS = [
  'Propor ideias e desenhar a pergunta (PICO)',
  'Fazer busca e seleção de artigos',
  'Extrair dados e montar tabelas',
  'Escrever introdução e discussão',
  'Cuidar da análise estatística / código',
  'Revisar texto, coerência e inglês',
  'Organizar prazos e cobrar entregas com leveza',
  'Apresentar o trabalho no congresso',
];

export const WEEKLY_HOURS_OPTIONS = [
  { key: 'A', id: '1 a 2h por semana', hint: 'Ritmo bem leve, focado em micro-tarefas.' },
  { key: 'B', id: '3 a 4h por semana', hint: 'Dá para tocar 1 projeto ativo com constância.' },
  { key: 'C', id: '5 a 7h por semana', hint: 'Consigo liderar ou tocar 1–2 frentes simultâneas.' },
  { key: 'D', id: '8h+ por semana', hint: 'Alta disponibilidade atual para acelerar entregas.' },
  { key: 'E', id: 'Por sprints (férias / fins de semana)', hint: 'Flutua por provas/plantões, mas entrego em blocos.' },
];

export const PACE_OPTIONS = [
  'Prefiro metas semanais curtas com prazo claro',
  'Funciono melhor por sprints focados de fim de semana',
  'Quero tocar 1 projeto bem feito por vez',
  'Toparia participar de 2 projetos ao mesmo tempo',
  'Prefiro tudo resolvido de forma assíncrona no WhatsApp',
  'Gosto de call rápida quinzenal (30 min) para alinhar',
];

export const RESOURCES_OPTIONS = [
  'Tenho acesso a casos clínicos interessantes no hospital',
  'Tenho acesso a banco de dados / prontuários locais',
  'Conheço orientador(a) parceiro(a) disposto(a) a assinar',
  'Tenho facilidade para aprovar projeto no CEP local',
  'Tenho acesso institucional a periódicos / UpToDate / Embase',
  'Tenho computador bom / experiência com programação e automação',
  'Tenho acesso a ligas acadêmicas para ajudar em coleta',
  'Ainda não tenho acesso local — entro com leitura e escrita',
];

export const PET_PEEVES_OPTIONS = [
  'Pessoa que some do grupo sem avisar',
  'Reuniões longas sem pauta ou decisão prática',
  'Divisão injusta da carga de escrita e autoria',
  'Falta de prazo combinado desde o dia 1',
  'Projeto grande demais que trava antes de começar',
  'Disputa por ordem de autoria não combinada antes',
  'Falta de retorno de quem ficou de revisar',
];

export const TRAVEL_OPTIONS = [
  { id: 'topo_viajar_brasil', label: 'Topo viajar pelo Brasil se tiver trabalho aprovado' },
  { id: 'topo_local_ou_online', label: 'Prefiro eventos na minha cidade/estado ou online' },
  { id: 'topo_internacional', label: 'Topo até congresso internacional se o projeto engrenar' },
  { id: 'so_publicar_mesmo', label: 'Foco principal em publicar; ir presencialmente é bônus' },
];

export const MODALIDADES_OPTIONS = [
  { id: 'presencial', label: 'Presencial' },
  { id: 'online', label: 'Online' },
  { id: 'hibrido', label: 'Híbrido' },
];

export const SCOPES_OPTIONS = [
  { id: 'nacional', label: 'No Brasil' },
  { id: 'internacional', label: 'Internacionais' },
];

export const YEARS_OPTIONS = ['2026', '2027', '2028'];

export function normalizeWhatsAppDigits(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  if (digits.length < 8) return null;
  if (digits.length <= 11 && !digits.startsWith('55')) {
    return `55${digits}`;
  }
  return digits;
}

export function computeProfileProgress(p: MemberProfile): {
  answered: number;
  total: number;
  percent: number;
} {
  const q = normalizeQuestionnaireData(p.questionnaire_data);
  const checks = [
    Boolean(p.academic_stage),
    q.intentions.length > 0,
    p.areas_of_interest.length > 0,
    p.disliked_areas.length > 0,
    q.study_types_liked.length + q.study_types_disliked.length > 0,
    Boolean(q.experience_level),
    q.skills_have.length + q.skills_want_to_learn.length > 0,
    q.preferred_roles.length > 0,
    Boolean(q.weekly_hours),
    q.available_resources.length > 0 || Boolean(q.resources_note.trim()),
    q.group_pet_peeves.length > 0 || Boolean(q.pet_peeves_note.trim()),
    Boolean(q.dream_topics.trim() || q.radar_projects.trim() || q.ideal_group_vision.trim()),
  ];
  const answered = checks.filter(Boolean).length;
  const total = checks.length;
  return {
    answered,
    total,
    percent: Math.round((answered / total) * 100),
  };
}
