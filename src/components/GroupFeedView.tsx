import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Mail,
  Plus,
  Send,
  Users,
} from 'lucide-react';
import type {
  Congresso,
  FeedPostCategory,
  GroupFeedPost,
  MemberCongressInterest,
  MemberProfile,
} from '../types/congresso';
import { EXTRA_THEMES } from '../data/questionnaireOptions';
import {
  INTEREST_LEVEL_LABEL,
  buildGoogleSearchUrl,
  formatDateRange,
} from '../lib/formatters';

interface GroupFeedViewProps {
  currentUserId: string;
  currentProfile: MemberProfile | null;
  profiles: MemberProfile[];
  congressos: Congresso[];
  interests: MemberCongressInterest[];
  feedPosts: GroupFeedPost[];
  availableThemes: { name: string; count: number }[];
  onCreatePost: (input: {
    category: FeedPostCategory;
    title: string;
    body: string;
    area: string;
    congress_slug?: string | null;
  }) => Promise<void>;
  onToggleInterest: (c: Congresso) => void;
  onOpenCongressDetail: (c: Congresso) => void;
}

type FeedFilter = 'tudo' | 'chamadas' | 'congressos' | 'linhas';

interface FeedStreamItem {
  id: string;
  sortKey: string;
  kind: 'post' | 'congress' | 'radar';
  area: string;
  post?: GroupFeedPost;
  congresso?: Congresso;
  congressInterests?: MemberCongressInterest[];
  researcher?: MemberProfile;
  radarTitle?: string;
  radarBody?: string;
}

