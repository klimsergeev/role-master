# Геометрии и экземпляры

## Назначение

Справочник по устройству BufferGeometry, слиянию геометрий и вершин, встроенным геометриям с параметрами, порядку их вершин и граней, InstancedMesh и BatchedMesh, а также заметки о выборе экземпляров лучом и об удалённом классе Geometry.

## BufferGeometry

Создание: `new BufferGeometry()`.

- Атрибуты: `geometry.setAttribute( name, attribute )` принимает `BufferAttribute` или `InterleavedBufferAttribute`; чтение — `getAttribute( name )`, `hasAttribute`, `deleteAttribute`. К словарю `attributes` напрямую не обращаться. Пример: `geometry.setAttribute( 'position', new THREE.BufferAttribute( vertices, 3 ) )`, где `vertices` — `Float32Array`, а `3` — число компонент на вершину. Без индекса каждые три подряд идущие позиции — один треугольник, поэтому вершины дублируются.
- Индекс: `setIndex( index )` принимает массив чисел или `BufferAttribute` и позволяет переиспользовать вершины между треугольниками; по умолчанию `null`. `toNonIndexed()` возвращает копию без индекса.
- Группы: `addGroup( start, count, materialIndex = 0 )` делит геометрию так, что каждая группа рисуется отдельным вызовом, и это позволяет передать массив материалов; `start` — первая вершина (без индекса) или первый индекс (с индексом); `clearGroups()`. Каждая вершина и каждый индекс принадлежат ровно одной группе.
- Диапазон отрисовки: `setDrawRange( start, count )`; без индекса `count` — число вершин, с индексом — число индексов. Свойство `drawRange` напрямую не задавать.
- Ограничивающие объёмы: `boundingBox` и `boundingSphere` по умолчанию `null`. `computeBoundingBox()` движок сам не вызывает: вызывать в коде и снова после изменения вершин. `computeBoundingSphere()` вычисляется автоматически, когда нужен (выбор лучом, отсечение пирамидой видимости), но после изменения вершин его может потребоваться пересчитать.
- `computeVertexNormals()`: у геометрии с индексом нормаль вершины — среднее нормалей граней, которые её делят; у геометрии без индекса нормаль вершины равна нормали грани. `normalizeNormals()` приводит длину нормалей к `1`.
- Прочее: `computeTangents()` (для геометрии с индексом, позицией, нормалью и uv; для карт нормалей в касательном пространстве документация предпочитает `BufferGeometryUtils.computeMikkTSpaceTangents`), `setFromPoints( points )`, `center()`, `translate`, `rotateX`, `rotateY`, `rotateZ`, `scale`, `applyMatrix4`, `lookAt`, `dispose()`.
- Морфинг: `morphAttributes` и `morphTargetsRelative` (`false`); данные морф-атрибутов после первой отрисовки изменить нельзя — нужны `dispose()` и новая геометрия.
- Косвенная отрисовка: `indirect` и `indirectOffset` — только WebGPURenderer с бэкендом WebGPU.

## Слияние геометрий и вершин

Функции дополнения `three/addons/utils/BufferGeometryUtils.js` (импорт — `import * as BufferGeometryUtils`).

- `mergeGeometries( geometries, useGroups = false )` склеивает буферы геометрий в одну. Геометрии должны иметь одинаковый набор атрибутов и быть все с индексом или все без него; иначе функция возвращает `null` и пишет ошибку в консоль.
- `mergeVertices( geometry, tolerance = 1e-4 )` возвращает новую геометрию, в которой слиты вершины, у которых совпадают в пределах допуска все атрибуты. Вершины шва — одна позиция, разные uv или нормали — остаются раздельными. Чтобы сварить вершины по одной позиции, до слияния удалить эти атрибуты (`deleteAttribute( 'uv' )`, `deleteAttribute( 'normal' )`), после — вызвать `computeVertexNormals()`; uv при этом теряются.
- Ни одна из функций не выполняет булева объединения объёмов и не убирает внутренние грани.

## Встроенные геометрии

