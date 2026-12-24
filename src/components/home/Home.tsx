import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { AnimatedButton } from "../ui/AnimatedButton";
import { AnimatedImage } from "../ui/AnimatedImage";
import { useTranslation } from "react-i18next";
import { useLocale } from "../../contexts/LocaleContext";
import { subscribeToNewsletter } from "../../services/newsletterApi";
import {
  HOME_STORE_FALLBACK_IMAGE,
  HOME_STORE_PRODUCTS,
} from "../../data/homeStoreProducts";
import { AppStoreButton } from "../public/AppStoreButton";
import { showAppComingSoon } from "../../utils/appStoreLink";
import { Bike, CalendarDays, MapPin, Users, UserRound } from "lucide-react";
import { getPublicFeedPosts, FeedPost } from "../../services/feedPostsApi";
import { getPartners } from "../../services/partnersApi";
import { useHomeBanner } from "./useHomeBanner";
import { openHomeLink, useHomeSection } from "./useHomeSection";
import { UpcomingEventPopup } from "./UpcomingEventPopup";

// Visual style of each ticker position; the text comes from the "stats" home
// section and the styles repeat when there are more than four items.
const TICKER_STYLES = [
  {
    Icon: Users,
    iconClass: "home-ticker-icon--members",
    textClass: "home-ticker-text--members",
    bg: "#D9E7F9",
    dark: false,
  },
  {
    Icon: MapPin,
    iconClass: "home-ticker-icon--md",
    textClass: "home-ticker-text--stat",
    bg: "#435974",
    dark: true,
  },
  {
    Icon: CalendarDays,
    iconClass: "home-ticker-icon--md",
    textClass: "home-ticker-text--stat",
    bg: "#D9E7F9",
    dark: false,
  },
  {
    Icon: Bike,
    iconClass: "home-ticker-icon--lg",
    textClass: "home-ticker-text--stat",
    bg: "#435974",
    dark: true,
  },
];
const CSS = `
  @keyframes ticker-group-left {
    0%   { transform: translateX(0); }
    100% { transform: translateX(-50%); }
  }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(24px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes cardRiseUp {
    from { opacity: 0; transform: translateY(64px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes appImageBloom {
    from {
      opacity: 0;
      transform: scale(0.78);
      filter: blur(10px);
    }
    to {
      opacity: 1;
      transform: scale(1);
      filter: blur(0);
    }
  }
  @keyframes imageExpand {
    from {
      opacity: 0;
      filter: blur(8px);
    }

    to {
      opacity: 1;
      filter: blur(0);
    }
  }
  @keyframes aboutLeftFadeIn {
    from {
      opacity: 0;
      transform: scale(0.9);
      filter: blur(8px);
    }
    to {
      opacity: 1;
      transform: scale(1);
      filter: blur(0);
    }
  }
  @keyframes aboutRightSlideIn {
    from {
      opacity: 0;
      transform: translateX(120px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }
  * { box-sizing: border-box; margin: 0; }
  body { background: #EAF4FF; }
  .home-page {
    width: 100%;
    max-width: 100vw;
    overflow-x: hidden;
  }
  .home-page > header,
  .home-page > section,
  .home-page > footer {
    max-width: 100%;
  }

.app-phone-stage img{
    left: -150px !important;
    top: 50px;}
  [dir="rtl"] .app-phone-stage img {
    left: auto !important;
    right: -150px !important;
  }




  
  .home-hero {
    position: relative;
    width: 100%;
    height: 100vh;
    min-height: 480px;
    max-height: none;
    overflow: hidden;
    flex-shrink: 0;
    padding-inline-start:86px;
  }
  .home-hero-bg {
    position: absolute;
    inset: 0;
    background-image: url('/img/DSC04620.jpg 1.png');
    background-size: cover;
    background-position: center 28%;
    background-repeat: no-repeat;
  }
  /* Carousel / video banner. Separate from .home-hero-bg on purpose: the
     mobile breakpoints force .home-hero-bg to a fixed mobile image. */
  .home-hero-media {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  .home-hero-slide {
    position: absolute;
    inset: 0;
    background-size: cover;
    background-position: center 28%;
    background-repeat: no-repeat;
    opacity: 0;
    transition: opacity 1s ease-in-out;
  }
  .home-hero-slide.is-active {
    opacity: 1;
  }
  .home-hero-video {
    object-fit: cover;
    object-position: center 28%;
    display: block;
  }
  .home-hero-dots {
    position: absolute;
    left: 50%;
    bottom: 28px;
    transform: translateX(-50%);
    display: flex;
    gap: 10px;
    z-index: 3;
  }
  .home-hero-dot {
    width: 10px;
    height: 10px;
    padding: 0;
    border-radius: 999px;
    border: 1.5px solid #fff;
    background: rgba(255, 255, 255, 0.35);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.35);
    cursor: pointer;
    transition: width 0.3s ease, background-color 0.3s ease;
  }
  .home-hero-dot.is-active {
    width: 28px;
    background: #fff;
  }
  .home-hero-dot:focus-visible {
    outline: 2px solid #fff;
    outline-offset: 3px;
  }
  @media (prefers-reduced-motion: reduce) {
    .home-hero-slide { transition: none; }
  }
  .home-hero-content {
    position: absolute;
    inset-inline-start: 88px;
    top: clamp(96px, 24.9%, 201px);
    width: min(627px, calc(100% - 48px));
    max-width: 627px;
    z-index: 2;
  }
  .home-hero-title {
    font-family: 'Bebas Kai', sans-serif;
    font-weight: 400;
    font-size: clamp(40px, 5vw, 72px);
    line-height: 100.7%;
    color: #000000;
    text-transform: uppercase;
    margin: 0 0 28px;
    width: 100%;
    max-width: 627px;
  }
  .home-hero-title-line {
    display: block;
    overflow: hidden;
  }
  .home-hero-actions {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
  }
  .home-hero-download-btn {
    --adcc-btn-color: #FFF9EF;
    --adcc-btn-font-size: 18px;
    --adcc-btn-min-height: 49px;
    font-family: 'Satoshi', sans-serif !important;
    font-weight: 700 !important;
    font-size: 18px !important;
    line-height: 125% !important;
    color: #FFF9EF !important;
    text-align: center;
  }
  .home-hero-download-btn .adcc-btn__label {
    font-family: 'Satoshi', sans-serif !important;
    font-weight: 700 !important;
    font-size: 18px !important;
    line-height: 125% !important;
    text-align: center;
    color: #FFF9EF !important;
  }
  .home-hero-download-btn svg path {
    stroke: #FFF9EF;
  }
.font-satoshi
{
font-family: var(--font-satoshi) !important;}



  .hero-explore-btn {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    isolation: isolate;
    min-height: 44px;
    padding: 0 22px;
    border: 2px solid #019839;
    border-radius: 30px;
    background: transparent;
    color: #019839;
    cursor: pointer;
    font-family: 'Satoshi', sans-serif;
    font-weight: 700;
    font-size: 18px;
    line-height: 125%;
    outline: none;
    transition: color 0.3s ease;
    white-space: nowrap;
  }
  .hero-explore-btn:hover,
  .hero-explore-btn:focus-visible {
    color: #fff;
  }
  .hero-explore-btn-inner {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .hero-explore-btn-inner::before {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: 200%;
    padding-top: 200%;
    border-radius: 50%;
    background: #019839;
    transform: translate(-50%, -50%) scale(0);
    transition: transform 0.8s ease;
    z-index: -1;
  }
  .hero-explore-btn:hover .hero-explore-btn-inner::before,
  .hero-explore-btn:focus-visible .hero-explore-btn-inner::before {
    transform: translate(-50%, -50%) scale(1);
  }
  .hero-explore-btn-icon {
    flex-shrink: 0;
    transition: filter 0.3s ease;
  }
  .hero-explore-btn:hover .hero-explore-btn-icon,
  .hero-explore-btn:focus-visible .hero-explore-btn-icon {
    filter: brightness(0) invert(1);
  }

  .home-ticker {
    width: 100%;
    height: 100px;
    overflow: hidden;
    position: relative;
  }
  .home-ticker-track {
    display: flex;
    align-items: stretch;
    width: max-content;
    animation: ticker-group-left 28s linear infinite;
  }
  .home-ticker-track:hover {
    animation-play-state: paused;
  }
  .home-ticker-item {
    flex: 0 0 418px;
    width: 418px;
    height: 100px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 14px;
    flex-shrink: 0;
  }
  .home-ticker-icon {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .home-ticker-icon--members {
    width: 28.34px;
    height: 24.04px;
  }
  .home-ticker-icon--md {
    width: 32px;
    height: 32px;
  }
  .home-ticker-icon--lg {
    width: 40.36px;
    height: 40.36px;
  }
  .home-ticker-text {
    font-family: 'Bebas Kai', sans-serif;
    font-style: normal;
    font-weight: 400;
    line-height: 90.7%;
    text-align: center;
    text-transform: uppercase;
    white-space: nowrap;
  }
  .home-ticker-text--members {
    font-size: 26.1574px;
    color: #000000;
  }
  .home-ticker-text--stat {
    font-size: 29.6901px;
  }
  /* Arabic falls back to a regular sans-serif (Bebas Kai has no Arabic glyphs),
     which renders noticeably larger/heavier than the condensed Latin caps at
     the same font-size, so the ticker text overflows/crowds — scale it down. */
  html[dir='rtl'] .home-ticker-text--members {
    font-size: 20px;
  }
  html[dir='rtl'] .home-ticker-text--stat {
    font-size: 22px;
  }
  .home-ticker-text--light {
    color: #000000;
  }
  .home-ticker-text--dark {
    color: #ffffff;
  }

  .hover-green:hover { color: #019839 !important; }
  .home-page .adcc-btn--arrow:hover .adcc-btn__arrow--enter,
  .home-page .adcc-btn--arrow:focus-visible .adcc-btn__arrow--enter {
    inset-inline-start: calc(var(--adcc-btn-arrow-inset) - var(--adcc-btn-arrow-shift) + 15px);
  }
  .card-hover { transition: transform 0.25s, box-shadow 0.25s; }
  .card-hover:hover { transform: translateY(-6px); box-shadow: 0 12px 32px rgba(0,0,0,0.15) !important; }
  .store-card { transition: transform 0.2s; }
  .store-card:hover { transform: none; }
  .store-rail {
    display: flex;
    gap: 20px;
    justify-content: center;
    max-width: 1268px;
    margin: 0 auto;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    padding-bottom: 8px;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
    scroll-snap-type: x proximity;
  }
  .store-rail::-webkit-scrollbar {
    display: none;
  }
  .store-featured-card {
    flex: 0 0 624px;
    width: 624px;
    height: 583px;
    min-width: 624px;
    min-height: 583px;
    border-radius: 20px;
    background: linear-gradient(135deg, #CCDADD, #B0C4C7, #BDCED1, #99ADB0, #D7E2E3);
    position: relative;
    overflow: hidden;
    cursor: pointer;
    scroll-snap-align: start;
  }
  .store-featured-icon {
    position: absolute;
    inset-inline-start: 53px;
    top: 51px;
    width: 40px;
    height: 40px;
    background: #435974;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2;
  }
  .store-featured-icon img {
    width: 17.42px;
    height: 15.68px;
    object-fit: contain;
  }
  .store-featured-type {
    position: absolute;
    inset-inline-start: 105px;
    top: 64px;
    width: 162px;
    font-family: 'Outfit', sans-serif;
    font-weight: 400;
    font-size: 14.02px;
    line-height: 100.7%;
    text-transform: uppercase;
    color: #000;
    z-index: 2;
  }
  .store-featured-action {
    position: absolute;
    inset-inline-end: 40px;
    top: 57px;
    width: 106px;
    font-family: 'Outfit', sans-serif;
    font-weight: 400;
    font-size: 20px;
    line-height: 28px;
    color: #000;
    text-align: end;
    z-index: 2;
    padding-bottom: 4px;
  }
  .store-featured-action::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    width: 0;
    height: 4px;
    background: #019839;
    transition: width 0.35s ease;
  }
  .store-featured-card:hover .store-featured-action::after {
    width: 100%;
  }
  .store-featured-title {
    position: absolute;
    inset-inline-start: 62px;
    top: 211px;
    width: 197px;
    font-family: 'Outfit', sans-serif;
    font-weight: 700;
    font-size: 31.1053px;
    line-height: 39px;
    color: #000;
    z-index: 2;
  }
  .store-featured-sub {
    position: absolute;
    inset-inline-start: 62px;
    top: 344px;
    width: 222px;
    font-family: 'Outfit', sans-serif;
    font-weight: 400;
    font-size: 14.5177px;
    line-height: 18px;
    color: #000;
    z-index: 2;
  }
  .store-featured-price {
    position: absolute;
    inset-inline-start: 62px;
    top: 502px;
    font-family: 'Bebas Kai', sans-serif;
    font-weight: 400;
    font-size: 42px;
    line-height: 100.7%;
    text-transform: uppercase;
    color: #435974;
    z-index: 2;
  }
  .store-featured-product-media {
    position: absolute;
    inset-inline-end: 38px;
    top: 96px;
    width: 338px;
    height: 390px;
    border-radius: 18px;
    overflow: hidden;
    z-index: 1;
  }
  .store-featured-product {
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: center bottom;
    display: block;
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }
  @media (any-hover: hover) {
    .store-featured-card:hover .store-featured-product {
      transform: scale(1.08);
    }
  }
  .store-featured-card.is-marketplace .store-featured-icon {
    top: 53px;
  }
  .store-featured-card.is-marketplace .store-featured-type {
    top: 66px;
    width: 186px;
  }
  .store-featured-card.is-marketplace .store-featured-action {
    inset-inline-end: 40px;
    top: 59px;
    width: 202px;
  }
  .store-featured-card.is-marketplace .store-featured-title {
    inset-inline-start: 50%;
    top: 142px;
    width: 316px;
    transform: translateX(-50%);
    text-align: center;
  }
  .store-featured-card.is-marketplace .store-featured-sub {
    inset-inline-start: 50%;
    top: 190px;
    width: 215px;
    transform: translateX(-50%);
    text-align: center;
  }
  .store-featured-card.is-marketplace .store-featured-price {
    inset-inline-start: 53px;
    top: 505px;
  }
  .store-featured-card.is-marketplace .store-featured-product-media {
    inset-inline: 32px 33px;
    top: 223px;
    width: calc(100% - 65px);
    height: 282px;
    border-radius: 0;
  }
  .store-carousel-controls {
    position: absolute;
    inset-inline-end: 38px;
    bottom: 38px;
    display: flex;
    gap: 12px;
    z-index: 3;
  }
  .store-carousel-button {
    width: 36px;
    height: 36px;
    border: 1.5px solid #000;
    border-radius: 50%;
    background: transparent;
    color: #000;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    line-height: 1;
    transition: background 0.2s, color 0.2s;
  }
  .store-carousel-button:hover {
    background: #019839;
    color: #fff;
    border-color: #019839;
  }
  .store-compact-card {
    flex: 0 0 320px;
    width: 320px;
    border-radius: 20px;
    position: relative;
    overflow: hidden;
    cursor: pointer;
    box-shadow: 0 2px 16px rgba(0,0,0,0.08);
  }
  .home-qr-box img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }
  .app-feature:hover .feature-icon { transform: scale(1.1); }
  .feature-icon { transition: transform 0.2s; }
  .fade-in { animation: fadeUp 0.6s ease both; }
  .app-phone-mockup {
    opacity: 0;
    transform: scale(0.78);
    transform-origin: center;
    will-change: transform, opacity, filter;
  }
  .app-phone-stage.is-visible .app-phone-mockup {
    animation: appImageBloom 1.25s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }

  .journey-section {
    background: #EAF4FF;
    overflow: hidden;
    padding-block-start: 90px;
    padding-inline: 86px 0;
  }
  .journey-inner {
    display: flex;
    gap: 43px;
  }
  .journey-copy {
    // min-height: 376px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    flex-shrink: 0;
    position: relative;
    min-width:411px;
    text-align: start;
    // padding-right:40px
  }
  .journey-title {
    font-family: 'Bebas Kai', sans-serif;
    font-style: normal;
    font-weight: 400;
    font-size: 72px;
    line-height: 100.7%;
    text-transform: uppercase;
    color: #000000;
    margin: 0;
    max-width: 411px;
  }
  .journey-title-line {
    display: block;
    overflow: hidden;
  }
  /* Rider sits in normal flow under the title, pinned to the bottom of the
     column, so it is never clipped and never overlaps the title. It still
     bleeds off the left edge via the -86px offset (section padding). */
  .journey-rider {
    --journey-rider-width: clamp(320px, 30vw, 450px);
    overflow: hidden;
    position: relative;
    margin-top: auto;
    padding-top: 24px;
    inset-inline-start: -86px;
    width: var(--journey-rider-width);
    /* The -86px bleed is visual only; give that width back so a larger rider
       doesn't widen the column and push the cards right. */
    margin-inline-end: -86px;
    /* The rider sits flush on the section's bottom edge. This assumes the
       uploaded (CMS) rider PNG is cropped tight to the tyres; an image with
       empty space under the wheels will float by that amount. */
  }
  .journey-rider img {
    width: 100%;
    height: auto;
    display: block;
  }
  .journey-content {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0px;
    margin-bottom: 48px;
  }
  .journey-text {
    font-family: 'Outfit', sans-serif !important;
    font-style: normal;
    font-weight: 400;
    font-size: 18px;
    line-height: 26px;
    color: #000000;
    margin: 0 0 23px;
    max-width: 684px;
    text-align: start;
    text-transform: none;
  }
  .journey-button {
    min-width: 0;
    width: auto;
    justify-content: center;
    --adcc-btn-color: #FFF9EF;
    font-family: 'Satoshi', sans-serif !important;
    font-weight: 700 !important;
    font-size: 18px !important;
    line-height: 125% !important;
    color: #FFF9EF !important;
  }
  .journey-button .adcc-btn__label {
    font-family: 'Satoshi', sans-serif !important;
    font-weight: 700 !important;
    font-size: 18px !important;
    line-height: 125% !important;
    text-align: center;
    color: #FFF9EF !important;
  }
  // .journey-button-icon {
  //   width: 28px;
  //   height: 28px;
  //   background: rgba(255,255,255,0.25);
  //   border-radius: 50%;
  //   display: flex;
  //   align-items: center;
  //   justify-content: center;
  //   flex-shrink: 0;
  // }
  .home-community-section {
    background: #C3D5E7;
    padding: 80px 86px;
    text-align: center;
  }

  .home-partners-section {
    background: transparent;
    padding: 48px 86px 52px;
    text-align: center;
    overflow: hidden;
  }
  .home-partners-title {
    font-family: 'Bebas Kai', sans-serif;
    font-weight: 400;
    font-size: 64px;
    line-height: 100.7%;
    text-transform: uppercase;
    color: #000000;
    margin: 0 0 20px;
  }
  .home-partners-subtitle {
    font-family: 'Outfit', sans-serif;
    font-weight: 400;
    font-size: 18px;
    line-height: 26px;
    color: rgba(0, 0, 0, 0.65);
    max-width: 620px;
    margin: 0 auto 56px;
  }
  .home-partners-marquee {
    position: relative;
    width: 100vw;
    max-width: 100vw;
    margin-left: calc(50% - 50vw);
    margin-right: calc(50% - 50vw);
    overflow: hidden;
    direction: ltr;
  }
  .home-partners-marquee::before,
  .home-partners-marquee::after {
    content: '';
    position: absolute;
    top: 0;
    bottom: 0;
    width: 140px;
    z-index: 2;
    pointer-events: none;
  }
  .home-partners-marquee::before {
    left: 0;
    background: linear-gradient(to right, #EAF4FF 0%, rgba(234, 244, 255, 0) 100%);
  }
  .home-partners-marquee::after {
    right: 0;
    background: linear-gradient(to left, #EAF4FF 0%, rgba(234, 244, 255, 0) 100%);
  }
  .home-partners-track {
    display: flex;
    align-items: center;
    gap: 24px;
    width: max-content;
    direction: ltr;
    animation: ticker-group-left 130s linear infinite;
  }
  .home-partners-marquee:hover .home-partners-track {
    animation-play-state: paused;
  }
  .home-partner-card {
    flex: 0 0 250px;
    width: 250px;
    height: 120px;
    background: transparent;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0px 20px;
    overflow: hidden;
  }
  .home-partner-card img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
    display: block;
  }
  .home-partner-fallback {
    font-family: 'Outfit', sans-serif;
    font-weight: 600;
    font-size: 13px;
    line-height: 1.3;
    color: #435974;
    text-align: center;
  }
  @media (prefers-reduced-motion: reduce) {
    .home-partners-track {
      animation: none;
      flex-wrap: wrap;
      justify-content: center;
      width: 100%;
    }
  }
  @media (max-width: 1024px) {
    .home-partners-section {
      padding: 64px 32px 72px;
    }
    .home-partners-title {
      font-size: clamp(40px, 8vw, 52px);
    }
    .home-partners-track {
      gap: 16px;
      animation-duration: 100s;
    }
    .home-partner-card {
      flex-basis: 150px;
      width: 150px;
      height: 84px;
    }
    .home-partners-marquee::before,
    .home-partners-marquee::after {
      width: 72px;
    }
section.home-hero{
        height: 70vh !important;}
.home-page .home-community-section{
    padding-block: 60px 90px !important;}

  }
  @media (max-width: 640px) {
    .home-partners-section {
      padding: 20px 18px 20px;
    }
.home-page #platform.home-platform-section{
        padding-block: 30px 10px !important;}



.home-page #about.home-about-section{
    padding-top: 0 !important;
    padding-bottom: 180px !important;
    padding-inline-end: 18px !important;}



    .home-partners-title {
      font-size: 28px !important;
      margin-bottom: 12px !important;
    }
    .home-partners-track {
      gap: 14px;
      animation-duration: 75s;
    }.home-partners-subtitle{
        font-size: 16px !important;
        line-height: 22px !important;
    
    }.home-partners-subtitle{
        margin: 0 auto 25px !important;}
    .home-partner-card {
    flex: 0 0 150px;
        width: 150px;
        height: 80px;
        padding: 5px 16px;
    }
    .home-partners-marquee::before,
    .home-partners-marquee::after {
      width: 44px;
    }

    div.home-about-rider{
    bottom: 0px !important;
            width: 85% !important;}
  }

  .home-venue-section {
    background: #435974;
    padding: 90px 86px 100px;
    text-align: center;
  }
  .home-venue-title {
    font-family: 'Bebas Kai', sans-serif;
    font-weight: 400;
    font-size: 56px;
    line-height: 108%;
    text-transform: uppercase;
    color: #ffffff;
    margin: 0 auto 56px;
    max-width: 900px;
  }
  .home-venue-grid {
    display: flex;
    align-items: stretch;
    gap: 32px;
    max-width: 1200px;
    margin: 0 auto;
    text-align: start;
  }
  .home-venue-image-card {
    position: relative;
    flex: 0 0 clamp(360px, 44%, 520px);
    border-radius: 16px;
    overflow: hidden;
    min-height: 460px;
  }
  .home-venue-image-card img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .home-venue-image-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.78) 100%);
  }
  .home-venue-image-caption {
    position: absolute;
    inset-inline: 28px;
    bottom: 26px;
    z-index: 1;
  }
  .home-venue-image-caption h3 {
    font-family: 'Bebas Kai', sans-serif;
    font-weight: 400;
    font-size: 26px;
    line-height: 100.7%;
    text-transform: uppercase;
    color: #ffffff;
    margin: 0 0 8px;
  }
  .home-venue-image-caption p {
    font-family: 'Outfit', sans-serif;
    font-weight: 400;
    font-size: 15px;
    line-height: 22px;
    color: rgba(255,255,255,0.85);
    margin: 0;
  }
  .home-venue-content {
    flex: 1 1 auto;
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .home-venue-cards {
    display: flex;
    gap: 20px;
  }
  .home-venue-card {
    flex: 1 1 0;
    min-width: 0;
    background: rgba(255,255,255,0.06);
    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 14px;
    padding: 24px 22px;
  }
  .home-venue-card-icon {
    width: 34px;
    height: 34px;
    color: #ffffff;
    margin-bottom: 16px;
  }
  .home-venue-card h4 {
    font-family: 'Bebas Kai', sans-serif;
    font-weight: 400;
    font-size: 20px;
    line-height: 100.7%;
    text-transform: uppercase;
    color: #ffffff;
    margin: 0 0 10px;
  }
  .home-venue-card p {
    font-family: 'Outfit', sans-serif;
    font-weight: 400;
    font-size: 15px;
    line-height: 22px;
    color: rgba(255,255,255,0.78);
    margin: 0;
  }
  .home-venue-text {
    font-family: 'Outfit', sans-serif;
    font-weight: 400;
    font-size: 18px;
    line-height: 28px;
    color: rgba(255,255,255,0.88);
    margin: 32px 0 28px;
    max-width: 620px;
  }
  .home-venue-book-btn {
    align-self: flex-start;
  }
  @media (max-width: 1024px) {
    .home-venue-section {
      padding: 64px 32px 72px;
    }
    .home-venue-title {
      font-size: clamp(36px, 6vw, 46px);
      margin-bottom: 40px;
    }
    .home-venue-grid {
      flex-direction: column;
      gap: 24px;
    }
    .home-venue-image-card {
      flex: none;
      width: 100%;
      min-height: 400px;
    }
  }
  @media (max-width: 640px) {
    .home-venue-section {
      padding: 35px 18px 30px;
    }
    .home-venue-title {
      font-size: 26px !important;
      margin-bottom: 28px !important;
    }
    .home-venue-image-caption h3 {
      font-size: 20px !important;
    }
    .home-venue-image-caption p {
      font-size: 13px !important;
      line-height: 19px !important;
    }
    .home-venue-cards {
      flex-direction: column;
      gap: 14px;
    }
    .home-venue-card h4 {
      font-size: 17px !important;
    }
    .home-venue-text {
      font-size: 16px;
      line-height: 25px;
      margin: 20px 0;
    }
  }

  .home-feed-section {
    background: #EAF4FF;
    padding: 20px 86px 30px;
  }
  .home-feed-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 40px;
    max-width: 1268px;
    margin: 0 auto 48px;
  }
  .home-feed-title {
    font-family: 'Bebas Kai', sans-serif;
    font-weight: 400;
    font-size: 56px;
    line-height: 100.7%;
    text-transform: uppercase;
    color: #000000;
    margin: 0;
    max-width: 420px;
  }
  .home-feed-subtitle {
    font-family: 'Outfit', sans-serif;
    font-weight: 400;
    font-size: 18px;
    line-height: 24px;
    color: #000;
    margin: 0;
    max-width: 350px;

  }
  .home-feed-rail {
    /* Direction-agnostic full-bleed: pull to the viewport edges on both
       inline sides regardless of LTR/RTL. */
    width: auto;
    margin-inline: calc(50% - 50vw);
    overflow: hidden;
    direction: ltr;
  }
  .home-feed-track {
    display: flex;
    gap: 20px;
    width: max-content;
    direction: ltr;
    animation: ticker-group-left 130s linear infinite;
  }
  .home-feed-rail:hover .home-feed-track {
    animation-play-state: paused;
  }
  .home-feed-track.is-static {
    animation: none;
  }
  /* When the marquee can't run (reduced-motion), fall back to a swipeable
     horizontal carousel and drop the seamless-loop duplicates. */
  @media (prefers-reduced-motion: reduce) {
    .home-feed-rail {
      overflow-x: auto;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
      scroll-snap-type: x mandatory;
    }
    .home-feed-rail::-webkit-scrollbar {
      display: none;
    }
    .home-feed-track {
      animation: none;
      padding-inline: 18px;
    }
    .home-feed-card {
      scroll-snap-align: start;
    }
    .home-feed-card.is-feed-dup {
      display: none;
    }
  }
  .home-feed-card {
    position: relative;
    flex: 0 0 clamp(280px, 32vw, 409px);
    height: 420px;
    border-radius: 16px;
    overflow: hidden;
    background: #435974;
  }
  .home-feed-card-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .home-feed-card-bg--fallback {
    background: linear-gradient(160deg, #566f8d 0%, #435974 55%, #2f3f52 100%);
  }
  .home-feed-card-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(0,0,0,0) 50%, rgba(0,0,0,0.45) 100%);
  }
  .home-feed-card-body {
    position: absolute;
    inset-inline: 16px;
    bottom: 16px;
    z-index: 1;
    padding: 16px;
    background: rgba(0, 0, 0, 0.5);
    /* Note: backdrop-filter has minimal browser support */
    -webkit-backdrop-filter: blur(10px);
    backdrop-filter: blur(10px);
    border-radius: 8px;
  }
  /* The rail is forced LTR for the marquee; keep Arabic card copy RTL. */
  html[dir='rtl'] .home-feed-card-body {
    direction: rtl;
    text-align: right;
  }
  .home-feed-quote {
    font-family: 'Outfit', sans-serif;
    font-weight: 400;
    font-size: 15px;
    line-height: 22px;
    color: #ffffff;
    margin: 0 0 16px;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .home-feed-author {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .home-feed-avatar {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    overflow: hidden;
    flex-shrink: 0;
    background: rgba(255,255,255,0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #ffffff;
  }
  .home-feed-avatar img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .home-feed-author-name {
    font-family: 'Outfit', sans-serif;
    font-weight: 600;
    font-size: 14px;
    line-height: 18px;
    color: #ffffff;
  }
  .home-feed-card.is-skeleton {
    background: rgba(67, 89, 116, 0.18);
  }
  .home-feed-card.is-skeleton .home-feed-card-overlay {
    display: none;
  }
  @media (max-width: 1024px) {
    .home-feed-section {
      padding: 0px 32px 0px;
    }
    .home-feed-head {
      flex-direction: column;
      align-items: flex-start;
      gap: 16px;
      margin-bottom: 32px;
    }
    .home-feed-title {
      font-size: clamp(36px, 6vw, 46px);
    }
    .home-feed-subtitle {
      text-align: start;
      max-width: 640px;
    }
    .home-feed-track {
      gap: 16px;
      animation-duration: 95s;
    }
  }
  @media (max-width: 640px) {
    .home-feed-section {
      padding: 35px 18px 20px;
    }
    .home-feed-title {
      font-size: 26px !important;
    }
    .home-feed-subtitle {
      font-size: 14px;
      line-height: 20px;
    }
    .home-feed-track {
      gap: 14px;
      animation-duration: 75s;
    }
    .home-feed-card {
      flex: 0 0 min(300px, calc(100vw - 60px));
      height: 300px;
    }

.home-feed-quote{
font-size: 14px;
    line-height: 22px;}


    /* backdrop-filter can jank badly on mobile during the marquee transform. */
    .home-feed-card-body {
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
      background: rgba(0, 0, 0, 0.62);
    }
  }
  /* Touch devices (phones/tablets) have no hover state to pause the marquee
     and no way to drag it — the autoplay-only track just reads as broken
     when someone tries to swipe it. Give touch/coarse-pointer devices the
     same swipeable, snap-scrolling fallback used for reduced-motion. */
  @media (hover: none), (pointer: coarse) {
    .home-feed-rail {
      overflow-x: auto;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
      scroll-snap-type: x mandatory;
    }
    .home-feed-rail::-webkit-scrollbar {
      display: none;
    }
    .home-feed-track {
      animation: none;
      padding-inline: 18px;
    }
    .home-feed-card {
      scroll-snap-align: start;
    }
    .home-feed-card.is-feed-dup {
      display: none;
    }
  }

  .home-community-eyebrow {
    font-family: 'Satoshi', sans-serif;
    font-style: normal;
    font-weight: 700;
    font-size: 18px;
    line-height: 26px;
    text-transform: uppercase;
    letter-spacing: 0px;
    color: #000000;
    margin: 0 auto 20px;
    max-width: 886px;
  }
  .home-community-title {
    font-family: 'Bebas Kai', sans-serif;
    font-style: normal;
    font-weight: 400;
    font-size: 73.7245px;
    line-height: 100.7%;
    text-align: center;
    text-transform: uppercase;
    color: #000000;
    margin: 0 auto 48px;
    max-width: 681px;
  }
  .home-community-subtitle {
    font-family: 'Outfit', sans-serif !important;
    font-style: normal;
    font-weight: 700;
    font-size: 18px;
    line-height: 26px;
    text-transform: uppercase;
    color: #000000;
    margin: 0 auto 28px;
    max-width: 886px;
  }
  .home-community-start-btn {
    --adcc-btn-color: #FFF9EF;
    font-family: 'Satoshi', sans-serif !important;
    font-weight: 700 !important;
    font-size: 18px !important;
    line-height: 125% !important;
    color: #FFF9EF !important;
  }
  .home-community-start-btn .adcc-btn__label {
    font-family: 'Satoshi', sans-serif !important;
    font-weight: 700 !important;
    font-size: 18px !important;
    line-height: 125% !important;
    text-align: center;
    color: #FFF9EF !important;
  }
  .home-icon-row {
    display: flex;
    align-items: center;
    justify-content: center;
    margin: 0 auto 56px;
    max-width: 1200px;
  }
  .home-icon-row img {
    width: 128px;
    height: 128px;
    object-fit: contain;
    display: block;
  }
  .home-icon-divider {
    display: flex;
    align-items: center;
    padding: 0 24px;
  }
  .home-icon-divider-line {
    width: 50px;
    height: 2px;
    background: rgba(0, 0, 0, 0.25);
  }
  .home-icon-divider-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #000000;
    margin: 0 4px;
    flex-shrink: 0;
  }

  .home-platform-section {
    background: #EAF4FF;
    padding: 0 86px 80px;
  }
  .home-store-section {
    background: #EAF4FF;
    padding: 0 86px 80px;
  }
  .home-store-title {
    font-family: 'Bebas Kai', sans-serif;
    font-style: normal;
    font-weight: 400;
    font-size: 72px;
    line-height: 100.7%;
    text-transform: uppercase;
    text-align: center;
    color: #000000;
    margin: 0 auto 40px;
  }
  .home-about-section {
    background: #EAF4FF;
    padding: 60px 86px 80px;
    overflow: hidden;
    position: relative;
    min-height: 599px;
  }
  .home-about-inner {
    display: flex;
    align-items: center;
    gap: 60px;
  }
  .home-about-left-image {
    flex-shrink: 0;
    width: 396px;
    height: 599px;
    border-radius: 19.3123px;
    overflow: hidden;
  }
  .home-about-left-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .home-about-content {
    flex: 1;
    min-width: 0;
    position: relative;
    z-index: 1;
    padding-inline-end: min(280px, 24vw);
  }
  .home-about-title {
    font-family: 'Bebas Kai', sans-serif;
    font-style: normal;
    font-weight: 400;
    font-size: 73.7245px;
    line-height: 100.7%;
    text-transform: uppercase;
    color: #000000;
    max-width: 508px;
    margin: 0 0 24px;
  }
  .home-about-text {
    font-family: 'Outfit', sans-serif;
    font-style: normal;
    font-weight: 400;
    font-size: 18px;
    line-height: 26px;
    color: #000000;
    max-width: 694px;
    margin: 0 0 40px;
    text-transform: none;
  }
  .home-about-stats {
    display: flex;
    gap: 80px;
    margin-bottom: 40px;
  }
  .home-about-stat-number {
    font-family: 'Outfit', sans-serif;
    font-style: normal;
    font-weight: 700;
    font-size: 50.3529px;
    line-height: 63px;
    color: #000000;
  }
  /* Arabic spells these out as full phrases ("أكثر من 15 ألف") instead of the
     short "15K+", so the number-sized font wraps/overflows — scale it down. */
  html[dir='rtl'] .home-about-stat-number {
    font-size: 32px;
    line-height: 38px;
  }
  .home-about-stat-label {
    font-family: 'Outfit', sans-serif;
    font-style: normal;
    font-weight: 400;
    font-size: 18px;
    line-height: 24px;
    color: #000000;
    margin-top: 0;
  }
  .home-about-rider {
    position: absolute;
    bottom: -5px;
    inset-inline-end: 0;
    width: 652px;
    height: 431px;
    pointer-events: none;
    z-index: 2;
  }
  .home-about-rider img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    object-position: right bottom;
    display: block;
    transform: rotate(-0.6deg);
  }
  .home-about-read-btn,
  .home-about-read-btn .adcc-btn__label {
    font-family: 'Satoshi', sans-serif !important;
    font-weight: 700 !important;
    font-size: 18px !important;
    line-height: 125% !important;
    color: #FFF9EF !important;
  }
  .home-platform-title {
    font-family: 'Bebas Kai', sans-serif;
    font-style: normal;
    font-weight: 400;
    font-size: 72px;
    line-height: 100.7%;
    text-transform: uppercase;
    text-align: center;
    color: #000000;
    padding-top: 35px;
    margin: 0 auto 40px;
    max-width: 551px;
  }
  .home-platform-cards {
    display: flex;
    gap: 0;
    justify-content: center;
    border-radius: 20px;
    overflow: hidden;
    max-width: 1268px;
    margin: 0 auto;
    height: 631px;
  }
  .home-platform-card {
    flex: 0 0 422.67px;
    width: 422.67px;
    height: 580px;
    position: relative;
    overflow: hidden;
    cursor: pointer;
    border-inline-start: 2px solid rgba(255, 255, 255, 0.3);
  }
  .home-platform-card:first-child {
    border-inline-start: none;
    border-radius: 20px 0 0 20px;
  }
  .home-platform-card:last-child {
    border-radius: 0 20px 20px 0;
  }
  .home-platform-card .adcc-image__img,
  .home-platform-card-image {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }
  .home-platform-card-media {
    position: absolute;
    inset: 0;
    z-index: 0;
    overflow: hidden;
  }
  @media (any-hover: hover) {
    .home-platform-card:hover .home-platform-card-image,
    .journey-card:hover .journey-card-image .adcc-image__img {
      transform: scale(1.08);
    }
  }
  .home-platform-card-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(179.32deg, rgba(0, 0, 0, 0) 66.52%, rgba(0, 0, 0, 0.7) 80.39%);
    pointer-events: none;
    z-index: 1;
  }
  .home-platform-card-tag {
    position: absolute;
    top: 43px;
    inset-inline-start: 32px;
    background: #435974;
    border-radius: 18.6px;
    padding: 6px 14px;
    z-index: 2;
  }
  .home-platform-card-tag span {
    font-family: 'Outfit', sans-serif !important;
    font-style: normal;
    font-weight: 400;
    font-size: 16px;
    line-height: 100.7%;
    text-transform: uppercase;
    color: #ffffff;
  }
  .home-platform-card-content {
    position: absolute;
    bottom: 37px;
    inset-inline: 32px;
    z-index: 2;
  }
  .home-platform-card-title {
    font-family: 'Bebas Kai', sans-serif;
    font-style: normal;
    font-weight: 400;
    font-size: 32px;
    line-height: 100.7%;
    text-transform: uppercase;
    color: #F6EFE7;
    margin: 0 0 12px;
  }
  .home-platform-card-action {
    font-family: 'Outfit', sans-serif !important;
    font-style: normal;
    font-weight: 400;
    font-size: 18px;
    line-height: 28px;
    color: #F6EFE7;
    display: inline-block;
    position: relative;
    padding-bottom: 4px;
  }
  .home-platform-card-action::after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    width: 0;
    height: 3px;
    background: #F6EFE7;
    transition: width 0.35s ease;
  }
  .home-platform-card:hover .home-platform-card-action::after {
    width: 100%;
  }
  .platform-cards.is-visible .home-platform-card .adcc-image__img {
    opacity: 1;
  }

  @media (max-width: 1310px) and (min-width: 1024px) {
    .home-platform-cards {
      justify-content: flex-start;
      overflow-x: auto;
      scroll-snap-type: x mandatory;
      -webkit-overflow-scrolling: touch;
      height: 480px !important;
    }
    .home-platform-card {
      scroll-snap-align: start;
      height: 480px !important;
    }
  }
  @media (max-width: 1310px) {
    .store-rail {
      justify-content: flex-start !important;
    }
  }

  .journey-cards {
    min-width: 0;
    display: flex;
    gap: 20px;
    overflow-x: auto;
    padding-bottom: 8px;
    scrollbar-width: none;
    scroll-behavior: smooth;
  }
  .journey-cards::-webkit-scrollbar { display: none; }
  .journey-scroll-controls {
    display: flex;
    gap: 12px;
    margin-top: 16px;
    margin-bottom: 16px;
        justify-content: flex-end;
    padding-inline-end: 16px;
  }
  /* The controls are dir="ltr" (fixed arrow order); in Arabic keep them on the left. */
  html[dir='rtl'] .journey-scroll-controls {
    justify-content: flex-start;
    padding-inline-end: 0;
    padding-inline-start: 16px;
  }
  .journey-scroll-btn {
    width: 38px;
    height: 38px;
    border-radius: 50%;
    border: 1px solid #000;
    background: transparent;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.2s, border-color 0.2s;
    flex-shrink: 0;
  }
  .journey-scroll-btn:hover {
    background: #019839;
    border-color: #019839;
  }
  .journey-scroll-btn:hover svg path {
    fill: #fff;
  }

  .journey-card {
    flex: 0 0 267px;
    padding:30px 25px 25px;
    height: 340px;
    border-radius: 20px;
    position: relative;
    overflow: hidden;
    cursor: pointer;
    opacity: 0;
    transform: translateY(64px);
    will-change: transform, opacity;
    transition: transform 0.25s, box-shadow 0.25s, background 0.25s;
  }
  .journey-cards.is-visible .journey-card {
    animation: cardRiseUp 1.15s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  .journey-cards.is-visible .journey-card:nth-child(1) { animation-delay: 0.08s; }
  .journey-cards.is-visible .journey-card:nth-child(2) { animation-delay: 0.24s; }
  .journey-cards.is-visible .journey-card:nth-child(3) { animation-delay: 0.40s; }
  .journey-cards.is-visible .journey-card:nth-child(4) { animation-delay: 0.56s; }
  .journey-cards.is-visible .journey-card:hover {
    background: #323232 !important;
    transform: translateY(-8px);
  }
  .platform-card {
    opacity: 0;
    transform: translateY(64px);
    will-change: transform, opacity;
  }
  .platform-cards.is-visible .platform-card {
    animation: cardRiseUp 1.15s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  .platform-cards.is-visible .platform-card:nth-child(1) { animation-delay: 0.08s; }
  .platform-cards.is-visible .platform-card:nth-child(2) { animation-delay: 0.24s; }
  .platform-cards.is-visible .platform-card:nth-child(3) { animation-delay: 0.40s; }
  .store-animated-card {
    opacity: 0;
    transform: translateY(64px);
    will-change: transform, opacity;
  }
  .store-rail.is-visible .store-animated-card {
    animation: cardRiseUp 1.15s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  .store-rail.is-visible .store-animated-card:nth-child(1) { animation-delay: 0.08s; }
  .store-rail.is-visible .store-animated-card:nth-child(2) { animation-delay: 0.24s; }
  .about-left-image {
    opacity: 0;
    transform: scale(0.9);
    will-change: transform, opacity, filter;
  }
  .about-right-image {
    opacity: 0;
    transform: translateX(120px);
    will-change: transform, opacity;
  }
  .about-section.is-visible .about-left-image {
    animation: aboutLeftFadeIn 1.15s cubic-bezier(0.2, 0.8, 0.2, 1) both;
  }
  .about-section.is-visible .about-right-image {
    animation: aboutRightSlideIn 1.15s cubic-bezier(0.2, 0.8, 0.2, 1) 0.18s both;
  }
  @media (max-width: 1310px) {
    .home-about-rider {
      width: min(520px, 42vw);
      height: auto;
      aspect-ratio: 652 / 431;
      inset-inline-end: 0;
      bottom: -20px;
    }
  }
  .journey-card-label {
    position: absolute;
    top: 30px;
    inset-inline-start: 25px;
    inset-inline-end: 56px;
    font-family: 'Bebas Kai', sans-serif;
    font-size: 26px;
    line-height: 29px;
    text-transform: uppercase;
    color: #FFF9EF;
    white-space: pre-line;
    text-align: start;
  }
  .journey-card-arrow {
    position: absolute;
    top: 30px;
    inset-inline-end: 25px;
    width: 47px;
    height: 47px;
    background: #FFF9EF;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  [dir="rtl"] .journey-card-arrow svg {
    transform: scaleX(-1);
  }
  .journey-card-image {
    position: absolute;
    bottom: 16px;
    left: 50%;
    transform: translateX(-50%);
    width: 220px;
    height: 220px;
    border-radius: 14px;
    overflow: hidden;
  }
  .journey-card-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
    transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }

  .home-about-content {
    text-align: start;
  }
  .home-about-text {
    text-align: start;
  }
  .home-about-stat-label,
  .home-about-stat-number {
    text-align: start;
  }
  .app-feature {
    flex-direction: row;
  }
  .home-word-gap {
    display: inline-block;
    overflow: hidden;
    margin-inline-end: 14px;
  }
  .home-word-gap-sm {
    display: inline-block;
    overflow: hidden;
    margin-inline-end: 10px;
  }
  .home-phone-stage {
    position: relative;
    width: 100%;
    min-height: 500px;
    display: flex;
    justify-content: center;
    align-items: center;
  }
  [dir="rtl"] .home-platform-card {
    border-inline-start: 2px solid rgba(255,255,255,0.3) !important;
    border-left: none !important;
  }
  [dir="rtl"] .home-platform-card:first-child {
    border-inline-start: none !important;
  }
  [dir="rtl"] .home-platform-card-content {
    inset-inline: 32px !important;
    left: auto !important;
    right: auto !important;
  }
  [dir="rtl"] .store-featured-action {
    width: auto;
    max-width: 220px;
    white-space: nowrap;
  }
  [dir="rtl"] .store-featured-card.is-marketplace .store-featured-action {
    width: auto;
    max-width: 240px;
  }
  [dir="rtl"] .store-featured-type {
    width: auto;
    max-width: 200px;
  }

  @media (max-width: 980px) {
    .journey-section {
      padding: 52px 0 52px 52px;
    }
    .journey-inner {
      gap: 28px;
    }
    .journey-copy {
      min-height: 340px;
    }
    .journey-title {
      font-size: 34px;
    }
    .journey-rider {
      width: 240px;
      height: 150px;
      margin-inline-start: -52px;
    }
    .journey-cards {
      padding-inline-end: 52px;
    }
    .journey-card {
      flex-basis: 180px;
      height: 288px;
      border-radius: 12px;
    }
    .journey-card-label {
      top: 18px;
      inset-inline-start: 14px;
      inset-inline-end: 48px;
      font-size: 18px;
    }
    .journey-card-arrow {
      top: 16px;
      inset-inline-end: 14px;
      width: 32px;
      height: 32px;
    }
    .journey-card-image {
      width: calc(100% - 28px);
      height: 180px;
      bottom: 14px;
      border-radius: 10px;
    }
  }

  @media (max-width: 700px) {
    .journey-section {
      padding-block: 44px;
      padding-inline: 24px 0;
    }
    .journey-inner {
      gap: 28px;
    }
    .journey-copy {
      min-height: auto;
      padding-inline-end: 24px;
    }
    .journey-title {
      font-size: 48px;
      line-height: 100.7%;
      margin-bottom: 18px;
      max-width: 320px;
    }
    .journey-rider {
      width: min(100%, 360px);
      height: 170px;
      margin: 4px 0 0;
      margin-inline-start: -24px;
    }
    .journey-rider img {
      width: 430px;
    }
    .journey-content {
      gap: 18px;
      padding-top: 0;
    }
    .journey-text {
      font-family: 'Outfit', sans-serif !important;
      max-width: 520px;
      margin: 0 0 18px;
      padding-inline-end: 24px;
    }
    .journey-cards {
      padding-inline-end: 24px;
    }
    .journey-card {
      flex-basis: 168px;
      height: 270px;
    }
    .journey-scroll-btn {
      width: 30px;
      height: 30px;
    }
    .journey-scroll-btn svg {
      width: 11px;
      height: 11px;
    }
    .journey-button,
    .journey-button .adcc-btn__label {
      font-size: 18px !important;
      line-height: 125% !important;
    }
    .store-rail {
      justify-content: flex-start !important;
    }
    .store-featured-card {
      flex: 0 0 624px !important;
      width: 624px !important;
      height: 583px !important;
      min-width: 624px !important;
      min-height: 583px !important;
    }
  }

  @media (max-width: 1023px) {
    .home-app-section {
      padding: 64px 40px !important;
    }
    .home-app-inner {
      flex-direction: column !important;
      flex-wrap: nowrap !important;
      align-items: stretch !important;
      gap: 40px !important;
    }
    .home-app-copy {
      order: 0 !important;
      flex: 0 0 auto !important;
      width: 100% !important;
      align-items: flex-start !important;
    }
    .home-app-title {
      font-size: 46px !important;
      max-width: 100% !important;
    }
    .home-download-label {
      max-width: 100% !important;
    }
    .home-app-download-label {
      margin-top: 0 !important;
    }
    .home-qr-box {
      width: 160px !important;
      height: 160px !important;
    }
    .home-phone-stage {
      order: 1 !important;
      flex: 0 0 auto !important;
      min-height: auto !important;
      width: 100% !important;
      justify-content: center !important;
    }
    .home-phone-stage img,
    .app-phone-stage img {
      width: 100% !important;
      max-width: 480px !important;
      height: auto !important;
      left: 0 !important;
      top: 0 !important;
    }
    .home-feature-list {
      order: 2 !important;
      flex: 0 0 auto !important;
      width: 100% !important;
      display: grid !important;
      grid-template-columns: 1fr 1fr !important;
      gap: 24px !important;
      min-width: 0 !important;
    }
  }
  @media (min-width: 1024px) and (max-width: 1279px) {
    .home-app-title {
      font-size: 56px !important;
    }
    .home-phone-stage img {
      width: 115% !important;
    }
    .app-phone-stage img {
      left: -10px !important;
      top: 50px;
    }
  }
  @media (max-width: 1023px) {
    .home-platform-cards {
      height: auto !important;
      flex-direction: row !important;
      flex-wrap: wrap !important;
      justify-content: center !important;
      gap: 16px !important;
      overflow: visible !important;
      max-width: 100% !important;
      border-radius: 0 !important;
    }
    .home-platform-card {
      flex: 1 1 300px !important;
      width: auto !important;
      min-width: 260px !important;
      max-width: 460px !important;
      height: 360px !important;
      margin: 0 !important;
      border-inline-start: none !important;
      border-top: none !important;
      border-radius: 16px !important;
      opacity: 1 !important;
      transform: none !important;
    }
    .home-platform-card:first-child,
    .home-platform-card:last-child {
      border-radius: 16px !important;
    }
  }
  @media (max-width: 1024px) {
    .home-header {
      height: 92px !important;
      padding: 0 24px !important;
    }
    .home-logo-wrap {
      width: 132px !important;
      height: 56px !important;
    }
    .home-logo-wrap svg {
      width: 132px !important;
      height: auto !important;
    }
    .home-main-nav {
      display: none !important;
    }
    .home-header-actions {
      gap: 10px !important;
    }
    .home-language {
      display: none !important;
    }
    .home-menu-button {
      width: 86px !important;
      height: 42px !important;
      font-size: 15px !important;
    }
    .home-hero {
      height: 100vh !important;
      min-height: 440px !important;
      max-height: none !important;
    }
    .home-hero-bg {
      background-position: center 28% !important;
    }
    .home-hero-content {
      inset-inline-start: 56px !important;
      top: clamp(88px, 22%, 160px) !important;
      width: min(520px, calc(100% - 56px)) !important;
      max-width: 520px !important;
    }
    .home-hero-title {
      font-size: clamp(44px, 7vw, 56px) !important;
      line-height: 100.7% !important;
      margin-bottom: 20px !important;
      max-width: 520px !important;
    }
    .home-floating-bike {
      right: 24px !important;
      bottom: 34px !important;
      width: 52px !important;
      height: 52px !important;
    }
    .home-ticker-text--members {
      font-size: 24px !important;
    }
    .home-ticker-text--stat {
      font-size: 26px !important;
    }
    html[dir='rtl'] .home-ticker-text--members {
      font-size: 19px !important;
    }
    html[dir='rtl'] .home-ticker-text--stat {
      font-size: 20px !important;
    }
    .home-ticker-icon--members {
      width: 24px !important;
      height: 20.4px !important;
    }
    .home-ticker-icon--md {
      width: 27px !important;
      height: 27px !important;
    }
    .home-ticker-icon--lg {
      width: 34px !important;
      height: 34px !important;
    }
    .journey-section {
      overflow: hidden !important;
      padding: 58px 32px !important;
    }
    .journey-inner {
      flex-direction: column !important;
      gap: 32px !important;
    }
    .journey-copy {
      min-width: 0 !important;
      width: 100% !important;
      min-height: auto !important;
      padding-right: 0 !important;
    }
    .journey-title {
      font-size: 56px !important;
      line-height: 1 !important;
    }
    .journey-rider {
      display: none !important;
    }
    .journey-content {
      width: 100% !important;
      margin-bottom: 0 !important;
      gap: 24px !important;
    }
    .journey-cards {
      width: 100% !important;
      max-width: 100% !important;
      overflow-x: auto !important;
      padding: 0 0 0px !important;
      -webkit-overflow-scrolling: touch;
    }
    .journey-card {
      flex: 0 0 240px !important;
      opacity: 1 !important;
      transform: none !important;
    }
    .journey-text {
      max-width: 640px !important;
      margin-bottom: 20px !important;
      padding-right: 0 !important;
      font-size: 18px !important;
      line-height: 26px !important;
    }
    .home-community-section {
      padding: 20px 32px !important;
    }
    .home-community-eyebrow,
    .home-community-subtitle {
      font-size: 18px !important;
    }
    .home-community-title {
      font-size: clamp(44px, 8vw, 56px) !important;
      line-height: 100.7% !important;
      margin-bottom: 36px !important;
      max-width: 100% !important;
    }
    .home-icon-row img {
      width: 104px !important;
      height: 104px !important;
    }
    .home-icon-row {
      flex-wrap: wrap !important;
      gap: 18px !important;
    }
    .home-icon-divider {
      display: none !important;
    }
    .home-platform-section,
    .home-store-section {
      padding-left: 32px !important;
      padding-right: 32px !important;
    }
    .home-platform-title {
      font-size: clamp(44px, 8vw, 56px) !important;
      line-height: 100.7% !important;
      max-width: 100% !important;
    }
    .home-store-title {
      font-size: clamp(44px, 8vw, 56px) !important;
      line-height: 100.7% !important;
    }
    .home-section-title {
      font-size: 56px !important;
      line-height: 1 !important;
    }
    .home-about-section {
      padding: 56px 32px 70px !important;
      min-height: 0 !important;
    }
    .home-about-inner {
      flex-direction: column !important;
      flex-wrap: nowrap !important;
      align-items: stretch !important;
      gap: 32px !important;
    }
    .home-about-left-image {
      width: 100% !important;
      max-width: 100% !important;
      height: 420px !important;
      max-height: none !important;
      aspect-ratio: auto !important;
    }
    .home-about-content {
      width: 100% !important;
      flex: 0 0 auto !important;
      padding-inline-end: 0 !important;
    }
    .home-about-title {
      font-size: clamp(40px, 7vw, 56px) !important;
      max-width: 100% !important;
    }
    .home-about-text {
      font-size: 18px !important;
      line-height: 27px !important;
      max-width: 640px !important;
    }
    .home-about-stats {
      gap: 40px !important;
      flex-wrap: wrap !important;
    }
    .home-about-stat-number {
      font-size: 42px !important;
      line-height: 52px !important;
    }
    html[dir='rtl'] .home-about-stat-number {
      font-size: 28px !important;
      line-height: 34px !important;
    }
    .home-about-stat-label {
      font-size: 20px !important;
    }
    .home-about-rider {
      display: none !important;
    }
    .store-animated-card {
      opacity: 1 !important;
      transform: none !important;
    }
    .home-cta {
      height: 360px !important;
    }
    .home-cta-content {
      padding: 0 32px !important;
    }
    .home-cta-title {
      font-size: 60px !important;
    }
    .home-footer-main {
      padding: 50px 32px 26px !important;
      flex-direction: column !important;
      gap: 38px !important;
    }
    .home-footer-brand {
      width: 100% !important;
    }
    .home-footer-links {
      flex-wrap: wrap !important;
      gap: 38px !important;
    }
    .home-footer-bottom {
      margin: 0 32px !important;
    }
  }

  /* Store rail on tablets (641-1023px): the featured cards have pixel-tuned
     absolute layouts locked to 624x583, so shrink them with transform +
     compensating negative margins (same trick as the <=640 block) so BOTH
     cards sit in the viewport together. Placed after the max-width:1024 block
     so it overrides that block's store-animated-card transform:none reset; the
     max-width:640 / :650 blocks own everything below 641px. */
  @media (min-width: 641px) and (max-width: 1023px) {
    .store-rail {
      justify-content: center !important;
      align-items: flex-start !important;
      gap: 16px !important;
      /* Cards keep their 583px box for the scale math, so the flex line stays
         583px tall and leaves a big void below. Clamp the rail to the scaled
         visual height (583 * 0.52) and clip the phantom space. */
      height: 305px !important;
      min-height: 0 !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
    }
    .store-featured-card,
    .store-featured-card:hover {
      flex: 0 0 624px !important;
      width: 624px !important;
      height: 583px !important;
      min-width: 624px !important;
      min-height: 583px !important;
      transform: scale(0.52) !important;
      transform-origin: top center !important;
      margin-left: -150px !important;
      margin-right: -150px !important;
      margin-block-end: -280px !important;
    }
  }

  @media (max-width: 640px) {
    .home-platform-card-image,
    .home-platform-card .adcc-image__img {
      animation: none !important;
      opacity: 1 !important;
      transform: none !important;
    }






    .home-header {
      height: 78px !important;
      padding: 0 16px !important;
    }
    .home-logo-wrap,
    .home-logo-wrap svg {
      width: 112px !important;
    }
    .home-header-actions > svg {
      display: none !important;
    }
    .home-menu-button {
      width: 76px !important;
      height: 38px !important;
      font-size: 14px !important;
    }
    .home-hero {
      height: 100vh !important;
      min-height: 400px !important;
      max-height: none !important;
    }
.home-page .home-hero-title{
margin-block-end: 20px !important;}

    .home-hero-bg {
      background-image: url('/images/mobile-bg.png') !important;
      background-position: center 30% !important;
    }
    .home-hero-content {
      inset-inline-start: 20px !important;
      top: 110px !important;
      width: min(340px, calc(100% - 36px)) !important;
      max-width: 340px !important;
    }
    .home-hero-title {
      font-size: clamp(36px, 10vw, 40px) !important;
      line-height: 100.7% !important;
      letter-spacing: 0 !important;
      max-width: 340px !important;
    }
    .home-hero-actions {
      gap: 8px !important;
      flex-wrap: nowrap !important;
    }
    .home-hero-actions button {
      flex: 1 1 0 !important;
      min-width: 0 !important;
      height: 40px !important;
      padding: 0 10px !important;
    }
    .home-hero-download-btn {
      --adcc-btn-font-size: 14px !important;
      --adcc-btn-padding-x: 10px !important;
      --adcc-btn-min-height: 40px !important;
    }
    .home-hero-download-btn,
    .home-hero-download-btn .adcc-btn__label {
      font-size: 14px !important;
      line-height: 125% !important;
    }
    .hero-explore-btn {
      padding: 0 10px !important;
      font-size: 13px !important;
      min-height: 40px !important;
      justify-content: center !important;
      overflow: hidden !important;
    }
    .hero-explore-btn-icon {
      display: none !important;
    }
    .home-floating-bike {
      display: none !important;
    }
    .home-ticker-text--members {
      font-size: 22px !important;
    }
    .home-ticker-text--stat {
      font-size: 24px !important;
    }
    html[dir='rtl'] .home-ticker-text--members {
      font-size: 16px !important;
    }
    html[dir='rtl'] .home-ticker-text--stat {
      font-size: 17px !important;
    }
    .home-ticker-icon--members {
      width: 19px !important;
      height: 16.1px !important;
    }
    .home-ticker-icon--md {
      width: 21px !important;
      height: 21px !important;
    }
    .home-ticker-icon--lg {
      width: 26px !important;
      height: 26px !important;
    }
    .journey-section {
      padding-block: 42px !important;
      padding-inline: 18px 0 !important;
    }
    .journey-copy {
      min-width: 0 !important;
      width: 100% !important;
    }
    .journey-title {
      font-size: 30px !important;
      line-height: 100.7% !important;
      max-width: 100% !important;
    }
    .journey-rider {
      display: none !important;
    }
    .journey-text {
      font-family: 'Outfit', sans-serif !important;
      font-size: 17px !important;
      line-height: 24px !important;
    }
    .journey-content {
      gap: 20px !important;
    }
    .journey-cards {
      padding-inline-end: 18px !important;
      gap: 15px !important;
    }
    .journey-card {
      flex-basis: 220px !important;
      height: 300px !important;
    }
    .journey-card-label {
      font-size: 22px !important;
      line-height: 25px !important;
    }
    .home-app-section {
      padding: 44px 18px !important;
    }
    .home-app-inner {
      flex-direction: column !important;
      align-items: stretch !important;
    }
    .home-app-title {
      font-size: 42px !important;
      line-height: 1 !important;
    }
    .home-download-label {
      font-size: 22px !important;
      line-height: 24px !important;
    }
    .home-qr-box {
      width: 140px !important;
      height: 140px !important;
      margin-bottom: 20px !important;
    }
    .home-store-buttons {
      flex-direction: column !important;
      align-items: stretch !important;
    }
    .home-store-buttons > div {
      justify-content: center !important;
      width: 100% !important;
    }
    .home-phone-stage {
      min-height: 200px !important;
      order: 0 !important;
    }
    .home-phone-stage img,
    .app-phone-stage img,
    [dir="rtl"] .home-phone-stage img,
    [dir="rtl"] .app-phone-stage img {
      width: 100% !important;
      max-height: 260px !important;
      object-fit: contain !important;
      left: 0 !important;
      right: 0 !important;
      top: 0 !important;
    }
    .home-feature-list {
      display: grid !important;
      grid-template-columns: 1fr 1fr !important;
      gap: 18px !important;
      width: 100% !important;
    }
    .home-feature-list .app-feature {
      align-items: flex-start !important;
      gap: 10px !important;
    }
    .home-feature-list span {
      font-size: 13px !important;
    }
    .home-community-section {
      padding: 60px 18px !important;
    }
    .home-community-eyebrow {
      font-size: 18px !important;
      line-height: 100.7% !important;
    }
    .home-community-subtitle {
      font-size: 18px !important;
      line-height: 26px !important;
    }
    .home-community-title {
      font-size: clamp(36px, 10vw, 42px) !important;
      line-height: 100.7% !important;
      margin-bottom: 30px !important;
      max-width: 100% !important;
    }
    .home-icon-row {
      display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      gap: 22px !important;
      margin-bottom: 34px !important;
    }
    .home-icon-row img {
      width: 88px !important;
      height: 88px !important;
      margin: auto !important;
    }
    .home-platform-section,
    .home-store-section {
      padding-left: 18px !important;
      padding-right: 18px !important;
      padding-top: 48px !important;
      padding-bottom: 58px !important;
    }
    .home-section-title {
      font-size: 36px !important;
      margin-bottom: 20px !important;
    }
    .home-platform-title {
      text-align: center !important;
      margin: 0 0 16px 0 !important;
      padding-top: 0 !important;
    }
    .home-store-title {
      text-align: left !important;
      margin: 0 0 20px 0 !important;
      padding-top: 0 !important;
    }
    .home-platform-cards {
      flex-direction: row !important;
      flex-wrap: nowrap !important;
      justify-content: flex-start !important;
      gap: 14px !important;
      border-radius: 0 !important;
      overflow-x: auto !important;
      overflow-y: hidden !important;
      scroll-snap-type: x proximity !important;
      -webkit-overflow-scrolling: touch !important;
      scrollbar-width: none !important;
      /* The section now has 0 right padding (see public-spacing.css), so the
         old symmetric -18px / 18px would leave an 18px dead strip on the right
         and overflow past the viewport. Zero out the trailing side: 18px
         gutter on the left only, cards run flush to the right edge. */
      margin-inline: -18px 0 !important;
      padding-inline: 18px 0 !important;
      scroll-padding-inline: 18px 0 !important;
    }
    .home-platform-cards::-webkit-scrollbar {
      display: none !important;
    }
    .home-platform-card {
      flex: 0 0 82% !important;
      width: 82% !important;
      max-width: 340px !important;
      height: 280px !important;
      border-radius: 14px !important;
      border-top: none !important;
      margin: 0 !important;
      scroll-snap-align: start !important;
    }
    .home-platform-card:first-child,
    .home-platform-card:last-child {
      border-radius: 14px !important;
    }
    .home-platform-card-tag {
      top: 16px !important;
      inset-inline-start: 16px !important;
      padding: 4px 10px !important;
      border-radius: 12px !important;
    }
    .home-platform-card-tag span {
      font-size: 13px !important;
      line-height: 1.2 !important;
    }
    .home-platform-card-content {
      position: absolute !important;
      left: 16px !important;
      right: 16px !important;
      bottom: 16px !important;
      inset-inline-start: unset !important;
      inset-inline-end: unset !important;
    }
    .home-platform-card-title {
      font-size: 16px !important;
      line-height: 1.25 !important;
      margin: 0 0 6px 0 !important;
      padding: 0 !important;
    }
    .home-platform-card-action {
      font-size: 13px !important;
      line-height: 1.4 !important;
    }
    .store-rail {
      gap: 14px !important;
      justify-content: flex-start !important;
    }
    .store-featured-card,
    .store-featured-card:hover {
      flex: 0 0 624px !important;
      width: 624px !important;
      height: 583px !important;
      min-width: 624px !important;
      min-height: 583px !important;
      transform: scale(0.52) !important;
      transform-origin: left top !important;
      /* Physical, not logical — see the matching rule below for why. */
      margin-right: -300px !important;
      margin-block-end: -280px !important;
    }
    .store-featured-product-media {
      inset-inline-end: 18px !important;
      top: 96px !important;
      width: 480px !important;
      height: 390px !important;
              left: 80px !important;
    }
    .store-compact-card {
      flex-basis: min(300px, calc(100vw - 36px)) !important;
      width: min(300px, calc(100vw - 36px)) !important;
    }
    .home-about-section {
      padding: 46px 18px 58px !important;
    }
    .home-about-inner {
      flex-direction: column !important;
    }
    .home-about-left-image {
      width: 100% !important;
      height: 260px !important;
      aspect-ratio: unset !important;
      object-fit: cover !important;
    }
    /* On mobile the cyclist drops out of its absolute corner and sits in the
       normal column flow, full-width, beneath the Read More button. */
    .home-about-rider {
           display: block !important;
        position: absolute !important;
        width: 100% !important;
         margin-top: 4px !important;
        pointer-events: auto !important;
        z-index: 0 !important;
        right: 0px;
    }
    .home-about-rider img {
       transform: none !important;
    }
    .home-about-title {
      font-size: 42px !important;
      line-height: 100.7% !important;
      margin: 0 0 20px !important;
    }
    .home-about-text {
      font-size: 16px !important;
      line-height: 24px !important;
    }
    .home-about-stats {
      gap: 24px !important;
      flex-wrap: wrap !important;
    }
    .home-about-stat-number {
      font-size: 30px !important;
      line-height: 40px !important;
    }
    html[dir='rtl'] .home-about-stat-number {
      font-size: 20px !important;
      line-height: 26px !important;
    }
    .home-about-stat-label {
      font-size: 18px !important;
    }
    .home-cta {
      height: auto !important;
      min-height: 360px !important;
    }
    .home-cta-content {
      padding: 48px 18px !important;
    }
    .home-cta-title {
      font-size: 44px !important;
    }
    .home-cta-text {
      font-size: 18px !important;
      line-height: 25px !important;
    }
    .home-cta-buttons {
      flex-direction: column !important;
      align-items: stretch !important;
      gap: 12px !important;
    }
    .home-cta-buttons > div {
      justify-content: center !important;
      width: 100% !important;
    }
    .home-footer-main {
      padding: 42px 18px 24px !important;
    }
    .home-newsletter {
      width: 100% !important;
    }
    .home-footer-links {
      flex-direction: column !important;
      gap: 28px !important;
    }
    .home-footer-bottom {
      margin: 0 18px !important;
    }
  }

  @media (max-width: 650px) {

 html[dir='rtl'] .home-page .home-store-section{
         padding-inline: 18px 0px !important;}


    .home-hero-title,
    .home-community-title,
    .home-section-title,
    .home-about-title,
    .home-cta-title {
      font-size: 30px !important;
    }

.home-store-section{
padding-right: 0px !important;}

section.home-platform-section, section.home-store-section{
padding-right: 0px !important;}
    
.home-ticker{    height: auto !important;}
section.journey-section {
        padding-top: 40px !important;
    }

    .home-app-title {
      font-size: 36px !important;
      line-height: 1.05 !important;
      margin-bottom: 12px !important;
    }
    .home-download-label {
      font-size: 17px !important;
      line-height: 1.3 !important;
      margin-bottom: 24px !important;
    }
    .home-app-download-label {
      font-size: 15px !important;
      margin-top: 0 !important;
    }
    html[dir='rtl'] .home-app-copy {
      text-align: right !important;
      align-items: stretch !important;
    }
    html[dir='rtl'] .home-app-copy > img {
      margin-left: auto !important;
      margin-right: 0 !important;
    }
    html[dir='rtl'] .home-app-title,
    html[dir='rtl'] .home-download-label,
    html[dir='rtl'] .home-app-download-label {
      text-align: right !important;
      max-width: 100% !important;
    }
    .home-hero-content {
      width: min(300px, calc(100% - 36px)) !important;
      max-width: 300px !important;
    }
    .home-hero-title {
      font-size: 36px !important;
      max-width: 300px !important;
    }

html[dir='rtl'] .home-platform-card-content{
    bottom: 20px !important;}
    html[dir='rtl'] .home-platform-card-title {
        font-size: 16px !important;
    }html[dir='rtl'] .home-platform-card-action {
    font-size: 14px !important;
    padding-bottom: 0 !important;
}html[dir='rtl'] .home-platform-card-content{
    inset-inline: 0px !important;}

    .home-feature-list {
      grid-template-columns: 1fr !important;
    }
html[dir='rtl']  .store-featured-product-media{
        left: -40px !important;}



    .journey-card {
      flex-basis: 206px !important;
      height: 286px !important;
    }
    .journey-card-image {
      height: 178px !important;
    }
    .journey-button {
      width: auto !important;
      min-width: 0 !important;
    }
    .home-store-buttons > div,
    .home-cta-buttons > div {
      padding-left: 18px !important;
      padding-right: 18px !important;
    }
    .home-qr-box {
      width: 140px !important;
      height: 140px !important;
    }
    .home-phone-stage {
      min-height: 240px !important;
    }
    .home-phone-stage img {
      max-height: 255px !important;
    }
    .home-icon-row {
      gap: 16px !important;
    }
    .home-platform-title {
      font-size: 34px !important;
      line-height: 100.7% !important;
      padding-top: 16px !important;
      margin-bottom: 16px !important;
    }
    .home-store-title {
      font-size: 34px !important;
      line-height: 100.7% !important;
      margin-bottom: 20px !important;
              text-align: center !important;
    }
    .home-platform-card {
      height: 300px !important;
    }
    .home-platform-card-title {
      font-size: 17px !important;
      line-height: 1.2 !important;
      margin-bottom: 6px !important;
    }
    .home-platform-card-action {
      font-size: 14px !important;
      line-height: 20px !important;
    }
    .store-featured-card,
    .store-featured-card:hover {
      flex: 0 0 624px !important;
      width: 624px !important;
      height: 583px !important;
      min-width: 624px !important;
      min-height: 583px !important;
      transform: scale(0.5) !important;
      transform-origin: left top !important;
      /* Physical, not logical: transform-origin above always anchors to the
         literal top-left corner regardless of direction, so the negative
         margin reclaiming the scaled-away space must also be physical
         (margin-right). margin-inline-end resolves to margin-left once
         .store-featured-card is direction:rtl for Arabic, which pulls the
         wrong side and corrupts every card's position after it. */
      margin-right: -312px !important;
      margin-block-end: -292px !important;
    }
    .home-about-left-image {
      height: 300px !important;
      aspect-ratio: unset !important;
    }
    .home-about-stats {
      display: grid !important;
      grid-template-columns: 1fr !important;
    }
    .home-cta-text {
      font-size: 16px !important;
    }

    div.home-about-stats{
            grid-template-columns: 1fr 1fr 1fr !important;}
  }

  .home-page .home-platform-section{
  padding-block: 50px 25px !important;}

  /* ─── Large / ultra-wide screens (≥1920px) ───────────────────────────────
     Everything above was tuned for the ~1024-1600px desktop range. Past
     that, a few elements either grew unbounded (the app phone image scales
     with its flex-grow container) or stayed pinned to their original edge
     (the journey cards row, the about-section rider image), leaving
     lopsided gaps instead of a balanced layout. These rules only kick in
     above the range that was already fine, so nothing below 1920px changes. */
  @media (min-width: 1920px) {
    /* Cap the copy/phone/features row to a normal content width and
       center it so the phone mockup stops ballooning with the viewport;
       the section's own background stays full-bleed behind it. */
    .home-app-inner {
      max-width: 1200px !important;
      margin-inline: auto !important;
    }
    /* Same treatment for the journey row. The section itself only had left
       padding (to let the cards rail bleed to the edge); make it symmetric
       here so the capped row centers cleanly instead of leaning left. */
    .home-page .journey-section,
    html[dir='rtl'] .home-page .journey-section {
      padding-inline-end: 86px !important;
    }
    .journey-inner {
      max-width: 1200px !important;
      margin-inline: auto !important;
    }
    /* journey-rider bleeds off journey-copy's edge by a fixed -86px, which
       only reaches the true viewport edge while journey-inner spans the
       full section. Once journey-inner is capped/centered above, that fixed
       offset falls short by however far centering pushed journey-copy
       inward — half of (section content width [100vw - 172px of padding]
       minus the 1200px cap) — so add that back to keep the rider flush
       against the actual screen edge instead of drifting in with the text. */
    .journey-rider {
      inset-inline-start: calc(-86px - max(0px, (100vw - 1372px) / 2)) !important;
    }
    /* Mirror image of the rider fix: the cards rail is meant to bleed off the
       far edge of the screen, but the 1200px cap clipped it mid-card. Extend
       the rail by the same offset so it runs to the real viewport edge (the
       section's overflow:hidden trims it there). Only the rail is extended;
       the text, button and arrows stay inside the centered row. */
    .journey-cards {
      margin-inline-end: calc(-86px - max(0px, (100vw - 1372px) / 2)) !important;
    }
    /* Keep the arrows aligned with the end of the extended rail, as they are
       below 1920px. The controls are dir="ltr" (fixed arrow order), so use
       physical sides: right in English, left in Arabic. */
    .journey-scroll-controls {
      margin-right: calc(-86px - max(0px, (100vw - 1372px) / 2)) !important;
    }
    html[dir='rtl'] .journey-scroll-controls {
      margin-right: 0 !important;
      margin-left: calc(-86px - max(0px, (100vw - 1372px) / 2)) !important;
    }
    /* Cap the video/text column so it centers like the other sections. The
       rider deliberately stays out of this box (its containing block is
       still the full-width section, and the base rule's inset-inline-end:0
       already applies) so it keeps bleeding off the true right edge of the
       viewport, mirroring journey-rider's bleed off the left edge. */
    .home-about-inner {
      max-width: 1200px !important;
      margin-inline: auto !important;
    }
    /* The hero's background image is already full-bleed via cover, so it
       doesn't need capping — only the floating text box's left position.
       It was pinned near the raw edge (clamp maxing out at 96px) while
       every section below it now aligns its text to the left edge of a
       centered 1200px column; match that same edge here so the page reads
       with one consistent left margin as you scroll past the hero. */
    .home-page .home-hero-content {
      inset-inline-start: calc(86px + max(0px, (100vw - 1372px) / 2)) !important;
    }
  }
`;

