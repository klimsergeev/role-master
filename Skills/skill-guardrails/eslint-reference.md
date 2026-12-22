# ESLint для проверок правил

## Назначение

Справочник по ESLint в том виде, в каком его вызывает запускатель: версии, настройки, вызов, правила, собственное правило, TypeScript, комментарии отключения, образцы.

Сверено: 2026-12-21, ESLint `10.17.0`, `@eslint/js` `10.0.1`, `typescript-eslint` `8.76.0`, `typescript` `6.0.3`, `globals` `17.15.0`.

## Версии и пакеты

- `eslint` `10.17.0`, поле `engines` — `^20.19.0 || ^22.13.0 || >=24`.
- `@eslint/js` `10.0.1` — даёт набор `js.configs.recommended`.
- `globals` `17.15.0` (`engines` — `>=18`) — наборы глобальных имён среды.
- Для TypeScript: `typescript-eslint` `8.76.0` (`peerDependencies`: `eslint` `^8.57.0 || ^9.0.0 || ^10.0.0`, `typescript` `>=4.8.4 <6.1.0`; `engines` — `^18.18.0 || ^20.9.0 || >=21.1.0`) и `typescript` `6.0.3`. Ставятся, только когда в проекте есть файлы `.ts`, `.mts`, `.cts`, `.tsx`.

## Файл настроек

- ESLint 10 читает только плоский формат `eslint.config.*` (`.js`, `.mjs`, `.cjs`, `.ts`, `.mts`, `.cts`); формат `.eslintrc` не поддерживается. Ищет его для каждого файла от его папки вверх.
- Запускатель передаёт свой файл через `overrideConfigFile` Node.js API — файлы настроек проекта не читаются. Пути `files` и `ignores` при этом считаются от `cwd` экземпляра `ESLint`, то есть от корня проекта.
- Файл `config/eslint/eslint.config.mjs` собирает `build-configs.mjs` из записей; руками не правится. Модули собственных правил — ECMAScript (`export default`): у `package.json` папки проверок `"type": "module"`.

## Вызов

```js
const eslint = new ESLint({ cwd: <корень>, overrideConfigFile: "<корень>/.claude/rule-checks/config/eslint/eslint.config.mjs" });
const [result] = await eslint.lintText(text, { filePath: <абсолютный путь файла> });
```

- С `filePath` применяются настройки по шаблону пути, как для файла на диске. Если путь игнорируется, результат пустой.
- Поля сообщения: `ruleId` (`null`, если сообщение не от правила), `severity` (`1` — предупреждение, `2` — ошибка), `fatal` (`true` — ошибка разбора), `message`, `line`, `column`, `endLine`, `endColumn` (с единицы; конец — позиция после последнего символа), `fix`, `suggestions`.
- Коды выхода командной строки (запускатель её не использует): `0` — ошибок нет, предупреждения код не меняют; `1` — есть ошибка; `2` — сбой настроек или внутренняя ошибка.
- Ключ нарушения: правило — `ruleId`; найденный текст — исходник от начала до конца диапазона; если диапазона нет — текст сообщения.

Как запускатель отдаёт сообщения записям:

- правило есть в `params.rules` записи — этой записи;
- `no-restricted-syntax` — записи, у которой `message` селектора совпал с текстом сообщения;
- остальные правила — записи набора `eslint-recommended`; нет набора — сообщение отбрасывается;
- `ruleId: null` и `fatal: true` — нарушение с правилом `fatal` у записи набора, иначе у первой записи со строгостью `report`;
- `ruleId: null` и текст «… has no effect because you have 'noInlineConfig' setting in your config.» — нарушение с правилом `inline-config` там же;
- «File ignored because no matching configuration was supplied.» — отбрасывается.

## Правила

- Уровни: `"off"` или `0`, `"warn"` или `1`, `"error"` или `2`. Параметры — массивом, первый элемент — уровень: `"no-restricted-syntax": ["error", { "selector": "…", "message": "…" }]`.
- Правило плагина — с пространством имён: `"local/<имя>"`.
- Команды или поддерживаемого API со списком всех правил нет. Список — `https://eslint.org/docs/latest/rules/`, страница правила — `https://eslint.org/docs/latest/rules/<имя>`.
- Одно правило ESLint принадлежит одной записи. Исключение — `no-restricted-syntax`: его могут иметь несколько записей, каждая со своими селекторами и своим `message`; `build-configs.mjs` склеивает селекторы всех записей в одну строку правила, потому что при простом объединении объектов вторая запись затёрла бы первую.

