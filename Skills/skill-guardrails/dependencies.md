# Зависимости

## Назначение

Процедура проверки и установки того, на чём работают проверки: Node.js, npm-пакеты в `.claude/rule-checks/`, Ruff и ShellCheck, и что сказать о других машинах.

Версии пакетов сверены 2026-12-20: установка `npm install --ignore-scripts` без ошибок peer-зависимостей.

## Node.js

1. `node --version` — инструментом Bash. Хуки запускаются с окружением процесса Claude Code, как и команды Bash в сессии, поэтому это та версия, что получит хук. Версия в новой оболочке может быть другой: Claude Code держит `PATH`, с которым запущен.
2. Минимальная версия (`nodeMin` реестра) — наименьшая, которая подходит под поля `engines` всех ставящихся пакетов, и не ниже `20.0.0`. Нижняя граница — из пробы на Claude Code 2.1.304: при `node` версии 18.20.8 первым на `PATH` хук запускается так, что `node` читает вход хука как программу (`SyntaxError: Unexpected token ':'` у `[stdin]`), запускатель не стартует ни на одном событии и предупредить при старте сессии не может; на 20.19.6 и 26.15.1 хуки работают.

   | Пакет | `engines` |
   |---|---|
   | `markdownlint` | `>=22` |
   | `eslint` | `^20.19.0 \|\| ^22.13.0 \|\| >=24` |
   | `typescript-eslint` | `^18.18.0 \|\| ^20.9.0 \|\| >=21.1.0` |
   | `@vale-cli/vale` | `>=18` |
   | `globals` | `>=18` |
   | `picomatch` | `>=12` |

   Примеры: `markdownlint` вместе с `eslint` — `22.13.0`; один `markdownlint` — `22.0.0`; один `eslint` — `20.19.0`; только проверки пути (`picomatch`) — `20.0.0` (нижняя граница).
3. ЕСЛИ Node.js нет → предложить установку: `brew install node` на macOS, пакетный менеджер дистрибутива на Linux. После согласия поставить и проверить `node --version`.
4. ЕСЛИ версия ниже минимальной → строка в группе «Что будет установлено» общего списка «Ставить по рекомендации?» ([classify-rules.md](classify-rules.md), шаг 8): какая версия стоит, какая нужна и для какого пакета; рекомендация — первый вариант ниже, пользователь может выбрать второй. Варианты:
   - поставить новую версию: `nvm install <версия>` и `nvm alias default <версия>`, если в системе nvm (`command -v nvm` или папка `~/.nvm`), иначе как в шаге 3; затем перезапустить Claude Code из новой оболочки — иначе хук получит старую версию;
   - продолжить на текущей: `SessionStart` в каждой сессии будет напоминать о несоответствии. Пакет с `engines` выше текущей версии ставится с предупреждением `EBADENGINE`; работает ли он, покажет самопроверка.

## npm-пакеты

5. Первый раз: `npm install --prefix "<корень>/.claude/rule-checks" --ignore-scripts --no-audit --no-fund`. Когда `package-lock.json` уже есть: `npm ci --prefix "<корень>/.claude/rule-checks" --ignore-scripts --no-audit --no-fund`.
   - Без `--omit=optional` и `--no-optional`: бинарный файл Vale приходит необязательной зависимостью.
   - `--ignore-scripts` безопасен: у пакетов скриптов установки нет.
6. Проверка — запускатель [runtime/rule-checks.mjs](runtime/rule-checks.mjs), его копия в проекте: `node "<корень>/.claude/rule-checks/runtime/rule-checks.mjs" health` печатает JSON, где у каждого пакета `ok: true`, у `node` — `ok: true`. Условие — `checks.json` уже записан (без него `registry.ok` — `false`, остальное читается). ЕСЛИ команда не запускается → проверить пакеты по папкам: `ls "<корень>/.claude/rule-checks/node_modules"` и `ls "<корень>/.claude/rule-checks/node_modules/@vale-cli"`.

Версии в заготовке `package.json` — точные: `markdownlint` `0.42.2`, `@vale-cli/vale` `3.32.0`, `eslint` `10.17.0`, `@eslint/js` `10.0.1`, `typescript-eslint` `8.76.0`, `typescript` `6.0.3`, `globals` `17.15.0`, `picomatch` `4.0.7`.

## Ruff и ShellCheck

7. Условие: среди принятых видов есть `ruff` или `shellcheck` и `tools.json` записан. Команда: `node "<корень>/.claude/rule-checks/runtime/install-tools.mjs" --project "<корень>"` ([runtime/install-tools.mjs](runtime/install-tools.mjs)). Скрипт берёт из `tools.json` архив под платформу (`darwin-arm64`, `darwin-x64`, `linux-arm64`, `linux-x64`), скачивает его системным `curl` в `state/download/`, сверяет SHA-256, распаковывает, копирует программу в `bin/<программа>` с правами `755`, удаляет архив и распакованную папку и проверяет версию по всему выводу `--version`.
8. Успех — строка на программу: `ruff: ok 0.17.8 -> .claude/rule-checks/bin/ruff (ruff 0.17.8)`, `shellcheck: ok v0.12.0 -> .claude/rule-checks/bin/shellcheck (version: 0.12.0)`, код выхода `0`. Скачивание обеих — около 20 секунд, на диске вместе около 62 МБ.
9. Запасной путь — платформы нет в `tools.json`, скачивание не удалось или сумма не сошлась (`SHA-256 mismatch`, архив удалён, `bin/<программа>` не появилась): предложить `brew install ruff` и `brew install shellcheck` на macOS, пакет дистрибутива на Linux; после согласия поставить и записать путь (`command -v ruff`) в `tools.<имя>.path` реестра. Версия из пакета может отличаться от закреплённой — это в отчёт; годна ли программа, решает самопроверка.

## Другие машины

10. `node_modules/` и `bin/` не коммитятся. В отчёт идут команды, которые чинят проверки на другой машине, из корня проекта:
    - `npm ci --prefix .claude/rule-checks --ignore-scripts --no-audit --no-fund`;
    - `node .claude/rule-checks/runtime/install-tools.mjs --project .` — если в проекте есть Ruff или ShellCheck.
    
    Без них `SessionStart` сообщает, какие проверки не работают и какая команда это чинит.
