# SA Claude Router - OpenClaw Plugin

Route `/sa` commands từ Telegram (hoặc bất kỳ channel nào) tới Claude CLI sessions, **bypass hoàn toàn LLM** của OpenClaw. Message được xử lý deterministic, không qua AI agent.

## Kiến trúc

```
Telegram → OpenClaw Gateway → Plugin intercept /sa → Claude CLI → Response → Telegram
                                    ↓
                              KHÔNG qua LLM
```

## Cấu trúc file

```
sa-plugin/
├── openclaw.plugin.json   # Plugin manifest (id, configSchema)
├── package.json           # Package metadata + openclaw.extensions entry
├── index.ts               # Command handler logic
└── README.md              # File này
```

---

## Các file cần có

### 1. `openclaw.plugin.json` - Plugin manifest

Bắt buộc phải có `id` và `configSchema` (dù không có config gì thì vẫn phải khai báo empty object).

```json
{
  "id": "sa-claude-router",
  "name": "SA Claude Router",
  "description": "Route /sa commands to persistent Claude CLI sessions per project.",
  "configSchema": {
    "type": "object",
    "additionalProperties": false,
    "properties": {}
  }
}
```

**Lưu ý:**
- `id` phải unique, dùng làm key trong `openclaw.json > plugins.entries`
- `configSchema` **bắt buộc** - thiếu sẽ lỗi `plugin manifest requires configSchema`
- Nếu plugin cần config từ user, khai báo properties ở đây (dạng JSON Schema)

### 2. `package.json` - Package metadata

```json
{
  "name": "sa-claude-router",
  "version": "1.0.0",
  "description": "Route /sa commands to persistent Claude CLI sessions per project.",
  "type": "module",
  "openclaw": {
    "extensions": [
      "./index.ts"
    ]
  }
}
```

**Lưu ý:**
- `"type": "module"` bắt buộc (ESM)
- `openclaw.extensions` trỏ tới file entry point (TypeScript OK, OpenClaw tự transpile)
- Không cần `dependencies` nếu chỉ dùng Node.js built-in + `openclaw/plugins` types

### 3. `index.ts` - Command handler

Export default một function nhận `api: OpenClawPluginApi`:

```ts
import type { OpenClawPluginApi } from "openclaw/plugins";

export default function (api: OpenClawPluginApi) {
  api.registerCommand({
    name: "sa",                    // Tên command (không có /)
    description: "...",            // Mô tả hiện trong /help
    acceptsArgs: true,             // Nhận arguments sau command
    requireAuth: true,             // Chỉ authorized senders
    handler: async (ctx) => {
      // ctx.args = phần text sau "/sa "
      // ctx.channel = "telegram" | "discord" | ...
      // ctx.senderId = ID người gửi
      // ctx.isAuthorizedSender = boolean
      return { text: "response" }; // ReplyPayload
    },
  });
}
```

**API chính của `registerCommand`:**

| Field | Type | Mô tả |
|-------|------|--------|
| `name` | `string` | Tên command, không có `/`. Case-insensitive |
| `description` | `string` | Help text |
| `acceptsArgs` | `boolean` | `true` = nhận args. `false` = nếu có args sẽ không match |
| `requireAuth` | `boolean` | Default `true`. Chỉ allowlisted senders mới dùng được |
| `handler` | `(ctx) => ReplyPayload` | Sync hoặc async. Return `{ text, isError?, mediaUrl? }` |

**Handler context (`ctx`):**

| Field | Type | Mô tả |
|-------|------|--------|
| `args` | `string?` | Arguments sau command name |
| `commandBody` | `string` | Full command text |
| `channel` | `string` | Channel identifier (telegram, discord...) |
| `senderId` | `string?` | Sender ID |
| `isAuthorizedSender` | `boolean` | Sender có trong allowlist |
| `config` | `OpenClawConfig` | Config hiện tại |
| `from` | `string?` | Raw sender ID |
| `to` | `string?` | Raw recipient ID |
| `messageThreadId` | `number?` | Thread/topic ID |

**Return type (`ReplyPayload`):**

| Field | Type | Mô tả |
|-------|------|--------|
| `text` | `string?` | Nội dung text response |
| `isError` | `boolean?` | Đánh dấu là error message |
| `mediaUrl` | `string?` | URL file/media đính kèm |
| `mediaUrls` | `string[]?` | Nhiều media URLs |

---

## Cài đặt

### Bước 1: Đặt plugin ở đâu đó trên server

```bash
# Ví dụ
/home/ubuntu/gitlab/tmux-setup/sa-plugin/
```

### Bước 2: Install plugin vào OpenClaw

