# Хуки Claude Code для проверок правил

## Назначение

Справочник по хукам Claude Code в той части, на которой стоят проверки скилла: события, поля входа, решения, форма записи обработчика, доверие к папке, защищённые пути и то, что показали живые пробы.

Сверено: 2026-12-21, Claude Code 2.1.304 (живые пробы) и справочник `https://code.claude.com/docs/en/hooks.md` на ту же дату; `PostToolUse` и `if` — 2026-12-22, тот же справочник и живая проба на 2.1.304.

## События, которые ставит скилл

| Событие | Когда срабатывает | Чем решает хук | Что видит Claude |
|---|---|---|---|
| `SessionStart` | начало и возобновление сессии; `source` — `startup`, `resume`, `clear`, `compact`, `fork` | заблокировать не может | `additionalContext` — до первого сообщения |
| `UserPromptSubmit` | сообщение отправлено, до обработки; ещё — отчёт фонового субагента, срабатывание запланированной задачи, сообщение другой сессии | `decision: "block"` (скилл не использует) | `additionalContext` — рядом с сообщением |
| `PreToolUse` | перед каждым вызовом инструмента, кроме `EndConversation` | `permissionDecision`: `deny`, `ask`, `allow`, `defer` | при `deny` — причину как ошибку инструмента; `additionalContext` — рядом с результатом |
| `PostToolUse` | после выполненного вызова инструмента; отклонённый, запрещённый или упавший вызов его не даёт | скилл ничего не решает, только записывает | — |
| `Stop` | основной агент закончил ответ; при прерывании пользователем не срабатывает, при ошибке API вместо него `StopFailure` | `decision: "block"` с `reason` или `additionalContext` — оба продолжают разговор | `reason` или `additionalContext` |
| `SubagentStop` | субагент закончил ответ | то же, что у `Stop` | текст получает субагент |

Предел времени по умолчанию у командного хука — 600 секунд, у `UserPromptSubmit` — 30. Скилл ставит `timeout`: 30 секунд для `SessionStart`, `UserPromptSubmit`, `PreToolUse`, `PostToolUse` и 600 для `Stop` и `SubagentStop`. На `PreToolUse` хук, вышедший по времени, вызов не блокирует.

## Поля входа

Общие поля:

- `session_id` — сессия.
- `prompt_id` — сообщение пользователя, которое сейчас обрабатывается; до первого сообщения поля нет. У субагента тот же `prompt_id`, что у хода основной сессии, в котором он запущен.
- `transcript_path` — расшифровка; пишется с отставанием, итоговый текст хода брать из `last_assistant_message`.
- `cwd` — текущая папка; после `cd` и входа в worktree меняется, `${CLAUDE_PROJECT_DIR}` — нет.
- `permission_mode` — режим разрешений; приходит не во всех событиях.
- `effort` — объект с `level`.
- `hook_event_name` — событие.
- `agent_id`, `agent_type` — внутри субагента и при запуске с `--agent`; в основной сессии без `--agent` обоих полей нет. У своей роли `agent_type` — поле `name:` её файла, у встроенного агента — его тип (`general-purpose`, `Explore`, `Plan`).
- `scratchpad_dir` — в справочнике есть (с v2.1.257), но на 2.1.304 не пришёл ни в одном входе; на него не опираться.

Поля событий:

- `UserPromptSubmit`: `prompt`. Отчёт субагента через `SubagentHandback` приходит сюда же текстом, который начинается с `<agent-message from="<agent_id>">`, с тем же `prompt_id`; завершение фоновой задачи — текстом `<task-notification>` с новым `prompt_id`.
- `Stop`: `stop_hook_active`, `last_assistant_message`, `background_tasks`, `session_crons`. `stop_hook_active` — `true`, когда ход уже продолжен stop-хуком. Непустой `background_tasks` значит, что сессия ждёт фоновую работу (тип `subagent`, `workflow`, `shell`, `monitor`, `teammate` и другие) и `Stop` промежуточный.
- `SubagentStop`: те же поля плюс `agent_id`, `agent_type`, `agent_transcript_path`. `background_tasks` здесь — задачи основной сессии: у агента воркфлоу в нём стоит сам воркфлоу. Если субагент сдал отчёт через `SubagentHandback`, поля `last_assistant_message` нет. Внутренние агенты Claude Code (подсказки, `/btw`) тоже дают `SubagentStop`, с пустым `agent_type`.
- `SessionStart`: `source`; в `-p` на 2.1.304 — без `model`, `permission_mode`, `agent_type`.
- `PostToolUse`: `tool_name`, `tool_input`, `tool_response`, `tool_use_id` (тот же, что у `PreToolUse` этого вызова), `prompt_id`, `duration_ms`.

