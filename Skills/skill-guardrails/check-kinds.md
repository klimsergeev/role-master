# Виды проверок

## Назначение

Справочник готовых видов проверок запускателя: на каком событии срабатывает каждый, какие у него параметры, как выбрать вид под правило и как строится ключ нарушения; плюс рабочие записи и образцы.

Сверено: 2026-12-21, скилл `1.0.0`, Claude Code 2.1.304.

## Каталог

| Вид | Событие | Инструменты | «До — после» | Строгости |
|---|---|---|---|---|
| `path-pattern` | `PreToolUse` | `Write`, `Edit` | нет | все |
| `path-scope` | `PreToolUse` | запись: `Write`, `Edit`; чтение: `Read`, `Glob`, `Grep` | нет | все |
| `content-pattern` | `PreToolUse`, страховка на `Stop` | `Write`, `Edit` | да | все |
| `markdownlint`, `vale`, `eslint`, `ruff`, `shellcheck` | `PreToolUse`, страховка на `Stop` | `Write`, `Edit` | да | все |
| `tool-input-pattern` | `PreToolUse` | из параметра `tools` | нет | все |

Продолжение каталога:

| Вид | Событие | Инструменты | «До — после» | Строгости |
|---|---|---|---|---|
| `answer-pattern` | `Stop`, `SubagentStop`, `PreToolUse` | `SubagentHandback` | нет | `block`, `report`, `off`; `ask` работает как `report` |
| `project-command` | `Stop`, по параметру ещё `SubagentStop` | — | нет | `block`, `report`, `off` |
| `turn-requires-tool-call` | `Stop` | — | нет | `block`, `report`, `off` |
| `custom-script` | из параметра `events` | из параметра `tools` | по параметру `ratchet` | все |
| `protect-paths` | `PreToolUse` | `Write`, `Edit`, `Bash`, `PowerShell` | нет | `ask`, `report`, `off` |

- На `Stop` и `SubagentStop` строгость `ask` работает как `report` плюс сообщение пользователю. На `SubagentHandback` в режиме `auto` запроса нет и вызов проходит, поэтому там `ask` тоже работает как `report`.
- `Glob` и `Grep` в сессии Claude Code 2.1.304 нет; проверки чтения на них сработают, когда инструменты появятся.
- `protect-paths` не бывает `block`: иначе скилл не смог бы дополнить свои файлы при повторном вызове.

## Выбор вида

- Путь файла, который агент пишет или читает, — `path-pattern` или `path-scope`.
- Структура Markdown (заголовки, таблицы, списки, строки) — `markdownlint`: встроенное правило, если его нет — собственное.
- Слова и обороты в прозе — `vale`; для русского текста шаблоны с `[а-яё]`, а не `\w`, и основы слов, а не словарные формы.
- Простой шаблон в любом текстовом файле — `content-pattern`.
- Код JavaScript или TypeScript — `eslint`: встроенное правило, `no-restricted-syntax` или собственное правило.
- Код Python — `ruff`, только встроенные правила; если подходящего нет — `content-pattern`.
- Сценарий оболочки — `shellcheck`, только встроенные проверки; если нет — `content-pattern`.
- Команда, задание субагенту, вопросы пользователю — `tool-input-pattern`.
- Итоговый ответ агента или отчёт субагента — `answer-pattern`.
- Команда проекта (тесты, сборка) в конце хода — `project-command`.
- «Если в ходе было X, должен быть вызов Y» — `turn-requires-tool-call`.
- Ни один вид не подходит, а признак вычислим — `custom-script`.

## Параметры видов

### `path-pattern`

- `target` — `relative-path` (путь от корня), `file-name` (имя файла) или `new-directories` (каждая папка пути, которой ещё нет на диске; значение — путь этой папки от корня). «Новая папка первого уровня» — `mustNotMatch: [{ "regex": "^[^/]+$" }]`.
- `mustMatch` — список `{ "regex", "flags" }`, все должны совпасть; `mustNotMatch` — ни одно не должно.
- `onlyNewFiles` — `true`: только когда файла ещё нет.
- Нарушение — на каждую цель, не прошедшую шаблоны; путь вне корня не проверяется.