У каждой есть свойство `parameters` с параметрами конструктора; изменение его после создания геометрию не меняет.

| Класс | Параметры конструктора (умолчания) | Что это |
|---|---|---|
| `BoxGeometry` | `width 1, height 1, depth 1, widthSegments 1, heightSegments 1, depthSegments 1` | параллелепипед с центром в начале координат |
| `CapsuleGeometry` | `radius 1, height 1, capSegments 4, radialSegments 8, heightSegments 1` | капсула; `height` — средняя часть (в r176 `length` стал `height`) |
| `CircleGeometry` | `radius 1, segments 32, thetaStart 0, thetaLength 2π` | плоский круг или сектор, минимум 3 сегмента |
| `ConeGeometry` | `radius 1, height 1, radialSegments 32, heightSegments 1, openEnded false, thetaStart 0, thetaLength 2π` | конус (наследует `CylinderGeometry`) |
| `CylinderGeometry` | `radiusTop 1, radiusBottom 1, height 1, radialSegments 32, heightSegments 1, openEnded false, thetaStart 0, thetaLength 2π` | цилиндр |
| `DodecahedronGeometry` | `radius 1, detail 0` | додекаэдр; `detail` больше `0` добавляет вершины (так же у остальных многогранников) |
| `EdgesGeometry` | `geometry, thresholdAngle 1` | рёбра геометрии: ребро рисуется, когда угол между нормалями смежных граней в градусах больше порога; использовать с `LineSegments` |
| `ExtrudeGeometry` | `shapes, options` | выдавливание `Shape` или массива; опции: `curveSegments 12`, `steps 1`, `depth 1`, `bevelEnabled true`, `bevelThickness 0.2`, `bevelSize` (`bevelThickness - 0.1`), `bevelOffset 0`, `bevelSegments 3`, `extrudePath null` (со скосами не сочетается), `UVGenerator`; uv по умолчанию (`WorldUVGenerator`) — координаты фигуры в её единицах, а не от `0` до `1` |
| `IcosahedronGeometry` | `radius 1, detail 0` | икосаэдр |
| `LatheGeometry` | `points, segments 12, phiStart 0, phiLength 2π` | осесимметричная форма (ваза) вращением точек вокруг оси Y; x каждой точки больше нуля |
| `OctahedronGeometry` | `radius 1, detail 0` | октаэдр |
| `PlaneGeometry` | `width 1, height 1, widthSegments 1, heightSegments 1` | плоскость в XY |
| `PolyhedronGeometry` | `vertices, indices, radius 1, detail 0` | по плоским массивам вершин и индексов: вершины проецируются на сферу и дробятся до нужной детализации |
| `RingGeometry` | `innerRadius 0.5, outerRadius 1, thetaSegments 32, phiSegments 1, thetaStart 0, thetaLength 2π` | плоское кольцо |
| `ShapeGeometry` | `shapes, curveSegments 12` | односторонний многоугольник по одной или нескольким фигурам |
| `SphereGeometry` | `radius 1, widthSegments 32, heightSegments 16, phiStart 0, phiLength 2π, thetaStart 0, thetaLength π` | сфера; минимум 3 сегмента по ширине и 2 по высоте |
| `TetrahedronGeometry` | `radius 1, detail 0` | тетраэдр |
| `TorusGeometry` | `radius 1, tube 0.4, radialSegments 12, tubularSegments 48, arc 2π, thetaStart 0, thetaLength 2π` | тор |
| `TorusKnotGeometry` | `radius 1, tube 0.4, tubularSegments 64, radialSegments 8, p 2, q 3` | торический узел по взаимно простым целым `p` и `q` (не взаимно простые дают зацепление) |
| `TubeGeometry` | `path, tubularSegments 64, radius 1, radialSegments 8, closed false` | труба вдоль трёхмерной кривой `Curve` |
| `WireframeGeometry` | `geometry` | каркас геометрии; использовать с `LineSegments` |

Дополнительные геометрии (`RoundedBoxGeometry`, `TextGeometry`, `ConvexGeometry`, `ParametricGeometry`, `DecalGeometry` и другие) лежат в дополнениях, см. [addons.md](addons.md). `TextGeometry` с r163 использует `depth` вместо `height`.

