# Управление камерой, объектами и выбор лучом

## Назначение

Процедура и справочник по классам управления из дополнений, OrbitControls, TransformControls и выбору объектов через Raycaster.

## Классы управления

Все лежат в `three/addons/controls/`. Основа — `Controls( object, domElement = null )`: абстрактный класс со свойствами `enabled` (`true`), `object`, `domElement`, `state` (`-1`), `keys`, `mouseButtons`, `touches` и методами `connect( element )`, `disconnect()`, `dispose()`, `update( delta )`. С r175 `connect()` требует элемент DOM.

| Класс | Что делает |
|---|---|
| `OrbitControls` | камера вращается вокруг цели: орбита, наезд (масштаб), панорамирование; сохраняет направление `object.up` |
| `MapControls` | управление «птичьим полётом» как в картах; общая реализация с `OrbitControls`, но с раскладкой мыши и касаний для карт и по умолчанию без панорамирования в экранном пространстве |
| `TrackballControls` | как `OrbitControls`, но не сохраняет постоянный вектор `up`: при облёте полюсов камера не выравнивается |
| `ArcballControls` | вращение, панорамирование, масштаб и фокус виртуальным трекболом, полная поддержка касаний; `update()` в цикле не нужен |
| `FlyControls` | свободный полёт камеры в стиле Blender, без цели |
| `FirstPersonControls` | альтернативная реализация `FlyControls` |
| `PointerLockControls` | камера от первого лица на основе Pointer Lock API |
| `DragControls` | перетаскивание массива 3D-объектов камерой сцены и элементом DOM для событий указателя |
| `TransformControls` | перенос, поворот и масштаб объектов в стиле Blender; не предназначен для камеры сцены |

Изменения: контролы используют Pointer Events и не вызывают `preventDefault()` (r130); `OrbitControls` больше не слушает клавиши сам: вызвать `listenToKeyEvents()` (r125); у `DragControls` вместо `activate()`/`deactivate()`, `getObjects()`/`setObjects()`, `getRaycaster()` теперь `connect()`/`disconnect()`, `controls.objects`, `controls.raycaster` (r168); у `PointerLockControls` вместо `getObject()` — `controls.object` (r168); `DeviceOrientationControls` удалён (r134).

## OrbitControls

`new OrbitControls( object, domElement = null )`, импорт `three/addons/controls/OrbitControls.js`. С непустым `domElement` подключается сразу; при `null` обработчики не вешаются.

```js
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const controls = new OrbitControls( camera, renderer.domElement );
controls.enableDamping = true;
controls.target.set( 0, 1, 0 );
controls.update();

renderer.setAnimationLoop( () => {
  controls.update();
  renderer.render( scene, camera );
} );
```

### Затухание и обновление

- `enableDamping` — `false`; `dampingFactor` — `0.05`. При затухании (или `autoRotate`) `update()` вызывается в цикле отрисовки; ещё `update()` вызывается после любого ручного изменения положения камеры.
- Сигнатура `update( deltaTime = null )`: `deltaTime` нужен только для автовращения (с ним оно не зависит от частоты кадров; при `null` предполагается 60 кадров в секунду). Затухание умножает накопленные приращения вращения и сдвига на `dampingFactor` при каждом вызове, затем они спадают с множителем `1 - dampingFactor`.
- `autoRotate` — `false`; `autoRotateSpeed` — `2` (около 30 секунд на оборот при 60 кадрах в секунду).
- Отрисовка по требованию: `update()` возвращает `true`, когда камера сдвинулась, повернулась или изменила масштаб (тогда же контролы шлют `change`), иначе `false`. Перерисовку запрашивать по событию `change`; при затухании в каждом кадре вызывать `update()` и планировать следующий кадр, пока он возвращает `true`.

### Цель и ограничения

| Свойство | Умолчание | Смысл |
|---|---|---|
| `target` | начало координат | Vector3, точка фокуса; можно менять в любой момент |
| `cursor` | — | Vector3, точка фокуса для `minTargetRadius` и `maxTargetRadius` |
| `minTargetRadius`, `maxTargetRadius` | `0`, `Infinity` | радиус вокруг курсора |
| `minDistance`, `maxDistance` | `0`, `Infinity` | только перспективная камера |
| `minZoom`, `maxZoom` | `0`, `Infinity` | только ортографическая камера |
| `minPolarAngle`, `maxPolarAngle` | `0`, `Math.PI` | радианы в `[0, Math.PI]` |
| `minAzimuthAngle`, `maxAzimuthAngle` | `-Infinity` у `min`; у `max` документация тоже называет `-Infinity`, значение не установлено | если заданы, `[min, max]` — отрезок внутри `[-2π, 2π]` с `max - min < 2π`; при использовании задавать оба значения явно |

Одинаковые `min` и `max` полярного или азимутального угла фиксируют эту ось.

### Флаги и скорости

`enableRotate`, `enablePan`, `enableZoom` — `true`; `rotateSpeed`, `panSpeed`, `zoomSpeed` — `1`; `screenSpacePanning` — `true`; `zoomToCursor` — `false`; `keyPanSpeed` — `7`; `keyRotateSpeed` — `1`; `cursorStyle` — `'auto'` (или `'grab'`). Раскладка: `mouseButtons` (например `{ LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }`), `touches` (`{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }`), `keys` (`{ LEFT: 'ArrowLeft', UP: 'ArrowUp', RIGHT: 'ArrowRight', BOTTOM: 'ArrowDown' }`).

