# Ошибки Graphify

## Назначение

Справочник ошибок установки и запуска Graphify и их исправлений. Читается точечно: найди строку по тексту ошибки или симптому.

## Установка

| Симптом | Исправление |
|---|---|
| `uv tool install graphify`: «no solution found when resolving dependencies» | В имени две y: `uv tool install graphifyy` |
| pip или pipx: «could not find a version that satisfies the requirement graphify» | Имя пакета `graphifyy`. Новую установку делай по [install.md](install.md) через `uv tool install graphifyy` после согласия пользователя; `pipx install graphifyy` или `pip install graphifyy` — только если пользователь сам ставит этим способом |
| `zsh: command not found: uv` | Выполни установку `uv` для своей системы из [install.md](install.md), шаг 3 (на macOS без `brew` — скрипт `curl`, как для Linux). Затем новый вызов оболочки и `uv --version`. Если `uv` по-прежнему не найден, добавь каталог установки в PATH; в сведениях скилла этот каталог не назван, возьми его из вывода установщика или сообщи пользователю |
| PowerShell: «uv : The term 'uv' is not recognized» | Выполни установщик для PowerShell из [install.md](install.md), открой терминал заново, проверь `uv --version`; если после этого не находится `graphify`, выполни `uv tool update-shell` и открой новый терминал |
| `bash: uv: command not found` или `sh: uv: not found` | Выполни установку `uv` для Linux из [install.md](install.md), шаг 3, затем `source "$HOME/.local/bin/env"` |
| При установке `uv`: «syntax error near unexpected token `<'» | Используй команду `curl` с ключом `-L`. Если видишь «HTTP/2: No such file or directory» или «location:: command not found», убери `-i`, `--include` или `include` из `~/.curlrc` |
| «error: Microsoft Visual C++ 14.0 or greater is required» (чаще всего Windows на ARM с Python 3.11) | `uv tool install --python 3.12 graphifyy`; на 32-битном Python перейди на 64-битный; помогает и установка Microsoft C++ Build Tools |
| Команда `graphify` не найдена после установки | Для uv: `uv tool update-shell` и новый терминал; для pipx: `pipx ensurepath`; убедись, что пакет называется `graphifyy`. Приложению с графическим интерфейсом нужен абсолютный путь к исполняемому файлу |

## Установка не через uv

Скилл ставит Graphify только через uv. Если пакет уже стоит иначе, вот что известно:

- pip: `pip install graphifyy`; обновление — `pip install -U graphifyy`; удаление — `pip uninstall graphifyy`; PATH может потребовать настройки.
- pipx: `pipx install graphifyy`; команда обновления не установлена; удаление — `pipx uninstall graphifyy`; PATH — `pipx ensurepath`.
- Виртуальное окружение: `python3 -m venv .venv`, затем `.venv/bin/python -m pip install graphifyy` (в Windows интерпретатор `.venv\Scripts\python.exe`); команда `graphify` живёт в этом окружении, вне его её нет.

## Запуск и сборка

| Симптом | Исправление |
|---|---|
| «graph.json does not exist» или `error: graph file not found` | В корне проекта: `graphify extract . --code-only`; либо передай `--graph /абсолютный/путь/graph.json` |
| `path not found` | Запусти из корня проекта или передай верный путь |
| Ответ отражает старый код | `graphify update .` и повтори запрос; документы — через `extract` с бэкендом ([update-graph.md](update-graph.md)) |
| Предупреждение: обновление не запишет меньший граф | Убедись, что удаление намеренное, затем `graphify update . --force` ([update-graph.md](update-graph.md)) |
| `path` не находит путь | Проверь имена узлов и версию графа; по умолчанию путь учитывает направление, для общей связности добавь `--undirected` |
| `watchdog not installed` | Поставь extra `watch` ([install.md](install.md)) |
| Результат не изменился после правки правил пропуска | Один раз `graphify extract . --code-only --force` |
| Нужный файл помечен как секретный | Переименуй (например, `config.env.example`) или перенеси содержимое в несекретный файл |
| Символьные ссылки на каталоги не разобраны | Запусти `graphify extract` из папки с настоящими файлами; ссылка на файл индексируется, если цель внутри проекта, цели вне проекта пропускаются |
| Команды `graphify prs` не работают | Проверь, что `gh` установлена и авторизована; для `--triage` нужен настроенный бэкенд |

## Модели

| Симптом | Исправление |
|---|---|
| Запустился не тот бэкенд | Передай `--backend NAME` явно ([backends.md](backends.md)) |
| Локальная модель работает медленно или не хватает памяти | Уменьши `--token-budget` и `--max-concurrency`; подбери `GRAPHIFY_OLLAMA_NUM_CTX` по памяти модели |
| Ollama обрывается по времени на больших документах | Увеличь `GRAPHIFY_API_TIMEOUT` или уменьши `--max-concurrency` |
| Пустой вывод DeepSeek | `GRAPHIFY_DISABLE_THINKING=1` |
| Свой провайдер не найден | `graphify provider list`; файл провайдеров внутри проекта работает только с `GRAPHIFY_ALLOW_LOCAL_PROVIDERS=1` ([backends.md](backends.md)) |

## Без исправлений

Для случаев с pip на macOS и Windows, кавычками в PowerShell и PATH в git-хуках готовых исправлений в сведениях скилла нет, кроме приведённых выше. Если ни одна строка не подошла, сообщи пользователю текст ошибки и что именно выполнялось, и не гадай.
