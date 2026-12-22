# markdownlint для проверок правил

## Назначение

Справочник по библиотеке markdownlint в том виде, в каком её вызывает запускатель: вызов, настройка правил, встроенные правила, собственные правила, образцы.

Сверено: 2026-12-21, markdownlint `0.42.2` (README пакета и документация репозитория на теге `v0.42.2`).

## Как запускатель вызывает библиотеку

- Пакет `markdownlint` `0.42.2`, поле `engines` — Node.js `>=22`. Командная строка markdownlint-cli2 не используется: её `--config` становится базой папки, а `.markdownlint*` в папках проекта его переопределяют, отключить этот поиск нельзя.
- Вызов: `lint` из `markdownlint/promise` с параметрами `strings` (тексты «до» и «после» под своими ключами), `config`, `customRules` (объекты правил), `noInlineConfig: true`. Файлы на диске и файлы настроек проекта библиотека при этом не читает.
- Сборная настройка: `{ "default": false }` плюс `params.rules` всех записей вида `markdownlint`; `customRules` — объединение `params.customRules` (пути от `.claude/rule-checks/`). При `default: false` правило, которого нет в настройке, молчит, собственное правило тоже включается только своим именем в `params.rules`.
- Одно правило markdownlint принадлежит одной записи: при двух записях с одним правилом их настройки затрут друг друга.
- Результат — объект с ключами `strings`, у каждого массив нарушений с полями `lineNumber`, `ruleNames`, `ruleDescription`, `ruleInformation`, `errorDetail`, `errorContext`, `errorRange`, `fixInfo`, `severity`. Номер строки — от начала файла, фронтматтер тоже считается.
- Ключ нарушения: правило — то имя из `ruleNames`, которое стоит ключом в `params.rules` записи (`MD043`, а не `required-headings`); найденный текст — `errorContext`, если его нет — `errorDetail`.
- Комментарии `<!-- markdownlint-disable … -->`, `-disable-line`, `-disable-next-line`, `-disable-file`, `-configure-file`, `-capture`, `-restore` при `noInlineConfig: true` не действуют: нарушение под ними всё равно находится.

## Почему по умолчанию всё выключено

Пробный запуск набора по умолчанию на 10 файлах Markdown проекта с правилами для агентов дал 760 нарушений: `MD013/line-length` — 426, `MD034/no-bare-urls` — 207, `MD060/table-column-style` — 94, остальное — `MD032`, `MD024`, `MD022`, `MD040`, `MD012`. Ни одно из них не следовало из правил проекта, а `MD013` прямо противоречит правилу «абзац — одна строка». Поэтому включаются только правила, за которыми стоит правило проекта.

## Настройка правил

Ключи объекта настройки — код правила, его имя, тег или `default`; регистр ключей не важен.

- `false` — выключить; `true` или `"error"` — включить как ошибку; `"warning"` — как предупреждение.
- Объект — включить и задать параметры: `{ "MD007": { "indent": 4 } }`; внутри можно `severity` (`"error"`, `"warning"`) и `enabled`.
- Тег применяет значение ко всем правилам с этим тегом.
- Порядок: сначала `default`, затем ключи сверху вниз; если к правилу относятся несколько ключей, побеждает последний.

## Встроенные правила

