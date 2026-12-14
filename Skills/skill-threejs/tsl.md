# TSL и узловые материалы

## Назначение

Процедура и справочник по языку шейдеров TSL: импорты, строительные блоки, входные узлы, работа с текстурами, передача значений между этапами, узловые материалы и их слоты, compute-шейдеры.

## Что такое TSL и где работает

- TSL — язык шейдеров на JavaScript: шейдер собирается как граф узлов и транслируется в WGSL (бэкенд WebGPU) или GLSL (бэкенд WebGL 2). Стадии построения графа: `setup`, `analyze`, `generate`.
- TSL используется с WebGPURenderer. WebGLRenderer умеет отрисовать узловые материалы лишь частично, через `setNodesHandler`.
- ЕСЛИ проект на WebGLRenderer и шейдер нужен на GLSL → ТО [glsl-shaders.md](glsl-shaders.md).
- Работают ли все возможности compute на бэкенде WebGL 2: не установлено.
- Совпадает ли описание TSL ниже с r187 до последней детали: версия спецификации не указана, поэтому места, где части документации расходятся, приведены обоими вариантами.

## Импорты

- Функции TSL — из `three/tsl`; узловые материалы и рендереры — из `three/webgpu` (`import * as THREE from 'three/webgpu'`); это отдельные сборки.
- Узлы эффектов постобработки — из `three/addons/tsl/display/<Имя>Node.js`.
- Для tree shaking пользовательские функции помечают: `export const f = /*@__PURE__*/ Fn( ... );`.

```js
import * as THREE from 'three/webgpu';
import { uniform, uv, vec3, time } from 'three/tsl';

const tint = uniform( new THREE.Color( 0xff8800 ) );

const material = new THREE.MeshStandardNodeMaterial();
material.colorNode = vec3( uv().x, uv().y, time.mul( 0.5 ) ).mul( tint );
```

## Строительные блоки

### Fn

- `Fn( function, layout = null )`.
- Параметры массивом: `Fn( ( [ a, b ] ) => { ... } )`; объектом: `Fn( ( { r, g, b } ) => { ... } )`, вызов `col( 0, 1, 0 )` или `col( { r: 0, g: 1, b: 0 } )`.
- `NodeBuilder` передаётся вторым аргументом, если у функции есть параметры, и первым, если их нет.

### uniform

- `uniform( value, type )`: значение — примитив JS или объект three.js (вектор, матрица, цвет, текстура); `type` определяется по значению, если не задан. Есть форма с типом строкой: `uniform( 'float' )`.
- `uniformArray( values, nodeType )`, например `uniformArray( [ new Color(), ... ], 'color' )`.
- Обновление: хуки `.onObjectUpdate( fn )`, `.onRenderUpdate( fn )`, `.onFrameUpdate( fn )`, либо вручную через `.value`.

### Атрибуты

- `attribute( name, nodeType = null )`, `uv( index = 0 )`, `vertexColor( index = 0 )`.
- `instanceIndex`, `vertexIndex`, `drawIndex` — узлы uint.
- `batch( batchMesh )`, `instance( instancedMesh )`.
- `attributeArray( count | typedArray, type = 'float' )` и `instancedArray( count | typedArray, type = 'float' )` — узлы storage-буфера.

### Передача значений между этапами

Посчитать значение на вершинном этапе и использовать на фрагментном:

- функции `varying( node, name )` и `vertexStage( node )` — основная форма в примерах; `varyingProperty( type, name = null, placeholderNode = null )`;
- методные формы `toVarying( name )` и `toVertexStage()` равноценны (r173 переименовал именно методные формы, функции остались).
- Прежние методные имена `.varying()` и `.vertexStage()` в коде не писать: работают ли они в r187, не установлено.

### Константы и преобразования типов