### Методы и события

- Методы: `getAzimuthalAngle()`, `getPolarAngle()`, `getDistance()`, `saveState()`, `reset()` (к последнему сохранённому или начальному состоянию), `listenToKeyEvents( domElement )` (рекомендуется `window`), `stopListenToKeyEvents()`, программные `dollyIn( dollyScale )`, `dollyOut( dollyScale )`, `pan( deltaX, deltaY )` (пиксели), `rotateLeft( angle )`, `rotateUp( angle )` (радианы).
- События: `change` (контролы изменили камеру), `start` (взаимодействие началось), `end` (закончилось).

## TransformControls

- Создаётся `new TransformControls( camera, renderer.domElement )`; к объекту подключается `attach( object )` (объект должен быть в графе сцены), отключается `detach()`.
- Сам объект управления в сцену не добавляется: в сцену добавляется результат `getHelper()` (с r169, когда класс стал наследником `Controls`): `scene.add( transform.getHelper() )`.
- Связка с OrbitControls: `transform.addEventListener( 'dragging-changed', ( event ) => { orbit.enabled = ! event.value; } );`.
- `transform.enabled = false` отключает гизмо.
- Свойства (умолчания): `mode` `'translate'` (`'rotate'`, `'scale'`), `space` `'world'` (`'local'`), `size` `1`, `translationSnap`, `rotationSnap`, `scaleSnap` `null`, `showX`, `showY`, `showZ`, `showXY`, `showXZ`, `showYZ`, `showE`, `showXYZE` — все `true`, `minX`, `minY`, `minZ` `-Infinity`, `maxX`, `maxY`, `maxZ` `Infinity`, `dragging` (только чтение, `false`), `viewport` (`null`, весь canvas).
- Методы: `setMode`, `getMode`, `setSpace`, `setSize`, `setTranslationSnap`, `setRotationSnap`, `setScaleSnap`, `setColors`, `reset`, `getRaycaster`.
- События: `change`, `mouseDown`, `mouseUp`, `objectChange`, а также `dragging-changed`, который используется для связки с другими контролами.

## Выбор объектов через Raycaster

### Координаты указателя

`setFromCamera( coords, camera )` принимает нормализованные координаты устройства: X и Y от `-1` до `1`.

```js
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

function onPointerMove( event ) {

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ( ( event.clientX - rect.left ) / rect.width ) * 2 - 1;
  pointer.y = - ( ( event.clientY - rect.top ) / rect.height ) * 2 + 1;

}

function pick() {

  raycaster.setFromCamera( pointer, camera );
  const intersects = raycaster.intersectObjects( scene.children, false );
  return intersects.length > 0 ? intersects[ 0 ] : null;

}
```

Когда canvas занимает весь экран, вместо границ canvas допустимы `window.innerWidth` и `window.innerHeight`.

### Параметры и методы

- Конструктор: `new Raycaster( origin, direction, near = 0, far = Infinity )`; `set( origin, direction )` (направление нормализованное); `setFromXRController( controller )`. Свойство `camera` (`null`) используется для объектов, зависящих от вида, например спрайтов, и задаётся `setFromCamera()`.
- `intersectObject( object, recursive = true, intersects = [] )` и `intersectObjects( objects, recursive = true, intersects = [] )` возвращают массив, отсортированный по расстоянию, ближайший первым. `recursive = true` проверяет и всех потомков (умолчание `true` с r133). Raycaster вызывает `raycast()` каждого объекта; для мешей попадание считается только по граням, повёрнутым к началу луча: `Material.side = THREE.DoubleSide` ловит обе стороны.
- Слои: `raycaster.layers` избирательно игнорирует объекты: `raycaster.layers.set( 1 ); object.layers.enable( 1 );` — считаются только объекты слоя 1.
- Пороги: `raycaster.params` — `{ Mesh: {}, Line: { threshold: 1 }, LOD: {}, Points: { threshold: 1 }, Sprite: {} }`; `threshold` — точность проверки в мировых единицах, по умолчанию `1` для `Line` и `Points`.

### Поля результата пересечения

`distance` (от начала луча до точки), `distanceToRay` (для `Points` и подобных — расстояние до ближайшей точки на луче, иначе `undefined`), `point` (Vector3, мировые координаты), `face`, `faceIndex`, `object` (пересечённый `Object3D`), `uv`, `uv1`, `normal` (интерполированная), `instanceId` (для `InstancedMesh`), `batchId` (для `BatchedMesh`). Поля `index` на странице справочника результата пересечения нет; есть ли оно у пересечений `Points` и `Line`, не установлено — номер точки или вершины перед использованием проверить в самом результате в консоли.

ЕСЛИ выбираются экземпляры → ТО перед выбором убедиться, что ограничивающие объёмы пересчитаны после перемещений ([geometry.md](geometry.md)).

## Примеры

### Пример 1: орбита с плавностью

**Вход:** камера вращается мышью, должна останавливаться плавно.

**Результат:** `OrbitControls` с `enableDamping = true`, `controls.update()` в цикле отрисовки; границы наезда — `minDistance` и `maxDistance`.

### Пример 2: перемещение объекта гизмо вместе с орбитой

**Вход:** объект двигается `TransformControls`, при этом орбита камеры мешает.

**Результат:** `scene.add( transform.getHelper() )`, `transform.attach( mesh )`, обработчик `dragging-changed` отключает `orbit.enabled` на время перетаскивания.
