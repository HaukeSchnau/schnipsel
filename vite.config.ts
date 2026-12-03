import { Preset } from "@schnau/oxlint";
import { defineConfig } from "vite-plus";

// The app Metro bundles for the phone. scripts/ runs on Bun.
const app = ["App.tsx", "index.ts", "src/**"];

export default defineConfig({
  fmt: {
    sortPackageJson: {},
  },
  lint: {
    extends: [Preset.base(), Preset.react({ files: app }), Preset.expo({ files: app })],
    ignorePatterns: [...Preset.ignorePatterns],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",

      // Gesture Handler wants its side-effect import first in the entry file.
      "import/no-unassigned-import": ["error", { allow: ["react-native-gesture-handler"] }],

      // The editor restores the saved draft in an effect on mount. 1 finding.
      // https://oxc.rs/docs/guide/usage/linter/rules/react/set-state-in-effect.html
      "react/set-state-in-effect": "off",
    },
    overrides: [
      {
        // Without Effect there is no typed error channel to move these to. The layout search throws
        // where a split or a permutation guarantees an index the types can't see, the export when
        // Skia renders nothing, and the layout sheet script when a mix has no layout. 5 findings.
        files: ["src/model/layout.ts", "src/render/export.ts", "scripts/layout-sheet.ts"],
        rules: { "schnau/no-throwing-errors": "off" },
      },
    ],
  },
});