- Конструкторы: `float`, `int`, `uint`, `bool`, `color`, `vec2`, `vec3`, `vec4`, `mat2`, `mat3`, `mat4`, `ivec2`, `ivec3`, `ivec4`, `uvec2`, `uvec3`, `uvec4`, `bvec2`, `bvec3`, `bvec4`; каждый принимает узел, значение или компоненты (`vec3( x, y, z )`, `color( hex )`).
- Методы-преобразования: `.toFloat()`, `.toInt()`, `.toUint()`, `.toBool()`, `.toColor()`, `.toVec2()`, `.toVec3()`, `.toVec4()`, `.toMat2()`, `.toMat3()`, `.toMat4()`, `.toIVec2()`/`3`/`4`, `.toUVec2()`/`3`/`4`, `.toBVec2()`/`3`/`4`. Преобразование происходит и автоматически, когда тип входа и выхода различаются.
- Переменные: `Var( node, name )`, `Const( node, name )`, `createVar( node, name )`, `property( type, name = null, placeholderNode = null )`, `struct( membersLayout, name = null )`; методы `.toVar()` и `.toConst()`.
- Компоненты векторов доступны перестановкой (`.x`, `.y`, `.xy` и так далее).

### Операторы как методы

- Арифметика: `.add()`, `.sub()`, `.mul()`, `.div()`, `.mod()`.
- Сравнение: `.equal()`, `.notEqual()`, `.lessThan()`, `.greaterThan()`, `.lessThanEqual()`, `.greaterThanEqual()`.
- Логика: `.and()`, `.or()`, `.not()`, `.xor()`.
- Побитовые: `.bitAnd()`, `.bitNot()`, `.bitOr()`, `.bitXor()`, `.shiftLeft()`, `.shiftRight()`.
- Присваивание: `.assign()`, `.addAssign()`, `.subAssign()`, `.mulAssign()`, `.divAssign()`.

### Управление потоком

- `If( condition, fn ).ElseIf( condition, fn ).Else( fn )`.
- `Switch( value ).Case( selector, ..., fn ).Default( fn )`; в `Case` можно несколько селекторов (`.Case( 2, 3, 4, fn )`), проваливания между ветками нет.
- `select( condNode, ifNode, elseNode = null )` — тернарный оператор, можно вне `Fn()`.
- Циклы: `Loop( count, ( { i } ) => {} )`; `Loop( { start, end, type, condition, name }, ( { i } ) => {} )`; вложенные `Loop( 10, 5, ( { i, j } ) => {} )`; в обратную сторону `Loop( { start: 10 }, () => {} )`; по условию `Loop( conditionNode, () => {} )`.
- `Break()`, `Continue()`, `Discard( conditional )` (условие необязательно), `Return()`.

### Группы возможностей спецификации

Точные имена и сигнатуры этих групп в скилле не приведены: брать из определений типов установленной версии, а не по памяти.

- математические константы и функции, методы-цепочки на любом узле;
- режимы наложения: `blendBurn()`, `blendDodge()`, `blendScreen()`, `blendOverlay()` (прежние `burn()`, `dodge()`, `screen()`, `overlay()` переименованы в r171);
- утилиты UV (matcap, поворот, сферизация, спрайт-лист, равнопромежуточные преобразования), интерполяция диапазонов, случайные значения, повороты, осцилляторы (синус, квадрат, треугольник, пила), таймер, упаковка нормалей в цвета, структуры, отмена узлов (override), цветокоррекция (яркость, насыщенность, оттенок, постеризация), вспомогательные (бильбординг, шахматка);
- туман: `fog( color, rangeFogFactor( ... ) )` и `fog( color, densityFogFactor( ... ) )` вместо прежних `rangeFog()` и `densityFog()` (r172);
- константа `TWO_PI` вместо прежней `PI2` (r181); `setName()` вместо `label()` (r179);
- массивы (константные, фиксированного размера, типизированные, uniform и storage-массивы).

## Входные узлы

### Положение, нормаль, касательная, бикасательная

