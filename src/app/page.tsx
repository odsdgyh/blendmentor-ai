import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { SiteHeader } from "@/components/SiteHeader";
import {
  LandingExperience,
  type LandingModuleItem,
} from "@/components/LandingExperience";

export const dynamic = "force-dynamic";

const FALLBACK_MODULES: LandingModuleItem[] = [
  {
    id: "m1",
    orderIndex: 1,
    title: "Интерфейс и основы",
    description:
      "Навигация во вьюпорте, горячие клавиши, трансформации объектов, базовые примитивы и сборка первой сцены.",
    requiredPlan: "free",
    lessonsCount: 5,
    freeLessonsCount: 5,
    sampleLessons: [
      { id: "l1", title: "Настройка Blender и навигация во вьюпорте", isFreePreview: true },
      { id: "l2", title: "Трансформации: Move, Rotate, Scale и Origin", isFreePreview: true },
      { id: "l3", title: "Object Mode и Edit Mode: работа с сеткой", isFreePreview: true },
      { id: "l4", title: "Базовые примитивы и иерархия Parent / Child", isFreePreview: true },
      { id: "l5", title: "Сборка первой сцены: Low-Poly домик", isFreePreview: true },
    ],
  },
  {
    id: "m2",
    orderIndex: 2,
    title: "Полигональное моделирование и модификаторы",
    description:
      "Инструменты Edit Mode, топология Quads vs Triangles vs N-gons и стек неразрушающих модификаторов.",
    requiredPlan: "pro",
    lessonsCount: 3,
    freeLessonsCount: 0,
    sampleLessons: [
      { id: "l6", title: "Extrude, Inset, Bevel и Loop Cut", isFreePreview: false },
      { id: "l7", title: "Топология: Quads, Triangles и N-gons", isFreePreview: false },
      { id: "l8", title: "Стек модификаторов: Subdivision, Mirror, Boolean", isFreePreview: false },
    ],
  },
  {
    id: "m3",
    orderIndex: 3,
    title: "Материалы, UV-развёртка и освещение",
    description:
      "Principled BSDF, Shader Editor, UV-швы без растяжений, 3-точечный свет, HDRI, Eevee и Cycles.",
    requiredPlan: "pro",
    lessonsCount: 3,
    freeLessonsCount: 0,
    sampleLessons: [
      { id: "l9", title: "Principled BSDF и Shader Editor", isFreePreview: false },
      { id: "l10", title: "UV-развёртка, швы и борьба с растяжениями", isFreePreview: false },
      { id: "l11", title: "Постановка света, HDRI, Eevee и Cycles", isFreePreview: false },
    ],
  },
  {
    id: "m4",
    orderIndex: 4,
    title: "Скульптинг, риггинг и анимация",
    description:
      "Кисти Sculpt Mode, ретопология, Graph Editor, арматура, Weight Paint и простая IK/FK-анимация.",
    requiredPlan: "pro",
    lessonsCount: 2,
    freeLessonsCount: 0,
    sampleLessons: [
      { id: "l12", title: "Sculpt Mode: кисти, Dyntopo и Remesh", isFreePreview: false },
      { id: "l13", title: "Риггинг, Weight Paint и Graph Editor", isFreePreview: false },
    ],
  },
  {
    id: "m5",
    orderIndex: 5,
    title: "Продвинутый уровень и продакшн",
    description:
      "Geometry Nodes, симуляции ткани и жидкостей, Compositor, экспорт FBX/glTF/USD и финальный проект.",
    requiredPlan: "pro",
    lessonsCount: 2,
    freeLessonsCount: 0,
    sampleLessons: [
      { id: "l14", title: "Geometry Nodes: процедурные генераторы", isFreePreview: false },
      { id: "l15", title: "Симуляции, Compositor и экспорт в Unreal/Unity", isFreePreview: false },
    ],
  },
];

export default async function HomePage() {
  let user = null;
  let modules: LandingModuleItem[] = FALLBACK_MODULES;

  try {
    user = await getCurrentUser();
    const dbModules = await prisma.module.findMany({
      orderBy: { orderIndex: "asc" },
      include: {
        lessons: {
          orderBy: { orderIndex: "asc" },
          select: { id: true, title: true, isFreePreview: true },
        },
      },
    });

    if (dbModules.length > 0) {
      modules = dbModules.map((m) => ({
        id: m.id,
        orderIndex: m.orderIndex,
        title: m.title,
        description: m.description,
        requiredPlan: m.requiredPlan,
        lessonsCount: m.lessons.length,
        freeLessonsCount: m.lessons.filter((l) => l.isFreePreview).length,
        sampleLessons: m.lessons,
      }));
    }
  } catch {
    // Graceful fallback if DB is not yet migrated during initial preview
  }

  return (
    <>
      <SiteHeader
        user={
          user
            ? {
                email: user.email,
                name: user.name,
                role: user.role,
                plan: user.plan,
              }
            : null
        }
      />
      <LandingExperience modules={modules} isLoggedIn={Boolean(user)} />
    </>
  );
}
