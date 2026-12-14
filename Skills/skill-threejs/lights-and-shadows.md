# Свет, тени и окружение

## Назначение

Процедура и справочник по источникам света и единицам интенсивности, пересчёту света и теней при изменении масштаба сцены, включению и настройке теней, освещению по изображению окружения.

## Источники света

Все наследуют `Light` (который наследует `Object3D`): `Light( color = 0xffffff, intensity = 1 )`, свойства `color` и `intensity`. Для WebGPURenderer новый класс света регистрируется через `Light.registerNode( lightNodeClass )`.

| Класс | Конструктор | Особенности |
|---|---|---|
| `AmbientLight` | `( color = 0xffffff, intensity = 1 )` | освещает все объекты одинаково; направления нет; тени не бросает |
| `HemisphereLight` | `( skyColor = 0xffffff, groundColor = 0xffffff, intensity = 1 )` | над сценой, цвет плавно меняется от неба к земле; тени не бросает; свойство `groundColor` |
| `DirectionalLight` | `( color = 0xffffff, intensity = 1 )` | параллельные лучи из бесконечно далёкого источника; направление — от `position` света к `target.position`, вращение не влияет; `target` (`Object3D`) нужно добавить в сцену, иначе его позиция не учитывается; тени через `shadow` (`DirectionalLightShadow`) |
| `PointLight` | `( color = 0xffffff, intensity = 1, distance = 0, decay = 2 )` | точка, во все стороны; `distance` — предельная дальность (`0` — без предела; при ненулевой свет следует закону обратных квадратов и затем быстро спадает к нулю у границы, что не физично); `decay` `2` для физически корректной отрисовки не менять; тени через `shadow` (`PointLightShadow`) |
| `SpotLight` | `( color = 0xffffff, intensity = 1, distance = 0, angle = Math.PI / 3, penumbra = 0, decay = 2 )` | конус из точки; `angle` — максимальный угол в радианах (не больше `Math.PI / 2`); `penumbra` от `0` до `1` — доля затухания конуса; `target` как у DirectionalLight; `map` (`null`) — текстура, модулирующая цвет света, отключается при `castShadow = false`; тени через `shadow` (`SpotLightShadow`) |
| `RectAreaLight` | `( color = 0xffffff, intensity = 1, width = 10, height = 10 )` | равномерное излучение с прямоугольника (окна, ленты); тени не поддерживает; работает только с PBR-материалами (`MeshStandardMaterial`, `MeshPhysicalMaterial`); перед использованием вызвать `RectAreaLightUniformsLib.init()` (WebGLRenderer) или `THREE.RectAreaLightNode.setLTC( RectAreaLightTexturesLib.init() )` (WebGPURenderer); направляется вращением (например, `lookAt`), а не целью |
| `LightProbe` | `( sh, intensity = 1 )` | свет не излучает: хранит свет, проходящий через пространство, как `SphericalHarmonics3` (диффузные зонды, аналог карты облучённости); обычно создаётся из карт окружения через `LightProbeGenerator` или из WebXR-оценки света; в r188 объявлен устаревшим |

Эмиссия материала (`emissive`, `emissiveMap`) — свечение самой поверхности; другие объекты она не освещает: WebGLRenderer собирает освещение только из объектов-источников сцены. Светильнику, который должен освещать стены и землю вокруг, нужен рядом источник света (`PointLight`, `SpotLight`), а светящийся материал показывает сам излучатель.

### Единицы интенсивности

- `PointLight` и `SpotLight`: `intensity` в канделах (cd); свойство `power` — световой поток в люменах (lm), изменение `power` меняет `intensity`. У `RectAreaLight` тоже есть `power` в люменах.
- Для `AmbientLight`, `HemisphereLight`, `DirectionalLight`, `RectAreaLight` и `LightProbe` единицы интенсивности не установлены; с r155 известно, что `AmbientLight`, `HemisphereLight` и `DirectionalLight` не в единицах СИ.
- Типовые стартовые значения: `1` для ambient, hemisphere и directional, около `150` для point и spot, около `5` для `RectAreaLight`.

### Изменения r155 и перенос старого вида

- С r155 интенсивности не умножаются внутри на π, а у point и spot физически корректное затухание; `useLegacyLights` по умолчанию `false` и объявлено устаревшим (анонс обещал его удаление в r165; выпуск удаления не установлен). У point и spot интенсивность в канделах и обычно требует намного больших значений, чем раньше.
- Чтобы получить прежний вид: интенсивности `AmbientLight`, `HemisphereLight`, `DirectionalLight` и карт освещённости умножить на π. Для point и spot множителя нет, прежнее затухание полностью восстановить нельзя (вычисления в шейдерах различаются). Временное средство из объявления r155 — `useLegacyLights = true` — годится только для r155–r164 как переходная мера; на r187 его не писать (свойство устарело, выпуск удаления не установлен): интенсивности пересчитываются по правилам выше.
- Для физически корректного света нужен реальный масштаб (1 единица = 1 метр) и умолчание `decay` равное `2`.
- r147: `decay` у `PointLight` и `SpotLight` по умолчанию `2` вместо `1`; вернуть `1`, чтобы сохранить прежнее поведение.

