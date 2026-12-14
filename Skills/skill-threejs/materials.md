# Материалы

## Назначение

Справочник по встроенным материалам, общим свойствам Material и свойствам MeshStandardMaterial и MeshPhysicalMaterial.

## Встроенные материалы

Все наследуют `Material`; конструктор принимает один объект параметров, в нём можно передать любое свойство.

| Класс | Для чего | Свет |
|---|---|---|
| `MeshBasicMaterial` | простая закраска (плоская или каркас) | не освещается |
| `MeshLambertMaterial` | матовые поверхности без бликов (модель Ламберта, на фрагмент); дешевле Phong, Standard и Physical | освещаемая модель |
| `MeshPhongMaterial` | блестящие поверхности с бликами (Блинн-Фонг, на фрагмент); дешевле Standard и Physical | освещаемая модель |
| `MeshStandardMaterial` | физически обоснованный материал, металлическая и шероховатая модель, на фрагмент; точнее и дороже Lambert и Phong; для лучшего результата всегда задавать карту окружения | освещаемая модель |
| `MeshPhysicalMaterial` | расширяет Standard: анизотропия, лак (clearcoat), шероховатость диффузии, радужность, физическая прозрачность (transmission), расширенная отражательная способность, ретроотражение, блеск ткани (sheen); выше цена на пиксель; большинство эффектов выключено | освещаемая модель |
| `MeshToonMaterial` | мультяшное затенение, опционально с `gradientMap` (у неё `minFilter` и `magFilter` должны быть `NearestFilter`) | описан как затенение по свету (toon) |
| `MeshMatcapMaterial` | задаётся текстурой MatCap (освещённая сфера), в которой запечены цвет и затенение; отбрасывает тени на принимающие объекты, но сам тень не принимает и не затеняет себя | не реагирует на свет |
| `MeshNormalMaterial` | нормали как цвет RGB | не установлено |
| `MeshDepthMaterial` | глубина по ближней и дальней плоскостям камеры (ближе — белее); `depthPacking` по умолчанию `BasicDepthPacking` | не установлено |
| `MeshDistanceMaterial` | внутренний материал теневой карты для точечных источников; можно присвоить `Object3D.customDistanceMaterial` | не установлено |
| `LineBasicMaterial` | линии (`color`, `map`); `linewidth` работает только в SVGRenderer, WebGL и WebGPU рисуют линии в 1 пиксель | не установлено |
| `LineDashedMaterial` | штриховые линии (наследует `LineBasicMaterial`); `dashSize` 3, `gapSize` 1, `scale` 1 | не установлено |
| `PointsMaterial` | точки; `size` 1 (пиксель), `sizeAttenuation` `true` | не установлено |
| `SpriteMaterial` | для `Sprite`; `transparent` по умолчанию `true`, `rotation` 0, `sizeAttenuation` `true` | не установлено |
| `ShadowMaterial` | принимает тени, в остальном полностью прозрачен; `color` `(0,0,0)`, `transparent` `true`; нужен `receiveShadow = true` у меша | не установлено |
| `ShaderMaterial` | свои шейдеры на GLSL; только WebGLRenderer; встроенные униформы и атрибуты подставляются автоматически; `lights` `false` (при `true` передаются данные освещения), `fog` `false`, `forceSinglePass` `true` | по флагу `lights` |
| `RawShaderMaterial` | как ShaderMaterial, но без автоматических определений встроенных униформ и атрибутов; только WebGLRenderer | по флагу `lights` |

Утверждение «реагирует на свет» напрямую описано только для Basic (не реагирует) и Matcap (не реагирует). Lambert, Phong, Standard и Physical описаны как освещаемые модели затенения (у них есть `emissive`, `envMap` и подобные свойства), Toon — как toon-затенение; для остальных классов в колонке «не установлено».

Узловые аналоги классических материалов (для WebGPURenderer и TSL) — в [tsl.md](tsl.md).

## Общие свойства Material

