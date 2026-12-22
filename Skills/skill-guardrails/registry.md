# Реестр проверок `checks.json`

## Назначение

Справочник по реестру `.claude/rule-checks/checks.json`: поля верхнего уровня, поля записи, статусы, заполнители, встроенная запись.

Сверено: 2026-12-21, `schemaVersion` `1`, скилл `1.0.0`.

## Что такое реестр

Опись всех правил проекта, проверяемых и нет, и проверок к ним. Запускатель читает его при каждом вызове хука, поэтому смена строгости или статуса действует со следующего вызова без перезапуска сессии. Повторный вызов скилла сравнивает правила проекта с реестром, а не разбирает `settings.json`. Реестр — строгий JSON; правится инструментом Edit, разбор проверяется командой `node -e "JSON.parse(require('fs').readFileSync('<путь>','utf8'))"`.

## Верхний уровень

```json
{
  "schemaVersion": 1,
  "skillVersion": "1.0.0",
  "nodeMin": "22.13.0",
  "mainSessionName": "main",
  "sweepOnStop": true,
  "tools": { "ruff": { "path": "bin/ruff" }, "shellcheck": { "path": "bin/shellcheck" } },
  "checks": []
}
```

- `schemaVersion` — версия формы реестра, сейчас `1`.
- `skillVersion` — версия скилла, которой поставлены файлы `runtime/`.
- `nodeMin` — наименьшая версия Node.js, которая подходит под поля `engines` всех поставленных пакетов (расчёт — в [dependencies.md](dependencies.md)). `SessionStart` сравнивает с ней версию, на которой запущен хук.
- `mainSessionName` — имя основной сессии для заполнителей `{agent}` и `{agentLower}`, когда во входе хука нет `agent_type`. По умолчанию `main`; если у основной сессии в проекте своя папка, — имя этой папки (`orchestrator`).
- `sweepOnStop` — страховка на `Stop`: в git-проекте проверять файлы, изменённые мимо `Write` и `Edit`.
- `tools` — пути к Ruff и ShellCheck от `.claude/rule-checks/` или абсолютные (запасной путь установки); ключ есть, только если программа нужна.

## Запись проверки

| Поле | Значения | Что значит |
|---|---|---|
| `name` | kebab-case, уникально в реестре | имя проверки английскими словами, без кодов вида «R1» |
| `status` | `draft`, `active`, `not-checkable`, `declined`, `orphaned`, `builtin` | запускатель выполняет только `active` и `builtin` |
| `source` | `{ "file", "section", "quote" }` | правило: файл от корня, раздел дословно, цитата дословно |
| `verdict` | `full`, `partial`, `none` | итог проверяемости |
| `severity` | `block`, `ask`, `report`, `off` | строгость |

Остальные поля:

- `kind` — вид проверки из [check-kinds.md](check-kinds.md); у `not-checkable` и `declined` его может не быть.
- `params` — параметры вида.
- `appliesTo` — к кому и к чему применяется проверка:
  - `agents` — список `agent_type`, `"*"` — все; по умолчанию `["*"]`; сравнение без учёта регистра;
  - `exceptAgents` — исключённые агенты; по умолчанию `[]`;
  - `mainSession` — применять ли к основной сессии (во входе нет `agent_type`); по умолчанию `true`;
  - `paths`, `exceptPaths` — шаблоны glob от корня (`picomatch` с `dot: true`); по умолчанию `["**"]` (у линтеров — свои, в [check-kinds.md](check-kinds.md)) и `[]`. Сверяются только для путей внутри корня; путь вне корня решает сам вид (`allowOutside` у `path-scope`). У видов без пути файла (`tool-input-pattern`, `answer-pattern`, `project-command`, `turn-requires-tool-call`) не применяются.
- `preset` — у проверки набора линтера: `eslint-recommended`, `ruff-default`, `shellcheck-warning`, `project-command`.
- `notCovered` — чего проверка не видит, одной-двумя фразами по-русски. Идёт в отчёт и в строку проверки в вопросе пользователю.
- `reason` — у `not-checkable` и `declined`: почему, по-русски.
- `message` — `{ "what", "fix", "stopAndAsk" }`, по-английски; правила — в [messages.md](messages.md).

