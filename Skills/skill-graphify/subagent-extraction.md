# Разбор документов субагентами текущей сессии

## Назначение

Процедура построения графа, в котором документы, PDF и картинки разбирает модель текущей сессии Claude Code через субагентов, без ключа провайдера и без бэкенда. Субагенты читают файлы и пишут связи в формате Graphify, команда Graphify собирает чанки, блоки Python собирают из них граф вместе с разбором кода. Только по просьбе пользователя.

## Когда путь применяется

- Пользователь просит разобрать документы, PDF или картинки в граф, и ключа провайдера у него нет, либо он не хочет отдавать файлы провайдеру, либо выбрал этот путь в ответ на вопрос о пути ([SKILL.md](SKILL.md), принцип 3).
- Файлы читает модель субагента: по умолчанию та же, что у сессии, а если в окружении задана переменная `CLAUDE_CODE_SUBAGENT_MODEL` — модель из неё. Данные остаются в сессии Claude Code, расходуются токены сессии. Скажи это пользователю до запуска субагентов.
- Видео и аудио путь не транскрибирует: способ транскрипции не установлен. Такие файлы в чанки не попадают; скажи об этом пользователю и предложи путь через провайдера ([backends.md](backends.md)). Готовые текстовые расшифровки идут как обычные документы.
- Родной скилл Graphify ставить не нужно. Команды `graphify install` и `graphify claude install` не выполняй: первая пишет в `~/.claude/` вне проекта, вторая — хуки в `.claude/settings.json` и раздел в `CLAUDE.md`.
- Команды `label` и `cluster-only` без `--no-label` на этом пути не запускай: без заданного бэкенда они откатываются на `claude -p`, а имена сообществ даёт сам агент (шаг 11).

## Сведения о версии

- Блоки Python записаны по вызовам библиотеки выпуска 0.9.131. С какой версии эти вызовы существуют, не установлено, поэтому путь требует 0.9.131 или новее.
- Команда `graphify merge-chunks` есть с 0.8.13; проверка чанков при слиянии — с 0.9.18.
- Блоки записаны для оболочки bash. Запуск в Windows PowerShell не установлен.

## Как запускать блоки

Все блоки Python запускай так, из подоболочки: текущая папка сеанса не меняется, пути в блоках относительны папки сканирования.

```bash
(cd "<папка сканирования>" && "$(cat graphify-out/.graphify_python)" - <<'PYEOF'
<текст блока>
PYEOF
)
```

Команды `graphify ...` запускай так же: `(cd "<папка сканирования>" && graphify ...)`. Блоки не правь, кроме значений, которые процедура называет прямо (папка сканирования, `DIRECTED`, `LABELS`, `REJECTED`, `RETRY`). Значение `DIRECTED` в шагах 10 и 11 одно и то же.

## Шаги

### Шаг 1. Проверить условия

1. ЕСЛИ проверка установки в этом разговоре не выполнялась → [install.md](install.md), шаг 1.
2. ЕСЛИ версия ниже 0.9.131 → предложи обновление ([install.md](install.md), шаг 5). Отказ → путь недоступен: скажи пользователю и предложи путь через провайдера ([backends.md](backends.md)).
3. ЕСЛИ пользователь просит разобрать PDF и extra `pdf` не стоит, либо нужны файлы Office и нет extra `office` → предложи extra ([install.md](install.md), шаг 6).
4. Определи папку сканирования: папка, которую назвал пользователь; корень проекта, если нужен один граф кода и документов. ЕСЛИ выбрана папка внутри проекта → граф ляжет в её `graphify-out/`, отдельно от графа корня.
5. ЕСЛИ в `<папка>/graphify-out/graph.json` уже есть граф → новая сборка перезапишет его графом, где есть и код, и документы: скажи пользователю.

### Шаг 2. Найти интерпретатор Python с `graphify`

