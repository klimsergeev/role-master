# Отладка

## Назначение

Процедура поиска причин ошибок и неверной картинки: таблица симптомов, классы-помощники, настройки проверки шейдеров, Inspector и чтение `renderer.info`.

## Порядок

1. Открыть консоль браузера: ошибки шейдеров, предупреждения об устаревшем и ошибки загрузки.
2. ЕСЛИ консоль сообщает об устаревшем, удалённом или неизвестном API → ТО [migration.md](migration.md) и [migration-table.md](migration-table.md).
3. Найти симптом в таблице ниже и проверить причину.
4. Если причина не найдена — включить помощников и `renderer.info`, сузить сцену до минимума.

## Таблица симптомов

| Симптом | Что проверить |
|---|---|
| Ничего не видно | камера и объект в одной точке (объекты добавляются в начало координат: камеру отодвинуть, например `camera.position.z = 5`); `near` больше `0` и меньше `far`; объект не вне пирамиды видимости; `visible`; слои камеры и объекта (`camera.layers.test( object.layers )`); у перспективной камеры `near = 0` недопустим |
| Сцена темнее ожидаемой | нет перевода в sRGB на выходе; у цветовых текстур не задан `SRGBColorSpace`; свои шейдеры без `colorspace_fragment`; для `MeshStandardMaterial` не задано окружение или свет ([color-management.md](color-management.md)) |
| Сцена светлее ожидаемой | двойной перевод цвета (например, с постобработкой): ручное преобразование и `OutputPass` вместе |
| Тёмная после обновления с версии ниже r155 | изменились единицы света ([lights-and-shadows.md](lights-and-shadows.md)) |
| Объект чёрный при `MeshStandardMaterial` | нет источников света и окружения (`scene.environment`); для лучшего результата окружение задаётся всегда; `MeshBasicMaterial` и `MeshMatcapMaterial` от света не зависят |
| Нет теней | `renderer.shadowMap.enabled`, `light.castShadow`, `mesh.castShadow`, `mesh.receiveShadow`; источник — `DirectionalLight`, `PointLight` или `SpotLight`; `DirectionalLight.target` добавлен в сцену; область теневой камеры (`CameraHelper`); объекты не ближе `near` и не дальше `far` теневой камеры; тип `VSMShadowMap` для точечных источников не поддерживается |
| Рябь на тенях | `normalBias` и `bias` ([lights-and-shadows.md](lights-and-shadows.md)) |
| Прозрачность мерцает или рисуется в неверном порядке | `depthWrite`, `renderOrder`, `sortObjects`; `alphaTest` или `alphaHash` вместо смешивания |
| Грань не видна | `Material.side`: по умолчанию `FrontSide`; для обеих сторон `DoubleSide`; направление нормалей и порядок вершин |
| Текстура не обновилась | `texture.needsUpdate = true`; после первого использования размер, формат и тип менять нельзя |
| Текстура выглядит не так | `colorSpace`, `flipY` (не действует с `ImageBitmap`), `wrapS` и `wrapT` при `repeat` больше `1` |
| Экземпляры не обновляются | `instanceMatrix.needsUpdate` и `instanceColor.needsUpdate`; `count` не выше значения конструктора |
| Меш исчезает при перемещении экземпляров или вершин | устаревший ограничивающий объём: `computeBoundingSphere()` и `computeBoundingBox()` после изменений; `frustumCulled` |
| Затухание OrbitControls не работает | `controls.update()` в цикле отрисовки |
| Луч не попадает | граням ли обращена сторона к лучу (`DoubleSide`); слои `raycaster.layers`; координаты нормализованы в диапазон `[-1, 1]`; `recursive`; пороги `Points` и `Line` ([controls-and-picking.md](controls-and-picking.md)) |
| Ошибка на WebGPURenderer до первого кадра | `render()` или `compute()` вызван до инициализации: `setAnimationLoop` или `await renderer.init()` |
| ShaderMaterial или `onBeforeCompile` не работают на WebGPURenderer | они не поддерживаются: [webgpu-porting.md](webgpu-porting.md) |
| Чёрная картинка или ошибка проверки в каждом кадре после освобождения окружения | освобождённая текстура окружения: PMREM не пересоздаётся |
| Память растёт | `renderer.info.memory` и `info.programs`: [disposal.md](disposal.md) |
| Картинка слишком тяжёлая | [performance.md](performance.md) |
| Прозрачные широкие линии на WebGPURenderer | `Line2NodeMaterial` фиксирует `NoBlending` |

## Помощники

Основные (экспорт из `three`):

