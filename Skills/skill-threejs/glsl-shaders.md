# Свои шейдеры на GLSL

## Назначение

Процедура и справочник по ShaderMaterial и RawShaderMaterial, подставляемому в шейдер коду, версии GLSL, униформам, `onBeforeCompile` и кэшу программ. Только для WebGLRenderer.

## Когда это применимо

- ShaderMaterial, RawShaderMaterial и правки через `onBeforeCompile` работают только с WebGLRenderer.
- ЕСЛИ рендерер — WebGPURenderer → ТО писать узловой материал на TSL ([tsl.md](tsl.md)), а существующий GLSL переносить по [webgpu-porting.md](webgpu-porting.md).
- Для своей логики материала документация рекомендует WebGPURenderer с узловыми материалами и TSL; GLSL оправдан там, где проект остаётся на WebGLRenderer.

## ShaderMaterial и RawShaderMaterial

`RawShaderMaterial` наследует `ShaderMaterial`. Разница в подстановках: `ShaderMaterial` дописывает в начало шейдера определения встроенных униформ и атрибутов, а `RawShaderMaterial` не дописывает: шейдер должен сам объявить всё, что использует. В префикс `RawShaderMaterial` попадают только `SHADER_TYPE`, `SHADER_NAME` и собственные `defines` материала.

### Что подставляет ShaderMaterial

- Вершинный шейдер, униформы всегда: `modelMatrix`, `modelViewMatrix`, `projectionMatrix`, `viewMatrix`, `normalMatrix` (mat3), `cameraPosition`, `isOrthographic` (bool). Условно: `morphTexture` (sampler2D, при `USE_INSTANCING_MORPH`).
- Вершинный шейдер, атрибуты всегда: `position`, `normal`, `uv`. Условно: `instanceMatrix` (mat4, `USE_INSTANCING`), `instanceColor` (vec3, `USE_INSTANCING_COLOR`), `uv1`, `uv2`, `uv3` (`USE_UV1`, `USE_UV2`, `USE_UV3`), `tangent` (vec4, `USE_TANGENT`), `color` (vec4 при `USE_COLOR_ALPHA`, vec3 при `USE_COLOR`), `skinIndex` и `skinWeight` (vec4, `USE_SKINNING`).
- Фрагментный шейдер: униформы `viewMatrix`, `cameraPosition`, `isOrthographic`; атрибутов нет.
- Определения в обоих этапах: точность (`HIGH_PRECISION`, `MEDIUM_PRECISION`, `LOW_PRECISION`), `SHADER_TYPE`, `SHADER_NAME` и множество флагов возможностей (например `USE_MAP`, `USE_ENVMAP`, `USE_SKINNING`, `USE_MORPHTARGETS`, `USE_SHADOWMAP`, `USE_INSTANCING`, `USE_BATCHING`, `FLAT_SHADED`, `DOUBLE_SIDED`, `FLIP_SIDED`, `USE_LOGARITHMIC_DEPTH_BUFFER`; во фрагментном ещё `TONE_MAPPING`, `DITHERING`, `OPAQUE`, `ALPHA_TO_COVERAGE`). Вершинный префикс ещё определяет соответствия `*_UV` и `MORPHTARGETS_COUNT`, `MORPHTARGETS_TEXTURE_STRIDE`.
- Макросы глубины: `USE_REVERSEDEPTHBUF` и `USE_LOGDEPTHBUF` называются `USE_REVERSED_DEPTH_BUFFER` и `USE_LOGARITHMIC_DEPTH_BUFFER` (r180).

### Свойства ShaderMaterial

| Свойство | Умолчание | Смысл |
|---|---|---|
| `uniforms` | — | `{ имя: { value } }` |
| `defines` | — | каждая пара становится `#define` |
| `vertexShader`, `fragmentShader` | — | исходный код |
| `glslVersion` | `null` | `GLSL1` или `GLSL3`; строковые значения констант не установлены |
| `lights` | `false` | передать данные освещения |
| `fog` | `false` | передать данные тумана; униформы тумана должны быть в `uniforms` |
| `clipping` | `false` | отсечение |
| `wireframe` | `false` | каркас |
| `linewidth` | `1` | игнорируется |
| `forceSinglePass` | `true` | один проход для двусторонних |
| `defaultAttributeValues` | `color: [1,1,1]`, `uv: [0,0]`, `uv1: [0,0]` | значения при отсутствии атрибута у геометрии |
| `extensions` | — | `clipCullDistance`, `multiDraw` |
| `index0AttributeName` | `undefined` | имя атрибута с индексом 0 |
| `uniformsGroups` | — | группы униформ |
| `uniformsNeedUpdate` | `false` | принудительное обновление |

## Версия GLSL

