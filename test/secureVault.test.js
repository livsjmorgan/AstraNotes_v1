const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createLocalStorageMock } = require('./helpers/localStorageMock');
const {
  isVaultConfigured,
  isVaultUnlocked,
  lockVault,
  setMasterPassword,
  unlockVault,
  encryptContent,
  decryptContent,
  changeMasterPassword,
} = require('../src/secureVault');

describe('secureVault', () => {
  beforeEach(() => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'astranotes-test-'));
    process.env.ASTRANOTES_DATA_DIR = tempDir;
    global.localStorage = createLocalStorageMock();
    lockVault();
  });

  it('is not configured until a master password is set', () => {
    assert.equal(isVaultConfigured(), false);
    assert.equal(isVaultUnlocked(), false);
  });

  it('sets a master password and unlocks the vault', async () => {
    await setMasterPassword('test-password-12');
    assert.equal(isVaultConfigured(), true);
    assert.equal(isVaultUnlocked(), true);
  });

  it('locks and unlocks with the correct password', async () => {
    await setMasterPassword('test-password-12');
    lockVault();
    assert.equal(isVaultUnlocked(), false);

    const ok = await unlockVault('test-password-12');
    assert.equal(ok, true);
    assert.equal(isVaultUnlocked(), true);
  });

  it('rejects an incorrect password on unlock', async () => {
    await setMasterPassword('test-password-12');
    lockVault();
    const ok = await unlockVault('wrong-password');
    assert.equal(ok, false);
    assert.equal(isVaultUnlocked(), false);
  });

  it('encrypts and decrypts content while unlocked', async () => {
    await setMasterPassword('test-password-12');
    const encrypted = await encryptContent('top secret');
    assert.ok(encrypted.ciphertext);
    assert.ok(encrypted.iv);

    const plaintext = await decryptContent(
      encrypted.ciphertext,
      encrypted.iv
    );
    assert.equal(plaintext, 'top secret');
  });

  it('changes the master password when the current one is correct', async () => {
    await setMasterPassword('test-password-12');
    lockVault();

    const ok = await changeMasterPassword(
      'test-password-12',
      'new-password-99'
    );
    assert.equal(ok, true);
    assert.equal(isVaultUnlocked(), true);

    lockVault();
    assert.equal(await unlockVault('test-password-12'), false);
    assert.equal(await unlockVault('new-password-99'), true);
  });
});
