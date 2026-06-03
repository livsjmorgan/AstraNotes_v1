/**
 * Master-password vault — PBKDF2 key derivation + AES-GCM for secure note content.
 * Session key lives in memory only; verifier blob stays in localStorage.
 */

const VAULT_KEY = 'astranotes:vault';
const CHECK_PLAINTEXT = 'astranotes-vault-v1';
const PBKDF2_ITERATIONS = 250000;

/** @type {CryptoKey | null} */
let sessionKey = null;

function encodeText(value) {
  return new TextEncoder().encode(value);
}

function toBase64(bytes) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(value) {
  if (typeof Buffer !== 'undefined') {
    return Uint8Array.from(Buffer.from(value, 'base64'));
  }
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function loadVaultRecord() {
  if (canUseFileVault()) {
    return loadVaultRecordFromFile();
  }

  try {
    const raw = localStorage.getItem(VAULT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.salt || !parsed?.checkIv || !parsed?.checkCiphertext) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveVaultRecord(record) {
  if (canUseFileVault()) {
    saveVaultRecordToFile(record);
    return;
  }
  localStorage.setItem(VAULT_KEY, JSON.stringify(record));
}

function canUseFileVault() {
  try {
    require('./storagePaths');
    require('fs');
    return true;
  } catch {
    return false;
  }
}

function loadVaultRecordFromFile() {
  const fs = require('fs');
  const { getVaultPath, ensureDataDir } = require('./storagePaths');
  try {
    ensureDataDir();
    const filePath = getVaultPath();
    if (!fs.existsSync(filePath)) return null;
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!parsed?.salt || !parsed?.checkIv || !parsed?.checkCiphertext) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveVaultRecordToFile(record) {
  const fs = require('fs');
  const { getVaultPath, ensureDataDir } = require('./storagePaths');
  ensureDataDir();
  fs.writeFileSync(getVaultPath(), JSON.stringify(record, null, 2), 'utf8');
}

async function deriveKey(password, saltBytes) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encodeText(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptWithKey(key, plaintext) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encodeText(plaintext)
  );
  return {
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext)),
  };
}

async function decryptWithKey(key, ciphertextB64, ivB64) {
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(ivB64) },
    key,
    fromBase64(ciphertextB64)
  );
  return new TextDecoder().decode(plaintext);
}

function isVaultConfigured() {
  return loadVaultRecord() !== null;
}

function isVaultUnlocked() {
  return sessionKey !== null;
}

function lockVault() {
  sessionKey = null;
}

async function setMasterPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(password, salt);
  const check = await encryptWithKey(key, CHECK_PLAINTEXT);
  saveVaultRecord({
    salt: toBase64(salt),
    checkIv: check.iv,
    checkCiphertext: check.ciphertext,
  });
  sessionKey = key;
}

async function unlockVault(password) {
  const record = loadVaultRecord();
  if (!record) return false;

  const key = await deriveKey(password, fromBase64(record.salt));
  try {
    const check = await decryptWithKey(
      key,
      record.checkCiphertext,
      record.checkIv
    );
    if (check !== CHECK_PLAINTEXT) return false;
    sessionKey = key;
    return true;
  } catch {
    return false;
  }
}

async function encryptContent(plaintext) {
  if (!sessionKey) throw new Error('VAULT_LOCKED');
  return encryptWithKey(sessionKey, plaintext);
}

async function decryptContent(ciphertext, iv) {
  if (!sessionKey) throw new Error('VAULT_LOCKED');
  return decryptWithKey(sessionKey, ciphertext, iv);
}

async function changeMasterPassword(currentPassword, newPassword) {
  const unlocked = await unlockVault(currentPassword);
  if (!unlocked) return false;

  const oldKey = sessionKey;
  const newSalt = crypto.getRandomValues(new Uint8Array(16));
  const newKey = await deriveKey(newPassword, newSalt);
  const check = await encryptWithKey(newKey, CHECK_PLAINTEXT);

  if (typeof loadNotes === 'function' && typeof persistNotes === 'function') {
    const notes = loadNotes();
    const reencrypted = await Promise.all(
      notes.map(async (note) => {
        if (!note.secure || !note.ciphertext || !note.iv) return note;
        const plaintext = await decryptWithKey(
          oldKey,
          note.ciphertext,
          note.iv
        );
        const encrypted = await encryptWithKey(newKey, plaintext);
        return {
          ...note,
          ciphertext: encrypted.ciphertext,
          iv: encrypted.iv,
        };
      })
    );
    persistNotes(reencrypted);
  }

  saveVaultRecord({
    salt: toBase64(newSalt),
    checkIv: check.iv,
    checkCiphertext: check.ciphertext,
  });
  sessionKey = newKey;
  return true;
}

/** Clears the vault and removes secure notes. Plain notes are kept. */
function resetVault() {
  lockVault();

  if (canUseFileVault()) {
    const fs = require('fs');
    const { getVaultPath } = require('./storagePaths');
    if (fs.existsSync(getVaultPath())) {
      fs.unlinkSync(getVaultPath());
    }
  } else {
    localStorage.removeItem(VAULT_KEY);
  }

  if (typeof loadNotes === 'function' && typeof persistNotes === 'function') {
    const kept = loadNotes().filter((note) => !note.secure);
    persistNotes(kept);
    return kept.length;
  }

  return 0;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    VAULT_KEY,
    isVaultConfigured,
    isVaultUnlocked,
    lockVault,
    setMasterPassword,
    unlockVault,
    encryptContent,
    decryptContent,
    changeMasterPassword,
    resetVault,
    CHECK_PLAINTEXT,
    deriveKey,
    encryptWithKey,
    decryptWithKey,
    loadVaultRecord,
    saveVaultRecord,
  };
}