| Узел | Тип | Что содержит |
|---|---|---|
| `positionGeometry` | vec3 | атрибут положения геометрии |
| `positionLocal` | vec3 | положение в локальном (модельном) пространстве после изменений на вершинном этапе |
| `positionWorld` | vec3 | положение в мировом пространстве |
| `positionWorldDirection` | vec3 | направление положения в мировом пространстве |
| `positionView` | vec3 | положение в пространстве вида |
| `positionViewDirection` | vec3 | направление положения в пространстве вида |
| `normalGeometry` | vec3 | атрибут нормали геометрии |
| `normalLocal` | vec3 | нормаль в локальном пространстве |
| `normalView` | vec3 | нормаль в пространстве вида |
| `normalViewGeometry` | vec3 | нормаль геометрии в пространстве вида |
| `normalWorld` | vec3 | нормаль в мировом пространстве |
| `normalWorldGeometry` | vec3 | нормаль геометрии в мировом пространстве |
| `tangentGeometry` | vec4 | атрибут касательной геометрии |
| `tangentLocal`, `tangentView`, `tangentWorld` | vec3 | касательная в локальном, видовом и мировом пространстве |
| `bitangentGeometry` | vec3 | бикасательная геометрии |
| `bitangentLocal`, `bitangentView`, `bitangentWorld` | vec3 | бикасательная в локальном, видовом и мировом пространстве |

Документация описывает эти узлы только по именам: содержимое каждого узла сверх имени не установлено.

### Камера

| Узел | Тип | Что содержит |
|---|---|---|
| `cameraNear`, `cameraFar` | float | ближняя и дальняя плоскости |
| `cameraProjectionMatrix` | mat4 | проекционная матрица |
| `cameraProjectionMatrixInverse` | mat4 | обратная проекционная матрица |
| `cameraViewMatrix` | mat4 | матрица вида |
| `cameraWorldMatrix` | mat4 | мировая матрица камеры |
| `cameraNormalMatrix` | mat3 | нормальная матрица камеры |
| `cameraPosition` | vec3 | положение камеры |
| `cameraIndex` | uint | индекс камеры |
| `cameraViewport` | vec4 | область вывода камеры |

### Модель

| Узел | Тип | Что содержит |
|---|---|---|
| `modelWorldMatrix` | mat4 | мировая матрица модели |
| `modelWorldMatrixInverse` | mat4 | обратная мировая матрица |
| `modelViewMatrix` | mat4 | матрица модель-вид |
| `modelNormalMatrix` | mat3 | нормальная матрица модели |
| `modelPosition` | vec3 | положение модели |
| `modelScale` | vec3 | масштаб модели |
| `modelDirection` | vec3 | направление модели |
| `modelViewPosition` | vec3 | положение модели в пространстве вида |
| `highpModelViewMatrix` | mat4 | матрица модель-вид повышенной точности |
| `highpModelNormalViewMatrix` | mat3 | нормальная матрица модель-вид повышенной точности |
| `modelRadius` | float | радиус модели |
| `modelViewProjection` | vec4 | модель-вид-проекция (varying-узел) |

### Экран и область вывода

| Узел | Тип | Что содержит |
|---|---|---|
| `screenUV` | vec2 | нормализованная координата буфера кадра |
| `screenCoordinate` | vec2 | координата буфера кадра в физических пикселях |
| `screenSize` | vec2 | размер буфера кадра в физических пикселях |
| `screenDPR` | float | плотность пикселей |
| `viewportUV` | vec2 | нормализованная координата области вывода |
| `viewport` | vec4 | размеры области вывода в физических пикселях |
| `viewportCoordinate` | vec2 | координата области вывода |
| `viewportSize` | vec2 | размер области вывода |
| `viewportSharedTexture( uvNode = screenUV, levelNode = null )` | vec4 | содержимое буфера кадра как текстура |
| `viewportDepthTexture( uvNode = screenUV, levelNode = null )` | float | выборка текстуры глубины |
| `viewportLinearDepth` | float | линейная глубина |
| `viewportMipTexture( uvNode = screenUV, levelNode = null, framebufferTexture = null )` | vec4 | буфер кадра с мипмапами |
| `viewportSafeUV( uv = screenUV )` | vec2 | вспомогательная «безопасная» UV |