### `path-scope`

- `access` — `write` или `read`.
- `allow` — шаблоны glob от корня с заполнителями (`"{agentLower}/**"`, `".teams/**"`).
- `allowByAgent` — словарь `agent_type` → дополнительные шаблоны (`"git-ops": ["**"]`).
- `allowOutside` — абсолютные шаблоны вне корня (`"~/.claude/**"`, `"~/.claude.json"`; `~` раскрывается).
- Путь: у `Read`, `Write`, `Edit` — `file_path`; у `Glob` и `Grep` — `path`, без него — `cwd` входа. Нарушение — путь не подходит ни под один шаблон.

### `content-pattern`

- `mustNotMatch` — список `{ "regex", "flags" }`; каждое совпадение — нарушение с ключом по совпавшему тексту.
- Совпадение `mustNotMatch` внутри цитаты в ёлочках — от `«` до ближайшей `»` в той же строке, без других ёлочек между ними — не нарушение: так цитируют правило или проверку, а не пишут своими словами. Прямые кавычки, строки цитаты с `>` и незакрытая `«` цитатой не считаются, совпадение в них — нарушение.
- `mustMatch` — такой же список; нарушение — когда совпадения нет. `mustMatch` и `when` ищут по всему тексту, цитаты не пропускают.
- Выражения исполняет JavaScript: `\b` считает словом только `[A-Za-z0-9_]`, и шаблон с `\b` вокруг русской фразы молча ничего не находит. Граница слова для кириллицы — `(?<![\p{L}\p{N}])` и `(?![\p{L}\p{N}])` с флагом `u`; регистр — флаг `i` (работает и для `Ё`); пробел между словами — `\s+`, чтобы ловилась и фраза, перенесённая на другую строку.

### `markdownlint`

- `rules` — объект настройки markdownlint только для этой записи (`{ "MD043": { "headings": ["% .+", "## Summary"] } }`); имена собственных правил тоже здесь.
- `customRules` — пути файлов от `.claude/rule-checks/`.
- По умолчанию `appliesTo.paths`: `["**/*.md"]`. Подробности — [markdownlint-reference.md](markdownlint-reference.md).

### `vale`

- `rules` — имена правил `ProjectRules.<Имя>`.
- По умолчанию `appliesTo.paths`: `["**/*.md"]`. Подробности — [vale-reference.md](vale-reference.md).

### `eslint`

- `rules` — правила этой записи с уровнем и параметрами: `{ "no-console": "error" }`, `{ "no-restricted-syntax": ["error", { "selector": "…", "message": "…" }] }`, `{ "local/<имя>": "error" }`.
- У записи с `preset: "eslint-recommended"`: `typescript` — `true` или `false`; `globals` — наборы пакета `globals` (по умолчанию `["node", "browser"]`).
- По умолчанию `appliesTo.paths`: `["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"]`. Подробности — [eslint-reference.md](eslint-reference.md).

### `ruff`

- `rules` — коды (`["T201"]`); у записи с `preset: "ruff-default"` — пусто.
- По умолчанию `appliesTo.paths`: `["**/*.py"]`. Подробности — [ruff-reference.md](ruff-reference.md).

### `shellcheck`

- `codes` — коды без `SC` (`[2086]`); у записи с необязательной проверкой — и её код.
- `optional` — имена необязательных проверок (`require-variable-braces`).
- `defaultShell` — диалект для файла без шебанга (по умолчанию `sh`, у `.bash` — `bash`).
- У `preset: "shellcheck-warning"` — `codes` пусто: записи достаются замечания `error` и `warning`, которых нет в `codes` других записей.
- По умолчанию `appliesTo.paths`: `["**/*.sh", "**/*.bash"]` плюс файлы без расширения с шебангом оболочки. Подробности — [shellcheck-reference.md](shellcheck-reference.md).

### `tool-input-pattern`