function useHomePageStyles() {
  useEffect(() => {
    // Only the webfont link needs to be injected imperatively — loading it a
    // beat late just means a font swap, not a layout flash. The page's own
    // CSS is rendered inline via <style>{CSS}</style> in Home() below so it's
    // present in the very first paint (see the ticker-icon flash this used
    // to cause when it was injected here instead, after mount).
    const fontLink = document.createElement("link");
    fontLink.rel = "stylesheet";
    fontLink.href =
      "https://fonts.googleapis.com/css2?family=Noto+Sans+Arabic:wght@400;500;600;700&display=swap";
    fontLink.dataset.pageStyle = "home";

    document.head.appendChild(fontLink);

    return () => {
      fontLink.remove();
    };
  }, []);
}

/* ─── SVG Assets ─────────────────────────────────────────────────────────────*/

function ADCCLogo({ size = 1, light = false }) {
  const color = light ? "#ffffff" : "#000000";
  const subColor = light ? "rgba(255,255,255,0.7)" : "#333";
  return (
    <svg
      width={180 * size}
      height={75.6 * size}
      viewBox="0 0 180 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <text
        x="0"
        y="52"
        fontFamily="'Arial Black', sans-serif"
        fontWeight="900"
        fontSize="46"
        fill={color}
        letterSpacing="-1"
      >
        AB
      </text>
      <circle
        cx="102"
        cy="34"
        r="16"
        fill="none"
        stroke={color}
        strokeWidth="3.5"
      />
      <circle cx="102" cy="34" r="4.5" fill={color} />
      <line
        x1="102"
        y1="18"
        x2="102"
        y2="50"
        stroke={color}
        strokeWidth="1.5"
      />
      <line x1="86" y1="34" x2="118" y2="34" stroke={color} strokeWidth="1.5" />
      <line
        x1="90.7"
        y1="22.7"
        x2="113.3"
        y2="45.3"
        stroke={color}
        strokeWidth="1.2"
      />
      <line
        x1="113.3"
        y1="22.7"
        x2="90.7"
        y2="45.3"
        stroke={color}
        strokeWidth="1.2"
      />
      <circle
        cx="138"
        cy="34"
        r="16"
        fill="none"
        stroke={color}
        strokeWidth="3.5"
      />
      <circle cx="138" cy="34" r="4.5" fill={color} />
      <line
        x1="138"
        y1="18"
        x2="138"
        y2="50"
        stroke={color}
        strokeWidth="1.5"
      />
      <line
        x1="122"
        y1="34"
        x2="154"
        y2="34"
        stroke={color}
        strokeWidth="1.5"
      />
      <line
        x1="126.7"
        y1="22.7"
        x2="149.3"
        y2="45.3"
        stroke={color}
        strokeWidth="1.2"
      />
      <line
        x1="149.3"
        y1="22.7"
        x2="126.7"
        y2="45.3"
        stroke={color}
        strokeWidth="1.2"
      />
      <text
        x="92"
        y="52"
        fontFamily="'Arial Black', sans-serif"
        fontWeight="900"
        fontSize="46"
        fill={color}
        letterSpacing="-1"
      >
        HABI
      </text>
      <text
        x="6"
        y="70"
        fontFamily="Arial, sans-serif"
        fontSize="10"
        fill={subColor}
        letterSpacing="1.5"
      >
        AD CYCLING CLUB
      </text>
      <text
        x="88"
        y="70"
        fontFamily="Arial, sans-serif"
        fontSize="9"
        fill={subColor}
        letterSpacing="0.5"
      >
        نادي أبوظبي للدراجات
      </text>
    </svg>
  );
}