Блоки Python запускаются интерпретатором, из которого импортируется `graphify`. Блок ищет его по порядку: интерпретатор из первой строки исполняемого файла `graphify` (если в строке нет посторонних символов), затем `python3`. Принят первый, из которого проходит `import graphify`. Интерпретатор установленного Graphify стоит первым, чтобы блоки Python и команды `graphify` работали на одной версии пакета; пакет блок не ставит. Путь интерпретатора пишется в `graphify-out/.graphify_python`, папка сканирования — в `graphify-out/.graphify_root`.

```bash
(
cd "<папка сканирования>" || exit 1
mkdir -p graphify-out
PYTHON=""
GRAPHIFY_BIN=$(command -v graphify)
if [ -n "$GRAPHIFY_BIN" ]; then
  SHEBANG=$(head -n 1 "$GRAPHIFY_BIN" | sed 's/^#!//')
  case "$SHEBANG" in
    *[!a-zA-Z0-9/_.@-]*) ;;
    *) "$SHEBANG" -c "import graphify" 2>/dev/null && PYTHON="$SHEBANG" ;;
  esac
fi
if [ -z "$PYTHON" ] && python3 -c "import graphify" 2>/dev/null; then
  PYTHON=python3
fi
if [ -z "$PYTHON" ]; then
  echo "import graphify failed in every interpreter"
  exit 1
fi
"$PYTHON" -c "import sys; open('graphify-out/.graphify_python', 'w').write(sys.executable)"
"$PYTHON" -c "import os; open('graphify-out/.graphify_root', 'w', encoding='utf-8').write(os.getcwd())"
echo "interpreter: $PYTHON"
)
```

ЕСЛИ блок напечатал `import graphify failed in every interpreter` → пакет не ставь сам: Graphify поставлен не так, как рассчитан блок, или не поставлен. Перейди в [install.md](install.md) (проверка и установка по согласию пользователя) и повтори блок.

### Шаг 3. Отобрать файлы

Блок `detect` сканирует папку с учётом встроенных пропусков, `.gitignore`, `.graphifyignore` и фильтра секретных файлов и пишет результат в `graphify-out/.graphify_detect.json`.

```python
import json
from pathlib import Path
from graphify.paths import out_path
from graphify.watch import _read_build_excludes, _read_build_gitignore
from graphify.detect import detect

root = Path('graphify-out/.graphify_root').read_text(encoding='utf-8-sig').strip()
result = detect(
    Path(root),
    extra_excludes=_read_build_excludes(out_path()),
    gitignore=_read_build_gitignore(out_path()),
)
Path('graphify-out/.graphify_detect.json').write_text(json.dumps(result, ensure_ascii=False), encoding='utf-8')
print(f"Detected {result['total_files']} files")
```

Сводка результата:

```python
import json
from pathlib import Path

det = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8'))
for category, items in det['files'].items():
    print(category, len(items))
print('total_words', det['total_words'])
print('warning', det.get('warning'))
print('skipped_sensitive', det.get('skipped_sensitive'))
```

Что делать со сводкой:

- В `files` ключи: `code`, `document`, `paper`, `image`, `video`. Субагентам идут только `document`, `paper` и `image`; код разбирается без модели (шаг 4); `video` путь не берёт.
- Файлы Office и Google Workspace `detect` отдаёт как созданные им Markdown-копии. Как с ними поступает родной скилл, не установлено: раздавай то, что вернул `detect`.
- ЕСЛИ всего файлов 0 → остановись и скажи пользователю.
- ЕСЛИ `document`, `paper` и `image` пусты → разбирать субагентам нечего: путь не нужен, граф по коду строится по [build-graph.md](build-graph.md). Скажи пользователю.
- ЕСЛИ `warning` не пуст, файлов больше 500 или слов больше 2 000 000 → покажи пользователю предупреждение и предложи выбрать подпапку; без его решения не продолжай.
- ЕСЛИ `skipped_sensitive` не пуст → назови пользователю пропущенные файлы. Нужный файл возвращается переименованием ([build-graph.md](build-graph.md), раздел «Что попадает в граф»).
- ЕСЛИ есть `video` → скажи, что они пропущены (раздел «Когда путь применяется»).

