# Формат связей и задание субагенту

## Назначение

Справочник к пути разбора документов субагентами текущей сессии ([subagent-extraction.md](subagent-extraction.md)): формат JSON-файла одного чанка, значения полей, правило ID, тексты ошибок проверки и шаблон задания субагенту. Читается точечно: найди нужную таблицу; шаблон задания читается целиком перед запуском субагентов.

## Файл чанка

- Один чанк — одна группа файлов, которую разбирает один субагент. Результат чанка — один JSON-объект в одном файле.
- Путь файла: `graphify-out/.graphify_chunk_NN.json` внутри папки сканирования, где NN — номер чанка из двух цифр (`01`, `02`). Путь в задании субагенту абсолютный: относительный путь субагент записывает не туда, и результат теряется без сообщения.
- В файле только JSON: без пояснений, без ограждений из обратных кавычек, без вступления.
- Файл пишет субагент инструментом Write. Основная сессия файл не правит, кроме проверки покрытия ([subagent-extraction.md](subagent-extraction.md), шаг 7).

## Верхний уровень чанка

| Поле | Тип | Обязательно | Значение |
|---|---|---|---|
| `nodes` | список объектов | да | узлы |
| `edges` | список объектов | да | рёбра; `merge-chunks` берёт только `edges`, рёбра под ключом `links` при сборке чанков теряются |
| `hyperedges` | список объектов | нет | группы из трёх и более узлов, не больше 3 на чанк |
| `input_tokens` | число | нет | на этом пути 0 |
| `output_tokens` | число | нет | на этом пути 0 |
| `coverage` | объект: путь файла → число | по правилам скилла да | сколько строк файла прочитано; для PDF — число страниц, если он прочитан до последней страницы, иначе 0 (Graphify считает покрытие PDF в страницах, а проверка скилла числа страниц не знает); для картинки — 1 после просмотра; 0 для файла, который не открывали |

## Узел

| Поле | Тип | Обязательно | Значение |
|---|---|---|---|
| `id` | строка | да | по правилу ID ниже |
| `label` | строка | да | отображаемое имя |
| `file_type` | строка | да | одно из шести значений ниже |
| `source_file` | строка | да | путь файла из списка чанка, символ в символ, в абсолютной форме |
| `source_location` | строка | нет | место в файле, например номер строки вида `L12` |
| `source_url`, `captured_at`, `author`, `contributor` | строки | нет | копируются из YAML-шапки файла, если она есть, на каждый узел этого файла |

Значения `file_type`: `code`, `document`, `paper`, `image`, `rationale`, `concept`. На этом пути: `document` — узел из текстового документа, `paper` — из статьи или PDF, `image` — из картинки, `concept` — абстрактная идея или термин, `code` и `rationale` не используются.

Обоснование решения хранится атрибутом `rationale` на узле-понятии, а не отдельным узлом.

## Правило ID узла

- ID — строка из строчных латинских букв, цифр и подчёркиваний: без точек, слешей и пробелов.
- Форма: `{основа}_{сущность}`. Основа — путь файла относительно папки сканирования без расширения: все сегменты пути, строчные, любой символ кроме букв и цифр заменён на `_`, сегменты соединены через `_`. Файл в самой папке сканирования даёт основу из одного имени файла.
- Пример: файл `docs/Guide/Setup.md`, сущность «Token refresh» — ID `docs_guide_setup_token_refresh`.
- В ID нет номеров чанков и суффиксов: один и тот же ID должен получиться при любом разборе того же файла. По ID Graphify склеивает узлы разных чанков; при совпадении остаётся первый.
- Следствие правила: сущность, которую документ упоминает, а определяет другой файл (роль называет скилл), получает основу упоминающего файла и становится его отдельным узлом, а не связью с узлом другого файла. Подставить в узел основу другого файла нельзя: при сборке Graphify выводит ID каждого узла документа заново из его `source_file`. Блоки сборки ([subagent-extraction.md](subagent-extraction.md), шаги 10 и 11) узлы по сходству меток не склеивают. Поэтому ребро между документами появляется, только когда оба файла читает один субагент — в одном чанке.

## Ребро

| Поле | Тип | Обязательно | Значение |
|---|---|---|---|
| `source` | строка | да | ID узла-источника из этого же чанка |
| `target` | строка | да | ID узла-цели из этого же чанка |
| `relation` | строка | да | одно из восьми значений ниже |
| `confidence` | строка | да | `EXTRACTED`, `INFERRED` или `AMBIGUOUS` |
| `confidence_score` | число | да | по таблице ниже; не опускать и не ставить 0.5 |
| `source_file` | строка | да | путь файла из списка чанка, как в узле |
| `source_location`, `weight` | строка, число | нет | место в файле, вес ребра |

