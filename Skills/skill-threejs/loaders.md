# Загрузчики и форматы ассетов

## Назначение

Процедура и справочник по загрузчикам ядра и дополнений, настройке GLTFLoader с Draco, KTX2 и Meshopt, расширениям glTF, результату загрузки, источникам света и `extras` из glTF, LoadingManager, `loadAsync`, HDR и сжатым текстурам.

## Загрузчики ядра (`three`)

| Класс | Что загружает |
|---|---|
| `Loader` | основа загрузчиков: `load`, `loadAsync`, `parse`, `setPath`, `setCrossOrigin` и другие |
| `LoadingManager` | следит за ходом загрузки элементов у нескольких загрузчиков |
| `FileLoader` | низкоуровневая загрузка ресурсов через Fetch API; используется внутри большинства загрузчиков |
| `ImageLoader` | изображения через HTML `Image` |
| `ImageBitmapLoader` | изображения как `ImageBitmap` |
| `TextureLoader` | текстуры; картинки идут через `ImageLoader` |
| `CubeTextureLoader` | кубические текстуры |
| `DataTextureLoader` | абстрактная основа бинарных текстурных форматов RGBE, EXR, TGA |
| `CompressedTextureLoader` | абстрактная основа сжатых форматов S3TC, ASTC, ETC |
| `AudioLoader` | аудиобуферы |
| `AnimationLoader` | клипы анимации в JSON |
| `BufferGeometryLoader` | геометрии (JSON) |
| `MaterialLoader` | материалы |
| `ObjectLoader` | ресурс в JSON-формате объектов и сцен three.js |
| `NodeLoader`, `NodeMaterialLoader`, `NodeObjectLoader` | узловые объекты, узловые материалы и объекты с узловыми материалами в формате JSON |

`Cache` и `LoaderUtils` в том же разделе — служебные классы.

## Загрузчики дополнений (`three/addons/loaders/`)

| Группа | Классы и форматы |
|---|---|
| 3D-модели | `GLTFLoader` (glTF 2.0, `.gltf` и `.glb`); `OBJLoader` (OBJ) и `MTLLoader` (материалы MTL); `FBXLoader` (FBX); `ColladaLoader` (Collada); `STLLoader` (STL); `PLYLoader` (PLY); `ThreeMFLoader` (3MF); `AMFLoader` (AMF); `USDLoader` (USD, USDA, USDC, USDZ); `VRMLLoader` (VRML); `VTKLoader` (VTK); `XYZLoader` (XYZ); `PCDLoader` (облака точек PCD); `PDBLoader` (PDB); `NRRDLoader` (NRRD); `VOXLoader` (VOX); `TDSLoader` (3DS); `LWOLoader` (LWO2 и LWO3); `MD2Loader` (MD2); `MDDLoader` (позиции вершин по кадрам); `BVHLoader` (BVH, выдаёт `Skeleton` и `AnimationClip`); `GCodeLoader` (GCode); `KMZLoader` (KMZ); `LDrawLoader` (LDraw); `Rhino3dmLoader` (файлы Rhinoceros 3D); `SVGLoader` (SVG); `MaterialXLoader` (MaterialX, `.mtlx` или `.mtlx.zip`; узловые материалы, только WebGPURenderer) |
| Сжатие геометрии и текстур | `DRACOLoader` (Draco; отдельные `.drc` содержат только геометрию; нужен и для glTF); `KTX2Loader` (контейнеры KTX 2.0, текстуры Basis Universal транскодируются в поддерживаемый GPU-формат); `KTXLoader` (KTX); `DDSLoader` (S3TC); `PVRLoader` (PVRTC) |
| HDR и текстурные форматы | `HDRLoader` (RGBE `.hdr`); `HDRCubeTextureLoader` (HDR-кубы); `EXRLoader` (OpenEXR); `UltraHDRLoader` (Ultra HDR); `JXLLoader` (HDR JPEG XL встроенным декодером браузера, half-float, linear sRGB); `TGALoader` (TGA); `TIFFLoader` (TIFF) |
| Освещение и цвет | `IESLoader` (данные распределения света IES как текстура для `IESSpotLight`); `LUT3dlLoader`, `LUTCubeLoader`, `LUTImageLoader` (3DL, Cube LUT, изображения LUT) |
| Шрифты | `FontLoader`, `TTFLoader` (TTF в JSON-формат для `THREE.Font`) |
| Гауссовы сплаты | `GaussianSplatPLYLoader` (PLY), `KSPLATLoader` (`.ksplat`), `SPLATLoader` (`.splat`), `SPZLoader` (`.spz`), `GLTFGaussianSplatLoaderExtension` |

## Настройка GLTFLoader с декодерами

