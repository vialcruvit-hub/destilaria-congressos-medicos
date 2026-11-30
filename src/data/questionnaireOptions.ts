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
    id: 'Publicação contínua em periódicos revisados por pares',
    title: 'Publicar em periódicos indexados',
    hint: 'Construir produção científica regular e com rigor metodológico.',
  },
  {
    id: 'Submissão de resumos e apresentações em congressos',
    title: 'Submeter e apresentar em congressos',
    hint: 'Consolidar resultados preliminares e relatos em eventos estratégicos.',
  },
  {
    id: 'Domínio prático de metodologia científica e bioestatística',
    title: 'Aprimorar metodologia na prática',
    hint: 'Desenvolver autonomia em desenho de estudo, PRISMA e análise.',
  },
  {
    id: 'Exploração temática interdisciplinar antes de definição de carreira',
    title: 'Explorar linhas e especialidades',
    hint: 'Colaborar em temas transversais antes de restringir o foco clínico.',
  },
  {
    id: 'Coordenação de projetos e autoria principal (CRediT)',
    title: 'Liderar protocolos e manuscritos',
    hint: 'Coordenar cronogramas, pactuar autoria e conduzir submissões.',
  },
  {
    id: 'Integração multicêntrica entre serviços e instituições',
    title: 'Colaboração multicêntrica',
    hint: 'Conectar casuísticas, orientadores e bases entre diferentes serviços.',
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
  { id: 'Revisão sistemática com meta-análise', hint: 'Protocolo PROSPERO, triagem cega e síntese quantitativa' },
  { id: 'Revisão de escopo / narrativa estruturada', hint: 'Mapeamento abrangente de evidências e lacunas' },
  { id: 'Estudo observacional com dados hospitalares', hint: 'Coorte, caso-controle ou transversal em serviço clínico' },
  { id: 'Bases públicas secundárias (DATASUS / SIM / SIH)', hint: 'Séries temporais e análises epidemiológicas populacionais' },
  { id: 'Relato de caso ou série clínica', hint: 'Casos raros com revisão bibliográfica estruturada' },
  { id: 'Estudo transversal / inquérito estruturado', hint: 'Aplicação validada de questionários em populações-alvo' },
  { id: 'Pesquisa translacional / experimental', hint: 'Bancada, biomarcadores ou modelos pré-clínicos' },
  { id: 'Validação de IA e ciência de dados clínicos', hint: 'Modelagem preditiva, NLP e auditoria TRIPOD+AI' },
  { id: 'Ensaio clínico / protocolo intervencionista', hint: 'Desenho prospectivo randomizado ou quase-experimental' },
  { id: 'Resumo expandido para anais de congresso', hint: 'Comunicação científica concisa para submissão rápida' },
];

export const EXPERIENCE_LEVELS = [
  {
    key: 'A',
    id: 'Sem experiência prévia em publicação científica',
    title: 'Iniciante na produção científica',
    hint: 'Ainda não participou de manuscritos, com disposição para capacitação estruturada.',
  },
  {
    key: 'B',
    id: 'Participação em coletas ou resumos sem artigo completo publicado',
    title: 'Experiência inicial em coletas e anais',
    hint: 'Já colaborou em ligas acadêmicas, pôsteres ou coleta preliminar de dados.',
  },
  {
    key: 'C',
    id: '1 a 2 artigos submetidos ou publicados',
    title: 'Experiência intermediária',
    hint: 'Familiarizado com fluxo IMRaD, normas de periódicos e submissão editorial.',
  },
  {
    key: 'D',
    id: '3+ publicações indexadas com domínio do ciclo completo',
    title: 'Pesquisador(a) autônomo(a)',
    hint: 'Experiência consolidada em desenho, redação, revisão por pares e resposta ao revisor.',
  },
  {
    key: 'E',
    id: 'Atuação em orientação metodológica, revisão editorial ou bioestatística',
    title: 'Referência metodológica / sênior',
    hint: 'Capacidade de supervisionar protocolos, validar desenhos e auditar análises.',
  },
];

export interface PipelineCompetencyGroup {
  phaseNumber: number;
  phaseTitle: string;
  standardRef: string;
  skills: string[];
}