Значения `relation`: `calls` (источник — вызывающий, цель — вызываемый, не наоборот и не между языками), `implements`, `references`, `cites`, `conceptually_related_to`, `shares_data_with`, `semantically_similar_to` (только для неочевидного сходства через разные части или файлы), `rationale_for`. Graphify значение `relation` не проверяет, но скилл допускает только эти восемь.

| `confidence` | Смысл | `confidence_score` |
|---|---|---|
| `EXTRACTED` | источник говорит это прямо | всегда 1.0 |
| `INFERRED` | разумный вывод | ровно одно из 0.95, 0.85, 0.75, 0.65, 0.55 |
| `AMBIGUOUS` | неуверенно | от 0.1 до 0.3 |

Неуверенную связь помечают `AMBIGUOUS`, а не выбрасывают. Подходящей оценки `INFERRED` нет — ставят `AMBIGUOUS` с оценкой от 0.1 до 0.3.

## Гиперребро

Поля: `id`, `label`, `nodes` (список ID узлов), `relation` (`participate_in`, `implement` или `form`), `confidence` (`EXTRACTED` или `INFERRED`), `confidence_score`, `source_file`. Не больше 3 на чанк.

## Что проверяет Graphify при сборке чанков

Сведения этого раздела — по коду выпуска 0.9.131.

Команда `graphify merge-chunks` проверяет каждый чанк до слияния; чанк с нарушением пропускается с предупреждением `[graphify merge-chunks] warning: skipping invalid chunk <файл>: <причины>` — первые три причины через `; `. Проверка защищает от слишком больших файлов и опасных ID, а не сверяет формат связей. Тексты причин:

| Причина | Что случилось |
|---|---|
| `invalid JSON: ...` | файл не разбирается как JSON |
| `fragment must be a JSON object` | файл — не JSON-объект |
| `payload is N bytes; max is 26214400` | файл чанка больше 25 MiB |
| `nodes must be a list`, `edges must be a list`, `hyperedges must be a list` | значение не список |
| `nodes has N entries; max is 10000`, `edges has N entries; max is 100000`, `hyperedges has N entries; max is 10000` | слишком много элементов |
| `nodes[i] must be an object`, `edges[i] must be an object`, `hyperedges[i] must be an object` | элемент списка — не объект |
| `<поле> must be a string`, `<поле> must not be empty` | `id` узла, `source` или `target` ребра, `id` гиперребра или ID в его `nodes` — не строка или пустая строка |
| `<поле> is N chars; max is 256` | ID длиннее 256 символов |
| `<поле> must not contain path separators or '..'` | в ID есть `/`, `\` или `..` |
| `<поле> contains unsupported characters` | в ID есть символы кроме букв, цифр, `_`, `.`, `:` и `-` |
| `hyperedges[i].nodes must be a list`, `hyperedges[i].nodes has N entries; max is 256` | состав гиперребра не список или длиннее 256 |

Чего `merge-chunks` не проверяет:

- Отсутствие ключей `nodes` и `edges`: такой чанк проходит как пустой.
- Обязательные поля узлов и рёбер, значения `file_type`, `relation`, `confidence` и `confidence_score`.
- Что `source` и `target` ребра — ID узлов чанка.

Эти нарушения проявляются только при сборке графа (блок шага 10 в [subagent-extraction.md](subagent-extraction.md)). Блок печатает `[graphify] Extraction warning (N issues): ...` с числом нарушений по причинам и примером каждой, при этом граф строится дальше. Значение `file_type` вне шести допустимых заменяется на близкое допустимое или на `concept`. Ребро, у которого `source` или `target` не совпал ни с одним узлом графа, отбрасывается без сообщения. Поэтому правила полей этого файла соблюдает задание субагенту, а не проверка Graphify.

## Шаблон задания субагенту

Шаблон написан для модели, поэтому по-английски. Основная сессия подставляет значения вместо шести плейсхолдеров и отправляет текст как задание субагенту, по одному заданию на чанк. Остальной текст не меняется. Правила подстановки:

- `{CHUNK_NUM}` — номер чанка; `{TOTAL_CHUNKS}` — число чанков.
- `{SCAN_ROOT}` — абсолютный путь папки сканирования: по нему субагент получает основу ID.
- `{FILE_LIST}` — абсолютные пути файлов чанка, по одному в строке.
- `{DEEP_MODE}` — `true`, только если пользователь просил глубокий режим, иначе `false`.
- `{CHUNK_PATH}` — абсолютный путь файла результата этого чанка.

```text
You are reading files for a knowledge graph and writing the entities and relationships you extract to one JSON file. This is chunk {CHUNK_NUM} of {TOTAL_CHUNKS}. Other workers handle the other chunks and the main session merges all results, so follow the field names, the ID rule and the value lists below exactly.

