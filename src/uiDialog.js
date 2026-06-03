/**
 * Styled confirm dialog — replaces native window.confirm for delete/restore/reset flows.
 */

const dialogRoot = document.getElementById('app-dialog');
const dialogTitle = document.getElementById('app-dialog-title');
const dialogMessage = document.getElementById('app-dialog-message');
const dialogConfirm = document.getElementById('app-dialog-confirm');
const dialogCancel = document.getElementById('app-dialog-cancel');
const dialogBackdrop = dialogRoot?.querySelector('.app-dialog__backdrop');

/** @type {((value: boolean) => void) | null} */
let resolveDialog = null;

function closeDialog(result) {
  if (!dialogRoot) return;
  dialogRoot.hidden = true;
  document.body.classList.remove('app-dialog-open');
  if (resolveDialog) {
    resolveDialog(result);
    resolveDialog = null;
  }
}

function onDialogKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeDialog(false);
  }
}

if (dialogConfirm) {
  dialogConfirm.addEventListener('click', () => closeDialog(true));
}
if (dialogCancel) {
  dialogCancel.addEventListener('click', () => closeDialog(false));
}
if (dialogBackdrop) {
  dialogBackdrop.addEventListener('click', () => closeDialog(false));
}

/**
 * @param {{
 *   title?: string,
 *   message: string,
 *   confirmText?: string,
 *   cancelText?: string,
 *   variant?: 'default' | 'danger'
 * }} options
 * @returns {Promise<boolean>}
 */
function showConfirm(options) {
  const {
    title = 'Confirm',
    message,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    variant = 'default',
  } = options;

  if (!dialogRoot || !dialogTitle || !dialogMessage || !dialogConfirm || !dialogCancel) {
    return Promise.resolve(window.confirm(message));
  }

  dialogTitle.textContent = title;
  dialogMessage.textContent = message;
  dialogConfirm.textContent = confirmText;
  dialogCancel.textContent = cancelText;

  dialogConfirm.classList.remove('btn--primary', 'btn--danger');
  if (variant === 'danger') {
    dialogConfirm.classList.add('btn--danger');
  } else {
    dialogConfirm.classList.add('btn--primary');
  }

  dialogRoot.hidden = false;
  document.body.classList.add('app-dialog-open');
  document.addEventListener('keydown', onDialogKeydown, { once: false });

  const previousHandler = onDialogKeydown;
  const wrappedKeydown = (event) => {
    previousHandler(event);
    if (dialogRoot.hidden) {
      document.removeEventListener('keydown', wrappedKeydown);
    }
  };
  document.addEventListener('keydown', wrappedKeydown);

  dialogCancel.focus();

  return new Promise((resolve) => {
    resolveDialog = resolve;
  });
}

window.showConfirm = showConfirm;

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { showConfirm };
}
