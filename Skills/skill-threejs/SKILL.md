---
name: skill-threejs
description: >
  Справочник и процедуры работы с библиотекой Three.js текущего выпуска r187: подключение и минимальное приложение, рендереры WebGLRenderer и WebGPURenderer, управление цветом, сцена и камеры, геометрии и instancing, материалы и текстуры, свет, тени и окружение, шейдеры на GLSL и язык TSL с узловыми материалами и compute, загрузчики и glTF, анимация, управление камерой и выбор объектов лучом, постобработка, дополнения, производительность, освобождение ресурсов, отладка и перенос кода со старых версий. Агент пишет, правит и отлаживает код Three.js по файлам скилла, а не по памяти о старом API.
when_to_use: >
  Когда в задаче есть Three.js, three.js, THREE, WebGL или WebGPU в браузере с этой библиотекой. Примеры запросов: «подключи three», «собери сцену на three.js», «перенеси код на WebGPURenderer», «напиши ShaderMaterial», «напиши материал на TSL», «загрузи glTF с Draco», «сцена темнее, чем должна быть», «утечка памяти в three», «outputEncoding не найден», «Geometry is not a constructor», «обнови three со старой версии». Не для React Three Fiber и других обёрток.
version: 1.0.0
created: 2026-12-14
---

# Three.js

## Назначение

Скилл ведёт работу с библиотекой Three.js выпуска r187 (пакет `0.187.0`): написание, правка, отладка и перенос кода — от подключения до шейдеров, ресурсов и перехода со старых версий. Код пишется по файлам скилла, а не по памяти о прежних версиях API.

## Принципы

1. Текущий выпуск — r187. Записи о выпуске r188 помечены как изменения следующего выпуска: в проекте на r187 они ещё не действуют.
2. До первой строки кода определить версию `three` в проекте (`package.json`, адреса в import map) и рендерер: WebGLRenderer или WebGPURenderer. От них зависят импорты, материалы, шейдеры и постобработка.
3. Все импорты библиотеки и дополнений — одной версии и с одного адреса.
4. WebGL 1 не поддерживается с r163. WebGLRenderer работает на WebGL 2 и остаётся основным для обычных приложений; WebGPURenderer экспериментальный, у него есть ограничения.
5. Вопросы об API, версиях, рендерерах, шейдерах, ассетах, производительности и отладке кода Three.js ведёт этот скилл. Замысел сцены, стиль, готовые рецепты и осмотр кадров в него не входят.
6. Обёртки над библиотекой (React Three Fiber и подобные) вне охвата: правила ниже относятся к самой библиотеке.
7. Если нужной величины, имени или поведения нет в файлах скилла, в ответе пишется «не установлено»; догадка вместо факта запрещена.

## Таблица маршрутизации

> Читай файлы под задачу, а не скилл целиком. Колонка «Обязательно» — открыть до начала работы. Колонка «Читать, если» — открыть, когда условие выполнено; условие проверяется по задаче, а не по желанию. Файлы с пометкой `(справочник)` устроены как таблицы для точечного поиска — в них допустим поиск нужной строки вместо чтения целиком.