## Собственное правило

Модуль в `config/eslint/rules/<имя>.js` экспортирует объект с `meta` (`type`, `docs.description`, `schema`, `messages`) и `create(context)`; `create` возвращает обработчики узлов дерева, нарушение — `context.report({ node, messageId, data })`. Публиковать плагин не нужно: `build-configs.mjs` подключает правило виртуальным плагином `local` прямо в файле настроек, а в `params.rules` записи оно называется `local/<имя>`.

## TypeScript

- `tseslint.configs.recommended` подключается через `extends` внутри блока с `files` для TypeScript: в наборе три объекта, у двух из них нет `files` (`typescript-eslint/base` — парсер и плагин, `typescript-eslint/recommended` — правила), и без обёртки они действуют и на JavaScript.
- Парсер приходит с набором — отдельный блок с `languageOptions.parser` не нужен. Если `typescript-eslint` поставлен, а набора с `typescript: true` нет, `build-configs.mjs` подключает к файлам TypeScript только парсер.
- `js.configs.recommended` подключается к файлам JavaScript и TypeScript.
- Правила, которым нужны сведения о типах, не включаются.

## Глобальные имена

Без `languageOptions.globals` набор `js.configs.recommended` даёт `no-undef` на каждом имени среды (`console`, `process`). По умолчанию запись набора берёт `globals.node` и `globals.browser` вместе: скилл не знает, где выполняется код проекта, а с одним набором `no-undef` ложно срабатывает на именах другой среды. Вместе они теряют одно: имя браузера в коде для Node.js `no-undef` не поймает. Параметр `globals` записи меняет состав.

## Комментарии отключения

`/* eslint-disable */`, `/* eslint-enable */`, `// eslint-disable-line`, `// eslint-disable-next-line`, `/* eslint <правило>: "off" */` и формы с именами правил отключают проверку. В файле настроек скилла стоит `linterOptions: { noInlineConfig: true }`: такие комментарии не действуют, а ESLint на каждый выдаёт сообщение «has no effect because you have 'noInlineConfig'…» — оно и становится нарушением `inline-config`. Настройки, которая сообщала бы о самом комментарии как о нарушении, у ESLint нет.

## Образцы

Сборная настройка для четырёх записей ниже — то, что пишет `build-configs.mjs`:

```js
// Generated by rule-checks from checks.json; manual edits are overwritten.
import { defineConfig } from "eslint/config";
import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import rule_no_shell_spawn from "./rules/no-shell-spawn.js";

export default defineConfig([
  {
    linterOptions: { noInlineConfig: true },
  },
  {
    files: ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"],
    languageOptions: { globals: { ...globals["node"], ...globals["browser"] } },
    extends: [js.configs.recommended],
  },
  {
    files: ["**/*.{ts,mts,cts,tsx}"],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"],
    plugins: { local: { rules: { "no-shell-spawn": rule_no_shell_spawn } } },
    rules: {
      "no-console": "error",
      "local/no-shell-spawn": "error",
      "no-restricted-syntax": ["error",{"selector":"ExportDefaultDeclaration","message":"Use named exports; the project rules ban export default."}],
    },
  },
]);
```

### Встроенное правило: `no-console`

Правило проекта: «Code never calls `console`; log through `lib/log.mjs`.»

```json
{
  "name": "no-console-calls",
  "status": "draft",
  "source": { "file": "CLAUDE.md", "section": "Code", "quote": "Code never calls `console`; log through `lib/log.mjs`." },
  "verdict": "full",
  "severity": "block",
  "kind": "eslint",
  "params": { "rules": { "no-console": "error" } },
  "appliesTo": { "paths": ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"], "exceptPaths": ["lib/log.mjs"] },
  "notCovered": "Вызов через псевдоним (`const c = console; c.log()`) правило ESLint не ловит."
}
```

Образцы `fixtures/no-console-calls/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.mjs", "content": "export function report(rows) {\n  console.log(rows.length);\n  return rows;\n}\n"}}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.ts", "content": "export function report(rows: string[]): number {\n  console.error(\"rows\", rows);\n  return rows.length;\n}\n"}}}
violation-3.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.mjs", "content": "export function report(rows) {\n  // eslint-disable-next-line no-console\n  console.log(rows.length);\n  return rows;\n}\n"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.mjs", "content": "import { log } from \"../../lib/log.mjs\";\nexport function report(rows) {\n  log(\"rows\", rows.length);\n  return rows;\n}\n"}}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/lib/log.mjs", "content": "export function log(...args) {\n  console.log(...args);\n}\n"}}}
```