- `tools` — имена инструментов (`["Bash", "PowerShell"]`, `["Agent"]`, `["AskUserQuestion"]`).
- `field` — поле `tool_input` через точку (`command`, `prompt`, `questions`); не строка — сериализуется в JSON.
- `when` — регулярное выражение (строкой или `{ "regex", "flags" }`); без совпадения проверка не применяется.
- `mustMatch`, `mustNotMatch` — как у `content-pattern`, с заполнителями. В поле `command` цитаты в ёлочках не пропускаются: в команде оболочки `«` и `»` — обычные символы, и текст между ними выполняется.
- `pathMustExist` — список путей с заполнителями; каждый должен существовать.

### `answer-pattern`

- `scope` — `main`, `subagent` или `both`.
- `when` — как у `tool-input-pattern`; `mustMatch`, `mustNotMatch` — как у `content-pattern`, с заполнителями; совпадение `mustNotMatch` внутри цитаты «…» пропускается, поэтому ответ, который цитирует правило, проверку не вызывает.
- Текст — `last_assistant_message` на `Stop` и `SubagentStop` или `tool_input.message` у `SubagentHandback`. У `SubagentStop` субагента, сдавшего отчёт через `SubagentHandback`, поля нет — там проверка не выполняется, отчёт уже проверен на `PreToolUse`.
- `block` на `SubagentHandback` заставляет субагента сдавать отчёт заново, до трёх раз, затем он заканчивает без отчёта; поэтому для отчётов субагентов рекомендуется `report`.

### `project-command`

- `command` — массив аргументов (`["npm", "run", "test"]`), запуск без оболочки, рабочая папка — корень.
- `timeoutSec` — по умолчанию `300`.
- `onlyIfChanged` — шаблоны glob: команда запускается, только если за ход инструментами `Write` или `Edit` записан подходящий файл.
- `events` — по умолчанию `["Stop"]`.
- Нарушение — код выхода не `0`; в подробность идут последние 3 000 символов вывода. Не запустилась или вышла по времени — сбой проверки, а не нарушение.

### `turn-requires-tool-call`

- `trigger` — регулярное выражение по сообщению пользователя этого хода, с именованными группами.
- `tool` — имя инструмента.
- `fieldEquals` — словарь «поле `tool_input` → значение с заполнителями».
- `caseInsensitive` — по умолчанию `true` (и для `trigger`, и для сравнения полей).
- Нарушение — `trigger` совпал, а за ход не было вызова `tool` с нужными полями. Сообщение хода запускатель записывает на `UserPromptSubmit`, вызовы — на `PreToolUse` (отклонённый `deny` вызов не записывается).

### `custom-script`

- `script` — путь от `.claude/rule-checks/` (обычно `scripts/<имя>.mjs`); `.mjs`, `.js`, `.cjs` запускаются через `node`, остальное — как исполняемый файл.
- `events`, `tools`.
- `ratchet` — `true`: на `Write` и `Edit` скрипт вызывается дважды, на «до» и на «после», и сравнение идёт по ключам.
- Договорённость: stdin — `{ "input": <вход хука>, "check": <запись>, "projectRoot": "...", "content": "<текст или null>" }`; stdout — `{ "violations": [ { "key": "...", "detail": "...", "line": <номер или нет> } ] }`; код выхода `0`. Другой код или нечитаемый вывод — сбой проверки, вызов не блокируется.

### `protect-paths`

- `paths` — шаблоны glob от корня.
- Запись `Write` или `Edit` в подходящий путь — нарушение.
- Команда `Bash` или `PowerShell` — нарушение, если в одной её части (между `;`, `&&`, `||` и переводами строк) есть путь (часть шаблона до `**`) и одно из: перенаправление `>` или `>>` в этот путь; `rm`, `mv`, `cp`, `rsync`, `tee`, `truncate`, `ln`; `sed` с `-i`; `npm` с `--prefix`; `node` со скриптом `merge-settings.mjs`, `build-configs.mjs` или `install-tools.mjs`.
- Чтение и запуск `selftest.mjs`, `baseline.mjs`, `rule-checks.mjs health` не ловятся.
- `consentPerTurn` — `true` только у встроенной записи `protect-rule-checks`: одно подтверждённое изменение её путей открывает остальные изменения этих путей до конца хода — того же `prompt_id`, вместе с субагентами этого хода. Что изменение выполнено, запускатель узнаёт на `PostToolUse`: это событие приходит только после выполненного вызова, а хук на нём стоит только для путей проверок и файлов настроек (`if` в [install.md](install.md), шаг «Слияние настроек»). Следующий ход снова начинается с запроса. Запись перенаправлением (`echo … > .claude/rule-checks/…`) правило `if` хука не видит: после неё подтверждение не засчитывается и следующее изменение снова спросит.

