# Codex CLI Router Plugin - Hướng dẫn cấu hình & sử dụng

Plugin OpenClaw cho phép điều hướng lệnh `/cdx` từ Telegram đến các phiên Codex CLI trên nhiều project khác nhau.

---

## Mục lục

- [Yêu cầu hệ thống](#yêu-cầu-hệ-thống)
- [Cài đặt](#cài-đặt)
- [Cấu hình project](#cấu-hình-project)
- [Cách sử dụng](#cách-sử-dụng)
- [Tham số kỹ thuật](#tham-số-kỹ-thuật)
- [Cơ chế hoạt động](#cơ-chế-hoạt-động)
- [Xử lý lỗi](#xử-lý-lỗi)

---

## Yêu cầu hệ thống

| Thành phần | Yêu cầu |
|---|---|
| **OpenClaw** | Framework Telegram bot đã cài đặt và chạy |
| **Codex CLI** | Lệnh `codex` có sẵn trong `PATH` |
| **Node.js** | Hỗ trợ ES modules (Node >= 18) |
| **Thư mục project** | Các thư mục project phải tồn tại trên server |

---

## Cài đặt

### Bước 1: Clone plugin

```bash
cd /đường/dẫn/plugins/openclaw/
git clone <repo-url> codex-plugin
```

### Bước 2: Đăng ký plugin với OpenClaw

Thêm đường dẫn plugin vào cấu hình OpenClaw, trỏ đến file `index.ts`.

Plugin sử dụng cấu hình trong `openclaw.plugin.json`:

```json
{
  "id": "codex-cli-router",
  "name": "Codex CLI Router",
  "description": "Route /codex commands to persistent Codex CLI sessions per project."
}
```

### Bước 3: Kiểm tra Codex CLI

```bash
which codex        # Đảm bảo codex có trong PATH
codex --version    # Kiểm tra phiên bản
```

---

## Cấu hình project

Danh sách project được định nghĩa trong file `index.ts`, biến `PROJECTS`:

```typescript
const PROJECTS: Record<string, { dir: string; aliases: string[] }> = {
  mealtracker: { dir: "/home/ubuntu/gitlab/meal-tracker", aliases: ["a", "mt"] },
  blm:         { dir: "/home/ubuntu/gitlab/blm",          aliases: ["b"] },
  suaxe:       { dir: "/home/ubuntu/gitlab/suaxe",         aliases: ["c"] },
};
```

### Thêm project mới

Thêm một entry vào object `PROJECTS`:

```typescript
const PROJECTS: Record<string, { dir: string; aliases: string[] }> = {
  mealtracker: { dir: "/home/ubuntu/gitlab/meal-tracker", aliases: ["a", "mt"] },
  blm:         { dir: "/home/ubuntu/gitlab/blm",          aliases: ["b"] },
  suaxe:       { dir: "/home/ubuntu/gitlab/suaxe",         aliases: ["c"] },
  // Thêm project mới:
  myproject:   { dir: "/home/ubuntu/gitlab/my-project",   aliases: ["d", "mp"] },
};
```

| Trường | Mô tả |
|---|---|
| **key** (vd: `myproject`) | Tên chính của project, dùng trong lệnh `/cdx` |
| **dir** | Đường dẫn tuyệt đối đến thư mục project trên server |
| **aliases** | Mảng các tên viết tắt để gõ nhanh hơn |

### Lưu ý

- Tên project và alias **không phân biệt hoa thường** (tự động chuyển về lowercase).
- Alias phải **duy nhất** — không trùng với tên hay alias của project khác.
- Thư mục `dir` phải tồn tại trên server, nếu không sẽ báo lỗi khi gọi lệnh.

---

## Cách sử dụng

### Cú pháp

```
/cdx <project> <tin nhắn>
```

- `<project>`: Tên project hoặc alias.
- `<tin nhắn>`: Nội dung gửi đến Codex CLI.

### Ví dụ

| Lệnh | Mô tả |
|---|---|
| `/cdx mealtracker liệt kê schema database` | Gửi yêu cầu đến project mealtracker |
| `/cdx a show recent changes` | Dùng alias `a` cho mealtracker |
| `/cdx mt fix bug login` | Dùng alias `mt` cho mealtracker |
| `/cdx blm explain the auth flow` | Gửi đến project blm |
| `/cdx b refactor user service` | Dùng alias `b` cho blm |
| `/cdx suaxe add unit tests` | Gửi đến project suaxe |
| `/cdx c check for security issues` | Dùng alias `c` cho suaxe |

### Xem danh sách project

Gửi `/cdx` không kèm tham số để xem danh sách project và alias:

```
/cdx
```

Kết quả:

```
Usage: /cdx <project> <message>

Available projects:
  mealtracker (aliases: a, mt) → /home/ubuntu/gitlab/meal-tracker
  blm (aliases: b) → /home/ubuntu/gitlab/blm
  suaxe (aliases: c) → /home/ubuntu/gitlab/suaxe
```

---

## Tham số kỹ thuật

| Tham số | Giá trị | Mô tả |
|---|---|---|
| `TELEGRAM_CHAR_LIMIT` | 4000 ký tự | Giới hạn output trả về Telegram. Vượt quá sẽ bị cắt với dấu `...(truncated)` |
| `TIMEOUT_MS` | 900,000 ms (15 phút) | Thời gian tối đa chờ Codex CLI xử lý |
| `MAX_BUFFER` | 10 MB | Kích thước buffer tối đa cho stdout/stderr |

Để thay đổi các giá trị này, sửa trực tiếp trong file `index.ts`.

---

## Cơ chế hoạt động

### Luồng xử lý

```
Người dùng gửi: /cdx <project> <message>
        │
        ▼
  Phân tích project và message từ input
        │
        ▼
  Chuyển alias → tên project chính (nếu cần)
        │
        ▼
  Kiểm tra thư mục project có tồn tại không
        │
        ▼
  Lấy khóa (lock) cho project
        │
        ▼
  Thử tiếp tục phiên trước:
  codex exec resume --last --dangerously-bypass-approvals-and-sandbox "<message>"
        │
        ├── Thành công → Trả kết quả
        │
        └── Thất bại → Tạo phiên mới:
            codex exec --dangerously-bypass-approvals-and-sandbox "<message>"
                │
                ▼
          Trả kết quả (cắt nếu > 4000 ký tự)
```

### Quản lý phiên (Session)

- Plugin **tự động tiếp tục phiên cũ** (`resume --last`) nếu có.
- Nếu không có phiên cũ, tự động tạo phiên mới.
- Giúp Codex CLI duy trì ngữ cảnh (context) giữa các lần gọi.

### Khóa đồng thời (Mutex Lock)

- Mỗi project có một **khóa riêng** để đảm bảo chỉ chạy một lệnh Codex tại một thời điểm.
- Nếu 2 người gửi lệnh cùng lúc cho cùng project, lệnh thứ 2 sẽ **đợi** lệnh thứ nhất hoàn thành.
- Các project **khác nhau** có thể chạy song song.

### Xác thực (Authentication)

- Plugin yêu cầu xác thực (`requireAuth: true`).
- Chỉ người dùng Telegram đã được phân quyền trong OpenClaw mới có thể sử dụng.

---

## Xử lý lỗi

| Tình huống | Thông báo |
|---|---|
| Không truyền tham số | `Usage: /cdx <project> <message>` kèm danh sách project |
| Thiếu message | `Missing message. Usage: /cdx <project> <message>` |
| Project không tồn tại | `Unknown project: "<tên>"` kèm danh sách project |
| Thư mục project không tìm thấy | `Project directory not found: <đường dẫn>` |
| Codex CLI timeout (>15 phút) | `Timeout after 900s` |
| Lỗi Codex CLI khác | `Error running Codex CLI for <project>: <chi tiết lỗi>` |
| Output rỗng | Trả về `(no output)` |