## Статусы

| Статус | Когда ставится | Что делает запускатель |
|---|---|---|
| `draft` | запись создана, образцы ещё не прошли | не выполняет; `selftest.mjs` прогоняет |
| `active` | все образцы прошли | выполняет |
| `not-checkable` | у правила нет объекта, который видит хук, или признак — суждение | не выполняет; повторный вызов переоценивает |
| `declined` | пользователь ответил «не ставить» | не выполняет; вопрос не повторяется |
| `orphaned` | цитаты правила больше нет в файле, пользователь оставил запись | не выполняет (строгость `off`) |
| `builtin` | встроенная проверка скилла | выполняет |

## Заполнители в параметрах

- `{projectRoot}` — абсолютный корень проекта (из `CLAUDE_PROJECT_DIR`, не из текста правила).
- `{agent}` — `agent_type` или `mainSessionName`; `{agentLower}` — то же в нижнем регистре.
- `{subagentLower}` — `tool_input.subagent_type` в нижнем регистре; только у вызова `Agent`.
- `{group:<имя>}` — именованная группа из `trigger` вида `turn-requires-tool-call`.
- `{home}` — домашняя папка.

Внутри регулярных выражений подставленное значение экранируется.

## Места записи скилла

`.claude/rule-checks/**`, `.claude/settings.json`, `.claude/rules/rule-checks.md`, `.claude/rules/project-rules.md` запускатель исключает из всех проверок, кроме вида `protect-paths`, сам, без записи в `exceptPaths`: ни одна проверка не блокирует запись туда, куда пишет скилл.

## Встроенная запись

Кладётся всегда; повторный вызов приводит её к этой форме, сохраняя `severity`, которую мог поменять пользователь. Цитата — фраза из `.claude/rules/rule-checks.md`, которую пишет заготовка `rule-checks-rules.md`; она не меняется.

```json
{
  "name": "protect-rule-checks",
  "status": "builtin",
  "source": { "file": ".claude/rules/rule-checks.md", "section": "Rule checks", "quote": "Files in `.claude/rule-checks/` and the rule-checks hook entries in `.claude/settings.json` and `.claude/settings.local.json` change only with the user's consent." },
  "verdict": "partial",
  "severity": "ask",
  "kind": "protect-paths",
  "params": { "paths": [".claude/rule-checks/**", ".claude/settings.json", ".claude/settings.local.json"], "consentPerTurn": true },
  "notCovered": "Команды Bash ловятся только по тексту команды, в котором есть один из этих путей. После одного подтверждённого изменения остальные изменения этих файлов в том же ходе идут без запроса.",
  "message": {
    "what": "This call changes the files of the project rule checks.",
    "fix": "These files change only when the user has asked for this change in this session. Once the user approves one change, the other changes to these files in the same turn run without asking.",
    "stopAndAsk": "If the user did not ask for this change, the change is not made and the user is told why it seemed needed."
  }
}
```

Проба `live-probe` записи в реестре не имеет: запускатель проверяет путь пробы до отбора записей.

## Образцы

Запись правила без проверки (правило проекта для испытания):

```json
{
  "name": "artifact-holds-only-requested",
  "status": "not-checkable",
  "source": { "file": "CLAUDE.md", "section": "A requested artifact holds only what the request asks for", "quote": "Every part of the result traces back to words in the request." },
  "verdict": "none",
  "severity": "off",
  "reason": "Признак — суждение о том, следует ли часть результата из слов запроса; скрипт его не вычисляет."
}
```

Отклонённая и потерявшая источник записи отличаются полями `status` (`declined`, `orphaned`), `severity: "off"` и `reason`; остальные поля остаются, чтобы повторный вызов узнал запись. Рабочие записи всех видов — в [check-kinds.md](check-kinds.md) и в справочниках линтеров.
