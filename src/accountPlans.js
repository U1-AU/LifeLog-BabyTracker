export const ACCOUNT_PLAN_KEY = 'lifelog-account-plan';

export const PLANS = {
  free: {
    id: 'free',
    name: 'Basic (Free)',
    audMonthly: 0,
    summary: '1 child profile, Today overview, Daily timeline, Reminders & Basic Growth charts.',
  },
  plus: {
    id: 'plus',
    name: 'Family Plus',
    audMonthly: 9.99,
    summary: 'Unlimited profiles, Sleep Studio & Storybooks, Feeding Lab nutrition, Voice AI & Family Handoff.',
  },
};

export const PREGNANCY_ADDON = {
  id: 'pregnancy_plus',
  name: 'Pregnancy+ Premium Add-on',
  audMonthly: 4.99,
  summary: 'Interactive week-by-week 3D Pregnancy Studio, Compare Weeks, Antenatal Plan, Movement & Contraction Timer.',
};

export function loadAccountPlan() {
  try {
    const raw = localStorage.getItem(ACCOUNT_PLAN_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        tier: parsed?.tier === 'plus' ? 'plus' : 'free',
        pregnancyPlus: parsed?.pregnancyPlus !== false,
        linkedAccount: parsed?.linkedAccount?.email ? parsed.linkedAccount : null,
      };
    }
  } catch {}
  return {
    tier: 'free',
    pregnancyPlus: true,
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
