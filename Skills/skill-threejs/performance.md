# Производительность

## Назначение

Процедура ускорения отрисовки: сокращение вызовов отрисовки, LOD, отсечение, порядок отрисовки, предкомпиляция шейдеров, плотность пикселей, цена теней, размер и сжатие текстур, чтение `renderer.info`.

## Порядок работы

1. Снять `renderer.info` (раздел ниже): число вызовов отрисовки, треугольников, геометрий, текстур, программ. Начинать с самого большого числа.
2. Много вызовов отрисовки → раздел «Вызовы отрисовки».
3. Большая нагрузка по пикселям → «Плотность пикселей» и «Тени».
4. Рывки при первом появлении объекта → «Предкомпиляция шейдеров».
5. Растёт число геометрий, текстур или программ → [disposal.md](disposal.md).

## Вызовы отрисовки

Каждый `Mesh` — один или несколько запросов отрисовки со своими накладными расходами. Выбор способа:

| Случай | Способ | Заметки |
|---|---|---|
| Много статичных объектов, которые можно объединить (деревья, камни, забор, воксельные кубы) | слияние геометрий в один `Mesh` через `BufferGeometryUtils.mergeGeometries( geometries, false )` | один меш и один материал; цвет каждой части — через цветовой атрибут вершин и `vertexColors: true`; отдельную часть двигать неудобно |
| Копии одной геометрии с одним материалом, разные преобразования | `InstancedMesh` | см. [geometry.md](geometry.md) |
| Разные геометрии с одним материалом | `BatchedMesh` | см. [geometry.md](geometry.md) |

Официального правила выбора между тремя способами нет: эти назначения — факты о классах, а не рекомендация. Предела числа вызовов отрисовки документация не называет.

```js
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';

const merged = BufferGeometryUtils.mergeGeometries( geometries, false );
scene.add( new THREE.Mesh( merged, material ) );
```

`BufferGeometryUtils.mergeBufferGeometries()` называется `mergeGeometries()` с r151.

## LOD, отсечение, порядок

- `LOD` (наследует `Object3D`) подменяет объекты по расстоянию. `addLevel( object, distance = 0, hysteresis = 0 )`: уровень действует начиная с расстояния; `hysteresis` — доля расстояния, гасящая мерцание на границе. `levels` — массив `{ object, distance, hysteresis }`; `autoUpdate` — `true` (WebGLRenderer вызывает `update( camera )` у каждого такого `LOD` при каждом `render()`; при `false` вызывать `update( camera )` в цикле); `getObjectForDistance( distance )`; `removeLevel( distance )`. Расстояние — между камерой и мировыми позициями LOD, делённое на `camera.zoom`; луч проверяет только активный уровень. `LOD` на каждую копию повторяющегося объекта добавляет это обновление на каждую копию и вызовов отрисовки не убирает: каждая копия остаётся своим мешем, а `InstancedMesh` рисует все копии одним вызовом.
- Отсечение по пирамиде видимости: `Object3D.frustumCulled` по умолчанию `true`; `InstancedMesh.frustumCulled` — `true` (с r151), по ограничивающей сфере, которая считается при необходимости; `BatchedMesh.perObjectFrustumCulled` — `true`.
- Порядок: `Object3D.renderOrder` — `0`, переопределяет порядок графа сцены, непрозрачные и прозрачные сортируются независимо; у `Group` отрисовываются вместе все потомки; от меньшего к большему. `WebGLRenderer.sortObjects` — `true`; у WebGPURenderer сортировка помогает прозрачным объектам, но работает не во всех случаях, приложение может её отключить и взять прозрачность на себя. `BatchedMesh.sortObjects` — `true` (прозрачные — от дальних к ближним, остальные — от ближних к дальним).
- Обновление матриц: `matrixAutoUpdate` и `matrixWorldAutoUpdate` по умолчанию `true`; у статичных объектов можно задать `false` и обновлять матрицы самому. У WebGPURenderer есть `Object3D.static`: объект после первой отрисовки не меняется.
- Отрисовка по требованию: если сцена не меняется, `render()` вызывать только при изменениях; у WebGPURenderer сначала `await renderer.init()`. В WebGLRenderer параметр `canvas` принимает и OffscreenCanvas.

## Предкомпиляция шейдеров

- `WebGLRenderer.compile( scene, camera, targetScene = null )` компилирует все материалы сцены с камерой до первой отрисовки; возвращает `Set<Material>`.
- `WebGLRenderer.compileAsync( scene, camera, targetScene = null )` — асинхронная версия; использует `KHR_parallel_shader_compile`, если доступно, опрашивая каждые 10 мс; возвращает Promise, который выполняется, когда сцену можно рисовать без остановки на компиляции.
- WebGPURenderer: `compileAsync( scene, camera, targetScene = null, onProgress = null )` предкомпилирует материалы (и готовит ресурсы геометрии и compute-конвейеры), возвращает Promise; если первый аргумент — 3D-объект, `targetScene` — сцена, в которую он будет добавлен, с уже настроенными светом и окружением. Метода `compile` у этого рендерера нет; сначала инициализация (`init()`), иначе `render()` бросит исключение.
- Освобождённая и снова использованная геометрия, материал, текстура или цель восстанавливается движком без ошибки, но кадр может замедлиться, особенно при пересборке шейдеров.

