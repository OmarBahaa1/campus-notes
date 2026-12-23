/**
 * Copy text, returning whether it actually worked. In-app browsers (WhatsApp,
 * Instagram) and plain-HTTP pages often block or lack the async Clipboard API,
 * so fall back to the old execCommand route before giving up.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return legacyCopy(text);
  }
}

function legacyCopy(text: string): boolean {
  const previous = document.activeElement;
  const area = document.createElement("textarea");
  area.value = text;
  area.readOnly = true; // keeps the mobile keyboard closed
  area.setAttribute("aria-hidden", "true");
  // On-screen but invisible, 16px so iOS neither scrolls nor zooms.
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px;pointer-events:none";
  document.body.appendChild(area);
  try {
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, text.length); // iOS ignores select()
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
    if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
  }
}