| Код | Имя | Что проверяет | Автоисправление |
|---|---|---|---|
| `MD001` | `heading-increment` | уровни заголовков растут не больше чем на один | нет |
| `MD003` | `heading-style` | стиль заголовков | нет |
| `MD004` | `ul-style` | маркеры неупорядоченного списка | частично |
| `MD005` | `list-indent` | разный отступ пунктов одного уровня | частично |
| `MD007` | `ul-indent` | отступ неупорядоченного списка | частично |
| `MD009` | `no-trailing-spaces` | пробелы в конце строки | частично |
| `MD010` | `no-hard-tabs` | символы табуляции | частично |
| `MD011` | `no-reversed-links` | перевёрнутая ссылка | частично |
| `MD012` | `no-multiple-blanks` | несколько пустых строк подряд | частично |
| `MD013` | `line-length` | длина строки | нет |
| `MD014` | `commands-show-output` | `$` перед командами без их вывода | частично |
| `MD018` | `no-missing-space-atx` | нет пробела после `#` | частично |
| `MD019` | `no-multiple-space-atx` | несколько пробелов после `#` | частично |
| `MD020` | `no-missing-space-closed-atx` | нет пробела внутри закрытого заголовка | частично |
| `MD021` | `no-multiple-space-closed-atx` | несколько пробелов внутри закрытого заголовка | частично |
| `MD022` | `blanks-around-headings` | пустые строки вокруг заголовков | частично |
| `MD023` | `heading-start-left` | заголовок с начала строки | частично |
| `MD024` | `no-duplicate-heading` | заголовки с одинаковым текстом | нет |
| `MD025` | `single-title`, `single-h1` | несколько заголовков верхнего уровня | нет |
| `MD026` | `no-trailing-punctuation` | знак препинания в конце заголовка | частично |
| `MD027` | `no-multiple-space-blockquote` | несколько пробелов после `>` | частично |
| `MD028` | `no-blanks-blockquote` | пустая строка внутри цитаты | нет |
| `MD029` | `ol-prefix` | префикс пункта упорядоченного списка | частично |
| `MD030` | `list-marker-space` | пробелы после маркера списка | частично |
| `MD031` | `blanks-around-fences` | пустые строки вокруг блоков кода | частично |
| `MD032` | `blanks-around-lists` | пустые строки вокруг списков | частично |
| `MD033` | `no-inline-html` | встроенный HTML | нет |
| `MD034` | `no-bare-urls` | адрес без оформления ссылкой | частично |
| `MD035` | `hr-style` | стиль горизонтальной черты | нет |
| `MD036` | `no-emphasis-as-heading` | выделение вместо заголовка | нет |
| `MD037` | `no-space-in-emphasis` | пробелы внутри маркеров выделения | частично |
| `MD038` | `no-space-in-code` | пробелы внутри кода в строке | частично |
| `MD039` | `no-space-in-links` | пробелы внутри текста ссылки | частично |
| `MD040` | `fenced-code-language` | язык у блока кода | нет |
| `MD041` | `first-line-heading`, `first-line-h1` | первая строка — заголовок верхнего уровня | нет |
| `MD042` | `no-empty-links` | пустые ссылки | нет |
| `MD043` | `required-headings` | обязательная структура заголовков | нет |
| `MD044` | `proper-names` | написание имён собственных | частично |
| `MD045` | `no-alt-text` | альтернативный текст у изображений | нет |
| `MD046` | `code-block-style` | стиль блоков кода | нет |
| `MD047` | `single-trailing-newline` | файл кончается одним переводом строки | частично |
| `MD048` | `code-fence-style` | стиль ограждения блоков кода | нет |
| `MD049` | `emphasis-style` | стиль выделения | частично |
| `MD050` | `strong-style` | стиль сильного выделения | частично |
| `MD051` | `link-fragments` | действительность фрагментов ссылок `#…` | частично |
| `MD052` | `reference-links-images` | ссылки по метке используют определённую метку | нет |
| `MD053` | `link-image-reference-definitions` | определения ссылок по метке нужны | частично |
| `MD054` | `link-image-style` | стиль ссылок и изображений | частично |
| `MD055` | `table-pipe-style` | стиль вертикальных черт таблицы | нет |
| `MD056` | `table-column-count` | число столбцов в строках таблицы | нет |
| `MD058` | `blanks-around-tables` | пустые строки вокруг таблиц | частично |
| `MD059` | `descriptive-link-text` | текст ссылки описывает её назначение | нет |
| `MD060` | `table-column-style` | стиль столбцов таблицы | частично |

Параметры каждого правила — на его странице: `https://github.com/DavidAnson/markdownlint/blob/v0.42.2/doc/<код в нижнем регистре>.md`, например `md043.md`.

### `MD043` — обязательные заголовки

Параметр `headings` — список элементов по порядку документа:

- `"## Summary"` — заголовок ровно такого уровня и текста (регистр не важен, пока `match_case` не `true`);
- `"% .+"` — `%` вместо `#` делает текст регулярным выражением; `"% .+"` — любой заголовок первого уровня, `"%% .+"` — второго;
- `"*"` — ноль или больше любых заголовков, `"+"` — один или больше, `"?"` — ровно один любой.

`"# *"` — не шаблон, а заголовок первого уровня с текстом «*»: на `# Title` он даёт нарушение `Expected: # *; Actual: # Title`.

## Собственное правило

Модуль `.cjs` в `config/markdownlint/rules/`, экспортирует объект правила (или массив объектов):

- `names` — массив имён; имя — ключ в `params.rules` записи;
- `description` — описание, идёт в текст нарушения;
- `tags` — массив тегов;
- `parser` — `"micromark"` (дерево токенов) или `"none"` (только строки);
- `function(params, onError)` — вызывается один раз на текст;
- необязательные `information` (адрес), `asynchronous`.

Что получает функция:

- `params.lines` — строки документа без фронтматтера; номера, которые правило передаёт в `onError`, считаются от начала файла;
- `params.frontMatterLines` — строки фронтматтера;
- `params.parsers.micromark.tokens` — токены с `type`, `startLine`, `startColumn`, `endLine`, `endColumn`, `text`, `children`, `parent`;
- `params.config` — запись правила в настройке (параметры из `params.rules`).

`onError({ lineNumber, detail, context, range, fixInfo })` — обязателен только `lineNumber`; `context` становится найденным текстом ключа.

- Помощники `markdownlint-rule-helpers` не используются: пакета нет в `package.json` проверок, его интерфейс официально не поддерживается. Дерево токенов обходится своей функцией (образец ниже).
- Для кириллицы в выражениях JavaScript — `\p{L}`, `\p{Ll}`, `\p{N}` с флагом `u`: `[a-z]` и `\w` её не покрывают.
- Каждое собственное правило проверяется своими образцами до включения.

## Образцы

### Таблица не шире пяти столбцов

Правило проекта: «A table in a Markdown document has at most five columns.»

`config/markdownlint/rules/max-table-columns.cjs`:

```js
// Project rule: a Markdown table has at most N columns (param "max", default 5).
// Counts header cells of every GFM table; one error per table, on its header row.
"use strict";

function walk(tokens, visit) {
  for (const token of tokens) {
    visit(token);
    walk(token.children, visit);
  }
}

/** @type {import("markdownlint").Rule} */
module.exports = {
  names: ["max-table-columns"],
  description: "Table has more columns than the project allows",
  tags: ["table", "project-rules"],
  parser: "micromark",
  function: (params, onError) => {
    const max = Number.isInteger(params.config.max) ? params.config.max : 5;
    walk(params.parsers.micromark.tokens, (token) => {
      if (token.type !== "table") return;
      const head = token.children.find((t) => t.type === "tableHead");
      const row = head && head.children.find((t) => t.type === "tableRow");
      if (!row) return;
      const columns = row.children.filter((t) => t.type === "tableHeader").length;
      if (columns > max) {
        onError({
          lineNumber: row.startLine,
          detail: `Columns: ${columns}, max: ${max}`,
          context: params.lines[row.startLine - 1],
        });
      }
    });
  },
};
```

Запись реестра:

```json
{
  "name": "max-table-columns",
  "status": "draft",
  "source": { "file": "CLAUDE.md", "section": "Text formatting", "quote": "A table in a Markdown document has at most five columns." },
  "verdict": "full",
  "severity": "block",
  "kind": "markdownlint",
  "params": {
    "rules": { "max-table-columns": { "max": 5 } },
    "customRules": ["config/markdownlint/rules/max-table-columns.cjs"]
  },
  "appliesTo": { "paths": ["**/*.md"] },
  "notCovered": "Таблицы в HTML-разметке и таблицы внутри блоков кода не считаются."
}
```

