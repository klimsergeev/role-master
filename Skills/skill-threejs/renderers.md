# Рендереры WebGLRenderer и WebGPURenderer

## Назначение

Справочник по параметрам, свойствам и методам двух рендереров, инициализации WebGPURenderer и различиям между ними.

## WebGLRenderer

Работает на WebGL 2 (WebGL 1 не поддерживается с r163). Конструктор: `new WebGLRenderer( parameters )`.

### Параметры конструктора

| Параметр | Умолчание | Смысл |
|---|---|---|
| `canvas` | `null` | HTMLCanvasElement или OffscreenCanvas для отрисовки; при `null` создаётся новый |
| `context` | `null` | готовый WebGL2RenderingContext |
| `precision` | `'highp'` | `'highp'`, `'mediump'` или `'lowp'`; используется, если поддерживается |
| `alpha` | `false` | управляет прозрачностью по умолчанию: `true` — стартовая альфа очистки `0`, иначе `1` |
| `premultipliedAlpha` | `true` | цвета считаются с предумноженной альфой |
| `antialias` | `false` | сглаживание MSAA |
| `stencil` | `false` | буфер трафарета не менее 8 бит |
| `preserveDrawingBuffer` | `false` | хранить буфер до очистки или перезаписи |
| `powerPreference` | `'default'` | `'default'`, `'low-power'` или `'high-performance'` |
| `failIfMajorPerformanceCaveat` | `false` | отказ создания при обнаруженной низкой производительности |
| `depth` | `true` | буфер глубины не менее 16 бит |
| `logarithmicDepthBuffer` | `false` | для огромной разницы масштабов в одной сцене; использует `gl_FragDepth`, что отключает ранний тест фрагментов и может снизить производительность; игнорируется при обратном буфере глубины |
| `reversedDepthBuffer` | `false` | требует расширения `EXT_clip_control`; точнее и быстрее логарифмического |
| `outputBufferType` | `UnsignedByteType` | тип выходного буфера; для HDR с тональной компрессией и постобработкой — `HalfFloatType` |

### Свойства

| Свойство | Умолчание | Смысл |
|---|---|---|
| `autoClear`, `autoClearColor`, `autoClearDepth`, `autoClearStencil` | `true` | очищать ли выход перед каждым кадром и какие буферы |
| `domElement` | — | canvas; его нужно добавить на страницу |
| `outputColorSpace` | `SRGBColorSpace` | `SRGBColorSpace` или `LinearSRGBColorSpace` |
| `toneMapping` | `NoToneMapping` | тональная компрессия |
| `toneMappingExposure` | `1` | экспозиция |
| `shadowMap` | — | объект: `enabled` (`false`), `autoUpdate` (`true`), `needsUpdate` (`false`), `type` (`PCFShadowMap`) |
| `sortObjects` | `true` | сортировка для прозрачных объектов; работает не во всех случаях |
| `localClippingEnabled` | `false` | учитывать ли плоскости отсечения объектов |
| `clippingPlanes` | — | глобальные плоскости отсечения в мировых координатах |
| `transmissionResolutionScale` | `1` | масштаб разрешения цели отрисовки для `MeshPhysicalMaterial.transmission`; снижение ускоряет |
| `info` | — | статистика, см. [performance.md](performance.md) |
| `capabilities` | — | сведения о контексте: `getMaxAnisotropy()`, `getMaxPrecision()`, `maxTextures`, `maxTextureSize`, `maxSamples`, `logarithmicDepthBuffer`, `reversedDepthBuffer` и другие |
| `debug` | — | `checkShaderErrors`, `onShaderError( gl, program, glVertexShader, glFragmentShader )`; см. [debugging.md](debugging.md) |
| `extensions` | — | `get( name )`, `has( name )` |
| `xr` | — | WebXRManager |
| `coordinateSystem` | — | всегда `WebGLCoordinateSystem` |

### Методы

