import type {
  InterestLevel,
  InviteToken,
  MemberCongressInterest,
  MemberProfile,
  MemberRole,
} from '../types/congresso';
import {
  EMPTY_QUESTIONNAIRE_DATA,
  normalizeQuestionnaireData,
} from '../data/questionnaireOptions';

export const DEV_TEST_EMAIL = 'teste@teste.com';
export const DEV_TEST_PASSWORD = 'teste';
export const DEV_USER_ID = '00000000-0000-4000-8000-000000000001';

const KEY_VERSION = 'crg_dev_version';
const CURRENT_VERSION = '4';
const KEY_SESSION = 'drg_dev_session';
const KEY_PROFILES = 'crg_dev_profiles';
const KEY_INTERESTS = 'crg_dev_interests';
const KEY_INVITES = 'crg_dev_invites';
const KEY_ACCOUNTS = 'crg_dev_accounts';

interface DevAccountCredential {
  user_id: string;
  email: string;
  password: string;
}

export interface AppSession {
  user: {
    id: string;
    email?: string;
  };
  access_token: string;
}

export function normalizeProfile(raw: Partial<MemberProfile> & { user_id: string }): MemberProfile {
  return {
    user_id: raw.user_id,
    email: raw.email || '',
    publication_email: raw.publication_email ?? null,
    full_name: raw.full_name || 'Pesquisador(a)',
    role: raw.role === 'admin' ? 'admin' : 'member',
    academic_stage: raw.academic_stage ?? null,
    institution: raw.institution ?? null,
    whatsapp: raw.whatsapp ?? null,
    areas_of_interest: Array.isArray(raw.areas_of_interest) ? raw.areas_of_interest : [],
    disliked_areas: Array.isArray(raw.disliked_areas) ? raw.disliked_areas : [],
    preferred_modalities: Array.isArray(raw.preferred_modalities) ? raw.preferred_modalities : [],
    preferred_scopes: Array.isArray(raw.preferred_scopes) ? raw.preferred_scopes : [],
    preferred_years: Array.isArray(raw.preferred_years) ? raw.preferred_years : ['2027'],
    research_goals: Array.isArray(raw.research_goals) ? raw.research_goals : [],
    questionnaire_data: normalizeQuestionnaireData(raw.questionnaire_data),
    notes: raw.notes ?? null,
    onboarding_step: typeof raw.onboarding_step === 'number' ? raw.onboarding_step : 0,
    onboarding_completed: Boolean(raw.onboarding_completed),
    created_at: raw.created_at,
    updated_at: raw.updated_at,
  };
}

function seedDefaultData(): void {
  const nowIso = new Date().toISOString();

  const initialProfiles: MemberProfile[] = [
    {
      user_id: DEV_USER_ID,
      email: DEV_TEST_EMAIL,
      publication_email: null,
      full_name: 'Pesquisador Teste (Admin)',
      role: 'admin',
      academic_stage: null,
      institution: 'Cachaça Research Group',
      whatsapp: null,
      areas_of_interest: [],
      disliked_areas: [],
      preferred_modalities: [],
      preferred_scopes: [],
      preferred_years: ['2027'],
      research_goals: [],
      questionnaire_data: { ...EMPTY_QUESTIONNAIRE_DATA },
      notes: null,
      onboarding_step: 0,
      onboarding_completed: false,
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];

  const initialInterests: MemberCongressInterest[] = [];
  const initialInvites: InviteToken[] = [];

  window.localStorage.setItem(KEY_PROFILES, JSON.stringify(initialProfiles));
  window.localStorage.setItem(KEY_INTERESTS, JSON.stringify(initialInterests));
  window.localStorage.setItem(KEY_INVITES, JSON.stringify(initialInvites));
  window.localStorage.setItem(KEY_VERSION, CURRENT_VERSION);
}

function ensureSeeded(): void {
  if (typeof window === 'undefined') return;

  if (window.localStorage.getItem(KEY_VERSION) !== CURRENT_VERSION) {
    seedDefaultData();
    return;
  }

  if (
    !window.localStorage.getItem(KEY_PROFILES) ||
    !window.localStorage.getItem(KEY_INTERESTS) ||
    !window.localStorage.getItem(KEY_INVITES)
  ) {
    seedDefaultData();
  }
}

export function isDevSessionActive(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.localStorage.getItem(KEY_SESSION));
}

export function getDevSession(): AppSession | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(KEY_SESSION);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AppSession;
  } catch {
    return null;
  }
}

function getDevAccounts(): DevAccountCredential[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(window.localStorage.getItem(KEY_ACCOUNTS) || '[]') as DevAccountCredential[];
  } catch {
    return [];
  }
}

