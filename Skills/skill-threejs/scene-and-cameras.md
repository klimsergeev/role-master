# Сцена, объекты и камеры

## Назначение

Справочник по Object3D (преобразования, иерархия, видимость, порядок отрисовки, слои, матрицы), свойствам Scene и классам камер.

## Object3D: преобразования

| Свойство | Умолчание | Смысл |
|---|---|---|
| `position` | `(0,0,0)` | Vector3, локальная позиция |
| `rotation` | `(0,0,0)` | Euler, локальное вращение в радианах |
| `quaternion` | — | Quaternion, то же вращение кватернионом |
| `scale` | `(1,1,1)` | Vector3 |
| `up` | `Object3D.DEFAULT_UP` = `(0,1,0)` | направление «вверх» для `lookAt`; по умолчанию также положение DirectionalLight и HemisphereLight |
| `pivot` | `null` | если задан, вращение и масштаб идут вокруг него, а не вокруг начала координат объекта |

Методы:

- Относительные: `rotateX( angle )`, `rotateY`, `rotateZ` (локальные оси, радианы); `rotateOnAxis( axis, angle )` (локальная нормализованная ось); `rotateOnWorldAxis( axis, angle )`; `translateX`, `translateY`, `translateZ( distance )`; `translateOnAxis( axis, distance )`.
- Прямые: `lookAt( x | Vector3, y, z )` (точка в мировых координатах; не поддерживается у родителей с неравномерным масштабом); `setRotationFromEuler`, `setRotationFromQuaternion`, `setRotationFromAxisAngle`, `setRotationFromMatrix`; `applyMatrix4`, `applyQuaternion`.
- Мировые величины: `getWorldPosition( target )`, `getWorldQuaternion`, `getWorldScale`, `getWorldDirection`; `localToWorld( vector )`, `worldToLocal( vector )`.

## Object3D: иерархия

- `parent` (`null`), `children`; `add( object )` сначала снимает объект с текущего родителя (родитель у объекта один); `remove( object )`, `removeFromParent()`, `clear()` (убирает всех потомков).
- `attach( object )` добавляет потомком, сохраняя мировое преобразование; не поддерживается при неравномерном масштабе узлов.
- Поиск: `getObjectById`, `getObjectByName`, `getObjectByProperty`, `getObjectsByProperty`. Обход: `traverse( callback )`, `traverseVisible( callback )` (не заходит в невидимые), `traverseAncestors( callback )`. Менять граф сцены внутри обхода не рекомендуется.
- События: `added`, `removed`, `childadded`, `childremoved`, `dispose`.
- `clone( recursive = true )`, `copy( source, recursive = true )`.
- `dispose()` (с r186) освобождает GPU-ресурсы самого объекта и вызывает событие `dispose`; геометрии, материалы и текстуры могут быть общими и освобождаются отдельно. Если свой класс переопределяет `dispose()`, внутри вызывать `super.dispose()`.

## Object3D: видимость, тени, порядок

- `visible` — `true`; `frustumCulled` — `true`; `castShadow` — `false`; `receiveShadow` — `false`.
- `renderOrder` — `0`; сортировка от меньшего к большему; непрозрачные и прозрачные объекты сортируются независимо; значение, заданное у `Group`, действует на всех потомков, и они отрисовываются вместе.
- `customDepthMaterial`, `customDistanceMaterial` — нужны для корректных теней, когда вершинный шейдер смещает вершины; только WebGLRenderer.
- `static` (`false`) — объект после первой отрисовки не меняется; имеет смысл только у WebGPURenderer.
- Обратные вызовы: `onBeforeRender`, `onAfterRender`, `onBeforeShadow`, `onAfterShadow`. Прочее: `name`, `userData` (без функций: они не клонируются), `uuid`, `id`, `animations`.

## Object3D: слои

- `layers` — объект виден камере, только если у них есть хотя бы один общий слой; свойство фильтрует и пересечения `Raycaster`.
- Слоёв 32, номера от `0` до `31`, хранятся битовой маской (`mask`); новый набор состоит только из слоя `0`, поэтому все объекты по умолчанию в слое `0`.
- Методы `Layers`: `set( layer )` (только этот слой), `enable( layer )`, `disable( layer )`, `toggle( layer )`, `enableAll()`, `disableAll()`, `isEnabled( layer )`, `test( layers )` (есть ли общий слой).

## Object3D: матрицы

| Свойство или метод | Умолчание | Смысл |
|---|---|---|
| `matrix` | — | Matrix4, локальное преобразование |
| `matrixWorld` | — | Matrix4, мировое преобразование; без родителя равно `matrix` |
| `matrixAutoUpdate` | `true` | движок каждый кадр пересчитывает локальную матрицу; при `false` вызывать `updateMatrix()` самому |
| `matrixWorldAutoUpdate` | `true` | движок пересчитывает мировую матрицу; при `false` обновлять `matrixWorld` самому |
| `matrixWorldNeedsUpdate` | `false` | при `true` мировая матрица пересчитывается в этом кадре, и флаг сбрасывается |
| `updateMatrix()` | — | считает локальную матрицу из position, rotation, scale |
| `updateMatrixWorld( force = false )` | — | обновляет мировую матрицу объекта и потомков (и локальную); `force = true` пересчитывает, даже если флаг `false` |
| `updateWorldMatrix( updateParents = false, updateChildren = false, force = false )` | — | то же с выбором предков и потомков |

