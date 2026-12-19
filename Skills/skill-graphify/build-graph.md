# Построение графа

## Назначение

Процедура первого построения графа знаний по папке проекта: по умолчанию только по коду и без модели, затем по запросу пользователя — с разбором документов моделью (субагентами текущей сессии или бэкендом провайдера), по URL страницы, по репозиторию и с данными PostgreSQL и Cargo.

## Что получается

`extract` пишет в папку `graphify-out/` внутри пути сканирования: `graphify extract .` — в `graphify-out/` корня проекта, `graphify extract ./docs` — в `docs/graphify-out/`. Опция `--out DIR` меняет место на `<DIR>/graphify-out/`; имя папки меняет `GRAPHIFY_OUT`. Дальше `graphify-out/` — папка результата, лежащая внутри пути сканирования:

- `graph.json` — сам граф; хранит `schema_version` и `graphify_version`.
- `graph.html` — интерактивная визуализация.
- `GRAPH_REPORT.md` — отчёт по графу.
- `manifest.json` — манифест сборки.
- `cache/` — кэш разбора.
- `cost.json` — стоимость сборки. Пишется, только когда `extract` обращался к модели бэкенда и израсходовал токены: после `extract --code-only` его нет.

Служебные скрытые файлы, которые Graphify читает в следующих командах:

- `.graphify_analysis.json` — сообщества, связность и главные узлы; его читает `export html`.
- `.graphify_build.json` — параметры сборки (например, `code_only`, шаблоны `--exclude`), чтобы `update`, `watch` и git-хуки пересобирали граф в том же охвате.
- `.graphify_partition_cache.json` — кэш разбиения на сообщества.
- `.graphify_root` — абсолютный путь папки сканирования.

Путь через субагентов сессии ([subagent-extraction.md](subagent-extraction.md)) пишет `graph.json`, `graph.html` и `GRAPH_REPORT.md`, а `manifest.json` и `cost.json` не пишет.

Связи в графе помечены как `EXTRACTED` (извлечена из исходника), `INFERRED` (выведена) и `AMBIGUOUS` (неоднозначна).

## Процедура: граф по коду

1. Проверь установку и версию, если в этом разговоре этого не делалось ([install.md](install.md)).
2. Определи корень проекта и перейди в него: команды запросов потом ищут `graphify-out/graph.json` относительно текущей папки.
3. ЕСЛИ `graphify-out/graph.json` уже есть → граф построен: для актуализации открой [update-graph.md](update-graph.md), для вопросов — [query-graph.md](query-graph.md).
4. Выполни `graphify extract . --code-only`. Код разбирается локально, без модели, сети и ключа.
5. Выполни `graphify cluster-only . --no-label`. Команда записывает `GRAPH_REPORT.md` и `graph.html`; `--no-label` не даёт модели называть сообщества.
6. Проверь результат: `graphify god-nodes --top 5` и наличие файлов `graphify-out/graph.json`, `graphify-out/GRAPH_REPORT.md`.
7. Сообщи пользователю, что построено и где лежит. ЕСЛИ в папке есть документы, PDF, картинки или видео → скажи, что они пропущены режимом «только код», и предложи разбор моделью одним из двух путей: субагентами текущей сессии, без ключа провайдера ([subagent-extraction.md](subagent-extraction.md)), или бэкендом провайдера с ключом пользователя ([backends.md](backends.md)); видео и аудио — только вторым путём.
8. Предложи пользователю добавить `graphify-out/cache/` в `.gitignore`. Сам `.gitignore` не правь.

Команда `graphify extract .` без `--code-only` — это полная сборка с проходом модели по файлам без кода; без просьбы пользователя её не запускай.

## Процедура: разбор документов моделью

Только по просьбе пользователя. Шаги ниже — путь через бэкенд провайдера.