- `render( scene, camera )`, `setSize( width, height, updateStyle )`, `setPixelRatio( value )`, `setAnimationLoop( callback )`.
- `setClearColor( color, alpha = 1 )`, `setClearAlpha`, `clear( color = true, depth = true, stencil = true )`.
- `setRenderTarget( target, activeCubeFace = 0, activeMipmapLevel = 0 )`, `setViewport`, `setScissor`, `setScissorTest`.
- `compile( scene, camera, targetScene = null )` и `compileAsync( scene, camera, targetScene = null )`; асинхронная версия использует `KHR_parallel_shader_compile` и рекомендуется.
- `readRenderTargetPixels` и `readRenderTargetPixelsAsync`, `initTexture`.
- `dispose()` — вызвать, когда рендерер больше не нужен; `forceContextLoss`, `forceContextRestore`.
- `setEffects( effects )` — эффекты постобработки, применяемые после отрисовки; что именно принимает параметр, не установлено.
- `setNodesHandler( nodesHandler )` — совместимый построитель узлов, позволяющий отрисовать TSL-материалы на WebGLRenderer (подготовка к переходу на WebGPURenderer); возможности ограничены.
- Начиная с r187 `setViewport()` и `setScissor()` не умножают значения на плотность пикселей, когда привязана цель отрисовки.

## WebGPURenderer

Наследует базовый класс `Renderer`. Импорт из `three/webgpu`. По умолчанию использует бэкенд WebGPU, если браузер его поддерживает; иначе откатывается на бэкенд WebGL 2. Конструктор: `new WebGPURenderer( parameters )`.

### Параметры конструктора

| Параметр | Умолчание | Смысл |
|---|---|---|
| `logarithmicDepthBuffer` | `false` | игнорируется при обратном буфере глубины |
| `reversedDepthBuffer` | `false` | обратный буфер глубины |
| `alpha` | `true` | прозрачен ли буфер кадра по умолчанию |
| `depth` | `true` | есть ли буфер глубины |
| `stencil` | `false` | есть ли буфер трафарета |
| `antialias` | `false` | MSAA |
| `samples` | `0` | при `antialias: true` по умолчанию 4 выборки; любое другое целое число, кроме `0`, переопределяет |
| `forceWebGL` | `false` | принудительно использовать бэкенд WebGL 2 даже при поддержке WebGPU |
| `multiview` | `false` | multiview при рендере WebXR, если поддерживается |
| `outputType` | не задано | тип текстуры вывода в canvas; по умолчанию предпочтительный формат устройства, другие форматы могут стоить накладных расходов |
| `outputBufferType` | `HalfFloatType` | тип выходных буферов; `HalfFloatType` даёт лучшее качество, `UnsignedByteType` экономит память и пропускную способность |
| `getFallback` | `null` | функция, выдающая запасной бэкенд, если основной недоступен (параметр базового класса) |

### Свойства

- `autoClear`, `autoClearColor`, `autoClearDepth`, `autoClearStencil` — все `true`; `alpha` — `true`; `depth` — `true`; `stencil` — `false`; `samples` — `0`; `sortObjects` — `true`.
- `opaque` и `transparent` — оба `true`: отрисовывать ли непрозрачные и прозрачные объекты.
- `outputColorSpace` — `SRGBColorSpace`; `toneMapping` — `NoToneMapping`; `toneMappingExposure` — `1`.
- `shadowMap` — настройки теней (допустимые значения `type` не установлены), `domElement`, `info`, `backend`, `xr`, `library`, `inspector`.
- `coordinateSystem` — `WebGLCoordinateSystem` или `WebGPUCoordinateSystem` в зависимости от бэкенда; `initialized` — только чтение; `logarithmicDepthBuffer` и `reversedDepthBuffer` — только чтение.
- `highPrecision` — 64-битные матрицы модели-вида и нормалей на CPU; несовместимо с `InstancedMesh` и `SkinnedMesh`.
- `onDeviceLost`, `onError`.
- Вне экрана: `currentToneMapping` всегда `NoToneMapping`, а `currentColorSpace` — рабочее цветовое пространство.

### Инициализация