Ключи: `no-console-calls|no-console|console.log`, `no-console-calls|no-console|console.error`. В `violation-3` `no-console` находится, несмотря на комментарий.

### `no-restricted-syntax`: запрет `export default`

Правило проекта: «Modules use named exports only, never `export default`.»

```json
{
  "name": "named-exports-only",
  "status": "draft",
  "source": { "file": "CLAUDE.md", "section": "Code", "quote": "Modules use named exports only, never `export default`." },
  "verdict": "full",
  "severity": "block",
  "kind": "eslint",
  "params": { "rules": { "no-restricted-syntax": ["error", { "selector": "ExportDefaultDeclaration", "message": "Use named exports; the project rules ban export default." }] } },
  "appliesTo": { "paths": ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"], "exceptPaths": ["**/eslint.config.*"] },
  "notCovered": "`export { x as default }` — другой узел дерева (`ExportNamedDeclaration`), селектор его не ловит."
}
```

`exceptPaths`: файлы настроек ESLint обязаны экспортировать `export default`. Собственные правила в `.claude/rule-checks/` исключать не нужно — их запускатель исключает сам.

Образцы `fixtures/named-exports-only/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.mjs", "content": "export default function report(rows) {\n  return rows;\n}\n"}}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.ts", "content": "const report = (rows: string[]): string[] => rows;\nexport default report;\n"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.ts", "content": "export const report = (rows: string[]): string[] => rows;\n"}}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/eslint.config.mjs", "content": "export default [];\n"}}}
```

### Собственное правило через плагин `local`

Правило проекта: «External programs run through `spawnSync` with an argument array, never through a shell.»

`config/eslint/rules/no-shell-spawn.js`:

```js
// Project rule: external programs run through spawn/spawnSync/execFile/execFileSync
// with an argument array and without a shell; exec/execSync and a `shell` option are banned.
// Only functions imported from child_process are checked, so RegExp#exec is not reported.
const SHELL_ALWAYS = new Set(["exec", "execSync"]);
const ARRAY_FORM = new Set(["spawn", "spawnSync", "execFile", "execFileSync"]);
const MODULES = new Set(["child_process", "node:child_process"]);

export default {
  meta: {
    type: "problem",
    docs: { description: "Run external programs without a shell, with an argument array" },
    schema: [],
    messages: {
      shellAlways: "'{{name}}' always runs a shell; use spawnSync with an argument array.",
      shellOption: "'{{name}}' is called with a shell option; pass an argument array without a shell.",
    },
  },
  create(context) {
    const named = new Map(); // local name -> child_process export name
    const namespaces = new Set(); // local names bound to the whole module

    function remember(source, specifiers) {
      if (!MODULES.has(source)) return;
      for (const s of specifiers) {
        if (s.type === "ImportSpecifier") named.set(s.local.name, s.imported.name);
        else namespaces.add(s.local.name);
      }
    }

    function exportName(callee) {
      if (callee.type === "Identifier") return named.get(callee.name) ?? null;
      if (callee.type === "MemberExpression" && !callee.computed && callee.object.type === "Identifier" && namespaces.has(callee.object.name)) return callee.property.name;
      return null;
    }

    return {
      ImportDeclaration(node) {
        remember(node.source.value, node.specifiers);
      },
      // const cp = require("child_process") and const { execSync } = require("child_process")
      VariableDeclarator(node) {
        const init = node.init;
        if (!init || init.type !== "CallExpression" || init.callee.type !== "Identifier" || init.callee.name !== "require") return;
        const source = init.arguments[0]?.value;
        if (!MODULES.has(source)) return;
        if (node.id.type === "Identifier") namespaces.add(node.id.name);
        if (node.id.type === "ObjectPattern") {
          for (const p of node.id.properties) {
            if (p.type === "Property" && p.key.type === "Identifier" && p.value.type === "Identifier") named.set(p.value.name, p.key.name);
          }
        }
      },
      CallExpression(node) {
        const name = exportName(node.callee);
        if (!name) return;
        if (SHELL_ALWAYS.has(name)) {
          context.report({ node, messageId: "shellAlways", data: { name } });
          return;
        }
        if (!ARRAY_FORM.has(name)) return;
        for (const arg of node.arguments) {
          if (arg.type !== "ObjectExpression") continue;
          const shell = arg.properties.find((p) => p.type === "Property" && !p.computed && ((p.key.type === "Identifier" && p.key.name === "shell") || (p.key.type === "Literal" && p.key.value === "shell")));
          if (shell && !(shell.value.type === "Literal" && shell.value.value === false)) {
            context.report({ node: shell, messageId: "shellOption", data: { name } });
          }
        }
      },
    };
  },
};
```

