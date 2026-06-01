import { execFile } from "node:child_process";
import type { OpenClawPluginApi } from "openclaw/plugins";

const CLI = "/home/ubuntu/github/dou/bin/dou-cl.js";
const TELEGRAM_CHAR_LIMIT = 4000;

function truncate(text: string, limit = TELEGRAM_CHAR_LIMIT): string {
  if (text.length <= limit) return text;
  return text.slice(0, limit - 20) + "\n\n...(truncated)";
}

function runCli(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(CLI, args, { timeout: 30_000, maxBuffer: 4 * 1024 * 1024, env: { ...process.env } }, (error, stdout, stderr) => {
      if (error) reject(new Error(stderr || error.message));
      else resolve(stdout);
    });
  });
}

export default function (api: OpenClawPluginApi) {
  api.registerCommand({
    name: "cl",
    description: "Experimental live Claude CLI session for a project",
    acceptsArgs: true,
    requireAuth: true,
    handler: async (ctx) => {
      const raw = ctx.args?.trim();
      if (!raw) {
        return { text: "Usage: /cl <project> <start|dangerous|stop|restart|status|tail|send> [message]" };
      }

      try {
        const output = await runCli(raw.split(/\s+/));
        return { text: truncate(output.trim() || "(no output)") };
      } catch (err: any) {
        return { text: `Error running /cl:\n${err.message}`, isError: true };
      }
    },
  });
}