function CloudyIcon() {
  return (
    <svg width="37" height="37" viewBox="0 0 37 37" fill="none">
      <circle cx="15" cy="13" r="5" fill="#F5A623" />
      <line
        x1="15"
        y1="5"
        x2="15"
        y2="8"
        stroke="#F5A623"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="15"
        y1="18"
        x2="15"
        y2="21"
        stroke="#F5A623"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="7"
        y1="13"
        x2="10"
        y2="13"
        stroke="#F5A623"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="20"
        y1="13"
        x2="23"
        y2="13"
        stroke="#F5A623"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <line
        x1="9.5"
        y1="7.5"
        x2="11.6"
        y2="9.6"
        stroke="#F5A623"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <line
        x1="20.5"
        y1="7.5"
        x2="18.4"
        y2="9.6"
        stroke="#F5A623"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M13 26 Q13 21 19 21 Q20 16 26 18 Q32 18 32 24 Q32 30 22 30 Q10 30 10 26 Q10 22 15 22 Q13 24 13 26Z"
        fill="white"
        stroke="#b0bec5"
        strokeWidth="1.2"
      />
    </svg>
  );
}

function CyclingIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
      <circle
        cx="8"
        cy="22"
        r="5"
        fill="none"
        stroke="#019839"
        strokeWidth="2"
      />
      <circle
        cx="24"
        cy="22"
        r="5"
        fill="none"
        stroke="#019839"
        strokeWidth="2"
      />
      <circle cx="19" cy="10" r="2" fill="#019839" />
      <path
        d="M19 12 L16 18 L8 22"
        stroke="#019839"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M19 12 L24 22"
        stroke="#019839"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M13 18 L24 18"
        stroke="#019839"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ─── QR Code placeholder ───────────────────────────────────────────────────*/