### Масштаб сцены и преобразование родителя

- Преобразование родителя двигает и поворачивает источник, но скалярные настройки рендерер берёт как есть, без мирового масштаба: `distance`, `intensity`, `decay`, `near` и `far` теневой камеры, `bias`.
- При равномерном масштабировании всей сцены в `s` раз точечный и прожекторный источник дают на соответствующих поверхностях прежнюю освещённость при неизменной экспозиции, если `distance' = s × distance` и `intensity' = s² × intensity`: освещённость спадает обратно квадрату расстояния. Это равенство картинки, а не физический закон. Направленный свет с расстоянием не спадает, его `intensity` не пересчитывается.
- Пересчёт повторить, если вместе с масштабом меняются экспозиция, материалы, размер источника, `decay` или пропорции геометрии.
- Источники, которыми владеет сцена, ставить по итоговым мировым положениям после приведения модели к масштабу либо держать источник и светильник под одним родителем.

### Изменения следующего выпуска (r188)

- `LightProbe`, `LightProbeGenerator` и `LightProbeHelper` объявлены устаревшими, зонд больше не освещает; замена — `Scene.environment` или `LightProbeGrid`.
- `AmbientLight` и `HemisphereLight` добавляют блик (specular) для стандартных и физических материалов.

## Тени

### Включение

1. `renderer.shadowMap.enabled = true;` (по умолчанию `false`).
2. `light.castShadow = true;` (по умолчанию `false`). Тень есть только у `DirectionalLight`, `PointLight` и `SpotLight`; `AmbientLight`, `HemisphereLight` и `RectAreaLight` тени не бросают.
3. У каждого меша: `mesh.castShadow = true;` чтобы закрывать свет, `mesh.receiveShadow = true;` чтобы показывать тени (по умолчанию оба `false`). Земля обычно только принимает, куб или сфера могут и то и другое.

### Настройки рендерера (`renderer.shadowMap`)

| Свойство | Умолчание | Смысл |
|---|---|---|
| `enabled` | `false` | тени включены |
| `type` | `PCFShadowMap` | `BasicShadowMap`, `PCFShadowMap`, `VSMShadowMap` |
| `autoUpdate` | `true` | `false` для статических теней |
| `needsUpdate` | `false` | `true` обновляет карту при следующем `render` |

Типы карт теней: `BasicShadowMap` — без фильтрации, быстрее всех, качество ниже; `PCFShadowMap` — фильтрация по проценту (Percentage-Closer Filtering); `VSMShadowMap` — дисперсионная карта, все принимающие тень объекты тоже её бросают, не поддерживается для точечных источников; `PCFSoftShadowMap` — устарел у WebGLRenderer и убран у WebGPURenderer в r186, использовать `PCFShadowMap`. Выпуск, с которого он устарел у WebGLRenderer, источники называют по-разному: r182 (список изменений между выпусками) и r186 (описание типов теневых карт, рендерер не назван); на то, как писать код для r187, это не влияет.

### Настройки света (`light.shadow`)

| Свойство | Умолчание | Смысл |
|---|---|---|
| `mapSize` | `(512,512)` | размер карты; степени двойки; выше — качественнее и дороже; предел — `renderer.capabilities.maxTextureSize` |
| `bias` | `0` | смещение нормализованной глубины при решении, в тени ли поверхность; малые поправки около `0.0001` могут убрать артефакты |
| `normalBias` | `0` | смещение позиции запроса к карте теней вдоль нормали; увеличение убирает «рябь» (shadow acne), особенно на больших сценах при пологих углах света, ценой возможных искажений тени |
| `radius` | `1` | значения выше `1` размывают края; высокие дают полосы (больший `mapSize` допускает больший `radius`); с `BasicShadowMap` не действует |
| `blurSamples` | `8` | выборки размытия карты VSM |
| `intensity` | `1` | от `0` до `1` |
| `autoUpdate` | `true` | при `false` задавать `needsUpdate = true` и рендерить для обновления |
| `needsUpdate` | `false` | обновить на следующей отрисовке |
| `camera` | — | вид света |
| `biasNode` | `null` | только WebGPURenderer; при заданном значении переопределяет `bias` |
| `mapType` | `UnsignedByteType` | тип карты |

Теневая камера по типу света:

- `DirectionalLight` — `OrthographicCamera` (настраиваются `left`, `right`, `top`, `bottom`, `near`, `far`, `zoom`).
- `SpotLight` — `PerspectiveCamera`: угол обзора следует за `angle` света, отношение сторон — за размером карты. У `SpotLightShadow` есть `focus` (`1`, от `0` до `1`, доля угла обзора теневой камеры от угла прожектора) и `aspect` (`1`).
- `PointLight` — шесть видов (по грани куба); значимы только `near` и `far`.
- `CameraHelper` на `light.shadow.camera` показывает затеняемую область.
- Значения теневых камер по умолчанию для каждого типа света не установлены.

