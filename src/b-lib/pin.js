'use strict';
// PROPRIÉTAIRE : Personne B — hachage du PIN (sel + scrypt). Jamais le PIN en clair.
const crypto = require('crypto');

const KEY_LENGTH = 64;

/** Hypothèse retenue : 4 à 8 chiffres. */
const isValidPinFormat = (pin) => /^\d{4,8}$/.test(String(pin));
const generateSalt = () => crypto.randomBytes(16).toString('hex');
const hashPin = (pin, salt) => crypto.scryptSync(String(pin), salt, KEY_LENGTH).toString('hex');

function verifyPinHash(pin, salt, expectedHash) {
  if (!salt || !expectedHash) return false;
  const actual = Buffer.from(hashPin(pin, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

module.exports = { isValidPinFormat, generateSalt, hashPin, verifyPinHash };