function QRCodePlaceholder() {
  return <img src="/images/barcode.png" className="" />;
}

/* ─── HEADER ─────────────────────────────────────────────────────────────────*/
function Header() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const navLinks = [
    { label: t("public.nav.aboutUs"), href: "#about" },
    { label: t("public.nav.events"), href: "/events" },
    { label: t("public.nav.community"), href: "#community", active: true },
    { label: t("public.nav.challenges"), href: "/challenges" },
    { label: t("public.nav.tracks"), href: "#platform" },
  ];
  return (
    <header
      className="home-header"
      style={{
        width: "100%",
        height: 134,
        background: "#ffffff",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 86px",
        flexShrink: 0,
        position: "relative",
        zIndex: 10,
      }}
    >
      <div
        className="home-logo-wrap"
        style={{ width: 180, height: 75.6, flexShrink: 0 }}
      >
        <ADCCLogo />
      </div>
      <nav
        className="home-main-nav"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 48,
          position: "absolute",
          left: "50%",
          transform: "translateX(-50%)",
        }}
      >
        {navLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            className="hover-green"
            style={{
              fontFamily: "'Bebas Kai', sans-serif",
              fontWeight: 500,
              fontSize: 20,
              lineHeight: "27px",
              color: link.active ? "#019839" : "#000",
              textDecoration: "none",
              whiteSpace: "nowrap",
              transition: "color 0.2s",
            }}
          >
            {link.label}
          </a>
        ))}
      </nav>
      <div
        className="home-header-actions"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 16,
          flexShrink: 0,
        }}
      >
        <CloudyIcon />
        <span
          className="home-language"
          style={{
            fontFamily: "'Bebas Kai', sans-serif",
            fontWeight: 500,
            fontSize: 17,
            color: "#000",
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          {t("public.language.english")}
        </span>
        <AnimatedButton
          onClick={() => setMenuOpen((v) => !v)}
          showArrow={false}
          className="home-menu-button w-[101px]"
          style={{ background: menuOpen ? "#017a2e" : undefined }}
        >
          {t("public.auth.menu")}
        </AnimatedButton>
      </div>
    </header>
  );
}