| Задача | Обязательно | Читать, если |
|---|---|---|
| Подключить Three.js и собрать минимальное приложение | [setup.md](setup.md) | если рендерер — WebGPURenderer: [renderers.md](renderers.md) |
| Настроить рендерер: параметры, размер, цвет на выходе, тональная компрессия | [renderers.md](renderers.md) (справочник), [color-management.md](color-management.md) | если сцена переводится с WebGLRenderer на WebGPURenderer: [webgpu-porting.md](webgpu-porting.md) |
| Перевести код с WebGLRenderer на WebGPURenderer | [webgpu-porting.md](webgpu-porting.md), [renderers.md](renderers.md) (справочник) | если в коде ShaderMaterial, RawShaderMaterial или `onBeforeCompile`: [glsl-shaders.md](glsl-shaders.md), [tsl.md](tsl.md); если в коде EffectComposer: [postprocessing.md](postprocessing.md) |
| Собрать сцену: объекты, иерархия, слои, камеры, фон, туман | [scene-and-cameras.md](scene-and-cameras.md) (справочник) | если нужны векторы, матрицы, кватернионы, углы Эйлера или ограничивающие объёмы: [math.md](math.md) (справочник) |
| Построить геометрию, отрисовать много копий | [geometry.md](geometry.md) (справочник) | если объектов сотни и больше: [performance.md](performance.md) |
| Настроить материал | [materials.md](materials.md) (справочник), [color-management.md](color-management.md) | если у материала есть карты: [textures.md](textures.md) (справочник); если рендерер — WebGPURenderer: [webgpu-porting.md](webgpu-porting.md); если материал узловой или его логика задаётся на TSL: [tsl.md](tsl.md) |
| Настроить текстуру | [textures.md](textures.md) (справочник), [color-management.md](color-management.md) | если текстура сжатая (KTX2, DDS, KTX, PVR) или HDR: [loaders.md](loaders.md) |
| Настроить свет, тени, окружение | [lights-and-shadows.md](lights-and-shadows.md) | если тени отбрасывают несколько источников или точечный источник: [performance.md](performance.md); если рендерер — WebGPURenderer: [webgpu-porting.md](webgpu-porting.md) |
| Написать свой шейдер на GLSL | [glsl-shaders.md](glsl-shaders.md), [color-management.md](color-management.md) | если рендерер — WebGPURenderer: [tsl.md](tsl.md) |
| Написать узловой материал или compute-шейдер на TSL | [tsl.md](tsl.md), [renderers.md](renderers.md) (справочник) | если переносится шейдер на GLSL: [glsl-shaders.md](glsl-shaders.md), [webgpu-porting.md](webgpu-porting.md) |
| Загрузить модель, текстуру или HDR | [loaders.md](loaders.md) | если в модели есть анимации: [animation.md](animation.md); если HDR идёт в окружение, в модели есть источники света или модель масштабируется: [lights-and-shadows.md](lights-and-shadows.md) |
| Проиграть, смешать или собрать анимацию | [animation.md](animation.md) | если модель загружается из файла: [loaders.md](loaders.md) |
| Управлять камерой, двигать объекты, выбирать объекты указателем | [controls-and-picking.md](controls-and-picking.md) | если выбираются экземпляры InstancedMesh или BatchedMesh: [geometry.md](geometry.md) (справочник) |
| Добавить постобработку | [postprocessing.md](postprocessing.md), [color-management.md](color-management.md) | если рендерер — WebGPURenderer: [tsl.md](tsl.md) |
| Найти дополнение под задачу | [addons.md](addons.md) (справочник) | если найденное дополнение — загрузчик: [loaders.md](loaders.md); если найденное дополнение — управление: [controls-and-picking.md](controls-and-picking.md) |
| Ускорить отрисовку | [performance.md](performance.md) | если в `renderer.info` растёт число геометрий, текстур или программ: [disposal.md](disposal.md) |
| Освободить ресурсы | [disposal.md](disposal.md) | — |
| Найти причину ошибки или неверной картинки | [debugging.md](debugging.md) | если картинка темнее или светлее ожидаемой: [color-management.md](color-management.md); если консоль сообщает об устаревшем, удалённом или неизвестном API: [migration.md](migration.md), [migration-table.md](migration-table.md) (справочник) |
| Перенести код со старой версии на текущую | [migration.md](migration.md), [migration-table.md](migration-table.md) (справочник) | если в коде `outputEncoding`, `encoding`, `sRGBEncoding`, `physicallyCorrectLights` или `useLegacyLights`: [color-management.md](color-management.md), [lights-and-shadows.md](lights-and-shadows.md); если в коде класс Geometry или скрипты examples/js: [geometry.md](geometry.md) (справочник), [setup.md](setup.md) |

## Рабочий процесс

### Шаг 1: Определить версию и рендерер

Найти версию `three` в `package.json` или в адресах import map и выяснить, какой рендерер создаётся в коде. Версия ниже r187:
- пользователь просит перенести или обновить проект — строка таблицы «Перенести код со старой версии на текущую»;
- такой просьбы нет — проект остаётся на своей версии, `three` не обновлять. Файлы скилла описывают r187, поэтому каждое имя API из них сверить по [migration-table.md](migration-table.md): строка с выпуском новее версии проекта означает, что в проекте остаётся прежний вид, а нового нет. Класса, которого нет в таблице, она не гарантирует: наличие API в версии проекта проверить по установленному пакету, иначе назвать «не установлено» и сказать пользователю о расхождении версий.

Рендерер не создан и пользователь его не назвал — по умолчанию WebGLRenderer.

### Шаг 2: Выбрать строку таблицы

Найти по задаче строку таблицы маршрутизации, открыть файлы колонки «Обязательно» и проверить каждое условие колонки «Читать, если». Задача из нескольких строк — выполнить строки по очереди.

### Шаг 3: Написать или исправить код

Брать имена, параметры и умолчания из открытых файлов. Ячейка «не установлено» означает, что значение скиллу неизвестно: сказать об этом, а не подставлять своё.

### Шаг 4: Сверить перед отдачей

