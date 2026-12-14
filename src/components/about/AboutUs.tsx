import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getPublicStats } from "../../services/publicStatsApi";
import { motion } from "framer-motion";
import { AnimatedButton } from "../ui/AnimatedButton";
import { AnimatedImage } from "../ui/AnimatedImage";
import { showAppComingSoon } from "../../utils/appStoreLink";
import { useContentSection } from "../../hooks/useContentSection";
import { useLayoutSection } from "../public/useLayoutSection";
import { toWords } from "../../services/contentPages";
import {
  ContentPageHero,
  buttonLinkProps,
  cssUrl,
} from "../public/contentHelpers";
import { AnimatedWords } from "../public/publicPageHelpers";

// ─── Page styles ─────────────────────────────────────────────────────────────
const FontLoader = () => (
  <style>{`
    :root {
      --green:   #019839;
      --black:   #000000;
      --white:   #FFFFFF;
      --bg:      #EAF4FF;
      --cream:   #FFF9EF;
      --red-light: #FFEFEF;
      --blue-dark: #013282;
    }






    .about-mission-content {
        justify-content: space-between !important;
      }








    * { box-sizing: border-box; }

    body { background: var(--bg); color: var(--black); }

    .bebas { font-family: 'Bebas Kai', sans-serif; font-weight: 400; letter-spacing: 0.02em; }

    .about-page .adcc-btn--arrow:hover .adcc-btn__arrow--enter,
    .about-page .adcc-btn--arrow:focus-visible .adcc-btn__arrow--enter {
      inset-inline-start: calc(var(--adcc-btn-arrow-inset) - var(--adcc-btn-arrow-shift) + 15px);
    }

.about-page .about-stats-grid > div{
    border-left: 3px solid rgb(31, 80, 154) !important;
    padding-left: 16px !important;
    padding-bottom: 20px !important;
    padding-top: 20px !important;}

html[dir='rtl'] .about-page .about-stats-grid > div {
    border-left: none !important;
}

.about-stats-grid
{
margin-bottom: 3rem !important;}


    .journey-card {
      flex: 0 0 480px;
      width: 480px;
      height: 352px;
      border-radius: 12px;
      overflow: visible;
      background: rgba(0, 0, 0, 0.15);
      position: relative;
    }

    .journey-card__image {
      position: absolute;
      width: 418px;
      height: 484px;
      left: 208px;
      top: -107px;
      object-fit: contain;
      transform: none;
      transform-origin: center;
      z-index: 1;
      pointer-events: none;
    }

    /* RTL: the copy (eyebrow/title/button) mirrors to the right edge below,
       so the rider photo needs to mirror to the left — otherwise both land
       on the same side and the title/button overlap the image. The photo
       itself is flipped too: the card is narrower than the photo, so some
       bounding-box overlap with the text column is unavoidable either way
       (the English layout has the same overlap, just reflected) — flipping
       the pixels keeps the rider's empty space next to the text instead of
       the busy side of the photo landing there. */
    html[dir='rtl'] .journey-card__image {
      left: 0;
      right: 208px;
    
    }

@media(min-width:600px){
  html[dir='rtl'] .journey-card__image {
           transform: scaleX(-1);
    }
}

    .value-card {
      background: #777777;
      transition: background 0.25s ease;
    }

    .value-card:hover {
      background: #323232;
    }
      
    .journey-card__eyebrow {
      position: absolute;
      left: 20px;
      top: 22px;
      width: 185px;
      min-height: 23px;
      color: rgba(255, 255, 255, 0.6);
      font-family: 'Bebas Kai', sans-serif;
      font-size: 16px;
      font-weight: 500;
      line-height: 145%;
      display: flex;
      align-items: center;
      z-index: 2;
    }

    .journey-card__title {
      position: absolute;
      left: 20px;
      top: 30px;
      width: 167px;
      color: #fff;
      font-size: 40px;
      line-height: 48px;
      text-transform: capitalize;
      z-index: 2;
    }

    html[dir='rtl'] .journey-card__eyebrow {
      left: auto;
      right: 20px;
      text-align: right;
    }

    html[dir='rtl'] .journey-card__title {
      left: auto;
      right: 20px;
      top: 70px;
      font-size: 32px;
      line-height: 38px;
      text-align: right;
    }

    html[dir='rtl'] .journey-card__button {
      left: auto;
      right: 20px;
    }

    .journey-card__community {
      position: absolute;
      left: 20px;
      top: 214px;
      width: 238.52px;
      height: 41.33px;
      z-index: 3;
    }

    .journey-card__avatar {
      position: absolute;
      top: 0;
      width: 41.33px;
      height: 41.33px;
      border-radius: 50%;
      border: 2px solid #fff;
      background-image: var(--avatar-bg);
      background-size: cover;
      background-position: center;
    }

    .journey-card__avatar:nth-child(1) { left: 0; }
    .journey-card__avatar:nth-child(2) { left: 20.67px; }
    .journey-card__avatar:nth-child(3) { left: 41.33px; }
    .journey-card__avatar:nth-child(4) { left: 62px; }
    .journey-card__avatar:nth-child(5) {
      left: 82.67px;
      background: #FFF9EF;
    }

    .journey-card__community-text {
      position: absolute;
      left: 94.52px;
      top: 10.5px;
      width: 145px;
      color: #000;
      font-family: 'Satoshi', sans-serif;
      font-size: 15px;
      font-weight: 500;
      line-height: 19px;
      white-space: nowrap;
    }

    /* RTL: mirror the avatar stack to the right and the label to the left.
       Match the 20px offset used by the eyebrow/title/button above it —
       250px was left over from before the photo itself was mirrored, and
       now overlaps the photo's new (mirrored) right edge. */
    html[dir='rtl'] .journey-card__community {
      left: auto;
      right: 20px;
    }

    html[dir='rtl'] .journey-card__avatar:nth-child(1) { left: auto; right: 0; }
    html[dir='rtl'] .journey-card__avatar:nth-child(2) { left: auto; right: 20.67px; }
    html[dir='rtl'] .journey-card__avatar:nth-child(3) { left: auto; right: 41.33px; }
    html[dir='rtl'] .journey-card__avatar:nth-child(4) { left: auto; right: 62px; }
    html[dir='rtl'] .journey-card__avatar:nth-child(5) { left: auto; right: 82.67px; }

    html[dir='rtl'] .journey-card__community-text {
      left: auto;
      right: 94.52px;
      text-align: right;
    }

    /* RTL: the mission/vision copy is shorter in Arabic, so don't force
       the 380px min-height — it just stretches space-between into a big gap. */
    html[dir='rtl'] .about-mission-card-stack {
      min-height: 0 !important;
      justify-content: flex-start !important;
      gap: 24px !important;
    }

    /* RTL: mirror the coach card caption to the right edge — Arabic also
       runs visually larger than the Latin fallback at the same font-size,
       so trim it down to keep the label from crowding the photo. */
    html[dir='rtl'] .about-coach-label {
      left: auto !important;
      right: 20px !important;
      text-align: right !important;
      font-size: 20px !important;
    }

    .journey-card__button {
      position: absolute;
      left: 20px;
      top: 275px;
      width: 223px;
      z-index: 3;
    }

    @media (max-width: 1220px) {
      .mission-content {
        flex-wrap: wrap;
      }

      .journey-card {
        flex-basis: min(480px, 100%);
      }
    }

    @media (max-width: 620px) {
      .journey-card {
        width: 100%;
        flex-basis: 100%;
        height: 320px;
      }

      .journey-card__image {
        left: auto;
        right: 0;
        top: 10%;
        width: 50%;
        height: 80%;
        object-fit: contain;
      }

      .journey-card__community { top: 196px; }
      .journey-card__button { top: 261px; }
    }
      

    @media (max-width: 768px) {
      .about-local-nav {
        height: 78px !important;
        padding: 0 18px !important;
      }
      .about-local-nav nav,
      .about-local-nav > div:last-child span {
        display: none !important;
      }
      .about-local-nav .bebas {
        font-size: 22px !important;
      }
      .about-local-nav button {
        padding: 10px 18px !important;
        font-size: 14px !important;
      }
      .about-hero {
        height: 360px !important;
      }
      html[dir='rtl'] .about-hero {
        padding-inline: 18px !important;
      }
      .about-hero-bg {
        background-position: center center !important;
      }
      .about-hero-content {
        left: 18px !important;
        right: 18px !important;
        bottom: 42px !important;
      }
      .about-section {
        padding: 48px 18px !important;
      }
      .about-stats-wrap,
      .about-mission-head,
      .about-values-head,
      .about-footer-main {
        flex-direction: column !important;
        gap: 26px !important;
        align-items: stretch !important;
      }
      .about-values-head .adcc-btn {
        align-self: flex-start !important;
        width: auto !important;
      }
      .about-stats-left,
      .about-stats-right,
      .about-mission-card-stack,
      .about-footer-brand {
        flex: 1 1 auto !important;
        width: 100% !important;
        max-width: 100% !important;
      }
      .about-section-title,
      .about-stats-title,
      .about-mission-title,
      .about-values-title,
      .about-coaches-title {
        font-size: 38px !important;
        line-height: 1.08 !important;
        max-width: 100% !important;
      }
      .about-stats-photo {
        max-width: 100% !important;
        height: 190px !important;
      }
      .about-stats-grid {
        grid-template-columns: 1fr 1fr !important;
        gap: 0 18px !important;
      }
      .about-stat-number {
        font-size: 38px !important;
      }
      .about-stat-label {
        font-size: 15px !important;
      }
      .about-body-text,
      .about-mission-intro {
        max-width: 100% !important;
        font-size: 17px !important;
        line-height: 1.55 !important;
      }
      .about-mission-content {
        flex-direction: column !important;
        gap: 22px !important;
        align-items: stretch !important;
        justify-content: space-between !important;
      }
      .about-mission-card-stack > div {
        padding: 22px 20px !important;
      }
      .journey-card {
        flex: 1 1 auto !important;
        width: 100% !important;
        max-width: 100% !important;
        overflow: hidden !important;
      }
      .journey-card__image {
        left: auto !important;
        right: 0 !important;
        top: 10% !important;
        width: 50% !important;
        height: 80% !important;
        object-fit: contain !important;
      }
      .journey-card__title {
        width: min(178px, 56vw) !important;
        font-size: 34px !important;
        line-height: 39px !important;
      }
      .journey-card__community {
        width: 230px !important;
      }
      .journey-card__community-text {
        color: #000 !important;
        // text-shadow: 0 1px 8px rgba(0,0,0,0.45);
      }
      /* RTL: rider photo on the left, copy aligned to the right edge. */
      html[dir='rtl'] .journey-card__image {
        left: 0 !important;
        right: auto !important;
        transform: scaleX(-1) !important;
      }
      html[dir='rtl'] .journey-card__eyebrow,
      html[dir='rtl'] .journey-card__title,
      html[dir='rtl'] .journey-card__community,
      html[dir='rtl'] .journey-card__button {
        left: auto !important;
        right: 20px !important;
      }
      /* Mobile: values become a swipeable horizontal slider with shorter,
         tighter cards and smaller headings. */
      .about-values-grid {
        display: flex !important;
        grid-template-columns: none !important;
        gap: 14px !important;
        overflow-x: auto !important;
        scroll-snap-type: x mandatory !important;
        -webkit-overflow-scrolling: touch !important;
        scrollbar-width: none !important;
        margin-inline: -18px !important;
        padding-inline: 18px !important;
        scroll-padding-inline: 18px !important;
      }
      .about-values-grid::-webkit-scrollbar {
        display: none !important;
      }
      .about-value-card {
        flex: 0 0 78% !important;
        max-width: 300px !important;
        min-height: 0 !important;
        padding: 18px 18px 20px !important;
        scroll-snap-align: start !important;
      }
      .about-value-card > div:first-child {
        margin-bottom: 14px !important;
        font-size: 15px !important;
      }
      .about-value-card .bebas {
        font-size: 22px !important;
        margin-bottom: 8px !important;
      }
      .about-value-card p {
        font-size: 14px !important;
        line-height: 1.5 !important;
      }
      .about-coaches-grid {
        flex-direction: column !important;
        height: auto !important;
        border-radius: 14px !important;
      }
      .about-coach-card {
        min-height: 260px !important;
        flex: none !important;
      }
      .about-cta {
        height: auto !important;
        min-height: 380px !important;
      }
      .about-cta-title {
        font-size: 48px !important;
      }
      .about-cta-text {
        font-size: 18px !important;
        line-height: 1.45 !important;
      }
      .about-cta-buttons {
        flex-direction: column !important;
        width: min(100%, 260px) !important;
      }
      .about-cta-buttons button {
        justify-content: center !important;
        width: 100% !important;
      }
      .about-newsletter {
        width: 100% !important;
        max-width: 340px !important;
      }
      .about-footer-bottom {
        padding-right: 0 !important;
      }
      .about-footer-top-button {
        position: static !important;
        margin: 18px auto 0 !important;
      }
    }

    @media (max-width: 420px) {
      .about-section {
        padding: 42px 16px !important;
      }
      .about-hero {
        height: 320px !important;
      }
      .about-section-title,
      .about-stats-title,
      .about-mission-title,
      .about-values-title,
      .about-coaches-title {
        font-size: 34px !important;
      }
      .about-stats-grid {
        grid-template-columns: 1fr !important;
      }
      .about-value-card {
        flex-basis: 82% !important;
      }
      .journey-card {
        height: 300px !important;
      }
      .journey-card__image {
        left: auto !important;
        right: -60px !important;
        top: 10% !important;
        width: 60% !important;
        height: 100% !important;
        object-fit: contain !important;
      }
      .journey-card__title {
        font-size: 25px !important;
        line-height: 30px !important;
        width: 45% !important;
      }
      .journey-card__community {
        top: 160px !important;
        left: 18px !important;
      }
      .journey-card__button {
        top: 220px !important;
        left: 18px !important;
        width: 160px !important;
      }

      /* RTL mobile: the rider photo moves to the LEFT (mirrored) and every
         piece of copy aligns cleanly to the right edge — no more 120px
         inset that left the text floating mid-card. */
      html[dir='rtl'] .journey-card__image {
        left: -60px !important;
        right: auto !important;
        transform: scaleX(-1) !important;
      }
      html[dir='rtl'] .journey-card__eyebrow {
        left: auto !important;
        right: 20px !important;
      }
      html[dir='rtl'] .journey-card__title {
        left: auto !important;
        right: 20px !important;
        top: 30px !important;
        width: 52% !important;
        font-size: 22px !important;
        line-height: 28px !important;
      }
      html[dir='rtl'] .journey-card__community {
        left: auto !important;
        right: 20px !important;
      }
      html[dir='rtl'] .journey-card__button {
        left: auto !important;
        right: 20px !important;
        width: 160px !important;
      }
      .about-cta-title {
        font-size: 40px !important;
      }
      .about-newsletter {
        height: auto !important;
        flex-direction: column !important;
      }
      .about-newsletter input {
        min-height: 48px !important;
      }
      .about-newsletter button {
        min-height: 46px !important;
        border-radius: 0 0 8px 8px !important;
      }
    }

    .about-hero{
    padding-inline-start: 86px !important;}

.journey-card__title{
    padding-bottom: 25px !important;
        padding-top: 25px !important;}

.about-coaches-title div{
justify-content: center !important;}
    .public-layout .adcc-btn, button{
    font-weight: 500 !important;}

    /* ─── Large / ultra-wide screens (≥1920px) ───────────────────────────
       Each section's content row only had min-widths / percentage-based
       flex-basis, so on very wide screens they just kept stretching full
       width instead of settling into a normal, centered content column. */
    @media (min-width: 1920px) {
      .about-stats-wrap,
      .about-mission-head,
      .mission-content,
      .about-values-head,
      .about-values-grid,
      .about-coaches-grid {
        max-width: 1200px !important;
        margin-inline: auto !important;
      }
    }
  `}</style>
);