## Порядок вершин и граней встроенных геометрий

Нужен, когда код правит вершины встроенной геометрии по индексу, строит свой профиль или видит вывернутую форму.

Общие правила:

- Лицевая сторона треугольника — та, с которой его вершины идут против часовой стрелки: WebGLRenderer ставит `gl.frontFace( gl.CCW )`. У меша с отрицательным определителем мировой матрицы (зеркальный масштаб) лицевым становится обход по часовой. Материал с `side: FrontSide` (по умолчанию) задние стороны не рисует.
- У всех геометрий таблицы ниже обход против часовой стрелки совпадает с атрибутом `normal`: лицевые стороны смотрят наружу. Исключение — `LatheGeometry`, у которой сторону задаёт порядок точек профиля (раздел ниже).
- Вершины, расположенные сеткой, идут строками; индекс вершины — `строка * ( число_столбцов + 1 ) + столбец`.
- У геометрий, замкнутых по углу (`CircleGeometry`, `RingGeometry`, `CylinderGeometry`, `ConeGeometry`, `LatheGeometry`, `SphereGeometry`, `CapsuleGeometry`, `TorusGeometry`), последний столбец повторяет позиции первого с другими uv. Сдвиг одной копии без другой рвёт шов.

| Класс | Порядок вершин | Угол 0 и рост угла | Куда смотрят грани |
|---|---|---|---|
| `PlaneGeometry` | сетка `heightSegments + 1` строк по `widthSegments + 1` вершин; строки сверху вниз (от `+height / 2`), в строке от `−X` к `+X` | — | `+Z`, плоскость XY |
| `CircleGeometry` | вершина `0` — центр, затем `segments + 1` вершин по краю | `thetaStart = 0` — направление `+X`, рост к `+Y` | `+Z`, плоскость XY |
| `RingGeometry` | `phiSegments + 1` колец от внутреннего радиуса к внешнему, в каждом `thetaSegments + 1` вершин | как у `CircleGeometry` | `+Z`, плоскость XY |
| `CylinderGeometry`, `ConeGeometry` | сначала бок: `heightSegments + 1` строк сверху вниз по `radialSegments + 1` вершин; затем крышка верха и крышка низа, у каждой `radialSegments` центральных вершин и `radialSegments + 1` по краю; группы `0` — бок, `1` — верх, `2` — низ. У конуса верхний радиус `0`: верхняя строка бока — копии вершины конуса | `thetaStart = 0` — направление `+Z`, рост к `+X` | бок наружу от оси Y, крышки `+Y` и `−Y` |
| `LatheGeometry` | `segments + 1` меридианов, в каждом все точки профиля по порядку массива; индекс — `меридиан * points.length + номер_точки` | `phiStart = 0` — направление `+Z`, рост к `+X` | по порядку точек профиля |
| `SphereGeometry` | `heightSegments + 1` строк сверху вниз (от `+Y` через экватор к `−Y`) по `widthSegments + 1` вершин; первая и последняя строки — копии полюса, у полюса один треугольник на ячейку | `phiStart = 0` — направление `−X`, рост к `+Z`; `thetaStart = 0` — полюс `+Y` | наружу |
| `CapsuleGeometry` | строки снизу вверх (от `y = −( height / 2 + radius )`) по `radialSegments + 1` вершин; первая и последняя строки — копии полюса, у полюсов есть треугольники нулевой площади | угол `0` — направление `−X`, рост к `+Z` | наружу |
| `TorusGeometry` | `radialSegments + 1` колец сечения трубки, в каждом `tubularSegments + 1` вершин вдоль большой окружности; индекс — `кольцо * ( tubularSegments + 1 ) + номер_вершины` | лежит в плоскости XY, ось — `Z`; вдоль большой окружности угол `0` — `+X`, рост к `+Y`; по сечению угол `0` — внешний край, рост к `+Z` | наружу от осевой линии трубки |
| `BoxGeometry` | шесть групп граней в порядке `+X`, `−X`, `+Y`, `−Y`, `+Z`, `−Z` (`materialIndex` от `0` до `5`) | — | наружу |

