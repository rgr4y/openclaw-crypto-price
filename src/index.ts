import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import { execFile } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = join(__dirname, "..", "scripts", "get_price.py");

function runPriceScript(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile("python3", [SCRIPT_PATH, ...args], { timeout: 15_000 }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error(stderr?.trim() || err.message));
        return;
      }
      resolve(stdout.trim());
    });
  });
}

const plugin = {
  id: "openclaw-crypto-price",
  name: "OpenClaw Crypto Price",
  description: "Live cryptocurrency prices via /price command",
  register(api: OpenClawPluginApi) {
    const cfg = api.pluginConfig as Record<string, unknown> | undefined;
    const defaultCoins = (cfg?.coins as string[]) ?? [];

    api.registerCommand({
      name: "price",
      description: "Fetch live cryptocurrency prices (BTC, PAXG, XMR, ZANO)",
      acceptsArgs: true,
      requireAuth: false,
      handler: async (ctx) => {
        const userArgs = ctx.args?.trim() ?? "";
        const args = userArgs.length > 0
          ? userArgs.split(/\s+/)
          : defaultCoins;

        try {
          const output = await runPriceScript(args);
          return { text: output || "No data returned." };
        } catch (err) {
          return { text: `Error fetching prices: ${String(err)}` };
        }
      },
    });
  },
};

export default plugin;