export function GroupFeedView({
  currentUserId,
  currentProfile,
  profiles,
  congressos,
  interests,
  feedPosts,
  availableThemes,
  onCreatePost,
  onToggleInterest,
  onOpenCongressDetail,
}: GroupFeedViewProps) {
  const [filter, setFilter] = useState<FeedFilter>('tudo');
  const [composerOpen, setComposerOpen] = useState(false);
  const [category, setCategory] = useState<FeedPostCategory>('chamada');
  const [area, setArea] = useState(currentProfile?.areas_of_interest?.[0] || 'Cardiologia');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedEmailKey, setCopiedEmailKey] = useState<string | null>(null);

  const profileMap = useMemo(() => {
    const m = new Map<string, MemberProfile>();
    for (const p of profiles) m.set(p.user_id, p);
    return m;
  }, [profiles]);

  const congressMap = useMemo(() => {
    const m = new Map<string, Congresso>();
    for (const c of congressos) m.set(c.slug, c);
    return m;
  }, [congressos]);

  const areaOptions = useMemo(() => {
    const set = new Set<string>(EXTRA_THEMES);
    for (const t of availableThemes) {
      if (t.name && t.name !== 'Não informado') set.add(t.name);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [availableThemes]);

  const streamItems = useMemo(() => {
    const items: FeedStreamItem[] = [];

    for (const post of feedPosts) {
      items.push({
        id: `post-${post.id}`,
        sortKey: post.created_at,
        kind: 'post',
        area: post.area,
        post,
      });
    }

    const byCongress = new Map<string, MemberCongressInterest[]>();
    for (const int of interests) {
      const list = byCongress.get(int.congress_slug) ?? [];
      list.push(int);
      byCongress.set(int.congress_slug, list);
    }

    for (const [slug, cInts] of byCongress.entries()) {
      const c = congressMap.get(slug);
      if (!c) continue;
      const latest = cInts
        .map((i) => i.created_at || '')
        .sort()
        .reverse()[0];
      items.push({
        id: `cong-${slug}`,
        sortKey: latest || c.atualizado_em,
        kind: 'congress',
        area: c.tema_principal,
        congresso: c,
        congressInterests: cInts,
      });
    }

    for (const p of profiles) {
      const dream = p.questionnaire_data?.dream_topics?.trim();
      const radar = p.questionnaire_data?.radar_projects?.trim();
      if (!dream && !radar) continue;
      items.push({
        id: `radar-${p.user_id}`,
        sortKey: p.updated_at || p.created_at || '2026-01-01T00:00:00Z',
        kind: 'radar',
        area: p.areas_of_interest[0] || 'Multidisciplinar',
        researcher: p,
        radarTitle: radar ? 'Projeto no radar de submissão' : 'Linha de interesse proposta',
        radarBody: [dream, radar].filter(Boolean).join(' — '),
      });
    }

    return items
      .filter((it) => {
        if (filter === 'chamadas') return it.kind === 'post';
        if (filter === 'congressos') return it.kind === 'congress';
        if (filter === 'linhas') return it.kind === 'radar';
        return true;
      })
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [feedPosts, interests, congressMap, profiles, filter]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4 || body.trim().length < 6) return;
    setSubmitting(true);
    await onCreatePost({
      category,
      title: title.trim(),
      body: body.trim(),
      area: area.trim() || 'Geral',
    });
    setTitle('');
    setBody('');
    setComposerOpen(false);
    setSubmitting(false);
  };

  const copyEmail = async (key: string, email: string) => {
    await navigator.clipboard.writeText(email);
    setCopiedEmailKey(key);
    setTimeout(() => setCopiedEmailKey(null), 1800);
  };

  const filters: { id: FeedFilter; label: string }[] = [
    { id: 'tudo', label: 'Tudo no Feed' },
    { id: 'chamadas', label: 'Chamadas & Pautas' },
    { id: 'congressos', label: 'Congressos Sinalizados' },
    { id: 'linhas', label: 'Linhas dos Formulários' },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header aberto no canvas */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
            Feed Científico do Grupo
          </h1>
          <p className="mt-1 text-sm text-[#5C554C]">
            Chamadas abertas de coautoria, propostas registradas nos formulários e congressos
            priorizados para submissão.
          </p>
        </div>

        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={() => setComposerOpen((v) => !v)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl border-2 border-[#211F1C] bg-[#B7CC49] px-4 py-2.5 text-xs font-extrabold text-[#211F1C] shadow-[3px_3px_0px_#211F1C] hover:bg-[#A8BE38]"
        >
          <Plus className="h-4 w-4" />
          <span>{composerOpen ? 'Fechar formulário' : 'Nova proposta / chamada'}</span>
        </motion.button>
      </div>

      {/* Composer */}
      {composerOpen && (
        <motion.form
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          onSubmit={handlePublish}
          className="space-y-4 rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[5px_5px_0px_#211F1C]"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#211F1C]">Tipo</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as FeedPostCategory)}
                className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2 text-xs font-bold text-[#211F1C] focus:border-[#211F1C] focus:bg-white focus:outline-none"
              >
                <option value="chamada">Chamada de coautoria</option>
                <option value="proposta">Proposta de pauta / artigo</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#211F1C]">
                Especialidade / Área
              </label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2 text-xs font-bold text-[#211F1C] focus:border-[#211F1C] focus:bg-white focus:outline-none"
              >
                {areaOptions.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#211F1C]">
              Título da proposta ou chamada *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Revisão sistemática sobre marcadores preditivos em sepse abdominal"
              className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3.5 py-2 text-sm text-[#211F1C] focus:border-[#211F1C] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-[#211F1C]">
              Escopo, delineamento e papéis necessários *
            </label>
            <textarea
              rows={3}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Descreva a pergunta PICO preliminar, delineamento pretendido e quantos coautores / quais competências busca..."
              className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] p-3 text-sm text-[#211F1C] focus:border-[#211F1C] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#6B655B]">
              Publicado como{' '}
              <strong>{currentProfile?.full_name || 'Pesquisador(a)'}</strong>
              {currentProfile?.publication_email
                ? ` · ${currentProfile.publication_email}`
                : ''}
            </span>
            <motion.button
              whileTap={{ scale: 0.96 }}
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#211F1C] bg-[#B7CC49] px-4 py-2 text-xs font-extrabold text-[#211F1C] shadow-[2px_2px_0px_#211F1C] hover:bg-[#A8BE38]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitting ? 'Publicando...' : 'Publicar no Feed'}</span>
            </motion.button>
          </div>
        </motion.form>
      )}

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full border-2 px-3.5 py-1.5 text-xs font-bold transition-all ${
                active
                  ? 'border-[#211F1C] bg-[#211F1C] text-[#FAF7F1]'
                  : 'border-[#DDD4C4] bg-white text-[#5C554C] hover:border-[#211F1C] hover:text-[#211F1C]'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Feed Timeline */}
      {streamItems.length === 0 ? (
        <div className="rounded-3xl border-2 border-[#211F1C] bg-white p-10 text-center text-sm text-[#6B655B] shadow-[4px_4px_0px_#211F1C]">
          Nenhuma publicação encontrada nesta categoria ainda.
        </div>
      ) : (
        <div className="space-y-4">
          {streamItems.map((item) => {
            if (item.kind === 'post' && item.post) {
              const post = item.post;
              const contactEmail = post.author_email;
              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                          post.category === 'chamada'
                            ? 'border-[#211F1C] bg-[#B7CC49] text-[#211F1C]'
                            : 'border-[#211F1C] bg-[#F3D2A2] text-[#211F1C]'
                        }`}
                      >
                        {post.category === 'chamada' ? 'Chamada de Coautoria' : 'Proposta de Pauta'}
                      </span>
                      <span className="rounded-full bg-[#F2F6DF] px-2.5 py-0.5 text-[11px] font-bold text-[#211F1C]">
                        {post.area}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#8E8679]">
                      {new Date(post.created_at).toLocaleDateString('pt-BR')}
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-base sm:text-lg font-extrabold text-[#211F1C]">
                    {post.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#4B453E]">{post.body}</p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFE8DA] pt-3">
                    <div className="text-xs text-[#6B655B]">
                      <strong className="text-[#211F1C]">{post.author_name}</strong>
                      {post.author_institution ? ` · ${post.author_institution}` : ''}
                    </div>

                    {contactEmail && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyEmail(item.id, contactEmail)}
                          className="inline-flex items-center gap-1 rounded-xl border border-[#DCD3C4] bg-[#FAF7F1] px-2.5 py-1 text-xs font-bold text-[#211F1C] hover:border-[#211F1C]"
                        >
                          {copiedEmailKey === item.id ? (
                            <Check className="h-3.5 w-3.5 text-[#4E6115]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {copiedEmailKey === item.id ? 'E-mail copiado' : contactEmail}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                </motion.article>
              );
            }

            if (item.kind === 'congress' && item.congresso && item.congressInterests) {
              const c = item.congresso;
              const ints = item.congressInterests;
              const mine = ints.some((i) => i.user_id === currentUserId);
              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#211F1C] bg-[#FDF6E9] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#211F1C]">
                        <Users className="h-3 w-3 text-[#859D20]" />
                        {ints.length}{' '}
                        {ints.length === 1 ? 'pesquisador interessado' : 'pesquisadores interessados'}
                      </span>
                      <span className="rounded-full bg-[#F2F6DF] px-2.5 py-0.5 text-[11px] font-bold text-[#211F1C]">
                        {c.tema_principal}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenCongressDetail(c)}
                    className="mt-3 text-left font-display text-base font-extrabold text-[#211F1C] hover:underline"
                  >
                    {c.nome}
                  </button>
                  <div className="mt-1 text-xs text-[#6B655B]">
                    {formatDateRange(c)} · {c.local_formatado}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {ints.map((it) => {
                      const prof = profileMap.get(it.user_id);
                      return (
                        <span
                          key={it.user_id}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAF7F1] px-2.5 py-1 text-[11px] text-[#211F1C] ring-1 ring-[#E4DDD0]"
                        >
                          <strong>{prof?.full_name || 'Pesquisador(a)'}</strong>
                          <span className="text-[#6B655B]">
                            · {INTEREST_LEVEL_LABEL[it.interest_level]}
                          </span>
                          {it.proposed_topic && (
                            <span className="italic text-[#4E6115]">
                              &ldquo;{it.proposed_topic}&rdquo;
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EFE8DA] pt-3">
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => onToggleInterest(c)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#211F1C] px-3 py-1.5 text-xs font-extrabold transition-colors ${
                        mine
                          ? 'bg-[#B7CC49] text-[#211F1C]'
                          : 'bg-white text-[#211F1C] hover:bg-[#FAF7F1]'
                      }`}
                    >
                      <Bookmark className={`h-3.5 w-3.5 ${mine ? 'fill-[#211F1C]' : ''}`} />
                      <span>{mine ? 'Interesse registrado' : 'Sinalizar interesse'}</span>
                    </motion.button>

                    <a
                      href={buildGoogleSearchUrl(c)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DCD3C4] bg-[#FDF6E9] px-3 py-1.5 text-xs font-bold text-[#211F1C] hover:border-[#211F1C]"
                    >
                      <span>Pesquisar no Google</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </motion.article>
              );
            }

            if (item.kind === 'radar' && item.researcher) {
              const p = item.researcher;
              const officialEmail = p.publication_email || p.email;
              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-3xl border-2 border-[#211F1C] bg-white p-5 shadow-[4px_4px_0px_#211F1C]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-[#DCD3C4] bg-[#FAF7F1] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#5C554C]">
                        {item.radarTitle}
                      </span>
                      <span className="rounded-full bg-[#F2F6DF] px-2.5 py-0.5 text-[11px] font-bold text-[#211F1C]">
                        {item.area}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#211F1C]">{item.radarBody}</p>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE8DA] pt-3">
                    <div className="text-xs text-[#6B655B]">
                      <strong className="text-[#211F1C]">{p.full_name}</strong>
                      {[p.institution, p.academic_stage].filter(Boolean).length > 0 &&
                        ` · ${[p.institution, p.academic_stage].filter(Boolean).join(' · ')}`}
                    </div>

                    {officialEmail && (
                      <button
                        type="button"
                        onClick={() => copyEmail(item.id, officialEmail)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCD3C4] bg-[#FAF7F1] px-2.5 py-1 text-xs font-bold text-[#211F1C] hover:border-[#211F1C]"
                      >
                        {copiedEmailKey === item.id ? (
                          <Check className="h-3.5 w-3.5 text-[#4E6115]" />
                        ) : (
                          <Mail className="h-3.5 w-3.5 text-[#5C554C]" />
                        )}
                        <span>
                          {copiedEmailKey === item.id ? 'E-mail copiado' : officialEmail}
                        </span>
                      </button>
                    )}
                  </div>
                </motion.article>
              );
            }

            return null;
          })}
        </div>
      )}
    </div>
  );
}
