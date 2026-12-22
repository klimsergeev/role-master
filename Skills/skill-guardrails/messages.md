# Тексты проверок

## Назначение

Как писать поле `message` записи для Claude и какие тексты запускатель показывает пользователю.

## Поля сообщения

Поле `message` записи — три предложения на английском:

- `what` — что нарушено, одним предложением. Идёт в строку проверки в `.claude/rules/rule-checks.md` и в отчёт.
- `fix` — как выглядит работа по правилу: что сделать вместо нарушения.
- `stopAndAsk` — когда не исправлять, а остановиться и спросить пользователя: исправление меняет материал пользователя, нарушает другое правило или пользователь сам просил именно так.

Как писать:

- Утверждениями о фактах и о том, как устроен проект, а не повелительными системными командами: текст вида внешней команды может включить защиту Claude от внедрения инструкций, и Claude покажет его пользователю вместо того, чтобы учесть.
- Без капса, «IMPORTANT», «CRITICAL», «MUST».
- Цитата правила в сообщение подставляется сама, на языке правила; в `message` её не повторять.
- `stopAndAsk` обязателен: красная проверка толкает агента к зелёному любой ценой, и самый короткий путь бывает нарушением другого правила — например, переименовать файл пользователя, чтобы он подошёл под маску.

## Как сообщение собирает запускатель

Текст одной проверки:

```text
Project rule check <имя>
Rule (<файл>, section "<раздел>"): "<цитата>"
Found:
- <нарушение>
- and <N> more
Fix: <fix>
Stop and ask the user: <stopAndAsk>
```

- Нарушений в списке — до 10, дальше строка `and N more`. Несколько проверок — через пустую строку, блокирующие первыми.
- Куда идёт текст: `deny` и `ask` на `PreToolUse` — в `permissionDecisionReason` (при `ask` его видит и пользователь в запросе); `report` на `PreToolUse` — в `additionalContext`; блокировка на `Stop` — в `reason`, `report` на `Stop` — в `additionalContext`.
- Всё сообщение — не больше 9 000 символов (предел Claude Code — 10 000 на поле); запускатель режет по нарушению целиком.
- Что Claude видит перед текстом: при `deny` — приставку `PreToolUse:<инструмент> hook error: `; при `ask` в `-p` — текст без приставки; при `report` на `PreToolUse` — напоминание с подписью `PreToolUse:<инструмент> hook additional context`; на `Stop` — `Stop hook blocking error from command: "<команда>": ` или `Stop hook additional context: `. Поэтому текст начинается со своей строки `Project rule check <имя>` и не рассчитывает быть первой строкой результата. JSON целиком по событиям — в [hooks-reference.md](hooks-reference.md), раздел «Образцы».

## Тексты для пользователя

`systemMessage` — по-русски, начинается с «Проверка правил:». Запускатель пишет его сам в таких случаях:

- поломка на `SessionStart`: «Проверка правил: проверки работают не полностью. <факты> Починить: <команда>.»;
- ход отпущен защитой от зацикливания: «Проверка правил: ход отпущен, чтобы не зациклиться — нарушения остались после повторной блокировки: <имена>.»;
- `report` на `Stop` при `stop_hook_active: true`: «Проверка правил: замечания без блокировки: <имена>.»;
- `ask` на `Stop`: «Проверка правил: <имена> — на конце хода «спросить» работает как «сообщить».»;
- сбой линтера или скрипта: «Проверка правил: сбой проверки, вызов не заблокирован — <имя>: <ошибка>.»;
- падение запускателя: «Проверка правил: запускатель упал: <ошибка>»;
- страховка на `Stop` нашла больше 50 изменённых файлов.

Отчёт скилла — по-русски, по [report-format.md](report-format.md).

## Образцы

Проверенные живой сессией — Claude на `deny` проверки `file-name-mask` не стал переименовывать файл сам, а спросил пользователя, как велит `stopAndAsk`:

```json
{
  "what": "The name of the new file does not follow the mask YYYY-MM-DD-HHMMSS-[artifact-name]-[agent-name].[extension].",
  "fix": "The file name is the creation time to the second, the artifact name in kebab-case and the name of the writer's own folder, for example 2026-11-03-153012-draft-message-message-writer.md.",
  "stopAndAsk": "If the user asked for this exact file name, the agent stops and asks the user instead of renaming it."
}
```

```json
{
  "what": "The agent writes outside its own folder and outside .teams/.",
  "fix": "The file goes into the agent's own folder (the folder named after its subagent_type in lowercase) or into the team subfolder in .teams/ named in the prompt.",
  "stopAndAsk": "If the task requires writing to this path, the agent stops and reports the conflict to the orchestrator instead of writing."
}
```

```json
{
  "what": "This call changes the files of the project rule checks.",
  "fix": "These files change only when the user has asked for this change in this session.",
  "stopAndAsk": "If the user did not ask for this change, the change is not made and the user is told why it seemed needed."
}
```

Для проверки фраз уклонения (`evasion-phrases`, правило — на русском):

```json
{
  "what": "The text contains an evasion phrase that the project rules ban where a check was possible.",
  "fix": "Where the fact can be checked, the text states the checked fact and how it was checked; where a check failed, the text says what was tried and why it failed.",
  "stopAndAsk": "If the phrase is a quotation or the check could not be done at all, the text stays as it is and the agent tells the user why."
}
```