export function signInDevAccount(email: string, password: string): boolean {
  const normEmail = email.trim().toLowerCase();
  if (normEmail === DEV_TEST_EMAIL && password === DEV_TEST_PASSWORD) {
    ensureSeeded();
    const session: AppSession = {
      user: { id: DEV_USER_ID, email: DEV_TEST_EMAIL },
      access_token: 'dev-local-token',
    };
    window.localStorage.setItem(KEY_SESSION, JSON.stringify(session));
    return true;
  }

  const matched = getDevAccounts().find(
    (acc) => acc.email.toLowerCase() === normEmail && acc.password === password
  );
  if (matched) {
    ensureSeeded();
    const session: AppSession = {
      user: { id: matched.user_id, email: matched.email },
      access_token: 'dev-local-token',
    };
    window.localStorage.setItem(KEY_SESSION, JSON.stringify(session));
    return true;
  }
  return false;
}

export function signOutDevAccount(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(KEY_SESSION);
}

export function getDevAllProfiles(): MemberProfile[] {
  ensureSeeded();
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY_PROFILES) || '[]') as Partial<MemberProfile>[];
    return raw
      .filter((p): p is Partial<MemberProfile> & { user_id: string } => Boolean(p?.user_id))
      .map((p) => normalizeProfile(p));
  } catch {
    return [];
  }
}

export function getDevProfile(userId: string): MemberProfile | null {
  return getDevAllProfiles().find((p) => p.user_id === userId) ?? null;
}

export function saveDevProfile(
  profile: Omit<MemberProfile, 'role' | 'created_at' | 'updated_at'> & { role?: MemberRole }
): MemberProfile {
  const all = getDevAllProfiles();
  const idx = all.findIndex((p) => p.user_id === profile.user_id);
  const now = new Date().toISOString();
  const existing = idx >= 0 ? all[idx] : null;
  const saved: MemberProfile = normalizeProfile({
    ...profile,
    role: existing?.role ?? (profile.user_id === DEV_USER_ID ? 'admin' : 'member'),
    created_at: existing?.created_at ?? now,
    updated_at: now,
  });
  if (idx >= 0) {
    all[idx] = saved;
  } else {
    all.push(saved);
  }
  window.localStorage.setItem(KEY_PROFILES, JSON.stringify(all));
  return saved;
}

export function getDevGroupInterests(): MemberCongressInterest[] {
  ensureSeeded();
  try {
    return JSON.parse(
      window.localStorage.getItem(KEY_INTERESTS) || '[]'
    ) as MemberCongressInterest[];
  } catch {
    return [];
  }
}

export function saveDevCongressInterest(
  userId: string,
  congressSlug: string,
  level: InterestLevel,
  proposedTopic: string | null
): MemberCongressInterest {
  const list = getDevGroupInterests();
  const idx = list.findIndex(
    (i) => i.user_id === userId && i.congress_slug === congressSlug
  );
  const item: MemberCongressInterest = {
    id: idx >= 0 ? list[idx].id : Date.now(),
    user_id: userId,
    congress_slug: congressSlug,
    interest_level: level,
    proposed_topic: proposedTopic?.trim() || null,
    created_at: idx >= 0 ? list[idx].created_at : new Date().toISOString(),
  };
  if (idx >= 0) {
    list[idx] = item;
  } else {
    list.unshift(item);
  }
  window.localStorage.setItem(KEY_INTERESTS, JSON.stringify(list));
  return item;
}

export function removeDevCongressInterest(userId: string, congressSlug: string): void {
  const list = getDevGroupInterests().filter(
    (i) => !(i.user_id === userId && i.congress_slug === congressSlug)
  );
  window.localStorage.setItem(KEY_INTERESTS, JSON.stringify(list));
}

export function batchAddDevCongressInterests(
  userId: string,
  slugs: string[],
  level: InterestLevel
): void {
  for (const slug of slugs) {
    saveDevCongressInterest(userId, slug, level, null);
  }
}

export function getDevInvites(): InviteToken[] {
  ensureSeeded();
  try {
    return JSON.parse(window.localStorage.getItem(KEY_INVITES) || '[]') as InviteToken[];
  } catch {
    return [];
  }
}

export function lookupDevInvite(token: string): InviteToken | null {
  const norm = token.trim().toUpperCase();
  if (!norm) return null;
  const match = getDevInvites().find((i) => i.token.toUpperCase() === norm);
  if (!match) return null;
  if (match.used_at) return null;
  if (match.expires_at && new Date(match.expires_at).getTime() <= Date.now()) return null;
  return match;
}

