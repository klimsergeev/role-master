# Постобработка

## Назначение

Процедура и справочник по постобработке: EffectComposer с проходами для WebGLRenderer и RenderPipeline с узлами эффектов для WebGPURenderer.

## Выбор способа

- ЕСЛИ рендерер — WebGLRenderer → ТО `EffectComposer` и проходы (раздел ниже).
- ЕСЛИ рендерер — WebGPURenderer → ТО `RenderPipeline` и узлы эффектов; `EffectComposer` и его проходы не поддерживаются.
- Вывод цвета в конце цепочки — отдельное правило: [color-management.md](color-management.md).

## WebGLRenderer: EffectComposer

`EffectComposer` работает только с WebGLRenderer. Проходы выполняются в порядке добавления или вставки; последний рисует на экран. Импорты — из `three/addons/postprocessing/...`.

```js
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GlitchPass } from 'three/addons/postprocessing/GlitchPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const composer = new EffectComposer( renderer );
composer.addPass( new RenderPass( scene, camera ) );
composer.addPass( new GlitchPass() );
composer.addPass( new OutputPass() );

renderer.setAnimationLoop( () => {
  composer.render(); // instead of renderer.render()
} );
```

- `EffectComposer( renderer, renderTarget )`: свойства `passes`, `readBuffer`, `writeBuffer`, `renderer`, `renderToScreen` (`true`); методы `addPass`, `insertPass( pass, index )`, `removePass`, `isLastEnabledPass( passIndex )`, `render( deltaTime )` (без аргумента считает своё приращение), `reset( renderTarget )`, `setSize( width, height )` (учитывает плотность пикселей), `setPixelRatio( pixelRatio )`, `swapBuffers()`, `dispose()`.
- Цель по умолчанию — тип `HalfFloatType` (r153).
- `Pass` (основа): `enabled` `true`, `needsSwap` `true`, `clear` `false`, `renderToScreen` `false` (последний проход цепочки рисует на экран в любом случае).
- `SSAOPass` требует предварительного `RenderPass` (r156).

### OutputPass

- Выполняет тональную компрессию и перевод цветового пространства в конце цепочки; настройки берёт у рендерера; конструктор без параметров (с r155).
- Ставится в конец каждой цепочки проходов в большинстве случаев.
- Проход, которому нужен sRGB на входе (например, FXAA), идёт после `OutputPass`; `SMAAPass` работает в linear-sRGB и идёт до него.
- Свойства: `isOutputPass` (`true`), `material` (`RawShaderMaterial`), `uniforms`.

### Проходы

| Проход | Что делает |
|---|---|
| `RenderPass( scene, camera, overrideMaterial = null, clearColor = null, clearAlpha = null )` | рисует сцену камерой как основу для эффектов; `clear` `true`, `needsSwap` `false`, `clearDepth` `false` |
| `OutputPass` | тональная компрессия и перевод цвета в конце цепочки |
| `ShaderPass` | применяет свой GLSL-шейдер или `ShaderMaterial` к выходу предыдущего прохода |
| `UnrealBloomPass` | свечение (bloom) по мотивам Unreal Engine, цепочка размытых текстур |
| `BloomPass` | базовое свечение (для более продвинутого и дорогого результата — `UnrealBloomPass`) |
| `AfterimagePass` | след движения; сильнее при большем `damp` |
| `BokehPass` | глубина резкости |
| `FilmPass` | плёночное зерно, опционально чёрно-белое |
| `GlitchPass` | эффект сбоя |
| `DotScreenPass` | точечный растр с центром, углом и масштабом |
| `HalftonePass` | RGB-полутона |
| `FXAAPass` | сглаживание FXAA (наследует `ShaderPass`) |
| `SMAAPass` | сглаживание SMAA в linear-sRGB, поэтому до `OutputPass` |
| `SSAARenderPass` | суперсэмплинг: пересъёмка сцены на выборку со смещением камеры |
| `TAARenderPass` | временное сглаживание накоплением выборок со смещением по кадрам; лучше всего при статичной сцене |
| `SSAOPass` | базовая экранная окклюзия (дешевле и менее точна, чем `SAOPass` и `GTAOPass`) |
| `SAOPass` | Scalable Ambient Obscurance |
| `GTAOPass` | Ground-Truth Ambient Occlusion (лучше `SSAOPass`, дороже; прежний `HBAOPass`, r160) |
| `SSRPass` | базовые экранные отражения |
| `OutlinePass` | контуры вокруг выбранных объектов |
| `LUTPass` | цветокоррекция таблицами LUT |
| `RenderPixelatedPass` | пикселизованная основа (прежний `PixelShader`, r147) |
| `RenderTransitionPass` | переход от сцены A к сцене B, опционально по текстуре |
| `TexturePass`, `CubeTexturePass` | рисуют текстуру или кубическую текстуру на весь экран |
| `SavePass` | копирует буфер чтения в цель для повторного использования |
| `ClearPass` | принудительная очистка буфера чтения или кадра заданным цветом и альфой |
| `MaskPass`, `ClearMaskPass` | маска по трафарету: последующие проходы затрагивают только маскированную область (`inverse` `false`); второй очищает маску |

