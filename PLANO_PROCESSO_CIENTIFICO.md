# Plano Operacional & Processo Científico — Cachaça Research Group

Documento de governança metodológica, organograma operacional e esteira de produção científica do **Cachaça Research Group**, estruturado a partir de diretrizes internacionais de escrita biomédica e colaboração científica (**CRediT** — *Contributor Roles Taxonomy*, **ICMJE** — *International Committee of Medical Journal Editors*, **EQUATOR Network** e estrutura **IMRaD**).

---

## 1. Fundamentos de Produtividade em Grupos de Escrita Médica

A literatura sobre grupos colaborativos de pesquisa clínica aponta quatro causas principais de estagnação em manuscritos multi-institucionais:
1. **Assimetria de expectativas de autoria** quando critérios e papéis não são pactuados antes da coleta.
2. **Gargalos técnicos isolados** (ex.: múltiplos autores para redação narrativa, nenhum com domínio de estratégia de busca MeSH/Emtree ou análise estatística).
3. **Escopo superdimensionado na concepção**, impedindo fechamento em ciclos de 8 a 12 semanas.
4. **Ruptura de rastreabilidade de contatos institucionais** (troca de domínio acadêmico após formatura/residência), mitigada pela adoção de **e-mail oficial pessoal perene** para submissões e **ORCID iD** desde o primeiro projeto.

---

## 2. Organograma Real do Cachaça Research Group

```mermaid
flowchart TD
    CG["Coordenação Geral & Governança Científica<br/>Convites nominais · Pacto ICMJE · Priorização de pautas"]
    CM["Núcleo Metodológico & Bioestatística<br/>Desenho PICO/PECO · Busca MeSH/Emtree · R / Python / Stata"]
    CR["Núcleo de Revisão Editorial & Submissão<br/>Checklists EQUATOR · Inglês acadêmico · Periódicos & Congressos"]
    CT["Células Temáticas de Escrita (3 a 5 pesquisadores por projeto)"]

    R1["Líder de Célula / 1º Autor<br/>Cronograma · Consolidação do manuscrito"]
    R2["Curador(a) de Evidências<br/>Estratégia de busca · Triagem cega · Extração"]
    R3["Analista Quantitativo / Dados<br/>Planilhas · Estatística · Meta-análise · Figuras"]
    R4["Redator(a) Científico<br/>Introdução · Métodos · Discussão IMRaD"]
    R5["Revisor(a) Sênior / Orientador(a)<br/>Avaliação crítica · Validação clínica · Preprint/Periódico"]

    CG --> CM
    CG --> CR
    CG --> CT
    CM -. apoio transversal .-> CT
    CR -. auditoria EQUATOR .-> CT
    CT --> R1
    CT --> R2
    CT --> R3
    CT --> R4
    CT --> R5
```

### Papéis na Célula de Escrita (Mapeamento CRediT)

| Papel na Célula | Taxonomia CRediT Equivalente | Responsabilidade Central | Critério Mínimo ICMJE |
|---|---|---|---|
| **Líder de Célula / 1º Autor** | *Conceptualization, Project Administration, Writing – Original Draft* | Definir pergunta, pactuar prazos semanais, integrar versões e conduzir submissão | Contribuição intelectual substancial + aprovação final |
| **Curador(a) de Evidências** | *Investigation, Data Curation, Methodology* | Desenhar strings booleanas, executar triagem cega (Rayyan/Covidence) e tabular extração | Revisão crítica do conteúdo metodológico |
| **Analista Quantitativo / Dados** | *Formal Analysis, Software, Visualization* | Rodar estatística descritiva/inferencial, risco de viés e gráficos (R/Python/RevMan) | Responsabilidade pelos achados quantitativos |
| **Redator(a) Científico** | *Writing – Original Draft, Writing – Review & Editing* | Estruturar seções IMRaD em português/inglês com rigor de estilo e referências | Redação e revisão crítica do manuscrito |
| **Revisor(a) Sênior / Orientador(a)** | *Supervision, Validation, Writing – Review & Editing* | Validar relevância clínica, aprovar desenho e assinar autoria sênior/correspondente | Supervisão científica e integridade dos dados |

---

## 3. Esteira de Produção em 6 Fases

```mermaid
flowchart LR
    F1["Fase 1<br/>Concepção & Protocolo"] --> F2["Fase 2<br/>Busca & Curadoria"]
    F2 --> F3["Fase 3<br/>Extração & Viés"]
    F3 --> F4["Fase 4<br/>Bioestatística & Visualização"]
    F4 --> F5["Fase 5<br/>Redação IMRaD & EQUATOR"]
    F5 --> F6["Fase 6<br/>Submissão & Congressos"]
```

| Fase | Entregável Concreto | Padrões & Ferramentas |
|---|---|---|
| **1. Concepção & Protocolo** | Pergunta PICO/PECO fechada, ordem preliminar de autoria pactuada e protocolo registrado | Critérios FINER, **PROSPERO** / **OSF**, **Plataforma Brasil (CEP)**, **ICMJE** |
| **2. Busca & Curadoria** | Estratégia booleana reproduzível, remoção de duplicatas e triagem dupla às cegas | **PubMed/MEDLINE**, **Embase**, **Scopus**, **LILACS**, **Rayyan** / **Covidence** |
| **3. Extração & Qualidade Metodológica** | Planilha padronizada de variáveis + matriz de risco de viés julgada em dupla | **RoB 2**, **ROBINS-I**, **Newcastle-Ottawa (NOS)**, **GRADE** |
| **4. Bioestatística & Ciência de Dados** | Código ou planilha auditável, tabelas de resultados e figuras de alta resolução | **R (meta/metafor)**, **Python (pandas/statsmodels)**, **RevMan**, **DATASUS** |
| **5. Redação IMRaD & Checklists EQUATOR** | Manuscrito completo revisado segundo guia do desenho, inglês acadêmico e citações limpas | **PRISMA 2020**, **STROBE**, **CARE**, **CONSORT**, **TRIPOD+AI**, **Zotero** |
| **6. Submissão, Peer Review & Congressos** | Cover letter, seleção de periódico (JCR/Scopus), respostas aos revisores e resumos | Carta ao editor, resposta ponto a ponto, submissão em congressos estratégicos |

---

## 4. Matriz de Competências ("Já Executo" × "Quero Desenvolver")

O formulário inicial capta exatamente **12 competências-chave distribuídas pelas 6 fases** (2 por fase), permitindo diagnósticos automáticos na aba **Respostas → Matriz de Competências**:

* **Coberto:** ≥ 1 pesquisador já domina a competência no grupo.
* **Pareamento Mentor–Aprendiz:** há simultaneamente quem já executa e quem deseja aprender na mesma célula.
* **Gargalo Crítico:** ninguém ainda domina a competência, sinalizando necessidade de capacitação ou apoio externo antes de abrir frentes dependentes dela.

---

## 5. Política de E-mail Oficial de Publicações

Para evitar perda de notificações de **ScholarOne**, **Editorial Manager**, **OJS**, **PROSPERO**, **ORCID** e portais de submissão de congressos após transições de vínculo institucional, o grupo adota um **e-mail oficial pessoal (não institucional)** informado diretamente na primeira etapa do formulário. Esse endereço é o identificador utilizado em folhas de rosto, cartas de submissão e atribuição de coautoria.
