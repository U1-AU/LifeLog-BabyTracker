export const ACCOUNT_PLAN_KEY = 'lifelog-account-plan';

export const PLANS = {
  free: {
    id: 'free',
    name: 'Basic (Free)',
    audMonthly: 0,
    badge: 'Starter',
    summary: '1 child profile, Today overview, Daily timeline, Reminders & Basic Growth charts.',
  },
  plus: {
    id: 'plus',
    name: 'Family Plus',
    audMonthly: 7.99,
    audYearly: 74.99,
    badge: 'Popular',
    summary: 'Unlimited profiles, Sleep Studio & Sounds, Feeding Lab nutrition graphs, Daily/Weekly Statistics, Safety Flags & Family Handoff.',
  },
  complete: {
    id: 'complete',
    name: 'Complete Care Bundle',
    audMonthly: 12.99,
    audYearly: 119.00,
    badge: 'All-Inclusive',
    summary: 'Everything in Family Plus + Pregnancy+ 3D Studio, All 10 Certificate Designs, Voice AI Memory Pro & Multi-Carer Vault.',
  },
};

export const PREGNANCY_ADDON = {
  id: 'pregnancy_plus',
  name: 'Pregnancy+ 3D Studio Add-on',
  audMonthly: 4.99,
  summary: 'Interactive week-by-week 3D Pregnancy Studio, Compare Weeks, Antenatal Plan, Movement & Contraction Timer.',
};

export const ADDONS = [
  PREGNANCY_ADDON,
  {
    id: 'certificates_pack',
    name: 'Keepsake Certificates Pack',
    audMonthly: 2.99,
    summary: 'All 10 gender-themed & luxury milestone certificate designs with instant printable keepsakes.',
  },
  {
    id: 'ai_voice_pro',
    name: 'AI Voice & Anxiety Companion Pro',
    audMonthly: 3.99,
    summary: 'Extended contextual session memory, guided 4-7-8 calm breath audio & clinician visit prep.',
  },
  {
    id: 'family_vault',
    name: 'Family Vault & Extra Caregivers',
    audMonthly: 2.99,
    summary: 'Share live care handoff & encrypted backups with up to 8 parents, grandparents or carers.',
  },
];

export function loadAccountPlan() {
  try {
    const raw = localStorage.getItem(ACCOUNT_PLAN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        tier: ['free', 'plus', 'complete'].includes(parsed?.tier) ? parsed.tier : 'free',
        pregnancyPlus: parsed?.pregnancyPlus !== false,
        addons: typeof parsed?.addons === 'object' && parsed.addons ? parsed.addons : { certificates_pack: false, ai_voice_pro: false, family_vault: false },
        linkedAccount: parsed?.linkedAccount?.email ? parsed.linkedAccount : null,
      };
    }
  } catch {}
  return {
    tier: 'free',
    pregnancyPlus: true,
    addons: { certificates_pack: false, ai_voice_pro: false, family_vault: false },
    linkedAccount: null,
  };
}

export function saveAccountPlan(state) {
  try {
    localStorage.setItem(ACCOUNT_PLAN_KEY, JSON.stringify(state));
    window.dispatchEvent(new Event('lifelog-plan-changed'));
  } catch {}
}

export function linkLocalAccount(current, { provider, email, name }) {
  const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 120);
  if (!cleanEmail || !cleanEmail.includes('@')) throw new Error('Enter a valid email address.');
  const cleanProvider = ['apple', 'google', 'email'].includes(provider) ? provider : 'email';
  const next = {
    ...current,
    linkedAccount: {
      provider: cleanProvider,
      email: cleanEmail,
      name: String(name || cleanEmail.split('@')[0]).trim().slice(0, 60),
      linkedAt: new Date().toISOString(),
    },
  };
  saveAccountPlan(next);
  return next;
}