function JourneyCard() {
  const card = useLayoutSection("journey");
  const buttonLabel = card.pick("buttonLabel");

  const avatarBackgrounds = [
    "linear-gradient(135deg, #f7c59f 0%, #7aa7ff 100%)",
    "linear-gradient(135deg, #f58b8b 0%, #ffe08a 100%)",
    "linear-gradient(135deg, #78d0b2 0%, #3567b7 100%)",
    "linear-gradient(135deg, #323232 0%, #b8d7ff 100%)",
  ];

  return (
    <div className="journey-card">
      <motion.img
        src={card.value("riderImage")}
        alt=""
        className="journey-card__image"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{
          duration: 0.8,
          ease: "easeOut",
        }}
        viewport={{ once: true }}
      />

      <p className="journey-card__eyebrow font-satoshi">
        {card.pick("eyebrow")}
      </p>

      <h3
        className="bebas journey-card__title"
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "10px",
        }}
      >
        {card.pick("title")}
      </h3>

      <div
        className="journey-card__community"
        aria-label={card.pick("communityText")}
      >
        {avatarBackgrounds.map((background, index) => (
          <span
            key={index}
            className="journey-card__avatar"
            style={{ "--avatar-bg": background } as React.CSSProperties}
          />
        ))}
        <span className="journey-card__avatar" />
        <span className="journey-card__community-text">
          {card.pick("communityText")}
        </span>
      </div>

      {buttonLabel && (
        <AnimatedButton
          className="journey-card__button"
          {...buttonLinkProps(card.value("buttonLink"))}
          fullWidth
        >
          {buttonLabel}
        </AnimatedButton>
      )}
    </div>
  );
}