/* ─── HERO ───────────────────────────────────────────────────────────────────*/
function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);
  return reduced;
}

/** Cross-fading banner images. Pauses while the tab is hidden and for reduced-motion users. */
function HeroCarousel({
  images,
  intervalSeconds,
}: {
  images: string[];
  intervalSeconds: number;
}) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  // Keep the index valid if the slide list changes (e.g. locale switch).
  useEffect(() => {
    setActive((i) => (i < images.length ? i : 0));
  }, [images.length]);

  useEffect(() => {
    if (reducedMotion || paused || images.length < 2) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setActive((i) => (i + 1) % images.length);
      }
    }, Math.max(3, intervalSeconds) * 1000);
    return () => window.clearInterval(id);
  }, [reducedMotion, paused, images.length, intervalSeconds, active]);

  return (
    <div
      className="home-hero-media"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {images.map((src, i) => (
        <div
          key={`${i}-${src}`}
          className={`home-hero-slide${i === active ? " is-active" : ""}`}
          style={{ backgroundImage: `url('${src}')` }}
          aria-hidden
        />
      ))}
      <div className="home-hero-dots" role="group" aria-label={t("public.home.hero.slidesLabel")}>
        {images.map((_, i) => (
          <button
            key={i}
            type="button"
            className={`home-hero-dot${i === active ? " is-active" : ""}`}
            aria-label={t("public.home.hero.goToSlide", { n: i + 1 })}
            aria-current={i === active ? "true" : undefined}
            onClick={() => setActive(i)}
          />
        ))}
      </div>
    </div>
  );
}