## Плотность пикселей

- Ничего не делать с плотностью — значит рендерить в масштабе 1 и держать нагрузку на GPU низкой; у телефона с плотностью 3 это в девять раз меньше пикселей, и для тяжёлых приложений это часто лучший выбор.
- `renderer.setPixelRatio( window.devicePixelRatio )` настоятельно не советуется (фактический размер буфера расходится с запрошенным). Рекомендуемая схема — умножение размеров canvas на `window.devicePixelRatio` в функции подгонки и `renderer.setSize( width, height, false )`, с потолком числа пикселей (по умолчанию `3840 * 2160`); код — [setup.md](setup.md).
- Внутренняя плотность WebGLRenderer по умолчанию `1`.

## Тени

- Каждый источник с тенью заново рисует сцену со своей точки: пять источников с тенью дают шесть отрисовок сцены (с основной), а один `PointLight` рисует сцену шесть раз, по грани куба. Точечные источники — самые дорогие.
- Способы снижения: один направленный источник с тенью, запечённый свет (карты освещённости и окклюзии: быстро, но статично), ненастоящие тени.
- Размер карты по умолчанию 512 x 512 (`light.shadow.mapSize`): держать минимально достаточным; предел — `renderer.capabilities.maxTextureSize`. Меньшая область теневой камеры даёт более чёткие тени.
- Тени бросают только `DirectionalLight`, `PointLight`, `SpotLight`. `shadowMap.enabled` — `false`, `autoUpdate` — `true` (перерисовка каждый кадр), `needsUpdate` — `false` (рисуется при `true`, если `autoUpdate` выключен), `type` — `PCFShadowMap`. `PCFSoftShadowMap` у WebGLRenderer устарел, у WebGPURenderer убран (в обоих случаях брать `PCFShadowMap`; подробности — [lights-and-shadows.md](lights-and-shadows.md)); `VSMShadowMap` не поддерживается для точечных источников. `castShadow` и `receiveShadow` у объектов — `false`.

## Текстуры

- Память — `width * height * 4 * 1.33` байт независимо от формата файла; JPG не экономит память относительно PNG; держать размеры небольшими ([textures.md](textures.md)).
- Сжатые GPU-форматы через `KTX2Loader`: транскодирование в воркерах в формат по возможностям устройства (BC, ASTC, ETC, PVRTC), запасной вариант — несжатый RGBA; требуется WebAssembly; `setTranscoderPath()`, `setWorkerLimit()`, `detectSupport( renderer )` до загрузки; размеры для ETC1S и UASTC кратны четырём, для PVRTC — степень двойки ([loaders.md](loaders.md)).
- `LinearMipmapLinearFilter` читает 8 пикселей на выборку и дороже, особенно на мобильных.
- `transmissionResolutionScale` рендерера можно снизить при `MeshPhysicalMaterial.transmission`.
- Логарифмический буфер глубины (`logarithmicDepthBuffer`) отключает ранний тест фрагментов и может снизить скорость; `reversedDepthBuffer` быстрее и точнее.

## Чтение `renderer.info`

### WebGLRenderer

- `memory.geometries`, `memory.textures`.
- `render.frame`, `render.calls`, `render.triangles`, `render.points`, `render.lines`.
- `programs` — массив скомпилированных шейдерных программ.
- `autoReset` — `true`: счётчики сбрасываются при каждом `render()`. `reset()` обнуляет `render.calls`, `render.triangles`, `render.points`, `render.lines` (не `render.frame`). При нескольких проходах за кадр: `renderer.info.autoReset = false` и `renderer.info.reset()` в конце кадра.

### WebGPURenderer

- Верхний уровень: `autoReset` (`true`; при `false` вызывать `renderer.info.reset()`), `frame` (номер кадра), `calls` (вызовы отрисовки и вычислений с начала работы), `resources` (множество записей отслеживаемых ресурсов с `type`, `name`, `size`, `creator`), `currentCall`.
- `render`: `calls` (с начала работы), `frameCalls`, `drawCalls`, `triangles`, `points`, `lines` (текущий кадр).
- `compute`: `calls` (с начала работы), `frameCalls` (текущий кадр).
- `memory`: счётчики `attributes`, `geometries`, `indexAttributes`, `indirectStorageAttributes`, `programs`, `readbackBuffers`, `renderTargets`, `storageAttributes`, `textures`, `uniformBuffers`; размеры в байтах `attributesSize`, `indexAttributesSize`, `indirectStorageAttributesSize`, `programsSize`, `readbackBuffersSize`, `storageAttributesSize`, `texturesSize`, `uniformBuffersSize`; `total` в байтах. У `renderTargets` есть счётчик, но нет поля размера.
- `reset()` обнуляет метрики кадра; `dispose()` — полный сброс, включая память.

## Примеры

### Пример 1: тысячи объектов — просадка кадров

**Вход:** `renderer.info.render.calls` около 4000, сцена статична.

**Результат:** объекты с общим материалом объединены `mergeGeometries`; повторяющиеся — в `InstancedMesh`; вызовы отрисовки пересчитаны после правки.

### Пример 2: подвисание при появлении объекта

**Вход:** при первом показе сложного объекта кадр зависает на сотни миллисекунд.

**Результат:** `await renderer.compileAsync( scene, camera )` до показа (у WebGPURenderer — после `await renderer.init()`).