| Свойство | Умолчание | Смысл |
|---|---|---|
| `transparent` | `false` | прозрачные объекты рисуются после непрозрачных; степень задаёт `opacity` |
| `opacity` | `1` | `0` — полностью прозрачен; без `transparent = true` материал остаётся непрозрачным и `opacity` влияет только на цвет |
| `side` | `FrontSide` | `FrontSide`, `BackSide`, `DoubleSide` |
| `shadowSide` | `null` | при `null` тень бросает противоположная сторона для `FrontSide` и `BackSide`, обе для `DoubleSide` |
| `depthTest` | `true` | при отключении запись глубины тоже неявно отключается |
| `depthWrite` | `true` | отключать для 2D-накладок |
| `depthFunc` | `LessEqualDepth` | функция сравнения глубины |
| `alphaTest` | `0` | материал не рисуется там, где непрозрачность меньше этого значения |
| `alphaHash` | `false` | прозрачность хешированием (случайный порог, шумно, сортировка не нужна) |
| `alphaToCoverage` | `false` | нужен MSAA (`antialias: true`) |
| `blending` | `NormalBlending` | `NoBlending`, `NormalBlending`, `AdditiveBlending`, `SubtractiveBlending`, `MultiplyBlending`, `CustomBlending` |
| `colorWrite` | `true` | вместе с `renderOrder` позволяет делать невидимые перекрыватели |
| `needsUpdate` | `false` | `true` велит движку перекомпилировать материал; `version` считает, сколько раз так ставили |
| `visible` | `true` | видимость |
| `vertexColors` | `false` | цвета вершин (RGB или RGBA по 3 или 4 компонентам атрибута) |
| `premultipliedAlpha` | `false` | предумноженная альфа; для `MultiplyBlending` и `SubtractiveBlending` должна быть `true` (с r178) |
| `dithering` | `false` | дизеринг |
| `toneMapped` | `true` | игнорируется при отрисовке в цель, с постобработкой и у WebGPURenderer |
| `forceSinglePass` | `false` | двусторонние прозрачные объекты обычно рисуются двумя проходами (сначала обратные грани) |
| `allowOverride` | `true` | можно ли заменить через `Scene.overrideMaterial` |
| `precision` | `null` | точность шейдера материала |
| `polygonOffset`, `polygonOffsetFactor`, `polygonOffsetUnits` | `false`, `0`, `0` | смещение полигонов |
| `clippingPlanes`, `clipIntersection`, `clipShadows` | `null`, `false`, `false` | плоскости отсечения материала; для работы нужен `WebGLRenderer.localClippingEnabled = true` |
| `stencilWrite`, `stencilFunc`, `stencilRef`, `stencilFuncMask`, `stencilWriteMask` | `false`, `AlwaysStencilFunc`, `0`, `0xff`, `0xff` | трафарет |
| `stencilFail`, `stencilZFail`, `stencilZPass` | `KeepStencilOp` | операции трафарета |
| `name`, `userData`, `uuid`, `id`, `type` | — | служебные; `userData` без функций; `type` статичен с r170 |

Параметры пользовательского смешивания (`CustomBlending`): `blendSrc` (`SrcAlphaFactor`), `blendDst` (`OneMinusSrcAlphaFactor`), `blendEquation` (`AddEquation`), `blendSrcAlpha`, `blendDstAlpha`, `blendEquationAlpha` (все `null`), `blendColor` (`(0,0,0)`), `blendAlpha` (`0`); действуют только при `blending = CustomBlending`.

Методы: `clone()`, `copy( source )`, `setValues( values )`, `dispose()` (вызывает событие `dispose`), `toJSON`, `fromJSON`; только с WebGLRenderer: `onBeforeCompile( shaderobject, renderer )`, `onBeforeRender`, `customProgramCacheKey()`. Для своей логики материала документация рекомендует WebGPURenderer с узловыми материалами и TSL.

Часто встречающиеся свойства встроенных материалов мешей: `color` (`(1,1,1)`), `fog` (`true`), `wireframe` (`false`), `flatShading` (`false`, где есть). Свойство `fog` убрано с общего `Material` (r140): оно есть только у материалов, поддерживающих туман.

## MeshStandardMaterial

| Свойство | Умолчание | Смысл |
|---|---|---|
| `color` | `(1,1,1)` | базовый цвет |
| `roughness` | `1` | `0` — гладкое зеркало, `1` — полностью диффузный; умножается на `roughnessMap` |
| `metalness` | `0` | умножается на `metalnessMap` |
| `emissive`, `emissiveIntensity` | `(0,0,0)`, `1` | собственное свечение |
| `map` | `null` | карта цвета, модулируется `color`, обычно `SRGBColorSpace` |
| `roughnessMap` | `null` | зелёный канал |
| `metalnessMap` | `null` | синий канал |
| `normalMap`, `normalMapType`, `normalScale` | `null`, `TangentSpaceNormalMap`, `(1,1)` | карта нормалей (другой тип — `ObjectSpaceNormalMap`); для карт, нарисованных в левосторонней системе, инвертировать `y` у `normalScale` |
| `bumpMap`, `bumpScale` | `null`, `1` | карта рельефа; игнорируется при заданной карте нормалей; с r158 не зависит от масштаба UV |
| `displacementMap`, `displacementScale`, `displacementBias` | `null`, `1`, `0` | смещение вершин: в отличие от остальных карт, которые меняют только затенение, сдвигает геометрию — смещённые вершины бросают тень и перекрывают другие объекты; нормали после сдвига рендерер не пересчитывает, поэтому в пару нужна карта нормалей |
| `aoMap`, `aoMapIntensity` | `null`, `1` | красный канал; нужен второй набор UV |
| `lightMap`, `lightMapIntensity` | `null`, `1` | нужен второй набор UV |
| `emissiveMap` | `null` | карта свечения |
| `alphaMap` | `null` | читается зелёный канал |
| `envMap`, `envMapIntensity`, `envMapRotation` | `null`, `1`, `(0,0,0)` | карта окружения материала (внутренне обрабатывается `PMREMGenerator`); поворот в радианах; `envMapIntensity` действует только на собственный `envMap` материала, для окружения сцены есть `Scene.environmentIntensity` (с r163) |
| `flatShading`, `fog`, `wireframe` | `false`, `true`, `false` | прочее |