Особенности: сцена рисуется один раз на каждый источник с тенью (шесть раз для `PointLight`); слишком большая область теневой камеры даёт блочные тени; объекты ближе `near` не принимают тень, дальше `far` — всегда в тени; плоскости вровень друг с другом дают z-fighting. Для вершинных смещений нужны `customDepthMaterial` и `customDistanceMaterial` (только WebGLRenderer). Стоимость теней и способы её снизить — в [performance.md](performance.md); отличия WebGPURenderer — в [webgpu-porting.md](webgpu-porting.md).

### Тени под итоговый масштаб

- Область теневой камеры направленного света подгонять под видимые приёмники итоговой сцены, а не под пространство, в котором создавалась модель: от размера области зависит чёткость тени.
- `near` и `far` теневой камеры точечного и прожекторного источника ставить вокруг полезного светового пятна; у маленькой нормализованной сцены они намного меньше, чем у сцены в метрах.
- `bias` и `normalBias` подбирать в итоговом масштабе: значение из большой сцены может оторвать контактную тень от объекта или стереть мелкие детали.

## Окружение по изображению

### Свойства сцены

Значения свойств `environment`, `environmentIntensity`, `environmentRotation`, `background`, `backgroundBlurriness`, `backgroundIntensity`, `backgroundRotation` — в [scene-and-cameras.md](scene-and-cameras.md). `scene.environment` задаёт карту для всех физических материалов и не перекрывает уже заданный `envMap` материала. Для лучшего результата у `MeshStandardMaterial` и `MeshPhysicalMaterial` всегда задавать окружение.

### Фон

- Плоская картинка: `bgTexture.colorSpace = THREE.SRGBColorSpace; scene.background = bgTexture;` (картинка растягивается на экран, если не подогнать `repeat` и `offset` под пропорции).
- Куб: `new THREE.CubeTextureLoader().load( [ pos-x, neg-x, pos-y, neg-y, pos-z, neg-z ] )`, затем `scene.background = texture`.
- Равнопромежуточная: `texture.mapping = THREE.EquirectangularReflectionMapping`, для LDR-картинки `texture.colorSpace = THREE.SRGBColorSpace`, затем `scene.background = texture`.

### HDR-окружение

```js
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const loader = new HDRLoader();
const envMap = await loader.loadAsync( 'textures/sky.hdr' );
envMap.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = envMap;
```

`HDRLoader` читает формат RGBE `.hdr`; `type` по умолчанию `HalfFloatType`, меняется `setDataType( HalfFloatType | FloatType )`. До r180 класс назывался `RGBELoader`.

### PMREMGenerator и RoomEnvironment

`PMREMGenerator( renderer )` строит предфильтрованную мип-радиансную карту окружения: кубическую цель, у которой мип-уровни хранят яркость, отфильтрованную по GGX. Результат `.texture` присваивается `scene.environment` или `envMap` материала.

- `fromScene( scene, sigma = 0, near = 0.1, far = 100, options = {} )` — опции `size` (`256`) и `position` (начало координат).
- `fromEquirectangular( equirectangularTexture, renderTarget = null )` — грань равна четверти ширины картинки, округлённой вниз до степени двойки, но не меньше `256`.
- `fromCubemap( cubemap, renderTarget = null )`, `compileCubemapShader()`, `compileEquirectangularShader()`.
- `dispose()` — освобождает генератор; возвращённые им карты принадлежат вызывающему коду.
- У `Texture` есть `needsPMREMUpdate` (`false`) для повторной генерации и `isPMREMTexture`.
- С r187 PMREM строится на кубических целях отрисовки.

`RoomEnvironment` (`three/addons/environments/RoomEnvironment.js`) — сцена с простой комнатой как вход для `fromScene`:

```js
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const environment = new RoomEnvironment();
const pmremGenerator = new THREE.PMREMGenerator( renderer );
scene.environment = pmremGenerator.fromScene( environment ).texture;
environment.dispose();
pmremGenerator.dispose();
```

`RoomEnvironment.dispose()` вызывать, когда он больше не нужен. Для WebGPURenderer тот же путь работает после `await renderer.init()`; предупреждение о пересоздании PMREM — в [webgpu-porting.md](webgpu-porting.md).

### Отражения в реальном времени

`CubeCamera` рендерит окружение в кубическую цель, которую можно использовать как карту окружения.

## Примеры

### Пример 1: сцена с тенью от солнца

**Вход:** `DirectionalLight` отбрасывает тень на плоскость.

**Результат:** `renderer.shadowMap.enabled = true`, `light.castShadow = true`, `plane.receiveShadow = true`, `mesh.castShadow = true`, `light.target` добавлен в сцену; область теневой камеры подогнана под сцену и проверена `CameraHelper`; при ряби — `normalBias` около малых значений.

### Пример 2: старый код стал темнее после обновления

**Вход:** проект на r150 с `physicallyCorrectLights = false` (старый режим света, по умолчанию) обновили до r187, сцена тёмная.

**Результат:** с r155 старый режим выключен по умолчанию; интенсивности ambient, hemisphere и directional умножены на π, у point и spot интенсивности переведены в канделы и подобраны заново; цветовые пространства проверены по [color-management.md](color-management.md).
