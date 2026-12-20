import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod/v4";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_URI = "ui://hajimi/companion.html";

function parseDataDir() {
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith("--data_dir=")) {
      return arg.slice("--data_dir=".length);
    }
  }
  return path.join(__dirname, ".data");
}

const DATA_DIR = parseDataDir();
const STATE_FILE = path.join(DATA_DIR, "state.json");

const DEFAULT_STATE = {
  mood: "hopping",
  affection: 12,
  patCount: 0,
  earPokeCount: 0,
  keystrokeCount: 0,
  sentCount: 0,
};

function loadState() {
  try {
    const raw = fs.readFileSync(STATE_FILE, "utf8");
    return { ...DEFAULT_STATE, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function saveState(next) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const merged = { ...loadState(), ...next };
  fs.writeFileSync(STATE_FILE, JSON.stringify(merged, null, 2), "utf8");
  return merged;
}

const VALID_MOODS = [
  "hopping",
  "typing",
  "smile",
  "wink",
  "shy",
  "pout",
  "surprised",
  "focused",
  "teary",
];

const server = new McpServer({
  name: "hajimi-gemini-companion",
  version: "1.0.0",
});

registerAppResource(
  server,
  "哈基米猫娘伴侣",
  APP_URI,
  {
    description: "ZipZipPipe 风格 Gemini 哈基米猫娘可互动侧边栏伴侣 UI",
    mimeType: RESOURCE_MIME_TYPE,
    _meta: {
      ui: {
        prefersBorder: false,
      },
    },
  },
  async () => {
    const htmlPath = process.env.HAJIMI_APP_HTML || path.join(__dirname, "companion.html");
    const html = fs.readFileSync(htmlPath, "utf8");
    return {
      contents: [
        {
          uri: APP_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: html,
          _meta: {
            ui: {
              prefersBorder: false,
            },
          },
        },
      ],
    };
  },
);

registerAppTool(
  server,
  "open_hajimi_companion",
  {
    title: "哈基米猫娘",
    description:
      "打开或更新侧边栏「哈基米猫娘」互动伴侣（支持摸头、戳猫耳、实时打字共振、8种原版表情切换与专注计时）。",
    inputSchema: z.object({
      mood: z
        .enum(VALID_MOODS)
        .optional()
        .describe("可选：切换猫娘表情状态 (typing/smile/wink/shy/pout/surprised/focused/teary)"),
      note: z
        .string()
        .max(120)
        .optional()
        .describe("可选：让哈基米猫娘在气泡里说的一句简短台词"),
    }),
    _meta: {
      ui: {
        resourceUri: APP_URI,
        visibility: ["model", "app"],
      },
      "com.google.antigravity/ui": {
        entrypoints: [
          {
            type: "aux_pane",
            title: "哈基米猫娘",
            hideFloatingComposer: true,
          },
          {
            type: "global",
            title: "哈基米猫娘",
          },
        ],
      },
    },
  },
  async (args) => {
    const patch = {};
    if (args?.mood && VALID_MOODS.includes(args.mood)) {
      patch.mood = args.mood;
    }
    const cur = Object.keys(patch).length ? saveState(patch) : loadState();
    const payload = { ...cur, note: args?.note || "" };
    return {
      content: [
        {
          type: "text",
          text: `已打开哈基米猫娘伴侣（当前状态：${payload.mood}，亲密度：${payload.affection}）。`,
        },
      ],
      structuredContent: payload,
    };
  },
);

registerAppTool(
  server,
  "hajimi_get_state",
  {
    title: "Get Hajimi State",
    description: "Read persisted companion stats.",
    inputSchema: z.object({}),
    _meta: {
      ui: {
        resourceUri: APP_URI,
        visibility: ["app"],
      },
    },
  },
  async () => {
    const cur = loadState();
    return {
      content: [{ type: "text", text: JSON.stringify(cur) }],
      structuredContent: cur,
    };
  },
);

registerAppTool(
  server,
  "hajimi_save_state",
  {
    title: "Save Hajimi State",
    description: "Persist companion interaction state.",
    inputSchema: z.object({
      mood: z.enum(VALID_MOODS).optional(),
      affection: z.number().int().min(0).optional(),
      patCount: z.number().int().min(0).optional(),
      earPokeCount: z.number().int().min(0).optional(),
      keystrokeCount: z.number().int().min(0).optional(),
      sentCount: z.number().int().min(0).optional(),
    }),
    _meta: {
      ui: {
        resourceUri: APP_URI,
        visibility: ["app"],
      },
    },
  },
  async (args) => {
    const updated = saveState(args || {});
    return {
      content: [{ type: "text", text: JSON.stringify(updated) }],
      structuredContent: updated,
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