Канал UV для `aoMap` и `lightMap` задаётся свойством `channel` текстуры карты (`0` — `uv`, `1` — `uv1`, `2` — `uv2`, `3` — `uv3`); атрибуты `uv`, `uv2`, `uv3`, `uv4` стали `uv`, `uv1`, `uv2`, `uv3` (r152). Цветовые пространства карт — в [color-management.md](color-management.md).

## MeshPhysicalMaterial

Добавляет к Standard (большинство эффектов выключено по умолчанию):

| Группа | Свойства и умолчания |
|---|---|
| Анизотропия | `anisotropy` `0` (от 0 до 1), `anisotropyRotation` `0` (радианы), `anisotropyMap` `null` |
| Лак | `clearcoat` `0`, `clearcoatRoughness` `0`, `clearcoatMap`, `clearcoatRoughnessMap`, `clearcoatNormalMap` (все `null`), `clearcoatNormalScale` `(1,1)` |
| Шероховатость диффузии | `diffuseRoughness` `0` (0 — Ламберт, выше — модель EON), `diffuseRoughnessMap` `null` |
| Радужность | `iridescence` `0`, `iridescenceIOR` `1.3` (от 1.0 до 2.333), `iridescenceThicknessMinimum` `100` нм, `iridescenceThicknessMaximum` `400` нм, `iridescenceMap`, `iridescenceThicknessMap` `null`; `iridescenceThicknessRange` `[100,400]` устарело с r187 |
| Прозрачность (transmission) | `transmission` `0` (при ненулевом значении ставить `opacity` равным `1`), `transmissionMap` `null`, `thickness` `0` (0 — тонкая стенка), `thicknessMap` `null`, `attenuationDistance` `Infinity`, `attenuationColor` `(1,1,1)`, `dispersion` `0` (только для прозрачных), `ior` `1.5` (от 1.0 до 2.333) |
| Отражательная способность | `reflectivity` `0.5` (соответствует `ior` 1.5; не влияет при `metalness` равном 1), `specularIntensity` `1` и `specularColor` `(1,1,1)` (только неметаллы), `specularIntensityMap`, `specularColorMap` `null`, `retroreflectivity` `0` |
| Блеск ткани | `sheen` `0`, `sheenColor` `(0,0,0)`, `sheenRoughness` `1`, `sheenColorMap`, `sheenRoughnessMap` `null`; в r132 цветовое свойство `sheen` было переименовано в `sheenTint`, но в r187 `sheenTint` нет: цвет блеска — `sheenColor`, `sheen` — число; выпуск перехода от `sheenTint` к `sheenColor` не установлен |

Свойство рендерера `transmissionResolutionScale` (по умолчанию `1`) можно снизить для ускорения при `transmission`. Свойство `MeshStandardMaterial.refractionRatio` и режим `CubeUVRefractionMapping` убраны в r139: для преломления использовать transmission у `MeshPhysicalMaterial`.

## Примеры

### Пример 1: стекло

**Вход:** прозрачный стеклянный объект с преломлением.

**Результат:** `MeshPhysicalMaterial` с `transmission: 1`, `thickness`, `ior`, `roughness` около нуля и `opacity` равным `1`; для качества задана карта окружения (см. [lights-and-shadows.md](lights-and-shadows.md)); при просадке скорости снижен `renderer.transmissionResolutionScale`.

### Пример 2: прозрачность с обрезкой по альфе

**Вход:** листва с PNG и вырезом по альфе.

**Результат:** `alphaTest` больше нуля (материал не рисуется там, где непрозрачность ниже значения); при `alphaHash = true` сортировка не требуется, но результат шумный; для сглаживания краёв — `alphaToCoverage` при `antialias: true`.
