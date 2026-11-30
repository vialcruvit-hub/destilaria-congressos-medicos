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
    <div className="flex min-h-screen items-center px-5 py-12 sm:px-10 lg:px-14">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-12 lg:gap-16">
        {/* Esquerda — Composição aberta e editorial, sem excesso de boxes */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 24 }}
          className="space-y-10 lg:col-span-7"
        >
          <div>
            <BrandLogo />
            <h1 className="mt-8 font-display text-4xl sm:text-5xl lg:text-[52px] font-extrabold leading-[1.06] tracking-tight text-[#211F1C]">
              Menos dispersão. Mais artigos publicados em conjunto.
            </h1>
            <p className="mt-5 max-w-xl text-base sm:text-lg leading-relaxed text-[#5C554C]">
              Plataforma de mapeamento do <strong>Cachaça Research Group</strong> para reunir
              interesses, capacidades técnicas e congressos estratégicos dos membros em um só lugar.
            </p>
          </div>

          <div className="divide-y divide-[#E4DDD0] border-t border-[#E4DDD0]">
            {HIGHLIGHTS.map((item) => (
              <div key={item.num} className="grid gap-2 py-4 sm:grid-cols-12 sm:items-baseline">
                <span className="font-mono text-xs font-extrabold text-[#5A6D1F] sm:col-span-2">
                  {item.num}
                </span>
                <div className="font-display text-sm font-extrabold text-[#211F1C] sm:col-span-4">
                  {item.title}
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[#5C554C] sm:col-span-6">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Direita — Card único integrado de Token / Login */}
        <motion.aside
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 24, delay: 0.05 }}
          className="w-full lg:col-span-5"
        >
          <div className="overflow-hidden rounded-3xl border-2 border-[#211F1C] bg-white shadow-[6px_6px_0px_#211F1C]">
            <div className="grid grid-cols-2 gap-2 border-b-2 border-[#211F1C] bg-[#FDF6E9] p-2.5">
              <button
                type="button"
                onClick={() => {
                  setMode('token');
                  setError(null);
                }}
                className={`h-10 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                  mode === 'token'
                    ? 'border-2 border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[2px_2px_0px_#211F1C]'
                    : 'border-2 border-transparent text-[#5C554C] hover:bg-white/80 hover:text-[#211F1C]'
                }`}
              >
                Inserir token
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`h-10 rounded-xl text-xs font-extrabold transition-all whitespace-nowrap ${
                  mode === 'login'
                    ? 'border-2 border-[#211F1C] bg-[#F2F6DF] text-[#211F1C] shadow-[2px_2px_0px_#211F1C]'
                    : 'border-2 border-transparent text-[#5C554C] hover:bg-white/80 hover:text-[#211F1C]'
                }`}
              >
                Acessar conta
              </button>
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
                  className="space-y-5 p-7 sm:p-8"
                >
                  <div>
                    <h2 className="font-display text-xl font-extrabold text-[#211F1C]">
                      Ativar acesso com convite
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5C554C]">
                      Informe o token único enviado pela coordenação para confirmar seu nome e
                      instituição de vínculo e criar sua senha.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#5C554C]">
                      Código do token
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6D1F]" />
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
                          className="h-11 w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] pl-10 pr-3 font-mono text-sm uppercase tracking-wider text-[#211F1C] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8E8679] focus:border-[#211F1C] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => runTokenLookup(token)}
                        disabled={checkingToken || token.trim().length < 8}
                        className="h-11 shrink-0 rounded-xl border-2 border-[#211F1C] bg-[#FDF6E9] px-4 text-xs font-extrabold text-[#211F1C] hover:bg-[#F3D2A2] disabled:opacity-50"
                      >
                        {checkingToken ? '...' : 'Validar'}
                      </button>
                    </div>
                  </div>

                  {!invitePreview && (
                    <p className="text-xs leading-relaxed text-[#6B655B]">
                      O token garante acesso nominal exclusivo aos membros convidados do grupo de
                      pesquisa e expira automaticamente após a criação da conta.
                    </p>
                  )}

                  {invitePreview && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-1.5 border-y border-[#E4DDD0] py-3 text-sm text-[#211F1C]"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#4E6115]">
                        <Check className="h-4 w-4 stroke-[3]" />
                        <span>Convite validado</span>
                      </div>
                      {invitePreview.invited_name && (
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-[#5C554C]" />
                          <span className="font-bold">{invitePreview.invited_name}</span>
                        </div>
                      )}
                      {invitePreview.invited_institution && (
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-[#5C554C]" />
                          <span className="text-[#5C554C]">{invitePreview.invited_institution}</span>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {missingName && (
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                        Nome completo
                      </label>
                      <input
                        type="text"
                        required
                        value={fallbackName}
                        onChange={(e) => setFallbackName(e.target.value)}
                        placeholder="Nome acadêmico completo"
                        className="h-11 w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3.5 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}

                  {missingInstitution && (
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                        Instituição de vínculo
                      </label>
                      <input
                        type="text"
                        value={fallbackInstitution}
                        onChange={(e) => setFallbackInstitution(e.target.value)}
                        placeholder="Ex.: FMUSP, UNIFESP, UNICAMP"
                        className="h-11 w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3.5 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}

                  {invitePreview && (
                    <>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                          E-mail para login
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="seu.email@gmail.com"
                            className="h-11 w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] pl-10 pr-3 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                            Senha (mín. 8)
                          </label>
                          <input
                            type="password"
                            required
                            minLength={8}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="h-11 w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3.5 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                            Confirmar senha
                          </label>
                          <input
                            type="password"
                            required
                            minLength={8}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="••••••••"
                            className="h-11 w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3.5 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  {error && (
                    <div className="rounded-xl border border-[#D8B4A0] bg-[#FAF0EA] px-3.5 py-2.5 text-xs font-medium text-[#7D3B23]">
                      {error}
                    </div>
                  )}

                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading || checkingToken}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#211F1C] bg-[#B7CC49] text-sm font-extrabold text-[#211F1C] shadow-[3px_3px_0px_#211F1C] transition-colors hover:bg-[#A8BE38] disabled:opacity-60"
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
                  className="space-y-5 p-7 sm:p-8"
                >
                  <div>
                    <h2 className="font-display text-xl font-extrabold text-[#211F1C]">
                      Acessar conta
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5C554C]">
                      Entre com seu e-mail e senha para atualizar o formulário, consultar respostas e
                      explorar o calendário de congressos.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#5C554C]">
                      E-mail
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="pesquisador@email.com"
                        className="h-11 w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] pl-10 pr-3 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[#5C554C]">
                      Senha
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="h-11 w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] pl-10 pr-3 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-xl border border-[#D8B4A0] bg-[#FAF0EA] px-3.5 py-2.5 text-xs font-medium text-[#7D3B23]">
                      {error}
                    </div>
                  )}

                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-[#211F1C] bg-[#B7CC49] text-sm font-extrabold text-[#211F1C] shadow-[3px_3px_0px_#211F1C] transition-colors hover:bg-[#A8BE38] disabled:opacity-60"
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
  );
}
