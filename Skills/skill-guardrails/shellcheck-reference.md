# ShellCheck для проверок правил

## Назначение

Справочник по ShellCheck в том виде, в каком его вызывает запускатель: установка, вызов, уровни и коды, необязательные проверки, директивы, образцы.

Сверено: 2026-12-21, ShellCheck `v0.12.0`.

## Установка

- Скилл ставит программу из архива выпуска на GitHub (`shellcheck-v0.12.0.<ос>.<архитектура>.tar.gz`) в `.claude/rule-checks/bin/shellcheck` скриптом `install-tools.mjs`. Отдельных файлов контрольных сумм в выпуске нет: сумма — поле `digest` файла выпуска в API GitHub, она записана в `tools.json`.
- Запасной путь — `brew install shellcheck` на macOS, пакет дистрибутива на Linux (в дистрибутивах версия бывает старше `0.12.0`); путь пишется в `tools.shellcheck.path` реестра.
- Проверка: `bin/shellcheck --version` печатает несколько строк, версия — во второй: `version: 0.12.0`.

## Вызов

```text
<shellcheck> --norc -f json1 -S style [-o <необязательные проверки через запятую>] [-s <диалект>] -
```

- Текст на стандартный ввод (`-`). `--norc` — без `.shellcheckrc` и `.editorconfig` проекта.
- Диалект: без `-s` ShellCheck берёт его из директивы `# shellcheck shell=…`, затем из шебанга, затем из расширения. У текста без шебанга запускатель передаёт `-s`: у `.bash` — `bash`, иначе `defaultShell` записи (по умолчанию `sh`). Значения: `sh`, `bash`, `dash`, `ksh`, `busybox`.
- Формат `json1` — объект с массивом `comments`; поля одного замечания: `file`, `line`, `endLine`, `column`, `endColumn` (с единицы, табуляция — один символ), `level` (`error`, `warning`, `info`, `style`), `code` (число без `SC`), `message`, `fix`.
- Коды выхода: `0` — замечаний нет; `1` — есть; `2` — файл не обработан; `3` — неверный синтаксис вызова; `4` — неверные параметры (неизвестный формат, диалект, необязательная проверка).
- Ключ нарушения: правило — `SC<код>`; найденный текст — исходник от начала до конца диапазона.

## Почему один запуск без `-i`

`-i` оставляет в отчёте только перечисленные коды, а `-S warning` отбрасывает `info` и `style`. `SC2086` (кавычки вокруг переменной) — уровня `info`, `SC2250` (`require-variable-braces`) — `style`. Вызов `-S warning -i 2086 -o require-variable-braces` молча вернул пустой список. Поэтому запускатель вызывает ShellCheck один раз на текст с `-S style` и `-o` всех записей и сам распределяет замечания:

- код есть в `params.codes` записи — этой записи;
- код уровня `error` или `warning`, которого нет ни в одной записи, — записи набора `shellcheck-warning`;
- остальное отбрасывается.

У записи с необязательной проверкой в `codes` стоит и код этой проверки.

## Необязательные проверки

Включаются `-o <имя>` (`-o all` — все); список с кодами и описаниями без сети — `shellcheck --list-optional`. Полного списка всех проверок без сети нет: страницы проверок — `https://www.shellcheck.net/wiki/SC<код>`.

| Имя | Код |
|---|---|
| `add-default-case` | `SC2249` |
| `avoid-negated-conditions` | `SC2335` |
| `avoid-nullary-conditions` | `SC2243`, `SC2244` |
| `check-extra-masked-returns` | `SC2312` |
| `check-set-e-suppressed` | `SC2310`, `SC2311` |
| `check-unassigned-uppercase` | `SC2154` |
| `deprecate-which` | `SC2230` |
| `quote-safe-variables` | `SC2248` |
| `require-double-brackets` | `SC2292` |
| `require-double-equals` | `SC2338` |
| `require-variable-braces` | `SC2250` |
| `useless-use-of-cat` | `SC2002` |

## Директивы

`# shellcheck disable=SC2086`, `disable=SC2116,SC2086`, `disable=SC3000-SC4000`, `disable=all` — до первой команды действуют на весь файл, иначе на следующую команду или блок. Параметра, который заставил бы ShellCheck их не учитывать, нет (`--norc` выключает только файлы настроек). Поэтому запускатель сам ищет в каждой строке «до» и «после» выражение `#\s*shellcheck\s+disable=\S+`: новая директива — нарушение первой подходящей записи `shellcheck` с правилом `inline-directive`.

## Образцы

### Проверка по коду: `SC2086`

