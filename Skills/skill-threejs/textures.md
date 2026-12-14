# Текстуры

## Назначение

Справочник по настройкам текстур с умолчаниями, классам текстур и расходу видеопамяти.

## Правила

- Конструктор: `new Texture( image, mapping, wrapS, wrapT, magFilter, minFilter, format, type, anisotropy, colorSpace )`.
- После первого использования размер, формат и тип текстуры изменить нельзя (с r135): вызвать `dispose()` и создать новую.
- Цветовое пространство задаётся по роли карты: см. [color-management.md](color-management.md).
- Освобождение — `texture.dispose()`; текстуры цели отрисовки освобождает сама цель. Подробности — [disposal.md](disposal.md).

## Настройки

| Свойство | Умолчание | Смысл |
|---|---|---|
| `colorSpace` | `NoColorSpace` | для цветовых данных задать `SRGBColorSpace` или `LinearSRGBColorSpace` |
| `wrapS`, `wrapT` | `ClampToEdgeWrapping` | `RepeatWrapping`, `ClampToEdgeWrapping`, `MirroredRepeatWrapping`; `wrapS` — горизонталь (U), `wrapT` — V; при `repeat` больше `1` нужен `RepeatWrapping` или `MirroredRepeatWrapping`; у 3D и массивных текстур есть ещё `wrapR` |
| `magFilter` | `LinearFilter` | фильтр увеличения |
| `minFilter` | `LinearMipmapLinearFilter` | допустимы `NearestFilter`, `NearestMipmapNearestFilter`, `NearestMipmapLinearFilter`, `LinearFilter`, `LinearMipmapNearestFilter`, `LinearMipmapLinearFilter` |
| `generateMipmaps` | `true` | `false`, если мипмапы создаются вручную; с r170 мипмапы создаются всегда при `true` |
| `mipmaps` | — | массив мипмапов, заданных пользователем |
| `mipmapsAutoUpdate` | `true` | требует `generateMipmaps` |
| `flipY` | `true` | переворот по вертикали при загрузке на GPU; не действует с `ImageBitmap` (переворот задаётся при создании картинки) |
| `premultiplyAlpha` | `false` | то же замечание про `ImageBitmap` |
| `anisotropy` | `Texture.DEFAULT_ANISOTROPY` = `1` | выше — менее размытый результат, чем у обычного мипмапа, ценой числа выборок; максимум — `renderer.capabilities.getMaxAnisotropy()` (WebGLRenderer) или `renderer.getMaxAnisotropy()` (базовый класс WebGPURenderer) |
| `needsUpdate` | `false` | `true` загружает текстуру на GPU при следующей отрисовке; `version` считает, сколько раз ставили |
| `format` | `RGBAFormat` | формат пикселей |
| `type` | `UnsignedByteType` | тип данных |
| `internalFormat` | `null` | внутренний формат |
| `unpackAlignment` | `4` | выравнивание строк |
| `mapping` | `UVMapping` | другие: `CubeReflectionMapping`, `CubeRefractionMapping`, `EquirectangularReflectionMapping`, `EquirectangularRefractionMapping` |
| `offset`, `repeat`, `center` | `(0,0)`, `(1,1)`, `(0,0)` | преобразование UV |
| `rotation` | `0` | радианы, против часовой стрелки |
| `matrixAutoUpdate` | `true` | `false` — задавать `matrix` напрямую |
| `channel` | `0` | `0` — `uv`, `1` — `uv1`, `2` — `uv2`, `3` — `uv3` |
| `onUpdate` | `null` | обратный вызов обновления |
| `source` | — | общий источник данных, полезен для атласов |

Преобразование UV (`offset`, `repeat`, `center`, `rotation`) хранится в текстуре, а не в материале: все материалы с одной текстурой получают один повтор. Разный повтор одной картинки — через `texture.clone()`: клон делит с оригиналом `source` и держит своё преобразование.

## Классы текстур