| Класс | Что показывает |
|---|---|
| `ArrowHelper` | стрелка направления (`dir`, `origin`, `length`, `color` по умолчанию `0xffff00`, `headLength`, `headWidth`) |
| `AxesHelper` | оси X, Y, Z цветными линиями; `size` по умолчанию `1` |
| `Box3Helper` | визуализация `Box3`; цвет по умолчанию `0xffff00` |
| `BoxHelper` | каркас прямоугольника по мировым осям вокруг объекта; цвет `0xffff00` |
| `CameraHelper` | пирамида видимости камеры; добавить в сцену и вызывать `update()`, когда меняются положение или проекция камеры |
| `DirectionalLightHelper` | плоскость и линия положения и направления `DirectionalLight`; `size` `1`, цвет по умолчанию берётся у света |
| `GridHelper` | сетка линий: `size` 10, `divisions` 10, `color1` `0x444444` (центральная линия), `color2` `0x888888` |
| `HemisphereLightHelper` | сферический меш для `HemisphereLight`; `size` `1` |
| `PlaneHelper` | положение и ориентация `Plane`; `size` 1, цвет `0xffff00` |
| `PointLightHelper` | каркасная сфера в положении `PointLight`; `sphereSize` `1` |
| `PolarGridHelper` | полярная сетка: `radius` 10, `sectors` 16, `rings` 8, `divisions` 64 |
| `SkeletonHelper` | линии от каждой кости к родителю (по умолчанию сине-зелёные) |
| `SpotLightHelper` | конус освещаемой области `SpotLight` |

Из дополнений (`three/addons/helpers/`):

| Класс | Что показывает |
|---|---|
| `AnimationPathHelper` | траектория положения анимированного объекта по ключам `AnimationClip` |
| `LightProbeGridHelper`, `LightProbeGridHelperWebGL` | сфера в каждом зонде сетки световых зондов, закрашенная сферическими гармониками L2 |
| `LightProbeHelper`, `LightProbeHelperGPU` | помощники `LightProbe`; в r188 устарели и ничего не рисуют |
| `OctreeHelper` | визуализация `Octree` |
| `PositionalAudioHelper` | направленный конус позиционного звука |
| `RapierHelper` | контуры коллайдеров мира Rapier |
| `RectAreaLightHelper` | положение и размер прямоугольного света; добавляется потомком света |
| `TextureHelper`, `TextureHelperGPU` | показывают текстуру любого типа плоскостью или коробкой |
| `VertexNormalsHelper` | линии нормалей вершин (у геометрии должны быть нормали) |
| `VertexTangentsHelper` | линии касательных (у геометрии должны быть касательные) |
| `ViewHelper` | виджет осей в углу вида, показывает ориентацию камеры; клик по оси разворачивает камеру вдоль неё |

## Проверка шейдеров

- `renderer.debug.checkShaderErrors` — `true` по умолчанию: проверка и отчёт об ошибках при компиляции шейдерных программ; в рабочем режиме можно отключить ради производительности, при разработке настоятельно рекомендуется включённой.
- `renderer.debug.onShaderError( gl, program, glVertexShader, glFragmentShader )` — `null` по умолчанию: своя функция отчёта об ошибках; её присвоение отключает отчёт по умолчанию.
- `renderer.debug.diagnostics.keywords` — `false`: только для TSL.
- У WebGPURenderer: `debug.checkShaderErrors` — `true`; `debug.onShaderError` — `null` (по документации сейчас поддерживается только с WebGL 2); `debug.getShaderAsync( scene, camera, object )` компилирует объект и возвращает `{ fragmentShader, vertexShader }`; `debug.diagnostics.keywords` — `false`; `debug.onNodeBuilderCreated` — `null`.

## Inspector

- Дополнение `Inspector`: `import { Inspector } from 'three/addons/inspector/Inspector.js'`. Включается присваиванием рендереру: `renderer.inspector = new Inspector();` у `WebGPURenderer`. `Renderer.inspector` — `InspectorBase`; присвоение подключает новый экземпляр и отключает прежний.
- Панель: вкладки Parameters (скрыта, пока не вызван `createParameters( name )`), Viewer (скрыта сначала), Performance (по умолчанию), Memory, Timeline, Console и Settings; счётчик FPS на кнопке переключения; методы `show()`, `hide()`, `setVisible( value )`. Импортирует из `three/webgpu`; сообщает бэкенд («WebGPU» или «WebGL2») и предупреждает, если не поддерживается `timestamp-query` (тогда замеров времени GPU нет).
- Работает ли Inspector с WebGLRenderer и как пользователь открывает панель (сочетанием клавиш или нажатием на кнопку): не установлено.

## Чтение `renderer.info`

Поля — в [performance.md](performance.md). При поиске причины сравнить `render.calls`, `render.triangles`, `memory.geometries`, `memory.textures` и `programs` до и после предполагаемой причины; растущие геометрии, текстуры и программы указывают на утечку ([disposal.md](disposal.md)).

## Примеры

### Пример 1: сцена тёмная

**Вход:** модель загружена, но выглядит тёмной и плоской.

**Результат:** проверить `outputColorSpace`, цветовое пространство текстур, наличие света и окружения (`scene.environment`); если есть постобработка — `OutputPass` в конце.

### Пример 2: ошибка шейдера

**Вход:** в консоли ошибка компиляции своего шейдера.

**Результат:** `renderer.debug.checkShaderErrors` оставлен включённым, вывод ошибок сверен со строками шейдера; при необходимости — `onShaderError` для своего отчёта; у WebGPURenderer — `debug.getShaderAsync( scene, camera, object )` для просмотра сгенерированного кода.
