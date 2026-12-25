/**
 * Where files come from. Normally they sit in assets/ next to the page. In the
 * single-file build they are packed inside the page itself as base64 text, so
 * that a double-click is enough to play.
 */
const ROOT = 'assets/';
const packed = path => globalThis.document?.querySelector(`script[data-file="${path}"]`);

function unpack(text) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(text);
  const raw = atob(text), out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

const open = new Map();

/** @returns {Promise<Uint8Array>} the bytes of a file, fetched only once */
export function bytes(path) {
  if (!open.has(path)) {
    open.set(path, (async () => {
      const node = packed(path);
      if (node) { const out = unpack(node.textContent.trim()); node.remove(); return out; }
      const reply = await fetch(ROOT + path);
      if (!reply.ok) throw new Error(`Could not load ${path} (${reply.status})`);
      return new Uint8Array(await reply.arrayBuffer());
    })().catch(error => { open.delete(path); throw error; }));
  }
  return open.get(path);
}

export const json = async path => JSON.parse(new TextDecoder().decode(await bytes(path)));

/** @returns {Promise<ImageBitmap>} */
export const picture = async path => createImageBitmap(new Blob([await bytes(path)], { type: 'image/webp' }));

/** Load the lettering used on the canvas. */
export async function font(family, path, weight = '400') {
  const face = new FontFace(family, await bytes(path), { weight });
  document.fonts.add(await face.load());
}