### Шаг 4. Разобрать код без модели

Блок берёт файлы кода из `detect`, разбирает их `extract` и пишет `graphify-out/.graphify_ast.json`. Оба аргумента `cache_root` и `root` нужны: без `root` меняются ID узлов кода. Без файлов кода блок пишет пустой результат.

```python
import json
from pathlib import Path
from graphify.extract import collect_files, extract

det = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8'))
root = Path('graphify-out/.graphify_root').read_text(encoding='utf-8-sig').strip()
code_files = []
for entry in det.get('files', {}).get('code', []):
    p = Path(entry)
    code_files.extend(collect_files(p) if p.is_dir() else [p])
if code_files:
    result = extract(code_files, cache_root=Path(root), root=Path(root))
    print(f"AST: {len(result['nodes'])} nodes, {len(result['edges'])} edges")
else:
    result = {'nodes': [], 'edges': [], 'input_tokens': 0, 'output_tokens': 0}
    print('No code files - skipping AST extraction')
Path('graphify-out/.graphify_ast.json').write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding='utf-8')
```

### Шаг 5. Разбить документы на чанки

Блок раскладывает файлы `document`, `paper` и `image` по чанкам и пишет `graphify-out/.graphify_chunks.json`: объект, где ключ — номер чанка, значение — список абсолютных путей. Правила разбивки:

- В чанке до 25 файлов и до 6000 строк суммарно; файлы одной папки идут подряд.
- Текстовый файл длиннее 2000 строк — отдельный чанк.
- Каждая картинка и каждый PDF — отдельный чанк: PDF читается постранично и занимает контекст субагента сильнее, чем его число строк.

```python
import json
from pathlib import Path

root = Path('graphify-out/.graphify_root').read_text(encoding='utf-8-sig').strip()
det = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8'))
files = det['files']
docs = sorted(str(Path(root) / p) for p in files.get('document', []) + files.get('paper', []))
images = sorted(str(Path(root) / p) for p in files.get('image', []))

chunks, current, current_lines = [], [], 0


def flush():
    global current, current_lines
    if current:
        chunks.append(current)
    current, current_lines = [], 0


for f in docs:
    if f.lower().endswith('.pdf'):
        flush()
        chunks.append([f])
        continue
    lines = len(Path(f).read_text(encoding='utf-8', errors='replace').splitlines())
    if lines > 2000:
        flush()
        chunks.append([f])
        continue
    if len(current) >= 25 or current_lines + lines > 6000:
        flush()
    current.append(f)
    current_lines += lines
flush()
for f in images:
    chunks.append([f])

Path('graphify-out/.graphify_chunks.json').write_text(
    json.dumps({str(i + 1): c for i, c in enumerate(chunks)}, ensure_ascii=False, indent=2), encoding='utf-8')
print(f'{len(chunks)} chunks for {len(docs)} documents and {len(images)} images')
```

Связь между документами возникает только внутри одного чанка: упоминание сущности из файла другого чанка становится отдельным узлом упоминающего файла ([extraction-format.md](extraction-format.md), раздел «Правило ID узла»). Документы разных чанков в графе между собой не связаны.

Скажи пользователю число файлов по категориям и число чанков до запуска, а при нескольких чанках — и это ограничение. ЕСЛИ чанков не больше 20 (одна волна, шаг 6) → запускай субагентов сразу. ЕСЛИ чанков больше 20 → назови число волн, предложи сузить папку и жди решения пользователя: каждая картинка и каждый PDF — отдельный чанк, и расход токенов сессии растёт с числом чанков.

### Шаг 6. Запустить субагентов

