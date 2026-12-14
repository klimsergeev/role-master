# Перевод сцены на WebGPURenderer

## Назначение

Процедура перевода сцены с WebGLRenderer на WebGPURenderer: импорты, инициализация, материалы, свои шейдеры, постобработка, тени, окружение и дополнения.

## Шаг 1: решить, нужен ли перевод

- WebGPURenderer экспериментальный: часть возможностей может отсутствовать, а на некоторых сценах WebGLRenderer быстрее.
- WebGLRenderer поддерживается и рекомендуется для обычных WebGL 2 приложений, крупных новых возможностей в нём не планируется.
- ЕСЛИ сцене нужны compute-шейдеры, узловые материалы, TSL, SSGI, SSS или улучшенный DoF → ТО перевод оправдан: это возможности WebGPURenderer.
- ЕСЛИ в сцене нет ничего, кроме классических материалов и стандартных проходов → ТО решение остаётся за владельцем проекта; о рисках сказать один раз.

## Шаг 2: импорты

- Рендерер, узловые материалы и остальное ядро — из `three/webgpu`: `import * as THREE from 'three/webgpu';`. Функции TSL — из `three/tsl`. Дополнения по-прежнему из `three/addons/`.
- Для сборки WebGPU без сборщика нужна своя карта импорта, см. [setup.md](setup.md).
- ЕСЛИ код использует `ShaderChunk`, `ShaderLib` или `UniformsLib` из точки входа `three/webgpu` → ТО они там объявлены устаревшими.

## Шаг 3: инициализация

- Цикл через `setAnimationLoop` ждёт инициализацию сам. Иначе — `await renderer.init()` до первой отрисовки, до `compute()` и до вызовов, которым нужен инициализированный рендерер.
- `renderAsync()`, `clearAsync()`, `initTextureAsync()` и `hasFeatureAsync()` устарели (r181): после `await renderer.init()` вызывать синхронные `render()`, `clear()` и остальные.
- `forceWebGL: true` принудительно включает бэкенд WebGL 2: так проверяют сцену без WebGPU.
- `KTX2Loader.detectSupportAsync()` заменён на `detectSupport()` (r181).
- Параметр `colorBufferType` называется `outputBufferType` (r182); `WebGLCubeRenderTarget` заменён на `CubeRenderTarget` (r183).

## Шаг 4: материалы

- Тринадцать классических материалов WebGPURenderer переводит в узловые аналоги сам, копируя свойства: MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, MeshStandardMaterial, MeshPhysicalMaterial, MeshToonMaterial, MeshMatcapMaterial, MeshNormalMaterial, LineBasicMaterial, LineDashedMaterial, PointsMaterial, SpriteMaterial, ShadowMaterial. Их менять не нужно.
- Заменить обязательно: ShaderMaterial, RawShaderMaterial и правки через `onBeforeCompile` — на узловые материалы и TSL (см. [tsl.md](tsl.md)).
- `MeshDepthMaterial` и `MeshDistanceMaterial` в перевод не входят, а отказ проходит без предупреждения: такой материал заменить или проверить на сцене.
- Свойства, ведущие себя иначе:
  - `toneMapped` не действует: тональная компрессия применяется ко всем материалам;
  - `customProgramCacheKey()` и `onBeforeRender()` материала работают только с WebGLRenderer;
  - `alphaToCoverage` работает только при `antialias: true`;
  - `Line2NodeMaterial` фиксирует `NoBlending`, поэтому прозрачные широкие линии не поддерживаются.
- Полный перечень неподдерживаемых свойств классических материалов: не установлено.

## Шаг 5: перевод своего GLSL-шейдера в TSL

1. Заменить `ShaderMaterial` узловым материалом, подходящим по задаче (`MeshStandardNodeMaterial`, `MeshBasicNodeMaterial` и другие, см. [tsl.md](tsl.md)), и положить логику в нужные слоты: цвет — в `colorNode`, смещение вершин — в `positionNode`, целиком фрагментную часть — в `fragmentNode`, целиком вершинную — в `vertexNode`.
2. Униформы заменить на `uniform( value, type )`, атрибуты — на `attribute( name )`, `uv()`, `vertexColor()`.
3. Значения, посчитанные на вершинном этапе и нужные на фрагментном, передавать через `varying( node, name )` или `vertexStage( node )`.
4. Встроенные величины GLSL заменить по таблице.

| GLSL | TSL | Тип |
|---|---|---|
| `position` | `positionGeometry` | vec3 |
| `transformed` | `positionLocal` | vec3 |
| `transformedNormal` | `normalLocal` | vec3 |
| `vWorldPosition` | `positionWorld` | vec3 |
| `vColor` | `vertexColor()` | vec3 в этой таблице; как атрибут `vertexColor( index = 0 )` имеет тип color |
| `vUv`, `uv` | `uv()` | vec2 |
| `vNormal` | `normalView` | vec3 |
| `viewMatrix` | `cameraViewMatrix` | mat4 |
| `modelMatrix` | `modelWorldMatrix` | mat4 |
| `modelViewMatrix` | `modelViewMatrix` | mat4 |
| `projectionMatrix` | `cameraProjectionMatrix` | mat4 |
| `diffuseColor` | `material.colorNode` | vec4 в этой таблице; в таблице слотов [tsl.md](tsl.md) тип слота — vec3 (источники расходятся, не установлено; альфу при сомнении задавать через `opacityNode`) |
| `gl_FragColor` | `material.fragmentNode` | vec4 |

Функций GLSL в таблице нет: их перевод идёт по строительным блокам из [tsl.md](tsl.md) (операторы-методы, математика, ветвления, циклы, текстуры).