### Время

| Узел | Тип | Что содержит |
|---|---|---|
| `time` | float | прошедшие секунды |
| `deltaTime` | float | секунды между кадрами |
| `frameId` | uint | номер кадра |

В прежних версиях были `viewportTopLeft`, `viewportBottomLeft` и `uniforms()`: теперь `viewportUV`, `viewportUV.flipY()` и `uniformArray()` (r168).

## Текстуры

Две части документации расходятся в сигнатурах: приводятся оба варианта.

Основной вариант (с параметрами `uvNode`, `levelNode`, `biasNode`):

- `texture( value, uvNode, levelNode, biasNode ) : TextureNode` — все четыре по умолчанию `null`, кроме `value` (пустая текстура); создаёт узел текстуры или читает существующий узел.
- `textureLoad( value, uvNode, levelNode, biasNode )` — выборка без интерполяции.
- `textureStore( value, uvNode, storeNode )` — запись в storage-текстуру; принимает и готовый узел storage-текстуры.
- `textureSize( textureNode, levelNode )` — размер; `levelNode` по умолчанию `null`.
- `cubeTexture( value, uvNode, levelNode, biasNode )` — кубическая; `uvNode` типа vec3.
- `texture3D( value, uvNode, levelNode )` — для `Data3DTexture`.
- Дополнительно: `textureBicubic( textureNode, strength = null )` (vec4), `triplanarTexture( textureX, textureY = null, textureZ = null, scale = float( 1 ), position = positionLocal, normal = normalLocal )` (vec4).

Другой вариант: у `texture`, `textureLoad` и `cubeTexture` нет параметра смещения, сигнатуры `texture( texture, uv = uv(), level = null )`, `textureLoad( texture, uv, level = null )`, `cubeTexture( texture, uvw = reflectVector, level = null )`; смещение (bias) задаётся методом узла `.bias()`.

Методы узла текстуры:

| Метод | Что делает |
|---|---|
| `sample( uvNode )` | читает по заданному UV (раньше `TextureNode.uv()`, r172) |
| `load( uvNode )` | читает без интерполяции |
| `level( levelNode )` | читает заданный мип-уровень |
| `bias( biasNode )` | читает со смещением |
| `grad( gradNodeX, gradNodeY )` | явные градиенты |
| `depth( depthNode )` | выбирает слой массива текстур |
| `size( levelNode )` | размер нужного уровня |
| `blur( amountNode )` | размытое чтение через внутреннее смещение |
| `compare( compareNode )` | операция сравнения |

UV передаётся вторым аргументом или через `sample()`, мип-уровень — третьим аргументом или через `.level()`, смещение — четвёртым аргументом (основной вариант) или через `.bias()`.

## Узловые материалы

Классы: `NodeMaterial` (основа, конструктор без аргументов), `MeshBasicNodeMaterial`, `MeshLambertNodeMaterial`, `MeshPhongNodeMaterial`, `MeshStandardNodeMaterial`, `MeshPhysicalNodeMaterial`, `MeshToonNodeMaterial`, `MeshMatcapNodeMaterial`, `MeshNormalNodeMaterial`, `MeshSSSNodeMaterial`, `LineBasicNodeMaterial`, `LineDashedNodeMaterial`, `Line2NodeMaterial`, `PointsNodeMaterial`, `SpriteNodeMaterial`, `ShadowNodeMaterial`, `VolumeNodeMaterial`, `NodeMaterialInstance`, `NodeMaterialObserver`. Подклассы принимают объект `parameters`; `setDefaultValues( material )` копирует свойства классического материала. Аналогов у `MeshDepthMaterial` и `MeshDistanceMaterial` нет в этом перечне.

### Слоты NodeMaterial (по умолчанию `null`, если не сказано иное)