- `ShaderMaterial`: рендерер всегда выдаёт `#version 300 es` (WebGL 2), независимо от `glslVersion`. Он добавляет совместимые определения: в вершинном `#define attribute in`, `#define varying out`, `#define texture2D texture`; во фрагментном `#define varying in`, `#define gl_FragDepthEXT gl_FragDepth` и макросы функций текстур. Если `glslVersion` не `GLSL3`, во фрагментном префиксе объявляется `layout(location = 0) out highp vec4 pc_fragColor;` и `gl_FragColor` определяется как `pc_fragColor`; при `GLSL3` оба определения опускаются, и шейдер сам задаёт выход.
- `RawShaderMaterial`: при `glslVersion` равном `null` строки `#version` нет; любое заданное значение даёт `'#version ' + glslVersion`. Рендерер сам `#version 300 es` для таких материалов не добавляет.
- Порядок обработки: подключаются фрагменты `#include <имя>`, подставляются числа источников света и плоскостей отсечения, затем разворачиваются циклы между `#pragma unroll_loop_start` и `#pragma unroll_loop_end` (индекс цикла называется `i`, цикл нормализован, `UNROLLED_LOOP_INDEX` заменяется значением индекса). Строка `#version`, написанная внутри пользовательского шейдера, не обнаруживается.

## Униформы

- Объявляются в `uniforms`: ключи совпадают с именами в GLSL, значения вида `{ value: ... }`, например `uniforms: { time: { value: 1.0 }, resolution: { value: new THREE.Vector2() } }`.
- Обновляются присваиванием в `.value`; новое значение применяется в следующем кадре. Если значения меняются внутри `Object3D.onBeforeRender`, поставить `uniformsNeedUpdate = true`.
- Туман: `THREE.UniformsUtils.merge( [ THREE.UniformsLib[ 'fog' ], shaderUniforms ] )` вместе с `fog: true`.

```js
const material = new THREE.ShaderMaterial( {
  uniforms: { time: { value: 0 } },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
    }
  `,
  fragmentShader: `
    uniform float time;
    varying vec2 vUv;
    void main() {
      gl_FragColor = vec4( vUv, 0.5 + 0.5 * sin( time ), 1.0 );
      #include <colorspace_fragment>
    }
  `
} );

renderer.setAnimationLoop( ( t ) => {
  material.uniforms.time.value = t / 1000;
  renderer.render( scene, camera );
} );
```

Перевод цвета на выходе: фрагмент `#include <colorspace_fragment>` в конце `main()` фрагментного шейдера; подробнее — [color-management.md](color-management.md).

## onBeforeCompile и кэш программ

`material.onBeforeCompile( shaderobject, renderer )` — необязательная функция, которую вызывают перед компиляцией программы. `shaderobject` содержит униформы и исходный код вершинного и фрагментного шейдера, `renderer` — WebGLRenderer. Применяется для правки встроенных материалов; по умолчанию пустая. Только WebGLRenderer.

`customProgramCacheKey() : string` определяет значения настроек, которые использовал `onBeforeCompile`, чтобы three.js переиспользовал кэшированный шейдер или перекомпилировал нужный. Реализация по умолчанию: `return this.onBeforeCompile.toString();`. Только WebGLRenderer.

Как работает кэш программ:

- Ключ кэша — строка через запятую: идентификатор шейдера (для встроенных материалов `shaderID`, иначе производные от исходников), `defines` материала и для не-raw материалов около пятидесяти скалярных значений (точность, выходное цветовое пространство, режим карты окружения, индексы каналов UV, тип тумана, число морф-целей, число источников света, типы теней, тональная компрессия, число плоскостей отсечения, упаковка глубины) плюс две битовые маски флагов; затем `renderer.outputColorSpace`, а последним `parameters.customProgramCacheKey` (всегда).
- Материалы с равными ключами используют одну программу (`usedTimes` растёт, программа удаляется при нуле).
- Значения униформ вроде `roughness` или цвета в ключ не входят.
- Текст функции `onBeforeCompile` попадает в ключ только через реализацию `customProgramCacheKey()` по умолчанию: два материала с по-разному записанными функциями получают разные ключи; вернувшаяся строка полностью заменяет этот текст.

Правило: если `onBeforeCompile` зависит от внешней настройки (например, от флага), вернуть из `customProgramCacheKey()` строку, которая отражает значение этой настройки, иначе материалы с разными настройками разделят одну программу.

## Примеры

### Пример 1: свой фрагментный шейдер

**Вход:** градиент по UV с анимацией по времени на WebGLRenderer.

**Результат:** `ShaderMaterial` с униформой `time`, шейдеры без объявления встроенных `uv` и матриц, `#include <colorspace_fragment>` в конце, обновление `uniforms.time.value` в цикле.

### Пример 2: правка встроенного материала

**Вход:** к `MeshStandardMaterial` нужно добавить смещение вершин по времени.

**Результат:** `material.onBeforeCompile = ( shader ) => { shader.uniforms.time = timeUniform; ... }` с правкой кода шейдера и `customProgramCacheKey = () => 'wave-v1'`; если материал планируется на WebGPURenderer, вместо этого — `positionNode` в узловом материале ([tsl.md](tsl.md)).