### Сторона граней `LatheGeometry`

- Каждая точка профиля задаёт `x` — расстояние от оси Y, `y` — высоту. Нормаль точки строится из направления к следующей точке как `( dy, −dx )`: она смотрит вправо от направления обхода, если на профиле `x` направлен вправо, а `y` вверх. Обход треугольников согласован с этой нормалью.
- Профиль снизу вверх (`y` растёт) при `x > 0` — грани и нормали смотрят наружу от оси.
- Тот же профиль сверху вниз — грани и нормали смотрят к оси; с `side: FrontSide` форма видна вывернутой. Развёрнутый массив точек (`points.reverse()`) меняет сторону на противоположную.
- Отрезок профиля, идущий от оси наружу при постоянном `y`, смотрит вниз: профиль «от оси по дну, затем вверх по стенке» даёт дно, повёрнутое наружу вниз.
- `phiLength` меньше `2π` строит часть оборота от направления `+Z` в сторону `+X`: `phiStart = 0`, `phiLength = π` — половина на стороне `+X`.

Источник раздела — исходный код three 0.187.0: `src/geometries/*Geometry.js`, `src/renderers/webgl/WebGLState.js` (`setMaterial`, `setFlipSided`), `src/renderers/WebGLRenderer.js` (`frontFaceCW = object.isMesh && object.matrixWorld.determinantAffine() < 0`). Раскладка, направления углов и согласие обхода с нормалями проверены прогоном геометрий r187 (2026-12-14).

## InstancedMesh

`new InstancedMesh( geometry, material, count )` рисует много объектов с одной геометрией и материалом, но разными мировыми преобразованиями — это сокращает число вызовов отрисовки. `count` — число экземпляров.

- Данные экземпляра: `setMatrixAt( index, matrix )` (локальная матрица Matrix4), `setColorAt( index, color )`, `setMorphAt( index, mesh )` (веса морф-целей берутся из `morphTargetInfluences` меша). Чтение: `getMatrixAt( index, matrix )`, `getColorAt( index, color )`, `getMorphAt( index, mesh )`.
- `instanceMatrix` хранит `count * 16` чисел, изначально единичные матрицы; `instanceColor` и `morphTexture` по умолчанию `null`, пока не заданы `setColorAt` и `setMorphAt`.
- Цвет экземпляра умножается на `material.color` (и на цвет вершин, если он есть): с белым материалом `setColorAt` даёт ровно заданный цвет, с цветным — произведение двух цветов.
- Флаги после изменений: `mesh.instanceMatrix.needsUpdate = true` после `setMatrixAt`; `mesh.instanceColor.needsUpdate = true` после `setColorAt`; `mesh.morphTexture.needsUpdate = true` (DataTexture) после `setMorphAt`.
- `count` можно уменьшать во время работы, но нельзя поднимать выше значения из конструктора.
- `boundingBox` и `boundingSphere` по умолчанию `null`; `computeBoundingBox()` вызывает приложение, `computeBoundingSphere()` вычисляется автоматически при необходимости; после перемещения экземпляров через `setMatrixAt` оба нужно пересчитывать.
- `frustumCulled` у `InstancedMesh` по умолчанию `true` (с r151); отсечение идёт по ограничивающей сфере.
- `dispose()` освобождает атрибуты экземпляров и текстуры морфинга.
- `highPrecision` у рендерера несовместим с `InstancedMesh`.

## BatchedMesh

`new BatchedMesh( maxInstanceCount, maxVertexCount, maxIndexCount = maxVertexCount * 2, material )` рисует много объектов с одним материалом, но разными геометриями и преобразованиями через multi-draw. Первая добавленная геометрия задаёт раскладку: последующие должны совпадать с ней по использованию индекса и иметь те же атрибуты с теми же `itemSize` и `normalized`; лишние атрибуты игнорируются.