- Инициализация асинхронная. `renderer.setAnimationLoop( callback )` обеспечивает готовность до первого кадра.
- ЕСЛИ используется собственный `requestAnimationFrame`, отрисовка по требованию или рендерер нужен в коде инициализации → ТО сначала `await renderer.init()`; `init()` возвращает Promise.
- `render( scene, camera )` и `compute()` вызываются только у инициализированного рендерера; внутри цикла от `setAnimationLoop` инициализация гарантирована. `hasFeature( name )` у неинициализированного рендерера всегда возвращает `false`.
- `renderAsync`, `clearAsync`, `hasFeatureAsync`, `initTextureAsync` и `waitForGPU` устарели (r181): после `await renderer.init()` вызывать синхронные методы.
- `forceWebGL: true` принудительно включает бэкенд WebGL 2, например для проверки или исключения WebGPU.
- Описанное в `Renderer` общее у обоих рендереров: `clear()`, `setRenderTarget()`, `dispose()`. `WebGPURenderer.dispose()` асинхронный.
- С r182 `colorBufferType` называется `outputBufferType`, а `getColorBufferType()` — `getOutputBufferType()`.

### Методы вычислений и прочее

`compute( computeNodes, dispatchSize = null )`, `computeAsync`, `compileComputeAsync`, `getArrayBufferAsync` (чтение storage-буфера на CPU), `compileAsync( scene, camera, targetScene = null, onProgress = null )`; метода `compile` у этого рендерера нет. Подробности TSL — в [tsl.md](tsl.md).

## Различия рендереров

| Что | WebGLRenderer | WebGPURenderer |
|---|---|---|
| Бэкенд | только WebGL 2 | WebGPU, автоматический откат на WebGL 2; `forceWebGL: true` включает WebGL 2 принудительно |
| Импорт | `three` | `three/webgpu` вместе с `three/tsl` |
| Инициализация | синхронная | асинхронная: `setAnimationLoop` или `await renderer.init()` |
| Система материалов | классические материалы; узловые TSL-материалы — только через ограниченный `setNodesHandler` | узловая система; узловые материалы и TSL |
| Классические материалы | работают напрямую | тринадцать классических материалов автоматически переводятся в узловые аналоги с копированием свойств; `MeshDepthMaterial` и `MeshDistanceMaterial` в перевод не входят |
| `ShaderMaterial`, `RawShaderMaterial` | поддерживаются | не поддерживаются: переписать на узловые материалы и TSL |
| Правки через `onBeforeCompile()` | поддерживаются | не поддерживаются: переписать на узловые материалы и TSL |
| Постобработка | `EffectComposer` и проходы; `OutputPass` обязателен для вывода при постобработке | `EffectComposer` не поддерживается; эффекты — композиция TSL-узлов в `RenderPipeline` (см. [postprocessing.md](postprocessing.md)); SSGI, SSS и улучшенный DoF есть только здесь |
| Compute | методов вычислений на странице рендерера нет | `compute`, `computeAsync`, `compileComputeAsync`, `getArrayBufferAsync` |
| Косвенная отрисовка (`BufferGeometry.indirect`) | не установлено | только с WebGPURenderer и бэкендом WebGPU |
| `Object3D.static` | не установлено | имеет смысл только здесь |
| `customDepthMaterial`, `customDistanceMaterial` | действуют | только для WebGLRenderer |
| Зрелость | поддерживается и рекомендуется для обычных WebGL 2 приложений; крупных новых функций не планируется | экспериментальный: возможны пробелы, при некоторых сценах WebGLRenderer быстрее |

Классические материалы без перевода: если для типа материала нет соответствия, рендерер возвращает `null` без предупреждения. Свойства, ведущие себя иначе, перечислены в [webgpu-porting.md](webgpu-porting.md).

## Управление цветом и тональная компрессия

Свойства `outputColorSpace`, `toneMapping` и `toneMappingExposure` есть у обоих рендереров с одинаковыми умолчаниями; допустимые значения и правила — в [color-management.md](color-management.md).

## Где работает TSL

TSL используется с WebGPURenderer: код транслируется в WGSL для бэкенда WebGPU и в GLSL для бэкенда WebGL 2. Работают ли все возможности compute на бэкенде WebGL 2, не установлено.

## Не установлено

- Что принимает параметр `setEffects` у WebGLRenderer.
- Допустимые значения `shadowMap.type` и умолчания теней у WebGPURenderer.
- Поддержка compute и `computeAsync` на бэкенде WebGL 2 у WebGPURenderer.
- Поведение `BufferGeometry.indirect` и `Object3D.static` у WebGLRenderer.
