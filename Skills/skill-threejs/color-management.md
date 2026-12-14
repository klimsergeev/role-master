# Управление цветом

## Назначение

Процедура и правила работы с цветом: рабочее пространство, цветовые пространства текстур, вывод на экран, тональная компрессия, постобработка, свои шейдеры и приведение старого кода к нынешним умолчаниям.

## Основа

- `THREE.ColorManagement.enabled` по умолчанию `true`. Цвета материалов, света и шейдеров хранятся в Linear-sRGB; цвета вершин в `BufferAttribute` тоже; рабочее пространство — открытый диапазон Linear-sRGB.
- Цвета, заданные шестнадцатеричным числом или CSS-строкой (`Color.setHex`, `Color.setStyle`), считаются sRGB и в сеттерах переводятся в рабочее пространство; геттеры возвращают sRGB. Аргумент `colorSpace` переопределяет это: `color.setHex( 0x808080, LinearSRGBColorSpace )`.
- Методы `Color` никогда не переводят компоненты RGB и HSL неявно. Явный перевод: `.convertSRGBToLinear()` и `.convertLinearToSRGB()`.
- Переименования в `ColorManagement` (r177): `fromWorkingColorSpace()` и `toWorkingColorSpace()` стали `workingToColorSpace()` и `colorSpaceToWorking()`.
- Многие 3D-форматы обращаются с цветовыми пространствами непоследовательно; наиболее надёжный формат — glTF 2.0 с `GLTFLoader`.

## Цветовое пространство текстуры по роли карты

Умолчание `Texture.colorSpace` — `NoColorSpace`. После создания текстуры задать пространство по таблице.

| Роль карты | Примеры | `colorSpace` |
|---|---|---|
| Цветовые данные (PNG, JPEG) | `map`, `emissiveMap`, `sheenColorMap`, `specularColorMap` | `SRGBColorSpace` |
| Данные освещения | `envMap`, `lightMap` (обычно OpenEXR или `.hdr`, значения могут превышать 1.0) | `LinearSRGBColorSpace` |
| Не цвет | `normalMap`, `roughnessMap`, `metalnessMap`, `aoMap`, `bumpMap`, `displacementMap`, `alphaMap` и прочие карты данных | `NoColorSpace` (умолчание) |
| Фон-картинка | `scene.background` из LDR-изображения (плоский или равнопромежуточный) | `SRGBColorSpace` |

## Вывод на экран

- `renderer.outputColorSpace`: `SRGBColorSpace` или `LinearSRGBColorSpace`; умолчание `SRGBColorSpace`; свойство есть у обоих рендереров.
- Типичные ошибки: нет перевода в sRGB — сцена темнее; двойной перевод (например, при постобработке) — светлее.
- Цели отрисовки: sRGB хорошо работает при 8 битах на канал, Linear-sRGB обычно требует 12 бит и больше (half float).

## Тональная компрессия

- `renderer.toneMapping`: `NoToneMapping` (умолчание), `LinearToneMapping`, `ReinhardToneMapping`, `CineonToneMapping`, `ACESFilmicToneMapping`, `CustomToneMapping`, `AgXToneMapping`, `NeutralToneMapping`.
- `renderer.toneMappingExposure`: число, умолчание `1`.
- Тип выходного буфера для HDR: у WebGLRenderer параметр `outputBufferType` по умолчанию `UnsignedByteType`, для HDR, тональной компрессии и постобработки документация советует `HalfFloatType`; у WebGPURenderer умолчание уже `HalfFloatType`.
- С r155 тональная компрессия рендерера действует только при отрисовке на экран; при постобработке её выполняет `OutputPass`, который читает настройки рендерера.
- У материала `toneMapped` по умолчанию `true`; значение игнорируется при отрисовке в цель, с постобработкой и у WebGPURenderer, где тональная компрессия применяется ко всем материалам.
- WebGLRenderer: фон `scene.background` с текстурой в sRGB (`SRGBColorSpace`) при выводе прямо на экран тональную компрессию не проходит — материал фона получает `toneMapped = false`. С постобработкой `OutputPass` сжимает весь кадр вместе с фоном, и фон выглядит иначе, чем без неё.

## Постобработка