| Класс | Назначение |
|---|---|
| `Texture` | основа всех текстур |
| `CanvasTexture` | из canvas; сразу ставит `needsUpdate` в `true` |
| `CompressedTexture` | из сжатых данных (обычно `CompressedTextureLoader`); `flipY` и `generateMipmaps` по умолчанию `false`, мипмапы должны быть в файле |
| `CompressedArrayTexture` | массив 2D-текстур из сжатых данных; `addLayerUpdate( layerIndex )` загружает только выбранные слои |
| `CompressedCubeTexture` | кубическая текстура из сжатых данных |
| `CubeTexture` | куб из шести картинок (порядок: px, nx, py, ny, pz, nz); `mapping` по умолчанию `CubeReflectionMapping`, `flipY` `false` |
| `CubeDepthTexture` | сохраняет глубину кубической отрисовки в кубической текстуре с форматом глубины; применяется для теней `PointLight` |
| `Data3DTexture` | трёхмерная текстура из сырых данных (`data`, `width`, `height`, `depth`); `flipY` и `generateMipmaps` `false`, фильтры `NearestFilter`, `unpackAlignment` `1` |
| `DataArrayTexture` | массив текстур из сырого буфера; умолчания как у `Data3DTexture`; есть `addLayerUpdate` |
| `DataTexture` | из сырого буфера (`data`, `width`, `height`, `format`, `type`); фильтры `NearestFilter`, `flipY` и `generateMipmaps` `false`, `unpackAlignment` `1` |
| `DepthTexture` | сохраняет глубину отрисовки; `type` `UnsignedIntType`, `format` `DepthFormat`, фильтры `NearestFilter`, `compareFunction` `null` |
| `ExternalTexture` | создана снаружи в том же контексте (защищённый поток, камера, датчик глубины); принимает `WebGLTexture` или `GPUTexture` |
| `FramebufferTexture` | только для `copyFramebufferToTexture()` рендереров; забирает привязанный буфер кадра; фильтры `NearestFilter`, `generateMipmaps` `false` |
| `HTMLTexture` | из HTML-элемента; сразу ставит `needsUpdate` и обновляется по событиям отрисовки родительского canvas |
| `VideoTexture` | из `HTMLVideoElement`; `generateMipmaps` `false`, `minFilter` `LinearFilter`; у WebGPURenderer `colorSpace` должен быть `SRGBColorSpace`; обновляется автоматически с новым кадром |
| `VideoFrameTexture` | кадры задаются вручную через `setFrame( frame )` (например, из WebCodecs); наследует `VideoTexture` |
| `TextureSource` | источник данных за текстурой; в r186 `Source` переименован в `TextureSource` |

## Память и качество

- Память GPU под текстуру — примерно `width * height * 4 * 1.33` байт независимо от размера и формата файла: картинка 3024 x 3761 размером 157 КБ в JPG занимает около 60 МБ. Видеокарте нужны несжатые данные, JPG в WebGL не экономит память относительно PNG. Совет — держать размеры текстур небольшими.
- Мипмапы — копии, уменьшенные вдвое на каждом шаге до 1x1. `LinearMipmapLinearFilter` даёт самый гладкий результат и читает 8 пикселей на выборку, что дороже, особенно на мобильных.
- Сжатые GPU-форматы (KTX2 и другие) — в [loaders.md](loaders.md); размеры для ETC1S и UASTC должны быть кратны четырём, для PVRTC — степень двойки.
- `HTMLImageElement` берёт размер из `naturalWidth` и `naturalHeight` (r162).

## Примеры

### Пример 1: текстура с повтором

**Вход:** плитку нужно повторить 10 раз по ширине и высоте.

**Результат:** `texture.wrapS = texture.wrapT = THREE.RepeatWrapping; texture.repeat.set( 10, 10 ); texture.colorSpace = THREE.SRGBColorSpace;` для карты цвета.

### Пример 2: динамическая текстура из canvas

**Вход:** рисуется надпись на canvas, которая показывается как карта цвета.

**Результат:** `new THREE.CanvasTexture( canvas )` (флаг `needsUpdate` уже `true`), `colorSpace = SRGBColorSpace`; после перерисовки canvas снова `texture.needsUpdate = true`.
