# Модели для разбора документов и именования сообществ

## Назначение

Справочник по бэкендам моделей Graphify: когда модель нужна, как выбирается бэкенд, какие переменные окружения и модели по умолчанию у каждого, как зарегистрировать свой провайдер и какие данные уходят провайдеру. Читается точечно.

## Когда модель нужна

- Не нужна: `extract --code-only`, `update`, `watch`, `cluster-only --no-label` и все команды запросов, кроме `graphify prs --triage`. Код разбирается локально, сеть и ключ не нужны.
- Нужна: `extract` без `--code-only` — файлы без кода (Markdown, текст, PDF, файлы Office, картинки, расшифровки) уходят модели после правил пропуска и фильтра секретных файлов; код остаётся локально. Нужна также `label` и `cluster-only` без `--no-label`: модель называет сообщества.
- Модель бэкенда — внешний сервис, данные пользователя уходят провайдеру. Поэтому её включают только по просьбе пользователя и только с бэкендом, ключ которого пользователь задал сам.
- Документы, PDF и картинки можно разобрать и без бэкенда: их читают субагенты текущей сессии Claude Code, ключ не нужен. Процедура — [subagent-extraction.md](subagent-extraction.md). На этом пути `label` и `cluster-only` без `--no-label` не запускаются: имена сообществ даёт агент, а команды без заданного бэкенда откатываются на `claude -p`. Видео и аудио этим путём не разбираются.

## Правила выбора

- ЕСЛИ у пользователя нет ключа провайдера или он не хочет отдавать файлы провайдеру, а нужны документы, PDF или картинки → путь без бэкенда: [subagent-extraction.md](subagent-extraction.md).
- ЕСЛИ пользователь просит разобрать документы, PDF, картинки или видео бэкендом провайдера → назови ему провайдера, которого собираешься использовать, и что именно уйдёт ему (файлы без кода); работай после его согласия.
- ВСЕГДА передавай бэкенд явно: `--backend NAME` или `GRAPHIFY_BACKEND=NAME`. Без явного выбора побеждает первый подходящий по порядку: Gemini, Kimi, Claude, OpenAI, DeepSeek, Azure (нужен ещё адрес), Bedrock (нужен `AWS_PROFILE` или `AWS_REGION`), Ollama (только если задан `OLLAMA_BASE_URL` или `OLLAMA_HOST`), затем свои провайдеры. Если в окружении лежит несколько ключей, документы уйдут не тому провайдеру, которого ждёт пользователь.
- Ключи читай только из переменных окружения, которые задал пользователь. Не проси прислать ключ в чат, не записывай его в файлы и в командную строку.
- Модель выбирается так: `--model`, затем переменная модели бэкенда, затем умолчание бэкенда.
- Для локального слабого железа: `--max-concurrency 1`, меньший `--token-budget`, переменная `GRAPHIFY_OLLAMA_NUM_CTX` с учётом памяти модели.

## Встроенные бэкенды

