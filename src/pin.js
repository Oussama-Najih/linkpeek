import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto';

import { deleteSecret, readSecret, writeSecret } from './secret';

export const PIN_LENGTH = 4;

const PIN_KEY = 'linkpeek.pin.v1';
const DELAY_KEY = 'linkpeek.pin.delay.v1';
const LEFT_KEY = 'linkpeek.pin.left.v1';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const NEVER = Infinity;

export const DELAYS = [
  { value: 0, label: 'Toujours' },
  { value: MINUTE, label: '1 min' },
  { value: 5 * MINUTE, label: '5 min' },
  { value: 15 * MINUTE, label: '15 min' },
  { value: 30 * MINUTE, label: '30 min' },
  { value: HOUR, label: '1 heure' },
  { value: 12 * HOUR, label: '12 heures' },
  { value: DAY, label: '1 jour' },
  { value: 7 * DAY, label: '1 semaine' },
  { value: 30 * DAY, label: '1 mois' },
  { value: 365 * DAY, label: '1 an' },
  { value: NEVER, label: 'Jamais' },
];
export const DEFAULT_DELAY = 5 * MINUTE;

const FREE_TRIES = 5;
const FIRST_WAIT = 30_000;
const LONGEST_WAIT = 15 * MINUTE;

const hashOf = (pin, salt) => digestStringAsync(CryptoDigestAlgorithm.SHA256, `${salt}:${pin}`);

async function readSaved() {
  const value = await readSecret(PIN_KEY);
  return value ? (JSON.parse(value)) : null;
}

export const hasPin = async () => (await readSecret(PIN_KEY)) !== null;

export async function savePin(pin) {
  const salt = randomUUID();
  const saved = { salt, hash: await hashOf(pin, salt), failures: 0, blockedUntil: 0 };
  await writeSecret(PIN_KEY, JSON.stringify(saved));
}

export const deletePin = () => deleteSecret(PIN_KEY);

export const readBlockedUntil = async () => (await readSaved())?.blockedUntil ?? 0;

export async function checkPin(pin, now = Date.now()) {
  const saved = await readSaved();
  if (!saved) return { ok: false, blockedUntil: 0 };
  if (now < saved.blockedUntil) return { ok: false, blockedUntil: saved.blockedUntil };
  const ok = (await hashOf(pin, saved.salt)) === saved.hash;
  const failures = ok ? 0 : saved.failures + 1;
  const blockedUntil = failures < FREE_TRIES
    ? 0
    : now + Math.min(LONGEST_WAIT, FIRST_WAIT * 2 ** (failures - FREE_TRIES));
  if (failures !== saved.failures) {
    await writeSecret(PIN_KEY, JSON.stringify({ ...saved, failures, blockedUntil }));
  }
  return { ok, blockedUntil };
}

export async function readDelay() {
  const value = await readSecret(DELAY_KEY);
  return DELAYS.find((d) => String(d.value) === value)?.value ?? DEFAULT_DELAY;
}

export const writeDelay = (delay) => writeSecret(DELAY_KEY, String(delay));

export const readLeftAt = async () => Number(await readSecret(LEFT_KEY)) || 0;
export const writeLeftAt = (time) => writeSecret(LEFT_KEY, String(time));

export const mustLock = (leftAt, delay, now = Date.now()) =>
  delay !== NEVER && (delay === 0 || now < leftAt || now - leftAt >= delay);