export function createDevInvite(payload: {
  invitedName?: string;
  invitedInstitution?: string;
  invitedWhatsapp?: string;
  invitedLabel?: string;
  role?: MemberRole;
  expiresInDays?: number;
}): InviteToken {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(12);
  window.crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  const token = `CRG-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
  const days = payload.expiresInDays && payload.expiresInDays > 0 ? payload.expiresInDays : 30;
  const now = new Date();
  const invitedName = (payload.invitedName ?? payload.invitedLabel ?? '').trim() || null;
  const inv: InviteToken = {
    id: `dev-inv-${Date.now()}`,
    token,
    role: payload.role === 'admin' ? 'admin' : 'member',
    invited_label: invitedName,
    invited_name: invitedName,
    invited_institution: payload.invitedInstitution?.trim() || null,
    invited_whatsapp: payload.invitedWhatsapp?.trim() || null,
    created_by: DEV_USER_ID,
    used_by: null,
    used_at: null,
    expires_at: new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString(),
    created_at: now.toISOString(),
  };
  const all = [inv, ...getDevInvites()];
  window.localStorage.setItem(KEY_INVITES, JSON.stringify(all));
  return inv;
}

export function revokeDevInvite(id: string): boolean {
  const all = getDevInvites();
  const next = all.filter((i) => !(i.id === id && !i.used_at));
  if (next.length === all.length) return false;
  window.localStorage.setItem(KEY_INVITES, JSON.stringify(next));
  return true;
}

export function registerDevWithInviteToken(payload: {
  token: string;
  fullName?: string;
  institution?: string;
  email: string;
  password: string;
}): { ok: boolean; role?: MemberRole; error?: string } {
  ensureSeeded();
  const normEmail = payload.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normEmail)) {
    return { ok: false, error: 'Informe um endereço de e-mail válido.' };
  }
  if (payload.password.length < 8) {
    return { ok: false, error: 'A senha deve ter pelo menos 8 caracteres.' };
  }

  const invites = getDevInvites();
  const invIdx = invites.findIndex((i) => i.token.toUpperCase() === payload.token.trim().toUpperCase());
  if (invIdx < 0) {
    return { ok: false, error: 'Token de convite inválido.' };
  }
  const inv = invites[invIdx];
  if (inv.used_at) {
    return { ok: false, error: 'Este token de convite já foi utilizado.' };
  }
  if (inv.expires_at && new Date(inv.expires_at).getTime() <= Date.now()) {
    return { ok: false, error: 'Este token de convite expirou.' };
  }

  const accounts = getDevAccounts();
  if (normEmail === DEV_TEST_EMAIL || accounts.some((a) => a.email.toLowerCase() === normEmail)) {
    return { ok: false, error: 'Já existe uma conta cadastrada com este e-mail.' };
  }

  const fullName = (inv.invited_name || payload.fullName || inv.invited_label || '').trim();
  const institution = (inv.invited_institution || payload.institution || '').trim() || null;
  if (fullName.length < 2) {
    return { ok: false, error: 'Informe seu nome completo.' };
  }

  const userId =
    typeof window !== 'undefined' && window.crypto?.randomUUID
      ? window.crypto.randomUUID()
      : `dev-user-${Date.now()}`;
  const nowIso = new Date().toISOString();

  // Consome token
  invites[invIdx] = { ...inv, used_by: userId, used_at: nowIso };
  window.localStorage.setItem(KEY_INVITES, JSON.stringify(invites));

  // Salva credencial local
  accounts.push({ user_id: userId, email: normEmail, password: payload.password });
  window.localStorage.setItem(KEY_ACCOUNTS, JSON.stringify(accounts));

  // Cria perfil inicial
  const profiles = getDevAllProfiles();
  profiles.unshift(
    normalizeProfile({
      user_id: userId,
      email: normEmail,
      publication_email: null,
      full_name: fullName,
      institution,
      whatsapp: null,
      role: inv.role,
      disliked_areas: [],
      questionnaire_data: { ...EMPTY_QUESTIONNAIRE_DATA },
      onboarding_step: 0,
      onboarding_completed: false,
      created_at: nowIso,
      updated_at: nowIso,
    })
  );
  window.localStorage.setItem(KEY_PROFILES, JSON.stringify(profiles));

  // Inicia sessão automaticamente
  const session: AppSession = {
    user: { id: userId, email: normEmail },
    access_token: 'dev-local-token',
  };
  window.localStorage.setItem(KEY_SESSION, JSON.stringify(session));

  return { ok: true, role: inv.role };
}