Вспомогательный класс в той же папке — `FullScreenQuad`. Больше не существуют `AdaptiveToneMappingPass` (r153), у `FilmPass` убраны параметры линий развёртки, у `SAOPass` — `useDepthTexture` и `useNormals` (r156).

Что именно принимает `WebGLRenderer.setEffects( effects )`, не установлено.

## WebGPURenderer: RenderPipeline

Класс `RenderPipeline` (`new THREE.RenderPipeline( renderer, outputNode )`, из `three/webgpu`) работает только с WebGPURenderer и заменяет `EffectComposer`. Прежнее имя `PostProcessing` устарело с r183: остался временный класс-обёртка, который будет убран.

```js
import * as THREE from 'three/webgpu';
import { pass } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';

const renderPipeline = new THREE.RenderPipeline( renderer );
const scenePass = pass( scene, camera );
const sceneColor = scenePass.getTextureNode( 'output' );
renderPipeline.outputNode = sceneColor.add( bloom( sceneColor ) );

renderer.setAnimationLoop( () => {
  renderPipeline.render(); // instead of renderer.render( scene, camera )
} );
```

- Узел-проход сцены: `pass( scene, camera )`. Для MRT: `scenePass.setMRT( mrt( { output, velocity } ) )`, значения берутся через `scenePass.getTextureNode( 'output' | 'depth' | ... )` или `getTexture( name )`; вложения по умолчанию RGBA16 half float, тип текстуры можно поменять (например `UnsignedByteType`).
- Эффекты объединяются композицией: каждый эффект — функция TSL, принимающая предыдущий узел и возвращающая новый, например `const rgbShiftPass = rgbShift( dotScreen( scenePass ) ); renderPipeline.outputNode = rgbShiftPass;`. Система по возможности объединяет эффекты, чтобы уменьшить число проходов отрисовки.
- Вывод: тональная компрессия и перевод цвета применяются автоматически в конце цепочки. `renderPipeline.outputColorTransform = false` отключает это; тогда `renderOutput( scenePass )` ставят в нужную точку цепочки, а эффекты, которым нужен sRGB (например, `fxaa`), — после неё. При смене выходного узла поставить `renderPipeline.needsUpdate = true`.
- `render()` заменяет вызов отрисовки рендерера в цикле; `renderAsync()` устарел; `dispose()`.
- Импорты узлов эффектов: `three/addons/tsl/display/<Имя>Node.js` (например `dotScreen` — из `DotScreenNode.js`, `rgbShift` — из `RGBShiftNode.js`, `fxaa` — из `FXAANode.js`, `traa` — из `TRAANode.js`, `bloom` — из `BloomNode.js`).

### Узлы эффектов