Scan root: {SCAN_ROOT}
Deep mode: {DEEP_MODE}
Output file: {CHUNK_PATH}

Files of this chunk (absolute paths):
{FILE_LIST}

Goal: a graph of the named concepts, entities, decisions and citations in these files and of how they relate to each other, so that a reader can later ask questions about the corpus and follow relationships across documents.

Steps:
1. Read every listed file completely before you extract anything from it. The Read tool returns at most 2000 lines per call and silently cuts the rest, so keep paging with offset and limit until you reach the last line. Read a PDF in page ranges until the last page. Look at each image and work out what it shows.
2. Extract nodes and edges from what you read:
   - Documents and papers: named concepts, entities and decisions, plus the citations and references between them.
   - Images: what the image is and what it shows. UI screenshot: layout and purpose. Chart: metric and insight. Social post: claim, author and concepts. Diagram: components and connections. Research figure: what it shows, method, result. Handwritten note: ideas and arrows.
3. Give every edge one relation from this list: calls, implements, references, cites, conceptually_related_to, shares_data_with, semantically_similar_to, rationale_for. For calls, the source is the caller and the target is the callee.
4. Give every edge a confidence and a confidence_score. EXTRACTED means the file states the relationship explicitly, and its score is 1.0. INFERRED means a reasonable inference, and its score is exactly one of 0.95, 0.85, 0.75, 0.65, 0.55. AMBIGUOUS means you are unsure, and its score is between 0.1 and 0.3. When no INFERRED score fits, use AMBIGUOUS instead of dropping the relationship.
5. Add semantically_similar_to edges (INFERRED) only for similarity that is not obvious and cuts across different parts or files. Add at most 3 hyperedges, each grouping three or more nodes that share one concept or flow, with relation participate_in, implement or form, confidence EXTRACTED or INFERRED, and the confidence_score rules above.
6. If a file starts with YAML frontmatter, copy source_url, captured_at, author and contributor from it onto every node of that file.
7. Fill coverage with one entry for every listed file, keyed by its absolute path: the number of lines you actually read for a text file, the total number of pages for a PDF you read through to its last page, 1 for an image you looked at, and 0 for a file you did not open and for a PDF you did not finish.
8. Write the JSON object to the output file with the Write tool, using the absolute path above.

JSON object:
- nodes: list of objects with id, label, file_type, source_file, and optionally source_location, source_url, captured_at, author, contributor.
- edges: list of objects with source, target, relation, confidence, confidence_score, source_file, and optionally source_location and weight.
- hyperedges: list of objects with id, label, nodes (list of node ids), relation, confidence, confidence_score, source_file. Use an empty list when there are none.
- input_tokens and output_tokens: both 0.
- coverage: object from file path to number, as in step 7.

Rules:
- The output file contains only valid JSON: no explanation, no markdown fences, no preamble.
- file_type is one of document, paper, image, concept. Use document for nodes from text documents, paper for nodes from papers and PDFs, image for nodes from images, and concept for abstract ideas and terms.
- A node id has only lowercase letters, digits and underscores, in the form {stem}_{entity}. The stem is the file's path relative to the scan root, without its extension, lowercased, with every character that is not a letter or digit replaced by an underscore and all path segments kept. Example: docs/Guide/Setup.md and the entity "Token refresh" give docs_guide_setup_token_refresh. Never add chunk numbers or any other suffix to an id.
- source_file is the file's path exactly as it appears in the list above, character for character.
- Every edge endpoint must be the id of a node in this same file.
- Create nodes only for named entities and concepts. Do not create separate rationale or fragment nodes: store the reason behind a decision as a rationale attribute on the concept node.
- Never create nodes or edges from a file name, a path or text you did not read. If you could read only part of a text file, create nothing for it and report the lines you did read in coverage. If you could not read a PDF to its last page, create nothing for it and write 0 in coverage. For a file you did not open, write 0 in coverage and create nothing.
- Deep mode: when it is true, add many more INFERRED edges that capture indirect dependencies, shared assumptions and latent couplings between concepts; when it is false, keep INFERRED edges to the ones the text supports.

When the file is written, reply with one line: the output path, the number of nodes and the number of edges. Do not paste the JSON into the reply.
```