| Бэкенд | Ключ | Модель по умолчанию | Переменная модели | Заметки |
|---|---|---|---|---|
| `claude` | `ANTHROPIC_API_KEY` | `claude-sonnet-4-6` | `ANTHROPIC_MODEL` | |
| `gemini` | `GEMINI_API_KEY` или `GOOGLE_API_KEY` | `gemini-3-flash-preview` | `GRAPHIFY_GEMINI_MODEL` | |
| `openai` | `OPENAI_API_KEY` | `gpt-4.1-mini` | `GRAPHIFY_OPENAI_MODEL` или `OPENAI_MODEL` | |
| `kimi` | `MOONSHOT_API_KEY` | `kimi-k2.6` | только `--model` | запросы идут на серверы Moonshot AI в Китае |
| `deepseek` | `DEEPSEEK_API_KEY` | `deepseek-v4-flash` | `GRAPHIFY_DEEPSEEK_MODEL` | при пустом выводе задай `GRAPHIFY_DISABLE_THINKING=1` |
| `azure` | `AZURE_OPENAI_API_KEY` и `AZURE_OPENAI_ENDPOINT` | `AZURE_OPENAI_DEPLOYMENT`, иначе `gpt-4o` | `GRAPHIFY_AZURE_MODEL` | `AZURE_OPENAI_API_VERSION` по умолчанию `2024-12-01-preview`; нужен extra `openai` |
| `bedrock` | обычная цепочка учётных данных AWS | `anthropic.claude-3-5-sonnet-20241022-v2:0` | `GRAPHIFY_BEDROCK_MODEL` | регион — `AWS_REGION` |
| `ollama` | не нужен (`OLLAMA_API_KEY` необязателен) | `qwen2.5-coder:7b` | `OLLAMA_MODEL` | полностью локально; нужен extra `ollama`; адрес `OLLAMA_HOST`, по умолчанию `http://localhost:11434/v1` |
| `claude-cli` | не нужен: работает через Claude Code, в который выполнен вход | не установлено | `GRAPHIFY_CLAUDE_CLI_MODEL` | `extract` сам его не выбирает — передай `--backend claude-cli`; `label` и `cluster-only` без заданного бэкенда при наличии `claude` в PATH откатываются на `claude -p`, `GRAPHIFY_BACKEND=none` это отключает; переменная `GRAPHIFY_CLAUDE_CLI_ARGS` есть с 0.9.123, что она задаёт, не установлено |

Бэкенды `claude`, `gemini`, `openai`, `bedrock` и `ollama` включаются extras `anthropic`, `gemini`, `openai`, `bedrock` и `ollama` соответственно (у `claude` extra называется `anthropic`), для `azure` ставится extra `openai`; установка extras — в [install.md](install.md).

## Остальные переменные

| Переменная | Что делает |
|---|---|
| `ANTHROPIC_BASE_URL`, `GEMINI_BASE_URL`, `OPENAI_BASE_URL`, `KIMI_BASE_URL`, `OLLAMA_BASE_URL` | подменяют базовый адрес провайдера |
| `GRAPHIFY_API_TIMEOUT` | секунд на запрос, по умолчанию 600; для больших документов на Ollama увеличь |
| `GRAPHIFY_MAX_RETRIES` | число повторов запроса |
| `GRAPHIFY_MAX_OUTPUT_TOKENS` | предел вывода |
| `GRAPHIFY_LLM_TEMPERATURE` | температура |
| `GRAPHIFY_DISABLE_THINKING=1` | отключает режим рассуждения, лечит пустой вывод DeepSeek |
| `GRAPHIFY_OLLAMA_NUM_CTX`, `GRAPHIFY_OLLAMA_KEEP_ALIVE` (по умолчанию 30m), `GRAPHIFY_OLLAMA_PARALLEL` | настройки Ollama |
| `GRAPHIFY_TRIAGE_BACKEND`, `GRAPHIFY_TRIAGE_MODEL` | бэкенд и модель для `graphify prs --triage` |

## Свой провайдер

Подходит любая точка доступа, совместимая с OpenAI.

1. Зарегистрируй: `graphify provider add NAME --base-url URL --default-model M --env-key VAR`. Все три опции обязательны; цены задают `--pricing-input` и `--pricing-output`.
2. Выбери: `--backend NAME`.
3. Проверка: `graphify provider list`, подробности — `graphify provider show NAME`, удаление — `graphify provider remove NAME`.

Провайдеры записываются в `~/.graphify/providers.json` — файл в домашнем каталоге пользователя, вне проекта. Сам ключ нигде не хранится: Graphify читает его из переменной с именем из `--env-key`. Файл `.graphify/providers.json` внутри репозитория игнорируется, пока не задана `GRAPHIFY_ALLOW_LOCAL_PROVIDERS=1`; задавай её только по просьбе пользователя и для репозитория, которому он доверяет: такой файл меняет адрес, куда уходят данные.