0. ЕСЛИ инструмента Agent у тебя нет (сессия внутри субагента на пределе глубины вложенности, субагенты отключены переменной `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` или инструмент исключён) → скажи пользователю, что субагентов запустить нельзя и что чанки придётся читать самой сессии: контекст сессии вырастет. После его согласия разбирай чанки по очереди сам: читай файлы чанка по шагам и правилам шаблона из [extraction-format.md](extraction-format.md) и записывай файл чанка инструментом Write; дальше шаги 7–14 те же. Без согласия остановись.
1. Для каждого чанка возьми шаблон из [extraction-format.md](extraction-format.md), раздел «Шаблон задания субагенту», подставь значения и путь `<папка сканирования>/graphify-out/.graphify_chunk_NN.json` (NN — номер чанка из двух цифр, путь абсолютный). Режим `deep` — только если пользователь просил глубокий разбор.
2. Запускай субагентов типа `general-purpose`. Тип `Explore` не годится: он не пишет файлы, и результат чанка не появится.
3. Все чанки волны запускай одним сообщением: один вызов инструмента Agent на чанк, они идут параллельно. Одновременно по умолчанию работает не меньше 20 субагентов; на лимите вызов отвечает `Concurrent subagent limit reached`. Поэтому в волне не больше 20 чанков; чанков больше — следующая волна после завершения предыдущей. Лимит меняется переменной окружения `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS` (Claude Code от 2.1.217); если пользователь назвал свой лимит, бери его.
4. Модель субагента определяется по порядку: параметр `model` вызова, переменная `CLAUDE_CODE_SUBAGENT_MODEL`, модель сессии. Параметр `model` (псевдонимы `sonnet`, `opus`, `haiku`, `fable`) задавай только по просьбе пользователя.
5. Субагент возвращает основной сессии сводку, а не данные: результат — файл чанка.

### Шаг 7. Проверить чанки

Блок для каждого чанка из `.graphify_chunks.json` проверяет, что файл есть, это JSON и каждый файл списка прочитан целиком: у текстового файла покрытие не меньше числа строк, у PDF и картинки покрытие не ноль. Для PDF число страниц блок не сверяет: шаблон велит субагенту записать ненулевое покрытие, только если он дочитал PDF до последней страницы, иначе 0. У чанка, где что-то не так, блок убирает узлы, рёбра и гиперрёбра непрочитанных файлов, а сами файлы переносит в новые чанки по 10 файлов и печатает их номера.

```python
import json
from pathlib import Path

SKIP = {'.pdf', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'}
chunks_path = Path('graphify-out/.graphify_chunks.json')
chunks = json.loads(chunks_path.read_text(encoding='utf-8'))
retry = []
for num, files in list(chunks.items()):
    if not files:
        continue
    cf = Path(f'graphify-out/.graphify_chunk_{int(num):02d}.json')
    if not cf.exists():
        print(f'chunk {num}: file missing')
        retry.extend(files)
        chunks[num] = []
        continue
    try:
        data = json.loads(cf.read_text(encoding='utf-8'))
    except ValueError as e:
        print(f'chunk {num}: not valid JSON ({e})')
        cf.unlink()
        retry.extend(files)
        chunks[num] = []
        continue
    coverage = data.get('coverage') or {}
    bad = []
    for f in files:
        got = coverage.get(f, 0)
        if not got:
            bad.append(f)
        elif Path(f).suffix.lower() not in SKIP:
            lines = len(Path(f).read_text(encoding='utf-8', errors='replace').splitlines())
            if got < lines:
                bad.append(f)
    if bad:
        dropped = set(bad)
        nodes = [n for n in data.get('nodes', []) if n.get('source_file') not in dropped]
        kept = {n['id'] for n in nodes}
        data['nodes'] = nodes
        data['edges'] = [e for e in data.get('edges', [])
                         if e.get('source_file') not in dropped and e.get('source') in kept and e.get('target') in kept]
        data['hyperedges'] = [h for h in data.get('hyperedges', [])
                              if h.get('source_file') not in dropped and all(x in kept for x in h.get('nodes', []))]
        cf.write_text(json.dumps(data, ensure_ascii=False), encoding='utf-8')
        print(f'chunk {num}: {len(bad)} file(s) not read completely')
        retry.extend(bad)
        chunks[num] = [f for f in files if f not in dropped]
last = max(int(k) for k in chunks)
for i in range(0, len(retry), 10):
    last += 1
    chunks[str(last)] = retry[i:i + 10]
    print(f'new chunk {last}: {len(chunks[str(last)])} file(s)')
chunks_path.write_text(json.dumps(chunks, ensure_ascii=False, indent=2), encoding='utf-8')
print(f'{len(retry)} file(s) to re-run')
```