## Шаг 6: постобработка

`EffectComposer` и проходы не поддерживаются. Замена — `RenderPipeline` с узлами эффектов; в r183 класс `PostProcessing` переименован в `RenderPipeline`. Порядок и таблица узлов — в [postprocessing.md](postprocessing.md).

## Шаг 7: тени

- `PCFSoftShadowMap` убран у WebGPURenderer в r186: использование выдаёт предупреждение и подставляется `PCFShadowMap`. У WebGLRenderer он устарел; выпуск называют по-разному — r182 (список изменений) или r186 (описание типов теневых карт).
- У `light.shadow` для WebGPURenderer есть `biasNode`: при заданном значении он переопределяет `bias`.
- r183 улучшил тени у WebGPURenderer: значения `bias` могут потребовать уменьшения.
- `customDepthMaterial` и `customDistanceMaterial` у объекта действуют только с WebGLRenderer: тени от вершинных смещений в узловых материалах задаются слотами `castShadowPositionNode` и `castShadowNode`.
- `VSMShadowMap` не поддерживается для точечных источников.

## Шаг 8: окружение

- `PMREMGenerator` принимает WebGPURenderer после `await renderer.init()`: путь с `RoomEnvironment` тот же, что у WebGLRenderer (`pmremGenerator.fromScene( environment ).texture` в `scene.environment`).
- Равнопромежуточную HDR-текстуру с `mapping = THREE.EquirectangularReflectionMapping` можно присваивать `scene.environment` напрямую, без PMREM.
- Узловой путь: `pmremTexture( map, normalWorldGeometry, uniform( 0.5 ) )` из `three/tsl` назначается в `scene.backgroundNode`; материалам при этом задают `envMap: map`.
- С r187 PMREM строится на кубических целях отрисовки; режим `CubeUVReflectionMapping` убран.
- Предупреждение: после `dispose()` текстуры окружения PMREM не пересоздаётся. На бэкенде WebGPU это ошибка проверки в каждом кадре, на бэкенде WebGL 2 — чёрная картинка. Не освобождать текстуру окружения, пока она используется.
- Отличается ли `PMREMGenerator` из `three/webgpu` от описанного для WebGLRenderer: не установлено.

## Шаг 9: дополнения с отдельным вариантом

| Класс для WebGLRenderer | Соответствие у WebGPURenderer |
|---|---|
| `Sky` | `SkyMesh`; `Sky` работает только с WebGLRenderer |
| `Water` | `WaterMesh` |
| `Reflector` | `ReflectorNode` |
| `Refractor` | `viewportSharedTexture` из TSL |
| `Line2` | при WebGPURenderer импортировать из `lines/webgpu/Line2.js`; документация `Line2NodeMaterial` показывает также импорт `three/addons/lines/Line2.js` вместе с `LineGeometry`: сверить по установленной версии |
| `LineMaterial` | `Line2NodeMaterial` (из `three/webgpu`) |
| `CSM` | `CSMShadowNode` |
| `Lensflare` | `LensflareMesh` (`three/addons/objects/LensflareMesh.js`, тот же конструктор и `addElement( element )` с `LensflareElement`, добавляется потомком света) |
| `RectAreaLightUniformsLib` | только для RectAreaLight с WebGLRenderer; у WebGPURenderer перед использованием вызывается `THREE.RectAreaLightNode.setLTC( RectAreaLightTexturesLib.init() )`, а `RectAreaLight` регистрируется как `RectAreaLightNode` |
| `LDrawConditionalLineMaterial` | `LDrawConditionalLineNodeMaterial` |
| `LightProbeGridWebGL`, `LightProbeGridHelperWebGL` | `LightProbeGrid`, `LightProbeGridHelper` (в r186 прежние классы с этими именами переименованы в варианты с суффиксом `WebGL`; имена без суффикса остались за вариантом для WebGPURenderer) |
| `EffectComposer` и проходы | не поддерживаются: `RenderPipeline` |
| `GPUComputationRenderer` | принимает WebGLRenderer; соответствия для WebGPU не установлено |

Статус остальных дополнений (OrbitControls, GLTFLoader и других) с WebGPURenderer: не установлено. Для WebGPURenderer равнопромежуточное окружение в примерах грузится `UltraHDRLoader`.

## Шаг 10: прочие изменения выпусков

- r185: реализация предумноженной альфы у WebGPURenderer изменилась.
- r187: регистрация собственного света — `CustomLight.registerNode( CustomLightNode )` вместо `renderer.library.addLight( CustomLightNode, CustomLight )`.
- `Line2NodeMaterial`: свойство `lineColorNode` устарело с r185 (замена — `colorNode`), `useColor` переименовано в `vertexColors` в r183.
- Инструмент отладки Inspector — в [debugging.md](debugging.md).

## Примеры

### Пример 1: сцена только с классическими материалами

**Вход:** сцена с MeshStandardMaterial и RoomEnvironment на WebGLRenderer.

**Результат:** импорт из `three/webgpu`, `new THREE.WebGPURenderer( { antialias: true } )`, `setAnimationLoop`, `await renderer.init()` перед созданием PMREM; материалы без изменений.

### Пример 2: сцена с ShaderMaterial и EffectComposer

**Вход:** ShaderMaterial с волной по вершинам и EffectComposer с UnrealBloomPass.

**Результат:** волна в `positionNode` узлового материала, `UnrealBloomPass` заменён узлом `bloom`, EffectComposer — `RenderPipeline`; список неустановленного, если материал использует свойства классических материалов вне известного списка.