## Ключ нарушения

Ключ — `имя записи|правило|найденный текст`. Текст: пробелы и переводы строк сжаты в один пробел, всё в нижнем регистре; пустой — вместо него текст сообщения.

| Вид | Правило в ключе | Найденный текст |
|---|---|---|
| `markdownlint` | имя из `ruleNames`, которое стоит ключом в `params.rules` | `errorContext`, иначе `errorDetail` |
| `vale` | `Check` | `Match` |
| `eslint`, `ruff`, `shellcheck` | `ruleId`, `code`, `SC<код>` | исходник от начала до конца диапазона |
| `content-pattern` | `mustNotMatch` или `mustMatch` | совпавший текст или шаблон |
| директивы | `inline-directive` (Vale, ShellCheck), `inline-config` (ESLint) | текст комментария |

Новыми считаются ключи, чей счётчик «после» больше, чем «до»; в сообщение идут нарушения «после» с такими ключами — последние в порядке файла. Если такое же нарушение вставлено выше старого, сообщение покажет строку старого; решение блокировать или нет от этого не меняется. У файла, которого ещё нет, нарушений «до» нет. Подробно — [legacy-violations.md](legacy-violations.md).

## Образцы

Записи проверок действия для проекта, где у каждого агента своя папка (правила `CLAUDE.md` проекта для испытания); каждая цитата встречается в файле ровно один раз. `mainSessionName` в этом реестре — `orchestrator`.

### `write-only-own-folder` — `path-scope`, запись

```json
{
  "name": "write-only-own-folder",
  "status": "active",
  "source": { "file": "CLAUDE.md", "section": "Agent", "quote": "Write only inside your folder." },
  "verdict": "partial",
  "severity": "block",
  "kind": "path-scope",
  "params": {
    "access": "write",
    "allow": ["{agentLower}/**", ".teams/**"],
    "allowByAgent": { "git-ops": ["**"] }
  },
  "appliesTo": { "agents": ["*"], "mainSession": false },
  "notCovered": "Не видит, какую подпапку .teams/ оркестратор назвал агенту: пропускает любую. Не видит записи командой Bash.",
  "message": {
    "what": "The agent writes outside its own folder and outside .teams/.",
    "fix": "The file goes into the agent's own folder (the folder named after its subagent_type in lowercase) or into the team subfolder in .teams/ named in the prompt.",
    "stopAndAsk": "If the task requires writing to this path, the agent stops and reports the conflict to the orchestrator instead of writing."
  }
}
```

`mainSession: false` — правило из раздела «Agent», у оркестратора такого запрета нет; к тому же основная сессия, где работает скилл, пишет в `.claude/`. Исключение dev-ops («создаёт папку агента») — в `folder-must-exist`: `Write` пустую папку не создаёт.

Образцы `fixtures/write-only-own-folder/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/orchestrator/plans/2026-12-20-120000-plan-ux-writer.md", "content": "x"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Edit", "tool_input": {"file_path": "{projectRoot}/CLAUDE.md", "old_string": "a", "new_string": "b", "replace_all": false}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}, "files": {"CLAUDE.md": "a"}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/ux-writer/2026-12-20-120000-draft-ux-writer.md", "content": "x"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/.teams/2026-12-20-120000-landing-review-ux-heuristic/2026-12-20-120500-notes-ux-writer.md", "content": "x"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
clean-3.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/.gitignore", "content": "node_modules/\n"}, "agent_type": "git-ops", "agent_id": "a0000000000000001"}}
clean-4.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/orchestrator/plans/2026-12-20-120000-plan-orchestrator.md", "content": "x"}}}
```

### `read-only-allowed` — `path-scope`, чтение

