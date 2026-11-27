// Basic word-boundary & leetspeak-aware moderation for visitor constellation entries

const BLOCKED_TERMS = [
  'fuck',
  'shit',
  'bitch',
  'asshole',
  'bastard',
  'dick',
  'cock',
  'pussy',
  'cunt',
  'whore',
  'slut',
  'fag',
  'faggot',
  'nigger',
  'nigga',
  'retard',
  'kys',
  'kill yourself',
  'nazi',
  'hitler',
  'porn',
  'xxx',
];

function normalizeForCheck(text) {
  return text
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function containsProfanity(text) {
  if (!text) return false;
  const normalized = normalizeForCheck(text);
  for (let i = 0; i < BLOCKED_TERMS.length; i++) {
    const term = BLOCKED_TERMS[i];
    const pattern = new RegExp(`\\b${term.replace(/\s+/g, '\\s+')}\\b`, 'i');
    if (pattern.test(normalized)) {
      return true;
    }
  }
  return false;
}

export function containsUrlOrHtml(text) {
  if (!text) return false;
  return /https?:\/\/|www\.|<[^>]+>/i.test(text);
}

export function sanitizeText(text) {
  return String(text || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
