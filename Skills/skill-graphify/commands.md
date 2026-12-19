# Команды и опции Graphify

## Назначение

Справочник по командной строке Graphify: карта команд, опции с умолчаниями, коды выхода, минимальные версии команд, файлы настроек. Читается точечно: найди строку нужной команды, процедуры лежат в других файлах.

Справочник опций сверялся со справкой `graphify --help` версии 0.9.123, а исправленные позже строки — со справкой 0.9.131; команды, добавленные после 0.9.123, помечены версией. Команды `cache-check`, `merge-chunks`, `merge-semantic` в этой справке не перечислены: их описание дано по сведениям о выпуске 0.9.131. Последний выпуск, известный скиллу, — 0.9.131. Если опции из этой таблицы нет в установленной версии, это признак старой версии: предложи обновление ([install.md](install.md)).

## Карта команд

Построение графа:

- `graphify extract <путь>` — сборка графа с нуля: код разбирается локально, документы, статьи и картинки — моделью.
- `graphify update <путь>` — пересборка по изменившимся файлам кода, без модели.
- `graphify watch <путь>` — то же, что `update`, на каждое сохранение файла; нужен extra `watch`.
- `graphify cluster-only <путь>` — повторная кластеризация готового графа и перезапись отчёта.
- `graphify label <путь>` — новые имена сообществ, даёт модель.
- `graphify check-update <путь>` — проверка, ждёт ли граф семантической пересборки; безопасна для запуска по расписанию.
- `graphify merge-chunks <файлы-чанков> --out ФАЙЛ` (с 0.8.13) — проверяет файлы результатов разбора, объединяет их в один файл: узлы с общим ID — остаётся первый, рёбра складываются, токены суммируются. Граф сама не строит. Путь через субагентов сессии: [subagent-extraction.md](subagent-extraction.md).
- `graphify merge-semantic --cached ФАЙЛ --new ФАЙЛ --out ФАЙЛ` (с 0.8.13) — объединяет два файла результатов разбора: узлы с общим ID — остаётся из `--cached`, рёбра и гиперрёбра складываются без устранения повторов; проверки чанков не выполняет. Граф не строит; этот путь команду не использует.
- `graphify cache-check <файл-список>` (с 0.8.13) — сверяет файлы из списка с семантическим кэшем: пишет `.graphify_cached.json` (только если есть попадания) и `.graphify_uncached.txt`, печатает `Cache: N hit, M miss`. Путь через субагентов сессии её не использует.
- `graphify add <url>` — сохраняет веб-страницу в `./raw` (папку меняет `--dir`) и обновляет граф; `--author` и `--contributor` помечают автора материала и того, кто его добавил.
- `graphify clone <github-url>` — клонирует репозиторий GitHub в `~/.graphify/repos/<owner>/<repo>` и печатает путь к клону; граф не строит ([build-graph.md](build-graph.md), раздел «Процедура: другие источники»).

Запросы (читают `graphify-out/graph.json`):

- `graphify query "<вопрос>"` — обход от узлов, чьи метки совпали со словами вопроса.
- `graphify explain "<узел>"` — сводка по узлу и его соседям.
- `graphify path "<A>" "<B>"` — кратчайший путь между двумя узлами.
- `graphify affected "<узел>"` — обратный обход рёбер: что зависит от узла.
- `graphify god-nodes` — самые связные узлы.
- `graphify cycles` (псевдонимы `import-cycles`, `import_cycles`) — циклические импорты на уровне файлов, короткие первыми.
- С версии 0.9.127: `graphify def NAME` (где определён символ), `callers NAME`, `callees NAME` (вызовы), `chain FROM TO` (кратчайший направленный путь вызовов), `importers FILE_OR_MODULE` (кто импортирует файл или модуль), `tests NAME` (тесты имени), `outline FILE` (символы файла по порядку строк). Неоднозначный NAME уточняется формой `FILE:NAME` или `Class.method`. `callers` дополнительно сверяет вызовы поиском `rg` ([query-graph.md](query-graph.md), раздел «Как пересказывать ответ»).
- `graphify section "X"` — печатает текст раздела Markdown с заголовком X вместе с подразделами; `"docs/api.md#X"` выбирает раздел в одном файле, когда заголовок X есть в нескольких.
- `graphify diagnose multigraph` — отчёт о риске слияния рёбер с общими концами в `graph.json`.
- `graphify prs` — панель пулл-реквестов; `prs 42` — разбор одного, `--triage` — очередь ревью по рангу, `--conflicts` — риск порядка слияния. Других опций в сведениях скилла нет.

Рабочая память:

- `graphify save-result` — записывает вопрос и ответ в `graphify-out/memory/`; папку меняет `--memory-dir`.
- `graphify reflect` — сводит записи из `graphify-out/memory/` в `graphify-out/reflections/LESSONS.md`; файл меняет `--out`.