- Порядок: `addGeometry( geometry, reservedVertexCount = -1, reservedIndexCount = -1 )` возвращает идентификатор геометрии (резервировать больше места, если позже в это место поставят геометрию побольше через `setGeometryAt`); `addInstance( geometryId )` возвращает идентификатор экземпляра; затем `setMatrixAt( instanceId, matrix )`. Матрицы с отрицательным масштабом не поддерживаются.
- Новая геометрия отрисовывается только через `addInstance()` (с r166); `applyGeometry()` называется `addGeometry()` (r159).
- Данные экземпляра: `setMatrixAt`, `setColorAt( instanceId, color | Vector4 )` (Vector4 включает альфу), `setVisibleAt( instanceId, visible )`, `setGeometryIdAt( instanceId, geometryId )`; чтение — `getMatrixAt`, `getColorAt`, `getVisibleAt`, `getGeometryIdAt`, `getGeometryRangeAt`, `getBoundingBoxAt`, `getBoundingSphereAt`.
- Прочие методы: `setGeometryAt( geometryId, geometry )` (бросает исключение, если места не хватает; меняет все экземпляры этой геометрии), `deleteGeometry( geometryId )` (удаляет и ссылающиеся экземпляры), `deleteInstance( instanceId )`, `optimize()` (переупаковывает геометрии, убирая неиспользуемое место), `setGeometrySize( maxVertexCount, maxIndexCount )`, `setInstanceCount( maxInstanceCount )`, `setCustomSort( func )`, `validateGeometryId`, `validateInstanceId`, `dispose()`.
- Свойства: `perObjectFrustumCulled` (`true`), `sortObjects` (`true`: прозрачный материал — от дальних к ближним, иначе от ближних к дальним), `customSort` (`null`), `boundingBox` и `boundingSphere` (`null`); только чтение: `instanceCount`, `maxInstanceCount`, `unusedVertexCount`, `unusedIndexCount`.
- Ограничивающие объёмы: `computeBoundingBox()` и `computeBoundingSphere()` нужно вызывать снова при изменении экземпляров; иначе остаются `null`.
- Нужен ли после правок экземпляров флаг `needsUpdate` и требуется ли расширение `WEBGL_multi_draw`: не установлено.

## Выбор экземпляров лучом

В результате пересечения `Raycaster` у `InstancedMesh` заполнено поле `instanceId`, у `BatchedMesh` — `batchId`. Перед выбором убедиться, что ограничивающие объёмы пересчитаны после перемещений; подробно о лучах — [controls-and-picking.md](controls-and-picking.md).

## Удалённый класс Geometry

- В r125 класс `Geometry` ушёл из ядра в `examples/jsm/deprecated/Geometry.js`, генераторы стали возвращать `BufferGeometry`; `Face3` ушёл в r126; в r141 класс удалён полностью. Замена — `BufferGeometry`.
- `BufferGeometry.merge()` заменён в r144 на `BufferGeometryUtils.mergeBufferGeometries()`, которая в r151 переименована в `mergeGeometries()`; импорт `BufferGeometryUtils` — как пространство имён (`import * as BufferGeometryUtils`).
- Псевдонимы `BoxBufferGeometry` и другие `*BufferGeometry` объявлены устаревшими в r145: использовать `BoxGeometry` и так далее.
- Полный перечень замен — [migration-table.md](migration-table.md).

## Примеры

### Пример 1: тысяча одинаковых кубов

**Вход:** нужно отрисовать тысячу кубов с разными позициями и цветами.

**Результат:** `new THREE.InstancedMesh( new THREE.BoxGeometry(), material, 1000 )`; в цикле `setMatrixAt` и `setColorAt`, затем `mesh.instanceMatrix.needsUpdate = true` и `mesh.instanceColor.needsUpdate = true`.

### Пример 2: разные геометрии с одним материалом

**Вход:** сто фигур трёх разных форм с одним материалом.

**Результат:** `BatchedMesh` с `addGeometry` на каждую форму, `addInstance( geometryId )` на каждую фигуру и `setMatrixAt` на каждый экземпляр; перед выбором лучом — `computeBoundingBox()` и `computeBoundingSphere()`.
