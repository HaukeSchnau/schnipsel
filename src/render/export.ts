/**
 * Renders the same <CollageScene> the editor shows with Skia's offscreen renderer at full story
 * resolution, so the export can't disagree with the preview. JPEG at q90, because Instagram
 * re-compresses whatever it gets and PNG would only make a bigger file.
 */
import { createElement } from "react";
import { Platform } from "react-native";
import { drawAsImage, ImageFormat } from "@shopify/react-native-skia";
import { File, Paths } from "expo-file-system";
import { Asset, requestPermissionsAsync } from "expo-media-library";

import { CollageScene } from "./CollageScene";
import { canvasSize } from "#/model/geometry.ts";
import type { Collage, Photo } from "#/model/collage.ts";
import type { ImageMap } from "./images";

const JPEG_QUALITY = 90;

export interface ExportResult {
  uri: string;
  width: number;
  height: number;
}

export async function renderCollage(
  collage: Collage,
  photos: Record<string, Photo>,
  images: ImageMap,
): Promise<ExportResult> {
  const size = canvasSize(collage);
  const element = createElement(CollageScene, { collage, photos, images, size });
  const image = await drawAsImage(element, size);

  if (!image) throw new Error("Skia konnte die Collage nicht rendern.");

  const bytes = image.encodeToBytes(ImageFormat.JPEG, JPEG_QUALITY);
  image.dispose();

  const file = new File(Paths.cache, `schnipsel-${Date.now()}.jpg`);
  file.create({ overwrite: true });
  file.write(bytes);

  return { uri: file.uri, ...size };
}

/**
 * The Instagram intent never reports back whether she actually posted, and
 * sometimes the collage is just meant for someone's chat. So every export
 * lands in the gallery regardless of where it goes next.
 */
export async function saveToGallery(fileUri: string): Promise<void> {
  // Android adds to MediaStore without a permission from Android 11 on, which
  // is why that is the app's minimum. iOS asks for add-only access, which
  // reads nothing from the library.
  if (Platform.OS === "ios") await requestPermissionsAsync(true);
  await Asset.create(fileUri);
}
