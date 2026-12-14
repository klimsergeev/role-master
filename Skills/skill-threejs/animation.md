# Анимация

## Назначение

Процедура и справочник по системе анимации: роли классов, воспроизведение, смешивание и плавные переходы клипов, источник времени кадра, морфинг и скиннинг.

## Роли классов

- `AnimationMixer( root )` — проигрыватель анимаций для одного объекта сцены (один микшер на каждый независимо анимируемый объект).
  - `clipAction( clip | name, optionalRoot, blendMode )` возвращает `AnimationAction` для клипа (на повторный вызов с тем же клипом и корнем возвращается то же действие); `existingAction( clip | name, optionalRoot )` возвращает действие или `null`.
  - `stopAllAction()`, `update( deltaTime )`, `setTime( time )`, `getRoot()`; `uncacheClip`, `uncacheRoot`, `uncacheAction` освобождают память (перед этим вызвать `AnimationAction#stop`).
  - Свойства: `time` (`0`), `timeScale` (`1`; `0` ставит на паузу все действия микшера, возврат `1` снимает паузу).
- `AnimationClip( name = '', duration = -1, tracks, blendMode = NormalAnimationBlendMode )` — повторно используемый набор дорожек ключевых кадров. Отрицательная длительность вычисляется из ключей. Загрузчики обычно создают клипы при импорте. Методы: `clone()`, `optimize()`, `resetDuration()`, `trim()`, `validate()`, `toJSON()`. Статические: `findByName( objectOrClipArray, name )`, `CreateClipsFromMorphTargetSequences( morphTargets, fps, noLoop )`, `CreateFromMorphTargetSequence( name, morphTargetSequence, fps, noLoop )`, `parse( json )`, `toJSON( clip )`.
- `AnimationAction( mixer, clip, localRoot = null, blendMode )` — расписание воспроизведения одного клипа; создаётся через `mixer.clipAction()`.
- `KeyframeTrack( name, times, values, interpolation )` — дорожка с временами и значениями, анимирующая одно свойство объекта. Имя может указывать на морф-цели, кости или другие значения внутри анимируемого объекта. Интерполяция: `InterpolateLinear` (по умолчанию, обозначается `DefaultInterpolation`), `InterpolateDiscrete`, `InterpolateSmooth`, `InterpolateBezier`. Методы: `clone`, `getInterpolation`, `setInterpolation`, `getValueSize`, `optimize`, `scale( timeScale )`, `shift( timeOffset )`, `trim( startTime, endTime )`, `validate`.
- `PropertyBinding( rootNode, path, parsedPath )` — ссылка на реальное свойство в графе сцены; используется внутри. Имена дорожек разбирает `PropertyBinding.parseTrackName()`; допустимы формы `nodeName.property`, `nodeName.property[accessor]`, `nodeName.material.property[accessor]`, `uuid.property[accessor]`, `parentName/nodeName.property`, `.bone[Armature.DEF_cog].position`. Статические: `create`, `parseTrackName`, `findNode( root, nodeName )`, `sanitizeNodeName( name )` (пробелы в подчёркивания, лишние символы удаляются).

### Типы дорожек

| Класс | Значения | Пример |
|---|---|---|
| `NumberKeyframeTrack` | числа | свойство-число |
| `VectorKeyframeTrack` | векторы | `.position` |
| `QuaternionKeyframeTrack` | кватернионы, по четыре числа (x, y, z, w) на ключ; линейная интерполяция через интерполянт кватернионов | `.quaternion` |
| `ColorKeyframeTrack` | цвета | `.material.color` |
| `BooleanKeyframeTrack( name, times, values )` | булевы; параметра интерполяции нет, всегда дискретно | — |
| `StringKeyframeTrack( name, times, values )` | строки; параметра интерполяции нет, всегда дискретно | — |

## Воспроизведение действия

### Свойства AnimationAction