| Узел | Что делает |
|---|---|
| `bloom( inputNode, strength, radius, threshold )` | свечение |
| `gaussianBlur`, `premultipliedGaussianBlur` | гауссово размытие текстурного узла |
| `bilateralBlur` | размытие с сохранением границ (`BilateralBlurNode`) |
| `boxBlur`, `hashBlur`, `radialBlur`, `depthAwareBlur` | другие размытия из той же папки |
| `dof` | боке-глубина резкости (`DepthOfFieldNode`, переписан в r180) |
| `fxaa( textureNode )` | FXAA; нужен sRGB на входе, поэтому после тональной компрессии и перевода цвета |
| `smaa( textureNode )` | SMAA до перевода в sRGB |
| `ssaaPass( scene, camera )` | суперсэмплинг-проход |
| `traa( beautyNode, depthNode, velocityNode, camera )` | временное сглаживание с репроекцией; `taau` — временное сглаживание с повышением разрешения в один проход |
| `fsr1` | AMD FidelityFX Super Resolution 1 (апсэмплинг EASU и резкость RCAS) |
| `sharpen( textureNode, sharpness, denoise )` | контрастно-адаптивная резкость (RCAS) |
| `ao( depthNode, normalNode, camera )` | Ground Truth Ambient Occlusion (`GTAONode`) |
| `ssao( depthNode, normalNode, camera )` | быстрая экранная окклюзия |
| `ssgi` | экранное глобальное освещение (окклюзия и непрямой диффуз); есть только у WebGPURenderer |
| `ssr` | экранные отражения |
| `sss( depthNode, camera, mainLight )` | экранные контактные тени |
| `denoise` | шумоподавление входа вроде необработанного SSAO |
| `recurrentDenoise` | шумоподавление накопленных во времени SSGI и SSR |
| `temporalReproject` | временная репроекция по векторам движения |
| `godrays( depthNode, camera, light )` | экранные «божественные лучи» |
| `lensflare( textureNode, params )` | блик объектива на основе bloom (нужен предварительный bloom) |
| `outline( scene, camera, params )` | контуры выбранных объектов |
| `afterImage( textureNode, damp )` | след движения (`damp` по умолчанию `0.96`) |
| `dotScreen( inputNode, angle, scale )` | точечный растр (`angle` `1.57`, `scale` `1`) |
| `rgbShift( textureNode, amount, angle )` | расщепление каналов RGB |
| `chromaticAberration` | цветовая кайма смещением каналов |
| `film` | плёночное зерно |
| `sobel( textureNode )` | границы по Собелю (после тональной компрессии и перевода цвета) |
| `lut3D( inputNode, lutNode, size, intensityNode )` | цветокоррекция LUT |
| `transition` | смешивает две текстуры сцены в переход |
| `oitPass( scene, camera )` | прозрачность без сортировки (Weighted Blended OIT) |
| `pixelationPass( scene, camera, pixelSize, normalEdgeStrength, depthEdgeStrength )` | пиксель-арт при низком разрешении (умолчания `6`, `0.3`, `0.4`) |
| `RetroPassNode( scene, camera, options )` | стиль PS1: привязка вершин к сетке, аффинное текстурирование, низкое разрешение, фильтр ближайшего |
| `stereoPass( scene, camera )`, `anaglyphPass( scene, camera )`, `parallaxBarrierPass` | стереоскопическая отрисовка, красно-голубой анаглиф, параллакс-барьер; `StereoCompositePassNode` — абстрактная основа составных стереопроходов |

В той же папке есть файлы `AfterImageNode`, `BleachBypass`, `CRT`, `ImportanceSampledEnvironment`, `MotionBlur`, `ReprojectedBeautyNode`, `Sepia`, `Shape`, `depthAwareBlend`, `lensDirt`; их сигнатуры не установлены, как и полный список файлов папки.

Путь импорта `fsr1`: документация называет два варианта (`three/addons/tsl/display/fsr1/FSR1Node.js` и `three/addons/tsl/display/FSR1Node.js`); проверить по установленной версии. `AnamorphicNode` заменён `BloomNode` (r185).

## Примеры

### Пример 1: свечение на WebGLRenderer

**Вход:** сцена на WebGLRenderer, нужно свечение ярких частей.

**Результат:** `EffectComposer` с `RenderPass`, `UnrealBloomPass` и `OutputPass` в конце; параметры конструктора `UnrealBloomPass` в скилле не установлены, сверить по определению типов установленной версии; в цикле `composer.render()`; `composer.setSize()` при изменении размера.

### Пример 2: свечение и FXAA на WebGPURenderer

**Вход:** сцена на WebGPURenderer, нужно свечение и сглаживание.

**Результат:** `RenderPipeline` с `outputColorTransform = false`, цепочка `pass` и `bloom`, затем `renderOutput`, затем `fxaa`, потому что FXAA требует sRGB на входе; `renderPipeline.render()` в цикле.