Выгрузка:

- `graphify export html`, `export callflow-html`, `export obsidian`, `export wiki`, `export svg`, `export graphml`, `export neo4j`, `export falkordb`.
- `graphify tree` — сворачиваемое дерево, страница `GRAPH_TREE.html`.
- `graphify benchmark` — сравнение расхода токенов на граф и на чтение всех файлов.

Несколько репозиториев:

- `graphify global add <graph.json> --as ТЕГ`, `global list`, `global remove ТЕГ`, `global path`.
- `graphify merge-graphs a.json b.json --out combined.json` — два и больше файлов графов в один.

Хуки и провайдеры:

- `graphify hook install | uninstall | status` — git-хуки и драйвер слияния.
- `graphify merge-driver <base> <current> <other>` — драйвер слияния `graph.json` для git, его вызывает git после `hook install`; вручную не запускай.
- `graphify provider add | list | show ИМЯ | remove ИМЯ` — свои провайдеры моделей.

Служебные: `graphify --help` — перечень команд, `graphify --version` — версия.

Интеграции с ассистентами: `graphify install`, `graphify uninstall` (регистрации в ассистентах), `graphify <агент> install` и `uninstall` (среди агентов `claude`, `codex`, `cursor`, `gemini`, `vscode`; полный перечень — в `graphify --help`) и `pi guard`. `graphify vscode install` настраивает Copilot Chat в VS Code: скилл и `.github/copilot-instructions.md`. Команды `hook-guard` и `hook-check` в справке нет: их вызывают хуки ассистентов, которые пишут команды `<агент> install`; вручную не запускай.

## Опции и умолчания