| Свойство | Умолчание | Смысл |
|---|---|---|
| `enabled` | `true` | при `false` действие ни на что не влияет; при включении продолжается с текущего времени |
| `paused` | `false` | пауза |
| `loop` | `LoopRepeat` | также `LoopOnce`, `LoopPingPong`; задаётся `setLoop` |
| `repetitions` | `Infinity` | задаётся `setLoop`; при `LoopOnce` не действует |
| `clampWhenFinished` | `false` | при `true` анимация останавливается на последнем кадре, иначе по окончании последнего цикла `enabled` становится `false` |
| `time` | `0` | локальное время в секундах, ограничивается или оборачивается в `[0, clip.duration]` |
| `timeScale` | `1` | `0` — пауза, отрицательные значения — воспроизведение назад |
| `weight` | `1` | влияние от `0` до `1`, для смешивания действий |
| `zeroSlopeAtStart`, `zeroSlopeAtEnd` | `true` | плавная интерполяция без отдельных клипов для начала, цикла и конца |
| `blendMode` | `NormalAnimationBlendMode` | `NormalAnimationBlendMode` или `AdditiveAnimationBlendMode`: как действие складывается с остальными |

### Методы (каждый возвращает действие, если не указано иное)

- Управление: `play()`, `stop()`, `reset()`, `isRunning()` (boolean), `isScheduled()` (boolean, `true` после `play()`), `startAt( time )`, `setLoop( mode, repetitions )`, `setDuration( duration )` (длительность одного цикла), `syncWith( action )`.
- Вес: `setEffectiveWeight( weight )`, `getEffectiveWeight()` (ноль у выключенного действия), `fadeIn( duration )` (вес от 0 до 1), `fadeOut( duration )` (от 1 до 0), `stopFading()`.
- Плавный переход: `crossFadeFrom( fadeOutAction, duration, warp = false )` (это действие нарастает, заданное затухает), `crossFadeTo( fadeInAction, duration, warp = false )` (это затухает, заданное нарастает).
- Скорость: `setEffectiveTimeScale( timeScale )`, `getEffectiveTimeScale()` (ноль на паузе), `halt( duration )` (замедление до нуля), `warp( startTimeScale, endTimeScale, duration )`, `stopWarping()`.
- Доступ: `getClip()`, `getMixer()`, `getRoot()`.

```js
const mixer = new THREE.AnimationMixer( gltf.scene );
const idle = mixer.clipAction( THREE.AnimationClip.findByName( gltf.animations, 'Idle' ) );
const run = mixer.clipAction( THREE.AnimationClip.findByName( gltf.animations, 'Run' ) );

idle.play();

// blend into the run action over half a second
run.reset().play().crossFadeFrom( idle, 0.5 );

// play an action once and stay on its last frame
const wave = mixer.clipAction( waveClip );
wave.setLoop( THREE.LoopOnce, 1 );
wave.clampWhenFinished = true;
wave.play();
```

## Время кадра

- `Clock` объявлен устаревшим с r183: его конструктор пишет предупреждение с советом использовать `Timer`. У `Clock` есть `getDelta()` (секунды с предыдущего вызова), `getElapsedTime()`, `start()`, `stop()`, `autoStart` (`true`), `elapsedTime`, `oldTime`, `running`, `startTime`.
- `Timer` (ядро, `import { Timer } from 'three'`; в ядре с r179) устроен иначе: `update( timestamp )` обновляет внутреннее состояние (вызывать раз за шаг перед запросами; `timestamp` в миллисекундах, обычно из обратного вызова `requestAnimationFrame` или `setAnimationLoop`; без аргумента используется `performance.now`), после чего `getDelta()` и `getElapsed()` (секунды) можно вызывать сколько угодно раз за шаг с теми же значениями. `connect( document )` включает API видимости страницы, чтобы избежать больших приращений у неактивного приложения (с r174 `Timer` сам этого не делает); также `disconnect()`, `dispose()`, `reset()`, `setTimescale( timescale )`, `getTimescale()`.
- `mixer.update( deltaTime )` продвигает глобальное время микшера и обновляет анимацию; вызывается обычно в цикле отрисовки с приращением в секундах из `Clock` или `Timer`.