export const PIPELINE_COMPETENCY_GROUPS: PipelineCompetencyGroup[] = [
  {
    phaseNumber: 1,
    phaseTitle: 'Fase 1 · Concepção, Protocolo & Ética',
    standardRef: 'PICO/FINER · PROSPERO · CEP/ICMJE',
    skills: [
      'Formulação de pergunta PICO/PECO e registro de protocolo (PROSPERO/OSF)',
      'Submissão ética ao CEP / Plataforma Brasil e pactuação de protocolo clínico',
    ],
  },
  {
    phaseNumber: 2,
    phaseTitle: 'Fase 2 · Busca Sistemática & Curadoria',
    standardRef: 'MeSH/Emtree · PRISMA-S · Rayyan',
    skills: [
      'Construção de strings booleanas (PubMed/MEDLINE, Embase, Scopus, LILACS)',
      'Desduplicação e triagem cega em pares (Rayyan / Covidence / Zotero)',
    ],
  },
  {
    phaseNumber: 3,
    phaseTitle: 'Fase 3 · Extração & Qualidade Metodológica',
    standardRef: 'RoB 2 · ROBINS-I · NOS · GRADE',
    skills: [
      'Modelagem de planilhas de extração e harmonização de variáveis clínicas',
      'Avaliação estruturada de risco de viés (RoB 2, ROBINS-I, NOS ou GRADE)',
    ],
  },
  {
    phaseNumber: 4,
    phaseTitle: 'Fase 4 · Bioestatística & Ciência de Dados',
    standardRef: 'R · Python · RevMan · DATASUS',
    skills: [
      'Bioestatística descritiva/inferencial e visualização científica (R, SPSS ou Stata)',
      'Meta-análise quantitativa ou programação em Python / extração DATASUS',
    ],
  },
  {
    phaseNumber: 5,
    phaseTitle: 'Fase 5 · Redação IMRaD & Checklists EQUATOR',
    standardRef: 'IMRaD · PRISMA · STROBE · CARE',
    skills: [
      'Redação científica estruturada em português segundo diretrizes EQUATOR',
      'Redação e revisão acadêmica avançada em língua inglesa',
    ],
  },
  {
    phaseNumber: 6,
    phaseTitle: 'Fase 6 · Submissão Editorial & Congressos',
    standardRef: 'ScholarOne · Editorial Manager · JCR',
    skills: [
      'Seleção de periódico-alvo, adequação de normas e carta ao editor (cover letter)',
      'Gestão de cronograma, resposta a revisores e apresentação em congressos',
    ],
  },
];

export const SKILLS_OPTIONS: string[] = PIPELINE_COMPETENCY_GROUPS.flatMap((g) => g.skills);

export const PREFERRED_ROLES_OPTIONS = [
  'Líder de Célula / 1º Autor — conceituação e integração do manuscrito',
  'Curador(a) de Evidências — strings booleanas, triagem cega e extração',
  'Analista Quantitativo — bioestatística, modelos, gráficos e risco de viés',
  'Redator(a) Científico — desenvolvimento de Introdução, Métodos e Discussão',
  'Revisor(a) Editorial — adequação EQUATOR, inglês acadêmico e referências',
  'Gestor(a) Operacional — prazos semanais, atas objetivas e controle de versões',
  'Apresentador(a) — elaboração de pôsteres e defesa oral em congressos',
];

export const WEEKLY_HOURS_OPTIONS = [
  { key: 'A', id: '1 a 2h por semana', hint: 'Dedicação focal para micro-entregas semanais.' },
  { key: 'B', id: '3 a 4h por semana', hint: 'Capacidade para integrar 1 célula ativa com regularidade.' },
  { key: 'C', id: '5 a 7h por semana', hint: 'Disponibilidade para liderar célula ou atuar em 1–2 frentes.' },
  { key: 'D', id: '8h+ por semana', hint: 'Alta disponibilidade para acelerar protocolo e redação.' },
  { key: 'E', id: 'Ciclos por sprints (fins de semana / recessos)', hint: 'Entregas concentradas em janelas programadas conforme plantões/provas.' },
];

export const PACE_OPTIONS = [
  'Metas semanais objetivas com entregas verificáveis',
  'Sprints concentrados em fins de semana ou períodos de recesso',
  'Foco exclusivo em 1 projeto por vez até a submissão',
  'Atuação paralela em 2 frentes complementares',
  'Comunicação assíncrona estruturada via e-mail e documentos compartilhados',
  'Reuniões quinzenais curtas (máx. 30 min) com pauta prévia',
];

export const RESOURCES_OPTIONS = [
  'Acesso a casuística clínica estruturada no serviço/hospital',
  'Acesso a prontuários eletrônicos ou bases institucionais',
  'Vínculo com orientador(a) docente disponível para supervisão sênior',
  'Experiência ou acesso facilitado ao Comitê de Ética (CEP)',
  'Acesso institucional a bases assinadas (Embase, Scopus, UpToDate, Web of Science)',
  'Infraestrutura computacional e domínio de automação em R/Python',
  'Inserção em ligas acadêmicas ou núcleos de coleta multicêntrica',
  'Disponibilidade concentrada em revisão bibliográfica e redação científica',
];