| Команда | Аргумент или опция | Умолчание | Значение |
|---|---|---|---|
| extract | `<путь>` | не установлено | папка для сканирования |
| extract | `--code-only` | выкл | только код, без модели и ключа API |
| extract | `--backend B`, `--model M` | автовыбор | модель для семантического разбора |
| extract | `--mode deep` | выкл | более смелые связи INFERRED |
| extract | `--exclude PATTERN` | нет | пропустить подходящие пути; повторяемая; привязана к корню |
| extract | `--no-gitignore` | выкл | не учитывать `.gitignore` и `.git/info/exclude`; `.graphifyignore` остаётся в силе |
| extract | `--force` | выкл | полное сканирование без инкрементального и семантического кэшей; то же делает `GRAPHIFY_FORCE=1` |
| extract | `--max-workers N` | число процессоров | процессы разбора кода |
| extract | `--token-budget N` | 60000 | потолок токенов на один семантический фрагмент |
| extract | `--max-concurrency N` | 4 | параллельные семантические фрагменты; для локальных моделей 1 |
| extract | `--api-timeout S` | 600 | секунд на один запрос к модели |
| extract | `--out DIR`, синоним `--output DIR` | путь сканирования | пишет в `<DIR>/graphify-out/` |
| extract | `--no-cluster` | выкл | без кластеризации, пишется сырой результат |
| extract | `--google-workspace` | выкл | сначала выгрузить ярлыки Google Docs, Sheets, Slides |
| extract | `--postgres DSN` | нет | добавить таблицы, представления, функции и внешние ключи живой базы PostgreSQL |
| extract | `--cargo` | выкл | добавить зависимости крейтов из `Cargo.toml` |
| extract | `--global`, `--as TAG` | выкл | заодно слить в глобальный граф |
| update, watch | `<путь>`, `--force`, `--no-cluster` | выкл | `--force` записывает `graph.json`, даже если узлов стало меньше; `--no-cluster` пишет сырой результат |
| query | `"<вопрос>"` | нет | слова меток, а не предложения |
| query | `--budget N` | 2000 | потолок ответа в токенах |
| query | `--dfs` | обход в ширину | идти глубоко по одной ветке |
| query | `--seed X` | совпадения по ключевым словам | начать с узла по id, метке или пути файла; повторяемая |
| query | `--context C` | все | идти только по рёбрам с этим контекстом; повторяемая |
| query | `--graph PATH` | `graphify-out/graph.json` | какой граф читать |
| query | `--depth N` | 2 | глубина обхода |
| query | `--no-tests`, `--exclude REGEX`, `--demote-docs` / `--no-doc-demotion` | не установлено | существуют, пояснений нет |
| explain | `"<узел>"`, `--all` | `--all` выкл: показаны 20 самых связных | `--all` выводит все связи |
| path | `"<A>" "<B>"` | нет | кратчайший путь |
| path | `--undirected` | выкл | не учитывать направление рёбер |
| path | `--directed` | вкл | явно включает поиск с учётом направления |
| affected | `"<узел>"` | нет | обратный обход |
| affected | `--depth N` | 2 | глубина обхода |
| affected | `--relation R` | все | только этот тип связи; повторяемая |
| god-nodes | `--top N` | 10 | сколько узлов вывести |
| god-nodes | `--json` | выкл | вывод в JSON |
| cycles | `--max-length N` | 5 (минимум 1) | наибольшая длина цикла |
| cycles | `--top N` | 20 (`0` — ничего не вернёт) | сколько циклов вывести |
| cycles | `--json` | выкл | сырые записи |
| cluster-only | `<путь>`, `--no-viz`, `--no-label`, `--backend`, `--model` | выкл или нет | без HTML, без именования моделью, выбор модели |
| cluster-only | `--graph PATH` | `<путь>/graphify-out/graph.json` | какой граф кластеризовать |
| merge-chunks | `<файлы-чанков>`, `--out ФАЙЛ` | `--out` обязательна | файлы можно задать маской; без годных чанков команда завершается кодом 1 и ничего не пишет |
| merge-semantic | `--cached ФАЙЛ`, `--new ФАЙЛ`, `--out ФАЙЛ` | `--out` обязательна; отсутствующий входной файл считается пустым | слияние двух файлов результатов |
| cache-check | `<файл-список>`, `--root DIR`, `--mode M`, `--deep`, `--prompt-file ПУТЬ` | `--root` — `.`; у `--mode` умолчания нет; `--deep` равна `--mode deep` | `<файл-список>` — файл с одним путём в строке; `--prompt-file` ограничивает попадания записями, созданными тем же файлом задания; текст строки использования при неверных аргументах не установлен |
| export html | `--graph PATH` | `graphify-out/graph.json` | читает ещё `.graphify_labels.json` и `.graphify_analysis.json`; существуют также `--no-viz`, `--no-hulls`, `--labels`, `--report`, `--output`, значения последних трёх не установлены |
| cluster-only | `--max-concurrency` | 4 | параллельное именование |
| cluster-only | `--batch-size` | 100 | сообществ на один вызов именования (для модели с контекстом 8k советуется 40) |
| label | `<путь>`, `--missing-only` | выкл | сохранить уже имеющиеся имена |
| save-result | `--question TEXT`, `--answer TEXT`, `--nodes NODE`, `--outcome`, `--correction TEXT` | нет | `--outcome` принимает `useful`, `dead_end` или `corrected` |
| save-result | `--type T` | `query` | тип запроса: `query`, `path_query` или `explain` |
| save-result, reflect | `--memory-dir DIR` | `graphify-out/memory` | папка рабочей памяти |
| reflect | `--out FILE` | `graphify-out/reflections/LESSONS.md` | куда писать сводку |
| reflect | `--graph PATH` | нет | граф для группировки по сообществам и отбрасывания устаревших узлов |
| reflect | `--analysis PATH`, `--labels PATH` | ищутся рядом с `--graph` | `.graphify_analysis.json` и `.graphify_labels.json` |
| reflect | `--half-life-days N` | 30 | период затухания |
| reflect | `--min-corroboration N` | 2 | минимум подтверждающих записей |
| export html | `--node-limit N` | 5000 | лимит узлов; выше него заявлен сводный вид, его содержание не установлено |
| export neo4j, falkordb | `--push URI` | не отправлять (вывод в Cypher) | отправить в базу |
| global add | `<graph.json> --as TAG` | нет | добавить граф в глобальный |
| merge-graphs | `a.json b.json ...` | нет | два и больше файлов графов |
| merge-graphs | `--out PATH` | `graphify-out/merged-graph.json` | куда писать слитый граф |
| merge-graphs | `--previous PATH` | нет | взять номера сообществ из прежнего слитого графа, чтобы следующий `cluster-only` переиспользовал имена |
| tree | `--graph PATH` | `graphify-out/graph.json` | какой граф читать |
| tree | `--output HTML` | `graphify-out/GRAPH_TREE.html` | куда писать страницу |
| tree | `--root PATH` | не установлено | корень файловой иерархии дерева |
| tree | `--max-children N`, `--top-k-edges N`, `--label NAME` | 200, 12, нет | детей на узел, исходящих рёбер символа в панели, подпись проекта в шапке |
| section | `"X"` или `"файл.md#X"`, `--max-chars N`, `--graph PATH` | `--max-chars` 8000 | раздел Markdown |
| diagnose multigraph | `--graph PATH`, `--json`, `--max-examples N`, `--directed`, `--undirected`, `--extract-path PATH` | `--max-examples` 5; направление — по флагу `directed` в JSON | `--graph` принимает и файл результата разбора; что даёт `--extract-path`, не установлено |
| provider add | `--base-url`, `--default-model`, `--env-key` (все обязательны), `--pricing-input`, `--pricing-output` | нет | регистрирует точку доступа, совместимую с OpenAI |
| callers | `NAME [--depth N]` | `--depth` 1 | вызовы символа; `--depth` больше 1 показывает и вызывающих вызывающих, с отступом на каждый шаг |
| add | `<url>`, `--author "Имя"`, `--contributor "Имя"`, `--dir ПУТЬ` | `--dir` — `./raw` | автор материала, кто добавил его в корпус, папка для сохранённой страницы |