Правило проекта: «Shell scripts quote every variable expansion.»

```json
{
  "name": "quote-variables",
  "status": "draft",
  "source": { "file": "CLAUDE.md", "section": "Shell scripts", "quote": "Shell scripts quote every variable expansion." },
  "verdict": "full",
  "severity": "block",
  "kind": "shellcheck",
  "params": { "codes": [2086], "optional": [], "defaultShell": "sh" },
  "appliesTo": { "paths": ["**/*.sh", "**/*.bash"] },
  "notCovered": "`SC2086` молчит там, где ShellCheck считает расщепление безопасным (например, `$#`, числовые переменные)."
}
```

Образцы `fixtures/quote-variables/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/dev-ops/scripts/backup.sh", "content": "#!/bin/sh\ndir=\"$1\"\nrm -rf $dir/tmp\n"}}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/dev-ops/scripts/lib.sh", "content": "clean() {\n  rm -rf $1/tmp\n}\n"}}}
violation-3.json  {"event": "PreToolUse", "files": {"dev-ops/scripts/backup.sh": "#!/bin/sh\ndir=\"$1\"\nrm -rf $dir/tmp\n"}, "input": {"tool_name": "Edit", "tool_input": {"file_path": "{projectRoot}/dev-ops/scripts/backup.sh", "old_string": "rm -rf $dir/tmp", "new_string": "# shellcheck disable=SC2086\nrm -rf $dir/tmp", "replace_all": false}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/dev-ops/scripts/backup.sh", "content": "#!/bin/sh\ndir=\"$1\"\nrm -rf \"${dir}/tmp\"\necho \"$#\"\n"}}}
```

`violation-1` — ключ `quote-variables|SC2086|$dir`; `violation-2` (без шебанга, диалект `sh`) — `quote-variables|SC2086|$1`; `violation-3` — директива спрятала старое нарушение и сама стала новым: `quote-variables|inline-directive|# shellcheck disable=sc2086`.

### Необязательная проверка: `require-variable-braces`

Правило проекта: «Shell scripts write every variable as `${name}`.»

```json
{
  "name": "braced-variables",
  "status": "draft",
  "source": { "file": "CLAUDE.md", "section": "Shell scripts", "quote": "Shell scripts write every variable as `${name}`." },
  "verdict": "full",
  "severity": "report",
  "kind": "shellcheck",
  "params": { "codes": [2250], "optional": ["require-variable-braces"], "defaultShell": "sh" },
  "appliesTo": { "paths": ["**/*.sh", "**/*.bash"] },
  "notCovered": "Позиционные параметры (`$1`) и специальные (`$?`) необязательная проверка не трогает."
}
```

Образцы `fixtures/braced-variables/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/dev-ops/scripts/backup.sh", "content": "#!/bin/sh\ndir=\"$1\"\necho \"backup of $dir\"\n"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/dev-ops/scripts/backup.sh", "content": "#!/bin/sh\ndir=\"$1\"\necho \"backup of ${dir}, args: $#\"\n"}}}
```

### Набор `shellcheck-warning`

Правило проекта — строка, которую пишет [linter-proposals.md](linter-proposals.md): «Shell scripts pass ShellCheck at severity `warning` and above.»

```json
{
  "name": "shellcheck-warning",
  "status": "draft",
  "preset": "shellcheck-warning",
  "source": { "file": ".claude/rules/project-rules.md", "section": "Project rules", "quote": "Shell scripts pass ShellCheck at severity `warning` and above." },
  "verdict": "full",
  "severity": "report",
  "kind": "shellcheck",
  "params": { "codes": [], "optional": [], "defaultShell": "sh" },
  "appliesTo": { "paths": ["**/*.sh", "**/*.bash"] },
  "notCovered": "Замечания уровней `info` и `style` набор не включает."
}
```

Образцы `fixtures/shellcheck-warning/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/dev-ops/scripts/backup.sh", "content": "#!/bin/bash\ncd \"$1\"\nunused=1\n"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/dev-ops/scripts/backup.sh", "content": "#!/bin/bash\ncd \"$1\" || exit 1\necho $HOME\n"}}}
```

`violation-1` — `SC2164` (`cd "$1"`) и `SC2034` (`unused`); в `clean-1` `echo $HOME` даёт `SC2086` уровня `info`, набору оно не достаётся.

Запись `shellcheck`, у которой в `appliesTo.paths` есть `**/*.sh` (так и по умолчанию), получает ещё файлы без расширения, первая строка которых — шебанг оболочки (`#!` и `sh` или `bash`).