```js
import { Timer } from 'three';

const timer = new Timer();
timer.connect( document );

renderer.setAnimationLoop( ( timestamp ) => {
  timer.update( timestamp );
  mixer.update( timer.getDelta() );
  renderer.render( scene, camera );
} );
```

## Морфинг и скиннинг

### Морф-цели (`Mesh`)

- `morphTargetInfluences` — массив весов, обычно от `0` до `1`, насколько применена каждая морф-цель; по умолчанию `undefined`, задаётся, когда в геометрии обнаружены морф-цели.
- `morphTargetDictionary` — соответствие имени морф-цели индексу атрибута; по умолчанию `undefined`.
- `updateMorphTargets()` задаёт оба значения, чтобы существующие морф-цели влияли на объект.
- Последовательности морф-целей превращаются в клипы через `AnimationClip.CreateFromMorphTargetSequence( name, morphTargetSequence, fps, noLoop )` и `AnimationClip.CreateClipsFromMorphTargetSequences( morphTargets, fps, noLoop )`; имена дорожек могут указывать на морф-цели.
- Данные морф-атрибутов после первой отрисовки не меняются: нужны `dispose()` геометрии и новая геометрия.

### Скиннинг

- `SkinnedMesh( geometry, material )` — `Mesh` со `Skeleton`, анимирующим вершины; у геометрии должны быть атрибуты индексов и весов костей. Обычно создаётся загрузчиками (`GLTFLoader`, `FBXLoader`).
  - Свойства: `bindMode` (`AttachedBindMode` по умолчанию, `DetachedBindMode` для одного скелета на несколько мешей), `bindMatrix`, `bindMatrixInverse`, `boundingBox` и `boundingSphere` (`null`).
  - Методы: `bind( skeleton, bindMatrix )` (без матрицы берётся мировая матрица меша), `normalizeSkinWeights()`, `pose()` (поза покоя), `applyBoneTransform( index, target )` (прежнее `boneTransform()`, r151), `computeBoundingBox()` (не вычисляется автоматически: у анимируемых мешей пересчитывать каждый кадр), `computeBoundingSphere()` (автоматически один раз; у анимируемых мешей пересчитывать каждый кадр).
- `Skeleton( bones, boneInverses )` — арматура, иерархия костей; без `boneInverses` берутся из `calculateInverses()`. Свойства: `bones`, `boneInverses`, `boneMatrices` (`Float32Array`, `null`), `boneTexture` (`DataTexture`, `null`; данные костей для вершинного шейдера), `previousBoneMatrices`, `previousBoneTexture` (нужны для скорости). Методы: `calculateInverses()`, `computeBoneTexture()`, `getBoneByName( name )`, `init()`, `pose()` (сброс в базовую позу), `update()`, `clone()`, `dispose()`, `fromJSON`, `toJSON`. Что делает `update()` сверх описания `pose()`, не установлено.
- `Bone` — `Object3D`, часть `Skeleton`; конструктор без параметров.
- `SkinnedMesh` на WebGL 1 не поддерживается (WebGL 1 в целом не поддерживается с r163); `SkinnedMesh` несовместим с `highPrecision` у рендерера.
- Вспомогательные функции для скелетов — `SkeletonUtils`, см. [addons.md](addons.md).

## Примеры

### Пример 1: проиграть клип из glTF

**Вход:** `gltf.animations` содержит клип `Idle`; нужно зациклить.

**Результат:** `new AnimationMixer( gltf.scene )`, `mixer.clipAction( clip ).play()`, в цикле `mixer.update( delta )` с `delta` из `Timer`.

### Пример 2: переход с ходьбы на бег

**Вход:** два действия, сейчас играет ходьба.

**Результат:** `run.reset().play().crossFadeFrom( walk, 0.4 )`; третий аргумент `warp` по умолчанию `false`; на время перехода вес `run` нарастает, а вес `walk` падает.
