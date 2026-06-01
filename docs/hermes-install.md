# Hermes Install

The `dou` CLI is installed into Hermes as a user plugin at:

```text
/home/ubuntu/.hermes/plugins/dou
```

Hermes config enables it with:

```yaml
plugins:
  enabled:
  - cli-router
  - dou
  disabled: []
```

## Registered Slash Commands

```text
/cl <project> start|send|tail|stop|status|restart|dangerous <message>
/co <project> start|send|tail|stop|status|restart|yolo <message>
/dou <project> cl|co <message-or-action>
```

Preferred `/dou` shape:

```text
/dou c cl start
/dou c cl dùng superpower lên plan
/dou c co review và debate plan trong docs/abc.md
/dou c cl tail 120
```

Legacy shape still works:

```text
/dou cl c status
```

## Validation

Direct Python import test:

```bash
python3 - <<'PY'
import sys
sys.path.insert(0, '/home/ubuntu/.hermes/plugins')
import dou
print(dou._cl('c status'))
print(dou._co('c status'))
print(dou._dou('cl c status'))
PY
```

Expected output while sessions are not running:

```text
stopped: dou-cl-suaxe
stopped: dou-co-suaxe
stopped: dou-cl-suaxe
```

Restart Hermes gateway/session after changing enabled plugins so command discovery reloads `/cl`, `/co`, and `/dou`.