| Слот | Тип | Что делает |
|---|---|---|
| `colorNode` | vec3 (в таблице соответствий GLSL — vec4: источники расходятся, тип слота по установленной версии не установлен) | заменяет диффузный цвет, обычно выводимый из `color` и `map` |
| `opacityNode` | float | заменяет непрозрачность из `opacity` и `alphaMap` |
| `alphaTestNode` | float | заменяет порог из `alphaTest` |
| `positionNode` | vec3 | заменяет вычисленные локальные положения вершин |
| `normalNode` | vec3 | заменяет нормали, выводимые из `normalMap` или `bumpMap` |
| `depthNode` | float | заменяет значения глубины во фрагментном шейдере |
| `envNode` | vec3 | заменяет окружение из `envMap` или `Scene.environment` |
| `aoNode` | float | заменяет окклюзию, выводимую из `aoMap` и `aoMapIntensity` |
| `lightsNode` | LightsNode | выбирает подмножество источников вместо всех |
| `backdropNode` | vec3 | эффект-фильтр над всем, что за объектом; только освещаемые материалы |
| `backdropAlphaNode` | float | доля вклада `backdropNode` в выходящий свет |
| `castShadowNode` | vec4 | цвет или отбрасывание тени от этого материала |
| `castShadowPositionNode` | float | положение для проекции в теневую карту (по умолчанию `positionLocal`) |
| `receivedShadowNode` | функция или FunctionNode vec4 | меняет приём теней |
| `receivedShadowPositionNode` | float | положение для запроса к теневой карте (по умолчанию `positionWorld`) |
| `maskNode` | bool | отбрасывает фрагмент при `false` |
| `maskShadowNode` | bool | маска теней |
| `mrtNode` | MRTNode | какие значения писать в цели MRT на уровне материала |
| `outputNode` | vec4 | заменяет только итоговый цвет; встроенные освещение и диффуз выполняются |
| `fragmentNode` | vec4 | заменяет всю встроенную логику фрагментного этапа |
| `vertexNode` | vec4 | заменяет всю встроенную логику вершинного этапа |
| `geometryNode` | функция | `Fn`, меняющая геометрию один раз или на каждом шаге анимации (например, симуляция частиц на GPU) |
| `contextNode` | ContextNode | глобальный контекст материала |
| `fog` | boolean, `true` | влияет ли туман |
| `lights` | boolean, `false` | влияют ли источники сцены |

Слоты подклассов:

- `MeshStandardNodeMaterial`: `emissiveNode` (vec3, заменяет цвет свечения; изменить существующее значение — через `materialEmissive`), `metalnessNode` (float), `roughnessNode` (float); `lights` равно `true`.
- `MeshPhongNodeMaterial`: `shininessNode`, `specularNode`.
- `MeshPhysicalNodeMaterial`: `clearcoatNode`, `clearcoatRoughnessNode`, `clearcoatNormalNode`, `sheenNode`, `iridescenceNode`, `iridescenceIORNode`, `iridescenceThicknessNode`, `specularIntensityNode`, `specularColorNode`, `iorNode`, `transmissionNode`, `thicknessNode`, `attenuationDistanceNode`, `attenuationColorNode`, `dispersionNode`, `anisotropyNode`.
- `LineDashedNodeMaterial`: `dashScaleNode`, `dashSizeNode`, `gapSizeNode`, `offsetNode`.
- `SpriteNodeMaterial`: `positionNode`, `rotationNode`, `scaleNode`.
- `Line2NodeMaterial`: `lineColorNode` устарел с r185 (замена — `colorNode`), `useColor` стал `vertexColors` (r183); прозрачные широкие линии не поддерживаются, потому что смешивание зафиксировано как `NoBlending`.

## Compute-шейдеры