Импорты:

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
```

Сеттеры `GLTFLoader` (каждый возвращает загрузчик):

- `setDRACOLoader( dracoLoader )` — нужен для `KHR_draco_mesh_compression`.
- `setKTX2Loader( ktx2Loader )` — нужен для текстур KTX2.
- `setMeshoptDecoder( meshoptDecoder )` — нужен для `EXT_meshopt_compression`.

Порядок вызовов:

1. Создать `KTX2Loader` и вызвать `detectSupport( renderer )` до загрузки любой текстуры.
2. Создать `GLTFLoader`, при необходимости `setPath( ... )`.
3. Подключить декодеры сеттерами.
4. Загрузить.

```js
const ktx2Loader = new KTX2Loader().detectSupport( renderer );

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath( '<каталог с файлами декодера Draco в вашем проекте или на CDN>/' ); // при стандартной раскладке строку убрать

const loader = new GLTFLoader().setPath( 'models/' );
loader.setDRACOLoader( dracoLoader );
loader.setKTX2Loader( ktx2Loader );
loader.setMeshoptDecoder( MeshoptDecoder );

const gltf = await loader.loadAsync( 'model.glb' );
scene.add( gltf.scene );
```

Подключать нужно только те декодеры, которые есть в файле: Draco — для Draco-сжатия, KTX2 — для текстур KTX2, Meshopt — для Meshopt-сжатия. Путь в `setDecoderPath` — плейсхолдер: адрес каталога с файлами декодера зависит от проекта (сборщик, import map, CDN), его нужно подставить по раскладке файлов проекта; не подставлять путь из каталога примеров библиотеки, которого в проекте может не быть.

### DRACOLoader

- `setDecoderPath( path )` принимает строку-каталог или объект с явными адресами файлов декодера; после начала декодирования конфигурация не меняется. Файлы декодера лежат в `examples/jsm/libs/draco`. При строке загрузчик ищет в каталоге `draco_wasm_wrapper.js`, `draco_decoder.wasm` (WebAssembly) и `draco_decoder.js` (запасной JS); при объекте задаются только `js` и `wasm`, JS-запаса нет.
- Умолчания конструктора в текущем коде указывают на `../libs/draco/` относительно модуля, поэтому при стандартной раскладке файлов `setDecoderPath` можно не вызывать; при нестандартной раскладке и при CDN — задавать.
- `setWorkerLimit( n )` — предел веб-воркеров (по умолчанию `4`); `preload()` заранее загружает файлы декодера; `dispose()` завершает воркеры; `setDecoderConfig` устарел (r185).
- Документация советует один экземпляр `DRACOLoader`, переиспользуемый; он сам выбирает JS или WASM по возможностям браузера.

### KTX2Loader

- `setTranscoderPath( path )` — путь к транскодеру (например, CDN); по умолчанию WASM-транскодер и JS-обёртка грузятся из `examples/jsm/libs/basis`.
- `detectSupport( renderer )` принимает WebGPURenderer или WebGLRenderer, возвращает загрузчик, вызывается до загрузки текстуры. `detectSupportAsync()` устарел (r181): использовать `detectSupport()`.
- `setWorkerLimit( n )`, `dispose()`. Транскодирует в воркерах в GPU-формат по возможностям устройства (BC, ASTC, ETC, PVRTC), запасной вариант — несжатый RGBA; требует WebAssembly. Размеры текстур ETC1S и UASTC кратны четырём, для PVRTC — степень двойки.

### Meshopt

`MeshoptDecoder` импортируется из модуля и передаётся в сеттер; путь не задаётся.

## Расширения glTF

Поддерживаются: `KHR_draco_mesh_compression`, `KHR_lights_punctual`, `KHR_materials_anisotropy`, `KHR_materials_clearcoat`, `KHR_materials_diffuse_roughness`, `KHR_materials_dispersion`, `KHR_materials_emissive_strength`, `KHR_materials_ior`, `KHR_materials_specular`, `KHR_materials_transmission`, `KHR_materials_iridescence`, `KHR_materials_unlit`, `KHR_materials_volume`, `KHR_mesh_quantization`, `KHR_meshopt_compression`, `KHR_texture_basisu`, `KHR_texture_transform`, `EXT_materials_bump`, `EXT_meshopt_compression`, `EXT_mesh_gpu_instancing`, `EXT_texture_avif`, `EXT_texture_webp`.

Через отдельно регистрируемые плагины (`register( callback )`): `KHR_gaussian_splatting`, `KHR_materials_variants`, `MSFT_texture_dds`, `KHR_animation_pointer`, `NEEDLE_progressive`. Поддержка `KHR_materials_pbrSpecularGlossiness` удалена (r147).

## Результат загрузки

`onLoad` и `loadAsync` (и `parseAsync`) отдают объект:

- `scene` — `Group` сцены по умолчанию.
- `scenes` — все сцены ассета.
- `animations` — массив `AnimationClip`.
- `cameras` — массив камер.
- `asset` — метаданные ассета.
- `parser` — внутренний `GLTFParser`.
- `userData` — дополнительные данные.

Порядок узлов в `GLTFLoader` следует ассету (r148). Картинки-`ImageBitmap` не освобождаются сборщиком мусора автоматически, пока на них есть ссылки: при освобождении нужна особая обработка, см. [disposal.md](disposal.md). Воспроизведение клипов — [animation.md](animation.md).

### Источники света и `extras`

- Источники `KHR_lights_punctual` `GLTFLoader` превращает в `DirectionalLight`, `PointLight` или `SpotLight`. `range` становится `distance` (без `range` — `0`, предела нет); `intensity` переносится как есть: по спецификации расширения у точечного и прожекторного источника это канделы, у направленного — люксы. У прожектора `angle = outerConeAngle` (по умолчанию `π / 4`) и `penumbra = 1 − innerConeAngle / outerConeAngle`. Цель направленного и прожекторного источника — дочерний объект в `( 0, 0, −1 )`: свет смотрит вдоль локальной оси `−Z` своего узла.
- По спецификации расширения масштаб узла меняет положение источника, но не `range` и не `intensity`; у направленного источника положение и масштаб влияют только на ориентацию. Пересчёт света под новый масштаб модели — в [lights-and-shadows.md](lights-and-shadows.md).
- Объект `extras` из glTF копируется в `userData` узла, меша, материала, текстуры, камеры, источника света, анимации и сцены; `extras` простого типа (строка, число) пропускается с предупреждением в консоли.

## LoadingManager и loadAsync

`new LoadingManager( onLoad, onProgress, onError )`:

- Свойства-обратные вызовы (умолчание `undefined`): `onStart` (элемент начал загружаться), `onLoad` (все загружены), `onProgress` (загружен один элемент), `onError`.
- Загрузчики вызывают у менеджера `itemStart( url )`, `itemEnd( url )`, `itemError( url )`.
- `setURLModifier( transform )` получает адрес перед запросом и может вернуть новый (ресурсы из ZIP, перетаскивание, data URI); `resolveURL( url )`, `addHandler( regex, loader )`, `removeHandler( regex )`, `getHandler( file )` (возвращает загрузчик или `null`).
- Если менеджер не передан, загрузчики используют глобальный `DefaultLoadingManager`; отдельные менеджеры дают независимый учёт прогресса: `new GLTFLoader( manager )`.

`Loader` (основа): `load( url, onLoad, onProgress, onError )`; `loadAsync( url, onProgress ) : Promise` — асинхронная версия, выполняется после загрузки; `setPath`, `setResourcePath`, `setCrossOrigin` (по умолчанию `'anonymous'`), `setWithCredentials` (`false`), `setRequestHeader`; свойство `cache` по умолчанию `'default'` (режим HTTP-кэша для `fetch()`). С r184 `FileLoader.load()` и `ImageBitmapLoader.load()` ничего не возвращают: использовать `onLoad`.

## HDR и сжатые текстуры

- HDR-окружение: `HDRLoader` (`.hdr`), код — в [lights-and-shadows.md](lights-and-shadows.md); `type` по умолчанию `HalfFloatType`, `setDataType( HalfFloatType | FloatType )`. Родственные: `EXRLoader`, `HDRCubeTextureLoader`, `UltraHDRLoader`, `JXLLoader`. В примерах для WebGPURenderer равнопромежуточное окружение грузится `UltraHDRLoader`. До r180 `HDRLoader` назывался `RGBELoader`; `RGBMLoader` удалён.
- Сжатые текстуры: `KTX2Loader` (`setTranscoderPath`, `detectSupport( renderer )`, затем `loadAsync( 'diffuse.ktx2' )`); устаревшие форматы: `DDSLoader`, `KTXLoader`, `PVRLoader`. `BasisTextureLoader` заменён `KTX2Loader`. У `CompressedTexture` мипмапы должны быть внутри файла.
- Цветовые пространства загруженных текстур — [color-management.md](color-management.md).

## Примеры

### Пример 1: модель с Draco

**Вход:** `scene.glb` со сжатыми мешами.

**Результат:** `GLTFLoader` с `DRACOLoader` и `setDecoderPath` на каталог декодера проекта (при стандартной раскладке вызов не нужен), `await loader.loadAsync()`, `scene.add( gltf.scene )`.

### Пример 2: модель с текстурами KTX2 и Meshopt в приложении на WebGPURenderer

**Вход:** `.glb` с `KHR_texture_basisu` и `EXT_meshopt_compression`.

**Результат:** `new KTX2Loader().detectSupport( renderer )` после инициализации рендерера (`await renderer.init()`), `setKTX2Loader`, `setMeshoptDecoder( MeshoptDecoder )`; Draco не подключается.
