import { useEffect, useRef } from 'react';

const dialogStack = [];
let originalOverflow;
const focusable = 'button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]';

export default function useDialog(open, onClose) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const node = ref.current;
    const previous = document.activeElement;
    if (!dialogStack.length) originalOverflow = document.body.style.overflow;
    dialogStack.push(node);
    document.body.style.overflow = 'hidden';
    (node.querySelector('[autofocus]') || node.querySelector(focusable) || node).focus();
    const handleKey = event => {
      if (dialogStack.at(-1) !== node) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeRef.current?.(); }
      if (event.key === 'Tab') {
        const items = [...node.querySelectorAll(focusable)].filter(item => item.getClientRects().length && item.getAttribute('aria-hidden') !== 'true');
        const first = items[0];
        const last = items.at(-1);
        if (!first) { event.preventDefault(); node.focus(); }
        else if (event.shiftKey && (document.activeElement === first || document.activeElement === node || !node.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || !node.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      dialogStack.splice(dialogStack.indexOf(node), 1);
      if (!dialogStack.length) document.body.style.overflow = originalOverflow;
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);
  return ref;
}