### `tool_input` по инструментам

| Инструмент | Поля | Замечания |
|---|---|---|
| `Write` | `file_path`, `content` | путь всегда абсолютный: `~` и относительные пути раскрыты до хука |
| `Edit` | `file_path`, `old_string`, `new_string`, `replace_all` | заменяется первое вхождение, при `replace_all` — все |
| `Read` | `file_path`, `offset`, `limit` | путь абсолютный |
| `Glob` | `pattern`, `path` | без `path` — текущая папка; в сессии 2.1.304 инструмента нет |
| `Grep` | `pattern`, `path`, `glob`, `output_mode`, `-i`, `multiline` | в сессии 2.1.304 инструмента нет |
| `Bash` | `command`, `description`, `timeout`, `run_in_background` | текст команды — `command` |
| `PowerShell` | те же, что у `Bash` | на Windows команды идут через него |
| `Agent` | `prompt`, `description`, `subagent_type`, `model` | с именем — ещё `name`; `run_in_background` у фонового запуска может не прийти |
| `AskUserQuestion` | `questions`, `answers` | `questions` — массив вопросов с вариантами |
| `SubagentHandback` | `message` | отчёт субагента; инструмент есть только в режиме `auto` |
| `Workflow` | `script` | текст скрипта воркфлоу |

## Решения `PreToolUse`

- `deny` — вызов не выполняется. Claude получает `permissionDecisionReason` как ошибку инструмента с приставкой `PreToolUse:<инструмент> hook error: `. Действует во всех режимах, включая `bypassPermissions`.
- `ask` — Claude Code спрашивает пользователя; в запросе метка источника `[settings]`, причина может быть показана. В `-p` без хоста разрешений спросить некого — вызов отклоняется, Claude читает причину в результате инструмента без приставки. В режиме `auto` вызов уходит на запрос пользователю, классификатор его не решает; исключения: запись в защищённый путь классификатор может отклонить ещё до запроса, а у `SubagentHandback` запроса нет вовсе и вызов проходит.
- `allow` и `defer` скилл не использует.
- `additionalContext` без решения — вызов идёт своим порядком, Claude получает текст рядом с результатом: системное напоминание с подписью `PreToolUse:<инструмент> hook additional context`.
- При разных решениях нескольких хуков действует самое строгое: `deny` > `defer` > `ask` > `allow`.
- `deny` на `SubagentHandback`: Claude Code до трёх раз просит субагента сдать отчёт заново; если отказы продолжаются, субагент заканчивает без отчёта через этот инструмент.

## Решения `Stop` и `SubagentStop`

- `decision: "block"` с `reason` — ход продолжается; Claude получает текст с приставкой `Stop hook blocking error from command: "<команда>": `.
- `hookSpecificOutput.additionalContext` — ход тоже продолжается; приставка `Stop hook additional context: `, в расшифровке строка `Stop hook says: …`. Значит, «только сообщать» на `Stop` стоит одного лишнего ответа модели в каждом ходе с нарушением.
- Предел: после восьми продолжений подряд Claude Code переопределяет следующую блокировку и заканчивает ход с предупреждением; счёт сбрасывается, когда Claude вызывает инструмент. Поднять предел — переменной `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP`.
- Когда Claude возвращает структурированный вывод по JSON-схеме, хук `Stop` удержать ход не может.
- `onFailure` на `Stop` и `SubagentStop` не действует.
- Пустой stdout и `No such file` или `can't open` в stderr Claude Code считает отсутствующим скриптом: код `2` тогда не блокирует.

