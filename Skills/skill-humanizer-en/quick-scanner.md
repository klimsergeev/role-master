# Быстрый сканер: слова и следы AI в английском тексте

Справочник для режима «Аудит», точечной правки и быстрой проверки: списки слов и фраз, технические следы копирования, правило подсчёта. Это уликовый слой: список ничего не доказывает сам и ничего не заменяет, решение по каждому месту принимается по [pattern-catalog.md](pattern-catalog.md) и [false-positives.md](false-positives.md).

Те же списки лежат в машинном виде в [scripts/ai-words.json](scripts/ai-words.json), и их читает сканер. Правка списка выполняется в обоих файлах сразу, иначе ручной проход и скрипт расходятся.

## Как читать списки

- Запись — основа слова или фразы. У глаголов считаются все формы: к `delve` относятся delves, delved, delving; у фраз с сокращением считаются обе записи («it's worth noting» и «it is worth noting»).
- Слово из списка — повод посмотреть на место, а не запрет. Одно совпадение ничего не доказывает. Точный термин, буквальное описание и слово, которое автор любит сам, остаются: «She closed the door quietly so the baby wouldn't wake» — нормальная фраза.
- Синонимы слова-маркера признак не наследуют: если замена маркера вылезла в ту же роль, смотрится она сама, а не её семья.
- Многие слова — маркеры только в одном значении: `highlight` как глагол, `landscape` и `tapestry` как абстрактные существительные, `underscore` как глагол, `boast` в смысле «иметь». Буквальное значение — не признак.
- Список слов имеет возраст: часть слов принадлежит определённому периоду и модели, часть со временем уходит. Датировка — в [detectors-and-sources.md](detectors-and-sources.md).

## Сильные маркеры

Считаются в правиле подсчёта.

**Слова-маркеры** (`vocabulary`): additionally; align with; boast; bolster; crucial; deep dive; delve; emphasize; enduring; enhance; foster; garner; highlight; interplay; intricate; landscape; meticulous; pivotal; quietly; robust; showcase; tapestry; testament; underscore; vibrant

**Раздувание значимости** (`significance`): a crucial, pivotal, vital, significant or key role or moment; is a testament or a reminder; underscores or highlights its importance or significance; reflects broader; symbolizing its ongoing, enduring or lasting; sets the stage for; marks or represents a shift; forms part of the wider; distinction matters or is important because; shaped conversations, discussions or debate about; key turning point; evolving landscape; focal point; indelible mark; deeply rooted

**Уход от «is/are»** (`copula-avoidance`): serves as; stands as; functions as; operates as; holds the distinction of. Простые «has», «is», «are» читаются лучше. Источник помечает часть примеров этого признака устаревшими, а вступительные абзацы статей искажают данные: вес у признака только рядом с другими. Глаголы features, offers, maintains, represents под подозрение попадают только россыпью: сканер их не отмечает, слишком обычные.

**Рекламные слова** (`promotional`): breathtaking; diverse array; exemplify; groundbreaking; in the heart of; must-visit; natural beauty; nestled; renowned; unbeatable

**Ссылки на упоминания и авторитеты** (`attribution-and-notability`): digital presence; experts argue; experts say; independent coverage; industry reports; media outlets; music outlets; business outlets; tech outlets; observers have cited; profiled in; several publications; several sources; social media presence; some critics argue; trade publications

**Опознание по базам и профилям** (`identification-by-sources`): databases, records, listings, filings, materials or profiles identify, list or describe. Сочетание бывает и обычным существительным («records list»): решает, стоит ли за ним утверждение о предмете.

**Поверхностный анализ** (`shallow-analysis`): trailing -ing phrase after a comma; valuable insights; resonates with. Хвост на -ing: через запятую после основной мысли идут highlighting, underscoring, emphasizing, ensuring, reflecting, symbolizing, contributing to, cultivating, fostering, encompassing, enhancing, showcasing, marking, shaping.

**Формула «вызовы и перспективы»** (`challenges-formula`): despite these challenges; faces several challenges; challenges and legacy; future outlook or future prospects

**Противопоставление** (`contrast-framing`): not just, not only or not merely X but Y; it's not X, it's Y; less X, more Y; rather than simply; no X, no Y, just Z; praised X but questioned Y. Обратный порядок «Y rather than X» вынесен в слабые маркеры: сочетание «rather than» обычное. Обрубленное отрицание («No guessing.») и параллель через «however» в соседнем предложении сканер не ищет: их находят при чтении.

**Постановка вместо утверждения** (`staging`): at its core; don't get me wrong; here's the thing; honestly?; i'm not saying; i'm thrilled to announce; in today's fast-paced world; it is crucial to differentiate; it's important to note; it's important to remember; it's worth noting; let that sink in; let's dive in; let's unpack; some might say; that's the real win; the architecture of; the currency of; the deeper issue; this matters because; what really matters

**Стопки оговорок** (`stacked-hedges`): could, might or may combined with potentially, arguably or possibly

## Слабые маркеры

Обычные слова: поодиночке ничего не значат, считаются только когда кучкуются в одном абзаце вместе с сильными.

**Обычные слова** (`common-words`): causal; challenge; clearer; correlate; dependable; echoed; empirical; key; leverage; matters; meaningful; multifaceted; practical; prioritize; steady; universally; valuable. Часть слов этого списка относится к самому новому периоду, и датировка этого периода в источнике помечена как неподтверждённая.

**Слабые рекламные слова** (`promotional-weak`): charming; commitment to; featuring; profound; rich

**Слабые ссылки на упоминания** (`attribution-weak`): cited in; featured in; is listed in; was identified by

**Расплывчатая связь** (`vague-connection`): associated with; connected with or to; in connection or association with; linked to. Нормальные слова для точных научных формулировок; признак — когда за ними нет названной связи.

**Формулы завершения** (`closers`): in summary, in conclusion or to sum up; Overall, or Ultimately, opening a sentence

**Объяснение известного** (`reader`): as we all know; as you know

**Обратное противопоставление** (`contrast-reversed`): rather than, кроме «rather than simply». Источник называет «Y rather than X» особенно частым в новом выводе моделей, но поодиночке сочетание встречается у людей постоянно: считается только россыпью и рядом с другими признаками противопоставления.

## Остатки чата и черновика

Решаются по контексту: в живой переписке «let me know if» и «is there anything else» — нормальные просьбы человека к человеку. Та же фраза в начале или в конце текста, обращённая к тому, кто просил этот текст, — обёртка чата, а она уже однозначный след (см. ниже).

**Остатки чат-бота** (`chat-residue`): as a large language model; as an ai language model; great question; i cannot offer medical advice; i hope this helps; i'm sorry; is there anything else; let me know if; more detailed breakdown; of course!; certainly!; would you like me to; want me to go deeper; you're absolutely right

**Оговорки о границе знаний и источников** (`knowledge-limits`): as of my last knowledge update; based on available information; does not establish that; in the available sources; in the provided sources; in the provided search results; keeps personal details private; maintains a low profile; not publicly available; not widely available; not widely disclosed; not widely documented; readily available sources; should be distinguished from; should be treated as; should not be confused; specific details are limited; up to my last training update. «should be treated as» и «should be distinguished from» обычны в инструкциях и правовых текстах: признак — когда оборот отводит утверждение источника, а не задаёт правило.

**Рассказ о документе** (`document-narration`): compiled from; the table below; was added to replace

## Однозначные следы

Хотя бы один такой след значит, что текст вставлен из интерфейса чат-бота или черновика: проверяется весь текст, пользователю сообщается. Это не доказывает умысла: пользователь мог вставить текст не читая. К однозначным следам относятся метки цитирования, незакрытые заглушки и обёртка чата — реплика ассистента в начале или конце текста, обращённая к заказчику текста («Certainly! Here is…», «Let me know if you want changes»). Остальные фразы группы `chat-residue` и группа `knowledge-limits` решаются по контексту.

**Следы цитирования и чата** (`citation-and-chat-traces`): contentReference, oaicite or oai_citation marker; turn-search style citation marker; utm_source or referrer left by a chatbot; bracketed source marker; Gemini cite or span marker; Grok citation card; Perplexity file or web marker; writing block marker; sandbox link; chatbot URI scheme; vertexaisearch link; leaked reasoning tag

**Заглушки и пометки правки** (`placeholders-and-notes`): bracketed template field; parenthesized template field; date placeholder; URL placeholder; example.com link; editing instruction in an HTML comment; editor, drafting or submission note

Как выглядят эти следы:

- метки ChatGPT: `:contentReference[oaicite:1]{index=1}`, `oai_citation`, `({"attribution":{"attributableIndex":"…"}})`, `turn0search0`, `citeturn0news0`, `iturn0image0`; число, окружённое служебными символами U+EA01 и U+EA02 (их вычищает сканер); слово источника с хвостом `+1` или `+3` («Wikipedia+1») сканер не ищет — его находят при чтении;
- метки Gemini: `[cite: 2, 6]`, `[span_1](start_span)` и `[span_1](end_span)`; подсветка `<mark>…</mark>` — в группе разметки ниже;
- метки Grok: тег `<grok-card …>`, `grok_render_citation_card_json`; DeepSeek: `【85†L261-269】`; Perplexity: `[attached_file:1]`, `[web:1]`, `ppl-ai-file-upload` в адресе; блок `:::writing{variant="document" id="…"}`, в том числе с переведёнными словами разметки; прочие формы: `【4†source】`, `[citation:2]`;
- параметры ссылки `utm_source=chatgpt.com`, `utm_source=openai`, `utm_source=copilot.com`, `referrer=grok.com`;
- ссылка на песочницу `sandbox:/mnt/data/...`, схемы `grok_card://` и `attached_file://`, адрес с `vertexaisearch`;
- незакрытые поля шаблона: `[Your Name]`, `[Year]`, `[Article Title 1]`, `[Describe the section]`, поля в круглых скобках «(Add your channel URL here)», «(If available)», дата `2025-XX-XX`, адреса `INSERT_SOURCE_URL_30`, `INSERT_WEBSITE_URL_HERE`, `PASTE_YOUTUBE_VIDEO_URL_HERE`, ссылки на example.com;
- заметки правки в HTML-комментарии: «Add…», «Check…», «Verify…», «Confirm…» перед публикацией, «…once confirmed», «…after the draft is accepted», «source audit», «Editor note», «Submission note».

Заглушки не заполняются выдумкой: поле остаётся помеченным, пользователю называется, что нужно подставить. Поле или комментарий-подсказка могут прийти из шаблона, сделанного людьми: это всё равно незакрытый черновик, но не довод, что текст писала модель ([false-positives.md](false-positives.md)).

## Разметка в простом тексте

**Markdown** (`markdown-in-plain-text`): bold with double asterisks; heading with number signs; horizontal rule; link in bracket and parenthesis form; code fence; HTML mark tag

Разметка — признак только там, где целевой текст простой: письмо, пост, поле формы. В документе, который должен быть в Markdown, она нормальна. Тройные обратные кавычки вокруг куска обычного текста — один из самых однозначных признаков разметки, вставленной из чата, особенно с пометкой языка вроде `wikitext`. Подсветка `<mark>` остаётся после вставки из Gemini.

## Невидимые символы и особые пробелы

Эти символы — технический след копирования, а не стилистический признак. Источники признаков AI-текста называют из них только служебные символы, которые окружают метки цитирования ChatGPT; остальные символы таблицы источники не называют, и выдают ли их модели на деле, не установлено: в тексте их не видно, а взяться они могут и из редактора, и из сайта. Поэтому скилл чистит их как мусор копирования и ничего не заключает из самого факта, кроме служебных символов меток цитирования.

| Символ | Код | Действие |
|---|---|---|
| Пробел нулевой ширины, нулевой разделитель слов, слитный разделитель | U+200B, U+200C, U+2060 | удалить |
| Метка порядка байтов и неразрывный пробел нулевой ширины | U+FEFF | удалить |
| Метки направления, вложения и изоляты направления | U+200E, U+200F, U+061C, U+202A–U+202E, U+2066–U+2069 | удалить |
| Соединитель нулевой ширины | U+200D | удалить; оставить, если он склеивает эмодзи в одну картинку |
| Служебные символы, оставшиеся от меток цитирования | U+E200–U+E204, U+EA01, U+EA02 | удалить; их наличие — след вставки из чата |
| Неразрывные и узкие пробелы, пробелы фиксированной ширины | U+00A0, U+2002–U+200A, U+202F, U+205F, U+3000 | заменить обычным пробелом |
| Разделители строки и абзаца | U+2028, U+2029 | заменить переводом строки |

- Внутри кода, команд и адресов символы не меняются, а только считаются: правка может сломать код или ссылку.
- Неразрывный пробел, поставленный намеренно (число и единица измерения в вёрстке), в обычной прозе встречается редко; сканер заменяет его и называет число замен, а возвращать ли его, решает автор.
- Ручной проход невидимые символы не находит: при запасном пути пользователю говорится, что эта проверка не выполнена.

## Типографика и оформление: что считать

- Длинное тире, тире с пробелами вокруг, двойной дефис и дефис с пробелами в роли тире: считается частота на сто слов. Знак сам по себе не признак, признак — тире как связка на все случаи, особенно рядом с другими признаками; ориентир — привычка автора, если дан образец. Источник отмечает, что у моделей тире обычно стоит с пробелами, вопреки типографским правилам, которые знает большинство людей, ставящих тире. Источник относит избыток тире к историческим признакам (2022 — сентябрь 2026). Подробнее — в [pattern-catalog.md](pattern-catalog.md).
- Типографские кавычки и апострофы: слабый признак, их ставит автозамена текстовых редакторов. Смешение прямых и изогнутых в одном тексте сканер не считает, его видно при чтении. В новой прозе кавычки приводятся к формату назначения; в прямых цитатах и существующих названиях остаются как есть.
- Символ многоточия: сам не называется признаком; приводится к формату назначения вместе с кавычками.
- Эмодзи в начале строк и хэштеги (больше трёх) сканер считает; жирный в прозе он выводит в группе разметки. Заголовки в Title Case сканер не считает: их ищут вручную; признаки оформления решаются по [pattern-catalog.md](pattern-catalog.md).

## Правило подсчёта

Считаются сильные маркеры; слабые — только как россыпь в одном абзаце. Числового балла и порогов в процентах нет: вердикт формулируется словами.

| Вердикт | Что видно |
|---|---|
| Чисто | Сильных маркеров нет, либо один-два попались отдельно на весь текст; паттерны каталога не повторяются |
| Подозрительно | Сильные маркеры из разных групп стоят рядом в одном абзаце, или один и тот же паттерн каталога повторяется по тексту |
| Вероятно AI | Много разных сильных маркеров, многие по несколько раз, и к ним добавляются паттерны из нескольких категорий каталога |
| Однозначный след | Найден хотя бы один однозначный след: метка цитирования, незакрытая заглушка или обёртка чата вокруг текста |

- Одно-два слова из списка — совпадение; много слов много раз — один из самых сильных признаков.
- Вердикт — оценка вероятности, а не доказательство: признаки указывают, но не доказывают, и ни один из них не решает дело в одиночку. Вердикт не опирается только на сканер, только на ритм или только на детектор.
- Артефакт даёт вердикт сразу; пользователю при этом сообщается, что текст вставлен из чата, а не то, что автор в чём-то виноват.
- Ритм, тон и структуру оценивают по [pattern-catalog.md](pattern-catalog.md) и проходом «прочитать вслух» из [workflow.md](workflow.md), а не подсчётом слов.
