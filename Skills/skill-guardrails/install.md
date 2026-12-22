# Поставить проверки в проект

## Назначение

Процедура первой установки проверок: вопросы до записи, зависимости, файлы в `.claude/rule-checks/`, самопроверка, записи хуков в `.claude/settings.json`, живая проба, отчёт. Шаги «Копирование runtime» и «Слияние настроек» вызываются и из [rerun.md](rerun.md).

`<корень>` — рабочая папка сессии; `<скилл>` — папка скилла (строка «Base directory for this skill» при загрузке). Команды скилла запускаются через `node` той версии, что стоит на `PATH` сессии: её же получит хук.

## Предусловия

1. Платформа проверена в `SKILL.md`; реестра `<корень>/.claude/rule-checks/checks.json` нет; опись правил и дефекты собраны по [find-rules.md](find-rules.md) и [classify-rules.md](classify-rules.md) (в проекте без правил — по [no-rules.md](no-rules.md)).

## Запреты на запись

2. В описи найти правила, которые запрещают запись в `.claude/`, `.claude/settings.json`, корень проекта или `.gitignore`. ЕСЛИ такое правило есть → это противоречие: показать правило дословно и спросить отдельным вопросом с тремя вариантами: продолжить установку; продолжить и предложить правку правила («было → стало» дословно); остановиться. Без ответа ничего не писать.

## Вопросы до записи

3. Определить режим по [linter-proposals.md](linter-proposals.md), раздел «Режим». Задать вопросы по шагу 8 [classify-rules.md](classify-rules.md): отдельные — о противоречиях (в том числе о запрете из шага 2) и проверках без рекомендации; затем один общий «Ставить по рекомендации?» со списком по группам — проверки, решения по остальным дефектам, в полном режиме проверка кода и команды проекта, что будет установлено (пакеты, программы, версия Node.js по [dependencies.md](dependencies.md)). Писать в проект начинать, когда получены ответы на все.
4. Сказать пользователю до первой записи:
   - запись в `.claude/` Claude Code считает записью в защищённый путь: в режимах `default` и `acceptEdits` он спросит подтверждение на каждую, в `auto` решит классификатор, в `dontAsk` запись запрещена;
   - после установки изменения файлов проверок охраняет проверка `protect-rule-checks`: она спрашивает один раз за ход, после подтверждения остальные изменения этого хода идут без запроса;
   - какие файлы появятся (раздел «Запись файлов») и что скилл ничего не коммитит.
5. `mainSessionName` реестра: ЕСЛИ правила проекта дают основной сессии свою папку (пример: «The orchestrator has its own folder `orchestrator/`») → имя этой папки; иначе `main`.

## Зависимости

6. Node.js — раздел «Node.js» в [dependencies.md](dependencies.md). Минимальная версия считается по пакетам принятых видов.

## Запись файлов

7. Основа, по порядку:
   1. `mkdir -p "<корень>/.claude/rule-checks/fixtures" "<корень>/.claude/rule-checks/config"`; папки `config/<линтер>/` и `scripts/` — только для принятых видов.
   2. Копирование runtime: `rsync -a --delete --exclude templates/ "<скилл>/runtime/" "<корень>/.claude/rule-checks/runtime/"`. ЕСЛИ `rsync` нет → `rm -rf "<корень>/.claude/rule-checks/runtime"`, затем `cp -R "<скилл>/runtime" "<корень>/.claude/rule-checks/runtime"` и `rm -rf "<корень>/.claude/rule-checks/runtime/templates"`. Папка `runtime/` принадлежит скиллу и заменяется целиком.
   3. `.gitignore`: `cp "<скилл>/runtime/templates/gitignore.template" "<корень>/.claude/rule-checks/.gitignore"`.
   4. `package.json` — из `<скилл>/runtime/templates/package.json`; в `dependencies` оставить `picomatch` и пакеты принятых видов: `markdownlint`; `@vale-cli/vale`; `eslint`, `@eslint/js`, `globals`, при файлах TypeScript ещё `typescript-eslint` и `typescript`. Версии — как в заготовке.
   5. `tools.json` — из заготовки, только принятые программы (`ruff`, `shellcheck`); без них файл не нужен.