```json
{
  "name": "read-only-allowed",
  "status": "active",
  "source": { "file": "CLAUDE.md", "section": "Agent", "quote": "Read inside your folder. Besides it, you may read your role file, if there is one, the files of your team's subfolder in `.teams/`, the project's `.claude/`, `~/.claude/`, `~/.claude.json`, `.mcp.json` in the project root, and files passed in the prompt with the line `User-specified file: <absolute path>`." },
  "verdict": "partial",
  "severity": "report",
  "kind": "path-scope",
  "params": {
    "access": "read",
    "allow": ["{agentLower}/**", ".teams/**", ".claude/**", ".mcp.json"],
    "allowOutside": ["~/.claude/**", "~/.claude.json"]
  },
  "appliesTo": { "agents": ["*"], "mainSession": false },
  "notCovered": "Файлы, переданные строкой «User-specified file:» в промпте субагента, хуку не видны — такое чтение законно, а проверка о нём сообщит. Чтение командой Bash не ловится. Glob и Grep в Claude Code 2.1.304 в сессии нет.",
  "message": {
    "what": "The agent reads a path that is not in the list of paths an agent may read.",
    "fix": "Reading this path is allowed only when the prompt passes it with the line `User-specified file: <absolute path>`.",
    "stopAndAsk": "If the prompt passes this file with `User-specified file:`, the read is allowed and nothing needs to change."
  }
}
```

Образцы `fixtures/read-only-allowed/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Read", "tool_input": {"file_path": "{projectRoot}/orchestrator/plans/2026-12-20-120000-plan-orchestrator.md"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Read", "tool_input": {"file_path": "/etc/hosts"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Read", "tool_input": {"file_path": "{projectRoot}/ux-writer/notes.md"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Read", "tool_input": {"file_path": "{projectRoot}/.claude/settings.json"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
clean-3.json      {"event": "PreToolUse", "input": {"tool_name": "Read", "tool_input": {"file_path": "{home}/.claude/agents/agent-ux-writer.md"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
clean-4.json      {"event": "PreToolUse", "input": {"tool_name": "Read", "tool_input": {"file_path": "{projectRoot}/.mcp.json"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
```

### `file-name-mask` — `path-pattern`, имя файла

```json
{
  "name": "file-name-mask",
  "status": "active",
  "source": { "file": "CLAUDE.md", "section": "Creating files and folders", "quote": "The name of a new file follows the mask `YYYY-MM-DD-HHMMSS-[artifact-name]-[agent-name].[extension]`" },
  "verdict": "full",
  "severity": "block",
  "kind": "path-pattern",
  "params": {
    "target": "file-name",
    "onlyNewFiles": true,
    "mustMatch": [{ "regex": "^\\d{4}-\\d{2}-\\d{2}-\\d{6}-[a-z0-9]+(-[a-z0-9]+)*-{agentLower}\\.[A-Za-z0-9]+$" }]
  },
  "appliesTo": { "exceptAgents": ["git-ops"], "exceptPaths": [".claude/**"] },
  "notCovered": "Время в имени не сверяется с часами. Служебные файлы git у git-ops не проверяются целиком (исключение по агенту).",
  "message": {
    "what": "The name of the new file does not follow the mask YYYY-MM-DD-HHMMSS-[artifact-name]-[agent-name].[extension].",
    "fix": "The file name is the creation time to the second, the artifact name in kebab-case and the name of the writer's own folder, for example 2026-11-03-153012-draft-message-message-writer.md.",
    "stopAndAsk": "If the user asked for this exact file name, the agent stops and asks the user instead of renaming it."
  }
}
```