## Вывод хука

- В stdout — один объект JSON и ничего больше. Вывод, который не начинается с `{`, читается как простой текст, и решение молча теряется; частая причина — `echo` в профиле оболочки. Форма `command` + `args` запускается без оболочки и этого не боится.
- Код `0` — поля JSON применяются. Код `2` — блокирующая ошибка, причина — stderr. Любой другой код — неблокирующая ошибка (`<hook> hook failed` в расшифровке), вызов идёт дальше.
- `permissionDecision` и `additionalContext` лежат внутри `hookSpecificOutput`; на верхнем уровне они молча игнорируются (в журнале отладки — `Hook JSON output had unrecognized keys`).
- `additionalContext`, `systemMessage` и простой stdout — не больше 10 000 символов каждый; сверх предела Claude Code сохраняет текст в файл, подставляет путь и первые 2 000 символов, а прочесть файл Claude не просит.
- `additionalContext` пишется утверждениями о состоянии, а не повелительными системными командами: текст в виде внешней команды может включить защиту Claude от внедрения инструкций, и Claude покажет его пользователю вместо того, чтобы учесть.
- `systemMessage` — предупреждение пользователю.

## Запись обработчика в настройках

```json
{
  "type": "command",
  "command": "node",
  "args": ["${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs", "hook"],
  "timeout": 30
}
```

- С `args` команда запускается без оболочки (exec form), `${CLAUDE_PROJECT_DIR}` подставляется в каждый элемент `args`. `node` ищется на `PATH` процесса Claude Code: версия Node.js у хука — та, что первой стоит на этом `PATH`, а не та, что в новой оболочке.
- `${CLAUDE_PROJECT_DIR}` — папка, где запущена сессия; переменная окружения `CLAUDE_PROJECT_DIR` есть и у самого скрипта.
- `if` у обработчика — одно правило в синтаксисе разрешений (`"Bash(git *)"`, `"Edit(*.ts)"`); без совпадения обработчик не запускается вовсе. Работает на `PreToolUse`, `PostToolUse`, `PostToolUseFailure`, `PermissionRequest`, `PermissionDenied`; на других событиях обработчик с `if` не запускается. Несколько условий — несколько обработчиков. У файловых инструментов `dir/**` — папка в рабочей папке, `**/dir/**` — на любой глубине. У `Bash` сверяется каждая подкоманда; если команду не удалось разобрать, обработчик запускается без проверки.
- `matcher`: строка только из букв, цифр, `_`, `-`, пробелов, `,` и `|` сравнивается точно; любой другой символ — регулярное выражение JavaScript без якорей. Целиком — с `^` и `$`. Регистр важен. У `Stop`, `UserPromptSubmit` `matcher` нет.
- Одинаковый обработчик из нескольких файлов настроек выполняется один раз; хуки уровней пользователя, проекта и локального складываются.
- Выключить один хук, оставив запись, нельзя — только удалить запись. Все хуки выключает `"disableAllHooks": true`; на один запуск — `--settings '{"disableAllHooks": true}'`.
- Правки хуков в файлах настроек обычно подхватываются наблюдателем файлов; не подхватились — перезапуск сессии. Меню `/hooks` показывает записи и откуда они.
- `onFailure: "block"` (с v2.1.295) блокирует вызов, если хук не запустился или упал; скилл его не ставит — сбои запускатель ловит сам.

## Доверие к папке, управляемые настройки, Mods

- В интерактивной сессии хуки из всех файлов настроек придерживаются, пока не принят диалог доверия к папке. В `-p` диалога нет: хуки работают, а `permissions.allow` проекта игнорируются с предупреждением «this workspace has not been trusted».
- `allowManagedHooksOnly` в управляемых настройках: хуки пользователя и проекта не выполняются, `/hooks` пишет `Only hooks from managed settings run here`.
- Mod (плагин с хуками на JavaScript) может одобрить вызов, который заблокировал `PreToolUse`, если на машине нет управляемых настроек и `managed-mcp.json`, а сессия идёт не по входу `/login` тарифа Team или Enterprise. Сессия на ключе API или на долгоживущем `CLAUDE_CODE_OAUTH_TOKEN` таким входом не считается. При загруженном встроенном страже блокировка хуком сохраняется. В режиме `plan` Mod одобряет такой вызов, только если он только читает.