Значения `matrixAutoUpdate` и `matrixWorldAutoUpdate` по умолчанию берутся из `Object3D.DEFAULT_MATRIX_AUTO_UPDATE` и `Object3D.DEFAULT_MATRIX_WORLD_AUTO_UPDATE` (оба `true`). В следующем выпуске r188 эти статические значения объявлены устаревшими: задавать нужно у каждого объекта.

## Scene

| Свойство | Умолчание | Смысл |
|---|---|---|
| `background` | `null` | `Color`, `Texture` (плоский фон) или кубическая или равнопромежуточная текстура (небо) |
| `backgroundBlurriness` | `0` | от `0` до `1`; действует только на фоны-карты окружения |
| `backgroundIntensity` | `1` | только для текстур фона |
| `backgroundRotation` | Euler `(0,0,0)` | радианы; только для фонов-карт окружения |
| `environment` | `null` | карта окружения для всех физических материалов сцены; не переопределяет `envMap` самого материала |
| `environmentIntensity` | `1` | действует только на карты в `scene.environment` |
| `environmentRotation` | Euler `(0,0,0)` | радианы; только для `scene.environment` |
| `fog` | `null` | `Fog` или `FogExp2` |
| `overrideMaterial` | `null` | материал, подменяющий все материалы сцены (материал с `allowOverride = false` не подменяется) |

С r184 вращение фона и окружения согласовано с вращением объектов. Установка окружения — в [lights-and-shadows.md](lights-and-shadows.md). Параметры классов `Fog` и `FogExp2`: не установлено.

## Камеры

- `Camera` — абстрактная основа (наследует `Object3D`): `matrixWorldInverse`, `projectionMatrix`, `projectionMatrixInverse`, `coordinateSystem`, `reversedDepth` (`false`). Камера смотрит вдоль своей локальной оси −Z.
- `PerspectiveCamera( fov = 50, aspect = 1, near = 0.1, far = 2000 )` — перспектива; `fov` — вертикальный угол в градусах, `aspect` обычно ширина canvas на высоту. Свойства: `zoom` (`1`), `focus` (`10`, для стереоскопии и глубины резкости), `filmGauge` (`35` мм), `filmOffset` (`0`), `view` (`null`, задаётся `setViewOffset( fullWidth, fullHeight, x, y, width, height )` и `clearViewOffset()`). `near` больше `0` и меньше `far`; `0` для перспективной камеры недопустим. Методы: `setFocalLength`, `getFocalLength`, `getEffectiveFOV`, `getViewSize( distance, target )`, `getViewBounds`.
- `OrthographicCamera( left = -1, right = 1, top = 1, bottom = -1, near = 0.1, far = 2000 )` — размер объектов не зависит от расстояния; `zoom` (`1`), `view` (`null`); `near = 0` допустим.
- `ArrayCamera( array = [] )` — массив подкамер `PerspectiveCamera` (свойство `cameras`), у каждой должен быть `viewport`; для эффективной отрисовки набором камер (важно для VR). `perCameraFrustumCulled` — `false`.
- `CubeCamera( near, far, renderTarget )` — рендерит окружение в `WebGLCubeRenderTarget`, пригодный как карта окружения для отражений в реальном времени; `update( renderer, scene )` рендерит в цель; `updateCoordinateSystem()` вызывается при смене системы координат. Наследует `Object3D`, а не `Camera`. С WebGPURenderer цель — `CubeRenderTarget` (r183).
- `StereoCamera()` — две перспективные камеры (`cameraL` на слое `1`, `cameraR` на слое `2`) для анаглифа и параллакс-барьера; `eyeSep` — `0.064`, `aspect` — `1`; `update( camera )` обновляет по перспективной камере.

### Когда вызывать `updateProjectionMatrix()`

`updateProjectionMatrix()` у `PerspectiveCamera` и `OrthographicCamera` вызывается после изменения любого параметра камеры: `fov`, `aspect`, `near`, `far`, `zoom`, границ усечённой пирамиды. Типичный случай — смена размера окна: `camera.aspect = width / height; camera.updateProjectionMatrix();`.

## Примеры

### Пример 1: объект поверх другого

**Вход:** плоскость-подсказка должна рисоваться поверх сцены.

**Результат:** `material.depthTest = false`, `mesh.renderOrder = 10`; прозрачность — `transparent = true`; описание полей материала — [materials.md](materials.md).

### Пример 2: объект не виден камере

**Вход:** объект есть в сцене, но не виден.

**Результат:** проверить слои (`camera.layers.test( object.layers )`), `visible`, положение относительно `near` и `far`, а для объектов с изменёнными вершинами или экземплярами — устаревшие ограничивающие объёмы при `frustumCulled = true`.
