/** True when the event target is a form field or contenteditable. */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  const el =
    target instanceof HTMLElement
      ? target
      : target.closest?.('input, textarea, select, [contenteditable="true"]');
  if (!el) return false;
  if (el instanceof HTMLInputElement) {
    const type = el.type;
    if (
      type === 'button' ||
      type === 'submit' ||
      type === 'reset' ||
      type === 'checkbox' ||
      type === 'radio' ||
      type === 'file' ||
      type === 'range' ||
      type === 'color'
    ) {
      return false;
    }
    return !el.readOnly && !el.disabled;
  }
  if (el instanceof HTMLTextAreaElement) {
    return !el.readOnly && !el.disabled;
  }
  if (el instanceof HTMLSelectElement) {
    return !el.disabled;
  }
  if (el instanceof HTMLElement && el.isContentEditable) {
    return true;
  }
  return Boolean(
    el.closest(
      'input:not([type=button]):not([type=submit]):not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable="true"]',
    ),
  );
}

/** Monaco editor textarea / root. */
export function isMonacoTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest('.monaco-editor') ||
      target.classList.contains('monaco-mouse-cursor-text'),
  );
}