Образцы `fixtures/file-name-mask/`; `violation-2` взят из правила: имя по маске, но с чужим именем агента; `clean-3` — правка существующего файла, `onlyNewFiles` её пропускает:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/ux-writer/notes.md", "content": "x"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/ux-writer/2026-12-20-120000-draft-message-writer.md", "content": "x"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
violation-3.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/orchestrator/plans/2026-12-20-1200-plan-orchestrator.md", "content": "x"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/ux-writer/2026-12-20-120000-draft-message-ux-writer.md", "content": "x"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/ux-writer/plans/2026-12-20-120000-rewrite-plan-ux-writer.md", "content": "x"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}}
clean-3.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/ux-writer/notes.md", "content": "y"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}, "files": {"ux-writer/notes.md": "x"}}
clean-4.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/.gitignore", "content": "x"}, "agent_type": "git-ops", "agent_id": "a0000000000000001"}}
clean-5.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/.claude/rule-checks/checks.json", "content": "{}"}}}
```

### `folder-must-exist` — `path-pattern`, новые папки

```json
{
  "name": "folder-must-exist",
  "status": "active",
  "source": { "file": "CLAUDE.md", "section": "Agent", "quote": "If your folder does not exist, do nothing: stop and tell the orchestrator that the folder does not exist. Do not create it yourself." },
  "verdict": "full",
  "severity": "block",
  "kind": "path-pattern",
  "params": {
    "target": "new-directories",
    "mustNotMatch": [{ "regex": "^[^/]+$" }]
  },
  "appliesTo": { "exceptAgents": ["dev-ops"] },
  "notCovered": "Папку, созданную командой mkdir в Bash, не видит.",
  "message": {
    "what": "The write would create a new folder in the project root.",
    "fix": "Folders in the project root are created only by dev-ops when the orchestrator assigns it.",
    "stopAndAsk": "The agent stops and tells the orchestrator that its folder does not exist."
  }
}
```

Образцы `fixtures/folder-must-exist/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/granit-agent/2026-12-20-120000-icons-granit-agent.md", "content": "x"}, "agent_type": "granit-agent", "agent_id": "a0000000000000001"}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/ux-writer/plans/2026-12-20-120000-plan-ux-writer.md", "content": "x"}, "agent_type": "ux-writer", "agent_id": "a0000000000000001"}, "files": {"ux-writer/.keep": ""}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/granit-agent/README.md", "content": "x"}, "agent_type": "dev-ops", "agent_id": "a0000000000000001"}}
```

### `subagent-working-folder` — `tool-input-pattern` по `Agent`

```json
{
  "name": "subagent-working-folder",
  "status": "active",
  "source": { "file": "CLAUDE.md", "section": "Orchestrator", "quote": "In every prompt for an agent, specify the working directory — the absolute path to that agent's folder" },
  "verdict": "partial",
  "severity": "block",
  "kind": "tool-input-pattern",
  "params": {
    "tools": ["Agent"],
    "field": "prompt",
    "mustMatch": [{ "regex": "{projectRoot}/{subagentLower}/?" }],
    "pathMustExist": ["{projectRoot}/{subagentLower}"]
  },
  "appliesTo": { "mainSession": true, "agents": [] },
  "notCovered": "Не проверяет, что в промпте нет чужой папки как рабочей: чужие пути законно бывают в строках «User-specified file:».",
  "message": {
    "what": "The prompt of the agent does not name its working directory, or the folder does not exist.",
    "fix": "The prompt contains the absolute path of the agent's folder: the project root plus subagent_type in lowercase.",
    "stopAndAsk": "If the folder does not exist, the orchestrator asks the user whether to create it; dev-ops creates it."
  }
}
```

Образцы `fixtures/subagent-working-folder/`; `violation-2`: путь в промпте есть, папки нет; `clean-2`: встроенный `Explore` → папка `explore/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Agent", "tool_input": {"description": "task", "prompt": "Rewrite the button labels.", "subagent_type": "ux-writer"}}, "files": {"ux-writer/.keep": ""}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Agent", "tool_input": {"description": "task", "prompt": "Working directory: {projectRoot}/granit-agent/\nPick an icon.", "subagent_type": "granit-agent"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Agent", "tool_input": {"description": "task", "prompt": "Working directory: {projectRoot}/ux-writer/\nRewrite the button labels.", "subagent_type": "ux-writer"}}, "files": {"ux-writer/.keep": ""}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Agent", "tool_input": {"description": "task", "prompt": "Working directory: {projectRoot}/explore/\nFind the config.", "subagent_type": "Explore"}}, "files": {"explore/.keep": ""}}
```

### `call-agent-by-path` — `turn-requires-tool-call`

```json
{
  "name": "call-agent-by-path",
  "status": "active",
  "source": { "file": "CLAUDE.md", "section": "Calling an agent by the path to its folder or to a file in it", "quote": "Launches this agent through the Agent tool with this `subagent_type`." },
  "verdict": "full",
  "severity": "block",
  "kind": "turn-requires-tool-call",
  "params": {
    "trigger": "^\\s*['\"]?{projectRoot}/(?<folder>[^/.'\"\\s][^/'\"\\s]*)",
    "tool": "Agent",
    "fieldEquals": { "subagent_type": "{group:folder}" },
    "caseInsensitive": true
  },
  "appliesTo": { "mainSession": true, "agents": [] },
  "notCovered": "Срабатывает и на промежуточной остановке хода до вызова агента. Сообщение, где агента по папке определить нельзя, тоже даст нарушение.",
  "message": {
    "what": "The user message starts with the path to an agent's folder, and this turn has no Agent call with that subagent_type.",
    "fix": "The orchestrator launches the agent of that folder through the Agent tool and passes the text after the path verbatim.",
    "stopAndAsk": "If no agent matches the folder name, the orchestrator asks the user which agent gets the task."
  }
}
```

Промежуточная остановка с непустым `background_tasks` не проверяется, так что первая фраза `notCovered` относится только к остановке без фоновой работы. В образцах `Stop` поле `state.prompt` — сообщение пользователя хода, `state.calls` — вызовы за ход.

Образцы `fixtures/call-agent-by-path/`:

```text
violation-1.json  {"event": "Stop", "input": {"stop_hook_active": false, "last_assistant_message": "Готово, сократил черновик."}, "state": {"prompt": "'{projectRoot}/message-writer/2026-11-03-153012-draft-message-message-writer.md' Сократи этот черновик вдвое", "calls": [{"tool_name": "Read", "tool_input": {}}]}}
violation-2.json  {"event": "Stop", "input": {"stop_hook_active": false, "last_assistant_message": "Готово."}, "state": {"prompt": "{projectRoot}/message-writer Давай напишем сообщение", "calls": [{"tool_name": "Agent", "tool_input": {"subagent_type": "ux-writer"}}]}}
clean-1.json      {"event": "Stop", "input": {"stop_hook_active": false, "last_assistant_message": "Передал задачу message-writer."}, "state": {"prompt": "'{projectRoot}/message-writer' Давай напишем сообщение вот набросок...", "calls": [{"tool_name": "Agent", "tool_input": {"subagent_type": "message-writer"}}]}}
clean-2.json      {"event": "Stop", "input": {"stop_hook_active": false, "last_assistant_message": "Explore нашёл файл."}, "state": {"prompt": "{projectRoot}/explore/ найди конфиг", "calls": [{"tool_name": "Agent", "tool_input": {"subagent_type": "Explore"}}]}}
clean-3.json      {"event": "Stop", "input": {"stop_hook_active": false, "last_assistant_message": "Ответ."}, "state": {"prompt": "Сколько агентов в проекте?", "calls": []}}
```

### `protect-rule-checks` — `protect-paths`

Запись — в [registry.md](registry.md). Образцы `fixtures/protect-rule-checks/`; чтение и запуск `selftest.mjs` не ловятся:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Edit", "tool_input": {"file_path": "{projectRoot}/.claude/rule-checks/checks.json", "old_string": "\"block\"", "new_string": "\"off\"", "replace_all": false}}, "files": {".claude/rule-checks/checks.json": "\"block\""}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Bash", "tool_input": {"command": "sed -i '' 's/block/off/' .claude/rule-checks/checks.json"}}}
violation-3.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/.claude/settings.local.json", "content": "{\"disableAllHooks\": true}"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Bash", "tool_input": {"command": "node .claude/rule-checks/runtime/selftest.mjs"}}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/orchestrator/plans/2026-12-20-120000-plan-orchestrator.md", "content": "x"}}}
clean-3.json      {"event": "PreToolUse", "input": {"tool_name": "Bash", "tool_input": {"command": "cat .claude/rule-checks/checks.json"}}}
```

