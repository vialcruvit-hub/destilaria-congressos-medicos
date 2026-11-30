import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  KeyRound,
  Link2,
  Mail,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { InviteToken, MemberRole } from '../types/congresso';
import { createInvite, listInvites, revokeInvite } from '../lib/supabase';
import { isDevSessionActive } from '../lib/devAuth';

interface InviteManagerModalProps {
  open: boolean;
  accessToken: string | null;
  onClose: () => void;
}

export function InviteManagerModal({ open, accessToken, onClose }: InviteManagerModalProps) {
  const [invites, setInvites] = useState<InviteToken[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [invitedName, setInvitedName] = useState('');
  const [invitedInstitution, setInvitedInstitution] = useState('');
  const [role, setRole] = useState<MemberRole>('member');
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const devMode = isDevSessionActive();

  const load = useCallback(async () => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    const res = await listInvites(accessToken);
    if (res.error) setError(res.error);
    setInvites(res.invites);
    setLoading(false);
  }, [accessToken]);

  useEffect(() => {
    if (open) {
      load();
    }
  }, [open, load]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken) return;
    if (invitedName.trim().length < 2) {
      setError('Informe o nome completo do pesquisador convidado.');
      return;
    }
    if (invitedInstitution.trim().length < 2) {
      setError('Informe a instituição de vínculo.');
      return;
    }

    setCreating(true);
    setError(null);
    const res = await createInvite(accessToken, {
      invitedName: invitedName.trim(),
      invitedInstitution: invitedInstitution.trim(),
      role,
      expiresInDays: 30,
    });
    setCreating(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setInvitedName('');
    setInvitedInstitution('');
    if (res.invite) {
      setInvites((prev) => [res.invite!, ...prev]);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!accessToken) return;
    const res = await revokeInvite(accessToken, id);
    if (!res.ok) {
      setError(res.error || 'Erro ao revogar token.');
      return;
    }
    setInvites((prev) => prev.filter((i) => i.id !== id));
  };

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const buildDirectInviteLink = (token: string) => `${window.location.origin}/?token=${token}`;

  const buildFormalInviteText = (inv: InviteToken) => {
    const name = inv.invited_name || inv.invited_label || 'Pesquisador(a)';
    const link = buildDirectInviteLink(inv.token);
    return [
      `Prezado(a) ${name},`,
      ``,
      `Segue seu convite nominal para ingressar na plataforma científica do Cachaça Research Group:`,
      ``,
      `Link direto de acesso: ${link}`,
      `Token único: ${inv.token}`,
      ``,
      `Ao acessar, seus dados nominais estarão pré-preenchidos para definição de senha e conclusão do mapeamento metodológico.`,
    ].join('\n');
  };

  const getStatus = (inv: InviteToken): { label: string; style: string } => {
    if (inv.used_at) {
      return { label: 'Utilizado', style: 'bg-[#EFECE4] text-[#52525B] border-[#D6D0C4]' };
    }
    if (inv.expires_at && new Date(inv.expires_at).getTime() <= Date.now()) {
      return { label: 'Expirado', style: 'bg-[#FBF0EE] text-[#9E3F31] border-[#E2B5AC]' };
    }
    return { label: 'Disponível', style: 'bg-[#F4F8E4] text-[#3F520F] border-[#CFE08E]' };
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#18181B]/35 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="relative z-10 flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#E4E4E7] bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-[#E4E4E7] bg-[#FAFAFA] px-6 py-4">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3F520F]">
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>Governança de Admissão</span>
                </div>
                <h2 className="mt-1 font-display text-xl font-extrabold text-[#18181B]">
                  Gerar tokens nominais de convite
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D4D4D8] bg-white text-[#18181B] hover:border-[#18181B] hover:bg-[#F4F4F5]"
                aria-label="Fechar gerenciador de convites"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleGenerate}
              className="grid gap-3 border-b border-[#E4E4E7] bg-white px-6 py-4 sm:grid-cols-12 sm:items-end"
            >
              <div className="sm:col-span-5">
                <label className="mb-1 block text-xs font-bold text-[#18181B]">
                  Nome completo *
                </label>
                <input
                  type="text"
                  required
                  value={invitedName}
                  onChange={(e) => setInvitedName(e.target.value)}
                  placeholder="Ex.: Dra. Mariana Silva"
                  className="h-10 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-3 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="mb-1 block text-xs font-bold text-[#18181B]">
                  Instituição de vínculo *
                </label>
                <input
                  type="text"
                  required
                  value={invitedInstitution}
                  onChange={(e) => setInvitedInstitution(e.target.value)}
                  placeholder="Ex.: FMUSP / UNIFESP"
                  className="h-10 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-3 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#B7CC49]/35"
                />
              </div>

              <div className="sm:col-span-3 flex items-end gap-2">
                <div className="flex-1">
                  <label className="mb-1 block text-xs font-bold text-[#18181B]">Perfil</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as MemberRole)}
                    className="h-10 w-full rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-2.5 text-xs font-bold text-[#18181B] focus:border-[#18181B] focus:bg-white focus:outline-none"
                  >
                    <option value="member">Membro</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-12 flex justify-end">
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  disabled={creating}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#B7CC49] px-4 text-xs font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B] hover:bg-[#A5BC35] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  <span>{creating ? 'Gerando...' : 'Gerar token nominal'}</span>
                </motion.button>
              </div>
            </form>

            {devMode && (
              <div className="mx-6 mt-4 rounded-xl border border-[#CFE08E] bg-[#F4F8E4] px-3.5 py-2.5 text-xs leading-relaxed text-[#3F520F]">
                <strong>Modo de teste local:</strong> os tokens gerados aqui funcionam neste
                navegador para testar o fluxo completo (criar conta → preencher formulário). Para
                convites entre dispositivos, aplique o <code>supabase_schema.sql</code> no Supabase
                e acesse com o token fundador <code>CRG-ADMIN-7F4K-9M2Q</code>.
              </div>
            )}

            {error && (
              <div className="mx-6 mt-4 rounded-xl border border-[#E2B5AC] bg-[#FBF0EE] px-3.5 py-2.5 text-xs font-medium text-[#9E3F31]">
                {error}
              </div>
            )}

            <div className="flex-1 overflow-y-auto bg-[#FAFAFA] px-6 py-4">
              {loading ? (
                <div className="py-10 text-center text-sm text-[#71717A]">
                  Carregando convites...
                </div>
              ) : invites.length === 0 ? (
                <div className="py-10 text-center text-sm text-[#71717A]">
                  Nenhum token emitido ainda.
                </div>
              ) : (
                <div className="divide-y divide-[#E4E4E7] rounded-2xl border border-[#E4E4E7] bg-white">
                  {invites.map((inv) => {
                    const st = getStatus(inv);
                    const canUse = !inv.used_at;
                    const displayName = inv.invited_name || inv.invited_label || 'Convidado';
                    return (
                      <div
                        key={inv.id}
                        className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-sm font-extrabold text-[#18181B]">
                              {displayName}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${st.style}`}
                            >
                              {st.label}
                            </span>
                            {inv.role === 'admin' && (
                              <span className="rounded-full border border-[#D4D4D8] bg-[#F4F4F5] px-2 py-0.5 text-[10px] font-bold text-[#18181B]">
                                Admin
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-[#52525B]">
                            {inv.invited_institution || 'Instituição não informada'}
                          </div>
                          <code className="mt-1 inline-block font-mono text-[11px] font-bold text-[#3F520F]">
                            {inv.token}
                          </code>
                        </div>

                        {canUse && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                copyText(`link-${inv.id}`, buildDirectInviteLink(inv.token))
                              }
                              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#D4D4D8] bg-white px-3 text-xs font-semibold text-[#18181B] hover:border-[#18181B]"
                              title="Copiar link direto com ?token="
                            >
                              {copiedKey === `link-${inv.id}` ? (
                                <Check className="h-3.5 w-3.5 text-[#3F520F]" />
                              ) : (
                                <Link2 className="h-3.5 w-3.5" />
                              )}
                              <span>{copiedKey === `link-${inv.id}` ? 'Copiado' : 'Link'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                copyText(`invite-${inv.id}`, buildFormalInviteText(inv))
                              }
                              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#D9E79E] bg-[#F4F8E4] px-3 text-xs font-bold text-[#3F520F] hover:bg-[#E9F2C6]"
                              title="Copiar mensagem formal de convite"
                            >
                              {copiedKey === `invite-${inv.id}` ? (
                                <Check className="h-3.5 w-3.5 text-[#3F520F]" />
                              ) : (
                                <Mail className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {copiedKey === `invite-${inv.id}` ? 'Copiado' : 'Convite'}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => copyText(`code-${inv.id}`, inv.token)}
                              className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#D4D4D8] bg-white px-3 text-xs font-semibold text-[#18181B] hover:border-[#18181B]"
                            >
                              {copiedKey === `code-${inv.id}` ? (
                                <Check className="h-3.5 w-3.5 text-[#3F520F]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>{copiedKey === `code-${inv.id}` ? 'Copiado' : 'Código'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRevoke(inv.id)}
                              className="rounded-xl p-1.5 text-[#A1A1AA] hover:bg-[#FBF0EE] hover:text-[#9E3F31]"
                              title="Revogar token"
                              aria-label="Revogar token"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
