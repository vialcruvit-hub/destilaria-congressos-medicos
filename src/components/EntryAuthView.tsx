import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Check,
  KeyRound,
  Lock,
  Mail,
  User,
} from 'lucide-react';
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

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Acesso nominal por convite',
    desc: 'Cada pesquisador recebe um token único pré-vinculado ao seu nome e instituição de origem.',
  },
  {
    step: '02',
    title: 'Mapeamento metodológico estruturado',
    desc: 'Registro do e-mail oficial de publicações, áreas prioritárias, exclusões, competências e carga horária real.',
  },
  {
    step: '03',
    title: 'Células de escrita por matriz CRediT',
    desc: 'Cruzamento de quem já executa com quem quer aprender para formar núcleos equilibrados de 3 a 5 autores.',
  },
  {
    step: '04',
    title: 'Feed de pautas & radar de congressos',
    desc: 'Chamadas ativas de coautoria e calendário médico curado para orientar submissões em periódicos e anais.',
  },
];

const MINI_PIPELINE = [
  '1. PICO & Protocolo',
  '2. Busca & Triagem',
  '3. Extração & Viés',
  '4. Bioestatística',
  '5. IMRaD & EQUATOR',
  '6. Submissão & Anais',
];

export function EntryAuthView({ initialToken = '', onAuthenticated }: EntryAuthViewProps) {
  const cleanInitial = initialToken.trim().toUpperCase();
  const [mode, setMode] = useState<'token' | 'login'>(cleanInitial ? 'token' : 'token');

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
    <div className="flex min-h-screen items-center px-4 py-10 sm:px-8 lg:px-12">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Column — Editorial Landing Intro & Pipeline */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          className="space-y-7 lg:col-span-7"
        >
          <div>
            <BrandLogo />
            <h1 className="mt-6 font-display text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.12] tracking-tight text-[#211F1C]">
              Produção científica colaborativa com método, papéis claros e ritmo constante.
            </h1>
            <p className="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-[#5C554C]">
              Plataforma interna do <strong>Cachaça Research Group</strong> para mapear interesses
              clínicos, competências metodológicas por fase do manuscrito, disponibilidade semanal
              e formação de células de escrita baseadas na taxonomia CRediT e critérios do ICMJE.
            </p>
          </div>

          {/* 4-Step Guide — Clean, minimal, no excess nested boxes */}
          <div className="space-y-3 border-t border-[#E2D9C8] pt-5">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#5A6D1F]">
              Como funciona a plataforma
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {HOW_IT_WORKS.map((item) => (
                <div key={item.step} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 border-[#211F1C] bg-[#FDF6E9] font-mono text-[11px] font-extrabold text-[#211F1C]">
                    {item.step}
                  </span>
                  <div>
                    <div className="font-display text-xs sm:text-sm font-extrabold text-[#211F1C]">
                      {item.title}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5C554C]">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 6-Stage Pipeline Strip */}
          <div className="space-y-2 border-t border-[#E2D9C8] pt-4">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#6B655B]">
              Esteira científica de ponta a ponta
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MINI_PIPELINE.map((stage) => (
                <span
                  key={stage}
                  className="rounded-full border border-[#211F1C]/30 bg-white px-2.5 py-1 text-[11px] font-bold text-[#211F1C]"
                >
                  {stage}
                </span>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Right Column — Seamlessly Integrated Token & Account Card */}
        <motion.aside
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 24, delay: 0.05 }}
          className="w-full lg:col-span-5"
        >
          <div className="overflow-hidden rounded-3xl border-2 border-[#211F1C] bg-white shadow-[7px_7px_0px_#211F1C]">
            <div className="grid grid-cols-2 gap-1.5 border-b-2 border-[#211F1C] bg-[#FDF6E9] p-2">
              <button
                type="button"
                onClick={() => {
                  setMode('token');
                  setError(null);
                }}
                className={`rounded-2xl py-2.5 text-xs font-extrabold transition-all ${
                  mode === 'token'
                    ? 'border-2 border-[#211F1C] bg-[#B7CC49] text-[#211F1C] shadow-[2px_2px_0px_#211F1C]'
                    : 'text-[#5C554C] hover:bg-white/70 hover:text-[#211F1C]'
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
                className={`rounded-2xl py-2.5 text-xs font-extrabold transition-all ${
                  mode === 'login'
                    ? 'border-2 border-[#211F1C] bg-[#211F1C] text-[#FAF7F1] shadow-[2px_2px_0px_#B7CC49]'
                    : 'text-[#5C554C] hover:bg-white/70 hover:text-[#211F1C]'
                }`}
              >
                Acessar conta
              </button>
            </div>

            <AnimatePresence mode="wait">
              {mode === 'token' ? (
                <motion.form
                  key="token-form"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.16 }}
                  onSubmit={handleRegister}
                  className="space-y-4 p-6"
                >
                  <div>
                    <div className="text-xs font-extrabold text-[#211F1C]">
                      Primeiro acesso com convite nominal
                    </div>
                    <p className="mt-0.5 text-xs text-[#6B655B]">
                      Cole o token enviado pela coordenação para confirmar seu perfil e definir
                      sua senha.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                      Código do token
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#859D20]" />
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
                          className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] py-2.5 pl-9 pr-3 font-mono text-xs uppercase tracking-wider text-[#211F1C] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8E8679] focus:border-[#211F1C] focus:bg-white focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => runTokenLookup(token)}
                        disabled={checkingToken || token.trim().length < 8}
                        className="shrink-0 rounded-xl border-2 border-[#211F1C] bg-[#FDF6E9] px-3 py-2 text-xs font-bold text-[#211F1C] hover:bg-[#F3D2A2] disabled:opacity-50"
                      >
                        {checkingToken ? '...' : 'Validar'}
                      </button>
                    </div>
                  </div>

                  {invitePreview && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-1.5 rounded-2xl border-2 border-[#211F1C] bg-[#F2F6DF] p-3.5 text-xs text-[#211F1C]"
                    >
                      <div className="flex items-center gap-1.5 font-extrabold text-[#475912]">
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                        <span>Convite validado</span>
                      </div>
                      {invitePreview.invited_name && (
                        <div className="flex items-center gap-2">
                          <User className="h-3.5 w-3.5 text-[#5C554C]" />
                          <span className="font-bold">{invitePreview.invited_name}</span>
                        </div>
                      )}
                      {invitePreview.invited_institution && (
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 text-[#5C554C]" />
                          <span>{invitePreview.invited_institution}</span>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {missingName && (
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#211F1C]">
                        Nome completo
                      </label>
                      <input
                        type="text"
                        required
                        value={fallbackName}
                        onChange={(e) => setFallbackName(e.target.value)}
                        placeholder="Nome acadêmico completo"
                        className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}

                  {missingInstitution && (
                    <div>
                      <label className="mb-1 block text-xs font-bold text-[#211F1C]">
                        Instituição de vínculo
                      </label>
                      <input
                        type="text"
                        value={fallbackInstitution}
                        onChange={(e) => setFallbackInstitution(e.target.value)}
                        placeholder="Ex.: FMUSP, UNIFESP, UNICAMP..."
                        className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                      />
                    </div>
                  )}

                  {invitePreview && (
                    <>
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                          E-mail para acesso à conta
                        </label>
                        <div className="relative">
                          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                          <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="seu.email@gmail.com"
                            className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] py-2.5 pl-9 pr-3 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:bg-white focus:outline-none"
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
                            className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2.5 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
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
                            className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2.5 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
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
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    disabled={loading || checkingToken}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#211F1C] bg-[#B7CC49] py-3 text-sm font-extrabold text-[#211F1C] shadow-[3px_3px_0px_#211F1C] transition-colors hover:bg-[#A8BE38] disabled:opacity-60"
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
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.16 }}
                  onSubmit={handleLogin}
                  className="space-y-4 p-6"
                >
                  <div>
                    <div className="text-xs font-extrabold text-[#211F1C]">
                      Acesso de pesquisador cadastrado
                    </div>
                    <p className="mt-0.5 text-xs text-[#6B655B]">
                      Entre para atualizar seu mapeamento, acompanhar o feed ou consultar o
                      diretório do grupo.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">E-mail</label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="pesquisador@email.com"
                        className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] py-2.5 pl-9 pr-3 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">Senha</label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                      <input
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] py-2.5 pl-9 pr-3 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="rounded-xl border border-[#D8B4A0] bg-[#FAF0EA] px-3.5 py-2.5 text-xs font-medium text-[#7D3B23]">
                      {error}
                    </div>
                  )}

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="submit"
                    disabled={loading}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#211F1C] bg-[#B7CC49] py-3 text-sm font-extrabold text-[#211F1C] shadow-[3px_3px_0px_#211F1C] transition-colors hover:bg-[#A8BE38] disabled:opacity-60"
                  >
                    <span>{loading ? 'Autenticando...' : 'Entrar'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          <p className="mt-3 text-center text-[11px] text-[#6B655B]">
            Acesso restrito aos pesquisadores convidados · Cachaça Research Group
          </p>
        </motion.aside>
      </div>
    </div>
  );
}
