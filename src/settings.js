/**
 * Settings view — master password setup, unlock, and lock for secure notes.
 */

const vaultSetupForm = document.getElementById('vault-setup-form');
const vaultUnlockForm = document.getElementById('vault-unlock-form');
const vaultUnlockedPanel = document.getElementById('vault-unlocked-panel');
const vaultResetPanel = document.getElementById('vault-reset-panel');
const vaultStatus = document.getElementById('vault-status');
const vaultFeedback = document.getElementById('vault-feedback');

const setupPasswordInput = document.getElementById('vault-setup-password');
const setupConfirmInput = document.getElementById('vault-setup-confirm');
const unlockPasswordInput = document.getElementById('vault-unlock-password');
const changeCurrentInput = document.getElementById('vault-change-current');
const changeNewInput = document.getElementById('vault-change-new');
const changeConfirmInput = document.getElementById('vault-change-confirm');

function showVaultFeedback(message, isError = false) {
  vaultFeedback.textContent = message;
  vaultFeedback.hidden = false;
  vaultFeedback.classList.remove('feedback--success', 'feedback--error');
  vaultFeedback.classList.add(isError ? 'feedback--error' : 'feedback--success');
}

function clearVaultFeedback() {
  vaultFeedback.hidden = true;
  vaultFeedback.textContent = '';
  vaultFeedback.classList.remove('feedback--error');
}

function setVaultStatus(text, variant) {
  vaultStatus.innerHTML = '';
  const pill = document.createElement('span');
  pill.className = `status-pill status-pill--${variant}`;
  pill.textContent = text;
  vaultStatus.appendChild(pill);
}

function refreshVaultUi() {
  const configured = isVaultConfigured();
  const unlocked = isVaultUnlocked();

  vaultSetupForm.hidden = configured;
  vaultUnlockForm.hidden = !configured || unlocked;
  vaultUnlockedPanel.hidden = !configured || !unlocked;
  vaultResetPanel.hidden = !configured;

  if (!configured) {
    setVaultStatus('Secure notes off', 'off');
  } else if (unlocked) {
    setVaultStatus('Vault unlocked', 'unlocked');
  } else {
    setVaultStatus('Vault locked', 'locked');
  }

  if (typeof window.AstraNotes?.ui?.renderNotesList === 'function') {
    window.AstraNotes.ui.renderNotesList();
  } else if (typeof window.renderNotesList === 'function') {
    window.renderNotesList();
  }
  if (typeof window.AstraNotes?.ui?.refreshSecureNoteUi === 'function') {
    window.AstraNotes.ui.refreshSecureNoteUi();
  } else if (typeof window.refreshSecureNoteUi === 'function') {
    window.refreshSecureNoteUi();
  }
  if (typeof window.AstraNotes?.ui?.refreshSelectedNoteDetail === 'function') {
    window.AstraNotes.ui.refreshSelectedNoteDetail();
  } else if (typeof window.refreshSelectedNoteDetail === 'function') {
    window.refreshSelectedNoteDetail();
  }
}

vaultSetupForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearVaultFeedback();

  const password = setupPasswordInput.value;
  const confirm = setupConfirmInput.value;

  if (password.length < 8) {
    showVaultFeedback('Use at least 8 characters for your master password.', true);
    return;
  }
  if (password !== confirm) {
    showVaultFeedback('Passwords do not match.', true);
    return;
  }

  try {
    await setMasterPassword(password);
    setupPasswordInput.value = '';
    setupConfirmInput.value = '';
    showVaultFeedback('Master password set. Vault is unlocked.');
    refreshVaultUi();
  } catch {
    showVaultFeedback('Could not set master password. Try again.', true);
  }
});

vaultUnlockForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearVaultFeedback();

  const ok = await unlockVault(unlockPasswordInput.value);
  if (!ok) {
    showVaultFeedback('Incorrect master password.', true);
    return;
  }

  unlockPasswordInput.value = '';
  showVaultFeedback('Vault unlocked.');
  refreshVaultUi();
});

document.getElementById('vault-lock-btn').addEventListener('click', () => {
  lockVault();
  clearVaultFeedback();
  showVaultFeedback('Vault locked.');
  refreshVaultUi();
});

document.getElementById('vault-change-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  clearVaultFeedback();

  const current = changeCurrentInput.value;
  const next = changeNewInput.value;
  const confirm = changeConfirmInput.value;

  if (next.length < 8) {
    showVaultFeedback('New password must be at least 8 characters.', true);
    return;
  }
  if (next !== confirm) {
    showVaultFeedback('New passwords do not match.', true);
    return;
  }

  const ok = await changeMasterPassword(current, next);
  if (!ok) {
    showVaultFeedback('Current password is incorrect.', true);
    return;
  }

  changeCurrentInput.value = '';
  changeNewInput.value = '';
  changeConfirmInput.value = '';
  showVaultFeedback('Master password updated.');
  refreshVaultUi();
});

document.getElementById('vault-reset-btn').addEventListener('click', async () => {
  const confirmed =
    typeof showConfirm === 'function'
      ? await showConfirm({
          title: 'Reset vault',
          message:
            'This permanently deletes all secure notes and clears your master password. Your other notes are kept.',
          confirmText: 'Reset vault',
          cancelText: 'Cancel',
          variant: 'danger',
        })
      : window.confirm(
          'Reset the vault? This permanently deletes all secure notes and clears your master password. Regular notes are kept.'
        );
  if (!confirmed) return;

  resetVault();
  clearVaultFeedback();
  showVaultFeedback('Vault reset. Set a new master password when you are ready.');
  refreshVaultUi();
});

refreshVaultUi();

window.refreshVaultUi = refreshVaultUi;
