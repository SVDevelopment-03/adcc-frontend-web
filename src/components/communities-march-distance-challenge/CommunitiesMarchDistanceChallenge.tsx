import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Activity, CalendarCheck, CalendarDays, Plus, Trophy, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Challenge, getChallengeById } from "../../services/challengesApi";
import { isChallengeClosed } from "../../utils/eventStatus";
import { scrollToAppListing } from "../../utils/appStoreLink";
import { useChallengeTypes } from "../../hooks/useLookups";
import i18n from "../../i18n";
import { AnimatedButton } from "../ui/AnimatedButton";
import { ShareButton } from "../public/ShareButton";
import { FontLoader } from "../communities-abu-dhabi-grand-prix-ride/CommunitiesAbuDhabiGrandPrixRide";
import { currentPageShareUrl, formatShareShortDate, shareLine, type ShareContent } from "../../utils/share";

const STATUS_TAB_KEYS: Record<string, string> = {
  Active: "active",
  Upcoming: "upcoming",
  Completed: "completed",
};

const FALLBACK_CHALLENGE: Challenge = {
  id: "march-distance-challenge",
  title: "March Distance Challenge",
  description:
    "Build consistency throughout March, track every outdoor ride with the DARRAJA app and complete the distance goal before the challenge ends.",
  type: "Distance",
  target: 200,
  unit: "km",
  startDate: "2026-03-01",
  endDate: "2026-03-31",
  participants: 342,
  completions: 0,
  status: "Active",
  rewardBadge: "",
  rewardBadgeName: "ADCC Jersey + Medal",
  featured: true,
  image: "/img/pexels-ander-garcia-1317358711-25016478 1.png",
};