Правило смотрит только на функции из `child_process`: версия, которая ловила любой вызов с именем `exec`, срабатывала бы на `RegExp.prototype.exec`.

```json
{
  "name": "no-shell-spawn",
  "status": "draft",
  "source": { "file": "CLAUDE.md", "section": "Code", "quote": "External programs run through `spawnSync` with an argument array, never through a shell." },
  "verdict": "partial",
  "severity": "block",
  "kind": "eslint",
  "params": { "rules": { "local/no-shell-spawn": "error" } },
  "appliesTo": { "paths": ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"] },
  "notCovered": "Опции, переданные переменной (`spawnSync(cmd, args, opts)`), и функции child_process, полученные динамическим `import()`, не проверяются."
}
```

Образцы `fixtures/no-shell-spawn/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.mjs", "content": "import { spawnSync, execSync } from \"node:child_process\";\nexport function list(dir) {\n  spawnSync(\"ls\", [\"-la\", dir], { shell: true });\n  return execSync(`ls ${dir}`).toString();\n}\n"}}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.ts", "content": "import * as cp from \"node:child_process\";\nexport function list(dir: string): void {\n  cp.spawn(\"ls\", [dir], { \"shell\": \"/bin/bash\" });\n}\n"}}}
violation-3.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.cjs", "content": "const { execSync: run } = require(\"node:child_process\");\nmodule.exports.list = (dir) => run(\"ls \" + dir).toString();\n"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.mjs", "content": "import { spawnSync } from \"node:child_process\";\nexport function list(dir) {\n  return spawnSync(\"ls\", [\"-la\", dir], { encoding: \"utf8\", shell: false }).stdout;\n}\n"}}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.mjs", "content": "const exec = (s) => s;\nexport function first(text) {\n  return exec(/\\d+/.exec(text)?.[0] ?? \"\");\n}\n"}}}
```

### Набор `eslint-recommended` с TypeScript

Правило проекта — строка, которую пишет [linter-proposals.md](linter-proposals.md): «JavaScript and TypeScript files pass ESLint with the `js.configs.recommended` rules.»

```json
{
  "name": "eslint-recommended",
  "status": "draft",
  "preset": "eslint-recommended",
  "source": { "file": ".claude/rules/project-rules.md", "section": "Project rules", "quote": "JavaScript and TypeScript files pass ESLint with the `js.configs.recommended` rules." },
  "verdict": "full",
  "severity": "report",
  "kind": "eslint",
  "params": { "rules": {}, "typescript": true },
  "appliesTo": { "paths": ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"] },
  "notCovered": "Правила, которым нужна информация о типах TypeScript, не включены."
}
```

Образцы `fixtures/eslint-recommended/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.mjs", "content": "export function total(rows) {\n  let unused = 0;\n  if (rows == null) return 0;\n  return rows.reduce((a, b) => a + b, 0);\n}\n"}}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.ts", "content": "export function parse(raw: any): number {\n  return Number(raw);\n}\n"}}}
violation-3.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.ts", "content": "export function parse(raw: string: number {\n  return Number(raw);\n}\n"}}}
violation-4.json  {"event": "PreToolUse", "files": {"frontend-developer/src/report.mjs": "export function total(rows) {\n  return rows.length;\n}\n"}, "input": {"tool_name": "Edit", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.mjs", "old_string": "  return rows.length;", "new_string": "  // eslint-disable-next-line no-unused-vars\n  return rows.length;", "replace_all": false}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.mjs", "content": "export function total(rows) {\n  process.stdout.write(String(rows.length));\n  return rows.reduce((a, b) => a + b, 0);\n}\n"}}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/frontend-developer/src/report.ts", "content": "export function parse(raw: string): number {\n  return Number(raw);\n}\n"}}}
```

Ключи: `eslint-recommended|no-unused-vars|unused`, `eslint-recommended|@typescript-eslint/no-explicit-any|any`, `eslint-recommended|fatal|parsing error: ',' expected.`, `eslint-recommended|inline-config|// eslint-disable-next-line no-unused-vars`. `clean-1` проходит благодаря `globals.node`.
