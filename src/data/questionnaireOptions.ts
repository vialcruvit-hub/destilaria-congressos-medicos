import type { MemberProfile, QuestionnaireData } from '../types/congresso';

export const EMPTY_QUESTIONNAIRE_DATA: QuestionnaireData = {
  orcid: '',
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
    orcid: typeof raw.orcid === 'string' ? raw.orcid : '',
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
    id: 'Publicar artigos com regularidade',
    title: 'Publicar artigos com regularidade',
    hint: 'Construir produção científica consistente em periódicos revisados por pares.',
  },
  {
    id: 'Submeter e apresentar em congressos',
    title: 'Submeter e apresentar em congressos',
    hint: 'Consolidar resumos, pôsteres e apresentações orais em eventos da área.',
  },
  {
    id: 'Aprender metodologia científica na prática',
    title: 'Aprender metodologia na prática',
    hint: 'Desenvolver autonomia em desenho de estudo, busca e análise estatística.',
  },
  {
    id: 'Explorar especialidades e temas clínicos',
    title: 'Explorar especialidades',
    hint: 'Participar de projetos variados para consolidar afinidade temática.',
  },
  {
    id: 'Coordenar projetos e liderar manuscritos',
    title: 'Liderar projetos e manuscritos',
    hint: 'Organizar cronogramas, dividir etapas e conduzir submissões.',
  },
  {
    id: 'Colaborar entre instituições e serviços',
    title: 'Parcerias entre instituições',
    hint: 'Integrar dados clínicos, casuísticas e orientadores de centros diferentes.',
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
  { id: 'Revisão sistemática com meta-análise', hint: 'Busca em bases, triagem cega e síntese estatística' },
  { id: 'Revisão narrativa / de escopo', hint: 'Mapeamento amplo de evidências e atualização clínica' },
  { id: 'Estudo observacional com dados hospitalares', hint: 'Coorte, caso-controle ou transversal em serviço' },
  { id: 'Bases públicas secundárias (DATASUS / SIM / SIH)', hint: 'Séries temporais e análises epidemiológicas' },
  { id: 'Relato de caso ou série clínica', hint: 'Casos clínicos relevantes com discussão fundamentada' },
  { id: 'Estudo transversal / questionário', hint: 'Aplicação estruturada de inquéritos em populações' },
  { id: 'Pesquisa experimental / laboratorial', hint: 'Estudos de bancada, biomarcadores ou modelos' },
  { id: 'IA e ciência de dados médicos', hint: 'Modelos preditivos, NLP ou visão computacional' },
  { id: 'Ensaio clínico / intervenção', hint: 'Estudos prospectivos comparativos' },
  { id: 'Resumo para congresso médico', hint: 'Comunicação científica concisa para anais' },
];

export const EXPERIENCE_LEVELS = [
  {
    key: 'A',
    id: 'Sem experiência prévia em publicação científica',
    title: 'Iniciante (do zero)',
    hint: 'Ainda não participou de artigos, com disposição para aprender as etapas.',
  },
  {
    key: 'B',
    id: 'Já ajudei em coletas ou resumos, sem artigo publicado',
    title: 'Experiência inicial',
    hint: 'Participou de ligas acadêmicas, coleta ou resumos de congresso.',
  },
  {
    key: 'C',
    id: '1 a 2 artigos submetidos ou publicados',
    title: 'Intermediário',
    hint: 'Já passou pelas etapas de escrita, formatação e submissão.',
  },
  {
    key: 'D',
    id: '3+ artigos publicados',
    title: 'Experiente',
    hint: 'Domina estrutura IMRaD, normas editoriais e revisão por pares.',
  },
  {
    key: 'E',
    id: 'Experiência avançada / revisão ou orientação',
    title: 'Referência técnica',
    hint: 'Capacidade de revisar desenhos metodológicos e orientar colegas.',
  },
];