- Цветовое пространство каждой текстуры соответствует её роли (цветовые карты — `SRGBColorSpace`, данные освещения: `envMap`, `lightMap`, HDR — `LinearSRGBColorSpace`, прочие карты данных — `NoColorSpace`).
- После правки данных выставлены флаги обновления: `needsUpdate` у материала и текстуры, `instanceMatrix.needsUpdate` и `instanceColor.needsUpdate` у InstancedMesh.
- После правки параметров камеры вызван `updateProjectionMatrix()`.
- У OrbitControls с затуханием или автовращением `update()` стоит в цикле отрисовки.
- Для всего, что создавалось и перестаёт быть нужным, есть `dispose()`.
- Импорты одной версии, а у WebGPURenderer — из `three/webgpu` и `three/tsl`.

### Шаг 5: При ошибке или неверной картинке

Открыть [debugging.md](debugging.md) и идти по таблице симптомов.

## Что НЕ делать

- Не писать для проекта на r187 по памяти о старых версиях (для проекта на старой версии — по шагу 1 рабочего процесса): `Geometry`, `Face3`, `*BufferGeometry` (например `BoxBufferGeometry`), `outputEncoding`, `Texture.encoding`, `sRGBEncoding`, `physicallyCorrectLights`, `useLegacyLights`, `PCFSoftShadowMap`, скрипты `examples/js`, `build/three.js`, `Clock` в новом коде, `PostProcessing` вместо `RenderPipeline`. Замены — в [migration-table.md](migration-table.md).
- Не называть r188 текущим выпуском и не применять его изменения к проекту на r187.
- Не использовать ShaderMaterial, RawShaderMaterial, `onBeforeCompile` и EffectComposer с WebGPURenderer: они им не поддерживаются.
- Не вызывать `renderer.setPixelRatio( window.devicePixelRatio )`: фактический размер буфера расходится с запрошенным, что ломает постобработку, снимки экрана и выбор по буферу. Размер считается по схеме из [setup.md](setup.md).
- Не вызывать `render()` у WebGPURenderer до завершения инициализации.
- Не смешивать адреса и версии: ни одна часть библиотеки или дополнений не берётся с другой версии или другого CDN.
- Не оставлять без `dispose()` геометрии, материалы, текстуры и цели отрисовки, которые больше не нужны.
- Не отвечать по обёрткам вроде React Three Fiber.
- Не заполнять неизвестное догадкой: писать «не установлено».

## Примеры

### Пример 1: Типовой сценарий

**Запрос:** «Покажи модель glTF с окружением и вращением мышью на three.js».

**Маршрут:** строки «Подключить Three.js и собрать минимальное приложение» ([setup.md](setup.md)), «Загрузить модель, текстуру или HDR» ([loaders.md](loaders.md)), «Настроить свет, тени, окружение» ([lights-and-shadows.md](lights-and-shadows.md)) и «Управлять камерой, двигать объекты, выбирать объекты указателем» ([controls-and-picking.md](controls-and-picking.md)); условие «если в модели есть анимации» проверяется по файлу модели, условие про WebGPURenderer не выполнено.

**Результат:** приложение на WebGLRenderer: GLTFLoader с настроенным Draco при сжатых мешах, окружение из RoomEnvironment или HDR через `scene.environment`, OrbitControls с `update()` в цикле, подгонка размера по размеру canvas, `dispose()` при смене модели.

### Пример 2: Старый код

**Запрос:** «Проект на three r120 падает: `Geometry is not a constructor`, цвета не те».

**Маршрут:** строка «Перенести код со старой версии на текущую»: [migration.md](migration.md), [migration-table.md](migration-table.md); выполнено условие про `outputEncoding` и Geometry, поэтому ещё [color-management.md](color-management.md), [lights-and-shadows.md](lights-and-shadows.md), [geometry.md](geometry.md) и [setup.md](setup.md).

**Результат:** шаги переноса примерно по десять выпусков, замена `Geometry` на `BufferGeometry`, `outputEncoding` на `outputColorSpace`, цветовых пространств текстур, скриптов `examples/js` на модули, пересчёт интенсивности света после r155; перечень изменений со ссылками на строки таблицы.

### Пример 3: Перевод шейдера на WebGPURenderer

**Запрос:** «Перенеси сцену с ShaderMaterial на WebGPURenderer».

**Маршрут:** строка «Перевести код с WebGLRenderer на WebGPURenderer»: [webgpu-porting.md](webgpu-porting.md), [renderers.md](renderers.md); выполнено условие про ShaderMaterial, поэтому ещё [glsl-shaders.md](glsl-shaders.md) и [tsl.md](tsl.md).

**Результат:** импорты из `three/webgpu` и `three/tsl`, инициализация через `setAnimationLoop` или `await renderer.init()`, ShaderMaterial заменён узловым материалом с теми же входами на TSL, классические материалы оставлены как есть; в ответе список неустановленного (например, полный перечень неподдерживаемых свойств).