8. Пакеты и программы — разделы «npm-пакеты» и «Ruff и ShellCheck» в [dependencies.md](dependencies.md).
9. Проверки:
   1. Файлы правил, которые пишет агент: Vale — `config/vale/styles/ProjectRules/<Имя>.yml` на правило; ESLint — собственное правило `config/eslint/rules/<имя>.js`; markdownlint — собственное правило `config/markdownlint/rules/<имя>.cjs`; свой скрипт — `scripts/<имя>.mjs`. Форма — справочник линтера и [check-kinds.md](check-kinds.md). Встроенные правила линтеров пишутся только в `params` записи.
   2. `checks.json` — по [registry.md](registry.md): верхний уровень, встроенная запись `protect-rule-checks` и записи всех правил описи — проверяемых, `not-checkable` и `declined`.
   3. Настройки ESLint, Ruff и Vale — скрипт [runtime/build-configs.mjs](runtime/build-configs.mjs), его копия в проекте: `node "<корень>/.claude/rule-checks/runtime/build-configs.mjs" --project "<корень>"`. Условие — в реестре есть записи `eslint`, `ruff` или `vale`; без них скрипт ничего не пишет. Эти три файла руками не правятся. ЕСЛИ скрипт упал → записи этих видов остаются `draft`, ошибка — в отчёт.
   4. Образцы — `fixtures/<имя>/` по [self-test.md](self-test.md).
   5. `.claude/rules/rule-checks.md` — из `<скилл>/runtime/templates/rule-checks-rules.md`; между строками `<!-- rule-checks:list:start -->` и `<!-- rule-checks:list:end -->` — по строке на запись со статусом `active` или `builtin`: `- <имя> (<строгость>): <message.what>`.

## Самопроверка

10. По [self-test.md](self-test.md). Запись, у которой прошли все образцы, получает `status: "active"`; после смены статусов — снова `build-configs.mjs` и список в `rule-checks.md`.

## Слияние настроек

11. Скрипт [runtime/merge-settings.mjs](runtime/merge-settings.mjs), его копия в проекте: `node "<корень>/.claude/rule-checks/runtime/merge-settings.mjs" --project "<корень>"`. Условие — `.claude/settings.json` нет или он разбирается как строгий JSON. Скрипт печатает `added: …`, `replaced: …` или `no changes`. Проверить результат:
    - `node -e "JSON.parse(require('fs').readFileSync('<корень>/.claude/settings.json','utf8'))"` — без ошибки;
    - `grep -c '/.claude/rule-checks/runtime/rule-checks.mjs' "<корень>/.claude/settings.json"` — `10`: по одному обработчику на пять событий и пять обработчиков `PostToolUse`.
    
    ЕСЛИ скрипт напечатал `settings.json does not parse, nothing written` → показать ошибку пользователю и блок `hooks` ниже как правку, которую надо внести; не исправлять файл без согласия пользователя на эту правку и не продолжать до ответа. Остальные ключи и чужие хуки скрипт не трогает.

Как выглядит результат на `.claude/settings.json` с одними `env` и `permissions` — к ним добавляется ключ `hooks` с шестью группами:

```json
{
  "hooks": {
    "SessionStart": [{ "hooks": [{ "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs", "hook"], "timeout": 30 }] }],
    "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs", "hook"], "timeout": 30 }] }],
    "PreToolUse": [{ "matcher": "^(Write|Edit|Read|Glob|Grep|Bash|PowerShell|Agent|AskUserQuestion|SubagentHandback)$", "hooks": [{ "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs", "hook"], "timeout": 30 }] }],
    "PostToolUse": [{ "matcher": "^(Write|Edit|Bash)$", "hooks": [
      { "type": "command", "if": "Write(**/.claude/rule-checks/**)", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs", "hook"], "timeout": 30 },
      { "type": "command", "if": "Edit(**/.claude/rule-checks/**)", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs", "hook"], "timeout": 30 },
      { "type": "command", "if": "Write(**/.claude/settings*.json)", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs", "hook"], "timeout": 30 },
      { "type": "command", "if": "Edit(**/.claude/settings*.json)", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs", "hook"], "timeout": 30 },
      { "type": "command", "if": "Bash(*rule-checks*)", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs", "hook"], "timeout": 30 }
    ] }],
    "Stop": [{ "hooks": [{ "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs", "hook"], "timeout": 600 }] }],
    "SubagentStop": [{ "hooks": [{ "type": "command", "command": "node", "args": ["${CLAUDE_PROJECT_DIR}/.claude/rule-checks/runtime/rule-checks.mjs", "hook"], "timeout": 600 }] }]
  }
}
```

`PostToolUse` нужен только защите: он отмечает, что подтверждённое изменение файлов проверок выполнено, и остальные изменения в этом ходе идут без запроса. Правила `if` запускают хук только для таких изменений, а не после каждого вызова.

Повторный прогон печатает `no changes`, файл не меняется. Если чужой хук стоит после записи скилла, повторный прогон переставит запись скилла в конец события (`replaced: …`), следующий — `no changes`.

## Живая проба

12. По [self-test.md](self-test.md), раздел «Живая проба».

## Старые нарушения

13. По [legacy-violations.md](legacy-violations.md).

## Отчёт

14. По [report-format.md](report-format.md).

## Если запись в `.claude/` отклонена

- Отказ упоминает режим `dontAsk` → сказать, что в этом режиме запись в `.claude/` запрещена, попросить сменить режим разрешений и ждать.
- Отказ упоминает `blockWritesOutsideWorkingDirectories` → эта настройка запрещает запись в файлы настроек во всех режимах; сказать пользователю и ждать.
- Пользователь отклонил запрос подтверждения → не повторять запись; спросить, продолжать ли установку.
