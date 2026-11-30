import { useCallback, useEffect, useState } from 'react';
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

const FULL_TOKEN_REGEX = /^CRG-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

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

  const runTokenLookup = useCallback(async (rawToken: string) => {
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
  }, []);

  useEffect(() => {
    if (cleanInitial.length >= 8) {
      setMode('token');
      runTokenLookup(cleanInitial);
    }
  }, [cleanInitial, runTokenLookup]);

  const clearUrlToken = () => {
    const url = new URL(window.location.href);
    if (url.searchParams.has('token')) {
      url.searchParams.delete('token');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const handleTokenInputChange = (rawValue: string) => {
    const next = rawValue.toUpperCase();
    setToken(next);
    setError(null);

    const trimmed = next.trim();
    if (invitePreview && invitePreview.token !== trimmed) {
      setInvitePreview(null);
    }

    if (FULL_TOKEN_REGEX.test(trimmed) && !checkingToken && invitePreview?.token !== trimmed) {
      void runTokenLookup(trimmed);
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

    if (res.isDevAccount) {
      window.sessionStorage.setItem('crg_just_registered', '1');
      clearUrlToken();
      setLoading(false);
      onAuthenticated(true);
      return;
    }

    window.sessionStorage.setItem('crg_just_registered', '1');
    const { error: signErr } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    clearUrlToken();
    setLoading(false);

    if (signErr) {
      window.sessionStorage.removeItem('crg_just_registered');
      setMode('login');
      setError('Conta criada com sucesso. Acesse utilizando seu e-mail e senha.');
      return;
    }

    onAuthenticated(true);
  };

  const missingName = invitePreview && !invitePreview.invited_name;
  const missingInstitution = invitePreview && !invitePreview.invited_institution;

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center px-4 py-8 sm:px-5 sm:py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 250, damping: 24 }}
        className="w-full max-w-[440px] space-y-7"
      >
        {/* Cabeçalho centralizado diretamente no background, sem box */}
        <div className="flex flex-col items-center text-center">
          <BrandLogo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#52525B]">
            Por mais artigos publicados e oportunidades compartilhadas.
          </p>
        </div>

        {/* Seletor integrado ao fundo */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl border border-[#E6E0D5] bg-[#EFECE4] p-1">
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
                className={`relative h-10 rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                  active ? 'text-[#18181B]' : 'text-[#52525B] hover:text-[#18181B]'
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

        {/* Formulário direto no background, sem caixa envoltória */}
        <AnimatePresence mode="wait">
          {mode === 'token' ? (
            <motion.form
              key="token-form"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleRegister}
              className="space-y-4"
            >
              {/* Indicador enxuto das 3 etapas */}
              <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-[#71717A]">
                <span className={invitePreview ? 'text-[#3F520F]' : 'text-[#18181B]'}>
                  1. Token
                </span>
                <span aria-hidden="true">→</span>
                <span className={invitePreview ? 'text-[#18181B]' : ''}>2. Acesso</span>
                <span aria-hidden="true">→</span>
                <span>3. Interesses</span>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                  Token de convite
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4E6115]" />
                    <input
                      type="text"
                      required
                      autoFocus={!invitePreview}
                      value={token}
                      onChange={(e) => handleTokenInputChange(e.target.value)}
                      placeholder="CRG-XXXX-XXXX-XXXX"
                      className="h-12 w-full rounded-2xl border border-[#D6D0C4] bg-white pl-10 pr-3 font-mono text-sm uppercase tracking-wider text-[#18181B] shadow-[0_1px_2px_rgba(24,24,27,0.03)] placeholder:normal-case placeholder:tracking-normal placeholder:text-[#A1A1AA] transition-colors focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                    />
                  </div>
                  {invitePreview && (
                    <button
                      type="button"
                      onClick={() => runTokenLookup(token)}
                      disabled={checkingToken || token.trim().length < 8}
                      className="h-12 shrink-0 rounded-2xl border border-[#D6D0C4] bg-white px-4 text-xs font-bold text-[#18181B] transition-colors hover:border-[#18181B] hover:bg-[#F5F2EB] disabled:opacity-45"
                    >
                      {checkingToken ? '...' : 'Trocar'}
                    </button>
                  )}
                </div>
              </div>

              <AnimatePresence initial={false}>
                {invitePreview && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-4 overflow-hidden"
                  >
                    <div className="space-y-1 border-y border-[#E6E0D5] py-3 text-sm text-[#18181B]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#3F520F]">
                          <Check className="h-4 w-4 stroke-[3]" />
                          <span>Convite confirmado</span>
                        </span>
                        {invitePreview.role === 'admin' && (
                          <span className="rounded-full border border-[#CFE08E] bg-[#F4F8E4] px-2 py-0.5 text-[10px] font-bold text-[#3F520F]">
                            Admin
                          </span>
                        )}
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
                    </div>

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
                          className="h-12 w-full rounded-2xl border border-[#D6D0C4] bg-white px-3.5 text-sm shadow-[0_1px_2px_rgba(24,24,27,0.03)] transition-colors focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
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
                          className="h-12 w-full rounded-2xl border border-[#D6D0C4] bg-white px-3.5 text-sm shadow-[0_1px_2px_rgba(24,24,27,0.03)] transition-colors focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                        />
                      </div>
                    )}

                    <div>
                      <label className="mb-1.5 block text-xs font-bold text-[#18181B]">
                        E-mail para acesso
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
                        <input
                          type="email"
                          required
                          autoFocus
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="seu.email@gmail.com"
                          className="h-12 w-full rounded-2xl border border-[#D6D0C4] bg-white pl-10 pr-3 text-sm text-[#18181B] shadow-[0_1px_2px_rgba(24,24,27,0.03)] placeholder:text-[#A1A1AA] transition-colors focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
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
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="h-12 w-full rounded-2xl border border-[#D6D0C4] bg-white px-3.5 text-sm shadow-[0_1px_2px_rgba(24,24,27,0.03)] transition-colors focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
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
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="h-12 w-full rounded-2xl border border-[#D6D0C4] bg-white px-3.5 text-sm shadow-[0_1px_2px_rgba(24,24,27,0.03)] transition-colors focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && (
                <div className="rounded-2xl border border-[#E2B5AC] bg-[#FBF0EE] px-4 py-2.5 text-xs font-medium text-[#9E3F31]">
                  {error}
                </div>
              )}

              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading || checkingToken}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#18181B] bg-[#B7CC49] text-sm font-extrabold text-[#18181B] shadow-[3px_3px_0px_#18181B] transition-colors hover:bg-[#A5BC35] disabled:opacity-60"
              >
                <span>
                  {loading
                    ? 'Criando conta...'
                    : checkingToken
                      ? 'Validando...'
                      : invitePreview
                        ? 'Criar conta e preencher interesses'
                        : 'Continuar com token'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>

              <p className="pt-1 text-center text-xs leading-relaxed text-[#71717A]">
                Após ativar seu acesso, você segue direto para o formulário rápido de interesses.
              </p>
            </motion.form>
          ) : (
            <motion.form
              key="login-form"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              onSubmit={handleLogin}
              className="space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#52525B]">
                  E-mail
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A1AA]" />
                  <input
                    type="email"
                    required
                    autoFocus
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="pesquisador@email.com"
                    className="h-12 w-full rounded-2xl border border-[#D6D0C4] bg-white pl-10 pr-3 text-sm text-[#18181B] shadow-[0_1px_2px_rgba(24,24,27,0.03)] placeholder:text-[#A1A1AA] transition-colors focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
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
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-12 w-full rounded-2xl border border-[#D6D0C4] bg-white pl-10 pr-3 text-sm text-[#18181B] shadow-[0_1px_2px_rgba(24,24,27,0.03)] placeholder:text-[#A1A1AA] transition-colors focus:border-[#18181B] focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-2xl border border-[#E2B5AC] bg-[#FBF0EE] px-4 py-2.5 text-xs font-medium text-[#9E3F31]">
                  {error}
                </div>
              )}

              <motion.button
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#18181B] bg-[#B7CC49] text-sm font-extrabold text-[#18181B] shadow-[3px_3px_0px_#18181B] transition-colors hover:bg-[#A5BC35] disabled:opacity-60"
              >
                <span>{loading ? 'Entrando...' : 'Entrar'}</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
