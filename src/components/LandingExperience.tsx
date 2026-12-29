"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  motion,
  useScroll,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import {
  Check,
  Lock,
  Layers,
  MessageSquareText,
  Sparkles,
  Upload,
  Clock,
  ShieldCheck,
} from "lucide-react";
import { BlenderViewport3D } from "@/components/BlenderViewport3D";

export interface LandingModuleItem {
  id: string;
  orderIndex: number;
  title: string;
  description: string;
  requiredPlan: "free" | "pro";
  lessonsCount: number;
  freeLessonsCount: number;
  sampleLessons: Array<{
    id: string;
    title: string;
    isFreePreview: boolean;
  }>;
}

interface LandingExperienceProps {
  modules: LandingModuleItem[];
  isLoggedIn: boolean;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function LandingExperience({ modules, isLoggedIn }: LandingExperienceProps) {
  const heroRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [viewportScroll, setViewportScroll] = useState(0);
  const [activeStage, setActiveStage] = useState<number>(1);

  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  useMotionValueEvent(heroProgress, "change", (latest) => {
    setViewportScroll(latest);
  });

  const parallaxY = useTransform(heroProgress, [0, 1], [0, prefersReduced ? 0 : 48]);
  const copyParallaxY = useTransform(heroProgress, [0, 1], [0, prefersReduced ? 0 : -24]);

  const currentStageData =
    modules.find((m) => m.orderIndex === activeStage) ?? modules[0];

  const revealProps = prefersReduced
    ? {}
    : {
        initial: { opacity: 0, y: 18 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.45, ease: EASE_OUT },
      };

  return (
    <main className="relative">
      {/* Hero section: Blender Studio split layout with real-time 3D viewport */}
      <section
        ref={heroRef}
        className="viewport-grid relative overflow-hidden border-b border-white/[0.08] py-16 sm:py-24 lg:py-28"
      >
        {/* Subtle studio key-light falloff */}
        <div
          className="pointer-events-none absolute -right-40 top-0 h-[520px] w-[520px] rounded-full opacity-20 blur-[120px]"
          style={{ background: "radial-gradient(circle, #e87d2e 0%, transparent 70%)" }}
          aria-hidden="true"
        />

        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
          <motion.div
            style={{ y: copyParallaxY }}
            className="lg:col-span-5"
          >
            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-[-0.03em] text-[#f1f3f5] sm:text-5xl lg:text-[3.4rem]">
              Освой Blender с персональным AI-наставником
            </h1>

            <p className="mt-5 max-w-[46ch] text-base leading-relaxed text-[#a7aeb8] sm:text-lg">
              Пошаговый маршрут от навигации во вьюпорте до Geometry Nodes.
              Задавай вопросы по ходу урока, проходи квизы и получай разбор
              своих рендеров и топологии.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href={isLoggedIn ? "/app" : "/register"}
                className="btn-press rounded-md bg-[#e87d2e] px-6 py-3 text-sm font-semibold text-[#141618] hover:bg-[#f28e42]"
              >
                {isLoggedIn ? "Перейти к урокам" : "Начать бесплатно"}
              </Link>
              <Link
                href="#program"
                className="btn-press rounded-md border border-white/[0.14] bg-[#22262b] px-5 py-3 text-sm font-medium text-[#f1f3f5] hover:border-white/25 hover:bg-[#2a2f36]"
              >
                Смотреть программу
              </Link>
            </div>

            {/* Quiet factual summary grounded in SPEC */}
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/[0.08] pt-5 text-sm text-[#959da8]">
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#e87d2e]" />
                20 минут практики в день на Free
              </span>
              <span className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#4d88c4]" />5 этапов обучения
              </span>
            </div>
          </motion.div>

          <motion.div
            style={{ y: parallaxY }}
            className="lg:col-span-7"
          >
            <BlenderViewport3D scrollProgress={viewportScroll} />
          </motion.div>
        </div>
      </section>

      {/* Interactive Workspace preview — asymmetric split, no card soup */}
      <section
        id="workspace"
        className="border-b border-white/[0.08] bg-[#1a1c1f] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div {...revealProps} className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-[#f1f3f5] sm:text-4xl">
              Один рабочий стол для теории, вопросов и проверки сетки
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#a7aeb8]">
              Не нужно переключаться между разрозненными видео и форумами:
              наставник знает текущий урок и версию Blender.
            </p>
          </motion.div>

          <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Left column: three core mechanisms separated by hairline rules */}
            <motion.div
              {...revealProps}
              className="divide-y divide-white/[0.08] border-y border-white/[0.08] lg:col-span-5"
            >
              <div className="py-6">
                <div className="flex items-center gap-3 text-[#f1f3f5]">
                  <MessageSquareText className="h-5 w-5 text-[#e87d2e]" />
                  <h3 className="font-display text-lg font-semibold">
                    AI-тьютор с контекстом урока
                  </h3>
                </div>
                <p className="mt-2 pl-8 text-sm leading-relaxed text-[#a7aeb8]">
                  Объясняет горячие клавиши, почему искажается Bevel и как
                  исправить нормали прямо в твоей текущей теме.
                </p>
              </div>

              <div className="py-6">
                <div className="flex items-center gap-3 text-[#f1f3f5]">
                  <Sparkles className="h-5 w-5 text-[#4d88c4]" />
                  <h3 className="font-display text-lg font-semibold">
                    Квизы и трекинг практики
                  </h3>
                </div>
                <p className="mt-2 pl-8 text-sm leading-relaxed text-[#a7aeb8]">
                  Закрепляй клавиши мини-тестами. На тарифе Free доступен
                  ежедневный таймер на 20 минут с автоматическим сбросом в полночь.
                </p>
              </div>

              <div className="py-6">
                <div className="flex items-center gap-3 text-[#f1f3f5]">
                  <Upload className="h-5 w-5 text-[#7aa846]" />
                  <h3 className="font-display text-lg font-semibold">
                    Разбор рендеров и сеток (Pro)
                  </h3>
                </div>
                <p className="mt-2 pl-8 text-sm leading-relaxed text-[#a7aeb8]">
                  Загрузи скриншот вьюпорта или финального рендера: получи
                  список сильных сторон, ошибок топологии и план исправлений.
                </p>
              </div>
            </motion.div>

            {/* Right column: realistic Blender inspector + AI response preview */}
            <motion.div
              {...revealProps}
              className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#202327] lg:col-span-7"
            >
              <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#262a2f] px-4 py-3 text-xs">
                <span className="font-medium text-[#d8dee6]">
                  Урок 2 · Трансформации и Origin
                </span>
                <span className="font-mono-key rounded bg-[#17191b] px-2 py-0.5 text-[#e87d2e]">
                  19:42 осталось
                </span>
              </div>

              <div className="space-y-4 p-5 text-sm">
                <div className="ml-auto max-w-[82%] rounded-lg rounded-br-sm border border-[#e87d2e]/25 bg-[#e87d2e]/12 px-4 py-3 text-[#f1f3f5]">
                  Почему фаска Bevel получается сплющенной с одной стороны?
                </div>

                <div className="max-w-[92%] rounded-lg rounded-bl-sm border border-white/[0.08] bg-[#181a1d] px-4 py-3.5 leading-relaxed text-[#c6ccd4]">
                  <p>
                    Почти наверняка не применён масштаб объекта в Object Mode.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="keycap">Tab</span>
                    <span className="text-[#767e89]">Object Mode</span>
                    <span className="keycap">Ctrl + A</span>
                    <span className="text-[#767e89]">Scale</span>
                    <span className="keycap">Ctrl + B</span>
                    <span className="text-[#767e89]">Bevel</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 5-Stage Curriculum formatted like Blender Outliner */}
      <section id="program" className="border-b border-white/[0.08] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div {...revealProps} className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-[#f1f3f5] sm:text-4xl">
                Программа из 5 этапов
              </h2>
              <p className="mt-2.5 text-base text-[#a7aeb8]">
                Интерфейс, базовые функции моделирования, Principled BSDF и обзор скульптинга открыты бесплатно.
              </p>
            </div>
            <Link
              href={isLoggedIn ? "/app" : "/register"}
              className="text-sm font-medium text-[#e87d2e] hover:underline"
            >
              Открыть первый урок
            </Link>
          </motion.div>

          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Outliner list */}
            <div
              className="overflow-hidden rounded-xl border border-white/[0.1] bg-[#1e2125] lg:col-span-5"
              role="tablist"
              aria-label="Этапы обучения Blender"
            >
              <div className="border-b border-white/[0.08] bg-[#262a2f] px-4 py-2.5 text-xs font-medium text-[#9aa2ad]">
                Outliner · Маршрут
              </div>
              <div className="divide-y divide-white/[0.06]">
                {modules.map((mod) => {
                  const selected = mod.orderIndex === activeStage;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveStage(mod.orderIndex)}
                      className={`btn-press flex w-full items-start justify-between gap-3 px-4 py-4 text-left ${
                        selected
                          ? "bg-[#2c3138] text-[#f1f3f5] shadow-[inset_3px_0_0_#e87d2e]"
                          : "text-[#a7aeb8] hover:bg-[#24282d] hover:text-[#e5e9ee]"
                      }`}
                    >
                      <div>
                        <div className="font-mono-key text-[11px] text-[#838b96]">
                          Этап {mod.orderIndex}
                        </div>
                        <div className="mt-0.5 font-display text-[15px] font-semibold leading-snug">
                          {mod.title}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-medium ${
                          mod.requiredPlan === "free"
                            ? "bg-[#7aa846]/15 text-[#9ccc65]"
                            : "bg-white/[0.06] text-[#9aa2ad]"
                        }`}
                      >
                        {mod.requiredPlan === "free" ? "Free" : "Pro"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected stage inspector */}
            {currentStageData && (
              <motion.div
                key={currentStageData.id}
                initial={prefersReduced ? undefined : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
                className="flex flex-col justify-between rounded-xl border border-white/[0.1] bg-[#202327] p-6 sm:p-8 lg:col-span-7"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono-key text-xs text-[#e87d2e]">
                      Этап {currentStageData.orderIndex} из {modules.length}
                    </span>
                    <span className="text-xs text-[#8d96a2]">
                      Уроков: {currentStageData.lessonsCount}
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#f1f3f5]">
                    {currentStageData.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#a7aeb8]">
                    {currentStageData.description}
                  </p>

                  <ul className="mt-6 divide-y divide-white/[0.07] border-y border-white/[0.07]">
                    {currentStageData.sampleLessons.map((lesson) => (
                      <li
                        key={lesson.id}
                        className="flex items-center justify-between gap-3 py-3 text-sm"
                      >
                        <span className="text-[#dce1e7]">{lesson.title}</span>
                        {lesson.isFreePreview ? (
                          <span className="shrink-0 text-xs font-medium text-[#9ccc65]">
                            Бесплатно
                          </span>
                        ) : (
                          <span className="flex shrink-0 items-center gap-1 text-xs text-[#8d96a2]">
                            <Lock className="h-3.5 w-3.5" />
                            Pro
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href={isLoggedIn ? "/app" : "/register"}
                    className="btn-press rounded-md bg-[#e87d2e] px-5 py-2.5 text-sm font-semibold text-[#141618] hover:bg-[#f28e42]"
                  >
                    {currentStageData.requiredPlan === "free"
                      ? "Пройти бесплатные уроки"
                      : "Открыть в тарифе Pro"}
                  </Link>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* Pricing table — directly reflecting SPEC.md */}
      <section
        id="pricing"
        className="bg-[#1a1c1f] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <motion.div {...revealProps} className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold tracking-[-0.025em] text-[#f1f3f5] sm:text-4xl">
              Прозрачные тарифы
            </h2>
            <p className="mt-2.5 text-base text-[#a7aeb8]">
              Начни с бесплатной практики каждый день. Переход на Pro работает
              через Dodo Payments (сейчас включён безопасный тестовый режим).
            </p>
          </motion.div>

          <div className="mt-10 overflow-x-auto rounded-xl border border-white/[0.1] bg-[#202327]">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] bg-[#262a2f]">
                  <th className="px-6 py-4 font-medium text-[#a7aeb8]">Функция</th>
                  <th className="px-6 py-4 font-display text-base font-bold text-[#f1f3f5]">
                    Free · $0 / мес
                  </th>
                  <th className="px-6 py-4 font-display text-base font-bold text-[#e87d2e]">
                    Pro · Подписка
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06] text-[#c6ccd4]">
                <tr>
                  <td className="px-6 py-3.5 text-[#f1f3f5]">Время практики с AI</td>
                  <td className="px-6 py-3.5">До 20 минут в день</td>
                  <td className="px-6 py-3.5 font-medium text-[#f1f3f5]">Неограниченно</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-[#f1f3f5]">Интерфейс и основы</td>
                  <td className="px-6 py-3.5">Базовый доступ</td>
                  <td className="px-6 py-3.5 font-medium text-[#f1f3f5]">Полный доступ + советы</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-[#f1f3f5]">Полигональное моделирование</td>
                  <td className="px-6 py-3.5">Поверхностно (1–2 функции: Extrude, Loop Cut)</td>
                  <td className="px-6 py-3.5 font-medium text-[#f1f3f5]">Углублённо (Alt + E, Bevel, топология, модификаторы)</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-[#f1f3f5]">Материалы</td>
                  <td className="px-6 py-3.5">Только Principled BSDF</td>
                  <td className="px-6 py-3.5 font-medium text-[#f1f3f5]">Связки нод, логика работы, UV-развёртка</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-[#f1f3f5]">Скульптинг</td>
                  <td className="px-6 py-3.5">Обзор (что это и где используется)</td>
                  <td className="px-6 py-3.5 font-medium text-[#f1f3f5]">Полный пайплайн, кисти, Remesh, ретопология</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-[#f1f3f5]">Geometry Nodes, симуляции и рендер</td>
                  <td className="px-6 py-3.5 text-[#7c8591]">Недоступно</td>
                  <td className="px-6 py-3.5 font-medium text-[#f1f3f5]">Geo Nodes, Cloth/Mantaflow, Eevee vs Cycles</td>
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-[#f1f3f5]">Проверка рендеров и сеток (AI Vision)</td>
                  <td className="px-6 py-3.5 text-[#7c8591]">Недоступно</td>
                  <td className="px-6 py-3.5 font-medium text-[#f1f3f5]">Автоматический разбор</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-[#8d96a2]">
              <ShieldCheck className="h-4 w-4 text-[#4d88c4]" />
              Dodo Payments Test Mode — можно протестировать переход на Pro без реальных списаний
            </div>
            <div className="flex items-center gap-3">
              <Link
                href={isLoggedIn ? "/app" : "/register"}
                className="btn-press rounded-md border border-white/[0.14] px-5 py-2.5 text-sm font-medium text-[#f1f3f5] hover:bg-[#25292e]"
              >
                Попробовать Free
              </Link>
              <Link
                href={isLoggedIn ? "/app/billing" : "/register"}
                className="btn-press rounded-md bg-[#e87d2e] px-5 py-2.5 text-sm font-semibold text-[#141618] hover:bg-[#f28e42]"
              >
                Перейти на Pro
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/[0.08] py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-sm text-[#838b96] sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <span className="font-display font-semibold text-[#d8dee6]">BlendMentor AI</span>
            <span className="ml-3">Персональный AI-наставник по Blender</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-[#f1f3f5]">
              Вход
            </Link>
            <Link href="/register" className="hover:text-[#f1f3f5]">
              Регистрация
            </Link>
            <Link href="/app" className="hover:text-[#f1f3f5]">
              Кабинет
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
