# Security Notes

AstraNotes provides **optional secure notes** protected by a **master password**. Security is implemented in [`../../src/secureVault.js`](../../src/secureVault.js).

## Threat model (local desktop)

| Threat | Mitigation |
|--------|------------|
| Casual access to note files on disk | Secure note bodies stored as AES-GCM ciphertext |
| Wrong password attempt | Unlock fails; session key not set |
| Password verification | PBKDF2-derived key checks encrypted known plaintext blob |
| Session key in memory | Cleared on `lockVault()`; not written to disk |

This is a **local-first** app. It does not protect against malware on the same machine, memory dumps, or physical access while the vault is unlocked.

## Cryptography

| Element | Detail |
|---------|--------|
| Key derivation | PBKDF2, 250,000 iterations (`PBKDF2_ITERATIONS`) |
| Encryption | AES-GCM per note content |
| Salt | Stored in vault record |
| Verifier | Encrypted check string proves correct password without storing plaintext password |

## Storage

| Asset | Location |
|-------|----------|
| Vault record (salt, verifier) | `vault.json` under data dir, or `localStorage` key `astranotes:vault` in test environments |
| Secure note fields | `ciphertext`, `iv` on note object in `notes.json` |
| Session `CryptoKey` | In-memory only in renderer/main context while unlocked |

## User-facing controls

- Set master password in **Settings** (minimum length enforced in UI)
- Lock vault explicitly or on app quit (session cleared)
- Change master password requires current password
- Secure checkbox disabled until vault configured and unlocked
- Edit/update of secure notes throws `VAULT_LOCKED` when vault is locked

## Export behavior

When vault is locked, exports redact secure note body text. When unlocked, decrypted content can appear in export output. See `test/noteExport.test.js`.

## Operational commands

| Script | Risk |
|--------|------|
| `npm run reset-vault` | Removes vault configuration; secure notes may become unreadable without recovery |
| `npm run recover-notes` | Data recovery helper; use only with understanding of file layout |

## Recommendations for operators

- Use a strong master password unique to AstraNotes
- Lock the vault when stepping away from an unlocked session
- Back up `notes.json` and `vault.json` together from the data directory ([`../deployment/DEPLOYMENT.md`](../deployment/DEPLOYMENT.md))
- Do not commit real vault or notes files to version control

## Security testing

- `test/secureVault.test.js` — configure, unlock, encrypt/decrypt, change password
- `test/noteStorage.test.js` — secure save and `VAULT_LOCKED` on update
- Gap: full Settings + detail panel UI flow documented in [../testing/TEST_STRATEGY.md](../testing/TEST_STRATEGY.md)
