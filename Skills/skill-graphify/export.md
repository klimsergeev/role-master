# Выгрузка графа

## Назначение

Процедура выгрузки готового графа в другие форматы и базы: HTML, SVG, GraphML, Obsidian, вики, Neo4j, FalkorDB, страница-дерево и сравнение расхода токенов.

## Подготовка

1. Проверь установку и версию, если в этом разговоре этого не делалось ([install.md](install.md)).
2. ЕСЛИ `graphify-out/graph.json` нет → [build-graph.md](build-graph.md).
3. Запускай из корня проекта.

## Форматы и файлы

| Команда | Что получается |
|---|---|
| `graphify export html` | `graph.html` — интерактивная визуализация |
| `graphify export callflow-html` | HTML-выгрузка callflow; что в ней и под каким именем, не установлено |
| `graphify export obsidian` | заметки хранилища Obsidian и холст |
| `graphify export wiki` | статьи в Markdown |
| `graphify export svg` | `graph.svg`; нужен extra `svg` |
| `graphify export graphml` | файл GraphML |
| `graphify export neo4j` | Cypher; нужен extra `neo4j` |
| `graphify export falkordb` | Cypher; нужен extra `falkordb` |
| `graphify tree` | `graphify-out/GRAPH_TREE.html` — сворачиваемое дерево; место меняет `--output`, остальные опции — в [commands.md](commands.md) |
| `graphify benchmark` | сравнение расхода токенов на граф и на чтение всех файлов |

Куда команды кладут файлы, кроме перечисленных, не установлено: после запуска покажи пользователю пути из вывода команды.

## Лимит узлов визуализации

- `graph.html` включает до 5000 узлов. Выше лимита `graph.json` и `GRAPH_REPORT.md` всё равно пишутся и запросы работают; для `export html` заявлен сводный вид выше лимита, что именно в нём, не установлено.
- Лимит задаёт `graphify export html --node-limit N`, переменная `GRAPHIFY_VIZ_NODE_LIMIT` или `viz_node_limit` в `.graphifyrc`; значение `0` в переменной отключает HTML.
- Опция `--no-hulls` у выгрузок есть с версии 0.9.131.

## Отправка в Neo4j и FalkorDB

Без `--push` команды `export neo4j` и `export falkordb` только создают Cypher. Отправка — `--push URI` — подключается к базе пользователя.

1. Выполняй только по просьбе пользователя, с адресом базы, который назвал он.
2. Пароль берётся из переменной окружения `NEO4J_PASSWORD` или `FALKORDB_PASSWORD`: попроси пользователя задать её сам, не вставляй пароль в команду, не записывай в файлы.
3. Перед отправкой скажи, какая база будет изменена.

## Пример

**Вход:** «Выгрузи граф для Obsidian».

**Ход:** граф есть; агент выполнил `graphify export obsidian`, показал пользователю пути, которые напечатала команда, и сообщил, что получены заметки и холст.