0. Развилка. ЕСЛИ ключа провайдера у пользователя нет, он не хочет отдавать файлы провайдеру или не назвал путь и выбрал разбор силами сессии → дальше не иди, открой [subagent-extraction.md](subagent-extraction.md): документы, PDF и картинки разберут субагенты текущей сессии. Видео и аудио — только путь через провайдера.
1. Прочитай [backends.md](backends.md): правила выбора бэкенда и согласие пользователя на отправку файлов провайдеру.
2. ЕСЛИ нужен extra формата (`pdf`, `office`, `video`, `google`) или extra выбранного бэкенда (таблица extras) → [install.md](install.md), шаг 6.
3. Выбери путь сканирования. Выполни `graphify extract <папка> --backend NAME`, например `graphify extract ./docs --backend claude`: ключ уже должен лежать в переменной окружения.
   - `extract <папка>` строит отдельный граф в `<папка>/graphify-out/` и не дополняет граф корня проекта: запросы из корня его не увидят. Запрашивай его так: `--graph <папка>/graphify-out/graph.json`.
   - Чтобы вопросы шли по коду и документам вместе, слей два файла: `graphify merge-graphs graphify-out/graph.json <папка>/graphify-out/graph.json --out ПУТЬ` (путь согласуй с пользователем) и запрашивай `--graph ПУТЬ`.
   - Один граф корня с документами — `graphify extract . --backend NAME` без `--code-only`: провайдеру уйдут все файлы без кода во всём проекте; назови это пользователю при согласии.
   - Как `--out .` ведёт себя при уже существующем графе, не установлено: не используй.
4. Опции: `--model M`, `--mode deep` (больше выведенных связей INFERRED), `--token-budget N` (по умолчанию 60000 токенов на фрагмент), `--max-concurrency N` (по умолчанию 4; для локальных моделей 1), `--api-timeout S` (по умолчанию 600).
5. Для названий сообществ моделью выполни `graphify cluster-only . --backend NAME` вместо `--no-label`; бэкенд — тот, что выбрал пользователь.
6. Стоимость сборки печатается и пишется в `graphify-out/cost.json`: назови её пользователю.

Разбор файлов Google Workspace — `--google-workspace` (ярлыки `.gdoc`, `.gsheet`, `.gslides`); нужна авторизованная утилита `gws` и extra `google`.

## Процедура: другие источники

- Страница по адресу: `graphify add <url>` сохраняет страницу в `./raw` и обновляет граф. Другую папку задаёт `--dir <path>`; `--author "Имя"` помечает автора материала, `--contributor "Имя"` — того, кто добавил его в корпус. Нужна ли авторизация, не установлено.
- Репозиторий GitHub по адресу: `graphify clone <github-url>` только клонирует репозиторий и печатает путь к клону, граф не строит. По умолчанию клон ложится в `~/.graphify/repos/<owner>/<repo>` — в домашний каталог, вне проекта: скажи об этом пользователю до запуска. Другое место — `--out <dir>`, другая ветка — `--branch <branch>` (по умолчанию ветка репозитория по умолчанию). Граф по клону — `graphify extract <путь клона> --code-only`, затем `graphify cluster-only <путь клона> --no-label`; результат ляжет в `graphify-out/` внутри клона. Нужна ли авторизация для закрытого репозитория, не установлено.
- Живая база PostgreSQL: `graphify extract . --postgres DSN` добавляет таблицы, представления, функции и внешние ключи. Нужен extra `postgres`. DSN содержит пароль: не проси его в чат. Попроси пользователя самому задать DSN в переменной окружения и передай её значение оболочкой: `graphify extract . --postgres "$ИМЯ_ПЕРЕМЕННОЙ"`. Не записывай DSN в файлы проекта, не печатай его и не повторяй в ответе. Читает ли Graphify пароль отдельной переменной, не установлено.
- Зависимости крейтов Rust: `graphify extract . --cargo` добавляет их из `Cargo.toml`.
- Граф в общий глобальный граф: `--global --as TAG` — см. [many-repos.md](many-repos.md).

Каждую из этих команд запускай только по просьбе пользователя с готовым адресом или DSN.

## Что попадает в граф

Типы входа:

- Код: около 40 языков через tree-sitter (Python, JavaScript, TypeScript, Go, Rust, Java, C, C++, Ruby, C#, Kotlin, Scala, PHP, Swift, Lua, Zig, Elixir, Julia, Groovy, PowerShell, Fortran, Verilog, Bash, Vue, Svelte, Astro, JSX, TSX и другие). Часть языков требует extra ([install.md](install.md), шаг 6). Полный перечень расширений для установленной версии скиллу не известен.
- Файлы данных и настроек тоже считаются кодом (в 0.9.131): `.json`, `.yaml`, `.yml`, `.tf`, `.tfvars`, `.hcl`, а также `.css`, `.sql`, `.sh` и проектные файлы .NET (`.sln`, `.csproj` и другие). Поэтому `extract --code-only` берёт в граф, например, `.claude/settings.json`; лишнее убирается правилами пропуска ниже.
- Документы: `.md`, `.mdx`, `.qmd`, `.txt`, `.rst`, `.html`, `.skill`, `.j2`, `.jinja`, `.jinja2`; содержательный разбор — моделью.
- Статьи: `.pdf` (extra `pdf`). Office: `.docx`, `.xlsx` (extra `office`). Картинки: `.png`, `.jpg`, `.jpeg`, `.gif`, `.webp`, `.svg` (бэкенд, умеющий читать картинки, или субагент сессии). Аудио и видео: `.mp4`, `.mov`, `.mkv`, `.webm`, `.avi`, `.m4v`, `.mp3`, `.wav`, `.m4a`, `.ogg` (extra `video`).

Что пропускается:

- Папки: `node_modules`, `venv`, `.venv`, `__pycache__`, `site-packages`, `.git`, `dist`, `build`, `target`, `.next`, `.nuxt`, `.cache`, `.idea`, `.terraform`, `graphify-out` и другие; файлы блокировок (`package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `Cargo.lock`, `poetry.lock`, `Gemfile.lock`, `composer.lock`, `go.sum`).
- Секретные файлы: `.env`, `.envrc`, `.pem`, `.key`, `.p12`, `.pfx`, `.crt`, `id_rsa`, `.netrc`, `.npmrc`, `.pypirc`, `.git-credentials`. Шаблоны вроде `.env.example` остаются. Нужный файл, отмеченный как секретный, переименуй (например, `config.env.example`) или перенеси содержимое в несекретный файл.
- Не поддерживаются: расширения Oracle PL/SQL (`.pls`, `.pks`, `.pkb`, `.pck`), GDScript (`.gd`), сцены Godot (`.tscn`), Redscript (`.reds`); `.pyi` и `.pyw` пропускаются, если не сопоставлены с Python в `.graphifyrc`; файлы с неперечисленным расширением и без шебанга.
- Символьные ссылки на каталоги не разворачиваются: запускай `extract` из папки с настоящими файлами. Символьная ссылка на файл индексируется, если цель внутри проекта.

Порядок правил пропуска: встроенные пропуски, затем `.gitignore` и `.git/info/exclude`, затем `.graphifyignore`, затем `--exclude`, затем фильтр секретных файлов. Опции пропуска:

- `--exclude PATTERN` — повторяемая, привязана к корню.
- `--no-gitignore` — не учитывать `.gitignore` и `.git/info/exclude`; `.graphifyignore` действует.
- Нужный путь, пропущенный правилами, возвращается шаблоном с `!` в `.graphifyignore`; файл `.graphifyinclude` больше не работает.
- После любой правки правил пропуска один раз выполни `graphify extract . --code-only --force`.

Лимиты:

- Файлы Office: 50 MiB на диске и 512 MiB в распакованном виде; не настраивается.
- `graph.json` при загрузке: 512 MiB; меняется `GRAPHIFY_MAX_GRAPH_BYTES`.
- `graph.html`: 5000 узлов; выше — граф и отчёт всё равно пишутся, запросы работают ([export.md](export.md)).
- Предела размера одного файла кода или документа в доступных скиллу сведениях нет.

Остальные опции `extract` — `--max-workers N`, `--out DIR`, `--no-cluster`, `--force` — в [commands.md](commands.md).

## Ошибки

- `path not found` — запусти из корня проекта или передай верный путь.
- Команда вернула другую ошибку или результат не тот — [troubleshooting.md](troubleshooting.md).

## Пример

**Вход:** «Построй граф проекта».

**Ход:** проверка `graphify --version` прошла; в корне проекта нет `graphify-out/`. Агент выполнил `graphify extract . --code-only`, затем `graphify cluster-only . --no-label`, проверил `graphify god-nodes --top 5`, сообщил про папку `graphify-out/` и что `docs/*.md` пропущены, предложил добавить `graphify-out/cache/` в `.gitignore`.
