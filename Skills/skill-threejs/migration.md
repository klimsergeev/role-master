# Перенос кода между версиями

## Назначение

Процедура переноса кода Three.js со старой версии на r187: шаги, сообщения библиотеки об устаревшем, крупные сдвиги и обзор выпусков.

## Процедура

1. Определить версию, на которой написан код (`package.json`, адреса import map, имена API в коде). Версию определить нельзя — назвать ближайшую по признакам из таблицы «Признаки версии» и сказать об этом.
2. Идти шагами примерно по десять выпусков, а не одним прыжком: например, не прыгать с r70 сразу на r140, а идти r70, r80, r90 и так далее. Предупреждения об устаревшем живут около десяти выпусков, затем устаревший код удаляется из ядра.
3. На каждом шаге: обновить `three`, запустить приложение, прочитать предупреждения в консоли, найти каждое имя в [migration-table.md](migration-table.md), заменить, повторить.
4. ЕСЛИ код старше r125 → ТО сначала заменить удалённые классы по разделу «Крупные сдвиги».
5. ЕСЛИ в коде `outputEncoding`, `encoding`, `sRGBEncoding`, `physicallyCorrectLights` или `useLegacyLights` → ТО привести цвет и свет по [color-management.md](color-management.md) и [lights-and-shadows.md](lights-and-shadows.md).
6. ЕСЛИ в коде `Geometry`, `Face3` или `*BufferGeometry` → ТО [geometry.md](geometry.md).
7. ЕСЛИ в коде скрипты `examples/js` или `build/three.js` → ТО [setup.md](setup.md).
8. После последнего шага сверить сцену глазами: цвета, свет, тени, прозрачность.
9. Не переносить на r188: его строки в таблице — изменения следующего выпуска.

## Как библиотека сообщает об устаревшем

- Устаревшие статические свойства пишут предупреждение один раз при чтении или записи (например `Object3D.DEFAULT_MATRIX_AUTO_UPDATE` и `DEFAULT_MATRIX_WORLD_AUTO_UPDATE`, помечены устаревшими с r188).
- `PCFSoftShadowMap` выводит предупреждение, что он убран, и подставляется `PCFShadowMap`.
- `Clock` выводит предупреждение в конструкторе с советом использовать `Timer`.
- Устаревшие члены в JSDoc имеют метку deprecated и версию, с которой они устарели.
- Сроки не одинаковы: анонс r155 обещал удалить `useLegacyLights` в r165, но записи о фактическом удалении в списке изменений нет.

## Признаки версии

| Признак в коде | Версия |
|---|---|
| `Geometry`, `Face3` | ниже r125 (ядро) или r125–r140 (папка deprecated) |
| скрипты `examples/js`, `THREE` как глобал | ниже r148 |
| `build/three.js` | ниже r161 |
| `outputEncoding`, `sRGBEncoding` | ниже r152 |
| `physicallyCorrectLights` | ниже r150; `useLegacyLights` — r150–r155 и позже как устаревшее |
| `WebGLMultipleRenderTargets` | ниже r162 |
| `PostProcessing` | ниже r183 |
| `Clock` | любая, в r183 и новее устарел |
| `RGBELoader` | ниже r180 |

## Крупные сдвиги

### Геометрия

- r125: класс `Geometry` вынесен в `examples/jsm/deprecated/Geometry.js`, генераторы выдают `BufferGeometry`; r126 — `Face3`; r141 — `Geometry` удалён. Замена — `BufferGeometry`.
- r144: `BufferGeometry.merge()` заменён на `BufferGeometryUtils.mergeBufferGeometries()` (с r151 — `mergeGeometries()`); r145: `BoxBufferGeometry` и другие псевдонимы устарели в пользу `BoxGeometry`.

### Скрипты и сборки

- r128: скрипты `examples/js` генерируются из ES-модулей; импорт голого `three` из `examples/jsm` требует сборщика или import map. r137: на сайтах импорт `three` требует import map. r148: `examples/js` удалён, пути к decoder-файлам draco, basis и ammo обновлены.
- r150: `build/three.js` и `build/three.min.js` устарели; r161: удалены.

### Управление цветом

- r150: `ColorManagement.legacyMode = false` стал `ColorManagement.enabled = true`; `physicallyCorrectLights` — `useLegacyLights` с обратным смыслом.
- r152: `outputEncoding` — `outputColorSpace`, `Texture.encoding` — `Texture.colorSpace`, `sRGBEncoding` — `SRGBColorSpace`, `LinearEncoding` — `LinearSRGBColorSpace`; управление цветом включено по умолчанию. Как приблизить прежний вид — [color-management.md](color-management.md).

### Единицы света