```bash
openclaw plugins install --link /path/to/sa-plugin
```

Lệnh này sẽ tự động:
- Thêm `plugins.load.paths` vào `~/.openclaw/openclaw.json`
- Thêm `plugins.installs` entry
- Thêm `plugins.entries.<id>` với `enabled: true`

### Bước 3: Restart gateway

```bash
openclaw gateway restart
```

### Bước 4: Verify

```bash
openclaw plugins list
# Phải thấy "sa-claude-router" với status "loaded"
```

---

## Config trong `~/.openclaw/openclaw.json`

Sau khi install, file config sẽ có thêm:

```json
{
  "plugins": {
    "load": {
      "paths": [
        "/home/ubuntu/gitlab/tmux-setup/sa-plugin"
      ]
    },
    "entries": {
      "sa-claude-router": {
        "enabled": true
      }
    },
    "installs": {
      "sa-claude-router": {
        "source": "path",
        "sourcePath": "/home/ubuntu/gitlab/tmux-setup/sa-plugin",
        "installPath": "/home/ubuntu/gitlab/tmux-setup/sa-plugin",
        "version": "1.0.0",
        "installedAt": "2026-03-19T18:58:00.889Z"
      }
    }
  }
}
```

**Tắt plugin:** Đổi `"enabled": true` → `"enabled": false`, restart gateway.

**Gỡ plugin:**
```bash
openclaw plugins uninstall sa-claude-router
openclaw gateway restart
```

---

## Sử dụng

### Cú pháp

```
/sa <project> <message>
```

### Danh sách project

| Project | Aliases | Directory |
|---------|---------|-----------|
| mealtracker | a, mt | /home/ubuntu/gitlab/meal-tracker |
| blm | b | /home/ubuntu/gitlab/blm |
| suaxe | c | /home/ubuntu/gitlab/suaxe |

### Ví dụ

```
/sa mealtracker tóm tắt dự án
/sa a fix bug login
/sa mt thêm feature export CSV
/sa b review code mới nhất
/sa c tao vừa hỏi gì?       ← Claude nhớ context (session persist)
```

### Xử lý lỗi

| Input | Response |
|-------|----------|
| `/sa` | Hiện usage + danh sách project |
| `/sa xyz hello` | "Unknown project" + danh sách project |
| `/sa mealtracker` | "Missing message" |

---

## Thêm project mới

Sửa `PROJECTS` map trong `index.ts`:

```ts
const PROJECTS: Record<string, { dir: string; aliases: string[] }> = {
  mealtracker: { dir: "/home/ubuntu/gitlab/meal-tracker", aliases: ["a", "mt"] },
  blm:         { dir: "/home/ubuntu/gitlab/blm",          aliases: ["b"] },
  suaxe:       { dir: "/home/ubuntu/gitlab/suaxe",         aliases: ["c"] },
  // Thêm project mới:
  newproject:  { dir: "/home/ubuntu/gitlab/new-project",   aliases: ["d", "np"] },
};
```

Sau đó restart gateway: `openclaw gateway restart`

---

## Chi tiết kỹ thuật

### Claude CLI flags

```bash
claude --print --continue --dangerously-skip-permissions --name claude_<project> "<message>"
```

| Flag | Mục đích |
|------|----------|
| `--print` | Output text only, không interactive |
| `--continue` | Resume session gần nhất trong cwd (tạo mới nếu chưa có) |
| `--dangerously-skip-permissions` | Không hỏi permission (chạy headless) |
| `--name claude_<project>` | Tên session, dễ identify |

### Concurrency

Per-project mutex: nếu 2 message cùng project đến đồng thời, message thứ 2 đợi message thứ 1 xong. Khác project thì chạy song song.

### Limits

| Limit | Giá trị |
|-------|---------|
| Timeout | 900s (15 phút) |
| Max buffer | 10 MB |
| Output truncate | 4000 chars (Telegram limit) |

---

## Tham khảo OpenClaw Plugin SDK

- Type definitions: `node_modules/openclaw/dist/plugin-sdk/plugins/types.d.ts`
- Plugin docs: `node_modules/openclaw/docs/tools/plugin.md`
- `registerCommand` doc: section "Register auto-reply commands"
- Các API khác của `OpenClawPluginApi`:
  - `registerTool()` - thêm tool cho AI agent
  - `registerHook()` - hook vào events (message_received, llm_input...)
  - `registerHttpRoute()` - thêm HTTP endpoint
  - `registerService()` - background service
  - `registerChannel()` - channel plugin mới
  - `registerCli()` - CLI subcommand
  - `on()` - lifecycle hooks
