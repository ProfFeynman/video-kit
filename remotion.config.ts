import { Config } from "@remotion/cli/config";
import { enableTailwind } from "@remotion/tailwind-v4";

// Applies to `pnpm studio`, `pnpm render` and `pnpm still`. scripts/sheet.ts
// bundles on its own and passes the same Tailwind override.

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.overrideWebpackConfig(enableTailwind);