- r147: `decay` у `PointLight` и `SpotLight` по умолчанию `2`.
- r155: `useLegacyLights` по умолчанию `false`, интенсивности без деления на π внутри, физически корректное затухание у point и spot. Пересчёт — [lights-and-shadows.md](lights-and-shadows.md).

### Рендерер и поддержка WebGL

- r153: WebGL 1 устарел; r163: WebGL 1 не поддерживается.
- r164: `WebGLNodeBuilder` удалён: узловые материалы работают с WebGPURenderer.
- r171: импорты `three/webgpu` и `three/tsl`. Перевод на WebGPURenderer — [webgpu-porting.md](webgpu-porting.md).

### Время и постобработка

- r179: `Timer` в ядре; r183: `Clock` устарел.
- r183: `PostProcessing` переименован в `RenderPipeline`.

## Обзор выпусков

- r125: `Geometry` ушёл из ядра; генераторы выдают `BufferGeometry`.
- r126: `Face3` ушёл; декларации TypeScript — в отдельный репозиторий; полифилы IE11 удалены.
- r127: удалены `WebGLRenderer.setFramebuffer()`, `maxMorphTargets`, `maxMorphNormals`; `Plane.intersectLine()` возвращает `null` без попадания.
- r128: подклассы движка — классами ES6; `examples/js` из ES-модулей; голый импорт `three` из `examples/jsm` требует import map.
- r129: `render()` без аргументов цели и принудительной очистки; свойство `skinning` удалено.
- r130: контролы на Pointer Events без `preventDefault()`.
- r131: удалены `morphTargets`, `morphNormals`, `vertexTangents`; сегменты `SphereGeometry` 32 и 16.
- r132: `BufferGeometryUtils` как пространство имён; цветовое `sheen` стало `sheenTint` (на r187 цвет блеска — `sheenColor`, переход не установлен); `computeFaceNormals()` удалён.
- r133: `Raycaster` `recursive` `true`; умолчания `ExtrudeGeometry`; `ParametricGeometry`, `TextGeometry`, `FontLoader` в дополнения.
- r134: удалены `ImmediateRenderObject`, `DeviceOrientationControls`; `FileLoader` на `fetch`.
- r135: `dat.gui` — `lil-gui`; размер, формат и тип текстуры неизменны после использования; `LogLuvEncoding` удалён.
- r136: старые HDR-кодировки удалены; `FramebufferTexture`.
- r137: `RGBFormat` — `RGBAFormat`; изменения форматов sRGB и сжатых; импорты `three` на сайтах требуют import map.
- r138: `WebGLMultisampleRenderTarget` — `WebGLRenderTarget` с `samples`; `Data3DTexture`, `DataArrayTexture`.
- r139: `CubeUVRefractionMapping` и `refractionRatio` удалены.
- r140: `SkinnedMesh` требует вершинные текстуры с плавающей точкой; `fog` ушло с `Material`.
- r141: `Geometry` удалён; тип `DepthTexture` по умолчанию изменён.
- r142, r143: `DataUtils`, `AnimationUtils` как пространства имён; белый цвет по умолчанию у `PCDLoader`.
- r144: `BufferGeometry.merge()` — `mergeBufferGeometries()`; `MeshLambertMaterial` по фрагментам; `Scene.autoUpdate` — `Object3D.matrixWorldAutoUpdate`.
- r145: `*BufferGeometry` устарели; часть контролов на Pointer Events.
- r146: униформы куба `ShaderLib`; `mergeBufferGeometries()` игнорирует `userData`.
- r147: `decay` по умолчанию `2`; `KHR_materials_pbrSpecularGlossiness` удалён.
- r148: `examples/js` удалён; порядок узлов `GLTFLoader` по ассету; число сегментов нескольких геометрий увеличено.
- r149: статические имена в верхнем регистре; `TwoPassDoubleSide` — `forceSinglePass`.
- r150: `build/three.js` устарел; `ColorManagement.enabled`; `useLegacyLights`.
- r151: `InstancedMesh.frustumCulled` `true`; `mergeGeometries()`; канал `aoMap` и `lightMap` через `channel`.
- r152: `outputColorSpace`, `colorSpace`, управление цветом включено; `uv2` — `uv1`.
- r153: WebGL 1 устарел; `EffectComposer` на `HalfFloatType`; `CubeTextureLoader` в sRGB.
- r154: переименованы чанки `encodings_fragment` и `output_fragment`.
- r155: `useLegacyLights` `false`; тональная компрессия только при выводе на экран; `OutputPass` читает настройки рендерера.
- r156: убраны параметры нескольких проходов; `SSAOPass` требует `RenderPass`.
- r157: `AmbientLightProbe` и `HemisphereLightProbe` удалены; `AnimationUtils.arraySlice()` удалён.
- r158: `Quaternion` нормализованный; `bumpScale` не зависит от UV.
- r159: `BatchedMesh.addGeometry()`; `updateRanges`.
- r160: `HBAOPass` — `GTAOPass`; барицентрические помощники на вырожденном треугольнике дают `null`.
- r161: `build/three.js` удалён; `GroundedSkybox`; равнопромежуточные карты занимают больше памяти.
- r162: `WebGLMultipleRenderTargets` удалён; размер `HTMLImageElement` по натуральным размерам.
- r163: WebGL 1 не поддерживается; `stencil` по умолчанию `false`; `TextGeometry.depth`; `Scene.environmentIntensity`.
- r164: `lightmap_fragment` и `WebGLNodeBuilder` удалены; `USDZLoader.parse()` на обратных вызовах.
- r165: сигнатуры `copyTextureToTexture()`, `copyTextureToTexture3D()`, `copyFramebufferToTexture()`.
- r166: новая геометрия `BatchedMesh` рисуется через `addInstance()`.
- r167: импорты `WebGPURenderer` и TSL; `UltraHDRLoader` вместо `HDRJPGLoader`.
- r168: цепочки TSL — функциями; методы `DragControls` и `PointerLockControls` убраны.
- r169: `TransformControls` через `getHelper()`; ряд экспортёров асинхронны; `GPUStatsPanel` удалён.
- r170: `Material.type` статичен; мипмапы при `generateMipmaps`; часть модулей TSL ушла в дополнения.
- r171: `three/webgpu` и `three/tsl`; режимы наложения TSL `blend*`.
- r172: `TextureNode.sample()`; функции тумана TSL; `RendererUtils`.
- r173: `MeshGouraudMaterial` устарел; методные формы TSL `toVarying()` и `toVertexStage()`.
- r174: `Timer` без автоматической видимости; полное клонирование `RenderTarget`.
- r175: `ParametricFunctions`; `Controls.connect()` требует элемент.
- r176: `CapsuleGeometry.height`; `LottieLoader` устарел.
- r177: переименование методов `ColorManagement`; версия формата сцены 4.7.
- r178: `MultiplyBlending` и `SubtractiveBlending` требуют `premultipliedAlpha = true`.
- r179: `Timer` в ядре; `USDZLoader` устарел; `reversedDepthBuffer`.
- r180: `HDRLoader`; `RGBMLoader` удалён; `DepthOfFieldNode` переписан.
- r181: изменён расчёт непрямого бликового света; `renderAsync()` и родственные устарели.
- r182: `PCFSoftShadowMap` устарел у WebGLRenderer (другой источник называет r186); `outputBufferType`.
- r183: `RenderPipeline`; `Clock` устарел; тени WebGPURenderer улучшены.
- r184: вращение фона и окружения согласовано с объектами; `FBXLoader` приводит +Z-up к +Y-up; `FileLoader.load()` ничего не возвращает.
- r185: ряд изменений дополнений и TSL (`DRACOLoader.setDecoderConfig()` устарел, `PLYLoader` читает float64, `Matrix3.translate/scale/rotate` устарели, `TiledLighting` убран).
- r186: `Object3D.dispose()`; `PCFSoftShadowMap` убран у WebGPURenderer; `TextureSource`; `SimplifyModifier` переписан.
- r187: рендереры используют `WeakRef` и `FinalizationRegistry`; `CubeUVReflectionMapping` убран; `setViewport()` и `setScissor()` не умножают на плотность пикселей при привязанной цели.
- r188 (следующий выпуск): `LightProbe` устарел и не освещает; `AmbientLight` и `HemisphereLight` дают блик на стандартных и физических материалах; статические `DEFAULT_MATRIX_AUTO_UPDATE` и `DEFAULT_MATRIX_WORLD_AUTO_UPDATE` устарели.

## Примеры

### Пример 1: проект на r120

**Вход:** проект на r120 с `Geometry`, `outputEncoding` и `<script src="three.min.js">`.

**Результат:** шаги r120 → r130 → r140 → r150 → r160 → r170 → r180 → r187; `Geometry` заменён на `BufferGeometry`, глобальный скрипт — модулями, цветовые пространства и свет — по правилам; перечень изменений со строками таблицы.

### Пример 2: консоль сообщает об устаревшем

**Вход:** в консоли проекта на r187 предупреждение о том, что `Clock` устарел и вместо него нужен `Timer`.

**Результат:** `Clock` заменён `Timer` по [animation.md](animation.md): `timer.update( timestamp )`, `timer.getDelta()`.
