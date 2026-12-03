/** Every change writes a draft and the app reopens it, because there is no save button. */
import { File, Paths } from "expo-file-system";

import type { Collage, Photo } from "#/model/collage.ts";
import { emptyCollage } from "#/model/collage.ts";

const DRAFT_VERSION = 3;
const draftFile = new File(Paths.document, "draft.json");

export interface Draft {
  version: number;
  collage: Collage;
  photos: Photo[];
}

let pending: ReturnType<typeof setTimeout> | null = null;

/** Debounced so a slider drag doesn't hit the filesystem sixty times a second. */
export function saveDraft(collage: Collage, photos: Photo[]) {
  if (pending) clearTimeout(pending);
  pending = setTimeout(() => {
    pending = null;
    const draft: Draft = { version: DRAFT_VERSION, collage, photos };

    try {
      draftFile.create({ overwrite: true });
      draftFile.write(JSON.stringify(draft));
    } catch {
      // A failed autosave must never interrupt editing.
    }
  }, 400);
}

/**
 * Loads the last draft, dropping photos whose working copies are gone (and any
 * layers that used them) so a half-collected collage still opens.
 */
export function loadDraft(): { collage: Collage; photos: Photo[] } | null {
  if (!draftFile.exists) return null;
  let draft: Draft;

  try {
    draft = JSON.parse(draftFile.textSync());
  } catch {
    return null;
  }

  if (draft.version < 1 || draft.version > DRAFT_VERSION) return null;

  const photos = draft.photos.filter((photo) => new File(photo.uri).exists);
  const available = new Set(photos.map((p) => p.id));
  const layers = draft.collage.layers.filter((layer) => available.has(layer.photoId));

  if (photos.length === 0) return null;

  return { collage: { ...migrate(draft.collage, draft.version), layers }, photos };
}

/**
 * Brings an older draft up to date: its photos and arrangement stay, and styling fields that did
 * not exist yet get today's defaults. v1's gap, radius and safe-zone values were the old card-grid
 * defaults rather than anyone's choice, so a v1 draft gets the whole look reset.
 */
function migrate(collage: Collage, version: number): Collage {
  const fresh = emptyCollage(collage.id);

  if (version === 1) {
    return {
      ...collage,
      gap: fresh.gap,
      margin: fresh.margin,
      radius: fresh.radius,
      border: fresh.border,
      shadow: fresh.shadow,
      scatter: fresh.scatter,
      respectSafeZone: fresh.respectSafeZone,
      background: fresh.background,
    };
  }

  return {
    ...collage,
    border: collage.border ?? fresh.border,
    shadow: collage.shadow ?? fresh.shadow,
  };
}

export function clearDraft() {
  if (draftFile.exists) draftFile.delete();
}