export const SKILLS_OPTIONS = [
  'Formular pergunta de pesquisa e estruturar protocolo',
  'Busca sistematizada em bases (PubMed, Embase, Scopus)',
  'Triagem e extração de dados (Rayyan, Covidence, Excel)',
  'Avaliação de qualidade metodológica e risco de viés',
  'Análise estatística e gráficos (R, Python, SPSS ou Stata)',
  'Meta-análise quantitativa',
  'Redação científica em português',
  'Redação e revisão em inglês',
  'Formatação, tabelas e referências (Zotero / Mendeley)',
  'Submissão a periódicos e organização de prazos',
];

export const PREFERRED_ROLES_OPTIONS = [
  'Propor ideias e desenhar a pergunta de pesquisa',
  'Realizar busca bibliográfica e triagem de artigos',
  'Extrair dados e organizar planilhas/tabelas',
  'Redigir Introdução e Discussão',
  'Conduzir análise estatística e figuras',
  'Revisar texto, inglês e conformidade editorial',
  'Organizar cronograma e acompanhar entregas',
  'Apresentar o trabalho em congressos',
];

export const WEEKLY_HOURS_OPTIONS = [
  { key: 'A', id: '1 a 2h por semana', hint: 'Dedicação focal para micro-entregas semanais.' },
  { key: 'B', id: '3 a 4h por semana', hint: 'Permite atuar com regularidade em 1 projeto.' },
  { key: 'C', id: '5 a 7h por semana', hint: 'Disponibilidade para conduzir ou atuar em 1–2 frentes.' },
  { key: 'D', id: '8h+ por semana', hint: 'Alta disponibilidade para acelerar entregas.' },
  { key: 'E', id: 'Ciclos por sprints (fins de semana / recessos)', hint: 'Entregas concentradas conforme plantões e provas.' },
];

export const PACE_OPTIONS = [
  'Metas semanais curtas com prazo definido',
  'Sprints focados em fins de semana ou recessos',
  'Foco em 1 projeto por vez até submissão',
  'Atuação paralela em até 2 projetos',
  'Comunicação assíncrona por e-mail e documentos compartilhados',
  'Reuniões curtas apenas quando necessário',
];

export const RESOURCES_OPTIONS = [
  'Acesso a casos clínicos no serviço/hospital',
  'Acesso a prontuários ou bancos de dados locais',
  'Contato com orientador(a) disponível para supervisão',
  'Experiência ou acesso ao Comitê de Ética (CEP)',
  'Acesso institucional a bases assinadas (Embase, Scopus, UpToDate)',
  'Conhecimento técnico em programação / automação',
  'Inserção em ligas acadêmicas para coleta',
  'Foco principal em revisão bibliográfica e escrita',
];

export const TRAVEL_OPTIONS = [
  { id: 'topo_viajar_brasil', label: 'Disponibilidade para viajar no Brasil com trabalho aprovado' },
  { id: 'topo_local_ou_online', label: 'Preferência por eventos locais ou participação online' },
  { id: 'topo_internacional', label: 'Interesse em congressos internacionais' },
  { id: 'so_publicar_mesmo', label: 'Foco prioritário em publicar artigos em periódicos' },
];

export const MODALIDADES_OPTIONS = [
  { id: 'presencial', label: 'Presencial' },
  { id: 'online', label: 'Online' },
  { id: 'hibrido', label: 'Híbrido' },
];

export const SCOPES_OPTIONS = [
  { id: 'nacional', label: 'Nacionais' },
  { id: 'internacional', label: 'Internacionais' },
];

export const YEARS_OPTIONS = ['2026', '2027', '2028'];

export function isInstitutionalEmailHint(email: string | null | undefined): boolean {
  if (!email) return false;
  const domain = email.trim().toLowerCase().split('@')[1] || '';
  return (
    domain.endsWith('.edu.br') ||
    domain.endsWith('.edu') ||
    domain.includes('.usp.br') ||
    domain.includes('.unifesp.br') ||
    domain.includes('.unicamp.br') ||
    domain.includes('.unesp.br') ||
    domain.includes('.ufrj.br') ||
    domain.includes('.ufmg.br') ||
    domain.includes('gov.br')
  );
}

export function computeProfileProgress(p: MemberProfile): {
  answered: number;
  total: number;
  percent: number;
} {
  const q = normalizeQuestionnaireData(p.questionnaire_data);
  const checks = [
    Boolean(p.publication_email && p.publication_email.includes('@')),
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