// ─── HERO ─────────────────────────────────────────────────────────────────────
function Hero() {
  return <ContentPageHero page="about" classPrefix="about" />;
}

// ─── STATS + INTRO ────────────────────────────────────────────────────────────
function StatsSection() {
  const section = useContentSection("about", "intro");
  const { i18n } = useTranslation();
  const isArabic = i18n.language?.startsWith("ar") ?? false;
  const titleWords = toWords(section.pick("title"));
  const buttonLabel = section.pick("buttonLabel");
  const [activeMembers, setActiveMembers] = useState<number | null>(null);
  const [organizedEvents, setOrganizedEvents] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;

    getPublicStats()
      .then((stats) => {
        if (cancelled) return;
        setActiveMembers(stats.members.active);
        setOrganizedEvents(stats.events.completed);
      })
      .catch((error) => {
        console.error("Failed to load public stats:", error);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // An empty number on the first two stats shows the live counts.
  const liveValues = [
    formatPublicStat(activeMembers, 5000, isArabic),
    formatPublicStat(organizedEvents, 100, isArabic),
  ];
  const stats = section.list("stats").map((item, index) => ({
    val: section.pickItem(item, "value") || liveValues[index] || "",
    label: section.pickItem(item, "label"),
  }));
  if (!section.visible) return null;
  return (
    <section
      className="about-section"
      style={{ background: "#EAF4FF", padding: "80px 86px" }}
    >
      <div
        className="about-stats-wrap"
        style={{ display: "flex", gap: 0, alignItems: "flex-start" }}
      >
        {/* Headline — 65% */}
        <div
          className="about-stats-left"
          style={{ flex: "0 0 60%", paddingInlineEnd: 64 }}
        >
          <h2
            className="bebas about-stats-title overflow-hidden"
            style={{
              fontSize: 50,
              lineHeight: 1.1,
              textTransform: "uppercase",
            }}
          >
            <AnimatedWords words={titleWords} gap={12} />
          </h2>
          <motion.div
            className="about-stats-photo"
            initial={{ opacity: 0, x: -200 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            viewport={{ once: true }}
            style={{
              marginTop: 32,
              borderRadius: 12,
              overflow: "hidden",
              width: "100%",
              maxWidth: "100%",
              height: 320,
              background: "#ddd",
              backgroundImage: cssUrl(section.value("image")),
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
        </div>

        {/* Stats grid + text — 35% */}
        <div className="about-stats-right" style={{ flex: "0 0 35%" }}>
          <div
            className="about-stats-grid"
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "40px 32px",
            }}
          >
            {stats.map((s, i) => (
              <div
                key={i}
                style={{
                  borderLeft: "3px solid #1F509A",
                  paddingLeft: 16,
                  paddingBottom: 36,
                }}
              >
                <div
                  className="font-satoshi about-stat-number"
                  style={{ fontSize: 46, lineHeight: 1, fontWeight: 500 }}
                >
                  {s.val}
                </div>
                <div
                  className="font-satoshi about-stat-label"
                  style={{
                    fontSize: 14,
                    color: "#444",
                    marginTop: 6,
                    lineHeight: 1.4,
                    fontWeight: 500,
                  }}
                >
                  {s.label}
                </div>
              </div>
            ))}
          </div>
          <p
            className="font-satoshi about-body-text"
            style={{
              fontSize: 18,
              lineHeight: 1.6,
              maxWidth: 380,
              marginBottom: 28,
              marginTop: 8,
              color: "rgba(0,0,0,0.8)",
            }}
          >
            {section.pick("body")}
          </p>
          {buttonLabel && (
            <AnimatedButton {...buttonLinkProps(section.value("buttonLink"))}>
              {buttonLabel}
            </AnimatedButton>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * "5K+" / "100+" in English; Arabic spells it out per the approved bilingual
 * copy: "أكثر من 5 آلاف" / "أكثر من 15 ألف" / "أكثر من 100".
 */
function formatPublicStat(value: number | null, fallback: number, isArabic: boolean) {
  const n = value ?? fallback;
  if (n >= 1000) {
    const thousands =
      n >= 10000 ? Math.round(n / 1000) : Number((n / 1000).toFixed(1));
    if (!isArabic) return `${thousands}K+`;
    // Whole numbers 3–10 take the plural "آلاف"; everything else "ألف".
    const unit = Number.isInteger(thousands) && thousands >= 3 && thousands <= 10 ? "آلاف" : "ألف";
    return `أكثر من ${thousands} ${unit}`;
  }
  return isArabic ? `أكثر من ${n}` : `${n}+`;
}

// ─── MISSION / VISION + JOURNEY CARD ─────────────────────────────────────────
function MissionSection() {
  const section = useContentSection("about", "mission");

  if (!section.visible) return null;
  return (
    // <section style={{ background: "#EAF4FF", padding: "0 86px 80px" }}>
    <section
      className="about-section"
      style={{
        backgroundImage: cssUrl(section.value("backgroundImage")),
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        padding: "80px 86px",
      }}
    >
      {/* Headline row */}
      <div
        className="about-mission-head"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 40,
        }}
      >
        <div>
          <h2
            className="bebas about-mission-title"
            style={{
              fontSize: 50,
              lineHeight: 1.2,
              maxWidth: 480,
              textTransform: "capitalize",
            }}
          >
            {section.pick("title")}
          </h2>
        </div>
        <p
          className="about-mission-intro"
          style={{
            maxWidth: 480,
            fontSize: 22,
            fontWeight: 500,
            lineHeight: 1.5,
            color: "rgba(0,0,0,0.8)",
            paddingTop: 8,
          }}
        >
          {section.pick("intro")}
        </p>
      </div>

      <div
        className="mission-content about-mission-content"
        style={{ display: "flex", gap: 60, alignItems: "stretch" }}
      >
        {/* Mission + Vision cards */}
        <motion.div
          className="about-mission-card-stack"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={{
            visible: {
              transition: {
                staggerChildren: 0.14,
              },
            },
          }}
          style={{
            flex: "0 0 600px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 0,
            minHeight: 340,
          }}
        >
          {/* 01. Mission */}
          <motion.div
            variants={{
              hidden: {
                opacity: 0,
                x: "-120%",
              },
              visible: {
                opacity: 1,
                x: "0%",
              },
            }}
            transition={{
              duration: 0.8,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              border: "1px solid rgba(0,0,0,0.22)",
              borderRadius: 18,
              padding: "28px 32px",
            }}
          >
            <div className="bebas" style={{ fontSize: 20, marginBottom: 10 }}>
              {section.pick("missionHeading")}
            </div>

            <p
              style={{
                fontSize: 16,
                color: "rgba(0,0,0,0.6)",
                lineHeight: 1.5,
              }}
            >
              {section.pick("missionText")}
            </p>
          </motion.div>

          {/* 02. Vision */}
          <motion.div
            variants={{
              hidden: {
                opacity: 0,
                x: "-120%",
              },
              visible: {
                opacity: 1,
                x: "0%",
              },
            }}
            transition={{
              duration: 0.8,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              border: "1px solid rgba(0,0,0,0.22)",
              borderRadius: 18,
              padding: "28px 32px",
            }}
          >
            <div className="bebas" style={{ fontSize: 20, marginBottom: 10 }}>
              {section.pick("visionHeading")}
            </div>

            <p
              style={{
                fontSize: 16,
                color: "rgba(0,0,0,0.6)",
                lineHeight: 1.5,
              }}
            >
              {section.pick("visionText")}
            </p>
          </motion.div>
        </motion.div>

        <JourneyCard />
      </div>
    </section>
  );
}

// ─── BLUE BANNER ─────────────────────────────────────────────────────────────
// function BlueBanner() {
//   return (
//     <section style={{
//       background: "linear-gradient(180deg,#025AE8 0%,#013282 100%)",
//       padding: "80px 86px",
//       position: "relative", overflow: "hidden"
//     }}>
//       <div style={{
//         position: "absolute", inset: 0,
//         backgroundImage: "url('https://images.unsplash.com/photo-1541625602330-2277a4c46182?w=1440&q=80')",
//         backgroundSize: "cover", backgroundPosition: "center",
//         opacity: 0.15
//       }} />
//       {/* content placeholder — in reality this section shows a tiled image layout */}
//       <div style={{ position: "relative", zIndex: 2, color: "#fff", textAlign: "center" }}>
//         <p style={{ fontSize: 16, opacity: .7, marginBottom: 8 }}>Our community in action</p>
//         <h2 className="bebas" style={{ fontSize: 48, lineHeight: 1.1 }}>United by the Ride,<br/>Driven by Passion</h2>
//       </div>
//     </section>
//   );
// }

// ─── VALUES ───────────────────────────────────────────────────────────────────
function ValuesSection() {
  const section = useContentSection("about", "values");
  const titleWords = toWords(section.pick("title"));
  const buttonLabel = section.pick("buttonLabel");
  const values = section.list("items").map((item, index) => ({
    num: `//${String(index + 1).padStart(3, "0")}`,
    title: section.pickItem(item, "title"),
    text: section.pickItem(item, "text"),
  }));
  if (!section.visible) return null;
  return (
    <section
      className="about-section"
      style={{ background: "#EAF4FF", padding: "80px 86px" }}
    >
      <div
        className="about-values-head"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          marginBottom: 40,
        }}
      >
        <div>
          <p
            style={{
              fontFamily: "'Bebas Kai',sans-serif",
              fontSize: 15,
              fontWeight: 500,
              marginBottom: 8,
              color: "#000",
            }}
          >
            {section.pick("eyebrow")}
          </p>
          <h2
            className="bebas about-values-title overflow-hidden"
            style={{
              fontSize: 50,
              lineHeight: 1.2,
              maxWidth: 480,
              textTransform: "capitalize",
            }}
          >
            <AnimatedWords words={titleWords} gap={12} />
          </h2>
        </div>
        {buttonLabel && (
          <AnimatedButton {...buttonLinkProps(section.value("buttonLink"))}>
            {buttonLabel}
          </AnimatedButton>
        )}
      </div>
      <motion.div
        className="about-values-grid"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        variants={{
          visible: {
            transition: {
              staggerChildren: 0.12,
            },
          },
        }}
        style={{ display: "flex", gap: 24 }}
      >
        {values.map((v, i) => (
          <motion.div
            key={i}
            className="value-card about-value-card"
            variants={{
              hidden: {
                opacity: 0,
                x: "120%",
              },
              visible: {
                opacity: 1,
                x: "0%",
              },
            }}
            transition={{
              duration: 0.8,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              flex: 1,
              borderRadius: 12,
              padding: "24px 20px 28px",
              minHeight: 240,
              backdropFilter: "blur(15px)",
            }}
          >
            <div
              style={{
                fontFamily: "'Outfit',sans-serif",
                fontSize: 17,
                fontWeight: 500,
                color: "#fff",
                marginBottom: 30,
              }}
            >
              {v.num}
            </div>

            <div
              className="bebas"
              style={{
                fontSize: 28,
                color: "#fff",
                marginBottom: 10,
              }}
            >
              {v.title}
            </div>

            <p
              style={{
                fontFamily: "'Outfit',sans-serif",
                fontSize: 16,
                color: "#fff",
                lineHeight: 1.55,
                opacity: 0.9,
              }}
            >
              {v.text}
            </p>
          </motion.div>
        ))}
      </motion.div>
    </section>
  );
}

// ─── COACHES ─────────────────────────────────────────────────────────────────
function CoachesSection() {
  const section = useContentSection("about", "coaches");
  const titleWords = toWords(section.pick("title"));
  const cards = section.list("cards").map((item) => ({
    label: section.pickItem(item, "label"),
    img: item.image || "",
  }));
  if (!section.visible) return null;
  return (
    <section
      className="about-section about-coaches-section"
      style={{ background: "#EAF4FF", padding: "0 86px 80px" }}
    >
      <h2
        className="bebas about-coaches-title overflow-hidden"
        style={{
          fontSize: 50,
          lineHeight: 1.2,
          textAlign: "center",
          maxWidth: 640,
          margin: "0 auto 30px",
          textTransform: "capitalize",
        }}
      >
        <AnimatedWords words={titleWords} gap={12} />
      </h2>
      <div
        className="about-coaches-grid"
        style={{
          display: "flex",
          borderRadius: 16,
          overflow: "hidden",
          height: 488,
          background: "#fff",
        }}
      >
        {cards.map((c, i) => (
          // <div key={i} className="about-coach-card" style={{ flex: 1, position: "relative", overflow: "hidden" }}>
          <motion.div
            key={i}
            className="about-coach-card adcc-image-group"
            initial={{ opacity: 0, x: 150 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{
              duration: 0.7,
              delay: i * 0.15,
              ease: "easeOut",
            }}
            viewport={{ once: true }}
            style={{
              flex: 1,
              position: "relative",
              overflow: "hidden",
            }}
          >
            <AnimatedImage
              bare
              fill
              src={c.img}
              alt={c.label}
              style={{
                width: "100%",
                height: "100%",
                position: "absolute",
                inset: 0,
                zIndex: 0,
              }}
            />
            <div
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                height: 180,
                background: "linear-gradient(360deg,#000 0%,transparent 100%)",
                zIndex: 1,
                pointerEvents: "none",
              }}
            />
            <motion.div
              className="bebas about-coach-label"
              initial={false}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.45,
                delay: 0.3 + i * 0.15,
              }}
              viewport={{ once: true }}
              style={{
                position: "absolute",
                bottom: 24,
                left: 20,
                color: "#fff",
                fontSize: 26,
                lineHeight: 1,
                letterSpacing: 1,
                fontFamily: "'Bebas Kai',sans-serif",
                zIndex: 5,
                display: "block",
                opacity: 1,
                textShadow: "0 2px 10px rgba(0,0,0,0.55)",
                pointerEvents: "none",
              }}
            >
              {c.label}
            </motion.div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

// ─── CTA BANNER ──────────────────────────────────────────────────────────────
function CTABanner() {
  const { t } = useTranslation();
  const storeButtons = [
    { key: "googlePlay", label: t("public.footer.googlePlay") },
    { key: "appStore", label: t("public.footer.appStore") },
  ];
  return (
    <section
      className="about-cta"
      style={{ position: "relative", overflow: "hidden", height: 502 }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(0,0,0,.25),rgba(0,0,0,.25)), url('/img/Rectangle 34625231.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div
        style={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
          textAlign: "center",
          padding: "0 24px",
        }}
      >
        <h2
          className="bebas about-cta-title"
          style={{
            fontSize: 94,
            color: "#fff",
            lineHeight: 1,
            textTransform: "uppercase",
          }}
        >
          {t("public.footer.ctaTitle")}
        </h2>
        {/* <p style={{ fontSize: 24, color: "#fff", marginTop: 16, marginBottom: 36, opacity: .95 }}> */}
        <p
          className="about-cta-text"
          style={{
            fontFamily: "'Bebas Kai',sans-serif",
            fontSize: 26,
            color: "#fff",
            marginTop: 16,
            marginBottom: 36,
            opacity: 0.95,
          }}
        >
          {t("public.footer.ctaSubtitle")}
        </p>
        <div className="about-cta-buttons" style={{ display: "flex", gap: 20 }}>
          {storeButtons.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={showAppComingSoon}
              style={{
                background: "#fff",
                border: "none",
                borderRadius: 100,
                padding: "14px 32px",
                fontFamily: "'Bebas Kai',sans-serif",
                fontWeight: 600,
                fontSize: 16,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 10,
              }}
            >
              {s.key === "googlePlay" ? "▶" : ""} {s.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── FOOTER ───────────────────────────────────────────────────────────────────
function Footer() {
  const { t } = useTranslation();
  const quickLinks = [
    { key: "aboutUs", label: t("public.nav.aboutUs") },
    { key: "rides", label: t("public.footer.rides") },
    { key: "events", label: t("public.nav.events") },
    { key: "cyclistsCorner", label: t("public.footer.cyclistsCorner") },
    { key: "contactUs", label: t("public.footer.contactUs") },
  ];
  return (
    <footer
      className="about-section"
      style={{ background: "#EAF4FF", padding: "60px 86px 32px" }}
    >
      <div
        className="about-footer-main"
        style={{ display: "flex", gap: 64, marginBottom: 48 }}
      >
        {/* Brand */}
        <div className="about-footer-brand" style={{ flex: "0 0 340px" }}>
          <div style={{ marginBottom: 20 }}>
            <span className="bebas" style={{ fontSize: 26, letterSpacing: 2 }}>
              ABU◉DHABI
              <br />
              CYCLING CLUB
            </span>
          </div>
          <p
            style={{
              fontSize: 17,
              lineHeight: 1.6,
              color: "#000",
              maxWidth: 320,
              marginBottom: 24,
            }}
          >
            {t("public.footer.brandText")}
          </p>
          {/* email subscribe */}
          <div
            className="about-newsletter"
            style={{
              display: "flex",
              background: "#8DDF93",
              borderRadius: 8,
              overflow: "hidden",
              width: 340,
              height: 56,
            }}
          >
            <input
              placeholder={t("public.footer.emailPlaceholder")}
              style={{
                flex: 1,
                border: "none",
                background: "transparent",
                padding: "0 18px",
                fontSize: 16,
                fontFamily: "'Bebas Kai',sans-serif",
                outline: "none",
                color: "#333",
              }}
            />
            <button
              style={{
                background: "#019839",
                color: "#fff",
                border: "none",
                padding: "0 24px",
                fontFamily: "'Bebas Kai',sans-serif",
                fontSize: 16,
                cursor: "pointer",
                borderRadius: "0 8px 8px 0",
              }}
            >
              {t("public.footer.submit")}
            </button>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <div
            className="bebas"
            style={{
              fontSize: 24,
              textTransform: "uppercase",
              marginBottom: 18,
            }}
          >
            {t("public.footer.quickLinks")}
          </div>
          {quickLinks.map((l) => (
            <p key={l.key} style={{ fontSize: 17, marginBottom: 10 }}>
              <a href="#" style={{ color: "#000", textDecoration: "none" }}>
                {l.label}
              </a>
            </p>
          ))}
        </div>

        {/* Contact */}
        <div>
          <div
            className="bebas"
            style={{
              fontSize: 24,
              textTransform: "uppercase",
              marginBottom: 18,
            }}
          >
            {t("public.footer.contactUs")}
          </div>
          {[
            { icon: "📞", text: "+971 2 654 5645" },
            { icon: "💬", text: "144226" },
            { icon: "✉️", text: "info@adcyclingclub.ae" },
            {
              icon: "📍",
              text: t("public.footer.address"),
            },
          ].map((c, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 12,
                marginBottom: 14,
                alignItems: "flex-start",
              }}
            >
              <span style={{ fontSize: 18 }}>{c.icon}</span>
              <span style={{ fontSize: 17, lineHeight: 1.4 }}>{c.text}</span>
            </div>
          ))}
        </div>
      </div>

      <div
        className="about-footer-bottom"
        style={{
          borderTop: "1px solid #D5D5D5",
          paddingTop: 24,
          textAlign: "center",
          position: "relative",
        }}
      >
        <p style={{ fontSize: 17, color: "rgba(0,0,0,0.7)" }}>
          {t("public.footer.copyright")}
        </p>
        {/* scroll-to-top */}
        <button
          className="about-footer-top-button"
          style={{
            position: "absolute",
            right: 0,
            top: 16,
            width: 55,
            height: 55,
            borderRadius: "50%",
            background: "#019839",
            border: "none",
            cursor: "pointer",
            color: "#fff",
            fontSize: 22,
          }}
        >
          ↑
        </button>
      </div>
    </footer>
  );
}

// ─── APP ──────────────────────────────────────────────────────────────────────
export default function AboutUs() {
  return (
    <>
      <FontLoader />
      <div
        className="about-page"
        style={{ minWidth: 320, overflowX: "clip", overflowY: "visible" }}
      >
        <Hero />
        <StatsSection />
        <MissionSection />
        {/* <BlueBanner /> */}
        <ValuesSection />
        <CoachesSection />
      </div>
    </>
  );
}
