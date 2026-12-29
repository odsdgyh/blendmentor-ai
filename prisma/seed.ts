import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding BlendMentor AI database...");

  // 1. Seed Modules (Updated Free surface-level vs Pro deep structure)
  const modulesData = [
    {
      orderIndex: 1,
      title: "Интерфейс и основы",
      description:
        "Навигация во вьюпорте, горячие клавиши, трансформации объектов, Object / Edit Mode и базовые примитивы.",
      requiredPlan: "free" as const,
    },
    {
      orderIndex: 2,
      title: "Полигональное моделирование и модификаторы",
      description:
        "Free: базовые 1–2 функции (Extrude и Loop Cut). Pro: Alt + E (все виды экструдирования), Bevel, чистая топология и стек модификаторов.",
      requiredPlan: "free" as const,
    },
    {
      orderIndex: 3,
      title: "Материалы",
      description:
        "Free: знакомство с Principled BSDF. Pro: самые используемые связки нод, логика их работы, текстурирование и UV-развёртка без растяжений.",
      requiredPlan: "free" as const,
    },
    {
      orderIndex: 4,
      title: "Скульптинг",
      description:
        "Free: обзор — что такое скульптинг и где он применяется. Pro: правильный пайплайн, кисти, Voxel Remesh, Dyntopo и ретопология.",
      requiredPlan: "free" as const,
    },
    {
      orderIndex: 5,
      title: "Geometry Nodes, симуляции и виды рендера",
      description:
        "Только Pro: процедурные Geometry Nodes, симуляции (Cloth, Rigid Body, Mantaflow), рендер-движки Eevee и Cycles, HDRI, свет, Compositor и экспорт.",
      requiredPlan: "pro" as const,
    },
  ];

  const moduleMap = new Map<number, string>();
  for (const mod of modulesData) {
    const record = await prisma.module.upsert({
      where: { orderIndex: mod.orderIndex },
      update: {
        title: mod.title,
        description: mod.description,
        requiredPlan: mod.requiredPlan,
      },
      create: mod,
    });
    moduleMap.set(mod.orderIndex, record.id);
  }

  // 2. Seed Lessons
  const lessonsData = [
    // STAGE 1: Интерфейс и основы (Free)
    {
      moduleOrder: 1,
      orderIndex: 1,
      title: "Настройка Blender и навигация во вьюпорте",
      summary: "Базовые зоны интерфейса, вращение камеры, панорамирование и фокус на объекте.",
      isFreePreview: true,
      hotkeysJson: JSON.stringify([
        { keys: "MMB", action: "Вращение камеры вокруг сцены" },
        { keys: "Shift + MMB", action: "Панорамирование вьюпорта" },
        { keys: "Num 1 / 3 / 7", action: "Вид спереди / сбоку / сверху" },
        { keys: "Num .", action: "Фокус на выделенном объекте" },
      ]),
      contentMd: `## Твой первый запуск Blender

Интерфейс состоит из четырёх главных окон: **3D Viewport**, **Outliner**, **Properties** и **Timeline**.

### Навигация во вьюпорте
- **MMB** — вращение камеры вокруг сцены.
- **Shift + MMB** — панорамирование (сдвиг камеры).
- **Колесо мыши** — приближение и отдаление.
- **Num .** — мгновенный фокус на выделенном объекте.

### Быстрая настройка
Открой *Edit → Preferences*:
1. Во вкладке **System** выбери свою видеокарту (OptiX / CUDA / Metal / HIP).
2. Если нет цифрового блока на клавиатуре — включи *Emulate Numpad* во вкладке **Input**.`,
      homeworkPrompt: "Переключись между видами спереди, справа и сверху через NumPad и сфокусируйся на камере.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Какая комбинация отвечает за панорамирование во вьюпорте?",
          options: ["Ctrl + LMB", "Shift + MMB", "Alt + RMB", "Shift + Tab"],
          correctIndex: 1,
          explanation: "Shift + средняя кнопка мыши (MMB) двигает камеру параллельно экрану.",
        },
        {
          id: "q2",
          question: "Какая клавиша фокусирует камеру на выделенном объекте?",
          options: ["F", "Num .", "Ctrl + F", "Space"],
          correctIndex: 1,
          explanation: "Num . (Frame Selected) приближает камеру к активному объекту.",
        },
      ]),
    },
    {
      moduleOrder: 1,
      orderIndex: 2,
      title: "Трансформации (G / R / S), Origin и режимы Object / Edit",
      summary: "Точное перемещение по осям X/Y/Z, применение масштаба и переключение в Edit Mode.",
      isFreePreview: true,
      hotkeysJson: JSON.stringify([
        { keys: "G / R / S", action: "Move / Rotate / Scale" },
        { keys: "Ctrl + A", action: "Применить масштаб (Scale)" },
        { keys: "Tab", action: "Object Mode / Edit Mode" },
        { keys: "1 / 2 / 3", action: "Вершины / Рёбра / Полигоны" },
      ]),
      contentMd: `## Управление объектами без лишних кликов

- **G** — перемещение, **R** — вращение, **S** — масштаб.
- Добавь **X**, **Y** или **Z**, чтобы двигать строго по одной оси.
- Нажми **Shift + Z**, чтобы исключить ось высоты.

### Применение масштаба и Edit Mode
Если масштабировал объект в Object Mode, нажми **Ctrl + A → Scale** — иначе инструменты моделирования будут искажаться. Для работы с вершинами (\`1\`), рёбрами (\`2\`) и полигонами (\`3\`) нажми **Tab**.`,
      homeworkPrompt: "Создай 2 примитива (Shift + A), поставь их друг на друга по оси Z и примени масштаб через Ctrl + A.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Какая команда исправляет неравномерный масштаб объекта?",
          options: ["Alt + G", "Ctrl + A → Scale", "Shift + S", "Ctrl + J"],
          correctIndex: 1,
          explanation: "Ctrl + A → Scale сбрасывает значения Scale в 1.0, сохраняя размер меша.",
        },
      ]),
    },

    // STAGE 2: Полигональное моделирование и модификаторы (Free: surface-level 1-2 tools, Pro: deep)
    {
      moduleOrder: 2,
      orderIndex: 1,
      title: "Основы полигонального моделирования (базовый обзор)",
      summary: "Free-уровень: поверхностное знакомство всего с двумя базовыми функциями — Extrude и Loop Cut.",
      isFreePreview: true,
      hotkeysJson: JSON.stringify([
        { keys: "E", action: "Базовое выдавливание (Extrude)" },
        { keys: "Ctrl + R", action: "Разрез петлёй (Loop Cut)" },
      ]),
      contentMd: `## Поверхностный старт: 2 главные функции

В базовом тарифе разберём две самые простые команды, с которых начинается работа с формой:

1. **Extrude (\`E\`)** — выделяешь полигон в Edit Mode, нажимаешь \`E\` и тянешь мышь, чтобы «вырастить» новый объём.
2. **Loop Cut (\`Ctrl + R\`)** — добавляет кольцо новых рёбер вокруг объекта, чтобы можно было разделить его на части.

> **Что дальше в Pro:** все режимы экструдирования через \`Alt + E\` (Along Normals, Individual Faces, Manifold), \`Inset\`, \`Bevel\`, \`Knife\`, чистая топология (Quads vs Triangles vs N-gons) и порядок стека модификаторов.`,
      homeworkPrompt: "В Edit Mode добавь один разрез Ctrl + R на кубе и выдави верхнюю грань клавишей E.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Какая клавиша вызывает базовое выдавливание (Extrude) полигона?",
          options: ["I", "E", "B", "K"],
          correctIndex: 1,
          explanation: "E — базовый Extrude. Все расширенные режимы (Alt + E) разбираются на тарифе Pro.",
        },
      ]),
    },
    {
      moduleOrder: 2,
      orderIndex: 2,
      title: "Alt + E: все виды экструдирования, Inset, Bevel и Knife",
      summary: "Pro-практика: Extrude Along Normals, Manifold, Individual Faces, фаски и быстрое редактирование сетки.",
      isFreePreview: false,
      hotkeysJson: JSON.stringify([
        { keys: "Alt + E", action: "Меню всех видов Extrude" },
        { keys: "Ctrl + B", action: "Bevel рёбер (+ колесо для сегментов)" },
        { keys: "I", action: "Inset (внутренний отступ)" },
        { keys: "K", action: "Knife (ручной разрез)" },
      ]),
      contentMd: `## Профессиональный контроль Extrude через Alt + E

Обычный \`E\` двигает полигоны вдоль одной усреднённой оси. В реальной работе почти всегда нужны режимы из **\`Alt + E\`**:

- **Extrude Faces Along Normals** — каждый полигон движется строго вдоль своей нормали (идеально для поясов, ободков, утолщений).
- **Extrude Individual Faces** — выдавливает каждую грань отдельно, не склеивая их между собой (решётки, плитка, заклёпки).
- **Extrude Manifold** — автоматически удаляет перекрывающуюся геометрию при вдавливании внутрь, спасая от артефактов.
- **Extrude to Cursor** — быстрое построение силуэтов и проводов кликами.

### Связка с Bevel и Inset
После экструдирования добавляй \`I\` (Inset) для опорных рамок и \`Ctrl + B\` (Bevel, 2–3 сегмента) для реалистичных бликов на гранях.`,
      homeworkPrompt: "Смоделируй корпус гаджета или кружку с использованием Extrude Along Normals и Extrude Manifold. Загрузи Wireframe на AI-проверку.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Какой режим из меню Alt + E автоматически убирает лишнюю перекрывающуюся геометрию при вдавливании внутрь?",
          options: ["Extrude Individual", "Extrude Manifold", "Extrude Repeat", "Extrude Edges"],
          correctIndex: 1,
          explanation: "Extrude Manifold очищает смежные и перекрывающиеся грани внутри меша.",
        },
        {
          id: "q2",
          question: "Какой режим лучше выбрать, чтобы равномерно выдавить пояс или ободок вокруг цилиндра?",
          options: ["Обычный E", "Extrude Faces Along Normals", "Extrude to Cursor", "Inset Faces"],
          correctIndex: 1,
          explanation: "Along Normals двигает каждый полигон строго по собственной нормали, сохраняя одинаковую толщину.",
        },
        {
          id: "q3",
          question: "Что произойдёт при выборе Extrude Individual Faces для нескольких соседних полигонов?",
          options: [
            "Они склеятся в один общий блок",
            "Каждая грань выдавится отдельно, не склеиваясь с соседней",
            "Полигоны удалятся",
            "Добавится Subdivision Surface",
          ],
          correctIndex: 1,
          explanation: "Extrude Individual Faces отлично подходит для плитки, решёток, оконных переплётов и заклёпок.",
        },
      ]),
    },
    {
      moduleOrder: 2,
      orderIndex: 3,
      title: "Топология (Quads / N-gons) и стек модификаторов",
      summary: "Pro-уровень: чистая сетка без заломов, правильный порядок Mirror, Boolean, Bevel и Subdivision Surface.",
      isFreePreview: false,
      hotkeysJson: JSON.stringify([
        { keys: "Ctrl + 1/2/3", action: "Добавить Subdivision Surface" },
        { keys: "J", action: "Connect Vertex Path" },
        { keys: "M", action: "Merge By Distance" },
      ]),
      contentMd: `## Почему порядок модификаторов решает всё

Неразрушающий стек выполняется строго сверху вниз:
1. **Mirror** (с включённым *Clipping*) — всегда первым.
2. **Solidify / Boolean** — формируют толщину и вырезы.
3. **Bevel** (в режиме *Limit Method: Angle* или *Weight*) — аккуратные фаски.
4. **Subdivision Surface** — финальное сглаживание.

Проверяй N-gons через \`Select → Select All by Trait → Faces by Sides (Greater Than 4)\` и лечи их с помощью \`J\` (Connect) или \`K\` (Knife).`,
      homeworkPrompt: "Собери студийные наушники через Mirror + Solidify + Bevel + Subdivision Surface и отправь сетку на проверку.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "В каком порядке обычно располагают модификаторы в стеке?",
          options: [
            "Subdivision → Bevel → Mirror",
            "Mirror → Solidify/Boolean → Bevel → Subdivision",
            "Bevel → Mirror → Boolean",
            "Порядок не влияет на результат",
          ],
          correctIndex: 1,
          explanation: "Стек работает сверху вниз: сначала симметрия и форма, затем фаски, и только в конце сглаживание.",
        },
        {
          id: "q2",
          question: "Как быстро подсветить все N-gons (полигоны с 5 и более вершинами) на модели?",
          options: [
            "Shift + N",
            "Select → Select All by Trait → Faces by Sides (Greater Than 4)",
            "Alt + J",
            "Ctrl + A → Scale",
          ],
          correctIndex: 1,
          explanation: "Faces by Sides со значением Greater Than 4 мгновенно выделяет все N-gons.",
        },
        {
          id: "q3",
          question: "Какая клавиша соединяет две выделенные вершины новым ребром прямо через существующий полигон?",
          options: ["F", "J", "M", "X"],
          correctIndex: 1,
          explanation: "J (Connect Vertex Path) разрезает полигон, а F лишь создаёт отдельное ребро поверх него.",
        },
      ]),
    },

    // STAGE 3: Материалы (Free: Principled BSDF only, Pro: node combos + logic + UV)
    {
      moduleOrder: 3,
      orderIndex: 1,
      title: "Базовые материалы: Principled BSDF (обзор)",
      summary: "Free-уровень: только главный шейдер Principled BSDF — Base Color, Metallic и Roughness.",
      isFreePreview: true,
      hotkeysJson: JSON.stringify([
        { keys: "Z → Material Preview", action: "Предпросмотр материалов во вьюпорте" },
      ]),
      contentMd: `## Знакомство с Principled BSDF

В базовом тарифе достаточно понять один универсальный узел — **Principled BSDF**. С его помощью настраивается большинство простых материалов:

- **Base Color** — основной цвет поверхности.
- **Metallic** — \`0\` для пластика, дерева и камня; \`1\` для чистых металлов.
- **Roughness** — шероховатость: \`0\` даёт зеркальный глянец, \`1\` — полностью матовую поверхность.

> **Что дальше в Pro:** самые используемые связки нод (\`Noise / Musgrave + Color Ramp + Bump\`, \`Ambient Occlusion\`, \`Mix Shader\`), логика смешивания, работа с картами и UV-развёртка без растяжений.`,
      homeworkPrompt: "Назначь на два куба Principled BSDF: один матовый пластик (Metallic 0, Roughness 0.7), второй металл (Metallic 1, Roughness 0.25).",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Какое значение параметра Metallic нужно поставить для чистого алюминия или золота?",
          options: ["0.0", "0.3", "0.5", "1.0"],
          correctIndex: 3,
          explanation: "Для чистых металлов Metallic всегда равен 1.0.",
        },
      ]),
    },
    {
      moduleOrder: 3,
      orderIndex: 2,
      title: "Связки нод в Shader Editor и логика их работы",
      summary: "Pro-практика: процедурная шероховатость, царапины, Bump/Normal, Ambient Occlusion и Mix Shader.",
      isFreePreview: false,
      hotkeysJson: JSON.stringify([
        { keys: "Shift + A", action: "Добавить ноду в Shader Editor" },
        { keys: "Ctrl + T", action: "Node Wrangler: Mapping + Tex Coord" },
        { keys: "Ctrl + Shift + LMB", action: "Быстрый предпросмотр ноды" },
      ]),
      contentMd: `## Три рабочие связки, которые дают реализм

В продакшне материалы редко оставляют «чистыми» — реализм рождается из микро-неоднородности:

1. **Вариация Roughness:** \`Texture Coordinate (Object) → Noise Texture → Color Ramp → Roughness\`.
   - *Логика:* \`Noise\` генерирует карту от 0 до 1, \`Color Ramp\` сжимает диапазон (например, от \`0.25\` до \`0.55\`), чтобы материал не стал ни зеркалом, ни мелом.
2. **Микрорельеф поверхности:** \`Noise / Voronoi → Bump (Strength 0.05–0.15) → Normal\`.
3. **Грязь и потёртости в щелях:** \`Ambient Occlusion → Color Ramp → Mix Color (Factor)\` смешивает чистый цвет и более тёмный оттенок в углублениях.`,
      homeworkPrompt: "Собери процедурный материал окрашенного металла с потёртостями через Noise + Color Ramp + Bump + AO и отправь рендер.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Зачем между Noise Texture и входом Roughness ставят ноду Color Ramp?",
          options: [
            "Чтобы превратить материал в металл",
            "Чтобы точно ограничить диапазон шероховатости (например, от 0.25 до 0.55)",
            "Чтобы добавить UV-развёртку",
            "Чтобы ускорить рендер в Cycles",
          ],
          correctIndex: 1,
          explanation: "Без Color Ramp шум уходит в крайние значения 0 и 1, делая поверхность неестественно зеркальной или меловой.",
        },
        {
          id: "q2",
          question: "Какая нода добавляет имитацию микрорельефа из чёрно-белой текстуры без изменения реальной сетки?",
          options: ["Mix Shader", "Bump", "Mapping", "Value"],
          correctIndex: 1,
          explanation: "Bump преобразует карту высот (оттенки серого) в нормали для входа Normal у Principled BSDF.",
        },
        {
          id: "q3",
          question: "С помощью какой ноды удобно добавлять затемнение и «грязь» в углублениях и стыках модели?",
          options: ["Ambient Occlusion", "Fresnel", "Geometry", "Light Path"],
          correctIndex: 0,
          explanation: "Ambient Occlusion вычисляет затенённые углы — через Color Ramp она отлично управляет маской грязи.",
        },
      ]),
    },
    {
      moduleOrder: 3,
      orderIndex: 3,
      title: "UV-развёртка, швы и устранение растяжений",
      summary: "Pro-практика: раскладка UVs, Mark Seam, Pack Islands и проверка Stretch Overlay.",
      isFreePreview: false,
      hotkeysJson: JSON.stringify([
        { keys: "Ctrl + E", action: "Mark Seam (пометить шов)" },
        { keys: "U", action: "Меню UV Unwrap" },
      ]),
      contentMd: `## Правильная раскладка UV-островов

Перед развёрткой всегда применяй масштаб (\`Ctrl + A → Scale\`). Швы (\`Mark Seam\`) прячь в естественных стыках детали и проверяй растяжения через *UV Editor → Overlays → Display Stretch* (синий цвет — идеально, жёлтый/красный — нужен дополнительный разрез).`,
      homeworkPrompt: "Сделай чистую UV-развёртку объекта без красных и жёлтых зон в Stretch Overlay.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Что обязательно нужно сделать перед UV-развёрткой, чтобы острова не растянулись?",
          options: [
            "Применить масштаб (Ctrl + A → Scale)",
            "Включить Shade Flat",
            "Удалить все материалы",
            "Добавить камеру",
          ],
          correctIndex: 0,
          explanation: "Неравномерный Scale напрямую искажает пропорции UV-развёртки.",
        },
        {
          id: "q2",
          question: "Какой цвет в режиме Display Stretch означает идеальную UV-развёртку без искажений?",
          options: ["Красный", "Жёлтый", "Тёмно-синий", "Ярко-оранжевый"],
          correctIndex: 2,
          explanation: "Синий цвет означает отсутствие растяжений; жёлтый и красный сигнализируют о необходимости добавить шов.",
        },
        {
          id: "q3",
          question: "Где лучше всего прятать UV-швы (Mark Seam)?",
          options: [
            "Прямо по центру лицевой стороны модели",
            "В скрытых зонах и естественных стыках деталей",
            "Только на верхнем полигоне",
            "Швы не влияют на текстурирование",
          ],
          correctIndex: 1,
          explanation: "Скрытые стыки, нижние грани и задние рёбра делают переход текстуры незаметным.",
        },
      ]),
    },

    // STAGE 4: Скульптинг (Free: overview what it is & where used, Pro: full mastery)
    {
      moduleOrder: 4,
      orderIndex: 1,
      title: "Что такое скульптинг и где он используется",
      summary: "Free-уровень: понятный обзор направления — зачем нужен Sculpt Mode в играх, кино и 3D-печати.",
      isFreePreview: true,
      hotkeysJson: JSON.stringify([
        { keys: "Ctrl + Tab", action: "Круговое меню выбора режима (Sculpt Mode)" },
      ]),
      contentMd: `## Обзор Sculpt Mode простыми словами

**Скульптинг** — это цифровая лепка из «виртуальной глины». Вместо ручного перетаскивания отдельных точек (как в Edit Mode) ты работаешь кистями по плотной сетке.

### Где используется скульптинг
- **Персонажи и существа** для игр, мультфильмов и кино.
- **Органические объекты**: камни, деревья, ткань, анатомия.
- **Фигурки для 3D-печати** и концепт-арт силуэтов.

> **Что дальше в Pro:** правильный порядок работы от крупной массы к мелким деталям, ключевые кисти (*Grab, Clay Strips, Crease, Smooth*), настройка *Voxel Remesh* и *Dyntopo*, а также ретопология для игр и анимации.`,
      homeworkPrompt: "Переключись в Sculpt Mode на стандартной сфере и попробуй потянуть её поверхность стандартной кистью Draw.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Для каких задач обычно выбирают скульптинг вместо классического Edit Mode?",
          options: ["Точные чертежи шкафов", "Органические формы, персонажи и камни", "Редактирование кода нод", "Настройка камер"],
          correctIndex: 1,
          explanation: "Sculpt Mode создан для органики, персонажей, камней и 3D-печати.",
        },
      ]),
    },
    {
      moduleOrder: 4,
      orderIndex: 2,
      title: "Правильный пайплайн скульптинга: кисти, Voxel Remesh и Dyntopo",
      summary: "Pro-практика: работа от силуэта к детали, горячие клавиши кистей, Remesh и симметрия.",
      isFreePreview: false,
      hotkeysJson: JSON.stringify([
        { keys: "F / Shift + F", action: "Размер и сила кисти" },
        { keys: "Shift", action: "Временное сглаживание (Smooth)" },
        { keys: "Ctrl + R", action: "Voxel Remesh" },
      ]),
      contentMd: `## Как скульптить правильно, а не хаотично

1. **Блокинг силуэта (низкое разрешение):** собери общую форму из примитивов и вытяни силуэт кистью *Grab*. Не пытайся сразу лепить поры или глаза.
2. **Объединение и Voxel Remesh:** нажми \`Ctrl + R\`, чтобы создать равномерную сетку, и лепи крупные плоскости кистью *Clay Strips* (с \`Shift\` для сглаживания).
3. **Острые грани и акценты:** повышай плотность сетки поэтапно, используй *Crease* и *Pinch* только на финальной стадии.
4. **Контроль формы:** постоянно крути модель и проверяй силуэт с тёмным MatCap.`,
      homeworkPrompt: "Слепи стилизованный камень или голову персонажа с чистыми плоскостями и отправь 3 ракурса в Clay-рендере.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "С какого этапа нужно начинать скульптинг персонажа или существа?",
          options: [
            "С мелких пор и морщин на высокой сетке",
            "С крупного силуэта и основных масс на низкой плотности",
            "С UV-развёртки",
            "С настройки HDRI",
          ],
          correctIndex: 1,
          explanation: "Сначала всегда ставится силуэт и пропорции (Grab, Clay Strips) на низкой плотности, детали — в конце.",
        },
        {
          id: "q2",
          question: "Какая клавиша в Sculpt Mode временно включает кисть Smooth для сглаживания?",
          options: ["Ctrl", "Alt", "Shift", "Space"],
          correctIndex: 2,
          explanation: "Удержание Shift мгновенно переключает текущую кисть на Smooth без смены инструмента.",
        },
        {
          id: "q3",
          question: "Что делает Voxel Remesh (Ctrl + R) в Sculpt Mode?",
          options: [
            "Уменьшает количество цветов в материале",
            "Перестраивает сетку с равномерной плотностью полигонов",
            "Скрывает объект из вьюпорта",
            "Создаёт арматуру",
          ],
          correctIndex: 1,
          explanation: "Voxel Remesh объединяет формы и создаёт равномерную сетку, удобную для дальнейшей лепки.",
        },
      ]),
    },
    {
      moduleOrder: 4,
      orderIndex: 3,
      title: "Ретопология и подготовка модели под анимацию / игры",
      summary: "Pro-практика: перенос скульпта на лёгкую квадовую сетку с сохранением деталей (Bake Normal Map).",
      isFreePreview: false,
      hotkeysJson: JSON.stringify([
        { keys: "Ctrl + Shift + Click", action: "Face Sets и быстрое выделение" },
      ]),
      contentMd: `## От миллиона полигонов к игровой модели

Высокополигональный скульпт нельзя напрямую отправлять в анимацию или игровой движок. Рабочий пайплайн:
1. Создай новый лёгкий меш с модификатором **Shrinkwrap** (прилипание к скульпту) и **Mirror**.
2. Веди петли полигонов вокруг глаз, рта и суставов.
3. Запеки детали со скульпта на низкополигональную модель через **Normal Map** в Cycles.`,
      homeworkPrompt: "Сделай базовую ретопологию скульпта и покажи сравнение High-Poly vs Low-Poly Wireframe.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Зачем нужна ретопология после высокополигонального скульптинга?",
          options: [
            "Чтобы сделать модель тяжелее",
            "Чтобы получить лёгкую квадовую сетку, пригодную для анимации и игр",
            "Чтобы удалить материалы",
            "Чтобы включить Cycles",
          ],
          correctIndex: 1,
          explanation: "Плотный скульпт тормозит движки и плохо деформируется при анимации; ретопология решает обе задачи.",
        },
        {
          id: "q2",
          question: "Какой модификатор «приклеивает» новую низкополигональную сетку к поверхности скульпта?",
          options: ["Array", "Shrinkwrap", "Solidify", "Displace"],
          correctIndex: 1,
          explanation: "Shrinkwrap притягивает вершины нового меша точно к поверхности высокополигонального скульпта.",
        },
        {
          id: "q3",
          question: "Как переносят мелкие детали со скульпта на низкополигональную модель?",
          options: [
            "Запекают Normal Map",
            "Увеличивают FOV камеры",
            "Включают Emulate Numpad",
            "Используют Boolean Union",
          ],
          correctIndex: 0,
          explanation: "Normal Map сохраняет иллюзию мелкого рельефа и освещения без лишних полигонов.",
        },
      ]),
    },

    // STAGE 5: Geometry Nodes, симуляции и виды рендера (Pro only)
    {
      moduleOrder: 5,
      orderIndex: 1,
      title: "Виды рендера: Eevee vs Cycles, свет, HDRI и AgX",
      summary: "Pro-уровень: когда выбирать Eevee Next, а когда Cycles, настройка 3-точечного света и цветокоррекции AgX.",
      isFreePreview: false,
      hotkeysJson: JSON.stringify([
        { keys: "Z", action: "Круговое меню Viewport Shading" },
        { keys: "F12", action: "Финальный рендер кадра" },
      ]),
      contentMd: `## Осознанный выбор рендер-движка

- **Eevee (Next)** — быстрый движок реального времени. Идеален для стилизации, превью анимации и роликов с жёстким дедлайном.
- **Cycles** — физически точный трассировщик лучей. Даёт реалистичные отражения, стекло, тени и глобальное освещение.

В *Color Management* используй **AgX** (с контрастом *Medium High Contrast*), чтобы яркие источники света не выжигали кадр в грязный белый.`,
      homeworkPrompt: "Освети одну и ту же сцену 3-точечным светом + HDRI и сравни рендер в Eevee и Cycles.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Когда лучше выбрать рендер-движок Cycles вместо Eevee?",
          options: [
            "Когда нужна максимальная скорость предпросмотра",
            "Когда важны физически точные тени, стекло, отражения и глобальное освещение",
            "Только для 2D-текста",
            "Cycles работает только в Object Mode",
          ],
          correctIndex: 1,
          explanation: "Cycles использует трассировку лучей для физически корректного света; Eevee силён скоростью реального времени.",
        },
        {
          id: "q2",
          question: "Какую роль играет View Transform «AgX» в Color Management?",
          options: [
            "Увеличивает число полигонов",
            "Аккуратно обрабатывает яркие света без резкого выгорания в белый",
            "Включает симуляцию ткани",
            "Сохраняет файл в FBX",
          ],
          correctIndex: 1,
          explanation: "AgX даёт естественный динамический диапазон и более кинематографичную цветопередачу.",
        },
        {
          id: "q3",
          question: "Какой источник света в 3-точечной схеме отделяет силуэт объекта от фона?",
          options: ["Key Light", "Fill Light", "Rim Light (контровой)", "Ambient Light"],
          correctIndex: 2,
          explanation: "Rim Light ставится позади объекта и подсвечивает контур силуэта.",
        },
      ]),
    },
    {
      moduleOrder: 5,
      orderIndex: 2,
      title: "Geometry Nodes: процедурные генераторы и инстансинг",
      summary: "Pro-уровень: распределение объектов, параметрические сцены и неразрушающие генераторы окружения.",
      isFreePreview: false,
      hotkeysJson: JSON.stringify([
        { keys: "Shift + A", action: "Добавить ноду геометрии" },
        { keys: "Ctrl + Shift + LMB", action: "Viewer Node" },
      ]),
      contentMd: `## Базовая продакшн-цепочка Geometry Nodes

\`Distribute Points on Faces → Instance on Points → Realize / Join Geometry\`

Используй **Poisson Disk** для равномерной рассадки без пересечений и **Random Value** для масштаба и поворота по оси Z.`,
      homeworkPrompt: "Собери процедурный генератор ландшафта с камнями и травой в Geometry Nodes.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Какая стандартная связка нод рассаживает камни или деревья по поверхности ландшафта?",
          options: [
            "Mix Shader → Bump",
            "Distribute Points on Faces → Instance on Points → Join Geometry",
            "Color Ramp → Principled BSDF",
            "Subdivision → Solidify",
          ],
          correctIndex: 1,
          explanation: "Эта тройка — фундамент процедурной рассадки объектов в Geometry Nodes.",
        },
        {
          id: "q2",
          question: "Какой режим в Distribute Points on Faces помогает избежать наложения объектов друг на друга?",
          options: ["Random", "Poisson Disk", "Linear", "Voronoi"],
          correctIndex: 1,
          explanation: "Poisson Disk задаёт минимальную дистанцию (Distance Min) между соседними точками.",
        },
        {
          id: "q3",
          question: "Зачем подключают ноду Random Value к Scale и Rotation у Instance on Points?",
          options: [
            "Чтобы сделать сцену полностью симметричной",
            "Чтобы убрать ощущение одинаковых копий и добавить естественность",
            "Чтобы удалить материалы",
            "Чтобы уменьшить размер файла текстуры",
          ],
          correctIndex: 1,
          explanation: "Случайный масштаб и поворот по оси Z мгновенно оживляют процедурное окружение.",
        },
      ]),
    },
    {
      moduleOrder: 5,
      orderIndex: 3,
      title: "Симуляции (Cloth, Rigid Body, Mantaflow), Compositor и экспорт",
      summary: "Pro-уровень: физика ткани, разрушения, дым/жидкости, постобработка и чистый экспорт glTF / FBX / USD.",
      isFreePreview: false,
      hotkeysJson: JSON.stringify([
        { keys: "Space", action: "Проиграть симуляцию" },
      ]),
      contentMd: `## Физика и финальная подача сцены

- **Cloth**: включай *Self Collisions* и запекай кэш перед рендером.
- **Rigid Body**: проверяй масштаб (\`Ctrl + A → Scale\`) и форму коллизии (*Convex Hull / Mesh*).
- **Mantaflow**: начинай тест дыма/жидкости с разрешения \`32–64\`, финальный кэш — \`128+\`.
- **Экспорт**: \`glTF 2.0\` для веба/Three.js, \`FBX / USD\` для Unreal Engine и Unity.`,
      homeworkPrompt: "Финальный проект: коммерческая сцена с симуляцией, постобработкой в Compositor и разбором от AI.",
      quizJson: JSON.stringify([
        {
          id: "q1",
          question: "Какой формат чаще всего выбирают для экспорта 3D-модели в браузер и Three.js?",
          options: [".blend", "glTF 2.0 (.glb / .gltf)", ".psd", ".wav"],
          correctIndex: 1,
          explanation: "glTF 2.0 — компактный веб-стандарт, сохраняющий PBR-материалы и анимацию.",
        },
        {
          id: "q2",
          question: "Какой параметр в симуляции Cloth предотвращает прохождение ткани сквозь саму себя?",
          options: ["Self Collisions", "Loop Cut", "Mark Seam", "Use Denoise"],
          correctIndex: 0,
          explanation: "Self Collisions заставляет складки ткани отталкиваться друг от друга.",
        },
        {
          id: "q3",
          question: "Что обязательно проверить перед запуском Rigid Body симуляции, чтобы объекты не разлетались?",
          options: [
            "Применить масштаб (Ctrl + A → Scale)",
            "Включить Render Region",
            "Удалить камеру",
            "Переключить на Wireframe",
          ],
          correctIndex: 0,
          explanation: "Неприменённый масштаб искажает физический расчёт массы и столкновений.",
        },
      ]),
    },
  ];

  // Cleanly remove obsolete lesson slots only if orderIndex changed
  for (const lesson of lessonsData) {
    const moduleId = moduleMap.get(lesson.moduleOrder);
    if (!moduleId) continue;

    await prisma.lesson.upsert({
      where: {
        moduleId_orderIndex: {
          moduleId,
          orderIndex: lesson.orderIndex,
        },
      },
      update: {
        title: lesson.title,
        summary: lesson.summary,
        contentMd: lesson.contentMd,
        homeworkPrompt: lesson.homeworkPrompt,
        quizJson: lesson.quizJson,
        hotkeysJson: lesson.hotkeysJson,
        isFreePreview: lesson.isFreePreview,
      },
      create: {
        moduleId,
        orderIndex: lesson.orderIndex,
        title: lesson.title,
        summary: lesson.summary,
        contentMd: lesson.contentMd,
        homeworkPrompt: lesson.homeworkPrompt,
        quizJson: lesson.quizJson,
        hotkeysJson: lesson.hotkeysJson,
        isFreePreview: lesson.isFreePreview,
      },
    });
  }

  // Delete extra lessons no longer in our updated curriculum (e.g. old Stage 1 lessons 3,4,5)
  for (const [modOrder, moduleId] of moduleMap.entries()) {
    const validOrders = lessonsData
      .filter((l) => l.moduleOrder === modOrder)
      .map((l) => l.orderIndex);
    await prisma.lesson.deleteMany({
      where: {
        moduleId,
        orderIndex: { notIn: validOrders },
      },
    });
  }

  // 3. Seed Demo Users (Admin, Free Student, Pro Student)
  const adminHash = await bcrypt.hash("admin1234", 10);
  const demoHash = await bcrypt.hash("demo1234", 10);
  const proHash = await bcrypt.hash("pro1234", 10);

  await prisma.user.upsert({
    where: { email: "admin@blendmentor.ai" },
    update: {},
    create: {
      email: "admin@blendmentor.ai",
      name: "Администратор BlendMentor",
      passwordHash: adminHash,
      role: "admin",
      plan: "pro",
      timezone: "Europe/Moscow",
      dailySecondsRemaining: 1200,
    },
  });

  const freeUser = await prisma.user.upsert({
    where: { email: "student@blendmentor.ai" },
    update: {},
    create: {
      email: "student@blendmentor.ai",
      name: "Алексей (Free)",
      passwordHash: demoHash,
      role: "user",
      plan: "free",
      timezone: "UTC",
      dailySecondsRemaining: 1200,
    },
  });

  const proUser = await prisma.user.upsert({
    where: { email: "pro@blendmentor.ai" },
    update: {},
    create: {
      email: "pro@blendmentor.ai",
      name: "Мария (Pro)",
      passwordHash: proHash,
      role: "user",
      plan: "pro",
      timezone: "Europe/Moscow",
      dailySecondsRemaining: 1200,
    },
  });

  await prisma.subscription.upsert({
    where: { dodoSubscriptionId: "sub_demo_seed_pro" },
    update: {},
    create: {
      userId: proUser.id,
      dodoCustomerId: "cus_demo_seed_pro",
      dodoSubscriptionId: "sub_demo_seed_pro",
      status: "demo",
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  const firstLesson = await prisma.lesson.findFirst({
    where: { isFreePreview: true },
    orderBy: { orderIndex: "asc" },
  });

  if (firstLesson) {
    await prisma.userProgress.upsert({
      where: {
        userId_lessonId: {
          userId: freeUser.id,
          lessonId: firstLesson.id,
        },
      },
      update: {},
      create: {
        userId: freeUser.id,
        lessonId: firstLesson.id,
        status: "completed",
        quizScore: 100,
        completedAt: new Date(),
      },
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
