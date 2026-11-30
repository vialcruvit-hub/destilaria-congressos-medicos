import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  Check,
  KeyRound,
  Lock,
  Mail,
  Phone,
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

export function EntryAuthView({ initialToken = '', onAuthenticated }: EntryAuthViewProps) {
  const cleanInitial = initialToken.trim().toUpperCase();
  const [mode, setMode] = useState<'token' | 'login'>(cleanInitial ? 'token' : 'login');

  const [token, setToken] = useState(cleanInitial);
  const [invitePreview, setInvitePreview] = useState<InvitePreview | null>(null);
  const [checkingToken, setCheckingToken] = useState(false);

  const [fallbackName, setFallbackName] = useState('');
  const [fallbackInstitution, setFallbackInstitution] = useState('');
  const [fallbackWhatsapp, setFallbackWhatsapp] = useState('');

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
      if (!res.invite.invited_whatsapp) setFallbackWhatsapp('');
    } else {
      setInvitePreview(null);
      setError(res.error || 'Token inválido ou já utilizado.');
    }
  };

  useEffect(() => {
    if (cleanInitial.length >= 8) {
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
        setError('E-mail ou senha inválidos. Confira os dados e tente novamente.');
        setLoading(false);
        return;
      }
      setLoading(false);
      onAuthenticated(false);
    } catch {
      setError('Erro de conexão ao entrar. Tente novamente.');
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
      setError('A senha precisa ter pelo menos 8 caracteres.');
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
      whatsapp: (invitePreview.invited_whatsapp || fallbackWhatsapp).trim() || undefined,
      email: email.trim().toLowerCase(),
      password,
    });

    if (!res.ok) {
      setError(res.error || 'Não foi possível concluir seu acesso.');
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
      setError('Conta criada! Entre agora com seu e-mail e senha.');
      return;
    }

    onAuthenticated(true);
  };

  const missingName = invitePreview && !invitePreview.invited_name;
  const missingInstitution = invitePreview && !invitePreview.invited_institution;
  const missingWhatsapp = invitePreview && !invitePreview.invited_whatsapp;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        className="w-full max-w-md space-y-6"
      >
        <div className="flex flex-col items-center text-center">
          <BrandLogo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#5C554C]">
            Espaço dos amigos para mapear temas, formatos que cada um curte ou prefere evitar e
            montar os primeiros times de escrita.
          </p>
        </div>

        <div className="overflow-hidden rounded-3xl border-2 border-[#211F1C] bg-white shadow-[6px_6px_0px_#211F1C]">
          {/* Switcher */}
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
              Tenho um token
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
              Já tenho conta
            </button>
          </div>

          <AnimatePresence mode="wait">
            {mode === 'login' ? (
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
                  <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">E-mail</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="seu@email.com"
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
                  <span>{loading ? 'Entrando...' : 'Entrar'}</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </motion.form>
            ) : (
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
                  <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                    Código de convite único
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
                        placeholder="DRG-XXXX-XXXX-XXXX"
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
                    className="space-y-2 rounded-2xl border-2 border-[#211F1C] bg-[#F2F6DF] p-3.5 text-xs text-[#211F1C]"
                  >
                    <div className="flex items-center gap-1.5 font-extrabold text-[#475912]">
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                      <span>Convite confirmado</span>
                    </div>
                    <div className="space-y-1 text-[#211F1C]">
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
                      {invitePreview.invited_whatsapp && (
                        <div className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5 text-[#5C554C]" />
                          <span>{invitePreview.invited_whatsapp}</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {missingName && (
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#211F1C]">
                      Seu nome completo
                    </label>
                    <input
                      type="text"
                      required
                      value={fallbackName}
                      onChange={(e) => setFallbackName(e.target.value)}
                      placeholder="Como você aparecerá no grupo"
                      className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                {missingInstitution && (
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#211F1C]">
                      Instituição / Faculdade
                    </label>
                    <input
                      type="text"
                      value={fallbackInstitution}
                      onChange={(e) => setFallbackInstitution(e.target.value)}
                      placeholder="Ex.: USP, UNIFESP, Santa Casa..."
                      className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                {missingWhatsapp && (
                  <div>
                    <label className="mb-1 block text-xs font-bold text-[#211F1C]">WhatsApp</label>
                    <input
                      type="text"
                      value={fallbackWhatsapp}
                      onChange={(e) => setFallbackWhatsapp(e.target.value)}
                      placeholder="(11) 99999-9999"
                      className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] px-3 py-2 text-sm focus:border-[#211F1C] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}

                {invitePreview && (
                  <>
                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                        Seu e-mail para login
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E8679]" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="nome@email.com"
                          className="w-full rounded-xl border-2 border-[#E4DDD0] bg-[#FAF7F1] py-2.5 pl-9 pr-3 text-sm text-[#211F1C] placeholder:text-[#8E8679] focus:border-[#211F1C] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs font-bold text-[#211F1C]">
                          Criar senha (mín. 8)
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
                      ? 'Criando acesso...'
                      : invitePreview
                        ? 'Entrar e preencher formulário'
                        : 'Validar token'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
              </motion.form>
            )}
          </AnimatePresence>
        </div>

        <p className="text-center text-[11px] text-[#6B655B]">
          Acesso restrito aos membros convidados do Destilaria Research Group.
        </p>
      </motion.div>
    </div>
  );
}
