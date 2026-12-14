# Подключение и минимальное приложение

## Назначение

Процедура подключения Three.js, сборки минимального приложения с циклом отрисовки и подгонки размера под экран.

## Шаг 1: выбрать способ подключения

- ЕСЛИ у проекта есть сборщик или его можно добавить → ТО установка через npm.
- ЕСЛИ сборщика нет и нужен голый HTML → ТО import map с CDN.
- ЕСЛИ в проекте подключены скрипты без `type="module"` или файлы из папок `build` и `examples/js` → ТО код старый: заменить по разделу «Замена старых скриптов» ниже и открыть [migration.md](migration.md).

### Установка через npm

- Библиотека: `npm install --save three`; сборщик как зависимость разработки, например `npm install --save-dev vite`.
- Разработка: `npx vite` поднимает локальный сервер (обычно порт 5173). Сборка: `npx vite build` кладёт результат в `dist/`.
- Со сборщиком import map не нужен.

### Import map с CDN

Карта импорта кладётся в `index.html`:

```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@<version>/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@<version>/examples/jsm/"
  }
}
</script>
```

- `<version>` заменить настоящим номером пакета; для выпуска r187 это `0.187.0`.
- Скрипт, который импортирует библиотеку, подключается с `type="module"`.
- Файлы отдавать с локального сервера (например `npx serve .`, обычно порт 3000): открытие HTML-файла напрямую ломает часть возможностей.
- Всё берётся одной версии и с одного CDN, иначе будет дублирование кода или ошибки. В рабочем проекте карту импорта поддерживать актуальной, включая косвенные зависимости; падение CDN ломает сайт.
- Для сборки WebGPU карта другая: `three` и `three/webgpu` указывают на `build/three.webgpu.js`, `three/tsl` — на `build/three.tsl.js`, `three/addons/` — на `examples/jsm/`. Пути приведены относительно пакета: подставить адреса CDN той же версии.

## Шаг 2: записать импорты

| Что | Спецификатор | Пример |
|---|---|---|
| Ядро | `three` | `import * as THREE from 'three';` |
| Дополнения | `three/addons/<путь>` | `three/addons/controls/OrbitControls.js`, `three/addons/loaders/GLTFLoader.js` |
| Сборка WebGPU | `three/webgpu` | `import * as THREE from 'three/webgpu';` |
| TSL | `three/tsl` | `import { Fn, uniform } from 'three/tsl';` |

- Дополнения лежат в `examples/jsm`, отдельной установки не требуют, каждое подключается отдельным импортом.
- Поле `exports` пакета связывает: `.` с `./build/three.module.js` (import) и `./build/three.cjs` (require); `./addons` с `./examples/jsm/Addons.js`; `./addons/*` и `./examples/jsm/*` с `./examples/jsm/*`; `./webgpu` с `./build/three.webgpu.js`; `./tsl` с `./build/three.tsl.js`.

## Шаг 3: собрать минимальное приложение

Для картинки нужны сцена, камера и рендерер; `renderer.domElement` (canvas) добавляется на страницу. Объекты создаются в начале координат, поэтому камеру отодвигают, например `camera.position.z = 5`.

```html
<style>
  html, body { margin: 0; height: 100%; }
  canvas { display: block; width: 100%; height: 100%; }
</style>
<script type="module" src="/main.js"></script>
```

```js
import * as THREE from 'three';

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera( 75, window.innerWidth / window.innerHeight, 0.1, 1000 );
camera.position.z = 5;

const renderer = new THREE.WebGLRenderer( { antialias: true } );
document.body.appendChild( renderer.domElement );

const cube = new THREE.Mesh(
  new THREE.BoxGeometry( 1, 1, 1 ),
  new THREE.MeshBasicMaterial( { color: 0x00ff00 } )
);
scene.add( cube );

function resizeRendererToDisplaySize( renderer ) {

  const canvas = renderer.domElement;
  const pixelRatio = window.devicePixelRatio;
  const width = Math.floor( canvas.clientWidth * pixelRatio );
  const height = Math.floor( canvas.clientHeight * pixelRatio );
  const needResize = canvas.width !== width || canvas.height !== height;
  if ( needResize ) renderer.setSize( width, height, false );
  return needResize;

}

renderer.setAnimationLoop( ( time ) => {

  if ( resizeRendererToDisplaySize( renderer ) ) {

    const canvas = renderer.domElement;
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();

  }

  cube.rotation.x = time / 2000;
  cube.rotation.y = time / 1000;
  renderer.render( scene, camera );

} );
```