Что не установлено: опции команд `def`, `callees`, `chain`, `importers`, `tests`, `outline`, кроме `--graph`; нужны ли учётные данные командам `add` и `clone`; в какие файлы пишут `label`, `check-update` и выгрузки, не перечисленные в [export.md](export.md).

## Общее для команд

- Команды запросов принимают `--graph PATH`; форма `--graph=PATH` поддерживается в большинстве команд с версий 0.9.128 и 0.9.129.
- Коды выхода `query`, `path`, `explain` и `affected`: 0 — ответ получен, 3 — имя неоднозначно, 4 — подходящего узла нет. При коде 3 Graphify перечисляет кандидатов с путём файла и id узла и предлагает повторить запрос с `<путь>::символ` или с полным id.
- Приоритет: флаг командной строки сильнее переменной окружения, переменная сильнее встроенного умолчания.
- Папка результата: `graphify-out`; её имя меняет переменная `GRAPHIFY_OUT`.
- Запускай команды из корня проекта или передавай путь явно: иначе команда отвечает `path not found`.

## Версии

| Что | С какой версии |
|---|---|
| `cache-check`, `merge-chunks`, `merge-semantic` | 0.8.13 |
| проверка чанков внутри `merge-chunks` | 0.9.18 |
| `cycles`, переменная `GRAPHIFY_CLAUDE_CLI_ARGS` | 0.9.123 |
| `def`, `callers`, `callees`, `chain`, `importers`, `tests`, `outline` | 0.9.127 |
| форма `--graph=PATH` в `query`, `path`, `explain`, `cluster-only`, `tree`, `export` и других | 0.9.128 и 0.9.129 |
| `tests` отказывает при неоднозначном имени, как `callers` | 0.9.129 |
| `affected`, `god-nodes`, `cycles` отвергают флаг без значения; опция `--no-hulls` у выгрузок | 0.9.131 |
| путь разбора документов субагентами сессии целиком (блоки Python записаны по вызовам этого выпуска; с какой версии вызовы существуют, не установлено) | 0.9.131 |

- Переименований и удалений команд и опций в доступных скиллу сведениях не отмечено. Были ли они до 0.9.122, не установлено.
- Файл `.graphifyinclude` больше не поддерживается: Graphify предупреждает, правила переносятся в `.graphifyignore` как шаблоны с `!`. С какой версии, не установлено.
- Если пользователь просит команду новее установленной версии, предложи обновление и действуй по ответу ([install.md](install.md)); без согласия работай командами, которые есть в установленной версии.

## Файлы настроек

- `.graphifyignore` — правила пропуска путей; шаблон с `!` возвращает путь в разбор. Место файла в доступных скиллу сведениях не названо: не установлено.
- `.graphifyrc` — настройки проекта: `language.EXT=...` (сопоставление расширения языку, например чтобы `.pyi` разбирался как Python), `query_budget`, `query_depth` (1–6), `demote_docs`, `viz_node_limit`. Место файла не установлено.
- Файла настроек для ключей API нет: ключи берутся только из переменных окружения ([backends.md](backends.md)).
- После правки правил пропуска один раз запусти `graphify extract . --code-only --force`, иначе результат остаётся прежним. Для графа, построенного с разбором документов моделью, `--code-only` не добавляй: порядок — в [update-graph.md](update-graph.md), раздел «Выбор команды».

## Общие переменные окружения

| Переменная | Что делает |
|---|---|
| `GRAPHIFY_OUT` | имя папки результата, по умолчанию `graphify-out` |
| `GRAPHIFY_FORCE=1` | то же, что `--force` у `extract` |
| `GRAPHIFY_NO_BACKUP` | отключает резервную копию прежних файлов перед перезаписью |
| `GRAPHIFY_MAX_GRAPH_BYTES` | предел размера загружаемого `graph.json`, по умолчанию 512 MiB |
| `GRAPHIFY_VIZ_NODE_LIMIT` | предел узлов в `graph.html`, по умолчанию 5000; `0` отключает HTML |
| `GRAPHIFY_API_TIMEOUT` | секунд на запрос к модели, по умолчанию 600 |
| `GRAPHIFY_BACKEND` | выбор бэкенда модели; `none`, `off`, `disabled` отключают модель |

Переменные моделей и провайдеров — в [backends.md](backends.md).