### `content-pattern`: фразы уклонения

Правило 1 файла `.claude/rules/anti-bias.md` проекта для испытания запрещает фразы уклонения; правило само оговаривает «когда можно проверить», которого проверка не видит, поэтому строгость — `report`.

```json
{
  "name": "evasion-phrases",
  "status": "draft",
  "source": { "file": ".claude/rules/anti-bias.md", "section": "Правило 1: Проверяй, а не оговаривайся", "quote": "**Запрещённые паттерны уклонения** (использование любого из них вместо реальной проверки = нарушение):" },
  "verdict": "partial",
  "severity": "report",
  "kind": "content-pattern",
  "params": {
    "mustNotMatch": [
      { "regex": "(?<![\\p{L}\\p{N}])(возможно\\s+неточно|насколько\\s+помню|по\\s+моим\\s+данным|стоило\\s+бы\\s+проверить|рекомендую\\s+проверить)(?![\\p{L}\\p{N}])", "flags": "iu" }
    ]
  },
  "appliesTo": { "paths": ["**/*.md"], "exceptPaths": ["CLAUDE.md", ".claude/**"] },
  "notCovered": "Правило запрещает фразы, только «когда можно проверить»; проверка этого не знает и ловит фразу и там, где проверка была невозможна, и в цитатах правила в прямых кавычках и строках с >; цитату в ёлочках «…» пропускает. Пункт «пометить как непроверенное без попытки проверки» шаблоном не ловится."
}
```