/** Muted looping banner video; reduced-motion users get the poster image only. */
function HeroVideo({ src, poster }: { src: string; poster: string }) {
  const reducedMotion = usePrefersReducedMotion();
  if (reducedMotion) {
    return poster ? (
      <div
        className="home-hero-media home-hero-slide is-active"
        style={{ backgroundImage: `url('${poster}')` }}
        aria-hidden
      />
    ) : null;
  }
  return (
    <video
      key={src}
      className="home-hero-media home-hero-video"
      src={src}
      poster={poster || undefined}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
    />
  );
}

function HeroSection() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { locale } = useLocale();
  const banner = useHomeBanner();
  const isAr = locale === "ar";

  const heroImage = banner
    ? (isAr && banner.imageAr) || banner.imageEn
    : "";

  // Selected banner type; falls back to the static image when the chosen
  // type has no usable media (e.g. a carousel with fewer than 2 images).
  const carouselImages = useMemo(
    () =>
      (banner?.slides ?? [])
        .map((s) => (isAr && s.imageAr) || s.imageEn)
        .filter(Boolean),
    [banner, isAr],
  );
  const mode =
    banner?.mode === "carousel" && carouselImages.length >= 2
      ? "carousel"
      : banner?.mode === "video" && banner.videoUrl
        ? "video"
        : "static";
  const lines = banner && !banner.hideText
    ? (isAr
        ? [banner.titleLine1Ar, banner.titleLine2Ar]
        : [banner.titleLine1En, banner.titleLine2En]
      ).filter((line) => line.trim())
    : [];
  const showButtons = Boolean(banner && !banner.hideText);

  const lineVariants = {
    hidden: { y: "120%", opacity: 0 },
    visible: { y: "0%", opacity: 1 },
  };

  return (
    <section className={`home-hero public-hero-bleed home-hero--${mode}`}>
      {mode === "carousel" ? (
        <HeroCarousel
          images={carouselImages}
          intervalSeconds={banner?.intervalSeconds ?? 5}
        />
      ) : mode === "video" && banner ? (
        <HeroVideo
          src={banner.videoUrl}
          poster={banner.videoPoster || heroImage}
        />
      ) : (
        <div
          className="home-hero-bg"
          style={heroImage ? { backgroundImage: `url('${heroImage}')` } : undefined}
          aria-hidden
        />
      )}
      <div className="home-hero-content">
        {lines.length > 0 && (
          <motion.h1
            key={`${locale}-${lines.join("|")}`}
            className="home-hero-title"
            initial="hidden"
            animate="visible"
            variants={{
              visible: {
                transition: { staggerChildren: 0.12 },
              },
            }}
          >
            {lines.map((line, lineIndex) => (
              <span key={lineIndex} className="home-hero-title-line">
                <motion.span
                  className="inline-block"
                  variants={lineVariants}
                  transition={{
                    duration: 0.7,
                    delay: lineIndex * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {line}
                </motion.span>
              </span>
            ))}
          </motion.h1>
        )}
        {showButtons && (
          <div className="home-hero-actions">
            <AnimatedButton
              showArrow={false}
              size="default"
              className="home-hero-download-btn"
              onClick={() =>
                document
                  .getElementById("start-your-ride")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              {t("public.home.hero.downloadApp")}{" "}
              <img
                src="/img/download-gif.gif"
                alt=""
                aria-hidden="true"
                style={{
                  width: 20,
                  height: 20,
                  display: "inline-block",
                  verticalAlign: "middle",
                }}
              />
            </AnimatedButton>
            <button
              className="hero-explore-btn"
              onClick={() => navigate("/tracks")}
            >
              <span className="hero-explore-btn-inner">
                {t("public.home.hero.exploreTracks")}

                <img
                  src="/img/explore.svg"
                  alt=""
                  aria-hidden="true"
                  width={28}
                  height={28}
                  className="hero-explore-btn-icon"
                />
              </span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/* ─── STATS TICKER ───────────────────────────────────────────────────────────*/
function StatsTicker() {
  const { visible, list, pickItem } = useHomeSection("stats");
  const items = list("items")
    .map((item) => pickItem(item, "text"))
    .filter((text) => text.trim());

  if (!visible || items.length === 0) return null;

  const renderItem = (text: string, index: number, itemKey: string) => {
    const item = TICKER_STYLES[index % TICKER_STYLES.length];
    const { Icon } = item;
    const iconColor = item.dark ? "#ffffff" : "#000000";

    return (
      <div
        className="home-ticker-item"
        key={itemKey}
        style={{ background: item.bg }}
      >
        <span className={`home-ticker-icon ${item.iconClass}`}>
          <Icon
            color={iconColor}
            strokeWidth={2}
            aria-hidden
            className="h-full w-full"
          />
        </span>
        <span
          className={`home-ticker-text ${item.textClass} ${
            item.dark ? "home-ticker-text--dark" : "home-ticker-text--light"
          }`}
        >
          {text}
        </span>
      </div>
    );
  };

  return (
    <div className="home-ticker" aria-label={items[0]}>
      <div className="home-ticker-track">
        {items.map((text, index) => renderItem(text, index, `ticker-a-${index}`))}
        {items.map((text, index) => renderItem(text, index, `ticker-b-${index}`))}
      </div>
    </div>
  );
}

function scrambleText(element: HTMLElement, finalText: string, speed = 2) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890";
  let iteration = 0;

  const interval = setInterval(() => {
    element.innerText = finalText
      .split("")
      .map((letter, index) => {
        if (index < iteration) {
          return finalText[index];
        }

        return chars[Math.floor(Math.random() * chars.length)];
      })
      .join("");

    if (iteration >= finalText.length) {
      clearInterval(interval);
    }

    iteration += 1 / 2;
  }, speed);
}

/* ─── CYCLING JOURNEY ────────────────────────────────────────────────────────*/
function CyclingJourneySection() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { locale } = useLocale();
  const textRef = useRef<HTMLParagraphElement | null>(null);
  const cardsRef = useRef<HTMLDivElement | null>(null);
  const [cardsVisible, setCardsVisible] = useState(false);

  const scrollCards = (direction: "left" | "right") => {
    const el = cardsRef.current;
    if (!el) return;
    el.scrollBy({
      left: direction === "right" ? 300 : -300,
      behavior: "smooth",
    });
  };
  const { visible, pick, pickItem, list, value } = useHomeSection("journey");
  const titleLine1 = pick("titleLine1");
  const titleLine2 = pick("titleLine2");
  const journeyText = pick("text");
  const buttonLabel = pick("buttonLabel");
  const riderImage = pick("riderImage");
  const cards = list("cards").map((card) => ({
    label: pickItem(card, "label"),
    bg: "#777777",
    img: card.image,
    to: card.link,
  }));

  useEffect(() => {
    const cardsEl = cardsRef.current;
    if (!cardsEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setCardsVisible(true);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );

    observer.observe(cardsEl);

    return () => observer.disconnect();
  }, [journeyText, locale, visible]);

  if (!visible) return null;

  return (
    <section className="journey-section">
      {/* Wraps copy + content so the row can be width-capped and centered
          on ultra-wide screens while the rider image stays anchored to the
          left edge of that row (it's positioned relative to journey-copy,
          not the viewport). */}
      <div className="journey-inner">
      <div className="journey-copy">
        <motion.h2
          className="journey-title"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={{
            visible: {
              transition: {
                staggerChildren: 0.12,
              },
            },
          }}
        >
          {[titleLine1, titleLine2].filter((line) => line.trim()).map((line, lineIndex) => (
            <span key={lineIndex} className="journey-title-line">
              <motion.span
                className="inline-block"
                variants={{
                  hidden: { y: "120%", opacity: 0 },
                  visible: { y: "0%", opacity: 1 },
                }}
                transition={{
                  duration: 0.7,
                  delay: lineIndex * 0.08,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                {line}
              </motion.span>
            </span>
          ))}
        </motion.h2>
        {riderImage && (
        <motion.div
          className="journey-rider"
          initial={{ opacity: 0, x: -150 }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={{
            duration: 1.2,
            ease: "easeOut",
          }}
          viewport={{ once: true }}
        >
          <img
            src={riderImage}
            alt={t("public.home.journey.riderAlt")}
          />
        </motion.div>
        )}
      </div>
      <div className="journey-content">
        <div
          ref={cardsRef}
          className={`journey-cards${cardsVisible ? " is-visible" : ""}`}
        >
          {cards.map((card, i) => (
            <div
              key={i}
              className="card-hover journey-card"
              style={{ background: card.bg }}
              onClick={() => openHomeLink(navigate, card.to)}
            >
              <span className="journey-card-label">{card.label}</span>
              <div className="journey-card-arrow">
                <svg
                  width="22"
                  height="21"
                  viewBox="0 0 22 21"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M0.0706041 0.991062C-0.0968 0.65028 0.0437048 0.2383 0.384531 0.0708523C0.57024 -0.0203685 0.7871 -0.0231189 0.975044 0.0633755L21.5999 9.5587C21.9448 9.71751 22.0956 10.1258 21.9368 10.4707C21.8683 10.6196 21.7487 10.7391 21.5999 10.8077L0.975042 20.303C0.630135 20.4618 0.221851 20.311 0.0630398 19.9661C-0.0235404 19.778 -0.0207919 19.561 0.0705148 19.3753L4.58959 10.1832L0.0706041 0.991062Z"
                    fill="#C12D32"
                  />
                </svg>
              </div>
              {/* <div className="journey-card-image">
                <img src={card.img} alt={card.label.replace('\n', ' ')} />
              </div> */}
              {card.img && (
              <div className="journey-card-image adcc-image adcc-image--fill adcc-image--strong">
                <img
                  className="adcc-image__img"
                  src={card.img}
                  alt={card.label.replace("\n", " ")}
                  style={{
                    animation: cardsVisible
                      ? `imageExpand 1.8s cubic-bezier(0.2, 0.8, 0.2, 1) ${i * 0.18}s forwards`
                      : "none",
                    opacity: 0,
                  }}
                />
              </div>
              )}
            </div>
          ))}
        </div>
        {/* Physical left / right buttons: kept in left-to-right order in Arabic too,
            so each arrow points the way it scrolls. */}
        <div className="journey-scroll-controls" dir="ltr">
          <button
            className="journey-scroll-btn"
            onClick={() => scrollCards("left")}
            aria-label={t("public.home.journey.scrollLeft")}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 22 21"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              style={{ transform: "scaleX(-1)" }}
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M0.0706041 0.991062C-0.0968 0.65028 0.0437048 0.2383 0.384531 0.0708523C0.57024 -0.0203685 0.7871 -0.0231189 0.975044 0.0633755L21.5999 9.5587C21.9448 9.71751 22.0956 10.1258 21.9368 10.4707C21.8683 10.6196 21.7487 10.7391 21.5999 10.8077L0.975042 20.303C0.630135 20.4618 0.221851 20.311 0.0630398 19.9661C-0.0235404 19.778 -0.0207919 19.561 0.0705148 19.3753L4.58959 10.1832L0.0706041 0.991062Z"
                fill="#000"
              />
            </svg>
          </button>
          <button
            className="journey-scroll-btn"
            onClick={() => scrollCards("right")}
            aria-label={t("public.home.journey.scrollRight")}
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 22 21"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M0.0706041 0.991062C-0.0968 0.65028 0.0437048 0.2383 0.384531 0.0708523C0.57024 -0.0203685 0.7871 -0.0231189 0.975044 0.0633755L21.5999 9.5587C21.9448 9.71751 22.0956 10.1258 21.9368 10.4707C21.8683 10.6196 21.7487 10.7391 21.5999 10.8077L0.975042 20.303C0.630135 20.4618 0.221851 20.311 0.0630398 19.9661C-0.0235404 19.778 -0.0207919 19.561 0.0705148 19.3753L4.58959 10.1832L0.0706041 0.991062Z"
                fill="#000"
              />
            </svg>
          </button>
        </div>
        <div>
          {/* <p className="journey-text">Choose how you want to ride with ADCC. Discover routes, join challenges, and be part of a growing cycling community.</p> */}
          <p ref={textRef} className="journey-text">
            {journeyText}
          </p>
          {buttonLabel && (
            <AnimatedButton
              onClick={() => openHomeLink(navigate, value("buttonLink"))}
              className="journey-button"
            >
              {buttonLabel}
            </AnimatedButton>
          )}
        </div>
      </div>
      </div>
    </section>
  );
}

/* ─── APP SECTION ────────────────────────────────────────────────────────────*/
function AppSection() {
  const phoneRef = useRef<HTMLDivElement | null>(null);
  const [phoneVisible, setPhoneVisible] = useState(false);
  const { t } = useTranslation();
  const { isRtl } = useLocale();
  const _appTitleWordsRaw = t("public.home.app.titleWords", {
    returnObjects: true,
  });
  const appTitleWords: string[] = Array.isArray(_appTitleWordsRaw)
    ? _appTitleWordsRaw
    : [];
  const _dlRaw = t("public.home.app.downloadLabelWords", {
    returnObjects: true,
  });
  const downloadLabelWords: string[] = Array.isArray(_dlRaw) ? _dlRaw : [];
  const downloadLine1 = downloadLabelWords.slice(0, 1);
  const downloadLine2 = downloadLabelWords.slice(1);
  const { visible, pick, pickItem, list, value } = useHomeSection("app");
  const features = list("features").map((feature) => ({
    icon: feature.icon,
    label: pickItem(feature, "label"),
  }));
  const logoImage = value("logoImage");
  const phoneImage = value("phoneImage");

  useEffect(() => {
    const phoneEl = phoneRef.current;
    if (!phoneEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setPhoneVisible(true);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );

    observer.observe(phoneEl);

    return () => observer.disconnect();
  }, [visible]);

  if (!visible) return null;

  return (
    <section
      id="app"
      className="home-app-section"
      style={{
        backgroundImage: "url('/images/bg1.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        width: "100%",
        padding: "140px 86px 80px",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Wraps the copy/phone/features row so it can be width-capped and
          centered on ultra-wide screens while the background above stays
          full-bleed. */}
      <div
        className="home-app-inner"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 60,
          width: "100%",
        }}
      >
      {/* Left: Title + Download label + QR + Store buttons */}
      <div
        className="home-app-copy"
        style={{
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
        }}
      >
        {logoImage && (
          <img
            src={logoImage}
            alt="Darraja"
            style={{
              display: "block",
              width: 180,
              height: "auto",
              objectFit: "contain",
              marginBottom: 24,
            }}
          />
        )}

        <h2
          className="home-app-title overflow-hidden"
          style={{
            fontFamily: "'Bebas Kai', sans-serif",
            fontSize: 58,
            lineHeight: 1.05,
            textTransform: "uppercase",
            color: "#8F2888",
            marginBottom: 20,
            maxWidth: 430,
            whiteSpace: "pre-line",
          }}
        >
          {pick("headline")}
        </h2>

        <p
          className="home-download-label overflow-hidden font-satoshi"
          style={{
            fontWeight: 700,
            fontSize: 20,
            color: "#000",
            textTransform: "uppercase",
            marginBottom: 60,
            lineHeight: 1.3,
            maxWidth: 360,
          }}
        >
          {pick("tagline")}
        </p>

        <p
          className="font-satoshi home-app-download-label"
          style={{
            marginTop: "auto",
            marginBottom: 14,
            fontWeight: 700,
            fontSize: 20,
            color: "#000",
            textTransform: "uppercase",
            lineHeight: 1.2,
          }}
        >
          {pick("downloadLabel")}
        </p>

        <div
          className="home-store-buttons"
          style={{ display: "flex", gap: 12, flexWrap: "wrap" }}
        >
          <AppStoreButton type="google" />
          <AppStoreButton type="apple" />
        </div>
      </div>

      {/* Center: Phone mockup */}
      <div
        ref={phoneRef}
        className={`app-phone-stage home-phone-stage${phoneVisible ? " is-visible" : ""}`}
        style={{
          flex: "1 1 auto",
          position: "relative",
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          minHeight: 520,
        }}
      >
        {phoneImage && (
        <img
          src={phoneImage}
          alt={t("public.home.app.phoneAlt")}
          style={{
            display: "block",
            width: "80%",
            maxWidth: "none",
            height: "auto",
            objectFit: "contain",
            opacity: 1,
            position: "relative",
            zIndex: 1,
          }}
        />
        )}
      </div>

      {/* Right: Feature list */}
      <div
        className="home-feature-list"
        style={{
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          gap: 48,
        }}
      >
        {features.map((f, i) => (
          <div
            key={i}
            className="app-feature"
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: 16,
              cursor: "default",
              flexDirection: "column",
            }}
          >
            <div
              className="feature-icon"
              style={{
                width: 44,
                height: 44,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {f.icon && <img
                src={f.icon}
                alt={f.label.replace("\n", " ")}
                style={{ filter: "brightness(0)" }}
              />}
            </div>
            <span
              className="font-satoshi"
              style={{
                fontWeight: 700,
                fontSize: 16,
                color: "#000",
                textTransform: "uppercase",
                lineHeight: 1.2,
                whiteSpace: "pre-line",
              }}
            >
              {f.label}
            </span>
          </div>
        ))}
      </div>
      </div>
    </section>
  );
}

/* ─── PARTNERS ──────────────────────────────────────────────────────────────*/

// Shown only if the partners API can't be reached; the live list is managed
// from the dashboard (Partners page).
const FALLBACK_PARTNERS = [
  { name: "Partner 1", logo: "/images/logos/logo1.png" },
  { name: "Partner 2", logo: "/images/logos/logo2.png" },
  { name: "Partner 5", logo: "/images/logos/logo5.png" },
  { name: "Partner 6", logo: "/images/logos/logo6-v1.png" },
  { name: "Partner 6 v2", logo: "/images/logos/logo6-v2.png" },
  { name: "Partner 7", logo: "/images/logos/logo7.png" },
  { name: "Partner 8", logo: "/images/logos/logo8.png" },
];

// Minimum width (px) one half of the marquee track must reach so the
// translateX(-50%) loop never runs out of content on very wide/ultra-wide
// monitors (the loop was only duplicated once, which is narrower than the
// viewport above ~1920px and made the animation visibly stall/gap).
const MARQUEE_MIN_HALF_WIDTH = 6000;
const PARTNER_CARD_WIDTH_ESTIMATE = 274; // 250px card + 24px gap
const FEED_CARD_WIDTH_ESTIMATE = 430; // clamp(280px, 32vw, 409px) card + 20px gap

function PartnersSection() {
  const section = useHomeSection("partners");
  const [partners, setPartners] = useState<{ name: string; logo: string }[]>(
    [],
  );

  useEffect(() => {
    let cancelled = false;
    getPartners(true)
      .then((list) => {
        if (!cancelled) setPartners(list);
      })
      .catch(() => {
        if (!cancelled) setPartners(FALLBACK_PARTNERS);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!section.visible || partners.length === 0) return null;

  const repeatCount = Math.max(
    1,
    Math.ceil(
      MARQUEE_MIN_HALF_WIDTH / (partners.length * PARTNER_CARD_WIDTH_ESTIMATE),
    ),
  );
  const half = Array.from({ length: repeatCount }, () => partners).flat();
  // Duplicated so the marquee track can loop seamlessly (translateX -50%).
  const marqueeLogos = [...half, ...half];

  return (
    <section id="partners" className="home-partners-section">
      <h2 className="home-partners-title">{section.pick("title")}</h2>
      <p className="home-partners-subtitle">{section.pick("subtitle")}</p>
      <div className="home-partners-marquee">
        <div className="home-partners-track">
          {marqueeLogos.map((partner, i) => (
            <div key={`${partner.name}-${i}`} className="home-partner-card">
              <img
                src={partner.logo}
                alt={partner.name}
                loading="lazy"
                onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                  const img = e.currentTarget;
                  img.style.display = "none";
                  const parent = img.parentElement;
                  if (
                    parent &&
                    !parent.querySelector(".home-partner-fallback")
                  ) {
                    const span = document.createElement("span");
                    span.className = "home-partner-fallback";
                    span.textContent = partner.name;
                    parent.appendChild(span);
                  }
                }}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── BOOK YOUR VENUE ───────────────────────────────────────────────────────*/

function BookVenueSection() {
  const { visible, pick, pickItem, list, value } = useHomeSection("venue");
  const [eventsCard, spacesCard] = list("cards");
  const venueImage = value("image");
  const buttonLabel = pick("buttonLabel");
  const buttonLink = value("buttonLink");

  if (!visible) return null;

  return (
    <section id="book-venue" className="home-venue-section">
      <h2 className="home-venue-title">
        {pick("title1")}
        <br />
        {pick("title2")}
      </h2>

      <div className="home-venue-grid">
        <div className="home-venue-image-card">
          {venueImage && <img src={venueImage} alt={pick("imageTitle")} />}
          <div className="home-venue-image-overlay" />
          <div className="home-venue-image-caption">
            <h3>{pick("imageTitle")}</h3>
            <p>{pick("imageSubtitle")}</p>
          </div>
        </div>

        <div className="home-venue-content">
          <div className="home-venue-cards">
            <div className="home-venue-card">
              {/* An icon uploaded in Pages replaces the built-in one */}
              {eventsCard?.icon ? (
                <img
                  src={eventsCard.icon}
                  alt=""
                  className="home-venue-card-icon"
                  style={{ objectFit: "contain" }}
                />
              ) : (
                <CalendarDays
                  className="home-venue-card-icon"
                  strokeWidth={1.75}
                />
              )}
              <h4>{eventsCard ? pickItem(eventsCard, "title") : ""}</h4>
              <p>{eventsCard ? pickItem(eventsCard, "text") : ""}</p>
            </div>
            <div className="home-venue-card">
              {spacesCard?.icon ? (
                <img
                  src={spacesCard.icon}
                  alt=""
                  className="home-venue-card-icon"
                  style={{ objectFit: "contain" }}
                />
              ) : (
                <Users className="home-venue-card-icon" strokeWidth={1.75} />
              )}
              <h4>{spacesCard ? pickItem(spacesCard, "title") : ""}</h4>
              <p>{spacesCard ? pickItem(spacesCard, "text") : ""}</p>
            </div>
          </div>

          <p className="home-venue-text">{pick("text")}</p>

          {buttonLabel && buttonLink && (
            <AnimatedButton
              className="home-venue-book-btn"
              href={buttonLink}
              {...(/^https?:\/\//i.test(buttonLink)
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
            >
              {buttonLabel}
            </AnimatedButton>
          )}
        </div>
      </div>
    </section>
  );
}

/* ─── VOICES FROM THE COMMUNITY (FEED) ──────────────────────────────────────*/

function feedAuthorName(post: FeedPost): string {
  if (typeof post.createdBy === "string") return post.createdBy;
  return post.createdBy?.fullName ?? "ADCC Rider";
}

function feedAuthorAvatar(post: FeedPost): string | null {
  if (typeof post.createdBy === "string") return null;
  return post.createdBy?.profileImage ?? null;
}

const FEED_SAMPLE_IMAGES = [
  "/images/journey-1.png",
  "/images/journey-2.png",
  "/images/journey-3.png",
];

interface FeedCardData {
  key: string;
  quote: string;
  name: string;
  avatar: string | null;
  bg: string | null;
  video: string | null;
}

function FeedSection() {
  const { t } = useTranslation();
  const section = useHomeSection("feed");
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await getPublicFeedPosts({ limit: 12 });
        if (!alive) return;
        setPosts(
          data.filter(
            (p: FeedPost) => (p.description || p.title || "").trim().length > 0,
          ),
        );
      } catch {
        if (alive) setPosts([]);
      } finally {
        if (alive) setLoaded(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Content is driven entirely by the moderation backend (GET /v1/feed —
  // approved posts only). No static fallback: while the request is in flight
  // we show a skeleton, and if there are no approved posts the section hides.
  const cards: FeedCardData[] = posts.map((post: FeedPost, i: number) => ({
    key: post._id ?? post.id ?? `post-${i}`,
    quote: post.description || post.title || "",
    name: feedAuthorName(post),
    avatar: feedAuthorAvatar(post),
    bg: post.image ?? FEED_SAMPLE_IMAGES[i % FEED_SAMPLE_IMAGES.length],
    video: post.video ?? null,
  }));

  const showSkeleton = !loaded && cards.length === 0;

  if (!section.visible || (!showSkeleton && cards.length === 0)) return null;

  const renderCard = (card: FeedCardData | null, key: string, dup = false) => (
    <article
      key={key}
      className={`home-feed-card${card ? "" : " is-skeleton"}${
        dup ? " is-feed-dup" : ""
      }`}
      aria-hidden={card && !dup ? undefined : true}
    >
      {card?.video ? (
        <video
          className="home-feed-card-bg"
          src={card.video}
          poster={card.bg ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
        />
      ) : card?.bg ? (
        <img
          className="home-feed-card-bg"
          src={card.bg}
          alt=""
          loading="lazy"
        />
      ) : (
        <div className="home-feed-card-bg home-feed-card-bg--fallback" />
      )}
      <div className="home-feed-card-overlay" />
      <div className="home-feed-card-body">
        {card?.quote ? <p className="home-feed-quote">“{card.quote}”</p> : null}
        {card ? (
          <div className="home-feed-author">
            <span className="home-feed-avatar">
              {card.avatar ? (
                <img src={card.avatar} alt={t("public.home.feed.avatarAlt")} />
              ) : (
                <UserRound size={18} />
              )}
            </span>
            <span className="home-feed-author-name">{card.name}</span>
          </div>
        ) : null}
      </div>
    </article>
  );

  return (
    <section id="feed" className="home-feed-section">
      <div className="home-feed-head">
        <h2 className="home-feed-title">{section.pick("title")}</h2>
        <p className="home-feed-subtitle">{section.pick("subtitle")}</p>
      </div>

      <div className="home-feed-rail">
        <div className={`home-feed-track${showSkeleton ? " is-static" : ""}`}>
          {showSkeleton
            ? [null, null, null].map((_, i) =>
                renderCard(null, `skeleton-${i}`),
              )
            : (() => {
                // Repeat the real cards enough times that one half of the
                // track is always wider than even an ultra-wide viewport,
                // then duplicate that half so the marquee loops seamlessly
                // (translateX -50%). With only a handful of cards, a single
                // copy is narrower than the screen above ~1920px, which made
                // the loop visibly stall/gap before restarting.
                const repeatCount = Math.max(
                  1,
                  Math.ceil(
                    MARQUEE_MIN_HALF_WIDTH /
                      (cards.length * FEED_CARD_WIDTH_ESTIMATE),
                  ),
                );
                const half = Array.from({ length: repeatCount }, () => cards).flat();
                // Only the first pass over the real cards stays announced to
                // screen readers; every filler/duplicate repeat is hidden.
                return [
                  ...half.map((card, i) =>
                    renderCard(card, `${card.key}-r${i}`, i >= cards.length),
                  ),
                  ...half.map((card, i) =>
                    renderCard(card, `${card.key}-r${i}-dup`, true),
                  ),
                ];
              })()}
        </div>
      </div>
    </section>
  );
}

/* ─── COMMUNITY / EAT SLEEP BIKE ────────────────────────────────────────────*/

function CommunitySection() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { visible, pick, value } = useHomeSection("community");
  const buttonLabel = pick("buttonLabel");

  const icons = [
    {
      icon: "/images/vegetabl.gif",
      label: t("public.home.community.icons.eat"),
    },
    {
      icon: "/images/moon-night.gif",
      label: t("public.home.community.icons.sleep"),
    },
    {
      icon: "/images/cycling.gif",
      label: t("public.home.community.icons.bike"),
    },
    {
      icon: "/images/sync.gif",
      label: t("public.home.community.icons.repeat"),
    },
  ];

  const lineVariants = {
    hidden: { y: "120%", opacity: 0 },
    visible: { y: "0%", opacity: 1 },
  };

  if (!visible) return null;

  return (
    <section id="community" className="home-community-section">
      <motion.p
        className="home-community-eyebrow"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
      >
        <motion.span
          className="inline-block"
          variants={lineVariants}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {pick("eyebrow")}
        </motion.span>
      </motion.p>

      <motion.h2
        className="home-community-title"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
      >
        <motion.span
          className="inline-block"
          variants={lineVariants}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {pick("title")}
        </motion.span>
      </motion.h2>

      <div className="home-icon-row">
        {icons.map((ic, i) => (
          <React.Fragment key={ic.label}>
            <div className="home-icon-item">
              <img src={ic.icon} alt={ic.label} />
            </div>
            {i < icons.length - 1 && (
              <div className="home-icon-divider" aria-hidden>
                <div className="home-icon-divider-line" />
                <div className="home-icon-divider-dot" />
                <div className="home-icon-divider-line" />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      <motion.p
        className="home-community-subtitle font-satoshi"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
      >
        <motion.span
          className="inline-block"
          variants={lineVariants}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {pick("subtitle")}
        </motion.span>
      </motion.p>

      {buttonLabel && (
        <AnimatedButton
          className="home-community-start-btn"
          onClick={() => openHomeLink(navigate, value("buttonLink"))}
        >
          {buttonLabel}
        </AnimatedButton>
      )}
    </section>
  );
}

/* ─── EXPLORE THE PLATFORM ───────────────────────────────────────────────────*/
function ExplorePlatformSection() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const cardsRef = useRef<HTMLDivElement | null>(null);
  const [cardsVisible, setCardsVisible] = useState(false);
  const { visible, pick, pickItem, list } = useHomeSection("platform");
  const cards = list("cards").map((card) => ({
    tag: pickItem(card, "tag"),
    img: card.image,
    title: pickItem(card, "title"),
    action: pickItem(card, "action"),
    to: card.link,
  }));

  useEffect(() => {
    const cardsEl = cardsRef.current;
    if (!cardsEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setCardsVisible(true);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );

    observer.observe(cardsEl);

    return () => observer.disconnect();
  }, [visible]);

  if (!visible) return null;

  return (
    <section id="platform" className="home-platform-section">
      <motion.h2
        className="home-platform-title"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true }}
        variants={{
          visible: { transition: { staggerChildren: 0.1 } },
        }}
      >
        <motion.span
          className="inline-block"
          variants={{
            hidden: { y: "120%", opacity: 0 },
            visible: { y: "0%", opacity: 1 },
          }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {pick("title")}
        </motion.span>
      </motion.h2>
      <div
        ref={cardsRef}
        className={`platform-cards home-platform-cards${cardsVisible ? " is-visible" : ""}`}
      >
        {cards.map((card, i) => (
          <div
            key={i}
            onClick={() => openHomeLink(navigate, card.to)}
            className="card-hover platform-card home-platform-card"
          >
            {card.img && (
            <div className="home-platform-card-media adcc-image adcc-image--fill adcc-image--strong">
              <img
                className="adcc-image__img home-platform-card-image"
                src={card.img}
                alt={card.title}
                style={{
                  animation: cardsVisible
                    ? `imageExpand 1.8s cubic-bezier(0.2, 0.8, 0.2, 1) ${i * 0.18}s forwards`
                    : "none",
                  opacity: 0,
                }}
              />
            </div>
            )}
            <div className="home-platform-card-overlay" aria-hidden />
            <div className="home-platform-card-tag">
              <span>{card.tag}</span>
            </div>
            <div className="home-platform-card-content">
              <p className="home-platform-card-title">{card.title}</p>
              <span className="home-platform-card-action">{card.action}</span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─── ADCC STORE ─────────────────────────────────────────────────────────────*/
function StoreMarketplaceCarousel({
  images,
  title,
  fallbackImage,
}: {
  images: string[];
  title: string;
  fallbackImage: string;
}) {
  const slides = images.length ? images : [fallbackImage];
  const activeIndex = 0;

  return (
    <div className="store-featured-product-media">
      <img
        className="store-featured-product adcc-image__img"
        src={slides[activeIndex]}
        alt={title}
        onError={(event) => {
          event.currentTarget.onerror = null;
          event.currentTarget.src = fallbackImage;
        }}
      />
    </div>
  );
}

function StoreSection() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const storeRailRef = useRef<HTMLDivElement | null>(null);
  const [storeCardsVisible, setStoreCardsVisible] = useState(false);

  useEffect(() => {
    const railEl = storeRailRef.current;
    if (!railEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setStoreCardsVisible(true);
        observer.disconnect();
      },
      { threshold: 0.35 },
    );

    observer.observe(railEl);

    return () => observer.disconnect();
  }, []);

  return (
    <section id="store" className="home-store-section" hidden>
      <h2 className="home-store-title">{t("public.home.store.title")}</h2>
      <div
        ref={storeRailRef}
        className={`store-rail${storeCardsVisible ? " is-visible" : ""}`}
      >
        {HOME_STORE_PRODUCTS.map((product) => (
          <div
            key={product.id}
            onClick={() =>
              navigate(
                product.variant === "marketplace"
                  ? "/user-marketplace"
                  : "/user-adcc-store",
              )
            }
            className={`store-card store-featured-card store-animated-card${product.variant === "marketplace" ? " is-marketplace" : ""}`}
          >
            <div className="store-featured-icon">
              <img src="/images/users.png" alt="" />
            </div>
            <span className="store-featured-type">{t(product.typeKey)}</span>
            <span className="store-featured-action">
              {t(product.actionKey)}
            </span>
            <h3 className="store-featured-title">{t(product.titleKey)}</h3>
            <p className="store-featured-sub">{t(product.subKey)}</p>
            {product.variant === "marketplace" ? (
              <StoreMarketplaceCarousel
                images={product.images ?? [product.img]}
                title={t(product.titleKey)}
                fallbackImage={HOME_STORE_FALLBACK_IMAGE}
              />
            ) : (
              <div className="store-featured-product-media">
                <img
                  className="store-featured-product adcc-image__img"
                  src={product.img}
                  alt={t(product.titleKey)}
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = HOME_STORE_FALLBACK_IMAGE;
                  }}
                />
              </div>
            )}
            {/* <span className="store-featured-price">{t(product.priceKey)}</span> */}
          </div>
        ))}
      </div>
    </section>
  );
}

function scrambleNumber(element: HTMLElement, finalText: string, speed = 30) {
  const chars = "1234567890+";
  let iteration = 0;

  const interval = setInterval(() => {
    element.innerText = finalText
      .split("")
      .map((letter, index) => {
        if (index < iteration) {
          return finalText[index];
        }

        return chars[Math.floor(Math.random() * chars.length)];
      })
      .join("");

    if (iteration >= finalText.length) {
      clearInterval(interval);
    }

    iteration += 1.5;
  }, speed);
}

/* ─── ABOUT SECTION ──────────────────────────────────────────────────────────*/
function AboutSection() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { isRtl } = useLocale();
  const hasAnimatedStats = useRef(false);
  const aboutRef = useRef<HTMLElement | null>(null);
  const statsRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [aboutVisible, setAboutVisible] = useState(false);
  const { visible, pick, pickItem, list, value } = useHomeSection("about");
  // The first three words sit on the first line, the rest on the second.
  const titleWords = pick("title").split(/\s+/).filter(Boolean);
  const buttonLabel = pick("buttonLabel");
  const riderImage = pick("riderImage");
  const stats = list("stats").map((stat) => ({
    num: pickItem(stat, "value"),
    label: pickItem(stat, "label"),
  }));
  // Read by the scramble animation, which may start before the saved
  // content arrives.
  const latestStats = useRef(stats);
  latestStats.current = stats;

  useEffect(() => {
    const aboutEl = aboutRef.current;
    if (!aboutEl) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        setAboutVisible(true);

        if (!hasAnimatedStats.current) {
          hasAnimatedStats.current = true;

          statsRefs.current.forEach((el, index) => {
            if (el) {
              setTimeout(() => {
                const num = latestStats.current[index]?.num;
                if (num) scrambleNumber(el, num, 25);
              }, index * 180);
            }
          });
        }

        observer.disconnect();
      },
      // { threshold: 0.35 }
      { threshold: 0.1 },
    );

    observer.observe(aboutEl);

    return () => observer.disconnect();
  }, [visible]);

  if (!visible) return null;

  return (
    <section
      ref={aboutRef}
      id="about"
      className={`about-section home-about-section${aboutVisible ? " is-visible" : ""}`}
    >
      {/* Wraps the video + text column so it can be width-capped and
          centered on ultra-wide screens; the rider stays a direct child of
          the section so its own absolute positioning is unaffected. */}
      <div className="home-about-inner">
      <motion.div
        className="home-about-left-image about-left-image adcc-image-group"
        initial={{ opacity: 0, x: isRtl ? 300 : -300 }}
        whileInView={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        viewport={{ once: true }}
      >
        <video
          src="/video/event-1.mp4"
          autoPlay
          muted
          loop
          playsInline
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      </motion.div>
      <div className="home-about-content">
        <motion.h2
          className="home-about-title overflow-hidden"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={{
            visible: {
              transition: {
                staggerChildren: 0.08,
              },
            },
          }}
        >
          {titleWords.slice(0, 3).map((word, index) => (
            <span
              key={index}
              className="home-word-gap inline-block overflow-hidden"
            >
              <motion.span
                className="inline-block"
                variants={{
                  hidden: { y: "120%", opacity: 0 },
                  visible: { y: "0%", opacity: 1 },
                }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              >
                {word}
              </motion.span>
            </span>
          ))}

          {titleWords.length > 3 && (
            <>
              <br />
              {titleWords.slice(3).map((word, index) => (
                <span
                  key={index + 3}
                  className="home-word-gap inline-block overflow-hidden"
                >
                  <motion.span
                    className="inline-block"
                    variants={{
                      hidden: { y: "120%", opacity: 0 },
                      visible: { y: "0%", opacity: 1 },
                    }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </>
          )}
        </motion.h2>
        <p className="home-about-text">{pick("text")}</p>
        <div className="home-about-stats">
          {stats.map((s, i) => (
            <div key={i}>
              <div className="home-about-stat-number">
                <div ref={(el) => (statsRefs.current[i] = el)}>{s.num}</div>
              </div>
              <div className="home-about-stat-label">{s.label}</div>
            </div>
          ))}
        </div>
        {buttonLabel && (
          <AnimatedButton
            className="home-about-read-btn"
            onClick={() => openHomeLink(navigate, value("buttonLink"))}
          >
            {buttonLabel}
          </AnimatedButton>
        )}
      </div>
      </div>
      {riderImage && (
      <motion.div
        className="home-about-rider about-right-image adcc-image-group"
        initial={{ opacity: 0, x: 150 }}
        whileInView={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        viewport={{ once: true }}
      >
        <AnimatedImage
          bare
          fill
          zoom="subtle"
          src={riderImage}
          alt={t("public.home.about.riderAlt")}
          style={{ width: "100%", height: "100%" }}
        />
      </motion.div>
      )}
    </section>
  );
}

/* ─── CTA BANNER ─────────────────────────────────────────────────────────────*/
function CTABanner() {
  const { t } = useTranslation();

  return (
    <section
      className="home-cta"
      style={{
        position: "relative",
        width: "100%",
        height: 420,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "url(https://images.unsplash.com/photo-1508784411316-06c06401e69b?w=1440&q=80)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "rgba(0,0,0,0.55)",
        }}
      />
      <div
        className="home-cta-content"
        style={{
          position: "relative",
          zIndex: 1,
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "0 86px",
        }}
      >
        <h2
          className="home-cta-title"
          style={{
            fontFamily: "'Bebas Kai', sans-serif",
            fontSize: 88,
            color: "#fff",
            textTransform: "uppercase",
            lineHeight: 1.0,
            marginBottom: 16,
          }}
        >
          {t("public.home.cta.title")}
        </h2>
        <p
          className="home-cta-text"
          style={{
            fontFamily: "'Bebas Kai', sans-serif",
            fontSize: 22,
            color: "rgba(255,255,255,0.9)",
            marginBottom: 36,
          }}
        >
          {t("public.home.cta.subtitle")}
        </p>
        {/* App store buttons */}
        <div className="home-cta-buttons" style={{ display: "flex", gap: 20 }}>
          {[
            {
              bg: "white",
              top: t("public.footer.getItOn"),
              main: t("public.footer.googlePlay"),
              icon: "▶",
            },
            {
              bg: "white",
              top: t("public.footer.downloadOn"),
              main: t("public.footer.appStore"),
              icon: "",
            },
          ].map((btn, i) => (
            <div
              key={i}
              role="button"
              tabIndex={0}
              onClick={showAppComingSoon}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  showAppComingSoon();
                }
              }}
              style={{
                background: btn.bg,
                borderRadius: 100,
                padding: "12px 28px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 10,
                boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
              }}
            >
              <div style={{ fontSize: 24 }}>{i === 0 ? "▶" : ""}</div>
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                style={{ display: i === 1 ? "block" : "none" }}
              >
                <path
                  d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.8-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"
                  fill="#000"
                />
              </svg>
              <div>
                <div
                  style={{
                    fontFamily: "'Bebas Kai', sans-serif",
                    fontSize: 10,
                    color: "#555",
                  }}
                >
                  {btn.top}
                </div>
                <div
                  style={{
                    fontFamily: "'Bebas Kai', sans-serif",
                    fontWeight: 700,
                    fontSize: 18,
                    color: "#000",
                  }}
                >
                  {btn.main}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── FOOTER ─────────────────────────────────────────────────────────────────*/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Footer() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [emailMessageType, setEmailMessageType] = useState<"success" | "error">(
    "success",
  );
  const [isSubmittingEmail, setIsSubmittingEmail] = useState(false);
  const quickLinks = [
    t("public.nav.aboutUs"),
    t("public.footer.rides"),
    t("public.nav.events"),
    t("public.footer.cyclistsCorner"),
    t("public.footer.contactUs"),
  ];
  const contactItems = [
    { icon: "📞", text: "+971 2 654 5645" },
    { icon: "💬", text: "144226" },
    { icon: "✉️", text: "info@adcyclingclub.ae" },
    {
      icon: "📍",
      text: t("public.footer.address"),
    },
  ];

  const handleEmailSubmit = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setEmailMessageType("error");
      setEmailMessage("public.home.newsletter.emailRequired");
      return;
    }

    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setEmailMessageType("error");
      setEmailMessage("public.home.newsletter.emailInvalid");
      return;
    }

    try {
      setIsSubmittingEmail(true);
      setEmailMessage("");
      await subscribeToNewsletter(normalizedEmail);
      setEmail("");
      setEmailMessageType("success");
      setEmailMessage("public.home.newsletter.thanks");
    } catch (error) {
      setEmailMessageType("error");
      setEmailMessage(
        error instanceof Error
          ? error.message
          : "public.home.newsletter.subscribeError",
      );
    } finally {
      setIsSubmittingEmail(false);
    }
  };

  return (
    <footer style={{ background: "#ffffff", borderTop: "1px solid #e5e5e5" }}>
      <div
        className="home-footer-main"
        style={{ padding: "60px 86px 30px", display: "flex", gap: 60 }}
      >
        {/* Logo + tagline + newsletter */}
        <div
          className="home-footer-brand"
          style={{ flexShrink: 0, width: 340 }}
        >
          <div style={{ marginBottom: 24 }}>
            <ADCCLogo size={0.83} />
          </div>
          <p
            style={{
              fontFamily: "'Bebas Kai', sans-serif",
              fontSize: 16,
              color: "#333",
              lineHeight: 1.6,
              marginBottom: 32,
            }}
          >
            {t("public.footer.brandText")}
          </p>
          {/* Email signup */}
          <div
            className="home-newsletter"
            style={{
              display: "flex",
              background: "#8DDF93",
              borderRadius: 10,
              overflow: "hidden",
              height: 52,
            }}
          >
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailMessage) setEmailMessage("");
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleEmailSubmit();
              }}
              placeholder={t("public.home.newsletter.placeholder")}
              style={{
                flex: 1,
                border: "none",
                background: "transparent",
                padding: "0 16px",
                fontFamily: "'Bebas Kai', sans-serif",
                fontSize: 15,
                color: "#333",
                outline: "none",
              }}
            />
            <AnimatedButton
              disabled={isSubmittingEmail}
              showArrow={false}
              squareEnd
              size="sm"
              onClick={handleEmailSubmit}
              style={{ height: "100%", borderRadius: "0 10px 10px 0" }}
            >
              {isSubmittingEmail
                ? t("public.home.newsletter.saving")
                : t("public.home.newsletter.submit")}
            </AnimatedButton>
          </div>
          {emailMessage && (
            <p
              style={{
                fontFamily: "'Bebas Kai', sans-serif",
                fontSize: 13,
                color: emailMessageType === "success" ? "#019839" : "#C12D32",
                marginTop: 8,
              }}
            >
              {emailMessage.startsWith("public.") ? t(emailMessage) : emailMessage}
            </p>
          )}
        </div>

        <div
          className="home-footer-links"
          style={{ flex: 1, display: "flex", gap: 60 }}
        >
          {/* Quick links */}
          <div>
            <h3
              style={{
                fontFamily: "'Bebas Kai', sans-serif",
                fontSize: 24,
                color: "#000",
                textTransform: "uppercase",
                marginBottom: 24,
              }}
            >
              {t("public.home.footer.quickLinks")}
            </h3>
            <ul style={{ listStyle: "none" }}>
              {quickLinks.map((l) => (
                <li key={l} style={{ marginBottom: 14 }}>
                  <a
                    href="#"
                    className="hover-green"
                    style={{
                      fontFamily: "'Bebas Kai', sans-serif",
                      fontSize: 17,
                      color: "#000",
                      textDecoration: "none",
                      transition: "color 0.2s",
                    }}
                  >
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          {/* Contact */}
          <div>
            <h3
              style={{
                fontFamily: "'Bebas Kai', sans-serif",
                fontSize: 24,
                color: "#000",
                textTransform: "uppercase",
                marginBottom: 24,
              }}
            >
              {t("public.home.footer.contactUs")}
            </h3>
            <ul style={{ listStyle: "none" }}>
              {contactItems.map((c, i) => (
                <li
                  key={i}
                  style={{
                    marginBottom: 16,
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                  }}
                >
                  <span style={{ fontSize: 18, flexShrink: 0, marginTop: 2 }}>
                    {c.icon}
                  </span>
                  <span
                    style={{
                      fontFamily: "'Bebas Kai', sans-serif",
                      fontSize: 16,
                      color: "#000",
                      lineHeight: 1.4,
                    }}
                  >
                    {c.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {/* Social */}
          <div>
            <h3
              style={{
                fontFamily: "'Bebas Kai', sans-serif",
                fontSize: 24,
                color: "#000",
                textTransform: "uppercase",
                marginBottom: 24,
              }}
            >
              {t("public.home.footer.followUs")}
            </h3>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {["📘", "📷", "🐦", "▶️"].map((icon, i) => (
                <div
                  key={i}
                  style={{
                    width: 44,
                    height: 44,
                    background: "#EAF4FF",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    fontSize: 20,
                    transition: "background 0.2s",
                  }}
                >
                  {icon}
                </div>
              ))}
            </div>
            {/* Green badge */}
            <div
              style={{
                marginTop: 32,
                width: 55,
                height: 55,
                background: "#019839",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 4px 16px rgba(1,152,57,0.3)",
                cursor: "pointer",
              }}
            >
              <ADCCLogo size={0.19} light={true} />
            </div>
          </div>
        </div>
      </div>

      {/* Divider + copyright */}
      <div
        className="home-footer-bottom"
        style={{
          borderTop: "1px solid #D5D5D5",
          margin: "0 86px",
          padding: "20px 0",
          textAlign: "center",
        }}
      >
        <span
          style={{
            fontFamily: "'Bebas Kai', sans-serif",
            fontSize: 16,
            color: "rgba(0,0,0,0.6)",
          }}
        >
          {t("public.home.footer.copyright")}
        </span>
      </div>
    </footer>
  );
}

/* ─── HOME PAGE ──────────────────────────────────────────────────────────────*/
export function Home() {
  useHomePageStyles();

  return (
    <div
      className="home-page"
      style={{
        minHeight: "100vh",
        background: "#EAF4FF",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Rendered inline (not injected via useEffect) so it's present in the
          very first paint — otherwise elements it sizes (e.g. the stats
          ticker icons) briefly flash at browser-default size before the
          effect runs. */}
      <style>{CSS}</style>
      <HeroSection />
      <StatsTicker />
      <AppSection />
      <CyclingJourneySection />
      <CommunitySection />
      <ExplorePlatformSection />
      <StoreSection />
      <FeedSection />
      <PartnersSection />
      <AboutSection />
      <BookVenueSection />
      {/* Next upcoming event, 5 seconds after the page loads */}
      <UpcomingEventPopup />
      {/* <CTABanner />
      <Footer /> */}
    </div>
  );
}

export default Home;