Что делать с выводом:

- ЕСЛИ в первом прогоне блока больше половины чанков не удались (`file missing` или `not valid JSON`) → остановись: чаще всего субагент не мог писать файлы или писал по относительному пути. Скажи пользователю, что известно ([troubleshooting.md](troubleshooting.md)), и не запускай повтор, пока он не решил.
- ЕСЛИ блок назвал новые чанки → запусти для них субагентов (шаг 6; `{TOTAL_CHUNKS}` — число непустых чанков из `.graphify_chunks.json`) и снова запусти блок проверки.
- Повторный разбор делай один раз. ЕСЛИ после него блок снова назвал файлы → новые чанки не запускай: назови эти файлы пользователю как не прочитанные до конца и иди дальше. Их узлов в графе не будет.

### Шаг 8. Собрать чанки

```bash
(cd "<папка сканирования>" && graphify merge-chunks graphify-out/.graphify_chunk_*.json --out graphify-out/.graphify_semantic.json)
```

- Команда проверяет каждый чанк, объединяет узлы с общим ID (остаётся первый), складывает рёбра и токены.
- Чанк с нарушением пропускается с предупреждением; текст предупреждения и причины — в [extraction-format.md](extraction-format.md), раздел «Что проверяет Graphify при сборке чанков». Обязательные поля, значения полей и концы рёбер команда не проверяет: такие нарушения видны только в выводе шага 10.
- ЕСЛИ годных чанков нет → команда завершается с кодом 1 и ничего не пишет: [troubleshooting.md](troubleshooting.md).

ЕСЛИ чанк пропущен → заведи для его файлов новые чанки блоком ниже: в `REJECTED` впиши номера пропущенных чанков из предупреждений (по номеру в имени файла, без ведущего нуля). `RETRY = True` при первом повторе этих файлов; `False` — если они уже повторялись: блок тогда не заводит чанков, а печатает файлы, которые назови пользователю как не прочитанные. Блок удаляет файл отвергнутого чанка, чтобы `merge-chunks` его больше не видел. После блока с `RETRY = True` запусти субагентов для новых чанков (шаг 6), снова запусти блок шага 7 и повтори этот шаг.

```python
import json
from pathlib import Path

REJECTED = [3]
RETRY = True

chunks_path = Path('graphify-out/.graphify_chunks.json')
chunks = json.loads(chunks_path.read_text(encoding='utf-8'))
retry = []
for num in REJECTED:
    key = str(num)
    retry.extend(chunks.get(key, []))
    chunks[key] = []
    Path(f'graphify-out/.graphify_chunk_{num:02d}.json').unlink(missing_ok=True)
if RETRY:
    last = max(int(k) for k in chunks)
    for i in range(0, len(retry), 10):
        last += 1
        chunks[str(last)] = retry[i:i + 10]
        print(f'new chunk {last}: {len(chunks[str(last)])} file(s)')
else:
    print('not read, give these files to the user:')
    for f in retry:
        print(f)
chunks_path.write_text(json.dumps(chunks, ensure_ascii=False, indent=2), encoding='utf-8')
```

### Шаг 9. Слить разбор кода и документов

Простое слияние без вызовов библиотеки: при совпадении ID побеждает узел разбора кода; рёбра складываются; гиперрёбра и токены берутся из документной части; семантические узлы и рёбра получают пометку `_origin: semantic`.

