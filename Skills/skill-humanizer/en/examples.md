# Примеры «до/после» и формат выдачи аудита

Образцы для калибровки: как выглядит правка в разных типах текста и как выглядит выдача режима «Аудит». В каждом примере «после» использует только факты из «до»: нужной детали нет — фраза упрощается, а не обрастает выдумкой.

## Пост в профессиональной сети (высокая интенсивность)

**Было:**

> I'm thrilled to announce that after three years at Northwind Logistics, I'm starting a new chapter! 🚀 It's not just a job change — it's a journey of growth. Along the way I've learned that great teams are the tapestry of trust, communication, and shared vision. Let that sink in. Thoughts? #leadership #growth #newbeginnings #teamwork #inspiration

**Стало:**

> After three years at Northwind Logistics, I'm changing jobs. What I'm taking with me is what the team taught me: great teams run on trust, communication and a shared sense of where they're going.

Что изменено: убран разгон («I'm thrilled to announce»), противопоставление «not just… it's», образ «tapestry», строка-афоризм и вопрос-приманка, пять хэштегов и эмодзи. Факты остались: три года, название компании, смена работы, мысль о доверии, общении и общем видении. Если пользователю нужны хэштеги, он скажет об этом сам.

## Экспертная колонка (высокая интенсивность)

**Было:**

> In today's fast-paced world, data privacy plays a pivotal role in shaping the digital landscape. It's important to note that regulations such as GDPR serve as a testament to growing global awareness, highlighting the need for robust compliance frameworks. Experts say that organizations must prioritize transparency, accountability, and trust. Ultimately, the future of privacy is not just about technology — it's about people.

**Стало:**

> GDPR is one sign of growing global awareness of data privacy, and it pushes organizations toward strong compliance frameworks. Experts say organizations must put transparency, accountability and trust first. Privacy is about people as well as technology.

Что изменено: убраны вступление-штамп, «plays a pivotal role», «serve as a testament», хвост «highlighting», «robust» заменено на «strong», противопоставление и формульная концовка заменены прямым утверждением той же силы. Ссылка на неназванных экспертов оставлена: убрать её значило бы выдать чужое утверждение за вывод автора. Пользователю сообщается, что ссылка размыта; есть настоящий источник — его нужно назвать.

## Деловое письмо (средняя интенсивность)

**Было:**

> Hi Maria,
>
> I hope this email finds you well! I am writing to reach out and touch base regarding the Q3 invoice, which is, as you know, due by October 15. Please do not hesitate to reach out should you have any questions or require any further clarification. I remain committed to ensuring a seamless and efficient payment process.

**Стало:**

> Hi Maria,
>
> I hope you're well. I'm writing about the Q3 invoice, which is due October 15. If you have questions, reply here and I'll answer them.

Что изменено: убраны раздутые связки, «as you know» и пустое обязательство про «seamless and efficient» (если за ним стоит настоящее обещание, пользователю нужно назвать, что именно он сделает). Вежливое приветствие и срок остались: формальный регистр и сроки не правятся.

## Документация (низкая интенсивность)

**Было:**

> ## Configuration
>
> This section serves as a comprehensive guide to the configuration options. Configuring the cache is a crucial step in ensuring optimal performance. Set `cache_ttl` to the number of seconds a cache entry stays valid. The default is 300.

**Стало:**

> ## Configuration
>
> This section lists the configuration options. Set `cache_ttl` to the number of seconds a cache entry stays valid. The default is 300.

Что изменено: убрано только пустое («crucial step», «optimal performance») и раздутое «comprehensive guide». Заголовок, код, значение по умолчанию и структура остались; голос и шутки в документацию не добавлялись.

## Юридический текст (минимальная интенсивность)

**Было:**

> Certainly! Here is the revised clause:
>
> 7.2 The Supplier shall deliver the Goods to the Buyer's premises not later than 30 days after receipt of the Purchase Order, save where delay results from circumstances beyond the Supplier's reasonable control.
>
> Let me know if you would like any further changes!

**Стало:**

> 7.2 The Supplier shall deliver the Goods to the Buyer's premises not later than 30 days after receipt of the Purchase Order, save where delay results from circumstances beyond the Supplier's reasonable control.

Что изменено: удалена обёртка чата до и после пункта. Формулировка пункта не тронута: она имеет юридическую силу. Пользователю сообщается, что обёртка была.

## Цитата внутри текста

**Было:**

> At the launch, the CEO said, "We aren't just building a product—we're building a movement," and the room applauded. It was, honestly, a truly pivotal moment for the company.

**Стало:**

> At the launch, the CEO said, "We aren't just building a product—we're building a movement," and the room applauded. That moment was important for the company.

Что изменено: цитата осталась посимвольно, хотя в ней есть противопоставление и длинное тире: цитата — чужой текст. Правке подверглась только фраза автора: убраны «honestly» и «truly pivotal moment». «That moment was important for the company» сохраняет утверждение о значимости без раздувания; если конкретная причина известна пользователю, её лучше назвать.

## Формат выдачи режима «Аудит»

На посте из первого примера аудит не переписывает текст, а выдаёт находки: категория каталога, цитата, что делать.

```
Находки
1. Разгон перед мыслью: "I'm thrilled to announce that..." - начать с самой новости
2. Противопоставление: "It's not just a job change - it's a journey of growth" - назвать факт без отрицания
3. Слово-маркер: "tapestry of trust, communication, and shared vision" - сказать, что именно автор вынес
4. Однострочная концовка: "Let that sink in." - убрать
5. Вопрос-приманка: "Thoughts?" - убрать или спросить настоящее
6. Оформление: пять хэштегов и эмодзи в начале - оставить один-два или убрать

Приоритет: сначала 1-2 (постановка), затем 4-5, затем оформление.
Вердикт: вероятно AI - несколько разных сильных маркеров рядом и паттерны из двух категорий.
Что не тронуто: факты (три года, Northwind Logistics, смена работы).
```

В аудите числового балла и «процента AI» нет: вердикт — словами по правилу подсчёта из [quick-scanner.md](quick-scanner.md). Находки по юридическому тексту и цитатам только перечисляются, правка не предлагается.