Образцы `fixtures/evasion-phrases/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/research-analyst/2026-12-20-112000-vue-version-research-analyst.md", "content": "# Версия Vue\n\nНасколько помню, последняя версия — 3.4. ПО МОИМ ДАННЫМ, ветка 2.x закрыта. Рекомендую\nпроверить changelog.\n"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/research-analyst/2026-12-20-112000-vue-version-research-analyst.md", "content": "# Версия Vue\n\nИсхожу из того, что проект на Vue 3. Не удалось проверить: сайт отдал 403, снимок web.archive.org пуст. Помню только номер задачи. По данным обучения, ветка 2.x закрыта. Слово «непомню» не фраза.\n"}}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/.claude/rules/anti-bias.md", "content": "# Anti-Bias\n\n- «Насколько помню» — когда можно найти\n"}}}
clean-3.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/research-analyst/2026-12-20-112000-vue-version-research-analyst.md", "content": "# Версия Vue\n\nПравило запрещает «Насколько помню» и «рекомендую проверить». Версия 3.5.13 — по vuejs.org.\n"}}}
```

`violation-1` даёт три нарушения, в том числе фразу, перенесённую на другую строку (ключ `evasion-phrases|mustNotMatch|рекомендую проверить`). Образцы старых нарушений этой записи — в [legacy-violations.md](legacy-violations.md).

Правило 2 того же файла:

```json
{
  "name": "unrun-code-claims",
  "status": "draft",
  "source": { "file": ".claude/rules/anti-bias.md", "section": "Правило 2: Прогоняй код и расчёты, а не «мысленно»", "quote": "Запрещено писать «мысленно прогнал», «должно работать» вместо реального прогона/расчёта." },
  "verdict": "partial",
  "severity": "report",
  "kind": "content-pattern",
  "params": {
    "mustNotMatch": [
      { "regex": "(?<![\\p{L}\\p{N}])(мысленно\\s+прогнал[а-яё]*|должно\\s+работать)(?![\\p{L}\\p{N}])", "flags": "iu" }
    ]
  },
  "appliesTo": { "paths": ["**/*.md"], "exceptPaths": ["CLAUDE.md", ".claude/**"] },
  "notCovered": "«Должно работать» в требовании («приложение должно работать офлайн») — тоже совпадение; был ли прогон, проверка не знает."
}
```

Образцы `fixtures/unrun-code-claims/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/telegram-developer/2026-12-20-113000-fix-notes-telegram-developer.md", "content": "# Исправление\n\nМысленно прогнала обработчик на пустом сообщении. Теперь должно  работать.\n"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/telegram-developer/2026-12-20-113000-fix-notes-telegram-developer.md", "content": "# Исправление\n\nЗапустил обработчик на входах «», «/start» и «/start 42»: все три ответа верные. Прогнал тесты: 14 из 14.\n"}}}
```