```python
import json
from pathlib import Path

ast = json.loads(Path('graphify-out/.graphify_ast.json').read_text(encoding='utf-8'))
sem = json.loads(Path('graphify-out/.graphify_semantic.json').read_text(encoding='utf-8'))
for item in sem.get('nodes', []) + sem.get('edges', []):
    item.setdefault('_origin', 'semantic')
seen = {n['id'] for n in ast['nodes']}
nodes = list(ast['nodes'])
for n in sem.get('nodes', []):
    if n['id'] not in seen:
        nodes.append(n)
        seen.add(n['id'])
edges = ast.get('edges', []) + sem.get('edges', [])
merged = {
    'nodes': nodes,
    'edges': edges,
    'hyperedges': sem.get('hyperedges', []),
    'input_tokens': sem.get('input_tokens', 0),
    'output_tokens': sem.get('output_tokens', 0),
}
Path('graphify-out/.graphify_extract.json').write_text(json.dumps(merged, indent=2, ensure_ascii=False), encoding='utf-8')
print(f"Merged: {len(nodes)} nodes, {len(edges)} edges ({len(ast['nodes'])} AST + {len(sem.get('nodes', []))} semantic)")
```

### Шаг 10. Собрать граф

Блок строит граф из слитого файла, кластеризует, считает связность и главные узлы, пишет `graph.json`, затем `GRAPH_REPORT.md` и `.graphify_analysis.json`. Имена сообществ пока временные — `Community <номер>`. `DIRECTED = True` ставь только по просьбе пользователя о направленном графе; тогда то же значение ставь и в шаге 11. Параметр `force=False` не меняй: он включает защиту от уменьшения графа.

```python
import json
import sys
from pathlib import Path
from graphify.build import build_from_json
from graphify.cluster import cluster, score_all
from graphify.analyze import god_nodes, surprising_connections, suggest_questions
from graphify.export import to_json
from graphify.report import generate

DIRECTED = False

extraction = json.loads(Path('graphify-out/.graphify_extract.json').read_text(encoding='utf-8'))
detection = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8'))
root = Path('graphify-out/.graphify_root').read_text(encoding='utf-8-sig').strip()

G = build_from_json(extraction, root=root, directed=DIRECTED)
if G.number_of_nodes() == 0:
    print('error: the extraction produced a graph with zero nodes')
    sys.exit(1)
communities = cluster(G)
cohesion = score_all(G, communities)
gods = god_nodes(G)
surprises = surprising_connections(G, communities)
labels = {cid: f'Community {cid}' for cid in communities}
questions = suggest_questions(G, communities, labels)
if not to_json(G, communities, 'graphify-out/graph.json', force=False):
    print('error: graph.json was not written: the protection against shrinking or lost nodes refused')
    sys.exit(1)
tokens = {'input': extraction.get('input_tokens', 0), 'output': extraction.get('output_tokens', 0)}
report = generate(G, communities, cohesion, labels, gods, surprises, detection, tokens, root, suggested_questions=questions)
Path('graphify-out/GRAPH_REPORT.md').write_text(report, encoding='utf-8')
analysis = {
    'communities': {str(k): v for k, v in communities.items()},
    'cohesion': {str(k): v for k, v in cohesion.items()},
    'gods': gods,
    'surprises': surprises,
    'questions': questions,
}
Path('graphify-out/.graphify_analysis.json').write_text(json.dumps(analysis, indent=2, ensure_ascii=False), encoding='utf-8')
print(f'Graph: {G.number_of_nodes()} nodes, {G.number_of_edges()} edges, {len(communities)} communities')
```

- ЕСЛИ блок напечатал `error: the extraction produced a graph with zero nodes` или `error: graph.json was not written...` → остановись, ничего не пиши вручную и не обходи защиту: [troubleshooting.md](troubleshooting.md), раздел «Разбор субагентами».
- ЕСЛИ блок напечатал `[graphify] Extraction warning (N issues): ...` → граф построен, но часть узлов или рёбер нарушает формат ([extraction-format.md](extraction-format.md), раздел «Что проверяет Graphify при сборке чанков»). Продолжай шаги и назови пользователю в итоге число нарушений и их причины из предупреждения.
- `graph.json` пишется раньше отчёта: при отказе записи отчёта и `.graphify_analysis.json` нет.