### Параметры вызовов

- `PerspectiveCamera( fov, aspect, near, far )`: угол обзора по вертикали в градусах, отношение ширины к высоте, ближняя и дальняя плоскости.
- `renderer.setSize( width, height, updateStyle )` задаёт размер canvas с учётом плотности пикселей и устанавливает viewport; `updateStyle` по умолчанию `true`. Третий аргумент `false` не трогает CSS-размер canvas, поэтому размер задаётся стилями.
- `renderer.setAnimationLoop( callback )` вызывает функцию на каждом обновлении экрана (обычно около 60 раз в секунду) и передаёт ей время в миллисекундах. Это предпочтительная форма цикла вместо `setInterval` и вместо `requestAnimationFrame`; при скрытой вкладке цикл приостанавливается. Всё, что двигается или меняется во время работы, меняется внутри цикла; `renderer.render( scene, camera )` вызывается в нём же.
- С WebGPURenderer `setAnimationLoop` ещё и гарантирует, что рендерер инициализирован до первого кадра.

## Шаг 4: подогнать размер и плотность пикселей

- Размер считается по CSS-размеру canvas, умноженному на `window.devicePixelRatio`, и применяется через `setSize( width, height, false )` только когда он изменился. После изменения размера обновляются `camera.aspect` и проекционная матрица (`updateProjectionMatrix()`), как в коде выше.
- `renderer.setPixelRatio( window.devicePixelRatio )` существует, но документация настоятельно не советует: фактический размер буфера расходится с запрошенным, из-за чего усложняются постобработка, снимки экрана и выбор по буферу.
- Ничего не делать с плотностью пикселей — значит рендерить в масштабе 1 и держать нагрузку на GPU низкой; у телефона с плотностью 3 это в девять раз меньше пикселей, и для тяжёлых приложений это часто лучший выбор.
- На системах с дробным масштабированием интерфейса ограничивают общее число пикселей (типовой предел `3840 * 2160`): если `width * height` больше предела, обе стороны умножают на `Math.sqrt( maxPixelCount / ( width * height ) )`.
- `getSize` возвращает логические пиксели (без плотности), `getDrawingBufferSize` — физические (с плотностью).

## Шаг 5: если рендерер — WebGPURenderer

- Импорт из `three/webgpu`: `import * as THREE from 'three/webgpu';`.
- Инициализация асинхронная. В цикле через `setAnimationLoop` ничего делать не нужно; если используется свой `requestAnimationFrame`, или рендерер нужен в коде инициализации, или идёт отрисовка по требованию, сначала `await renderer.init()`.
- Подробности и ограничения — в [renderers.md](renderers.md) и [webgpu-porting.md](webgpu-porting.md).

## Замена старых скриптов

- Скрипты `examples/js` убраны в r148; замена — ES-модули из `examples/jsm` (пути к decoder-файлам draco, basis и ammo в r148 обновлены).
- `build/three.js` и `build/three.min.js` объявлены устаревшими в r150 и удалены в r161; замена — `build/three.module.js` через import map или сборщик.
- С r128 импорт голого `three` из файлов `examples/jsm` без сборщика или import map не работает; с r137 на сайтах импорт `three` требует import map.

## Примеры

### Пример 1: страница без сборщика

**Вход:** «Покажи вращающийся куб на странице без npm».

**Результат:** `index.html` с import map для `three` и `three/addons/` с одной версией, `<script type="module">`, код из шага 3, запуск через локальный сервер.

### Пример 2: проект с `<script src="three.min.js">`

**Вход:** старый HTML с глобальным `THREE` и `examples/js/controls/OrbitControls.js`.

**Результат:** import map или сборщик, `import * as THREE from 'three'`, `OrbitControls` из `three/addons/controls/OrbitControls.js`; далее [migration.md](migration.md) для остальных несовместимостей.
