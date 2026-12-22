import type { Metadata } from "next";
import Link from "@/i18n/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, GraduationCap } from "lucide-react";
import { Badge } from "@consinzo/ui";
import { ACADEMY_COURSES, ACADEMY_TRACK_LABELS } from "@/lib/academy";
import {
  getAcademyCourseWithPractice as getAcademyCourseBySlug,
  getPracticeMeta,
} from "@/lib/academy-practice";
import { getPublicTheoryQuestions } from "@/lib/courses/complete-solidity-1/theory-bank";
import { AcademyCourseDetail } from "@/components/academy-course-detail";
import { JsonLd } from "@/components/json-ld";
import { loadCourseLessonContent } from "@/lib/courses/catalog/content";
import { loadCourseTranslation, localizeCourse, localizeLessonContent } from "@/lib/courses/i18n";
import { getPublishedChallenges } from "@/lib/challenges";
import { SITE, getSiteUrl, pageMetadata } from "@/lib/site";
import { getI18n } from "@/i18n/server";

export async function generateStaticParams() {
  return ACADEMY_COURSES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const { t, locale } = await getI18n(rawLocale);
  const baseCourse = getAcademyCourseBySlug(slug);
  const course = baseCourse
    ? localizeCourse(baseCourse, await loadCourseTranslation(slug, locale))
    : undefined;
  return pageMetadata({
    title: course
      ? t("academy.meta.courseTitle", { title: course.title, language: course.language })
      : t("academy.meta.courseFallbackTitle"),
    description: course?.description ?? t("academy.meta.courseFallbackDescription"),
    path: `/academy/${slug}`,
    keywords: course
      ? [
          course.title,
          course.language,
          course.ecosystemId,
          "Consinzo Academy",
          t("academy.meta.keyword.certificate"),
        ]
      : undefined,
    locale,
  });
}

export default async function AcademyCoursePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const { t, tx } = await getI18n(locale);
  const baseCourse = getAcademyCourseBySlug(slug);
  if (!baseCourse) notFound();
  const translation = await loadCourseTranslation(slug, locale);
  const course = localizeCourse(baseCourse, translation);
  const lessonContent = localizeLessonContent(await loadCourseLessonContent(slug), translation);
  // Practice challenge titles follow the page language where a translation exists.
  const localizedTitles = new Map(getPublishedChallenges(locale).map((c) => [c.slug, c.title]));
  const practiceMeta = Object.fromEntries(
    Object.entries(getPracticeMeta(course)).map(([key, meta]) => [
      key,
      { ...meta, title: localizedTitles.get(key) ?? meta.title },
    ])
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6 space-y-6">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Course",
          name: course.title,
          description: course.description,
          courseCode: course.slug,
          educationalLevel: course.difficulty,
          programmingLanguage: course.language,
          timeRequired: `PT${course.estimatedHours}H`,
          url: `${getSiteUrl()}/academy/${course.slug}`,
          provider: {
            "@type": "Organization",
            name: SITE.name,
            sameAs: getSiteUrl(),
          },
        }}
      />
      <div className="border-b border-zinc-200 pb-5">
        <Link
          href="/academy"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t("academy.course.backToAcademy")}
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <GraduationCap className="h-5 w-5 text-blue-700" />
          <h1 className="text-2xl font-semibold text-zinc-950">{course.title}</h1>
          <Badge tone="blue">
            {tx(`academy.track.${course.trackType}`, undefined, ACADEMY_TRACK_LABELS[course.trackType])}
          </Badge>
          <Badge tone="neutral">{course.ecosystemId}</Badge>
          <span className="inline-flex items-center gap-1 font-mono text-xs text-zinc-500">
            <Clock className="h-3.5 w-3.5" />
            {course.durationLabel ?? t("academy.course.estimatedHours", { hours: course.estimatedHours })}
          </span>
        </div>
        <p className="mt-2 max-w-3xl text-sm text-zinc-600">{course.description}</p>
        {course.prerequisites.length > 0 && (
          <div className="mt-2 text-xs text-zinc-500">
            {t("academy.course.prerequisites")}{" "}
            {course.prerequisites.map((pre) => {
              const preCourse = getAcademyCourseBySlug(pre);
              return (
                <Link
                  key={pre}
                  href={`/academy/${pre}`}
                  className="mr-2 font-mono text-blue-700 hover:underline"
                >
                  {preCourse ? preCourse.title : pre}
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <AcademyCourseDetail
        course={course}
        lessonContent={lessonContent}
        practiceMeta={practiceMeta}
        publicTheoryQuestions={course.hasTheoryAssessment ? getPublicTheoryQuestions() : []}
      />
    </div>
  );
}
