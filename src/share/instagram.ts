/**
 * Android lets Instagram read only a FileProvider `content://` URI, with read permission granted on
 * the intent. A `file://` path throws FileUriExposedException or arrives as a black screen. The new
 * File API has no content URIs, so `getContentUriAsync` comes from `expo-file-system/legacy` until
 * expo-file-system exposes them again.
 */
import * as IntentLauncher from "expo-intent-launcher";
import { getContentUriAsync } from "expo-file-system/legacy";

const ADD_TO_STORY = "com.instagram.share.ADD_TO_STORY";
const FLAG_GRANT_READ_URI_PERMISSION = 0x00000001;

export type StoryShareResult = "opened" | "no-instagram";

/**
 * Opens Instagram's story composer with `fileUri` as the full-bleed background. A sticker would
 * arrive as a movable, shrunk-down element and lose the layout. `sourceApplication` is a Facebook
 * App ID that Meta documents as required, but on Android the intent works without it.
 */
export async function shareToInstagramStory(
  fileUri: string,
  sourceApplication?: string,
): Promise<StoryShareResult> {
  const contentUri = await getContentUriAsync(fileUri);

  try {
    const params: IntentLauncher.IntentLauncherParams = {
      data: contentUri,
      type: "image/jpeg",
      flags: FLAG_GRANT_READ_URI_PERMISSION,
    };

    if (sourceApplication) params.extra = { source_application: sourceApplication };

    // The intent stays implicit, because expo-intent-launcher sets a target only together with an
    // activity class name. Instagram is the only app that declares this action.
    await IntentLauncher.startActivityAsync(ADD_TO_STORY, params);

    return "opened";
  } catch {
    // ActivityNotFoundException: Instagram isn't installed, or is too old to
    // declare the action. The collage is already in the gallery either way.
    return "no-instagram";
  }
}
