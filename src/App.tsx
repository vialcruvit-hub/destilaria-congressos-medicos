import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  KeyRound,
  LogOut,
  Trash2,
  Users,
} from 'lucide-react';
import type {
  Congresso,
  FilterState,
  InterestLevel,
  MemberCongressInterest,
  MemberProfile,
  SortDirection,
  SortField,
} from './types/congresso';
import {
  batchAddCongressInterests,
  fetchAllMemberProfiles,
  fetchCongressos,
  fetchGroupInterests,
  fetchMemberProfile,
  removeCongressInterest,
  saveCongressInterest,
  supabase,
  upsertMemberProfile,
} from './lib/supabase';
import {
  type AppSession,
  getDevSession,
  isDevSessionActive,
  signOutDevAccount,
} from './lib/devAuth';
import { getMonthKey } from './lib/formatters';
import { BrandLogo } from './components/BrandLogo';
import { EntryAuthView } from './components/EntryAuthView';
import { FullScreenTypeform } from './components/FullScreenTypeform';
import { GroupResponsesView } from './components/GroupResponsesView';
import { FilterBar, type QuickLens } from './components/FilterBar';
import { CongressTable } from './components/CongressTable';
import { ExportModal } from './components/ExportModal';
import { CongressDetailDrawer } from './components/CongressDetailDrawer';
import { MethodologyModal } from './components/MethodologyModal';
import { InviteManagerModal } from './components/InviteManagerModal';

const INITIAL_FILTERS: FilterState = {
  busca: '',
  temas: [],
  mesAno: 'todos',
  modalidade: 'todos',
  regiao: 'todos',
  dataStatus: 'todos',
};

type ActiveView = 'formulario' | 'respostas' | 'congressos';

function getInitialTokenFromUrl(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return (params.get('token') ?? '').trim().toUpperCase();
}