Образцы `fixtures/max-table-columns/` (по строке на файл):

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/orchestrator/2026-12-20-101500-hotel-options-orchestrator.md", "content": "# Hotels\n\n| Name | Price | Rating | Distance | Breakfast | Wi-Fi |\n|---|---|---|---|---|---|\n| Alfa | 90 | 8.1 | 2 km | yes | yes |\n"}}}
violation-2.json  {"event": "PreToolUse", "files": {"orchestrator/2026-12-20-101500-hotel-options-orchestrator.md": "# Hotels\n\n| Name | Price | Rating | Distance | Breakfast |\n|---|---|---|---|---|\n| Alfa | 90 | 8.1 | 2 km | yes |\n"}, "input": {"tool_name": "Edit", "tool_input": {"file_path": "{projectRoot}/orchestrator/2026-12-20-101500-hotel-options-orchestrator.md", "old_string": "| Name | Price | Rating | Distance | Breakfast |\n|---|---|---|---|---|\n| Alfa | 90 | 8.1 | 2 km | yes |", "new_string": "| Name | Price | Rating | Distance | Breakfast | Wi-Fi |\n|---|---|---|---|---|---|\n| Alfa | 90 | 8.1 | 2 km | yes | yes |", "replace_all": false}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/orchestrator/2026-12-20-101500-hotel-options-orchestrator.md", "content": "# Hotels\n\n| Name | Price | Rating | Distance | Breakfast |\n|---|---|---|---|---|\n| Alfa | 90 | 8.1 | 2 km | yes |\n\nA wide table inside a code block is not a table:\n\n```markdown\n| A | B | C | D | E | F |\n|---|---|---|---|---|---|\n```\n"}}}
```

Новое нарушение в `violation-1` и `violation-2`: правило `max-table-columns`, ключ `max-table-columns|max-table-columns|| name | price | rating | distance | breakfast | wi-fi |`, строка 3, подробность `Table has more columns than the project allows: Columns: 6, max: 5`. Таблица без крайних вертикальных черт тоже распознаётся. Образцы старых нарушений этой записи — в [legacy-violations.md](legacy-violations.md).

### Абзац — одна строка

Правило проекта: «A paragraph is one line, however many characters it has.»

`config/markdownlint/rules/one-line-paragraph.cjs`:

```js
// Project rule: a prose paragraph is one line, never hard-wrapped at a width.
// Hard wrap = a line ends with a letter or digit (no punctuation) and the next line
// starts with a lowercase letter. Front matter (excluded by markdownlint), fenced
// code, tables, lists, headings, blockquotes, HTML, indented lines and explicit
// line breaks (two trailing spaces) are skipped.
"use strict";

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const SKIP = /^(\s|#|\||>|<|[-*+] |\d+[.)] |$)/;
const ENDS_WITH_WORD = /[\p{L}\p{N}]$/u;
const STARTS_LOWER = /^\p{Ll}/u;

/** @type {import("markdownlint").Rule} */
module.exports = {
  names: ["one-line-paragraph"],
  description: "Paragraph is hard-wrapped across lines",
  tags: ["paragraph", "project-rules"],
  parser: "none",
  function: (params, onError) => {
    const lines = params.lines;
    let fence = null;
    for (let i = 0; i < lines.length - 1; i++) {
      const line = lines[i];
      const fenceMatch = line.match(FENCE);
      if (fence) {
        if (fenceMatch && fenceMatch[1][0] === fence[0] && fenceMatch[1].length >= fence.length) fence = null;
        continue;
      }
      if (fenceMatch) {
        fence = fenceMatch[1];
        continue;
      }
      const next = lines[i + 1];
      if (SKIP.test(line) || SKIP.test(next) || FENCE.test(next)) continue;
      // Two trailing spaces mark an explicit Markdown line break, not a wrap.
      if (/ {2}$/.test(line)) continue;
      if (ENDS_WITH_WORD.test(line) && STARTS_LOWER.test(next)) {
        onError({
          lineNumber: i + 1,
          detail: "Line ends mid-sentence and the next line continues it",
          context: `${line.slice(-30)}⏎${next.slice(0, 30)}`,
        });
      }
    }
  },
};
```

Запись реестра:

```json
{
  "name": "one-line-paragraph",
  "status": "draft",
  "source": { "file": "CLAUDE.md", "section": "Text formatting", "quote": "A paragraph is one line, however many characters it has." },
  "verdict": "partial",
  "severity": "report",
  "kind": "markdownlint",
  "params": {
    "rules": { "one-line-paragraph": true },
    "customRules": ["config/markdownlint/rules/one-line-paragraph.cjs"]
  },
  "appliesTo": { "paths": ["**/*.md"] },
  "notCovered": "Перенос перед заглавной буквой, цифрой, ссылкой или кодом в начале строки; переносы внутри пунктов списка, ячеек таблиц и цитат."
}
```

Образцы `fixtures/one-line-paragraph/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/ux-writer/2026-12-20-102000-onboarding-texts-ux-writer.md", "content": "# Тексты онбординга\n\nЭкран приветствия показывается один раз после установки и объясняет\nпользователю, зачем приложению нужен доступ к уведомлениям.\n"}}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/ux-writer/2026-12-20-102000-onboarding-texts-ux-writer.md", "content": "# Onboarding\n\nThe welcome screen is shown once after installation and explains to the\nuser why the app needs access to notifications.\n"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/ux-writer/2026-12-20-102000-onboarding-texts-ux-writer.md", "content": "---\ndescription: >\n  folded YAML text that wraps\n  over several lines\n---\n# Онбординг\n\nЭкран приветствия показывается один раз после установки и объясняет пользователю, зачем приложению нужен доступ к уведомлениям.\nВторое предложение с новой строки после точки допустимо.\n\n- пункт списка, который продолжается\n  на следующей строке с отступом\n- second item\n\n| Ячейка | Текст |\n|---|---|\n| один | два |\n\n```text\nкод, в котором строка обрывается\nи продолжается здесь\n```\n\nСтрока с явным переносом  \nпродолжается после двух пробелов.\n"}}}
```

Новое нарушение в `violation-1` — строка 3, ключ `one-line-paragraph|one-line-paragraph|аз после установки и объясняет⏎пользователю, зачем приложению`.

### Обязательные заголовки

Правило проекта: «Every report in `reports/` has a title and then exactly the sections `## Summary`, `## Details` and `## Sources`, in this order, with no other headings.» Собственного файла правила не нужно.

```json
{
  "name": "report-headings",
  "status": "draft",
  "source": { "file": "CLAUDE.md", "section": "Reports", "quote": "Every report in `reports/` has a title and then exactly the sections `## Summary`, `## Details` and `## Sources`, in this order, with no other headings." },
  "verdict": "full",
  "severity": "block",
  "kind": "markdownlint",
  "params": {
    "rules": { "MD043": { "headings": ["% .+", "## Summary", "## Details", "## Sources"] } }
  },
  "appliesTo": { "paths": ["reports/**/*.md"] },
  "notCovered": "Содержимое разделов не проверяется, только набор и порядок заголовков."
}
```

Образцы `fixtures/report-headings/`:

```text
violation-1.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/reports/2026-12-20-103000-churn-report-product-analyst.md", "content": "# Churn in November\n\n## Summary\n\nText.\n\n## Sources\n\nText.\n"}}}
violation-2.json  {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/reports/2026-12-20-103000-churn-report-product-analyst.md", "content": "## Summary\n\nText.\n\n## Details\n\nText.\n\n## Sources\n\nText.\n"}}}
clean-1.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/reports/2026-12-20-103000-churn-report-product-analyst.md", "content": "# Churn in November\n\n## summary\n\nText.\n\n## Details\n\nText.\n\n## Sources\n\nText.\n"}}}
clean-2.json      {"event": "PreToolUse", "input": {"tool_name": "Write", "tool_input": {"file_path": "{projectRoot}/orchestrator/2026-12-20-103000-notes-orchestrator.md", "content": "# Notes\n\n## Anything\n"}}}
```

Новые нарушения: `violation-1` — строка 7, ключ `report-headings|MD043|expected: ## details; actual: ## sources`; `violation-2` — строка 1, ключ `report-headings|MD043|expected: % .+; actual: ## summary`. `clean-2` — файл вне `reports/`, запись к нему не применяется.