- Compute-шейдер — это `Fn`, превращённая в compute-узел: `const computeShader = Fn( () => { ... } )().compute( count ); renderer.compute( computeShader );`. Форма из справочника: `compute( node, count, workgroupSize )` возвращает `ComputeNode`; `count` — число вызовов или размер диспетчеризации, `workgroupSize` по умолчанию `[64]`.
- Storage-буферы: `storage( value, type = null, count = 0 )` (значение — `StorageBufferAttribute`, `StorageInstancedBufferAttribute` или `BufferAttribute`; возвращает `StorageBufferNode`), `attributeArray( count | typedArray, type = 'float' )`, `instancedArray( count | typedArray, type = 'float' )`, `storageTexture( texture )`.
- Встроенные величины compute: `instanceIndex`, `workgroupId`, `localId`, `globalId`, `numWorkgroups`, `subgroupSize`; атомарные операции `atomicAdd`, `atomicSub`, `atomicMax`, `atomicMin`, `atomicAnd`, `atomicOr`, `atomicXor`, `atomicStore`, `atomicLoad`; барьеры `workgroupBarrier()`, `storageBarrier()`, `textureBarrier()`, `barrier()`.
- Запуск: `renderer.compute( computeNodes, dispatchSize = null )` — один узел или массив; `dispatchSize` — число, массив `[x, y, z]` или `IndirectStorageBufferAttribute`; вызывать только у инициализированного рендерера. `renderer.computeAsync( computeNodes, dispatchSize = null )` возвращает Promise, который выполняется по окончании вычисления. `compileComputeAsync` предкомпилирует, `getArrayBufferAsync` читает storage-буфер на CPU.
- Доступ к элементам storage-буфера внутри `Fn` (методы узла) в материале не установлен: сверить по определению типов.

```js
const count = 1024;
const buffer = instancedArray( count, 'vec3' );

const computeNode = Fn( () => {
  // instanceIndex identifies this invocation; read and write buffer elements here
} )().compute( count );

await renderer.init();
renderer.compute( computeNode );
```

## Переименования TSL по выпускам

- r168: цепочки вызовов стали функциями (`outputPass.fxaa()` стал `fxaa( outputPass )`); `viewportTopLeft`, `viewportBottomLeft`, `uniforms()` стали `viewportUV`, `viewportUV.flipY()`, `uniformArray()`.
- r171: импорты `three/webgpu` и `three/tsl`; режимы наложения `blendBurn()` и другие.
- r172: `TextureNode.uv()` стал `sample()`; туман — через `fog()`.
- r173: методные формы `.varying()` и `.vertexStage()` стали `.toVarying()` и `.toVertexStage()`; функции `varying()` и `vertexStage()` остались; `MeshGouraudMaterial` и `InstancedPointsNodeMaterial` устарели.
- r179: `label()` стал `setName()`.
- r181: `PI2` стал `TWO_PI`.
- r183: `PostProcessing` стал `RenderPipeline`.
- r185: `AnamorphicNode` заменён `BloomNode`; `TiledLighting` заменён `ClusteredLighting`.
- r188 (следующий выпуск): `iblIrradiance` и `builtinGIContext()` убраны, замена — `builtinIndirectDiffuseContext()` вместе с `builtinAOContext()`.

Полный перечень — [migration-table.md](migration-table.md).

## Примеры

### Пример 1: анимированный цвет

**Вход:** материал на WebGPURenderer, цвет зависит от UV и времени.

**Результат:** `MeshStandardNodeMaterial` (или `MeshBasicNodeMaterial`) с `colorNode`, собранным из `uv()` и `time`, см. пример кода выше; импорты из `three/webgpu` и `three/tsl`.

### Пример 2: GLSL-смещение вершин

**Вход:** `onBeforeCompile` смещает вершины по синусу времени.

**Результат:** узловой материал, где `positionNode` возвращает `positionLocal` плюс смещение, зависящее от `time`; ShaderMaterial и `onBeforeCompile` на WebGPURenderer не используются.

## Не установлено

- Содержимое каждого входного узла положения, нормали, касательной и бикасательной сверх имени.
- Работа compute и `computeAsync` на бэкенде WebGL 2.
- Работа прежних методных форм `.varying()` и `.vertexStage()` в r187.
- Версия, которой соответствует спецификация TSL.
