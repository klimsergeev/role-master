# Каталог дополнений

## Назначение

Справочник по папкам дополнений: что лежит в каждой, чтобы найти нужный класс под задачу.

## Правила

- Дополнения лежат в `examples/jsm` пакета и подключаются путём `three/addons/<папка>/<файл>.js`; отдельной установки они не требуют, каждое подключается отдельным импортом.
- Список ниже может не покрывать каждую запись каталога; чего в нём нет — проверять по установленному пакету.
- Не все дополнения работают с WebGPURenderer: известные соответствия — в [webgpu-porting.md](webgpu-porting.md).
- Вне охвата скилла: подробности классов WebXR, аудио и физики и генераторов; здесь они только названы.

## Папки

| Папка | Что лежит |
|---|---|
| `animation` | `AnimationClipCreator`, `CCDIKSolver`, `CCDIKHelper` |
| `capabilities` | проверки возможностей `WebGL` и `WebGPU` |
| `controls` | `ArcballControls`, `DragControls`, `FirstPersonControls`, `FlyControls`, `MapControls`, `OrbitControls`, `PointerLockControls`, `TrackballControls`, `TransformControls` — см. [controls-and-picking.md](controls-and-picking.md) |
| `csm` | каскадные карты теней (`CSM`, `CSMFrustum`, `CSMHelper`, `CSMShadowNode`, `CSMShader`) |
| `curves` | кривые: узлы и NURBS (`NURBSCurve`, `NURBSSurface`, `NURBSVolume`, `TorusKnot`, `TrefoilKnot`, `HelixCurve`, `HeartCurve` и другие) |
| `effects` | `AnaglyphEffect`, `AsciiEffect`, `OutlineEffect`, `ParallaxBarrierEffect`, `StereoEffect` |
| `environments` | `RoomEnvironment`, `DebugEnvironment`, `ColorEnvironment` |
| `exporters` | `GLTFExporter`, `DRACOExporter`, `EXRExporter`, `KTX2Exporter`, `OBJExporter`, `PLYExporter`, `STLExporter`, `USDZExporter` |
| `generators` | процедурные генераторы (`TreeGenerator`, `CityGenerator`, `TerrainGenerator`, `CarGenerator`, `ForestGenerator`, `PersonGenerator` и другие) |
| `geometries` | `BoxLineGeometry`, `ConvexGeometry`, `DecalGeometry`, `LoftGeometry`, `ParametricGeometry`, `RoundedBoxGeometry`, `TeapotGeometry`, `TextGeometry` |
| `gpgpu` | `BitonicSort`, `CountingSort` |
| `helpers` | `ViewHelper`, `RectAreaLightHelper`, `VertexNormalsHelper`, `VertexTangentsHelper`, `LightProbeHelper`, `OctreeHelper`, `PositionalAudioHelper`, `TextureHelper` и другие — см. [debugging.md](debugging.md) |
| `inspector` | `Inspector` и части его интерфейса (`ColorWheel`, `LUT3DStyle`, `Module`, `Tab`) |
| `interaction` | `InteractionManager` |
| `interactive` | `HTMLMesh`, `InteractiveGroup`, `SelectionBox`, `SelectionHelper` |
| `libs` | вспомогательные библиотеки, в том числе каталоги декодеров `basis` и `draco` и файлы `meshopt_decoder.module.js`, `fflate.module.js`, `lil-gui.module.min.js`, `stats.module.js`, `tween.module.js` |
| `lighting` | `ClusteredLighting`, `DynamicLighting`, `LightMapper`, `LightProbeGrid`, `VXGINode`, `VXGIVolume` |
| `lights` | `LightProbeGenerator`, `RectAreaLightTexturesLib`, `RectAreaLightUniformsLib`, `SunLight` и родственные |
| `lines` | `Line2`, `LineGeometry`, `LineMaterial`, `LineSegments2`, `LineSegmentsGeometry`, `Wireframe`, `WireframeGeometry2` |
| `loaders` | загрузчики форматов — см. [loaders.md](loaders.md) |
| `materials` | `LDrawConditionalLineMaterial`, `WoodNodeMaterial` |
| `math` | `Capsule`, `ConvexHull`, `ImprovedNoise`, `Lut`, `MeshSurfaceSampler`, `OBB`, `Octree`, `SimplexNoise`, `ColorConverter`, `ColorSpaces` |
| `misc` | `GPUComputationRenderer`, `Gyroscope`, `ConvexObjectBreaker`, `MD2Character`, `MorphAnimMesh`, `MorphBlendMesh`, `ProgressiveLightMap`, `Volume`, `VolumeSlice`, `TubePainter` и другие |
| `modifiers` | `EdgeSplitModifier`, `Flow`, `InstancedFlow`, `SimplifyModifier` (на основе meshoptimizer, `modify()` асинхронный с r186), `TessellateModifier` |
| `objects` | `Lensflare`, `Reflector`, `Refractor`, `Sky`, `SkyMesh`, `Water`, `WaterMesh`, `MarchingCubes`, `GroundedSkybox`, `ShadowMesh`, `GaussianSplat` |
| `offscreen` | папка есть в каталоге; назначение не установлено |
| `physics` | `AmmoPhysics`, `JoltPhysics`, `RapierPhysics` |
| `pipelines` | `MeshletDrawingPipeline`, `VisibilityBufferDrawingPipeline` |
| `postprocessing` | `EffectComposer` и проходы (`RenderPass`, `OutputPass`, `UnrealBloomPass`, `ShaderPass` и другие), `FullScreenQuad` — см. [postprocessing.md](postprocessing.md) |
| `renderers` | `CSS2DRenderer`, `CSS3DRenderer`, `SVGRenderer`, `Projector` и их классы объектов |
| `shaders` | описания шейдеров для проходов (`CopyShader`, `FXAAShader`, `OutputShader`, `VignetteShader` и другие) |
| `textures` | `FlakesTexture` |
| `transpiler` | `Transpiler` |
| `tsl` | дополнительные узлы TSL, в том числе папка `display` с узлами эффектов постобработки — см. [postprocessing.md](postprocessing.md) |
| `utils` | `BufferGeometryUtils`, `SkeletonUtils`, `SceneUtils`, `CameraUtils`, `GeometryUtils`, `SortUtils`, `WorkerPool`, `SceneOptimizer`, `ShadowMapViewer`, `WebGLTextureUtils`, `WebGPUTextureUtils` и другие |
| `webxr` | `VRButton`, `ARButton`, `XRButton`, `XRControllerModelFactory`, `XRHandModelFactory`, `OculusHandModel`, `XRPlanes`, `XREstimatedLight`, `Text2D` |

