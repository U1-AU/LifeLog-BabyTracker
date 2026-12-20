export function evaluateSafetyRisk(text = '', sleepHealth = '') {
  const combined = `${text || ''} ${sleepHealth || ''}`.toLowerCase().trim();
  if (!combined) return null;

  const isPoison = /\b(?:poison|swallowed\s+(?:battery|button|magnet|bleach|detergent|medication|pills?)|ingested|overdose)\b/i.test(combined);
  const isEmergency = /\b(?:not breathing|can.?t breathe|cannot breathe|turning blue|blue lips|cyanosis|unresponsive|unconscious|seizure|convulsion|choking|anaphylaxis|severe bleeding|bleeding heavily|head injury|drowning)\b/i.test(combined);
  if (isEmergency || isPoison) {
    return {
      severity: 'critical',
      title: isPoison
        ? 'Urgent Poisoning / Ingestion Warning'
        : 'Immediate Emergency Warning',
      message: isPoison
        ? 'Call the Poisons Information Centre on 13 11 26 immediately (or Triple Zero 000 if breathing or consciousness is affected).'
        : 'If a child or person is in immediate danger, call Triple Zero (000) now and stay with them.',
      authorities: [
        { label: 'Call 000 Emergency', tel: '000' },
        ...(isPoison ? [{ label: 'Poisons Info 13 11 26', tel: '131126' }] : []),
      ],
    };
  }

  const isUrgent = /\b(?:fever|high temp|38\.[0-9]|39\.[0-9]|40\.[0-9]|projectile vomit|forceful vomit|green vomit|blood in|dehydrat|no wet napp|bulging fontanelle|wheezing|stridor|lethargic|floppy|non.?blanching|glass test|rash|burn)\b/i.test(combined)
    || sleepHealth === 'vomited';
  if (isUrgent) {
    return {
      severity: 'urgent',
      title: 'Urgent Medical Review Recommended',
      message: 'This entry mentions symptoms that should be assessed promptly by a clinician, especially in newborns and young babies.',
      authorities: [
        { label: 'healthdirect 1800 022 222 (24/7)', tel: '1800022222' },
        { label: 'Emergency 000', tel: '000' },
      ],
    };
  }

  const isSupport = /\b(?:hurt myself|suicid|harm|can.?t cope|overwhelmed|unsafe|domestic|violence|abuse|postnatal depression|panic)\b/i.test(combined);
  if (isSupport) {
    return {
      severity: 'support',
      title: 'Parent & Family Safety Support',
      message: 'You do not have to carry this alone. Confidential 24/7 support is available right now (call 000 if anyone is in immediate danger).',
      authorities: [
        { label: 'PANDA 1300 726 306', tel: '1300726306' },
        { label: 'Lifeline 13 11 14', tel: '131114' },
        { label: '1800RESPECT 1800 737 732', tel: '1800737732' },
      ],
    };
  }

  return null;
}