## Защищённые пути и запись в `.claude/`

Папка `.claude` защищена, кроме нескольких исключений (worktree самого Claude, планы, память); ни `.claude/settings.json`, ни `.claude/rule-checks/` в исключения не входят.

| Режим | Что происходит с `Write` и `Edit` в защищённый путь |
|---|---|
| `default` | запрос подтверждения |
| `acceptEdits` | запрос подтверждения |
| `plan` | в интерактивном терминале запись можно разрешить, если доступен обход разрешений; иначе — классификатор или запрос |
| `auto` | решает классификатор |
| `dontAsk` | запрещено |
| `bypassPermissions` | разрешено |

- Правила `permissions.allow` вида `Edit(.claude/**)` запись в защищённый путь не одобряют.
- `permissions.blockWritesOutsideWorkingDirectories` запрещает `Write` и `Edit` в файлы настроек во всех режимах.
- В сессии с `--restricted` (с v2.1.248) классификатор запись в защищённый путь не одобряет.
- Файлы настроек — строгий JSON: комментарий или висячая запятая — ошибка настроек при следующем старте. Claude Code в CLI сам пишет только в `.claude/settings.local.json` (ответ «Yes, and don't ask again»), в `.claude/settings.json` проекта — нет.

## Что показали живые пробы на Claude Code 2.1.304

- У агентов инструмента `Workflow` хуки проекта срабатывают (`SubagentStart`, `PreToolUse`, `SubagentStop`), `agent_type` — `workflow-subagent`, `agent_id` обычный. Проверка по папке агента ждёт для них папку `workflow-subagent/`.
- Тиммейт Agent Teams в том же процессе (`in_process_teammate`, интерактивная сессия в режиме `auto`): `PreToolUse` проекта у него срабатывает, `agent_type` — значение `subagent_type`, с которым тиммейт запущен (проба: `general-purpose`, чтение `live-probe.blocked` заблокировано). Срабатывает ли у него `SubagentStop` — не установлено: тиммейта остановили через `TaskStop`, и записи `SubagentStop` в журнале нет.
- Тиммейт Agent Teams в отдельной панели (tmux, iTerm2): срабатывают ли хуки проекта и что у него в `agent_type` — не установлено: проба в отдельной панели не проводилась.
- В `-p` тиммейт не запускается: вызов `Agent` с `name` дал обычного субагента с `agent_type` из `subagent_type`.
- `PostToolUse` с правилами `if` (`-p`, `bypassPermissions`): `Write(**/.claude/rule-checks/**)` и `Edit(**/.claude/rule-checks/**)` сработали на `Write` и `Edit` файла в `.claude/rule-checks/` и не сработали на `notes.txt`; `Write(**/.claude/settings*.json)` — на `.claude/settings.local.json`; `Bash(*rule-checks*)` сработал на `…; cp notes.txt .claude/rule-checks/c.txt` и не сработал на `echo hi > .claude/rule-checks/b.txt` — цель перенаправления правило не видит. Вход `PostToolUse` нёс `prompt_id` и тот же `tool_use_id`, что `PreToolUse`.
- После `merge-settings.mjs --remove` в интерактивной сессии хуки скилла перестали срабатывать со следующего вызова: `rm -r .claude/rule-checks` прошёл без `ask` защиты, `Stop` в конце хода не запускался, ошибок хуков не было.
- Основная сессия без `--agent` — ни `agent_type`, ни `agent_id`. Субагент — `agent_id` из 17 знаков, один и тот же в `SubagentStart`, `PreToolUse` и `SubagentStop`.
- `Glob` и `Grep` в сессии нет: поиск идёт командой `Bash`, и проверка чтения его не видит.
- `Stop` приходит на каждом конце ответа основной сессии, в том числе «жду отчёт» при работающем фоновом субагенте или воркфлоу (непустой `background_tasks`).
- `ask` в `-p` с `--permission-mode bypassPermissions`: на `Write` запрос одобряет режим («Hook returned 'ask' for Write, but … requires the full permission pipeline»), на `Bash` вызов отклоняется («Bash tool permission denied»). Без подтверждения за ход повторный вызов скилла, которому нужны `rsync` и `npm` под защитой `protect-rule-checks`, без человека в `-p` не проходил.
- При `node` версии 18.20.8 первым на `PATH` Claude Code запускает обработчик так, что `node` читает вход хука как программу (`SyntaxError: Unexpected token ':'` у `[stdin]`): запускатель не стартует ни на одном событии. На 20.19.6 и 26.15.1 работает.
- Задержка одного `PreToolUse` по журналу отладки: проверки пути — 105–108 мс, markdownlint — 181–185, Vale — 259–285, ESLint — 206–223, Ruff — 101–112, ShellCheck — 133–143 (Node.js 25.2.1, macOS arm64). Запуск Node.js с чтением реестра — около 35 мс из этих чисел.

## Образцы

Настоящие входы, снятые временным хуком; корень проекта заменён на `/path/to/project`, путь расшифровки — на `…`, длинные тексты обрезаны многоточием.

`PreToolUse`, `Write`, основная сессия:

```json
{
  "session_id": "b326b1e9-2b31-495e-8b80-a862cda76e86",
  "transcript_path": "…",
  "cwd": "/path/to/project",
  "prompt_id": "0455b7b2-2e58-4198-a8cc-a1037b3dd7bc",
  "permission_mode": "auto",
  "effort": { "level": "high" },
  "hook_event_name": "PreToolUse",
  "tool_name": "Write",
  "tool_input": {
    "file_path": "/path/to/project/.temp/dev-ops-hooks/sandbox/new-file.md",
    "content": "hello"
  },
  "tool_use_id": "toolu_016XWk1FTySc1Dobab91P7dW"
}
```

`PreToolUse`, `Read` внутри субагента — общие поля плюс `agent_id` и `agent_type`:

```json
{
  "session_id": "5154c4db-763f-4845-90eb-dfa872c6b7e0",
  "transcript_path": "…",
  "cwd": "/path/to/project",
  "prompt_id": "755a5cd7-8a6d-4a67-b834-7b84e5dfb943",
  "permission_mode": "bypassPermissions",
  "agent_id": "aa1e7219d3aca79a2",
  "agent_type": "general-purpose",
  "effort": { "level": "high" },
  "hook_event_name": "PreToolUse",
  "tool_name": "Read",
  "tool_input": {
    "file_path": "/path/to/project/.temp/dev-ops-hooks/sandbox/edit-me.md"
  },
  "tool_use_id": "toolu_01VwjMwDityvA7xwt7eBJmth"
}
```

`PreToolUse`, `Agent`, основная сессия — `tool_input`:

```json
{
  "description": "Read sandbox file first line",
  "prompt": "Read the file below with the Read tool and report its first line.\nUser-specified file: /path/to/project/.temp/dev-ops-hooks/sandbox/edit-me.md",
  "subagent_type": "general-purpose",
  "run_in_background": false
}
```

`SubagentStop` после `SubagentHandback` — поля `last_assistant_message` нет:

```json
{
  "session_id": "b326b1e9-2b31-495e-8b80-a862cda76e86",
  "transcript_path": "…",
  "cwd": "/path/to/project",
  "prompt_id": "0455b7b2-2e58-4198-a8cc-a1037b3dd7bc",
  "permission_mode": "auto",
  "agent_id": "a66112dbe112ca846",
  "agent_type": "general-purpose",
  "effort": { "level": "high" },
  "hook_event_name": "SubagentStop",
  "stop_hook_active": false,
  "agent_transcript_path": "…/subagents/agent-a66112dbe112ca846.jsonl",
  "background_tasks": [],
  "session_crons": []
}
```

`Stop`, промежуточная остановка — фоновый субагент ещё работает:

```json
{
  "session_id": "18586890-f1f4-4769-9946-6fd6dbf73d96",
  "transcript_path": "…",
  "cwd": "/path/to/project",
  "prompt_id": "1337543c-fc94-4224-bd16-fd7622f55ad7",
  "permission_mode": "bypassPermissions",
  "effort": { "level": "high" },
  "hook_event_name": "Stop",
  "stop_hook_active": false,
  "last_assistant_message": "Тиммейт `probe-mate` запущен, жду его отчёт.",
  "background_tasks": [
    { "id": "a53891f5fcd3201e4", "type": "subagent", "status": "running", "description": "Probe teammate reads file", "agent_type": "general-purpose" }
  ],
  "session_crons": []
}
```

Вывод запускателя — одна строка JSON, код выхода `0`.

`PreToolUse`, строгость `block` (у `ask` вместо `deny` стоит `ask`, остальное то же):

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"Project rule check file-name-mask\nRule (CLAUDE.md, section \"Creating files and folders\"): \"The name of a new file follows the mask `YYYY-MM-DD-HHMMSS-[artifact-name]-[agent-name].[extension]`\"\nFound:\n- notes.md: does not match ^\\d{4}-\\d{2}-\\d{2}-\\d{6}-[a-z0-9]+(-[a-z0-9]+)*-orchestrator\\.[A-Za-z0-9]+$\nFix: The file name is the creation time to the second, the artifact name in kebab-case and the name of the writer's own folder, for example 2026-11-03-153012-draft-message-message-writer.md.\nStop and ask the user: If the user asked for this exact file name, the agent stops and asks the user instead of renaming it."}}
```

`PreToolUse`, строгость `report` — тот же текст в `additionalContext`:

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","additionalContext":"Project rule check file-name-mask\nRule (CLAUDE.md, section \"Creating files and folders\"): \"…\"\nFound:\n- notes.md: does not match …\nFix: …\nStop and ask the user: …"}}
```