Рядом с папками лежит файл `Addons.js`, на него ссылается `three/addons` без пути.

## Группы справочника классов

Справочник API делится на группы верхнего уровня: Core (анимация, аудио, камеры, ядро, дополнительное, геометрии, помощники, свет, загрузчики, материалы, математика, узлы, объекты, рендереры, сцены, текстуры), Addons, TSL (функции и константы языка шейдеров), Global (константы, перечисления, служебные функции вроде `generateUUID`, `lerp`, `degToRad`).

Подгруппы раздела Addons в справочнике: Animation, Capabilities, Controls, Csm, Curves, Effects, Environments, Exporters, Generators, Geometries, Gpgpu, Helpers, Inspector, Interaction, Interactive, Lighting, Lights, Lines, Loaders, Materials, Math, Misc, Modifiers, Objects, Physics, Pipelines, Postprocessing, Renderers, Shaders, TSL, Textures, Transpiler, Utils, Webxr.

## Известные изменения

- Дополнения подключаются как пространства имён там, где это требуется: `import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js'` (r132); аналогично `DataUtils` (r142), `AnimationUtils` (r143), `Curves` из `CurveExtras` (r138).
- `ParametricGeometry`, `TextGeometry`, `FontLoader` и `Font` вынесены в дополнения (r133); `ParametricGeometries` стал `ParametricFunctions` (r175).
- `dat.gui` заменён `lil-gui` (r135).
- Удалены `SubdivisionModifier`, `OBJLoader2` (r125), `Ocean` (r126), `CinematicCamera` (r170), `LightningStrike` и `LightningStorm` (r153).
- Таблица изменений целиком — [migration-table.md](migration-table.md).

## Примеры

### Пример 1: найти дополнение

**Вход:** нужны гладкие линии с толщиной.

**Результат:** папка `lines`: `Line2`, `LineGeometry`, `LineMaterial`; для WebGPURenderer — `Line2NodeMaterial` ([webgpu-porting.md](webgpu-porting.md)).

### Пример 2: подключить дополнение

**Вход:** подключить `OrbitControls` через import map.

**Результат:** `import { OrbitControls } from 'three/addons/controls/OrbitControls.js';` при записи `"three/addons/"` в import map ([setup.md](setup.md)).
