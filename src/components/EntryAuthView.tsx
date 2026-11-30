import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Building2, Check, KeyRound, Lock, Mail, User } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import {
  type InvitePreview,
  lookupInviteToken,
  registerWithInviteToken,
  supabase,
} from '../lib/supabase';
import { signInDevAccount } from '../lib/devAuth';

interface EntryAuthViewProps {
  initialToken?: string;
  onAuthenticated: (isNewAccount: boolean) => void;
}

const HIGHLIGHTS = [
  {
    num: '01',
    title: 'Mapeamento de perfil',
    desc: 'Áreas que deseja pesquisar, temas a evitar, disponibilidade semanal e habilidades práticas.',
  },
  {
    num: '02',
    title: 'Visão coletiva do grupo',
    desc: 'Consolidado aberto das respostas para enxergar convergências e formar equipes de escrita.',
  },
  {
    num: '03',
    title: 'Calendário de congressos',
    desc: 'Eventos médicos catalogados para marcar prioridades de submissão em conjunto.',
  },
];

export function EntryAuthView({ initialToken = '', onAuthenticated }: EntryAuthViewProps) {
  const cleanInitial = initialToken.trim().toUpperCase();
  const [mode, setMode] = useState<'token' | 'login'>('token');

  const [token, setToken] = useState(cleanInitial);
  const [invitePreview, setInvitePreview] = useState<InvitePreview | null>(null);
  const [checkingToken, setCheckingToken] = useState(false);

  const [fallbackName, setFallbackName] = useState('');
  const [fallbackInstitution, setFallbackInstitution] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runTokenLookup = async (rawToken: string) => {
    const clean = rawToken.trim().toUpperCase();
    if (clean.length < 8) {
      setInvitePreview(null);
      return;
    }
    setCheckingToken(true);
    setError(null);
    const res = await lookupInviteToken(clean);
    setCheckingToken(false);
    if (res.invite) {
      setInvitePreview(res.invite);
      if (!res.invite.invited_name) setFallbackName('');
      if (!res.invite.invited_institution) setFallbackInstitution('');
    } else {
      setInvitePreview(null);
      setError(res.error || 'Token inválido ou já utilizado.');
    }
  };

  useEffect(() => {
    if (cleanInitial.length >= 8) {
      setMode('token');
      runTokenLookup(cleanInitial);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearUrlToken = () => {
    const url = new URL(window.location.href);
    if (url.searchParams.has('token')) {
      url.searchParams.delete('token');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (signInDevAccount(email, password)) {
      setLoading(false);
      onAuthenticated(false);
      return;
    }

    try {
      const { error: signErr } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (signErr) {
        setError('Credenciais inválidas. Verifique o e-mail e a senha informados.');
        setLoading(false);
        return;
      }
      setLoading(false);
      onAuthenticated(false);
    } catch {
      setError('Erro de conexão ao autenticar. Tente novamente.');
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanToken = token.trim().toUpperCase();
    if (cleanToken.length < 8) {
      setError('Informe o código de convite completo.');
      return;
    }

    if (!invitePreview) {
      await runTokenLookup(cleanToken);
      return;
    }

    if (password.length < 8) {
      setError('A senha deve conter no mínimo 8 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas digitadas não conferem.');
      return;
    }

    setLoading(true);
    const res = await registerWithInviteToken({
      token: cleanToken,
      fullName: (invitePreview.invited_name || fallbackName).trim() || undefined,
      institution: (invitePreview.invited_institution || fallbackInstitution).trim() || undefined,
      email: email.trim().toLowerCase(),
      password,
    });

    if (!res.ok) {
      setError(res.error || 'Não foi possível concluir o cadastro.');
      setLoading(false);
      return;
    }

    const { error: signErr } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    clearUrlToken();
    setLoading(false);

    if (signErr) {
      setMode('login');
      setError('Conta criada com sucesso. Acesse utilizando seu e-mail e senha.');
      return;
    }

    onAuthenticated(true);
  };

  const missingName = invitePreview && !invitePreview.invited_name;
  const missingInstitution = invitePreview && !invitePreview.invited_institution;

  return (
    <div className="relative flex min-h-screen flex-col justify-center overflow-x-clip px-5 py-8 sm:px-10 sm:py-12 lg:px-14">
      {/* Brilho sutil de fundo integrado */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-[#B7CC49]/12 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-6xl">
        <div className="grid w-full items-center gap-10 lg:grid-cols-12 lg:gap-16">
          {/* Esquerda no desktop / Topo no mobile */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 24 }}
            className="space-y-9 lg:col-span-7"
          >
            <div>
              <BrandLogo />
              <h1 className="mt-7 font-display text-3xl sm:text-5xl lg:text-[52px] font-extrabold leading-[1.07] tracking-tight text-[#18181B]">
                Menos dispersão. Mais artigos publicados em conjunto.
              </h1>
              <p className="mt-4 max-w-xl text-base sm:text-lg leading-relaxed text-[#52525B]">
                Plataforma de mapeamento do <strong className="text-[#18181B]">Cachaça Research Group</strong> para reunir
                interesses, capacidades técnicas e congressos estratégicos dos membros em um só lugar.
              </p>
            </div>

            <div className="divide-y divide-[#E6E0D5] border-t border-[#E6E0D5]">
              {HIGHLIGHTS.map((item) => (
                <div key={item.num} className="grid gap-1.5 py-4 sm:grid-cols-12 sm:items-baseline sm:gap-2">
                  <span className="font-mono text-xs font-extrabold text-[#4E6115] sm:col-span-2">
                    {item.num}
                  </span>
                  <div className="font-display text-sm font-extrabold text-[#18181B] sm:col-span-4">
                    {item.title}
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#52525B] sm:col-span-6">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </motion.section>

          {/* Direita no desktop / Abaixo do texto no mobile — Painel integrado ao fundo */}
          <motion.aside
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.05 }}
            className="w-full lg:col-span-5"
          >
            <div className="overflow-hidden rounded-3xl border border-[#E6E0D5] bg-white/92 backdrop-blur-md shadow-[0_18px_50px_-16px_rgba(24,24,27,0.09)] ring-1 ring-[#18181B]/[0.03]">
              <div className="h-1 w-full bg-gradient-to-r from-[#B7CC49] via-[#9AB32A] to-[#B7CC49]" />

              <div className="px-6 pt-5 sm:px-8 sm:pt-6">
                <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#F4F4F5] p-1 ring-1 ring-[#E4E4E7]">
                  {(
                    [
                      { id: 'token', label: 'Inserir token' },
                      { id: 'login', label: 'Acessar conta' },
                    ] as const
                  ).map((tab) => {
                    const active = mode === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setMode(tab.id);
                          setError(null);
                        }}
                        className={`relative h-9 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                          active ? 'text-[#18181B]' : 'text-[#71717A] hover:text-[#18181B]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="entry-auth-tab"
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                            className="absolute inset-0 rounded-xl bg-white shadow-xs ring-1 ring-[#18181B]/8"
                          />
                        )}
                        <span className="relative z-10">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence mode="wait">
                {mode === 'token' ? (
                  <motion.form
                    key="token-form"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 8 }}
                    transition={{ duration: 0.16 }}
                    onSubmit={handleRegister}
                    className="space-y-5 p-6 pt-5 sm:p-8 sm:pt-6"
                  >
                    <div>
                      <h2 className="font-display text-xl font-extrabold text-[#18181B]">
                        Ativar acesso com convite
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#52525B]">
                        Informe o token único enviado pela coordenação para confirmar seu nome e
                        instituição de vínculo e criar sua senha.
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                        Código do token
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4E6115]" />
                          <input
                            type="text"
                            required
                            value={token}
                            onChange={(e) => {
                              const next = e.target.value.toUpperCase();
                              setToken(next);
                              if (invitePreview && invitePreview.token !== next.trim()) {
                                setInvitePreview(null);
                              }
                            }}
                            placeholder="CRG-XXXX-XXXX-XXXX"
                            className="h-11 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] pl-10 pr-3 font-mono text-sm uppercase tracking-wider text-[#18181B] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#A1A1AA] transition-colors focus:border-[#18181B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => runTokenLookup(token)}
                          disabled={checkingToken || token.trim().length < 8}
                          className="h-11 shrink-0 rounded-xl border border-[#D4D4D8] bg-white px-4 text-xs font-bold text-[#18181B] transition-colors hover:border-[#18181B] hover:bg-[#F4F4F5] disabled:opacity-45"
                        >
                          {checkingToken ? '...' : 'Validar'}
                        </button>
                      </div>
                    </div>

                    {!invitePreview && (
                      <p className="text-xs leading-relaxed text-[#71717A]">
                        O token garante acesso nominal exclusivo aos membros convidados do grupo de
                        pesquisa e expira automaticamente após a criação da conta.
                      </p>
                    )}

                    {invitePreview && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-1.5 rounded-2xl border border-[#D9E79E] bg-[#F4F8E4]/70 px-4 py-3 text-sm text-[#18181B]"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#3F520F]">
                          <Check className="h-4 w-4 stroke-[3]" />
                          <span>Convite validado</span>
                        </div>
                        {invitePreview.invited_name && (
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-[#52525B]" />
                            <span className="font-bold">{invitePreview.invited_name}</span>
                          </div>
                        )}
                        {invitePreview.invited_institution && (
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-[#52525B]" />
                            <span className="text-[#52525B]">{invitePreview.invited_institution}</span>
                          </div>
                        )}
                      </motion.div>
                    )}

                    {missingName && (
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-[#18181B]">
                          Nome completo
                        </label>
                        <input
                          type="text"
                          required
                          value={fallbackName}
                          onChange={(e) => setFallbackName(e.target.value)}
                          placeholder="Nome acadêmico completo"
                          className="h-11 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 text-sm transition-colors focus:border-[#18181B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                        />
                      </div>
                    )}

                    {missingInstitution && (
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-[#18181B]">
                          Instituição de vínculo
                        </label>
                        <input
                          type="text"
                          value={fallbackInstitution}
                          onChange={(e) => setFallbackInstitution(e.target.value)}
                          placeholder="Ex.: FMUSP, UNIFESP, UNICAMP"
                          className="h-11 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 text-sm transition-colors focus:border-[#18181B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                        />
                      </div>
                    )}

                    {invitePreview && (
                      <>
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-[#18181B]">
                            E-mail para login
                          </label>
                          <div className="relative">
                            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
                            <input
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="seu.email@gmail.com"
                              className="h-11 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] pl-10 pr-3 text-sm text-[#18181B] placeholder:text-[#A1A1AA] transition-colors focus:border-[#18181B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                            />
                          </div>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1.5 block text-xs font-bold text-[#18181B]">
                              Senha (mín. 8)
                            </label>
                            <input
                              type="password"
                              required
                              minLength={8}
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              placeholder="••••••••"
                              className="h-11 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 text-sm transition-colors focus:border-[#18181B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                            />
                          </div>
                          <div>
                            <label className="mb-1.5 block text-xs font-bold text-[#18181B]">
                              Confirmar senha
                            </label>
                            <input
                              type="password"
                              required
                              minLength={8}
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="••••••••"
                              className="h-11 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 text-sm transition-colors focus:border-[#18181B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                            />
                          </div>
                        </div>
                      </>
                    )}

                    {error && (
                      <div className="rounded-xl border border-[#E2B5AC] bg-[#FBF0EE] px-3.5 py-2.5 text-xs font-medium text-[#9E3F31]">
                        {error}
                      </div>
                    )}

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={loading || checkingToken}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] text-sm font-extrabold text-[#18181B] shadow-[3px_3px_0px_#18181B] transition-colors hover:bg-[#A5BC35] disabled:opacity-60"
                    >
                      <span>
                        {loading
                          ? 'Registrando acesso...'
                          : invitePreview
                            ? 'Criar conta e iniciar formulário'
                            : 'Validar token de convite'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  </motion.form>
                ) : (
                  <motion.form
                    key="login-form"
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.16 }}
                    onSubmit={handleLogin}
                    className="space-y-5 p-6 pt-5 sm:p-8 sm:pt-6"
                  >
                    <div>
                      <h2 className="font-display text-xl font-extrabold text-[#18181B]">
                        Acessar conta
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#52525B]">
                        Entre com seu e-mail e senha para atualizar o formulário, consultar respostas e
                        explorar o calendário de congressos.
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                        E-mail
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="pesquisador@email.com"
                          className="h-11 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] pl-10 pr-3 text-sm text-[#18181B] placeholder:text-[#A1A1AA] transition-colors focus:border-[#18181B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                        Senha
                      </label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
                        <input
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="h-11 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] pl-10 pr-3 text-sm text-[#18181B] placeholder:text-[#A1A1AA] transition-colors focus:border-[#18181B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                        />
                      </div>
                    </div>

                    {error && (
                      <div className="rounded-xl border border-[#E2B5AC] bg-[#FBF0EE] px-3.5 py-2.5 text-xs font-medium text-[#9E3F31]">
                        {error}
                      </div>
                    )}

                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      type="submit"
                      disabled={loading}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] text-sm font-extrabold text-[#18181B] shadow-[3px_3px_0px_#18181B] transition-colors hover:bg-[#A5BC35] disabled:opacity-60"
                    >
                      <span>{loading ? 'Autenticando...' : 'Entrar'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </motion.button>
                  </motion.form>
                )}
              </AnimatePresence>
            </div>
          </motion.aside>
        </div>
      </div>
    </div>
  );
}