Проба `live-probe` в основной сессии:

```json
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"Rule checks are active. agent_type: none (main session)."}}
```

`Stop`, строгость `block`:

```json
{"decision":"block","reason":"Project rule check call-agent-by-path\nRule (CLAUDE.md, section \"Calling an agent by the path to its folder or to a file in it\"): \"Launches this agent through the Agent tool with this `subagent_type`.\"\nFound:\n- the user message matched the trigger, but this turn has no Agent call with {\"subagent_type\":\"message-writer\"}\nFix: The orchestrator launches the agent of that folder through the Agent tool and passes the text after the path verbatim.\nStop and ask the user: If no agent matches the folder name, the orchestrator asks the user which agent gets the task."}
```

Второй `Stop` того же хода с `stop_hook_active: true` и теми же нарушениями — ход отпущен:

```json
{"systemMessage":"Проверка правил: ход отпущен, чтобы не зациклиться — нарушения остались после повторной блокировки: call-agent-by-path."}
```

`Stop`, строгость `report`: при `stop_hook_active: false` — `{"hookSpecificOutput":{"hookEventName":"Stop","additionalContext":"…"}}`, при `true`:

```json
{"systemMessage":"Проверка правил: замечания без блокировки: call-agent-by-path."}
```

`Stop`, строгость `ask` — как `report` плюс сообщение пользователю:

```json
{"systemMessage":"Проверка правил: call-agent-by-path — на конце хода «спросить» работает как «сообщить».","hookSpecificOutput":{"hookEventName":"Stop","additionalContext":"…"}}
```

`SessionStart`, хук запущен Node.js 20.19.6 при `nodeMin` `22.13.0`:

```json
{"systemMessage":"Проверка правил: проверки работают не полностью. Node.js 20.19.6 is older than the required 22.13.0. Починить: поставить Node.js 22.13.0 или новее и перезапустить Claude Code.","hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"Rule checks status: Node.js 20.19.6 is older than the required 22.13.0. Checks that need the missing parts do not run in this session."}}
```

Всё в порядке, `UserPromptSubmit`, промежуточный `Stop` — пустой stdout.

Ручной прогон любого входа:

```bash
echo '<вход хука одной строкой>' | CLAUDE_PROJECT_DIR=<корень> node <корень>/.claude/rule-checks/runtime/rule-checks.mjs hook; echo "exit=$?"
```
