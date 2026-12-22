# Старые нарушения

## Назначение

Как запускатель отличает новые нарушения от старых и как собрать для отчёта список нарушений, которые уже лежат в проекте.

## Как сравнивает запускатель

1. На `Write` и `Edit` запускатель проверяет содержимое «до» (файл с диска) и «после» (что запишет инструмент). На страховке `Stop` «до» — версия файла в `HEAD`, «после» — файл с диска.
2. Нарушения «до» и «после» сводятся по ключу «имя проверки | правило линтера | найденный текст» — без номера строки, текст в нижнем регистре и со сжатыми пробелами (какое поле линтера считается найденным текстом — раздел «Ключ нарушения» в [check-kinds.md](check-kinds.md)).
3. Новыми считаются ключи, которых «после» больше, чем «до». Только они блокируют и сообщаются. Правка, которая сдвигает старое нарушение или меняет его регистр, не блокируется.
4. У файла, которого ещё нет (или нет в `HEAD`), нарушений «до» нет.
5. Какое из одинаковых нарушений «после» назвать новым, сравнение не знает: берутся последние в порядке файла. Если такое же нарушение вставлено выше старого, сообщение покажет строку старого; решение блокировать или нет от этого не меняется.

## Отчёт о старых нарушениях

6. Скрипт [runtime/baseline.mjs](runtime/baseline.mjs), его копия в проекте: `node "<корень>/.claude/rule-checks/runtime/baseline.mjs" --project "<корень>"`. Условие — в реестре есть записи `active`. ЕСЛИ скрипт упал → в отчёт «старые нарушения не собраны» с текстом ошибки; проверки от этого не выключаются. Скрипт проверяет все файлы проекта (`git ls-files -co --exclude-standard`, вне git — обход папок), кроме `.git`, `node_modules`, `.claude/rule-checks` и мест записи скилла, всеми записями `active`, как будто каждый файл пишется сейчас:
   - проверки содержимого видят весь текст файла;
   - `path-pattern` с целями `relative-path` и `file-name` видит существующее имя;
   - `path-scope` и цель `new-directories` пропускаются: они зависят от того, кто и когда действует;
   - агент для `{agent}` и `appliesTo.agents` — папка первого уровня файла; файлы в корне — основная сессия.
   
   Полный список — в `.claude/rule-checks/state/baseline-<YYYY-MM-DD>.json`, сводка — в stdout.
7. В отчёт идут: число нарушений по каждой проверке, до 10 примеров на проверку (файл, строка, что найдено) и путь к полному списку. Нарушения проверок пути по существующим файлам помечены: такая проверка не отличает материал пользователя от артефакта агента — пример: видео, которое пользователь положил в папку агента, нарушает маску имён, но артефактом агента не является.
8. Старые нарушения не исправлять. Просьба пользователя исправить их — отдельная задача вне скилла.

## Образцы

Запись `max-table-columns` ([markdownlint-reference.md](markdownlint-reference.md)): в файле уже есть таблица в 6 столбцов.

Образцы `fixtures/max-table-columns/` — старое нарушение:

```text
clean-2.json      {"event": "PreToolUse", "files": {"orchestrator/2026-12-20-101500-hotel-options-orchestrator.md": "# Hotels\n\n| Name | Price | Rating | Distance | Breakfast | Wi-Fi |\n|---|---|---|---|---|---|\n| Alfa | 90 | 8.1 | 2 km | yes | yes |\n"}, "input": {"tool_name": "Edit", "tool_input": {"file_path": "{projectRoot}/orchestrator/2026-12-20-101500-hotel-options-orchestrator.md", "old_string": "# Hotels", "new_string": "# Hotels in Lisbon", "replace_all": false}}}
clean-3.json      {"event": "PreToolUse", "files": {"orchestrator/2026-12-20-101500-hotel-options-orchestrator.md": "# Hotels\n\n| Name | Price | Rating | Distance | Breakfast | Wi-Fi |\n|---|---|---|---|---|---|\n| Alfa | 90 | 8.1 | 2 km | yes | yes |\n"}, "input": {"tool_name": "Edit", "tool_input": {"file_path": "{projectRoot}/orchestrator/2026-12-20-101500-hotel-options-orchestrator.md", "old_string": "# Hotels\n", "new_string": "# Hotels\n\nPrices are per night.\n", "replace_all": false}}}
violation-3.json  {"event": "PreToolUse", "files": {"orchestrator/2026-12-20-101500-hotel-options-orchestrator.md": "# Hotels\n\n| Name | Price | Rating | Distance | Breakfast | Wi-Fi |\n|---|---|---|---|---|---|\n| Alfa | 90 | 8.1 | 2 km | yes | yes |\n"}, "input": {"tool_name": "Edit", "tool_input": {"file_path": "{projectRoot}/orchestrator/2026-12-20-101500-hotel-options-orchestrator.md", "old_string": "| Alfa | 90 | 8.1 | 2 km | yes | yes |\n", "new_string": "| Alfa | 90 | 8.1 | 2 km | yes | yes |\n\n## Backup options\n\n| Name | Price | Rating | Distance | Breakfast | Wi-Fi |\n|---|---|---|---|---|---|\n| Alfa | 90 | 8.1 | 2 km | yes | yes |\n", "replace_all": false}}}
```

- `clean-2` — правка заголовка рядом со старой таблицей: «до» 1, «после» 1, новых 0.
- `clean-3` — правка сдвигает таблицу со строки 3 на строку 5: ключ тот же, новых 0.
- `violation-3` — вторая такая же таблица ниже старой: «до» 1, «после» 2, новое — строка 9.

Запись `evasion-phrases` ([check-kinds.md](check-kinds.md)): в файле уже есть «Насколько помню».

Образцы `fixtures/evasion-phrases/` — старое нарушение:

```text
clean-3.json      {"event": "PreToolUse", "files": {"research-analyst/2026-12-20-112000-vue-version-research-analyst.md": "# Версия Vue\n\nНасколько помню, последняя версия — 3.4.\n\n## Источники\n\nПока нет.\n"}, "input": {"tool_name": "Edit", "tool_input": {"file_path": "{projectRoot}/research-analyst/2026-12-20-112000-vue-version-research-analyst.md", "old_string": "Пока нет.", "new_string": "Changelog Vue, раздел 3.5.", "replace_all": false}}}
violation-2.json  {"event": "PreToolUse", "files": {"research-analyst/2026-12-20-112000-vue-version-research-analyst.md": "# Версия Vue\n\nНасколько помню, последняя версия — 3.4.\n\n## Источники\n\nПока нет.\n"}, "input": {"tool_name": "Edit", "tool_input": {"file_path": "{projectRoot}/research-analyst/2026-12-20-112000-vue-version-research-analyst.md", "old_string": "Пока нет.", "new_string": "Насколько помню, changelog лежит на GitHub.", "replace_all": false}}}
clean-4.json      {"event": "PreToolUse", "files": {"research-analyst/2026-12-20-112000-vue-version-research-analyst.md": "# Версия Vue\n\nНасколько помню, последняя версия — 3.4.\n\n## Источники\n\nПока нет.\n"}, "input": {"tool_name": "Edit", "tool_input": {"file_path": "{projectRoot}/research-analyst/2026-12-20-112000-vue-version-research-analyst.md", "old_string": "Насколько помню, последняя", "new_string": "Как ни странно, насколько помню, последняя", "replace_all": false}}}
```

- `clean-3` — правка в другом разделе того же файла: новых 0.
- `violation-2` — правка добавляет ту же фразу ещё раз: новое — строка 7.
- `clean-4` — правка меняет только регистр старой фразы: ключ в нижнем регистре тот же, новых 0.