export const PET_PEEVES_OPTIONS = [
  'Evasão silenciosa de coautores após distribuição de tarefas',
  'Reuniões recorrentes sem pauta definida ou encaminhamento prático',
  'Desequilíbrio na carga efetiva de redação e revisão entre autores',
  'Ausência de cronograma e marcos de entrega desde o protocolo inicial',
  'Projetos superdimensionados sem viabilidade de conclusão em 8–12 semanas',
  'Indefinição prévia sobre critérios e ordem de autoria (ICMJE)',
  'Atrasos sucessivos na devolução de revisões críticas do manuscrito',
];

export const TRAVEL_OPTIONS = [
  { id: 'topo_viajar_brasil', label: 'Disponibilidade para deslocamento nacional mediante aceite de trabalho' },
  { id: 'topo_local_ou_online', label: 'Preferência por eventos regionais ou modalidades online' },
  { id: 'topo_internacional', label: 'Interesse em congressos internacionais para projetos de alto impacto' },
  { id: 'so_publicar_mesmo', label: 'Prioridade exclusiva em publicação em periódicos; participação presencial opcional' },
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

export const PIPELINE_PHASES = [
  {
    number: 1,
    title: 'Concepção & Protocolo',
    deliverable: 'Pergunta PICO/FINER fechada, registro PROSPERO/OSF ou submissão CEP + pacto ICMJE',
    tools: 'PICO · FINER · PROSPERO · Plataforma Brasil · ICMJE',
  },
  {
    number: 2,
    title: 'Busca & Curadoria',
    deliverable: 'Strings booleanas reproduzíveis e triagem dupla às cegas com cálculo de concordância',
    tools: 'PubMed · Embase · Scopus · LILACS · Rayyan / Covidence',
  },
  {
    number: 3,
    title: 'Extração & Risco de Viés',
    deliverable: 'Matriz padronizada de dados e avaliação metodológica auditada em dupla',
    tools: 'RoB 2 · ROBINS-I · Newcastle-Ottawa · GRADE',
  },
  {
    number: 4,
    title: 'Bioestatística & Visualização',
    deliverable: 'Scripts auditáveis, modelos estatísticos, forest plots e tabelas de evidência',
    tools: 'R (metafor) · Python · RevMan · Stata · DATASUS',
  },
  {
    number: 5,
    title: 'Redação IMRaD & EQUATOR',
    deliverable: 'Manuscrito completo em PT/EN validado pelo checklist metodológico correspondente',
    tools: 'PRISMA · STROBE · CARE · TRIPOD+AI · Zotero',
  },
  {
    number: 6,
    title: 'Submissão & Congressos',
    deliverable: 'Cover letter, submissão ao periódico-alvo, resposta a revisores e resumos para anais',
    tools: 'JCR · Scopus · ScholarOne · Editorial Manager',
  },
];

export const ORGANOGRAM_STRUCTURE = {
  coordination: {
    title: 'Coordenação Geral & Governança Científica',
    responsibilities:
      'Admissão nominal por convite, pacto prévio de autoria ICMJE, priorização estratégica de linhas e monitoramento de entregas.',
  },
  staffUnits: [
    {
      title: 'Núcleo Metodológico & Bioestatística',
      responsibilities:
        'Apoio transversal em desenho PICO/PECO, estratégias MeSH/Emtree, risco de viés e análise estatística em R/Python.',
    },
    {
      title: 'Núcleo de Revisão Editorial & Submissão',
      responsibilities:
        'Auditoria por checklists EQUATOR (PRISMA/STROBE/CARE), padronização de referências e adequação a periódicos e congressos.',
    },
  ],
  cellRoles: [
    {
      role: 'Líder de Célula / 1º Autor',
      credit: 'Conceptualization · Project Administration',
      duty: 'Coordena cronograma de 8–12 semanas, consolida versões e conduz a submissão.',
    },
    {
      role: 'Curador(a) de Evidências',
      credit: 'Investigation · Data Curation',
      duty: 'Executa busca booleana, remoção de duplicatas, triagem cega e extração tabular.',
    },
    {
      role: 'Analista Quantitativo / Dados',
      credit: 'Formal Analysis · Visualization',
      duty: 'Conduz análises estatísticas, meta-análises, tabelas e gráficos de publicação.',
    },
    {
      role: 'Redator(a) Científico',
      credit: 'Writing – Original Draft · Review & Editing',
      duty: 'Elabora seções IMRaD em conformidade com o checklist EQUATOR aplicável.',
    },
    {
      role: 'Revisor(a) Sênior / Orientador(a)',
      credit: 'Supervision · Validation',
      duty: 'Valida pertinência clínica, integridade metodológica e assina autoria correspondente/sênior.',
    },
  ],
};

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