### Шаг 11. Назвать сообщества

Имена сообществ даёт агент сам; команды `label` и `cluster-only` без `--no-label` не нужны и не запускаются.

1. Выведи состав сообществ:

```python
import json
from pathlib import Path

extraction = json.loads(Path('graphify-out/.graphify_extract.json').read_text(encoding='utf-8'))
analysis = json.loads(Path('graphify-out/.graphify_analysis.json').read_text(encoding='utf-8'))
label_of = {n['id']: n.get('label', n['id']) for n in extraction['nodes']}
for cid, ids in analysis['communities'].items():
    print(cid, len(ids), '; '.join(label_of.get(i, i) for i in ids[:8]))
```

2. Дай каждому сообществу имя из 2–5 слов на языке документов, понятное без контекста: например «Аутентификация» или «Загрузка данных».
3. Подставь имена в `LABELS` — словарь, где ключ — номер сообщества целым числом, значение — имя, а в `DIRECTED` — то значение, что стояло в шаге 10. Блок пересобирает граф по сохранённому разбору сообществ без повторной кластеризации, переписывает отчёт, сохраняет `graphify-out/.graphify_labels.json` и перезаписывает `graph.json` с именами сообществ у узлов. `force` не задавай: защита от уменьшения остаётся.

```python
import json
from pathlib import Path
from graphify.build import build_from_json
from graphify.analyze import suggest_questions
from graphify.report import generate
from graphify.export import to_json

DIRECTED = False
LABELS = {0: 'Имя первого сообщества', 1: 'Имя второго сообщества'}

extraction = json.loads(Path('graphify-out/.graphify_extract.json').read_text(encoding='utf-8'))
detection = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding='utf-8'))
analysis = json.loads(Path('graphify-out/.graphify_analysis.json').read_text(encoding='utf-8'))
root = Path('graphify-out/.graphify_root').read_text(encoding='utf-8-sig').strip()

G = build_from_json(extraction, root=root, directed=DIRECTED)
communities = {int(k): v for k, v in analysis['communities'].items()}
cohesion = {int(k): v for k, v in analysis['cohesion'].items()}
tokens = {'input': extraction.get('input_tokens', 0), 'output': extraction.get('output_tokens', 0)}
questions = suggest_questions(G, communities, LABELS)
report = generate(G, communities, cohesion, LABELS, analysis['gods'], analysis['surprises'], detection, tokens, root, suggested_questions=questions)
Path('graphify-out/GRAPH_REPORT.md').write_text(report, encoding='utf-8')
Path('graphify-out/.graphify_labels.json').write_text(json.dumps({str(k): v for k, v in LABELS.items()}, ensure_ascii=False), encoding='utf-8')
if to_json(G, communities, 'graphify-out/graph.json', community_labels=LABELS):
    print('Report updated with community labels')
else:
    print('graph.json was NOT rewritten: the protection refused; the report already has the new labels')
```

4. Блок не завершается ошибкой при отказе записи: прочитай его вывод. ЕСЛИ он напечатал `graph.json was NOT rewritten...` → остановись и скажи пользователю: имена сообществ в `graph.json` не записаны.

### Шаг 12. Получить `graph.html`

```bash
(cd "<папка сканирования>" && graphify export html)
```

Команда читает `graph.json`, `.graphify_labels.json` и `.graphify_analysis.json` и пишет `graph.html`. Выше 5000 узлов граф показывается сводным видом ([export.md](export.md), раздел о лимите узлов); опции — в [commands.md](commands.md).

### Шаг 13. Убрать временные файлы

Файлы `.graphify_labels.json` и `.graphify_analysis.json` оставь: их читают `export html` и последующая кластеризация. Файл `.graphify_root` тоже оставь: Graphify сам пишет его при сборке и читает в следующих сборках и `update` как папку сканирования. Остальное убери:

```bash
(cd "<папка сканирования>" && rm -f graphify-out/.graphify_chunk_*.json graphify-out/.graphify_chunks.json graphify-out/.graphify_detect.json graphify-out/.graphify_ast.json graphify-out/.graphify_semantic.json graphify-out/.graphify_extract.json graphify-out/.graphify_python)
```

### Шаг 14. Сообщить результат

Скажи пользователю:

- число узлов, рёбер и сообществ из вывода шага 10 и папку результата (`graph.json`, `graph.html`, `GRAPH_REPORT.md` в `graphify-out/`);
- сколько файлов разобрано субагентами и сколько чанков запускалось; какие файлы не прочитаны до конца или пропущены (видео, секретные);
- связи `EXTRACTED` — из текста прямо, `INFERRED` и `AMBIGUOUS` — предположения модели; решения на них опирай после сверки с текстом документа;
- ЕСЛИ чанков было больше одного → что связи между документами разных чанков в графе отсутствуют: упоминание такого документа — отдельный узел упоминающего файла;
- что стоимость в деньгах провайдеру не возникала, `cost.json` и манифест на этом пути не пишутся;
- ЕСЛИ граф строился в подпапке → как слить его с графом корня: `graphify merge-graphs graphify-out/graph.json <папка>/graphify-out/graph.json --out ПУТЬ` (путь согласуй с пользователем), запросы — с `--graph ПУТЬ`.

Дальше вопросы по графу — [query-graph.md](query-graph.md).

## Обновление после правок

- Задание субагентам постоянное, список файлов — на каждый запуск. Кэш разбора на этом пути не используется: повторный запуск разбирает все документы заново, а не только изменившиеся. Обновление документной части — повтор шагов 2–13 для всей папки.
- Узнать, ждёт ли граф семантической пересборки: `graphify check-update <путь>`. Как эта команда видит документы, разобранные на этом пути (манифест путь не пишет), не установлено.
- Изменился только код → `graphify update .` ([update-graph.md](update-graph.md)). Сохраняет ли `update` узлы документов такого графа, не установлено: после команды проверь `graphify query` по слову из документа; пропали — повтори этот путь. ЕСЛИ `update` отказал в записи → `--force` не используй: он запишет граф без узлов документов; скажи пользователю и повтори этот путь.
- Защита от уменьшения на этом пути не обходится. ЕСЛИ новый граф меньше прежнего и запись отказана, а уменьшение осознанное → скажи пользователю, что прежний `graphify-out/graph.json` убрать или переименовать должен он сам; после этого повтори шаги 10–13.
- Команду `cluster-only --no-label` на таком графе не запускай без нужды. Она берёт сохранённые имена сообществ из `.graphify_labels.json`, пока они действительны, а что считается действительным именем, не установлено; имена, которых в графе после неё не оказалось, задай заново по шагу 11.

## Ошибки

Ошибки блоков, `merge-chunks` и субагентов — [troubleshooting.md](troubleshooting.md), раздел «Разбор субагентами». Формат чанка и тексты проверки — [extraction-format.md](extraction-format.md).

## Пример

**Вход:** «Добавь в граф документы из `docs/`, ключа провайдера у меня нет».

**Ход:** проверка установки прошла, версия 0.9.131. Блок интерпретатора вернул путь, `detect` нашёл 24 Markdown-документа и 2 PDF (extra `pdf` стоит), код в папке отсутствует. Блок разбивки дал 3 чанка: документы одним, каждый PDF отдельным. Агент сказал пользователю, что файлы прочитает модель сессии, запустил трёх субагентов `general-purpose` одним сообщением, проверка чанков не нашла проблем, `graphify merge-chunks` собрал чанки, слияние и сборка дали граф, агент назвал сообщества, получил `graph.html`, убрал временные файлы и сообщил итоги и что граф лежит отдельно в `docs/graphify-out/`.