- WebGLRenderer: в конец цепочки проходов ставится `OutputPass`; он выполняет тональную компрессию и перевод цветового пространства по настройкам рендерера. Проход, которому нужен sRGB на входе (например, FXAA), идёт после `OutputPass`; `SMAAPass` работает в linear-sRGB и идёт до него. Подробно — [postprocessing.md](postprocessing.md).
- WebGPURenderer: в `RenderPipeline` тональная компрессия и перевод цвета применяются автоматически в конце цепочки; `renderPipeline.outputColorTransform = false` отключает это, и тогда `renderOutput( scenePass )` ставится в нужной точке цепочки.

## Свои шейдеры

- `ShaderMaterial` и `RawShaderMaterial` сами отвечают за перевод на выходе. Для `ShaderMaterial` достаточно добавить фрагмент `#include <colorspace_fragment>` в конец `main()` фрагментного шейдера. Чанки `encodings_fragment` и `output_fragment` переименованы в r154 в `colorspace_fragment` и `opaque_fragment`.
- Подробности — [glsl-shaders.md](glsl-shaders.md).

## Как старый код догнать до умолчаний

- r150: `ColorManagement.legacyMode = false` стал `ColorManagement.enabled = true`; `physicallyCorrectLights = true` стал `useLegacyLights = false` (смысл инвертирован).
- r152: `ColorManagement.enabled` по умолчанию `true`; `renderer.outputColorSpace` по умолчанию `SRGBColorSpace`; `Texture.colorSpace` по умолчанию `NoColorSpace`. Переименования: `outputEncoding` в `outputColorSpace`, `Texture.encoding` в `Texture.colorSpace`, `sRGBEncoding` в `SRGBColorSpace`, `LinearEncoding` в `LinearSRGBColorSpace`.
- Код уже с `outputEncoding = sRGBEncoding`: переименовать свойства и убрать вызовы `convertSRGBToLinear()` после шестнадцатеричных цветов; вид не должен измениться.
- Код на прежних умолчаниях (`LinearEncoding`) после перехода выглядит мягче: цветовым картам (например, `map`) задать `texture.colorSpace = SRGBColorSpace`, картам данных (нормали, шероховатость) оставить `NoColorSpace`, HDR-текстурам оставить `LinearSRGBColorSpace`, в `ShaderMaterial` добавить включения тональной компрессии и цветового перевода. При встроенной постобработке на r187 `renderer.outputColorSpace` остаётся `SRGBColorSpace`, а `OutputPass` стоит последним в цепочке: он переводит цвет в `renderer.outputColorSpace` (с r155 читает настройки рендерера). Связка `outputColorSpace = LinearSRGBColorSpace` с `OutputPass` на r155 и новее выводит линейный цвет без перевода в sRGB — картинка темнее; совет задавать линейное пространство относился к выпускам r152–r154 и на r187 не применяется.
- Чтобы сохранить прежнее поведение: `THREE.ColorManagement.enabled = false` и `renderer.outputColorSpace = THREE.LinearSRGBColorSpace`; `ColorManagement` отключать до создания любого `THREE.Color`.
- Единицы света, изменившиеся в r155, — в [lights-and-shadows.md](lights-and-shadows.md).

## Проверка перед отдачей

- У каждой текстуры задано пространство по таблице выше.
- Постобработка либо заканчивается `OutputPass` (WebGLRenderer), либо оставляет автоматический вывод (WebGPURenderer).
- Свой шейдер переводит цвет на выходе.
- Нет двойного перевода: ни `outputColorSpace`, ни `OutputPass`, ни ручное преобразование не применяются дважды.

## Не установлено

- Перечень членов класса `ColorManagement` сверх описанного выше.

## Примеры

### Пример 1: текстуры материала

**Вход:** `MeshStandardMaterial` с картой цвета PNG и картой нормалей.

**Результат:** `map.colorSpace = THREE.SRGBColorSpace`, `normalMap` остаётся с `NoColorSpace`.

### Пример 2: сцена светлее ожидаемого с постобработкой

**Вход:** `EffectComposer` с `RenderPass`, своим `ShaderPass` с ручным переводом в sRGB и `OutputPass` в конце.

**Результат:** перевод выполняется дважды (в своём проходе и в `OutputPass`), поэтому картинка светлее; ручной перевод из шейдера убрать, `OutputPass` оставить последним.