export function App() {
  const [initialInviteToken] = useState<string>(() => getInitialTokenFromUrl());
  const [authChecking, setAuthChecking] = useState(true);
  const [session, setSession] = useState<AppSession | null>(null);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [allProfiles, setAllProfiles] = useState<MemberProfile[]>([]);
  const [groupInterests, setGroupInterests] = useState<MemberCongressInterest[]>([]);

  const [activeView, setActiveView] = useState<ActiveView>('formulario');
  const [invitesOpen, setInvitesOpen] = useState(false);

  const [congressos, setCongressos] = useState<Congresso[]>([]);
  const [loadingCongresses, setLoadingCongresses] = useState(true);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [quickLens, setQuickLens] = useState<QuickLens>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [sortField, setSortField] = useState<SortField>('data');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  const [selectedSlugs, setSelectedSlugs] = useState<Set<string>>(new Set());
  const [detailTarget, setDetailTarget] = useState<Congresso | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((cur) => (cur === message ? null : cur));
    }, 2800);
  }, []);

  const loadGroupState = useCallback(async (userId: string) => {
    const [prof, allProfs, ints] = await Promise.all([
      fetchMemberProfile(userId),
      fetchAllMemberProfiles(),
      fetchGroupInterests(),
    ]);
    setProfile(prof);
    setAllProfiles(allProfs);
    setGroupInterests(ints);
  }, []);

  useEffect(() => {
    let active = true;
    fetchCongressos().then((rows) => {
      if (!active) return;
      setCongressos(rows);
      setLoadingCongresses(false);
    });

    const devSess = getDevSession();
    if (devSess) {
      setSession(devSess);
      loadGroupState(devSess.user.id).finally(() => {
        if (active) setAuthChecking(false);
      });
    } else {
      supabase.auth.getSession().then(({ data }) => {
        if (!active) return;
        setSession(data.session);
        if (data.session?.user) {
          loadGroupState(data.session.user.id).finally(() => {
            if (active) setAuthChecking(false);
          });
        } else {
          setAuthChecking(false);
        }
      });
    }

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!nextSession && isDevSessionActive()) {
        return;
      }
      setSession(nextSession);
      if (nextSession?.user) {
        loadGroupState(nextSession.user.id);
      } else {
        setProfile(null);
        setAllProfiles([]);
        setGroupInterests([]);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadGroupState]);

  const availableThemes = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of congressos) {
      const set = new Set<string>(c.temas.length > 0 ? c.temas : [c.tema_principal]);
      for (const t of set) {
        map.set(t, (map.get(t) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'pt-BR'));
  }, [congressos]);

  const availableMonths = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of congressos) {
      const k = getMonthKey(c.data_inicio);
      map.set(k, (map.get(k) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => {
        if (a.key === 'a_definir') return 1;
        if (b.key === 'a_definir') return -1;
        return a.key.localeCompare(b.key);
      });
  }, [congressos]);

  const availableUFs = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of congressos) {
      if (c.estado_uf) {
        map.set(c.estado_uf, (map.get(c.estado_uf) ?? 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([uf, count]) => ({ uf, count }))
      .sort((a, b) => b.count - a.count || a.uf.localeCompare(b.uf));
  }, [congressos]);

  const profileMap = useMemo(() => {
    const m = new Map<string, MemberProfile>();
    for (const p of allProfiles) m.set(p.user_id, p);
    return m;
  }, [allProfiles]);

  const myInterestSlugs = useMemo(() => {
    const uid = session?.user?.id;
    if (!uid) return new Set<string>();
    return new Set(groupInterests.filter((i) => i.user_id === uid).map((i) => i.congress_slug));
  }, [groupInterests, session]);

  const interestCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of groupInterests) {
      m.set(i.congress_slug, (m.get(i.congress_slug) ?? 0) + 1);
    }
    return m;
  }, [groupInterests]);

  const filteredCongresses = useMemo(() => {
    const q = filters.busca.trim().toLowerCase();
    const myAreas = profile?.areas_of_interest ?? [];

    const list = congressos.filter((c) => {
      if (quickLens === 'group' && (interestCounts.get(c.slug) ?? 0) === 0) return false;
      if (quickLens === 'online' && c.modalidade !== 'online') return false;
      if (quickLens === 'intl' && (!c.pais || c.pais === 'Brasil')) return false;
      if (quickLens === 'y2027' && (!c.data_inicio || !c.data_inicio.startsWith('2027'))) {
        return false;
      }
      if (quickLens === 'my_areas' && myAreas.length > 0) {
        const evThemes = c.temas.length > 0 ? c.temas : [c.tema_principal];
        if (!myAreas.some((a) => evThemes.includes(a))) return false;
      }

      if (q) {
        const hay = [c.nome, c.local_formatado, c.tema_principal, ...c.temas, ...c.fontes]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (filters.temas.length > 0) {
        const eventThemes = c.temas.length > 0 ? c.temas : [c.tema_principal];
        if (!filters.temas.some((t) => eventThemes.includes(t))) return false;
      }

      if (filters.mesAno !== 'todos' && getMonthKey(c.data_inicio) !== filters.mesAno) {
        return false;
      }

      if (filters.modalidade !== 'todos' && c.modalidade !== filters.modalidade) {
        return false;
      }

      if (filters.regiao !== 'todos') {
        if (filters.regiao === 'brasil' && c.pais !== 'Brasil') return false;
        if (filters.regiao === 'exterior' && (!c.pais || c.pais === 'Brasil')) return false;
        if (filters.regiao.startsWith('UF:')) {
          const uf = filters.regiao.slice(3);
          if (c.estado_uf !== uf) return false;
        }
      }

      if (filters.dataStatus !== 'todos' && c.data_status !== filters.dataStatus) {
        return false;
      }

      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortField === 'data') {
        const da = a.data_inicio ?? '9999-12-31';
        const db = b.data_inicio ?? '9999-12-31';
        cmp = da.localeCompare(db) || a.nome.localeCompare(b.nome, 'pt-BR');
      } else if (sortField === 'nome') {
        cmp = a.nome.localeCompare(b.nome, 'pt-BR');
      } else if (sortField === 'local') {
        cmp = a.local_formatado.localeCompare(b.local_formatado, 'pt-BR');
      } else if (sortField === 'tema') {
        cmp = a.tema_principal.localeCompare(b.tema_principal, 'pt-BR');
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [congressos, filters, quickLens, interestCounts, profile, sortField, sortDir]);

  const selectedItems = useMemo(
    () => congressos.filter((c) => selectedSlugs.has(c.slug)),
    [congressos, selectedSlugs]
  );

  const exportTargetItems = selectedItems.length > 0 ? selectedItems : filteredCongresses;

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const toggleSelect = (slug: string) => {
    setSelectedSlugs((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    setSelectedSlugs((prev) => {
      const next = new Set(prev);
      const allIn = filteredCongresses.every((c) => next.has(c.slug));
      if (allIn) {
        for (const c of filteredCongresses) next.delete(c.slug);
      } else {
        for (const c of filteredCongresses) next.add(c.slug);
      }
      return next;
    });
  };

  const handleQuickToggleInterest = async (c: Congresso) => {
    const uid = session?.user?.id;
    if (!uid) return;
    if (myInterestSlugs.has(c.slug)) {
      await removeCongressInterest(uid, c.slug);
      showToast('Interesse removido.');
    } else {
      await saveCongressInterest(uid, c.slug, 'escrever_artigo', null);
      showToast('Congresso marcado!');
    }
    const ints = await fetchGroupInterests();
    setGroupInterests(ints);
  };

  const handleSaveDetailInterest = async (c: Congresso, level: InterestLevel, topic: string) => {
    const uid = session?.user?.id;
    if (!uid) return;
    await saveCongressInterest(uid, c.slug, level, topic);
    const ints = await fetchGroupInterests();
    setGroupInterests(ints);
    showToast('Interesse salvo!');
  };

  const handleRemoveDetailInterest = async (c: Congresso) => {
    const uid = session?.user?.id;
    if (!uid) return;
    await removeCongressInterest(uid, c.slug);
    const ints = await fetchGroupInterests();
    setGroupInterests(ints);
    showToast('Interesse removido.');
  };

  const handleAutoSaveProfile = useCallback(
    async (
      draft: Omit<MemberProfile, 'role' | 'created_at' | 'updated_at'>,
      chosenCongressSlugs?: string[]
    ) => {
      const res = await upsertMemberProfile(draft);
      if (res.error || !res.data) {
        return { ok: false, error: res.error };
      }

      const updated = res.data;
      setProfile(updated);
      setAllProfiles((prev) => {
        const idx = prev.findIndex((p) => p.user_id === updated.user_id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = updated;
          return next;
        }
        return [updated, ...prev];
      });

      if (chosenCongressSlugs !== undefined) {
        const currentMine = Array.from(myInterestSlugs);
        const toAdd = chosenCongressSlugs.filter((s) => !myInterestSlugs.has(s));
        const toRemove = currentMine.filter((s) => !chosenCongressSlugs.includes(s));

        if (toAdd.length > 0) {
          await batchAddCongressInterests(draft.user_id, toAdd, 'escrever_artigo');
        }
        for (const rem of toRemove) {
          await removeCongressInterest(draft.user_id, rem);
        }
        if (toAdd.length > 0 || toRemove.length > 0) {
          const ints = await fetchGroupInterests();
          setGroupInterests(ints);
        }
      }

      return { ok: true };
    },
    [myInterestSlugs]
  );

  const handleAuthenticated = async () => {
    const devSess = getDevSession();
    if (devSess) {
      setSession(devSess);
      await loadGroupState(devSess.user.id);
      setActiveView('formulario');
      return;
    }
    const { data } = await supabase.auth.getSession();
    if (data.session?.user) {
      setSession(data.session);
      await loadGroupState(data.session.user.id);
      setActiveView('formulario');
    }
  };

  const handleSignOut = async () => {
    signOutDevAccount();
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setAllProfiles([]);
    setGroupInterests([]);
    setActiveView('formulario');
  };

  return (
    <MotionConfig reducedMotion="user">
      {authChecking ? (
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#E4DDD0] border-t-[#211F1C]" />
        </div>
      ) : !session ? (
        <EntryAuthView initialToken={initialInviteToken} onAuthenticated={handleAuthenticated} />
      ) : (
        <div className="min-h-screen">
          {activeView === 'formulario' ? (
            <FullScreenTypeform
              key={session.user.id}
              userId={session.user.id}
              userEmail={session.user.email || ''}
              profile={profile}
              isAdmin={profile?.role === 'admin'}
              congressos={congressos}
              availableThemes={availableThemes}
              selectedCongressSlugs={Array.from(myInterestSlugs)}
              onAutoSave={handleAutoSaveProfile}
              onNavigateResponses={() => setActiveView('respostas')}
              onNavigateCongresses={() => setActiveView('congressos')}
              onOpenInvites={() => setInvitesOpen(true)}
              onSignOut={handleSignOut}
            />
          ) : (
            <div className="min-h-screen pb-24">
              {/* Minimal single-row open header */}
              <header className="sticky top-0 z-30 border-b border-[#E7DFD2] bg-[#FAF7F1]/90 backdrop-blur-md">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
                  <div className="flex items-center gap-6">
                    <div className="sm:hidden">
                      <BrandLogo compact />
                    </div>
                    <div className="hidden sm:block">
                      <BrandLogo />
                    </div>

                    <nav className="hidden items-center gap-5 sm:flex text-sm font-bold">
                      <button
                        type="button"
                        onClick={() => setActiveView('formulario')}
                        className="inline-flex items-center gap-1.5 py-1 text-[#6B655B] hover:text-[#211F1C]"
                      >
                        <ClipboardList className="h-4 w-4" />
                        <span>Meu Formulário</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveView('respostas')}
                        className={`relative inline-flex items-center gap-1.5 py-1 ${
                          activeView === 'respostas'
                            ? 'text-[#211F1C]'
                            : 'text-[#6B655B] hover:text-[#211F1C]'
                        }`}
                      >
                        <Users className="h-4 w-4" />
                        <span>Respostas do Grupo</span>
                        {activeView === 'respostas' && (
                          <span className="absolute inset-x-0 -bottom-0.5 h-[3px] rounded-full bg-[#B7CC49] ring-1 ring-[#211F1C]" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveView('congressos')}
                        className={`relative inline-flex items-center gap-1.5 py-1 ${
                          activeView === 'congressos'
                            ? 'text-[#211F1C]'
                            : 'text-[#6B655B] hover:text-[#211F1C]'
                        }`}
                      >
                        <Calendar className="h-4 w-4" />
                        <span>Congressos</span>
                        {activeView === 'congressos' && (
                          <span className="absolute inset-x-0 -bottom-0.5 h-[3px] rounded-full bg-[#B7CC49] ring-1 ring-[#211F1C]" />
                        )}
                      </button>
                    </nav>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {activeView === 'congressos' && (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        onClick={() => setExportOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#211F1C] bg-[#B7CC49] px-3.5 py-2 text-xs font-extrabold text-[#211F1C] shadow-[3px_3px_0px_#211F1C] hover:bg-[#A8BE38]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>
                          {selectedItems.length > 0
                            ? `Exportar (${selectedItems.length})`
                            : 'Exportar'}
                        </span>
                      </motion.button>
                    )}

                    {profile?.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => setInvitesOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-2xl border-2 border-[#211F1C] bg-white px-3 py-2 text-xs font-bold text-[#211F1C] shadow-[3px_3px_0px_#211F1C] hover:bg-[#FDF6E9]"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-[#D49A4A]" />
                        <span className="hidden sm:inline">Convites</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-bold text-[#7D3B23] hover:bg-[#FAF0EA]"
                      title="Sair"
                    >
                      <LogOut className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Mobile tabs */}
                <div className="flex gap-4 border-t border-[#E7DFD2] px-4 py-2 sm:hidden text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setActiveView('formulario')}
                    className="text-[#6B655B]"
                  >
                    Formulário
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('respostas')}
                    className={
                      activeView === 'respostas'
                        ? 'text-[#211F1C] underline decoration-[#B7CC49] decoration-2 underline-offset-4'
                        : 'text-[#6B655B]'
                    }
                  >
                    Respostas
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('congressos')}
                    className={
                      activeView === 'congressos'
                        ? 'text-[#211F1C] underline decoration-[#B7CC49] decoration-2 underline-offset-4'
                        : 'text-[#6B655B]'
                    }
                  >
                    Congressos
                  </button>
                </div>
              </header>

              <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
                {activeView === 'respostas' ? (
                  <GroupResponsesView
                    profiles={allProfiles}
                    currentUserId={session.user.id}
                    onEditMine={() => setActiveView('formulario')}
                  />
                ) : (
                  <>
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
                      <div>
                        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#211F1C]">
                          Radar de Congressos
                        </h1>
                        <p className="mt-1 text-sm text-[#5C554C]">
                          Referência para submissões futuras do grupo.{' '}
                          <button
                            type="button"
                            onClick={() => setMethodologyOpen(true)}
                            className="font-bold text-[#211F1C] underline decoration-[#B7CC49] decoration-2 underline-offset-4"
                          >
                            Como selecionamos →
                          </button>
                        </p>
                      </div>
                    </div>

                    <FilterBar
                      filters={filters}
                      onChange={setFilters}
                      quickLens={quickLens}
                      onQuickLensChange={setQuickLens}
                      hasGroupInterests={groupInterests.length > 0}
                      hasMyAreas={(profile?.areas_of_interest.length ?? 0) > 0}
                      viewMode={viewMode}
                      onViewModeChange={setViewMode}
                      availableThemes={availableThemes}
                      availableMonths={availableMonths}
                      availableUFs={availableUFs}
                      totalFiltered={filteredCongresses.length}
                      totalAll={congressos.length}
                    />

                    {loadingCongresses ? (
                      <div className="rounded-3xl border-2 border-[#211F1C] bg-white p-12 text-center shadow-[5px_5px_0px_#211F1C]">
                        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-[#E4DDD0] border-t-[#211F1C]" />
                        <p className="mt-3 text-sm font-medium text-[#5C554C]">
                          Carregando congressos...
                        </p>
                      </div>
                    ) : (
                      <CongressTable
                        items={filteredCongresses}
                        viewMode={viewMode}
                        selectedSlugs={selectedSlugs}
                        myInterestSlugs={myInterestSlugs}
                        interestCounts={interestCounts}
                        onToggleSelect={toggleSelect}
                        onToggleSelectAllFiltered={toggleSelectAllFiltered}
                        onToggleInterest={handleQuickToggleInterest}
                        onOpenDetail={setDetailTarget}
                        sortField={sortField}
                        sortDir={sortDir}
                        onSort={handleSort}
                        onClearFilters={() => {
                          setFilters(INITIAL_FILTERS);
                          setQuickLens('all');
                        }}
                      />
                    )}
                  </>
                )}
              </main>

              {/* Selection floating bar (congressos) */}
              <AnimatePresence>
                {activeView === 'congressos' && selectedItems.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 40, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 40, scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl border-2 border-[#211F1C] bg-[#211F1C] px-4 py-2.5 text-[#FAF7F1] shadow-[5px_5px_0px_#B7CC49]"
                  >
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                      <CheckCircle2 className="h-4 w-4 text-[#B7CC49]" />
                      <span className="tabular-nums">
                        {selectedItems.length}{' '}
                        {selectedItems.length === 1 ? 'selecionado' : 'selecionados'}
                      </span>
                    </div>

                    <div className="h-4 w-px bg-white/20" />

                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      type="button"
                      onClick={() => setExportOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#B7CC49] px-3 py-1.5 text-xs font-bold text-[#211F1C] hover:bg-[#CBE05A]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Exportar em linguagem simples</span>
                    </motion.button>

                    <button
                      type="button"
                      onClick={() => setSelectedSlugs(new Set())}
                      className="rounded-lg p-1.5 text-[#CFC6B8] hover:bg-white/10 hover:text-white"
                      title="Limpar seleção"
                      aria-label="Limpar seleção"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              <CongressDetailDrawer
                congresso={detailTarget}
                selected={detailTarget ? selectedSlugs.has(detailTarget.slug) : false}
                isAuthenticated={true}
                myInterest={
                  detailTarget
                    ? (groupInterests.find(
                        (i) =>
                          i.congress_slug === detailTarget.slug && i.user_id === session.user.id
                      ) ?? null)
                    : null
                }
                colleagueInterests={
                  detailTarget
                    ? groupInterests.filter((i) => i.congress_slug === detailTarget.slug)
                    : []
                }
                profileMap={profileMap}
                onToggleSelect={toggleSelect}
                onSaveInterest={handleSaveDetailInterest}
                onRemoveInterest={handleRemoveDetailInterest}
                onRequireAuth={() => {}}
                onClose={() => setDetailTarget(null)}
              />

              <ExportModal
                open={exportOpen}
                onClose={() => setExportOpen(false)}
                items={exportTargetItems}
                isSelection={selectedItems.length > 0}
              />

              <MethodologyModal
                open={methodologyOpen}
                onClose={() => setMethodologyOpen(false)}
              />
            </div>
          )}

          {/* Modais e toasts compartilhados */}
          <InviteManagerModal
            open={invitesOpen}
            accessToken={session.access_token}
            onClose={() => setInvitesOpen(false)}
          />

          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 16, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                className="fixed bottom-20 right-5 z-50 rounded-2xl border-2 border-[#211F1C] bg-[#B7CC49] px-4 py-2 text-xs font-bold text-[#211F1C] shadow-[4px_4px_0px_#211F1C]"
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </MotionConfig>
  );
}

export default App;