const formatDate = (value: string, dateTbaLabel: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return dateTbaLabel;
  return new Intl.DateTimeFormat(i18n.language, {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
};

function FaqSection({ faqs }: { faqs: string[] }) {
  const { t } = useTranslation();
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  return (
    <section className="w-full px-4 pb-16 pt-14 text-center sm:px-6 md:px-10 lg:px-12 lg:pb-28 xl:px-20 2xl:px-24">
      <h2 className="text-[30px] font-normal uppercase sm:text-[38px] lg:text-[46px]">
        {t("public.tracks.faq.title")}
      </h2>
      <p className="mt-3 text-[15px] text-black/70 sm:text-[16px]">
        {t("public.tracks.faq.subtitle")}
      </p>
      <div className="mx-auto mt-6 grid max-w-[1098px] grid-cols-1 gap-3 sm:mt-10 sm:gap-4 md:grid-cols-2 md:gap-5">
        {faqs.map((faq, index) => (
          <div
            key={index}
            role="button"
            tabIndex={0}
            onClick={() => setOpenIndex(openIndex === index ? null : index)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ")
                setOpenIndex(openIndex === index ? null : index);
            }}
            className="cursor-pointer overflow-hidden rounded-xl border border-[#ccc] px-4 text-start text-[16px] font-medium sm:px-6 sm:text-[20px]"
          >
            <div className="flex min-h-16 items-center justify-between gap-3 py-3 sm:min-h-25 sm:gap-4 sm:py-4">
              <span>{faq}</span>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-black text-[16px] font-normal leading-none transition-transform duration-300 sm:h-7 sm:w-7 sm:text-[18px] ${openIndex === index ? "rotate-45" : ""}`}
              >
                +
              </span>
            </div>
            {openIndex === index && (
              <p className="pb-5 text-[16px] font-normal leading-5 text-black/65 sm:leading-7">
                {t("public.challenges.detail.faq.answer")}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * The challenge's counterpart of the event page's register card: status,
 * target, what to do, and the reward (where the event shows its organiser).
 */
function JoinCard({
  challenge,
  closed,
  reward,
  inRow = false,
}: {
  challenge: Challenge;
  closed: boolean;
  reward: string;
  /** Desktop: full width on its own row, 330px next to the facts from xl up. */
  inRow?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <article
      className={`relative h-[200px] w-full shrink-0 rounded-2xl bg-[#435974] text-white lg:h-[236px] ${
        inRow ? "xl:w-[330px]" : ""
      }`}
    >
      <p className="absolute start-4 top-[14px] flex items-center gap-[6px] text-[12px] font-medium leading-[18px] lg:start-6 lg:top-[19px] lg:text-[14px]">
        <span className="h-[7px] w-[7px] rounded-full bg-white" />
        {closed ? t("common.challengeClosed", "Challenge Closed") : t("public.common.joinChallenge")}
      </p>

      <h3 className="grand-prix-bebas absolute start-4 top-[44px] text-[28px] uppercase leading-tight lg:start-6 lg:top-[56px] lg:text-[36px]">
        {challenge.target} {challenge.unit}
      </h3>
      <p className="absolute start-4 end-4 top-[78px] truncate text-[11px] leading-5 text-white/60 lg:start-6 lg:end-6 lg:top-[96px] lg:text-[12px]">
        {t("public.challenges.detail.trackProgress", {
          target: challenge.target,
          unit: challenge.unit,
        })}
      </p>

      <div className="absolute bottom-[12px] start-4 end-4 h-[60px] border-t border-white/10 lg:bottom-[14px] lg:start-6 lg:end-6 lg:h-[71px]">
        <span className="absolute start-[10px] top-[24px] flex items-center gap-[6px] text-[11px] font-medium leading-5 lg:start-[13px] lg:top-[31px] lg:text-[13px]">
          <span className="h-[7px] w-[7px] rounded-full bg-white" />
          {t("public.challenges.detail.rewardsHeading")}
        </span>
        <div className="absolute end-0 top-[12px] flex h-9 items-center gap-2 lg:h-10 lg:top-[17px]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#019839] lg:h-10 lg:w-10">
            <Trophy className="h-[14px] w-[14px] lg:h-4 lg:w-4" />
          </span>
          <b
            title={reward}
            className={`grand-prix-bebas max-w-[150px] truncate leading-tight sm:max-w-[190px] ${
              reward.length > 12 ? "text-[16px] lg:text-[20px]" : "text-[24px] lg:text-[30px]"
            }`}
          >
            {reward}
          </b>
        </div>
      </div>
    </article>
  );
}

export default function ChallengeDetailPage() {
  const { t, i18n: i18nInstance } = useTranslation();
  // Challenge types are dashboard lookups (with their Arabic labels).
  const { resolveLabel: resolveChallengeType } = useChallengeTypes();
  const { challengeId = "" } = useParams<{ challengeId: string }>();
  const selectedChallengeId = challengeId.trim();
  const [challenge, setChallenge] = useState<Challenge>(FALLBACK_CHALLENGE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    if (!selectedChallengeId) {
      setChallenge(FALLBACK_CHALLENGE);
      setError("");
      return;
    }

    setLoading(true);
    setError("");
    getChallengeById(selectedChallengeId)
      .then((data) => {
        if (!cancelled) setChallenge(data);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Failed to load selected challenge:", err);
        setError(t("public.challenges.detail.loadError"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedChallengeId, t]);

  const reward =
    challenge.rewardBadgeName ||
    challenge.rewardBadge ||
    t("public.challenges.detail.completionBadgeFallback");
  const steps = useMemo(
    () => [
      t("public.challenges.detail.steps.register", {
        date: formatDate(challenge.endDate, t("public.common.dateTBA")),
      }),
      t("public.challenges.detail.steps.trackRides"),
      t("public.challenges.detail.steps.complete", {
        target: challenge.target,
        unit: challenge.unit,
      }),
      t("public.challenges.detail.steps.eligibleActivities", {
        type: challenge.type.toLowerCase(),
      }),
    ],
    [challenge, t],
  );
  const faqs = useMemo(
    () => [
      t("public.challenges.detail.faq.questions.join", {
        title: challenge.title,
      }),
      t("public.challenges.detail.faq.questions.target", {
        target: challenge.target,
        unit: challenge.unit,
      }),
      t("public.challenges.detail.faq.questions.end", {
        title: challenge.title,
      }),
      t("public.challenges.detail.faq.questions.activities", {
        type: challenge.type.toLowerCase(),
      }),
      t("public.challenges.detail.faq.questions.trackProgress"),
      t("public.challenges.detail.faq.questions.reward", {
        title: challenge.title,
      }),
    ],
    [challenge, t],
  );
  // Same share format as events: challenge image, bold title, dates, target, link.
  const shareContent = useMemo<ShareContent>(() => {
    const lang = i18nInstance.language?.startsWith("ar") ? "ar" : "en";
    const start = formatShareShortDate(challenge.startDate, lang);
    const end = formatShareShortDate(challenge.endDate, lang);
    return {
      title: challenge.title,
      url: currentPageShareUrl(),
      imageUrl: (challenge.image || FALLBACK_CHALLENGE.image || "").replace(/^['"]+|['"]+$/g, ""),
      details: [
        shareLine(t("public.share.labels.dates"), start && end ? `${start} – ${end}` : start || end),
        shareLine(t("public.share.labels.target"), challenge.target ? `${challenge.target} ${challenge.unit || ""}`.trim() : ""),
      ],
      linkLabel: t("public.share.kinds.challenge.detailsLink"),
    };
  }, [challenge, t, i18nInstance.language]);
  const statusLabel = STATUS_TAB_KEYS[challenge.status]
    ? t(`public.challenges.tabs.${STATUS_TAB_KEYS[challenge.status]}`)
    : challenge.status;

  if (loading)
    return (
      <div className="grand-prix-page">
        <FontLoader />
        <section className="grand-prix-section grand-prix-shell py-24 text-center">
          <p className="text-[22px] font-medium text-black/70">
            {t("public.challenges.detail.loading")}
          </p>
        </section>
      </div>
    );
  if (error)
    return (
      <div className="grand-prix-page">
        <FontLoader />
        <section className="grand-prix-section grand-prix-shell py-24 text-center">
          <h1 className="grand-prix-bebas text-[50px] uppercase leading-[60px]">
            {t("public.challenges.detail.errorHeading")}
          </h1>
          <p className="mt-4 text-[20px] font-medium text-black/70">{error}</p>
        </section>
      </div>
    );

  const heroImage = (challenge.image || FALLBACK_CHALLENGE.image).replace(
    /^['"]+|['"]+$/g,
    "",
  );
  const closed = isChallengeClosed(challenge);
  const dateTba = t("public.common.dateTBA");
  const activityLabel = challenge.type
    ? resolveChallengeType(challenge.type) || challenge.type
    : "";
  const heroTags = Array.from(new Set([statusLabel, activityLabel].filter(Boolean)));
  // Same fact cards as the event page: icon on top, value and label at the bottom.
  const stats: { icon: LucideIcon; title: string; label: string }[] = [
    { icon: CalendarDays, title: formatDate(challenge.startDate, dateTba), label: t("public.challenges.detail.stats.starts") },
    { icon: CalendarCheck, title: formatDate(challenge.endDate, dateTba), label: t("public.challenges.detail.stats.ends") },
    { icon: Users, title: String(challenge.participants ?? 0), label: t("public.challenges.detail.stats.participants") },
    ...(activityLabel ? [{ icon: Activity, title: activityLabel, label: t("public.challenges.detail.stats.activity") }] : []),
    { icon: Trophy, title: reward, label: t("public.challenges.detail.stats.prize") },
  ];

  return (
    <div className="grand-prix-page">
      <FontLoader />
      <style>{`.challenge-guide-section { background-image: url('/img/image 3518.png'); background-size: cover; background-position: center; background-repeat: no-repeat; }`}</style>
      {/* Hero: same as the event page */}
      <section
        className="grand-prix-hero public-hero-bleed relative w-full overflow-hidden"
        style={{ height: "100vh", minHeight: 480 }}
      >
        <img
          src={heroImage}
          alt={challenge.title}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-black/40" />
        <div className="public-hero-content-pos">
          <div className="mb-2 flex flex-wrap gap-1.5 sm:mb-3 sm:gap-2">
            {heroTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-white/30 px-3 py-1 text-[12px] font-medium leading-[1.4] text-white backdrop-blur sm:px-5 sm:py-2 sm:text-[16px] sm:leading-normal"
              >
                {tag}
              </span>
            ))}
          </div>
          <h1 className="grand-prix-bebas grand-prix-hero-title text-[34px] uppercase leading-tight text-white sm:text-[44px] lg:text-[52px]">
            {challenge.title}
          </h1>
        </div>
      </section>

      {/* About: same as the event page */}
      <section className="grand-prix-section px-4 pt-14 max-md:pt-10 max-sm:pt-8 text-center">
        <h2 className="grand-prix-bebas text-[28px] uppercase leading-tight sm:text-[38px] md:text-[48px] lg:text-[60px]">
          {t("public.challenges.detail.aboutHeading")}
        </h2>
        <p className="mx-auto mt-4 max-w-[min(1200px,100%)] text-[14px] font-normal leading-relaxed text-black sm:text-[17px] md:text-[20px] lg:text-[24px]">
          {challenge.description}
        </p>
        {/* No joining or sharing once the challenge is over */}
        {!closed && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <AnimatedButton onClick={scrollToAppListing}>
              {t("public.challenges.detail.joinButton")}
            </AnimatedButton>
            <ShareButton content={shareContent} kind="challenge" variant="pill" />
          </div>
        )}
      </section>

      {/* Stats strip: same layout as the event page (join card + fact cards) */}
      <section className="grand-prix-section mt-10 mb-20 px-4 lg:mt-[60px] lg:px-0">
        {/* Mobile (< lg): join card stacked on top of a 2-column stats grid */}
        <div className="mx-auto w-full max-w-[600px] rounded-2xl bg-[#A2BFDB] p-3 lg:hidden">
          <div className="flex flex-col gap-3">
            <JoinCard challenge={challenge} closed={closed} reward={reward} />
            {/* An odd last card spans both columns so the grid has no hole. */}
            <div className="grid grid-cols-2 gap-3 [&>*:last-child:nth-child(odd)]:col-span-2">
              {stats.map(({ icon: Icon, title, label }) => (
                <article
                  key={label}
                  className="relative overflow-hidden break-words rounded-[14px] bg-[#435974] p-3.5 text-white sm:p-4"
                >
                  <span className="flex h-[32px] w-[32px] items-center justify-center rounded-full bg-white text-[#019839] sm:h-[38px] sm:w-[38px]">
                    <Icon className="h-[16px] w-[16px] sm:h-[19px] sm:w-[19px]" />
                  </span>
                  <h3 className="grand-prix-bebas mt-3 text-[16px] uppercase leading-tight sm:mt-5 sm:text-[20px]">
                    {title}
                  </h3>
                  <p className="mt-0.5 text-[12px] leading-4 text-white/60 sm:text-[13px]">
                    {label}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>

        {/* Desktop (lg+): join card beside the fact cards on wide screens,
            on its own row above them on smaller laptops. */}
        <div className="mx-auto hidden w-full max-w-[1192px] rounded-2xl bg-[#A2BFDB] p-3 lg:block">
          <div className="flex flex-col gap-3 xl:flex-row">
            <JoinCard challenge={challenge} closed={closed} reward={reward} inRow />
            <div
              className="grid min-w-0 flex-1 gap-3"
              style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}
            >
              {stats.map(({ icon: Icon, title, label }) => (
                <article
                  key={label}
                  className="flex h-[236px] min-w-0 flex-col overflow-hidden rounded-[10px] bg-[#435974] p-4 text-white xl:p-5"
                >
                  <span className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-full bg-white text-[#019839]">
                    <Icon className="h-[25px] w-[25px]" />
                  </span>
                  <h3
                    title={title}
                    className={`grand-prix-bebas mt-auto line-clamp-3 break-words uppercase leading-tight ${
                      title.length > 12 ? "text-[19px]" : "text-[24px]"
                    }`}
                  >
                    {title}
                  </h3>
                  <p className="mt-1 text-[16px] leading-5 text-white/60">{label}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Guide section */}
      <section className="challenge-guide-section px-4 py-14 sm:px-6 sm:py-16 md:px-10 lg:py-20 min-[1920px]:px-0">
        <div className="mx-auto max-w-300">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <h2 className="grand-prix-bebas max-w-[487px] text-center text-[22px] uppercase leading-tight sm:text-[30px] md:text-start lg:text-[46px]">
              {t("public.challenges.detail.guideHeading")}
            </h2>
            <AnimatedButton
              onClick={scrollToAppListing}
              className="h-fit self-center md:self-auto"
            >
              {t("public.challenges.detail.joinButton")}
            </AnimatedButton>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:mt-14 lg:grid-cols-[554px_1fr_1fr]">
            <img
              src={challenge.image || FALLBACK_CHALLENGE.image}
              alt={challenge.title}
              className="h-[220px] w-full rounded-xl object-cover sm:h-[340px] lg:h-[420px]"
            />
            <div className="grid gap-4 sm:gap-5">
              {steps.slice(0, 2).map((step, index) => (
                <div
                  key={step}
                  className="font-satoshi rounded-xl bg-black/20 p-5 text-white backdrop-blur sm:p-8"
                >
                  <p className="text-xs sm:text-sm">//00{index + 1}</p>
                  <h3 className="mt-4 text-[14px] font-normal leading-snug sm:mt-8 sm:text-[18px] lg:text-[22px]">
                    {step}
                  </h3>
                </div>
              ))}
            </div>
            <div className="grid gap-4 sm:gap-5">
              {steps.slice(2).map((step, index) => (
                <div
                  key={step}
                  className="font-satoshi rounded-xl bg-black/20 p-5 text-white backdrop-blur sm:p-8"
                >
                  <p className="text-xs sm:text-sm">//00{index + 3}</p>
                  <h3 className="mt-4 text-[14px] font-normal leading-snug sm:mt-8 sm:text-[18px] lg:text-[22px]">
                    {step}
                  </h3>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      {/* <FaqSection faqs={faqs} /> */}
    </div>
  );
}
