# Таблица изменений API по выпускам r125–r188

## Назначение

Справочник: что в каком выпуске удалено, переименовано или изменило умолчание либо поведение, и чем заменено. Строки выпуска r188 — изменения следующего выпуска: на проекте с r187 они ещё не действуют.

## Как пользоваться

- Искать по имени старого API или по номеру выпуска.
- Имена даны так, как они были в соответствующем выпуске. Строки о TSL и узловых классах WebGPU включены.
- Порядок переноса и крупные сдвиги — [migration.md](migration.md).

## Таблица

| Выпуск | Старый API или поведение | Новый API или поведение |
|---|---|---|
| r125 | класс `Geometry` в ядре | `examples/jsm/deprecated/Geometry.js`; генераторы возвращают `BufferGeometry` |
| r125 | `ConvexBufferGeometry`, `TeapotBufferGeometry`, `RoundedBoxBufferGeometry` | `ConvexGeometry`, `TeapotGeometry`, `RoundedBoxGeometry` |
| r125 | `SubdivisionModifier`, `OBJLoader2`, `RectAreaLightHelper.update()` | удалены |
| r125 | `BufferGeometryUtils.computeTangents()` | `BufferGeometry.computeTangents()` |
| r125 | `OrbitControls` слушает клавиши по умолчанию | вызвать `OrbitControls.listenToKeyEvents()` |
| r125 | JSZip и ZLib в ряде загрузчиков | `fflate` |
| r126 | `Face3` | `examples/jsm/deprecated/Geometry.js` |
| r126 | `Ocean`, `OceanShaders`, `polyfills.js`, поддержка IE11 в `CSS3DRenderer` | удалены |
| r126 | встроенные профили ICC применялись при загрузке | `UNPACK_COLORSPACE_CONVERSION_WEBGL` равно `NONE`, профили игнорируются |
| r127 | `Scene.background` задан `WebGLCubeRenderTarget` | задавать `texture` цели |
| r127 | `WebGLRenderer.setFramebuffer()`, `maxMorphTargets`, `maxMorphNormals`, `AssimpLoader` | удалены |
| r127 | `Plane.intersectLine()` без попадания | возвращает `null` |
| r128 | подклассы движка в стиле ES5 | нужны классы ES6 |
| r128 | голый импорт `three` из `examples/jsm` с CDN | нужен сборщик или import map |
| r128 | `XLoader` | удалён |
| r129 | `render( scene, camera, renderTarget, forceClear )` | `setRenderTarget()` и `clear()` |
| r129 | свойство материала `skinning` | удалено |
| r129 | `Matrix4.makeShear()` | новая сигнатура |
| r130 | контролы вызывают `preventDefault()`; обработчики мыши и касаний | без `preventDefault()`; Pointer Events в `DragControls`, `OrbitControls`, `TrackballControls` |
| r131 | свойства материалов `morphTargets`, `morphNormals`, `vertexTangents` | удалены |
| r131 | число сегментов `SphereGeometry` по умолчанию | 32 по ширине и 16 по высоте |
| r131 | тип по умолчанию у `RGBELoader`, `HDRCubeTextureLoader`, `EXRLoader` | `HalfFloatType` |
| r132 | именованные импорты `BufferGeometryUtils` | `import * as BufferGeometryUtils` |
| r132 | `MeshPhysicalMaterial.sheen` (цвет) | `sheenTint`; на r187 `sheenTint` нет — цвет блеска `sheenColor`, `sheen` — число; выпуск перехода не установлен |
| r132 | `BufferGeometry.computeFaceNormals()` | удалён |
| r133 | `Raycaster`, `recursive` | по умолчанию `true` |
| r133 | умолчания `ExtrudeGeometry` | `depth` 1, `bevelThickness` 0.2, `bevelSize` равно `bevelThickness - 0.1` |
| r133 | `ParametricGeometry`, `TextGeometry`, `FontLoader` и `Font` в ядре | `examples/jsm` |
| r134 | `DeviceOrientationControls`, `ImmediateRenderObject` | удалены |
| r134 | `FileLoader` через `XMLHttpRequest` | `fetch` |
| r135 | `dat.gui` | `lil-gui` |
| r135 | размер, формат и тип текстуры можно менять после использования | неизменяемы после первого использования |
| r135 | `GLTFExporter.parse()` с параметрами третьим аргументом | третьим идёт обратный вызов ошибки, параметры — четвёртым |
| r135 | `LogLuvEncoding` | удалён; `LogLuvLoader` |
| r136 | `copyFramebufferToTexture()` с обычной текстурой | класс `FramebufferTexture` |
| r136 | `RGBM7Encoding`, `RGBM16Encoding`, `RGBDEncoding`, `RGBEEncoding`, `RGBEFormat`, `GammaEncoding`, `gammaFactor` | удалены |
| r136 | смена `toneMapping` требует `Material.needsUpdate` | больше не требуется |
| r136 | `ArcballControls.setTarget()` | обновлять свойство `target` |
| r137 | `RGBFormat`, `RGBIntegerFormat`, `UnsignedShort565Type` | `RGBAFormat`, `RGBAIntegerFormat`, `UnsignedShort5551Type` |
| r137 | `BasisTextureLoader` | устарел; `KTX2Loader` |
| r137 | `SRGB8_ALPHA8_ASTC*` | `RGBA_ASTC_*` с кодировкой sRGB |
| r137 | `RoughnessMipmapper`, `Material.format` | удалены |
| r137 | параметр `alpha` управляет прозрачностью контекста | контекст всегда с альфой; параметр влияет только на очистку |
| r137 | импорты `three` в стиле тегов script | нужен import map |
| r138 | `WebGLMultisampleRenderTarget` | `WebGLRenderTarget` с `samples` |
| r138 | `DataTexture3D`, `DataTexture2DArray` | `Data3DTexture`, `DataArrayTexture` |
| r138 | `Euler.toVector3()` | `Vector3.setFromEuler()` |
| r138 | `VRMLoader`, `WebGLRenderTarget.setTexture()` | удалены |
| r138 | `import { Curves }` из `CurveExtras` | `import * as Curves` |
| r139 | `CubeUVRefractionMapping`, `MeshStandardMaterial.refractionRatio` | удалены; прозрачность через transmission у `MeshPhysicalMaterial` |
| r140 | `fog` на `Material` | только у материалов, поддерживающих туман |
| r141 | класс `Geometry` | удалён |
| r141 | `DepthTexture`, `type` по умолчанию | `UnsignedIntType` |
| r141 | `GLTFExporter.parse()`, параметр `embedImages`; `PCDLoader.parse()`, параметр `url` | удалены |
| r142 | именованный импорт `DataUtils` | `import * as DataUtils` |
| r143 | именованный импорт `AnimationUtils` | `import * as AnimationUtils` |
| r144 | `BufferGeometry.merge()` | `BufferGeometryUtils.mergeBufferGeometries()` |
| r144 | `BufferAttribute.copyColorsArray()` и методы `copy*Array()` векторов | удалены |
| r144 | `MeshLambertMaterial` с затенением по вершинам | затенение по фрагментам; прежний вид даёт `MeshGouraudMaterial` |
| r144 | `Scene.autoUpdate` | `Object3D.matrixWorldAutoUpdate` |
| r145 | `BoxBufferGeometry` и другие псевдонимы `*BufferGeometry` | `BoxGeometry` и подобные |
| r145 | `GLTFExporter`, параметр `truncateDrawRange` | удалён |
| r146 | `ShaderLib`, униформы куба `envMap`, `flipEnvMap` | `tCube`, `tFlip`; остальные, кроме `opacity`, удалены |
| r146 | `mergeBufferGeometries()` учитывает `userData` | игнорирует |
| r147 | `decay` у `PointLight` и `SpotLight` по умолчанию `1` | `2` |
| r147 | поддержка `KHR_materials_pbrSpecularGlossiness` | удалена |
| r147 | `PixelShader` | `RenderPixelatedPass` |
| r148 | `examples/js` | удалён; `examples/jsm` |
| r149 | `TwoPassDoubleSide` | удалён; `Material.forceSinglePass` |
| r149 | `Euler.DefaultOrder`, `Object3D.DefaultUp`, `DefaultMatrixAutoUpdate`, `DefaultMatrixWorldAutoUpdate` | `Euler.DEFAULT_ORDER`, `Object3D.DEFAULT_UP`, `DEFAULT_MATRIX_AUTO_UPDATE`, `DEFAULT_MATRIX_WORLD_AUTO_UPDATE` |
| r149 | `Euler.RotationOrders`, `ViewHelper.controls` | удалены; `center` |
| r150 | `ColorManagement.legacyMode = false` | `ColorManagement.enabled = true` |
| r150 | `physicallyCorrectLights = true` | `useLegacyLights = false` |
| r150 | `build/three.js`, `build/three.min.js` | устарели |
| r150 | `BasisTextureLoader` | удалён; `KTX2Loader` |
| r151 | `SkinnedMesh.boneTransform()` | `applyBoneTransform()` |
| r151 | `InstancedMesh.frustumCulled` по умолчанию | `true` |
| r151 | `Triangle.getUV()` | `Triangle.getInterpolation()` |
| r151 | `mergeBufferAttributes()`, `mergeBufferGeometries()` | `mergeAttributes()`, `mergeGeometries()` |
| r151 | `GroundProjectedEnv` | `GroundProjectedSkybox` |
| r151 | `ShaderMaterial.forceSinglePass` по умолчанию | `true` |
| r151 | `aoMap` и `lightMap` на `uv2` | `material.lightMap.channel` (0 — `uv`, 1 — `uv2`); чанки `uv2_*` удалены |
| r152 | атрибуты `uv`, `uv2`, `uv3`, `uv4` | `uv`, `uv1`, `uv2`, `uv3` |
| r152 | `outputEncoding` | `outputColorSpace` (по умолчанию `SRGBColorSpace`) |
| r152 | `Texture.encoding` | `Texture.colorSpace` (по умолчанию `NoColorSpace`) |
| r152 | `sRGBEncoding`, `LinearEncoding` | `SRGBColorSpace`, `LinearSRGBColorSpace` |
| r152 | `ColorManagement.enabled` | по умолчанию `true` |
| r153 | WebGL 1 | устарел |
| r153 | тип цели `EffectComposer` по умолчанию | `HalfFloatType` |
| r153 | `AdaptiveToneMappingPass`, `ColladaExporter`, `PRWMLoader`, `LightningStrike`, `LightningStorm` | удалены; тональная компрессия — `OutputPass` |
| r153 | цветовое пространство `CubeTextureLoader` по умолчанию | sRGB |
| r154 | чанки `encodings_fragment`, `output_fragment` | `colorspace_fragment`, `opaque_fragment` |
| r155 | `useLegacyLights` по умолчанию | `false`; свойство устарело |
| r155 | встроенный `toneMapping` действует везде | только при отрисовке на экран; при постобработке — `OutputPass` |
| r155 | параметры конструктора `OutputPass` | нет; настройки читаются у рендерера |
| r156 | параметры линий развёртки `FilmPass`, `SAOPass` `useDepthTexture` и `useNormals` | удалены |
| r156 | `SSAOPass` сам по себе | нужен предшествующий `RenderPass` |
| r157 | `AmbientLightProbe`, `HemisphereLightProbe` | `AmbientLight`, `HemisphereLight` |
| r157 | `AnimationUtils.arraySlice()`; GLSL `GeometricContext` | удалены; `TypedArray.slice()` |
| r158 | нормализация `Quaternion` не предполагалась | ожидается нормализованным |
| r158 | `bumpScale` зависит от масштаба UV | не зависит от масштаба UV |
| r159 | `BatchedMesh.applyGeometry()` | `addGeometry()` |
| r159 | `updateRange` у `BufferAttribute`, `InterleavedBuffer` | `updateRanges`, `addUpdateRange()`, `clearUpdateRanges()` |
| r159 | `SkinnedMesh` на WebGL 1 | не поддерживается |
| r160 | `HBAOPass` | `GTAOPass` |
| r160 | `Triangle.getBarycoord()` и `getInterpolation()` на вырожденном треугольнике | возвращают `null` |
| r161 | `build/three.js`, `build/three.min.js` | удалены |
| r161 | `GroundProjectedSkybox` | `GroundedSkybox` |
| r161 | равнопромежуточные карты окружения | преобразуются в кубические большего размера |
| r162 | `WebGLMultipleRenderTargets` | удалён; `count` у целей отрисовки |
| r162 | автоматическое прослушивание у `InteractiveGroup` | `listenToXRControllerEvents()`, `listenToPointerEvents()` |
| r162 | размер текстуры из `HTMLImageElement` по `width` и `height` | по `naturalWidth` и `naturalHeight` |
| r163 | WebGL 1 | не поддерживается |
| r163 | атрибут контекста `stencil` по умолчанию | `false` |
| r163 | `TextGeometry`, параметр `height` | `depth` |
| r163 | `envMapIntensity` влияет на окружение сцены | `Scene.environmentIntensity`; `envMapIntensity` — только для собственного `envMap` материала |
| r164 | `USDZLoader.parse()` асинхронный | `parseAsync()`; `parse()` на обратных вызовах |
| r164 | чанк `lightmap_fragment`, `WebGLNodeBuilder` | удалены; узловые материалы требуют WebGPURenderer |
| r165 | `copyTextureToTexture()` и `copyTextureToTexture3D()` | `( srcTexture, dstTexture, srcRegion, dstPosition, level )` |
| r165 | `copyFramebufferToTexture()` | `( texture, position, level )` |
| r166 | новая геометрия `BatchedMesh` рисуется автоматически | вызвать `addInstance()` |
| r167 | `HDRJPGLoader` | `UltraHDRLoader` |
| r168 | цепочки TSL (`outputPass.fxaa()`) | функции (`fxaa( outputPass )`) |
| r168 | `viewportTopLeft`, `viewportBottomLeft`, `uniforms()` | `viewportUV`, `viewportUV.flipY()`, `uniformArray()` |
| r168 | `DragControls.activate()` и `deactivate()`, `getObjects()` и `setObjects()`, `getRaycaster()` | `connect()` и `disconnect()`, `controls.objects`, `controls.raycaster` |
| r168 | `PointerLockControls.getObject()` | `controls.object` |
| r168 | `LogLuvLoader` | удалён |
| r169 | `TransformControls` добавляется в сцену напрямую | наследует `Controls`; `scene.add( controls.getHelper() )` |
| r169 | `EXRExporter.parse()`, `KTX2Exporter.parse()`, `LightProbeGenerator.fromCubeRenderTarget()` | асинхронные |
| r169 | `PackedPhongMaterial`, `SDFGeometryGenerator`, `TiltLoader`, `GPUStatsPanel` | удалены; для статистики `stats-gl` |
| r170 | `Material.type` изменяем | статичен |
| r170 | мипмапы создаются в зависимости от фильтра | создаются всегда при `generateMipmaps` равном `true` |
| r170 | `copyTextureToTexture3D()` | устарел; `copyTextureToTexture()` |
| r170 | `CinematicCamera` | удалён |
| r171 | пути импорта `WebGPURenderer`, `NodeMaterial`, TSL | `three/webgpu`, `three/tsl` |
| r171 | TSL `burn()`, `dodge()`, `screen()`, `overlay()` | `blendBurn()`, `blendDodge()`, `blendScreen()`, `blendOverlay()` |
| r172 | `TextureNode.uv()` | `TextureNode.sample()` |
| r172 | TSL `rangeFog()`, `densityFog()` | `fog( color, rangeFogFactor(...) )`, `fog( color, densityFogFactor(...) )` |
| r172 | `PostProcessingUtils` | `RendererUtils` |
| r173 | `MeshGouraudMaterial`, `InstancedPointsNodeMaterial` | устарели или удалены; `MeshLambertMaterial`, `PointsNodeMaterial` |
| r173 | методные формы TSL `.varying()` и `.vertexStage()` | `.toVarying()` и `.toVertexStage()`; функции `varying()` и `vertexStage()` остаются действующими |
| r174 | `Timer` следит за видимостью страницы сам | вызвать `timer.connect( document )` |
| r174 | `RenderTarget.clone()` делит текстуры | полное структурное клонирование |
| r175 | `ParametricGeometries` | `ParametricFunctions` |
| r175 | `LUTImageLoader`, `flipVertical` | `loader.flip` |
| r175 | `Controls.connect()` без элемента | нужен элемент DOM |
| r176 | `CapsuleGeometry`, `length` | `height` |
| r176 | `LottieLoader` | устарел; `lottie-web` |
| r177 | `ColorManagement.fromWorkingColorSpace()`, `toWorkingColorSpace()` | `workingToColorSpace()`, `colorSpaceToWorking()` |
| r178 | `MultiplyBlending`, `SubtractiveBlending` | требуют `premultipliedAlpha = true` |
| r179 | `Timer` в дополнениях | в ядре (пространство имён `THREE`) |
| r179 | `USDZLoader` | устарел; `USDLoader` |
| r179 | параметр `reverseDepthBuffer` | `reversedDepthBuffer` |
| r179 | TSL `label()` | `setName()` |
| r180 | `RGBELoader` | `HDRLoader` |
| r180 | `RGBMLoader` | удалён |
| r180 | определения `USE_REVERSEDEPTHBUF`, `USE_LOGDEPTHBUF` | `USE_REVERSED_DEPTH_BUFFER`, `USE_LOGARITHMIC_DEPTH_BUFFER` |
| r180 | `DepthOfFieldNode` | переписан |
| r181 | `renderAsync()`, `clearAsync()`, `initTextureAsync()`, `hasFeatureAsync()` | устарели; синхронные методы после `await renderer.init()` |
| r181 | `KTX2Loader.detectSupportAsync()` | `detectSupport()` |
| r181 | TSL `PI2` | `TWO_PI` |
| r181 | расчёт непрямого бликового света и сохранения энергии у шероховатых материалов | изменён |
| r182 | `PCFSoftShadowMap` у WebGLRenderer | устарел; `PCFShadowMap` (другой источник называет r186 — расхождение не снято) |
| r182 | `colorBufferType`, `getColorBufferType()` | `outputBufferType`, `getOutputBufferType()` |
| r183 | `PostProcessing` | `RenderPipeline` |
| r183 | `Clock` | устарел; `Timer` |
| r183 | `WebGLCubeRenderTarget` у WebGPURenderer | `CubeRenderTarget` |
| r183 | `Line2NodeMaterial.useColor` | `vertexColors` |
| r183 | тени WebGPURenderer | улучшены; значения `bias` может потребоваться уменьшить |
| r184 | вращение фона и окружения | согласовано с вращением объектов |
| r184 | `FBXLoader` и модели с осью +Z вверх | преобразует в +Y вверх |
| r184 | возвращаемые значения `FileLoader.load()`, `ImageBitmapLoader.load()` | убраны; использовать `onLoad` |
| r184 | прямые вызовы хранения пикселей WebGL 2 | `renderer.state.pixelStorei()` |
| r185 | `SVGLoader.createShapes()` | устарел; `shapePaths.toShapes()` |
| r185 | `TiledLighting` | `ClusteredLighting` |
| r185 | `DRACOExporter.parse()` | `parseAsync()` |
| r185 | `DRACOLoader.setDecoderConfig()` | устарел |
| r185 | `Matrix3.translate()`, `scale()`, `rotate()` | устарели |
| r185 | `AnamorphicNode` | `BloomNode` |
| r185 | `Line2NodeMaterial.lineColorNode` | устарел; `colorNode` |
| r185 | реализация предумноженной альфы у WebGPURenderer | изменена |
| r186 | нет `Object3D.dispose()` | добавлен; в переопределениях вызывать `super.dispose()` |
| r186 | `PCFSoftShadowMap` у WebGPURenderer | удалён; `PCFShadowMap` |
| r186 | `Source` | `TextureSource` |
| r186 | `LightProbeGrid`, `LightProbeGridHelper` | `LightProbeGridWebGL`, `LightProbeGridHelperWebGL` |
| r186 | `toTrianglesDrawMode()` клонирует | меняет индекс на месте |
| r186 | `SimplifyModifier` | на основе meshoptimizer; `modify()` асинхронный |
| r187 | `CubeUVReflectionMapping` | удалён; PMREM строится на кубических целях отрисовки |
| r187 | `setViewport()` и `setScissor()` умножают на плотность пикселей при привязанной цели | при привязанной цели не умножают |
| r187 | `MeshPhysicalMaterial.iridescenceThicknessRange` | устарел; `iridescenceThicknessMinimum`, `iridescenceThicknessMaximum` |
| r187 | `renderer.library.addLight( CustomLightNode, CustomLight )` | `CustomLight.registerNode( CustomLightNode )` |
| r187 | рендереры | используют `WeakRef` и `FinalizationRegistry` |
| r188 (следующий выпуск) | `LightProbe`, `LightProbeGenerator`, `LightProbeHelper` | устарели; `Scene.environment` или `LightProbeGrid` |
| r188 (следующий выпуск) | `AmbientLight`, `HemisphereLight` | добавляют блик к стандартным и физическим материалам |
| r188 (следующий выпуск) | `iblIrradiance`, `builtinGIContext()` | удалены; `builtinIndirectDiffuseContext()` вместе с `builtinAOContext()` |
| r188 (следующий выпуск) | преобразование `Float16BufferAttribute` | опирается на `Float16Array` |
| r188 (следующий выпуск) | `Object3D.DEFAULT_MATRIX_AUTO_UPDATE`, `DEFAULT_MATRIX_WORLD_AUTO_UPDATE` | устарели; задавать у каждого объекта |

## Не установлено

- Выпуск, в котором удалён `useLegacyLights`: записи об удалении нет; анонс обещал r165.
- Изменения до r125, кроме замен удалённых классов, в таблицу не входят.
