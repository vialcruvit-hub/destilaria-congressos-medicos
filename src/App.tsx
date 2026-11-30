import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  Calendar,
  Check,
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
  isHiddenAdminAccount,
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
import { type AutosaveStatus, FullScreenTypeform } from './components/FullScreenTypeform';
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

function consumeJustRegisteredFlag(): boolean {
  if (typeof window === 'undefined') return false;
  const hit = window.sessionStorage.getItem('crg_just_registered') === '1';
  if (hit) window.sessionStorage.removeItem('crg_just_registered');
  return hit;
}

export function App() {
  const [initialInviteToken] = useState<string>(() => getInitialTokenFromUrl());
  const [authChecking, setAuthChecking] = useState(true);
  const [session, setSession] = useState<AppSession | null>(null);
  const [profile, setProfile] = useState<MemberProfile | null>(null);
  const [allProfiles, setAllProfiles] = useState<MemberProfile[]>([]);
  const [groupInterests, setGroupInterests] = useState<MemberCongressInterest[]>([]);

  const [activeView, setActiveView] = useState<ActiveView>('respostas');
  const [formSaveStatus, setFormSaveStatus] = useState<AutosaveStatus>('idle');
  const [invitesOpen, setInvitesOpen] = useState(false);

  const [congressos, setCongressos] = useState<Congresso[]>([]);
  const [loadingCongresses, setLoadingCongresses] = useState(true);
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);
  const [quickLens, setQuickLens] = useState<QuickLens>('all');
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
        if (consumeJustRegisteredFlag()) {
          setActiveView('formulario');
        }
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

  const visibleGroupInterests = useMemo(
    () => groupInterests.filter((i) => profileMap.has(i.user_id)),
    [groupInterests, profileMap]
  );

  const myInterestSlugs = useMemo(() => {
    const uid = session?.user?.id;
    if (!uid) return new Set<string>();
    return new Set(groupInterests.filter((i) => i.user_id === uid).map((i) => i.congress_slug));
  }, [groupInterests, session]);

  const interestCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of visibleGroupInterests) {
      m.set(i.congress_slug, (m.get(i.congress_slug) ?? 0) + 1);
    }
    return m;
  }, [visibleGroupInterests]);

  const filteredCongresses = useMemo(() => {
    const q = filters.busca.trim().toLowerCase();
    const myAreas = profile?.areas_of_interest ?? [];

    const list = congressos.filter((c) => {
      if (quickLens === 'group' && (interestCounts.get(c.slug) ?? 0) === 0) return false;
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
      showToast('Marcação removida.');
    } else {
      await saveCongressInterest(uid, c.slug, 'escrever_artigo', null);
      showToast('Congresso marcado.');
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
    showToast('Interesse salvo.');
  };

  const handleRemoveDetailInterest = async (c: Congresso) => {
    const uid = session?.user?.id;
    if (!uid) return;
    await removeCongressInterest(uid, c.slug);
    const ints = await fetchGroupInterests();
    setGroupInterests(ints);
    showToast('Marcação removida.');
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
      if (!isHiddenAdminAccount(updated)) {
        setAllProfiles((prev) => {
          const idx = prev.findIndex((p) => p.user_id === updated.user_id);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = updated;
            return next;
          }
          return [updated, ...prev];
        });
      }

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

  const handleAuthenticated = async (isNewAccount: boolean) => {
    const shouldOpenForm = isNewAccount || consumeJustRegisteredFlag();
    const targetView: ActiveView = shouldOpenForm ? 'formulario' : 'respostas';
    const devSess = getDevSession();
    if (devSess) {
      setSession(devSess);
      await loadGroupState(devSess.user.id);
      setActiveView(targetView);
      return;
    }
    const { data } = await supabase.auth.getSession();
    if (data.session?.user) {
      setSession(data.session);
      await loadGroupState(data.session.user.id);
      setActiveView(targetView);
    }
  };

  const handleSignOut = async () => {
    signOutDevAccount();
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setAllProfiles([]);
    setGroupInterests([]);
    setActiveView('respostas');
  };

  const navItems: { id: ActiveView; label: string; icon: typeof ClipboardList }[] = [
    { id: 'respostas', label: 'Respostas', icon: Users },
    { id: 'formulario', label: 'Formulário', icon: ClipboardList },
    { id: 'congressos', label: 'Congressos', icon: Calendar },
  ];

  const researcherDisplayName = (profile?.full_name || session?.user?.email || '').trim();
  const researcherFirstName = researcherDisplayName ? researcherDisplayName.split(/\s+/)[0] : '';
  const researcherInitial = researcherFirstName ? researcherFirstName.charAt(0).toUpperCase() : 'P';

  return (
    <MotionConfig reducedMotion="user">
      {authChecking ? (
        <div className="flex min-h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#E4E4E7] border-t-[#18181B]" />
        </div>
      ) : !session ? (
        <EntryAuthView initialToken={initialInviteToken} onAuthenticated={handleAuthenticated} />
      ) : (
        <div className="min-h-screen">
          {/* Header constante em todas as abas pós-autenticação (grid 3 colunas sem layout shift) */}
          <header className="sticky top-0 z-30 border-b border-[#E6E0D5] bg-[#FAF7F1]/92 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] md:items-center">
              {/* Esquerda: Marca */}
              <div className="flex shrink-0 items-center md:justify-self-start">
                <div className="sm:hidden">
                  <BrandLogo compact />
                </div>
                <div className="hidden sm:block">
                  <BrandLogo />
                </div>
              </div>

              {/* Centro: Navegação segmentada fixa no centro (desktop) */}
              <nav
                aria-label="Navegação principal"
                className="hidden items-center gap-1 rounded-2xl border border-[#E6E0D5] bg-[#EFECE4] p-1 md:inline-flex md:justify-self-center"
              >
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveView(item.id)}
                      className={`relative inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold whitespace-nowrap transition-colors ${
                        active ? 'text-[#18181B]' : 'text-[#52525B] hover:text-[#18181B]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="header-active-tab"
                          transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                          className="absolute inset-0 rounded-xl bg-white shadow-xs ring-1 ring-[#18181B]/8"
                        />
                      )}
                      <Icon
                        className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                          active ? 'text-[#4E6115]' : ''
                        }`}
                      />
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              {/* Direita: Status discreto de salvamento e utilitários globais da conta (sem botões por aba) */}
              <div className="flex shrink-0 items-center gap-2 md:justify-self-end">
                {activeView === 'formulario' && (
                  <div className="flex min-w-[82px] sm:min-w-[92px] justify-end">
                    <AnimatePresence mode="wait" initial={false}>
                      {formSaveStatus !== 'idle' && (
                        <motion.span
                          key={formSaveStatus}
                          initial={{ opacity: 0, y: 2 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -2 }}
                          transition={{ duration: 0.22, ease: 'easeOut' }}
                          className={`inline-flex h-8 min-w-[84px] items-center justify-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold whitespace-nowrap ${
                            formSaveStatus === 'error'
                              ? 'border-[#E2B5AC] bg-[#FBF0EE] text-[#9E3F31]'
                              : formSaveStatus === 'saved'
                                ? 'border-[#CFE08E] bg-[#F4F8E4] text-[#3F520F]'
                                : 'border-[#E6E0D5] bg-white text-[#52525B]'
                          }`}
                        >
                          {formSaveStatus === 'saving' && (
                            <>
                              <span className="h-2 w-2 animate-pulse rounded-full bg-[#9AB32A]" />
                              <span>Salvando</span>
                            </>
                          )}
                          {formSaveStatus === 'saved' && (
                            <>
                              <Check className="h-3.5 w-3.5 stroke-[2.8]" />
                              <span>Salvo</span>
                            </>
                          )}
                          {formSaveStatus === 'error' && <span>Erro ao salvar</span>}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {profile?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => setInvitesOpen(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D4D4D8] bg-white px-3 text-xs font-bold text-[#18181B] transition-colors hover:border-[#18181B] hover:bg-[#F5F2EB] whitespace-nowrap"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#4E6115]" />
                    <span className="hidden sm:inline">Convites</span>
                  </button>
                )}

                {researcherFirstName && (
                  <div className="hidden lg:inline-flex h-9 items-center gap-2 rounded-xl border border-[#E6E0D5] bg-white pl-1.5 pr-3 text-xs font-semibold text-[#18181B]">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#EFF5D4] text-[11px] font-extrabold text-[#3F520F]">
                      {researcherInitial}
                    </span>
                    <span className="max-w-[100px] truncate">{researcherFirstName}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6E0D5] bg-white text-[#52525B] transition-colors hover:border-[#E2B5AC] hover:bg-[#FBF0EE] hover:text-[#9E3F31]"
                  title="Sair"
                  aria-label="Sair"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Navegação segmentada mobile */}
            <div className="border-t border-[#E6E0D5] bg-[#FAF7F1] px-4 py-2 md:hidden">
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#E6E0D5] bg-[#EFECE4] p-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeView === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveView(item.id)}
                      className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-white text-[#18181B] shadow-xs ring-1 ring-[#18181B]/8'
                          : 'text-[#52525B]'
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 ${active ? 'text-[#4E6115]' : ''}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </header>

          {activeView === 'formulario' ? (
            <FullScreenTypeform
              key={session.user.id}
              userId={session.user.id}
              userEmail={session.user.email || ''}
              profile={profile}
              congressos={congressos}
              availableThemes={availableThemes}
              selectedCongressSlugs={Array.from(myInterestSlugs)}
              onAutoSave={handleAutoSaveProfile}
              onSaveStatusChange={setFormSaveStatus}
              onNavigateResponses={() => setActiveView('respostas')}
              onNavigateCongresses={() => setActiveView('congressos')}
            />
          ) : (
            <div className="pb-24">
              <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
                {activeView === 'respostas' && (
                  <GroupResponsesView
                    profiles={allProfiles}
                    congressos={congressos}
                    interests={visibleGroupInterests}
                    currentUserId={session.user.id}
                    isAdminOnlyAccount={Boolean(profile && isHiddenAdminAccount(profile))}
                    onEditMine={() => setActiveView('formulario')}
                  />
                )}

                {activeView === 'congressos' && (
                  <>
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                      <div>
                        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#18181B]">
                          Congressos Médicos
                        </h1>
                        <p className="mt-1 text-sm text-[#52525B]">
                          Marque eventos de interesse para o grupo ou selecione linhas para exportar.{' '}
                          <button
                            type="button"
                            onClick={() => setMethodologyOpen(true)}
                            className="font-bold text-[#18181B] underline decoration-[#B7CC49] decoration-2 underline-offset-4"
                          >
                            Metodologia →
                          </button>
                        </p>
                      </div>

                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        onClick={() => setExportOpen(true)}
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 self-start rounded-xl border-2 border-[#18181B] bg-[#B7CC49] px-4 text-xs font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#A5BC35] whitespace-nowrap sm:self-auto"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>
                          {selectedItems.length > 0
                            ? `Exportar (${selectedItems.length})`
                            : 'Exportar lista'}
                        </span>
                      </motion.button>
                    </div>

                    <FilterBar
                      filters={filters}
                      onChange={setFilters}
                      quickLens={quickLens}
                      onQuickLensChange={setQuickLens}
                      hasGroupInterests={visibleGroupInterests.length > 0}
                      hasMyAreas={(profile?.areas_of_interest.length ?? 0) > 0}
                      availableThemes={availableThemes}
                      availableMonths={availableMonths}
                      availableUFs={availableUFs}
                      totalFiltered={filteredCongresses.length}
                      totalAll={congressos.length}
                    />

                    {loadingCongresses ? (
                      <div className="rounded-3xl border border-[#E4E4E7] bg-white p-12 text-center shadow-xs">
                        <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-[#E4E4E7] border-t-[#18181B]" />
                        <p className="mt-3 text-sm font-medium text-[#52525B]">
                          Carregando congressos...
                        </p>
                      </div>
                    ) : (
                      <CongressTable
                        items={filteredCongresses}
                        viewMode="table"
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

              {/* Barra flutuante de seleção limpa (sem fundo preto bruto) */}
              <AnimatePresence>
                {activeView === 'congressos' && selectedItems.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 40, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 40, scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                    className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-2.5 rounded-2xl border-2 border-[#18181B] bg-white px-3.5 py-2.5 text-[#18181B] shadow-[4px_4px_0px_#18181B] sm:w-auto sm:justify-start sm:gap-3 sm:px-4"
                  >
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold whitespace-nowrap">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4E6115]" />
                      <span className="tabular-nums">
                        {selectedItems.length}{' '}
                        {selectedItems.length === 1 ? 'selecionado' : 'selecionados'}
                      </span>
                    </div>

                    <div className="hidden h-4 w-px bg-[#E4E4E7] sm:block" />

                    <div className="flex items-center gap-2">
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        type="button"
                        onClick={() => setExportOpen(true)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] px-3.5 text-xs font-extrabold text-[#18181B] hover:bg-[#A5BC35] whitespace-nowrap"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        <span>Exportar</span>
                      </motion.button>

                      <button
                        type="button"
                        onClick={() => setSelectedSlugs(new Set())}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D4D4D8] bg-[#F4F4F5] text-[#52525B] transition-colors hover:border-[#18181B] hover:bg-[#E4E4E7] hover:text-[#18181B]"
                        title="Limpar seleção"
                        aria-label="Limpar seleção"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Modais e drawers */}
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
                ? visibleGroupInterests.filter((i) => i.congress_slug === detailTarget.slug)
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
                className="fixed bottom-[max(5rem,calc(env(safe-area-inset-bottom)+4.5rem))] left-4 right-4 z-50 rounded-2xl border-2 border-[#18181B] bg-[#B7CC49] px-4 py-2.5 text-center text-xs font-bold text-[#18181B] shadow-[4px_4px_0px_#18181B] sm:bottom-20 sm:left-auto sm:right-5 sm:text-left"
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
