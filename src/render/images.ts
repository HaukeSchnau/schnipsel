/**
 * Loads a whole set of photos into Skia, because react-native-skia's `useImage` is one hook per
 * image and can't follow a changing layer count. It returns a plain lookup, so the scene stays a
 * pure function of its props and renders the same offscreen at export time.
 */
import { useEffect, useRef, useState } from "react";
import { Skia, type SkImage } from "@shopify/react-native-skia";

import type { Photo } from "#/model/collage.ts";

export type ImageMap = Record<string, SkImage>;

export async function loadSkImage(uri: string): Promise<SkImage | null> {
  const data = await Skia.Data.fromURI(uri);

  return Skia.Image.MakeImageFromEncoded(data);
}

/** Decoded photos keyed by photo id. Missing ids are still loading. */
export function useSkImages(photos: Photo[]): ImageMap {
  const [images, setImages] = useState<ImageMap>({});
  const cache = useRef<ImageMap>({});

  useEffect(() => {
    let cancelled = false;
    const wanted = new Set(photos.map((p) => p.id));
    const missing = photos.filter((p) => !cache.current[p.id]);

    for (const id of Object.keys(cache.current)) {
      if (!wanted.has(id)) delete cache.current[id];
    }

    if (missing.length === 0) {
      setImages({ ...cache.current });

      return;
    }

    void Promise.all(
      missing.map(async (photo) => {
        const image = await loadSkImage(photo.uri);

        if (image) cache.current[photo.id] = image;
      }),
    ).then(() => {
      if (!cancelled) setImages({ ...cache.current });
    });

    return () => {
      cancelled = true;
    };
  }, [photos]);

  return images;
}
