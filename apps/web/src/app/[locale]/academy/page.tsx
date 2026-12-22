import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";
import { GraduationCap } from "lucide-react";
import { AcademyTracks } from "@/components/academy-tracks";
import { getAcademyCoursesWithPractice } from "@/lib/academy-practice";
import { localizeCourses } from "@/lib/courses/i18n";
import { getI18n } from "@/i18n/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { t, locale } = await getI18n((await params).locale);
  return pageMetadata({
    title: t("academy.meta.title"),
    description: t("academy.meta.description"),
    path: "/academy",
    keywords: [
      t("academy.meta.keyword.solidityCourse"),
      t("academy.meta.keyword.baseCourse"),
      t("academy.meta.keyword.rustCourse"),
      t("academy.meta.keyword.moveAcademy"),
      t("academy.meta.keyword.certification"),
    ],
    locale,
  });
}

export default async function AcademyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { t, locale } = await getI18n((await params).locale);
  const courses = await localizeCourses(getAcademyCoursesWithPractice(), locale);
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 lg:px-6">
      <div className="border-b border-zinc-200 pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-zinc-500">
          <GraduationCap className="h-4 w-4 text-blue-700" />
          {t("academy.hero.eyebrow")}
        </div>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-950">
          {t("academy.hero.title")}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 max-w-3xl">
          {t("academy.hero.subtitle")}
        </p>
      </div>

      <AcademyTracks courses={courses} />
    </div>
  );
}
